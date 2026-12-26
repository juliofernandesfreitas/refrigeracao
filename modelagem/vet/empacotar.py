"""Junta os renders da VET nos arquivos da prévia: imagens, folha das peças móveis, mapa de toque e vista.json.

uso: python -m vet.empacotar <pasta_dos_renders> <pasta_da_previa>
"""
import json
import sys

import numpy as np
from PIL import Image

from vet import te2

VET, CIRC, DET = (-38, 56, -64, 50), (-90, 140, -14, 104), (-9, 9, -17, 6)   # quadros de render.py, em mm


def main():
    entra, sai = sys.argv[1:3]
    for n in ('fundo', 'fora', 'det_fundo', 'circuito_corte', 'circuito_fora'):
        Image.open(f'{entra}/{n}.png').save(f'{sai}/{n}.webp', quality=88, method=4)
    pecas, x, y, alto = {}, 2, 2, 0
    folha = Image.new('RGBA', (2048, 2048))
    lista = [(f'mov_{k}', k, VET) for k in te2.MOVEIS + ('filtro',)] + [(f'det_{k}', 'd_' + k, DET) for k in ('haste', 'agulha', 'mola_orificio')]
    recortes = []
    for arq, nome, q in lista:
        im = Image.open(f'{entra}/{arq}.png')
        px = im.width / (q[1] - q[0])
        c = Image.fromarray(np.array(im)[..., 3] > 8).getbbox()
        recortes.append((nome, im.crop(c), [q[0] + c[0] / px, q[0] + c[2] / px, q[3] - c[3] / px, q[3] - c[1] / px]))
    for nome, im, quadro in sorted(recortes, key=lambda r: -r[1].height):
        if x + im.width + 4 > folha.width:
            x, y, alto = 2, y + alto + 6, 0
        folha.paste(im, (x, y))
        pecas[nome] = {'mm': [round(v, 4) for v in quadro], 'uv': [x / folha.width, y / folha.height, im.width / folha.width, im.height / folha.height]}
        x, alto = x + im.width + 6, max(alto, im.height)
    assert y + alto <= folha.height, 'a folha não coube'
    folha.save(f'{sai}/moveis.webp', quality=92, method=4)
    toque = {}
    for n, q in (('fundo', VET), ('circuito_corte', CIRC), ('fora', VET), ('circuito_fora', CIRC)):
        nomes = {int(k): v for k, v in json.load(open(f'{entra}/{n}_ids.json')).items()}
        a = np.load(f'{entra}/{n}_ids.npy').copy()
        if n == 'fundo':     # as peças móveis ficam na frente, na posição fechada
            for i, k in enumerate(('parafuso_ajuste', 'apoio_diafragma', 'diafragma', 'apoio_mola', 'haste', 'mola', 'mola_orificio', 'agulha')):
                m = np.array(Image.open(f'{entra}/mov_{k}.png').resize(a.shape[::-1]))[..., 3] > 128
                a[m], nomes[60 + i] = 60 + i, 'expansao.' + k
        a = a[::4, ::4]
        Image.fromarray(a).save(f'{sai}/ids_{n}.png', optimize=True)
        toque[n] = {'mm': q, 'nomes': nomes}
    json.dump({'vet': VET, 'circuito': CIRC, 'det': DET, 'moveis': pecas, 'toque': toque, 'parametros': te2.PARAMETROS, 'nomes': te2.NOMES,
               'campo': json.load(open(f'{sai}/campo.json'))}, open(f'{sai}/vista.json', 'w'), ensure_ascii=False, separators=(',', ':'))


main()
