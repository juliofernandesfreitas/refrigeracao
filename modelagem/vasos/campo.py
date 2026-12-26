"""Regiões e campo-guia do fluido nas três peças, a partir das seções do OCCT.

uso (a partir de modelagem/): python -m vasos.campo <malhas> <previa> <peça>
O caminho vem da equação de Laplace em 2D: é ilustrativo, sem velocidade, vazão nem pressão.
Regiões: 1 espaço principal, 2 dentro do tubo (U ou pescador), 3 câmara de óleo, 4 passagem de óleo.
"""
import json
import sys

import numpy as np
from scipy import ndimage as nd

from vet.campo import gravar, laplace, raster

QUADRO = {'separador': (-100, 92, -6, 270), 'acumulador': (-72, 72, -24, 336), 'reservatorio': (-24, 552, -16, 258)}
PX = {'separador': 4, 'acumulador': 4, 'reservatorio': 2}


def guiar(livre, entra, sai):
    """Laplace; nas faixas de entrada e saída, onde o potencial é fixo, repete a velocidade vizinha."""
    fi, u, w = laplace(livre, entra, sai)
    j = tuple(nd.distance_transform_edt(~(livre & ~nd.binary_dilation(entra | sai)), return_indices=True)[1])
    faixa = nd.binary_dilation(entra | sai)
    return fi, np.where(faixa, u[j], u), np.where(faixa, w[j], w)


def main():
    malhas, sai, nome = sys.argv[1:4]
    s, q, px = json.load(open(f'{malhas}/{nome}_secao.json')), QUADRO[nome], PX[nome]
    s = {k.split('.')[1]: v for k, v in s.items()}
    x0, x1, z0, z1 = q
    fora = {'separador': ('malha', 'boia', 'alavanca', 'agulha', 'suporte_boia'), 'acumulador': ('tela',), 'reservatorio': ()}[nome]
    solido = raster([v for k, v in s.items() if k not in fora], q, px)
    h, l = solido.shape
    X, Z = np.meshgrid(x0 + (np.arange(l) + 0.5) / px, z1 - (np.arange(h) + 0.5) / px)
    rotulo = lambda m: nd.label(~m)[0]
    def em(m, x, z):
        r = rotulo(m)
        v = r[int((z1 - z) * px), int((x - x0) * px)]
        assert v, f'ponto ({x}, {z}) caiu no sólido'
        return r == v
    regiao = np.zeros(solido.shape, int)
    if nome == 'separador':
        solido |= (X < -93.5) | ((abs(Z - 148.8) < 0.9) & (abs(X) < 51))            # pontas e furos da divisória
        sob = abs(X - 28) < 7.4
        guia = solido & ~(sob & (Z > 22.6) & (Z < 33.2)) | sob & ((abs(Z - 22) < 0.7) | (abs(Z - 34) < 1))   # o vapor contorna a sede por trás
        gas = em(guia, -88, 76)
        assert gas[int((z1 - 202) * px), int((-88 - x0) * px)], 'a entrada não chega à saída'
        fi, u, w = guiar(gas, gas & (X < -92.8) & (Z < 100), gas & (X < -92.8) & (Z > 150))
        camara = em(solido | (Z < 44) & (abs(X - 28) < 7.2), -4, 142)
        oleo = em(solido | (Z > 43.6) | (X > 71.6), 28, 30)
        gas_v = gas & ~solido & ~(sob & (Z < 34))
        regiao = 1 * gas_v + 3 * camara + 4 * oleo
        assert not (gas & camara).any() and not (camara & oleo).any(), 'óleo e vapor se misturam'
        fo, uo, wo = guiar(oleo, oleo & (Z > 43), oleo & (X > 71))
        u, w, prog = np.where(oleo, uo * 4, u), np.where(oleo, wo * 4, w), np.where(oleo, 1 - fo, 1 - fi)
        livre = gas_v | camara | oleo
    elif nome == 'acumulador':
        solido |= (abs(X - 18) < 1.6) & (Z < 9) & (Z > 4.8)                           # furo de óleo (some no campo)
        solido |= (abs(X - 28.9) < 2) & (abs(Z - 262) < 2)
        topo = z1 - 336 + 327
        solido |= (Z > topo) & (abs(X) < 60)
        fluxo = em(solido, -40, 320)
        assert fluxo[int((z1 - 320) * px), int((40 - x0) * px)], 'a entrada não chega à saída'
        fi, u, w = guiar(fluxo, fluxo & (Z > topo - 0.6) & (X < 0), fluxo & (Z > topo - 0.6) & (X > 0))
        vaso = em(solido | ((abs(X + 4) < 11) & (abs(Z - 250.6) < 0.5)), -40, 320)
        prog, livre = 1 - fi, fluxo
        regiao = np.where(vaso, 1, np.where(fluxo, 2, 0))
    else:
        solido |= (X < -15.6) & (abs(Z - 88) < 21) | (Z > 249.4) & (abs(X - 72) < 21)
        fluxo = em(solido, 300, 60)
        assert fluxo[int((z1 - 240) * px), int((72 - x0) * px)], 'a entrada não chega ao pescador'
        fi, u, w = guiar(fluxo, fluxo & (X < -14.6), fluxo & (Z > 248.4))
        prog, livre = 1 - fi, fluxo
        regiao = np.where(fluxo & (abs(X - 72) < 18) & (Z > 19.5 + (X - 72) * 0.25), 2, np.where(fluxo, 1, 0))
    gravar(f'{sai}/campo_{nome}.png', livre, u, w, regiao, np.clip(prog, 0, 1), px)
    print(nome, {k: int((regiao == k).sum() / px ** 2) for k in range(1, 5)})


main()
