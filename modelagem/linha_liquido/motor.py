"""Imagens do visor e do filtro para o motor Vulkan (native/shaders/linha_liquido.glsl).

uso: python linha_liquido/motor.py <pasta_dos_renders> <pasta_da_previa>   (depois de campo.py, que gera a prévia)
     python linha_liquido/motor.py --cru <pasta>   abre os já gerados e grava sem compressão, para o teste de imagem

Gera android/app/src/main/assets/cenas/camara-fria-linha.webp        cor das seis vistas e a etiqueta do visor
     android/app/src/main/assets/cenas/camara-fria-linha-dados.webp  normal x, normal z, espessura livre e grupo da peça
     android/app/src/main/assets/cenas/camara-fria-linha-campo.bin   campo-guia ILUSTRATIVO (campo.py): largura, altura, RGBA16F
     native/shaders/linha_liquido_atlas.glsl                         lugar de cada vista e tempos de trânsito
"""
import base64
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
CENAS = RAIZ / 'android/app/src/main/assets/cenas'
COR, DADOS, CAMPO = (CENAS / f'camara-fria-linha{s}' for s in ('.webp', '-dados.webp', '-campo.bin'))
GLSL = RAIZ / 'native/shaders/linha_liquido_atlas.glsl'
FILTRO, VISOR = 10, 14   # pixels por mm: acima do que a maior aproximação mostra num celular de 1440 linhas
VISTAS = {'filtro_fechado': FILTRO, 'filtro_miolo': FILTRO, 'filtro_corte': FILTRO, 'visor_topo': VISOR, 'visor_base': VISOR, 'visor_corte': VISOR}
NOMES = {'filtro_fechado': 'FF', 'filtro_miolo': 'FM', 'filtro_corte': 'FC', 'visor_topo': 'VT', 'visor_base': 'VB', 'visor_corte': 'VC'}
MARGEM = 16
ETIQUETA = 512           # lado, para um círculo de 20,4 mm
# Grupo no quarto canal: o que o shader pinta de outro jeito (núcleo ou papel, manta ou vidro, peça fosca)
GRUPO = {'nucleo': 255, 'papel_indicador': 255, 'manta': 160, 'vidro': 160, 'suporte_indicador': 80, 'etiqueta': 80}


def etiqueta():
    """Anel branco, arcos verde e amarelo e textos em volta. Desenho próprio, sem marca."""
    f = 2
    n = ETIQUETA * f
    k = n / 20.4
    im = Image.new('RGBA', (n, n), '#eceee9')
    d = ImageDraw.Draw(im)
    r = 9.75 * k
    caixa = [n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r]
    g = math.degrees(.78)
    d.arc(caixa, -90 - g, -90 + g, '#17963a', round(2.6 * k))
    d.arc(caixa, 90 - g, 90 + g, '#f2cf12', round(2.6 * k))

    def curvo(texto, ang, cor, tam, dentro=False):
        fonte = ImageFont.truetype('DejaVuSans-Bold.ttf', round(tam * k))
        passo = tam * .70 / 7.95 * (-1 if dentro else 1)
        for i, l in enumerate(texto):
            a = ang + (i - (len(texto) - 1) / 2) * passo
            c = Image.new('RGBA', (n, n), (0, 0, 0, 0))
            ImageDraw.Draw(c).text((n / 2, n / 2), l, cor, font=fonte, anchor='mm')
            c = c.rotate(180 if dentro else 0).rotate(-math.degrees(a), Image.BICUBIC)
            im.alpha_composite(c.transform((n, n), Image.AFFINE, (1, 0, -7.95 * k * math.sin(a), 0, 1, 7.95 * k * math.cos(a)), Image.BICUBIC))

    curvo('DRY', 0, '#fff', 1.35)
    curvo('WET', math.pi, '#3b3200', 1.35, True)
    curvo('max. 80 °C', -math.pi / 2, '#20262e', .95)
    curvo('175 °F', math.pi / 2, '#20262e', .95)
    return im.resize((ETIQUETA, ETIQUETA), Image.LANCZOS)


def imagens(renders):
    lugar, y, tam = {}, [0, 0], {}
    for n, e in VISTAS.items():
        j = json.loads((renders / f'{n}.json').read_text())
        x0, x1, z0, z1 = j['quadro']
        c = int(n.startswith('visor'))
        tam[n] = (round((x1 - x0) * e / 2) * 2, round((z1 - z0) * e / 2) * 2, j['pecas'])
        lugar[n] = [c, y[c] + MARGEM]
        y[c] += tam[n][1] + 2 * MARGEM
    coluna = max(tam[n][0] for n in tam if n.startswith('filtro')) + 2 * MARGEM
    lugar['etiqueta'] = [1, y[1] + MARGEM]
    y[1] += ETIQUETA + 2 * MARGEM
    W = (coluna + max(tam[n][0] for n in tam if n.startswith('visor')) + 2 * MARGEM + 15) // 16 * 16
    H = (max(y) + 15) // 16 * 16
    assert max(W, H) <= 4096, (W, H)
    cor, dados = np.zeros((H, W, 4), np.uint8), np.zeros((H // 2, W // 2, 4), np.uint8)
    dados[..., :2] = 128

    def por(destino, im, x, y, m):
        a = np.asarray(im)
        destino[y - m:y + a.shape[0] + m, x - m:x + a.shape[1] + m] = np.pad(a, ((m, m), (m, m), (0, 0)), 'edge')

    uv = {}
    for n in VISTAS:
        x, y0 = lugar[n][0] * coluna + MARGEM, lugar[n][1]
        w, h, pecas = tam[n]
        por(cor, Image.open(renders / f'{n}.png').convert('RGBA').resize((w, h), Image.LANCZOS), x, y0, MARGEM)
        d = np.load(renders / f'{n}.npz')
        esp = (14.8 - d['prof'] if n == 'visor_topo' else -d['prof']) / 25.5
        nor = np.dstack([d['normal'][..., 0], d['normal'][..., 1], np.clip(esp, 0, 1)])
        nor[d['peca'] == 0] = (128 / 255, 128 / 255, 0)
        grupo = np.zeros(256, np.uint8)
        for i, p in pecas.items():
            grupo[int(i)] = GRUPO.get(p.split('.')[1], 0)
        nor = np.asarray(Image.fromarray(np.rint(nor * 255).astype(np.uint8)).resize((w // 2, h // 2), Image.BOX))
        g = np.asarray(Image.fromarray(grupo[d['peca']]).resize((w // 2, h // 2), Image.NEAREST))
        por(dados, np.dstack([nor, g]), x // 2, y0 // 2, MARGEM // 2)
        uv[NOMES[n]] = (x / W, y0 / H, w / W, h / H)
    x, y0 = coluna + MARGEM, lugar['etiqueta'][1]
    por(cor, etiqueta(), x, y0, MARGEM)
    uv['ET'] = (x / W, y0 / H, ETIQUETA / W, ETIQUETA / H)
    Image.fromarray(cor).save(COR, quality=90, alpha_quality=100, method=6)
    # exact: sem isto a compressão apagaria a normal onde o quarto canal é zero
    Image.fromarray(dados).save(DADOS, lossless=True, exact=True, method=6)
    return uv, (W, H)


def campo(previa):
    texto = (previa / 'campo.js').read_text()
    c = json.loads(texto[texto.index('=') + 1:texto.index(';window.PECAS')])
    linhas, uv, y = [], {}, 0
    W = max((c[n]['w'] + 1) // 2 for n in ('filtro', 'visor', 'visor_topo'))
    for n, nome in (('filtro', 'CF'), ('visor', 'CV'), ('visor_topo', 'CT')):
        w, h = c[n]['w'], c[n]['h']
        a = np.frombuffer(base64.b64decode(c[n]['dados']), np.float16).reshape(h, w, 4).astype(np.float32)
        if n == 'filtro':
            a = a[h // 2:]        # simétrico em torno do eixo: basta a metade de cima
        a = a[:a.shape[0] // 2 * 2, :w // 2 * 2]
        a = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4   # 2 células por mm bastam
        uv[nome] = (0, y + 2, a.shape[1], a.shape[0])
        a = np.pad(a, ((2, 2), (0, W - a.shape[1]), (0, 0)), 'edge')
        linhas.append(a)
        y += a.shape[0]
    t = np.concatenate(linhas)
    CAMPO.write_bytes(np.array([W, len(t)], np.uint32).tobytes() + t.astype(np.float16).tobytes())
    return {k: (x / W, y / len(t), w / W, h / len(t)) for k, (x, y, w, h) in uv.items()}, {n: c[n]['tau'] for n in c}


def main(renders, previa):
    uv, tam = imagens(renders)
    guia, tau = campo(previa)
    v = lambda q: f"vec4({', '.join(f'{x:.7f}' for x in q)})"
    s = '// Gerado por modelagem/linha_liquido/motor.py. Nao editar.\n// Vistas: canto e tamanho em fracao da textura.\n'
    s += ''.join(f'const vec4 {k} = {v(q)};\n' for k, q in {**uv, **guia}.items())
    s += f'const float FILTRO_PX = {FILTRO}.0, VISOR_PX = {VISOR}.0;  // pixels por milimetro\n'
    s += '// Tempo de transito ilustrativo de cada peca, em milimetros de tubo equivalente.\n'
    s += f"const float TAU_FILTRO = {tau['filtro']:.3f}, TAU_VISOR = {tau['visor']:.3f}, TAU_TOPO = {tau['visor_topo']:.3f};\n"
    GLSL.write_text(s)
    print(tam, [f'{p.name} {p.stat().st_size / 1e3:.0f} kB' for p in (COR, DADOS, CAMPO)])


def cru(pasta):
    a = np.asarray(Image.open(COR).convert('RGBA')).astype(np.uint16)
    a[..., :3] = (a[..., :3] * a[..., 3:] + 127) // 255
    d = np.asarray(Image.open(DADOS).convert('RGBA'))
    a.astype(np.uint8).tofile(pasta / 'linha.rgba')
    d.tofile(pasta / 'linha-dados.rgba')
    (pasta / 'linha-campo.bin').write_bytes(CAMPO.read_bytes())
    (pasta / 'linha.txt').write_text(f'{a.shape[1]} {a.shape[0]} {d.shape[1]} {d.shape[0]}\n')


if __name__ == '__main__':
    cru(Path(sys.argv[2])) if sys.argv[1] == '--cru' else main(Path(sys.argv[1]), Path(sys.argv[2]))
