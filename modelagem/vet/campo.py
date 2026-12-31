"""Regiões de fluido e campo-guia da VET, a partir das seções do OCCT (secao.json de gerar.py).

uso: python -m vet.campo <pasta_das_malhas> <pasta_dos_renders> <pasta_da_previa>
O campo-guia vem da equação de Laplace em 2D. É ilustrativo: dá o caminho e o sentido entre as peças,
não dá velocidade, vazão nem pressão. Saída: PNG com duas metades (direção e distância à parede | região e progresso).
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

REGIAO = {'liquido': 1, 'expandido': 2, 'camara': 3, 'carga': 4, 'equalizacao': 5}


def raster(contornos, quadro, px, desloca=0.0):
    x0, x1, z0, z1 = quadro
    im = Image.new('L', (round((x1 - x0) * px), round((z1 - z0) * px)), 0)
    d = ImageDraw.Draw(im)
    for faces in contornos:
        for fora, *furos in faces:
            d.polygon([((x - x0) * px, (z1 - z - desloca) * px) for x, z in fora], fill=1)
            for f in furos:
                d.polygon([((x - x0) * px, (z1 - z - desloca) * px) for x, z in f], fill=0)
    return np.array(im, bool)


def laplace(livre, entrada, saida):
    """Potencial 1 na entrada e 0 na saída; parede sem fluxo. Devolve potencial e velocidade (x para a direita, z para cima)."""
    n = np.full(livre.shape, -1)
    n[livre] = np.arange(livre.sum())
    fixo = (entrada | saida) & livre
    li, co, va = [], [], []
    diag = np.zeros(livre.sum())
    for ax in (0, 1):
        a = [slice(None)] * 2
        b = [slice(None)] * 2
        a[ax], b[ax] = slice(0, -1), slice(1, None)
        ok = livre[tuple(a)] & livre[tuple(b)]
        i, j = n[tuple(a)][ok], n[tuple(b)][ok]
        for p, q in ((i, j), (j, i)):
            li.append(p), co.append(q), va.append(np.full(len(p), -1.0))
            np.add.at(diag, p, 1.0)
    f = fixo[livre]
    li, co, va = map(np.concatenate, (li, co, va))
    m = ~f[li]
    N = len(diag)
    d = np.where(f, 1.0, np.maximum(diag, 1e-9))
    A = coo_matrix((np.r_[va[m], d], (np.r_[li[m], np.arange(N)], np.r_[co[m], np.arange(N)])), shape=(N, N)).tocsr()
    fi = np.zeros(livre.shape)
    fi[livre] = spsolve(A, np.where(entrada[livre], 1.0, 0.0))
    u, w = np.zeros(livre.shape), np.zeros(livre.shape)
    ok = livre[:, :-1] & livre[:, 1:]
    dx = (fi[:, :-1] - fi[:, 1:]) * ok
    u[:, :-1] += dx / 2
    u[:, 1:] += dx / 2
    ok = livre[:-1] & livre[1:]
    dz = (fi[1:] - fi[:-1]) * ok
    w[1:] += dz / 2
    w[:-1] += dz / 2
    return fi, u, w


def gravar(nome, livre, u, w, regiao, progresso, px):
    """Grava os canais; fora das paredes repete o valor mais próximo, para a borda ficar limpa."""
    v = np.hypot(u, w)
    ref = np.percentile(v[livre & (v > 0)], 60)
    forca = np.clip((v / ref) ** 0.4 * 0.55, 0, 1)
    u, w = u / np.maximum(v, 1e-12) * forca, w / np.maximum(v, 1e-12) * forca
    dist = (nd.distance_transform_edt(livre) - nd.distance_transform_edt(~livre)) / px
    j = tuple(nd.distance_transform_edt(~livre, return_indices=True)[1])
    b = lambda a, k: np.clip(np.rint(a[j] * k + (128 if k == 127 else 0)), 0, 255)
    um = np.stack([b(u, 127), b(w, 127), np.clip(np.rint(dist / 3 * 127 + 128), 0, 255)], -1)
    dois = np.stack([b(regiao, 40), b(progresso, 255), np.zeros(livre.shape)], -1)
    Image.fromarray(np.concatenate([um, dois], 1).astype(np.uint8)).save(nome, optimize=True)


def valvula(s, saida, px=12):
    quadro = (-22, 54, -62, 32)
    x0, x1, z0, z1 = quadro
    porosas = ('expansao.filtro', 'expansao.filtro_suporte')
    solido = raster([f for k, f in s['vet'].items() if k != porosas[0]], quadro, px)
    solido |= raster([s['moveis']['expansao.agulha']], quadro, px, -0.55)        # agulha a meio curso
    solido |= raster([s['moveis']['expansao.diafragma'], s['moveis']['expansao.parafuso_ajuste']], quadro, px)
    h, l = solido.shape
    X, Z = np.meshgrid(x0 + (np.arange(l) + 0.5) / px, z1 - (np.arange(h) + 0.5) / px)
    # a passagem da haste não liga a saída à câmara da mola; na região de saída o fluxo contorna a haste
    solido |= (abs(X) < 3.8) & (Z > 2.6) & (Z < 19.2)
    solido |= (abs(X) > 4.0) & (Z < -33.6)          # folga seca em volta do flange
    solido |= (abs(X) > 4.42) & (abs(X) < 4.84) & (Z < -1.0) & (Z > -34)       # folga por fora do cartucho
    marca, _ = nd.label(~solido)
    em = lambda x, z: marca == marca[int((z1 - z) * px), int((x - x0) * px)]
    fluxo, camara, carga = em(0, -50), em(7.5, 12), em(0, 26)
    assert fluxo[int((z1 - 0.8) * px), int((30 - x0) * px)], 'a entrada não chega à saída'
    assert not (fluxo & camara).any() and not (camara & carga).any(), 'regiões que deviam ser separadas se tocam'
    fi, u, w = laplace(fluxo, fluxo & (Z < z0 + 0.2), fluxo & (X > x1 - 0.2))
    zs = s['parametros']['z_sede'][0]
    regiao = np.where(fluxo, np.where(((Z > zs - 0.05) & (X > -6)) | ((X > 4.8) & (Z > -8)), 2, 1), 0) + 3 * camara + 4 * carga
    livre = fluxo | camara | carga
    gravar(f'{saida}/campo_vet.png', livre, u, w, regiao, 1 - fi, px)
    return {'quadro': quadro, 'areas_mm2': {k: round(float((regiao == v).sum()) / px ** 2, 1) for k, v in REGIAO.items() if v < 5}}


def circuito(s, saida, frente, px=8):
    quadro = (-90, 140, -14, 104)
    x0, x1, z0, z1 = quadro
    solido = raster(s['circuito'].values(), quadro, px)
    casca = raster(s['casca'].values(), quadro, px)
    h, l = solido.shape
    X, Z = np.meshgrid(x0 + (np.arange(l) + 0.5) / px, z1 - (np.arange(h) + 0.5) / px)
    solido[((abs(X - 45.6) < 0.2) & (Z < 10)) | (X < x0 + 0.2)] = True        # fecha as pontas para rotular
    solido |= (abs(Z - 67.4) < 0.15) & (abs(X + 62) < 5)         # tomada: separa a linha de equalização da sucção
    marca, _ = nd.label(~solido)
    em = lambda x, z, m=marca: m == m[int((z1 - z) * px), int((x - x0) * px)]
    fluxo = em(60, 0)
    assert fluxo[int((z1 - 78) * px), int((-40 - x0) * px)], 'o evaporador não chega à sucção'
    eq = (abs(X + 62) < 2.28) & (Z < 67.4) & (Z > 26) & ~solido
    yb = s['bulbo']['zb']
    frente = np.array(Image.fromarray(frente).resize((l, h), 0), bool)      # capilar e cintas passam na frente do fluido
    casca |= (abs(X - 32.8) < 0.3) & (abs(Z - yb) < 1.2)        # furo onde entra o capilar
    bm, _ = nd.label(~casca)
    bulbo = bm == bm[int((z1 - yb) * px), int((8 - x0) * px)]
    assert bulbo.sum() / px ** 2 < 800, 'a casca do bulbo está aberta'
    fluxo_v = fluxo & ~bulbo & ~casca
    fi, u, w = laplace(fluxo, fluxo & (X < 46.2) & (Z < 10), fluxo & (X < x0 + 0.6))
    regiao = np.where(bulbo, 4, np.where(eq, 5, np.where(fluxo_v, 2, 0)))
    u, w = np.where(bulbo, 0, u), np.where(bulbo, 0, w)
    livre = (fluxo_v | eq | bulbo) & ~frente
    gravar(f'{saida}/campo_circuito.png', livre, u, w, regiao, 1 - fi, px)
    fim = float(1 - fi[int((z1 - 78) * px), int((74 - x0) * px)])       # progresso onde o evaporador termina
    return {'quadro': quadro, 'fim_evaporador': round(fim, 4), 'areas_mm2': {'bulbo': round(float(bulbo.sum()) / px ** 2, 1), 'equalizacao_visivel': round(float(eq.sum()) / px ** 2, 1)}}


if __name__ == '__main__':
    entra, renders, sai = sys.argv[1:4]
    nomes = json.load(open(f'{renders}/circuito_corte_ids.json'))
    n = np.load(f'{renders}/circuito_corte_ids.npy')
    frente = np.isin(n, [int(k) for k, v in nomes.items() if 'cinta' in v or 'capilar' in v])
    s = json.load(open(f'{entra}/secao.json'))
    r = {'vet': valvula(s, sai), 'circuito': circuito(s, sai, frente)}
    json.dump(r, open(f'{sai}/campo.json', 'w'))
    print(json.dumps(r))
