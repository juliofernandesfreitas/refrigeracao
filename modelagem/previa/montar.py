"""Monta a prévia da interface num único HTML, a partir das camadas renderizadas.

uso: python -I montar.py <pasta_das_camadas> <saida.html>
A pasta vem de `render/camadas.py` (geral e mecanismo) e de `gerar.py movimento`. Requer Pillow.
"""
import base64
import io
import json
import os
import sys

from PIL import Image

PASTA, SAIDA = sys.argv[1:3]
AQUI = os.path.dirname(os.path.abspath(__file__))


def ler(nome):
    with open(os.path.join(PASTA, nome)) as f:
        return json.load(f)


def uri(img, formato):
    b = io.BytesIO()
    img.save(b, formato, **({'quality': 88, 'method': 6} if formato == 'WEBP' else {'optimize': True}))
    return f'data:image/{formato.lower()};base64,' + base64.b64encode(b.getvalue()).decode(), len(b.getvalue())


def abrir(nome):
    return Image.open(os.path.join(PASTA, nome)).convert('RGBA')


geral, mec, mov = ler('geral.json'), ler('mecanismo.json'), ler('movimento.json')
imagens, medidas, recortes = {}, [], {}


def juntar(chave, img, formato):
    imagens[chave], tamanho = uri(img, formato)
    medidas.append((chave, img.width, img.height, tamanho))


for n in ('interior', 'fechado', 'fluxo'):
    juntar(n, abrir(n + '.webp'), 'WEBP')
for n in ('ids_interior', 'ids_fechado', 'ids_fundo'):
    juntar(n, abrir(n + '.png'), 'PNG')
for n in mec['camadas']:
    img = abrir(n + '.webp')
    # ignora o resíduo quase transparente do renderizador ao recortar
    caixa = img.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    img = img.crop(caixa)
    recortes[n] = [caixa[0], caixa[1], img.width, img.height]
    juntar(n, img, 'WEBP')
mec['recortes'] = recortes

with open(os.path.join(AQUI, '..', 'pecas.json')) as f:
    grupos = json.load(f)
with open(os.path.join(AQUI, '..', 'parametros.json')) as f:
    parametros = json.load(f)
dados = json.dumps({'grupos': grupos, 'parametros': parametros, 'geral': geral, 'mecanismo': mec, 'movimento': mov, 'imagens': imagens}, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(AQUI, 'interface.html')) as f:
    modelo = f.read()
assert modelo.count('/*DADOS*/null') == 1
with open(SAIDA, 'w') as f:
    f.write(modelo.replace('/*DADOS*/null', dados))

for chave, w, h, t in medidas:
    print(f'{chave:14s} {w:5d}x{h:<5d} arquivo {t / 1024:7.1f} KB   na memória {w * h * 4 / 2**20:5.2f} MB')
visiveis = [m for m in medidas if not m[0].startswith('ids_')]
print(f"total visual: arquivos {sum(m[3] for m in visiveis) / 1024:.0f} KB, textura RGBA8 {sum(m[1] * m[2] * 4 for m in visiveis) / 2**20:.1f} MB")
