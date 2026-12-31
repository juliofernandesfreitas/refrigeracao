"""Campo-guia do desenho do fluido e empacotamento das texturas da prévia.

uso: python linha_liquido/campo.py <pasta_dos_renders> <pasta_da_previa>

ILUSTRATIVO. O campo só diz ao desenho para onde o padrão anda e o que ele contorna: é um potencial de Laplace
sobre a geometria da peça, com permeabilidades arbitrárias no núcleo, na manta e na placa. Não é resultado de
mecânica dos fluidos, não usa propriedade de refrigerante e não pode ser lido como velocidade nem como pressão.
"""
import base64
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

R, D = sys.argv[1:3]
os.makedirs(D, exist_ok=True)
G = 4          # células por mm
K_NUCLEO, K_MANTA, K_PLACA, K_MOLA = 0.05, 0.25, 0.3, 0.4   # arbitrárias: só para o desenho


def resolver(kx, kz, ativo, peso):
    """∇·(k∇φ)=0 com entrada à esquerda e saída à direita. Devolve φ e as vazões nas faces."""
    nz, nx = ativo.shape
    num = -np.ones(ativo.shape, int)
    num[ativo] = np.arange(ativo.sum())
    li, co, va = [], [], []
    diag, rhs = np.zeros(ativo.sum()), np.zeros(ativo.sum())
    tx = np.where(ativo[:, 1:] & ativo[:, :-1], 2 * kx[:, 1:] * kx[:, :-1] / (kx[:, 1:] + kx[:, :-1] + 1e-12), 0)
    tz = np.where(ativo[1:] & ativo[:-1], 2 * kz[1:] * kz[:-1] / (kz[1:] + kz[:-1] + 1e-12), 0) * peso
    for t, a, b in ((tx, num[:, :-1], num[:, 1:]), (tz, num[:-1], num[1:])):
        m = t > 0
        i, j, v = a[m], b[m], t[m]
        li += [i, j]; co += [j, i]; va += [-v, -v]
        np.add.at(diag, i, v); np.add.at(diag, j, v)
    e, s = num[:, 0][ativo[:, 0]], num[:, -1][ativo[:, -1]]
    diag[e] += 2 * kx[:, 0][ativo[:, 0]]; rhs[e] += 2 * kx[:, 0][ativo[:, 0]]
    diag[s] += 2 * kx[:, -1][ativo[:, -1]]
    diag[diag == 0] = 1
    n = len(diag)
    A = csr_matrix((np.concatenate(va + [diag]), (np.concatenate(li + [np.arange(n)]), np.concatenate(co + [np.arange(n)]))), shape=(n, n))
    phi = np.zeros(ativo.shape)
    phi[ativo] = spsolve(A, rhs)
    qx, qz = np.zeros((nz, nx + 1)), np.zeros((nz + 1, nx))
    qx[:, 1:-1] = tx * (phi[:, :-1] - phi[:, 1:])
    qz[1:-1] = tz * (phi[:-1] - phi[1:])
    qx[:, 0] = np.where(ativo[:, 0], 2 * kx[:, 0] * (1 - phi[:, 0]), 0)
    qx[:, -1] = np.where(ativo[:, -1], 2 * kx[:, -1] * phi[:, -1], 0)
    return phi, qx, qz


def transito(phi, qx, qz, ativo, area, v0):
    """Tempo de trânsito atenuado (v^0,45), seguindo as vazões de montante para jusante."""
    nz, nx = ativo.shape
    vx, vz = (qx[:, 1:] + qx[:, :-1]) / 2 / area, (qz[1:] + qz[:-1]) / 2 / area
    v = np.maximum(np.hypot(vx, vz) / v0, 0.004) ** 0.45
    tau = np.zeros(ativo.shape)
    area_c = np.broadcast_to(area, ativo.shape)
    zz, xx = np.nonzero(ativo)
    for k in np.argsort(-phi[zz, xx]):
        z, x = zz[k], xx[k]
        soma = peso = 0.0
        if qx[z, x] > 0:
            peso += qx[z, x]
            soma += qx[z, x] * (tau[z, x - 1] if x else 0)
        if qx[z, x + 1] < 0:
            peso -= qx[z, x + 1]; soma -= qx[z, x + 1] * tau[z, x + 1]
        if qz[z, x] > 0:
            peso += qz[z, x]; soma += qz[z, x] * tau[z - 1, x]
        if qz[z + 1, x] < 0:
            peso -= qz[z + 1, x]; soma -= qz[z + 1, x] * tau[z + 1, x]
        tau[z, x] = (soma / peso if peso > 1e-12 else 0) + (min(1.0, float(np.hypot(vx[z, x], vz[z, x])) * area_c[z, x] / peso) / G / v[z, x] if peso > 1e-12 else 0)
    return tau, vx, vz


def espalhar(c, ativo, voltas=10):
    """Continua o campo para dentro das paredes, para o filtro linear da GPU não puxar zero na borda."""
    c, ok = c.copy(), ativo.copy()
    for _ in range(voltas):
        s, n = np.zeros_like(c), np.zeros_like(c)
        for dz, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            o, v = np.roll(ok, (dz, dx), (0, 1)), np.roll(c, (dz, dx), (0, 1))
            s += np.where(o, v, 0); n += o
        novo = ~ok & (n > 0)
        c[novo] = (s / np.maximum(n, 1))[novo]
        ok |= novo
    return c


def reduzir(a, f, h, w):
    z = np.minimum(((np.arange(h) + 0.5) * f).astype(int), a.shape[0] - 1)
    x = np.minimum(((np.arange(w) + 0.5) * f).astype(int), a.shape[1] - 1)
    return a[z][:, x]


def linhas(vx, vz, origem, partidas, passo=0.12, maximo=9000):
    """Linhas de corrente em mm, com o tempo de trânsito atenuado em cada ponto."""
    saida = []
    for x, z in partidas:
        pts, t = [(x, z, 0.0)], 0.0
        for k in range(maximo):
            c = [[(z - origem[1]) * G - 0.5], [(x - origem[0]) * G - 0.5]]
            u = map_coordinates(vx, c, order=1, mode='nearest')[0]
            w = map_coordinates(vz, c, order=1, mode='nearest')[0]
            m = float(np.hypot(u, w))
            if m < 1e-7 or x > origem[2] - 0.3:
                break
            x, z = x + u / m * passo, z + w / m * passo
            t += passo / max(m / V0, 0.004) ** 0.45
            if k % 7 == 0:
                pts.append((x, z, t))
        saida.append([[round(float(v), 2) for v in p] for p in pts])
    return saida


def meia(c):
    return base64.b64encode(np.ascontiguousarray(c.astype(np.float16)).tobytes()).decode()


CAMPOS = {}
V0 = 1.0


def filtro():
    global V0
    j = json.load(open(f'{R}/filtro_corte.json'))
    d = np.load(f'{R}/filtro_corte.npz')
    x0, x1, z0, z1 = j['quadro']
    px = j['px_mm']
    ids = {v.split('.')[1]: int(k) for k, v in j['pecas'].items()}
    peca, prof = d['peca'][::-1], d['prof'][::-1]                    # linha 0 = z0
    w, h = int((x1 - x0) * G), int((z1 - z0) * G)
    p, pr = reduzir(peca, px / G, h, w)[h // 2:], reduzir(prof, px / G, h, w)[h // 2:]   # meia seção r>=0
    r = (np.arange(h // 2) + 0.5) / G
    X = x0 + (np.arange(w) + 0.5) / G
    k = np.zeros(p.shape)
    livre = (p > 0) & (pr < -0.12)
    k[livre] = 1
    for n, v in (('nucleo', K_NUCLEO), ('manta', K_MANTA), ('placa', K_PLACA), ('mola', K_MOLA)):
        k[(p == ids[n]) & ~((n == 'nucleo') & livre)] = v
    k[(p == ids['manta']) & (X[None] < 84) & (r[:, None] > 22)] = 0.002     # aba comprimida: quase todo o fluxo cruza o núcleo
    k[(r[:, None] < 4.77) & ((X < 2.6) | (X > 98.8))[None]] = 1
    k[(r[:, None] > 4.77) & ((X < 1.6) | (X > 99.8))[None]] = 0
    k[(r[:, None] > 3.95) & ((X < -9.5) | (X > 111.9))[None]] = 0     # aí dentro fica o tubo da linha
    ativo = k > 0
    ks = k * r[:, None]
    face = ((r[1:] + r[:-1]) / 2 / np.maximum(np.sqrt(r[1:] * r[:-1]), 1e-6))[:, None]
    phi, qx, qz = resolver(ks, ks, ativo, face)
    area = np.maximum(r[:, None], 0.1)
    V0 = (qx[:, 0][ativo[:, 0]] / r[ativo[:, 0]]).mean()
    tau, vx, vz = transito(phi, qx, qz, ativo, area, V0)
    psi = np.cumsum((qx[:, 1:] + qx[:, :-1]) / 2, 0)
    psi = np.sqrt(np.clip(psi / psi[-1].max(), 0, 1))
    nuc = (p == ids['nucleo']) & ~livre
    a, b = phi[nuc].max(), phi[nuc].min()
    queda = np.clip((a - phi) / (a - b), 0, 1)
    lin = linhas(vx, vz, (x0, 0, x1), [(x0 + 0.2, q) for q in np.linspace(0.25, 4.4, 22)])
    marcos = []
    for l in lin:    # onde cada linha entra no núcleo, sai dele e atravessa a manta
        m = [None, None, None]
        for x, z, t in l:
            c = p[min(int(abs(z) * G), h // 2 - 1), min(int((x - x0) * G), w - 1)]
            dentro = c == ids['nucleo'] and pr[min(int(abs(z) * G), h // 2 - 1), min(int((x - x0) * G), w - 1)] > -0.12
            if dentro and m[0] is None:
                m[0] = t
            if m[0] is not None and not dentro and m[1] is None:
                m[1] = t
            if c == ids['manta'] and m[2] is None:
                m[2] = t
        marcos.append(m)
    dobra = lambda c: np.concatenate([c[::-1], c])
    campo = np.stack([dobra(espalhar(c, ativo)) for c in (tau, psi, queda)], -1)
    ok = [(X[i], r[ativo[:, i]].max() if ativo[:, i].any() else 4.77) for i in range(w)]
    topo = gaussian_filter1d([q for _, q in ok], 2.0 * G, mode='nearest')
    campo = np.dstack([campo, np.repeat(topo[None], h, 0)])
    CAMPOS['filtro'] = {'w': w, 'h': h, 'quadro': j['quadro'], 'tau': float(tau[:, -1][ativo[:, -1]].mean()), 'dados': meia(campo), 'linhas': lin, 'marcos': marcos}
    print('filtro: trânsito', CAMPOS['filtro']['tau'], 'células', ativo.sum(), 'linhas até', [l[-1][0] for l in lin][:4], 'marcos', marcos[::7])


def visor(plano):
    """plano 'xz' (corte de lado) ou 'xy' (visto pelo vidro): seção com a espessura livre de fluido em cada ponto."""
    j = json.load(open(f'{R}/visor_{"corte" if plano == "xz" else "topo"}.json'))
    x0, x1, z0, z1 = j['quadro']
    w, h = int((x1 - x0) * G), int((z1 - z0) * G)
    X, Z = np.meshgrid(x0 + (np.arange(w) + 0.5) / G, z0 + (np.arange(h) + 0.5) / G)
    ax = np.abs(X)
    ri = np.where(ax < 16.2, 3.9, np.interp(ax, [47.77, 51.45, 51.5], [3.76, 4.77, 3.95]))
    corda = lambda r, d: 2 * np.sqrt(np.clip(r * r - d * d, 0, None))
    tubo = corda(ri, Z)
    if plano == 'xz':
        camara = np.where((Z > -7) & (Z < 6.6), corda(7.0, X), 0)
        post = np.where((Z > -1.6) & (Z < 6.6), corda(3.37, X), np.where(Z <= -1.6, corda(1.9, X), 0))
        esp = np.maximum(tubo, camara) - post
    else:
        rr = np.hypot(X, Z)
        esp = np.where(rr < 7, 13.6, tubo) - np.where(rr < 1.9, 13.6, np.where(rr < 3.37, 8.2, 0))
    esp = np.clip(esp, 0, None)
    ativo = esp > 0.25
    phi, qx, qz = resolver(esp, esp, ativo, 1.0)
    v0 = (qx[:, 0].sum() / esp[:, 0].sum())
    tau, vx, vz = transito(phi, qx, qz, ativo, np.maximum(esp, 0.25), v0)
    psi = np.cumsum((qx[:, 1:] + qx[:, :-1]) / 2, 0)
    psi = np.clip(psi / psi[-1].max(), 0, 1) * 2 - 1
    topo = [Z[ativo[:, i], i].max() + 0.125 if ativo[:, i].any() else 3.8 for i in range(w)]
    fundo = [Z[ativo[:, i], i].min() - 0.125 if ativo[:, i].any() else -3.8 for i in range(w)]
    topo, fundo = gaussian_filter1d(topo, 0.7 * G), gaussian_filter1d(fundo, 0.7 * G)
    for q, v in ((topo, 3.95), (fundo, -3.95)):      # no tubo da linha, encaixado na bolsa
        q[ax[0] >= 51.4] = v
    campo = np.dstack([espalhar(tau, ativo), espalhar(psi, ativo), np.repeat(fundo[None], h, 0), np.repeat(topo[None], h, 0)])
    CAMPOS['visor' if plano == 'xz' else 'visor_topo'] = {
        'w': w, 'h': h, 'quadro': j['quadro'], 'tau': float(tau[:, -1][ativo[:, -1]].mean()), 'dados': meia(campo)}
    print('visor', plano, 'trânsito', CAMPOS['visor' if plano == 'xz' else 'visor_topo']['tau'])


# As seis vistas aprovadas, com a escala de cada uma no atlas (px/mm): cabe em 4096 de largura, como o atlas da tela em escala
ATLAS = {'filtro_fechado': 12, 'filtro_miolo': 12, 'filtro_corte': 12, 'visor_topo': 19, 'visor_base': 19, 'visor_corte': 19}
MARGEM = 16     # borda repetida: sem ela as versões reduzidas misturariam a vista vizinha


def atlas():
    """Junta as vistas em três imagens com o mesmo arranjo: cor, dados (normal x, normal z, espessura livre) e peça."""
    lugar, y = {}, [0, 0]
    for n, e in ATLAS.items():
        x0, x1, z0, z1 = json.load(open(f'{R}/{n}.json'))['quadro']
        c = 0 if n.startswith('filtro') else 1
        lugar[n] = [c, y[c] + MARGEM, round((x1 - x0) * e), round((z1 - z0) * e)]
        y[c] += lugar[n][3] + 2 * MARGEM
    coluna = max(v[2] for v in lugar.values() if v[0] == 0) + 2 * MARGEM
    for v in lugar.values():
        v[0] = v[0] * coluna + MARGEM
    W, H = max(v[0] + v[2] for v in lugar.values()) + MARGEM, (max(y) + 3) // 4 * 4
    assert max(W, H) <= 4096, (W, H)
    cor, dados, peca = np.zeros((H, W, 4), np.uint8), np.zeros((H, W, 3), np.uint8), np.zeros((H, W), np.uint8)
    dados[..., :2] = 128
    for n, (x, y0, w, h) in lugar.items():
        d = np.load(f'{R}/{n}.npz')
        esp = (14.8 - d['prof'] if n == 'visor_topo' else -d['prof']) / 25.5      # no topo, profundidade abaixo do corpo
        nor = np.dstack([d['normal'][..., 0], d['normal'][..., 1], np.clip(esp, 0, 1)])
        nor[d['peca'] == 0] = (128 / 255, 128 / 255, 0)
        nor = Image.fromarray(np.rint(nor * 255).astype(np.uint8)).resize((w, h), Image.BOX)
        tudo = ((cor, Image.open(f'{R}/{n}.png').convert('RGBA').resize((w, h), Image.LANCZOS)), (dados, nor),
                (peca, Image.fromarray((d['peca'] * 16).astype(np.uint8)).resize((w, h), Image.NEAREST)))
        m = MARGEM
        for destino, im in tudo:
            a = np.asarray(im)
            destino[y0 - m:y0 + h + m, x - m:x + w + m] = np.pad(a, ((m, m), (m, m)) + ((0, 0),) * (a.ndim - 2), 'edge')
    Image.fromarray(cor).save(f'{D}/atlas_cor.webp', quality=90, method=4)
    Image.fromarray(dados).save(f'{D}/atlas_dados.webp', lossless=True, method=3)
    Image.fromarray(peca).save(f'{D}/atlas_pecas.png')
    print('atlas', W, H, lugar)
    return {'w': W, 'h': H, 'vistas': lugar}


def pecas():
    """Recorta cada peça da vista explodida e guarda onde ela fica quando montada."""
    saida = {}
    for c in ('visor', 'filtro'):
        if not os.path.exists(f'{R}/{c}_pecas.json'):
            print('falta', c, 'pecas')
            continue
        j = json.load(open(f'{R}/{c}_pecas.json'))
        for q in j['pecas']:
            im = Image.open(f"{R}/{q['arq']}.png").convert('RGBA')
            cx = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
            im.crop(cx).save(f"{D}/{q['arq']}.webp", quality=88, method=6)
            q['caixa'] = [cx[0] - j['w'] / 2, cx[1] - j['h'] / 2, cx[2] - cx[0], cx[3] - cx[1]]
        saida[c] = j
    return saida


filtro()
visor('xz')
visor('xy')
ATLAS_JSON = atlas()
PECAS = pecas()
VISTAS = {n: json.load(open(f'{R}/{n}.json')) for n in ('visor_corte', 'visor_topo', 'filtro_corte')}
VISTAS['atlas'] = ATLAS_JSON
open(f'{D}/campo.js', 'w').write('window.CAMPO=' + json.dumps(CAMPOS, separators=(',', ':')) + ';window.PECAS=' + json.dumps(PECAS) + ';window.VISTAS=' + json.dumps(VISTAS) + ';')
