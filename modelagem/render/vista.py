"""Empacota as camadas renderizadas numa vista para o motor Vulkan (formato RSI1).

uso: python -I vista.py <pasta_das_camadas> <pasta_de_saida> [--cru]
A pasta de entrada vem de `render/camadas.py` (geral e mecanismo) e de `gerar.py movimento <pasta> 128`.
Para cada vista saem: <vista>.rsi (manifesto, lido por native/vk_engine/render2d/vista.hpp), <vista>.webp
(atlas de cor), <vista>_ids.png e <vista>.ids.z (um byte por pixel: 1 + índice da peça). Com --cru saem também os pixels
brutos (.rgba pré-multiplicado e .ids), usados no teste no computador. Requer Pillow.
"""
import io
import json
import math
import os
import re
import struct
import sys
import zlib

from PIL import Image, ImageChops

PASTA, SAIDA = sys.argv[1:3]
CRU = '--cru' in sys.argv
AQUI = os.path.dirname(os.path.abspath(__file__))
MARGEM = 2          # pixels transparentes em volta de cada recorte (amostragem linear)
AMOSTRAS = 128      # kSamples do motor
CANAIS = 8          # tx, ty, ex, ey, giro, mistura, opacidade, livre
VELOCIDADE = 2 * math.pi * 0.4   # voltas de exibição, não a rotação real
FUNDO = (0x07 / 255, 0x12 / 255, 0x2b / 255, 1.0)
BASE, TRANSPARENCIA, ESCOAMENTO = 0, 1, 2   # papel da camada (vista.hpp)
CORPO = {'pistao_1': 'pistao_1', 'pino_1': 'pistao_1', 'pistao_2': 'pistao_2', 'pino_2': 'pistao_2',
         'biela_1': 'biela_1', 'biela_2': 'biela_2', 'virabrequim': 'virabrequim', 'contrapeso': 'virabrequim'}
PECA_DA_CAMADA = {'pistao_1': 'pistao_1', 'pino_1': 'pistao_1', 'pistao_2': 'pistao_2', 'pino_2': 'pistao_2',
                  'biela_1': 'biela_1', 'biela_2': 'biela_2', 'virabrequim': 'virabrequim', 'contrapeso': 'contrapeso'}

with open(os.path.join(AQUI, '..', 'pecas.json')) as f:
    GRUPOS = json.load(f)
CHAVES = [g['chave'] for g in GRUPOS]
NUMERO = {c: i + 1 for i, c in enumerate(CHAVES)}   # 0 = nenhuma peça


def grupo_de(identificador):
    curto = re.sub(r'^compressor\.', '', identificador)
    return next((g['chave'] for g in GRUPOS if re.search(g['padrao'], curto)), None)


def ler(nome):
    with open(os.path.join(PASTA, nome)) as f:
        return json.load(f)


def abrir(nome):
    return Image.open(os.path.join(PASTA, nome)).convert('RGBA')


def mapa(nome, lista):
    """Mapa do Blender (canal vermelho = índice em `lista`) convertido para o número do grupo."""
    img = abrir(nome)
    vermelho, alfa = img.getchannel('R'), img.getchannel('A')
    tabela = [NUMERO.get(grupo_de(lista[v]), 0) if 0 < v < len(lista) else 0 for v in range(256)]
    return ImageChops.multiply(vermelho.point(tabela), alfa.point(lambda a: 255 if a > 127 else 0))


def camada(imagem, ids, papel=BASE, opacidade=1.0):
    """Recorta no que aparece e acrescenta a margem; guarda onde o recorte estava na imagem original."""
    caixa = imagem.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    x0, y0, x1, y1 = caixa
    w, h = x1 - x0 + 2 * MARGEM, y1 - y0 + 2 * MARGEM
    cor = Image.new('RGBA', (w, h))
    cor.paste(imagem.crop(caixa), (MARGEM, MARGEM))
    pecas = Image.new('L', (w, h))
    pecas.paste(ids.crop(caixa), (MARGEM, MARGEM))
    return {'cor': cor, 'ids': pecas, 'centro': ((x0 + x1) / 2, (y0 + y1) / 2), 'papel': papel,
            'opacidade': opacidade, 'pivo': (0.0, 0.0), 'movimento': None}


def empacotar(camadas):
    """Prateleiras por altura; escolhe a largura de menor área."""
    ordem = sorted(range(len(camadas)), key=lambda i: -camadas[i]['cor'].height)
    melhor = None
    for largura in range(max(c['cor'].width for c in camadas), 4097, 8):
        x = y = alta = 0
        lugares = {}
        for i in ordem:
            w, h = camadas[i]['cor'].size
            if x + w > largura:
                x, y, alta = 0, y + alta, 0
            lugares[i] = (x, y)
            x, alta = x + w, max(alta, h)
        altura = y + alta
        if altura <= 4096 and (melhor is None or (largura * altura, max(largura, altura)) < melhor[0]):
            melhor = ((largura * altura, max(largura, altura)), largura, altura, lugares)
    if melhor is None:
        raise SystemExit('as camadas não cabem num atlas de 4096 pixels')
    return melhor[1:]


def texto(t):
    b = t.encode()
    return struct.pack('<I', len(b)) + b + b'\0' * (-len(b) % 4)


def gravar(nome, camadas, tela_w, tela_h):
    largura, altura, lugares = empacotar(camadas)
    cor = Image.new('RGBA', (largura, altura))
    ids = Image.new('L', (largura, altura))
    movimentos = [c['movimento'] for c in camadas if c['movimento']]
    corpo = b''
    for i, c in enumerate(camadas):
        x, y = lugares[i]
        cor.paste(c['cor'], (x, y))
        ids.paste(c['ids'], (x, y))
        w, h = c['cor'].size
        indice = movimentos.index(c['movimento']) + 1 if c['movimento'] else 0
        corpo += struct.pack('<4I7f2I', x, y, w, h, c['centro'][0] / tela_h, c['centro'][1] / tela_h,
                             w / 2 / tela_h, h / 2 / tela_h, c['opacidade'], *c['pivo'], indice, c['papel'])
    dados = (b'RSI1' + struct.pack('<I7f', 1, tela_w / tela_h, 1.0, *FUNDO, VELOCIDADE)
             + struct.pack('<5I', largura, altura, len(camadas), len(CHAVES), len(movimentos)) + corpo
             + b''.join(texto(c) for c in CHAVES)
             + b''.join(struct.pack(f'<{AMOSTRAS * CANAIS}f', *m) for m in movimentos))
    os.makedirs(SAIDA, exist_ok=True)
    with open(os.path.join(SAIDA, nome + '.rsi'), 'wb') as f:
        f.write(dados)
    cor.save(os.path.join(SAIDA, nome + '.webp'), 'WEBP', quality=90, method=6, exact=False)
    ids.save(os.path.join(SAIDA, nome + '_ids.png'), 'PNG', optimize=True)
    with open(os.path.join(SAIDA, nome + '.ids.z'), 'wb') as f:  # o que o app lê: os bytes exatos, comprimidos
        f.write(zlib.compress(ids.tobytes(), 9))
    if CRU:
        r, g, b, a = cor.split()
        pre = Image.merge('RGBA', [ImageChops.multiply(r, a), ImageChops.multiply(g, a), ImageChops.multiply(b, a), a])
        with open(os.path.join(SAIDA, nome + '.rgba'), 'wb') as f:
            f.write(pre.tobytes())
        with open(os.path.join(SAIDA, nome + '.ids'), 'wb') as f:
            f.write(ids.tobytes())
    tamanho = lambda n: os.path.getsize(os.path.join(SAIDA, n))
    buffer = io.BytesIO()
    cor.save(buffer, 'WEBP', lossless=True, method=4)
    print(f'{nome}: atlas {largura}x{altura}, {len(camadas)} camadas, {len(movimentos)} movimentos\n'
          f'  na memória: cor {largura * altura * 4 / 1048576:.1f} MiB + identificação {largura * altura / 1048576:.1f} MiB\n'
          f'  arquivos: cor {tamanho(nome + ".webp") / 1024:.0f} KiB (sem perda {buffer.tell() / 1024:.0f} KiB), '
          f'identificação {tamanho(nome + "_ids.png") / 1024:.0f} KiB, manifesto {tamanho(nome + ".rsi") / 1024:.0f} KiB')


def geral():
    g = ler('geral.json')
    nada = Image.new('L', (g['largura'], g['altura']))
    camadas = [camada(abrir('interior.webp'), mapa('ids_interior.png', g['ids'])),
               camada(abrir('fluxo.webp'), nada, ESCOAMENTO),
               camada(abrir('fechado.webp'), mapa('ids_fechado.png', g['ids']), TRANSPARENCIA, 0.0)]
    gravar('geral', camadas, g['largura'], g['altura'])


def giro(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


def movimento(quadros, corpo, tela_w, tela_h, px_por_mm):
    """Translação e giro por amostra, para o motor: ele translada e depois gira em torno do pivô (θ = 0).

    Queremos p' = para + R(p − de); o motor faz p' = de + R(p + t − de). Logo t = R⁻¹(para − de).
    """
    def mundo(q):
        x, y, _ = q
        return ((tela_w / 2 + x * px_por_mm) / tela_h, (tela_h / 2 - y * px_por_mm) / tela_h)

    t = quadros[corpo]
    de = mundo(t[0])
    canais = []
    for q in t:
        para = mundo(q)
        angulo = giro(-math.radians(q[2] - t[0][2]))   # y para baixo inverte o sentido
        dx, dy = para[0] - de[0], para[1] - de[1]
        c, s = math.cos(angulo), math.sin(angulo)
        canais += [c * dx + s * dy, -s * dx + c * dy, 0.0, 0.0, angulo, 0.0, 1.0, 0.0]
    return de, tuple(canais)


def mecanismo():
    m, mov = ler('mecanismo.json'), ler('movimento.json')
    if mov['quadros'] != AMOSTRAS:
        raise SystemExit(f'movimento.json precisa ter {AMOSTRAS} quadros (gerar.py movimento <pasta> {AMOSTRAS})')
    w, h = m['largura'], m['altura']
    camadas = [camada(abrir('fundo.webp'), mapa('ids_fundo.png', m['ids']))]
    for nome in m['camadas'][1:]:
        img = abrir(nome + '.webp')
        ids = img.getchannel('A').point(lambda a, n=NUMERO[PECA_DA_CAMADA[nome]]: n if a > 100 else 0)
        peso = nome == 'contrapeso'
        c = camada(img, ids, TRANSPARENCIA if peso else BASE, 0.5 if peso else 1.0)
        c['pivo'], c['movimento'] = movimento(mov['corpos'], CORPO[nome], w, h, m['px_por_mm'])
        camadas.append(c)
    gravar('mecanismo', camadas, w, h)


geral()
mecanismo()
