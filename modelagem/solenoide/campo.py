"""Espaço livre e caminho do líquido na solenoide aberta, a partir da seção do OCCT.

uso (a partir de modelagem/): python -m solenoide.campo <malhas> <previa>
O caminho vem da equação de Laplace em 2D: é ilustrativo, sem velocidade, vazão nem pressão. No espaço, o líquido
contorna a torre da sede por trás; no plano do corte, uma entrada auxiliar no lado direito representa essa volta.
"""
import json
import sys

import numpy as np

from solenoide.evr import PARAMETROS
from vet.campo import gravar, laplace, raster

QUADRO, PX = (-60, 76, -18, 82), 10


def membrana(x, sobe):
    """Altura do meio do diafragma: prato rígido até 7,6 mm e parte flexível até o anel (a prévia usa a mesma curva)."""
    k = np.clip((abs(x) - 7.6) / 3.7, 0, 1)
    k = k * k * (3 - 2 * k)
    return (PARAMETROS['z_sede'][0] + 0.45 + sobe) * (1 - k) + 8.3 * k


def main():
    s = json.load(open(sys.argv[1] + '/solenoide_secao.json'))
    x0, x1, z0, z1 = QUADRO
    soltas = ('mola', 'mola_vedacao', 'nucleo_movel', 'sede_piloto', 'diafragma')
    solido = raster([v for k, v in s.items() if k not in soltas], QUADRO, PX)
    h, l = solido.shape
    X, Z = np.meshgrid(x0 + (np.arange(l) + 0.5) / PX, z1 - (np.arange(h) + 0.5) / PX)
    solido |= (abs(X) > 55) | (abs(X) > 11.4) & (Z > 6.5) | (Z > 69.5) | (abs(X) > 6.85) & (Z > 14.1)
    zm = membrana(X, PARAMETROS['curso_diafragma'][0])
    livre = ~solido & ((abs(X) < 11.4) & (Z > -5) | (abs(Z) < 5.3))
    fluxo = livre & (Z < zm - 0.3)
    sai = fluxo & (X > 54.7)
    fi, u, w = laplace(fluxo, fluxo & (X < -54.7) | fluxo & (X > 7) & (X < 10.8) & (Z < 5.35) & (Z > 4.9), sai)
    assert 0.02 < fi[int((z1 - 9) * PX), int((0 - x0) * PX)] < 0.98, 'a entrada não chega à saída'
    camara = livre & (Z > zm + 0.3)
    gravar(f'{sys.argv[2]}/campo_solenoide.png', livre, u, w, fluxo * 1 + camara * 3, 1 - fi, PX)
    print({k: round(float(m.sum()) / PX ** 2, 1) for k, m in (('fluxo_mm2', fluxo), ('camara_mm2', camara))})


main()
