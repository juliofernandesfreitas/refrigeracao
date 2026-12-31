"""Imagens do separador, do acumulador, do tanque de líquido e da solenoide para o motor Vulkan (vasos.glsl e solenoide.glsl).

uso: python -m vasos.motor <pasta_dos_renders> <pasta_da_previa>   (depois de campo.py; com os renders e o campo da solenoide nas mesmas pastas)
     python -m vasos.motor --cru <pasta>   abre os já gerados e grava sem compressão, para o teste de imagem

Gera android/app/src/main/assets/cenas/camara-fria-vasos.webp        cor: os cortes, as peças móveis e a solenoide por fora
     android/app/src/main/assets/cenas/camara-fria-vasos-campo.webp  campo-guia ILUSTRATIVO: direção x e z, distância à parede, região
     native/shaders/vasos_atlas.glsl                                 lugar de cada figura
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
CENAS = RAIZ / 'android/app/src/main/assets/cenas'
COR, CAMPO = CENAS / 'camara-fria-vasos.webp', CENAS / 'camara-fria-vasos-campo.webp'
GLSL = RAIZ / 'native/shaders/vasos_atlas.glsl'
QUADRO = {'separador': (-100, 92, -6, 270), 'acumulador': (-72, 72, -24, 336), 'tanque': (-146, 118, -6, 566)}   # mm da peça: x0, x1, z0, z1
PX = {'separador': 6, 'acumulador': 6, 'tanque': 4}
SIGLA = {'separador': 'SEP', 'acumulador': 'ACU', 'tanque': 'TAN'}
SOL, SOL_FLUIDO, PX_SOL_RENDER, PX_SOL, PX_SOL_FORA = (-60, 76, -18, 82), (-60, 76, -6, 70), 14, 10, 5   # solenoide: quadro em mm, a parte dele que tem fluido e pixels por mm
M = 16


def recorte(arquivo, q, k):
    im = Image.open(arquivo).convert('RGBA')
    x0, y0, x1, y1 = im.getchannel('A').getbbox()
    x0, y0, x1, y1 = max(0, x0 - 6), max(0, y0 - 6), min(im.width, x1 + 6), min(im.height, y1 + 6)
    return im.crop((x0, y0, x1, y1)), (q[0] + x0 / k, q[0] + x1 / k, q[3] - y1 / k, q[3] - y0 / k)


def premultiplicada(im):   # para reduzir sem franja escura nas bordas
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    return Image.fromarray(np.round(a).astype(np.uint8))


def reta(im):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = np.minimum(255, a[..., :3] * 255 / np.maximum(a[..., 3:], 1))
    return Image.fromarray(np.round(a).astype(np.uint8))


def main(renders, previa):
    figuras, quadro = {}, {}
    for p, s in SIGLA.items():
        figuras[s], quadro[s] = Image.open(renders / f'{p}_corte.png').convert('RGBA'), QUADRO[p]
    q, k = QUADRO['separador'], PX['separador']
    for v in ('boia', 'agulha', 'malha'):   # só o pedaço que tem desenho
        figuras[v.upper()], quadro[v.upper()] = recorte(renders / f'separador_{v}.png', q, k)
    for v, n in (('nucleo', 'NUCLEO'), ('diafragma', 'PRATO'), ('mola', 'MOLA_SOL')):
        figuras[n], quadro[n] = recorte(renders / f'solenoide_{v}.png', SOL, PX_SOL_RENDER)
    for v, n, k in (('corte', 'SOL', PX_SOL), ('fora', 'SOL_FORA', PX_SOL_FORA)):
        im = premultiplicada(Image.open(renders / f'solenoide_{v}.png').convert('RGBA'))
        figuras[n], quadro[n] = reta(im.resize((round((SOL[1] - SOL[0]) * k), round((SOL[3] - SOL[2]) * k)), Image.LANCZOS)), SOL
    f = figuras
    xs = f['TAN'].width + 3 * M
    xa = xs + f['SEP'].width + 2 * M
    ym = M + f['SEP'].height + 2 * M
    lugar = {'TAN': (M, M), 'SEP': (xs, M), 'ACU': (xa, M), 'BOIA': (xs, ym), 'AGULHA': (xs + f['BOIA'].width + 2 * M, ym), 'MALHA': (xa + f['ACU'].width + 2 * M, M)}
    yb = M + f['TAN'].height + 2 * M   # a solenoide fica embaixo de tudo
    xb = M + f['SOL'].width + 2 * M
    xc = xb + f['SOL_FORA'].width + 2 * M
    lugar |= {'SOL': (M, yb), 'SOL_FORA': (xb, yb), 'NUCLEO': (xc, yb), 'PRATO': (xb, yb + f['SOL_FORA'].height + 2 * M),
              'MOLA_SOL': (xc + f['NUCLEO'].width + 2 * M, yb)}
    W = (max(lugar[n][0] + i.width for n, i in f.items()) + M + 15) // 16 * 16
    H = (max(lugar[n][1] + i.height for n, i in f.items()) + M + 15) // 16 * 16
    assert max(W, H) <= 4096, (W, H)
    cor, ocupado = np.zeros((H, W, 4), np.uint8), np.zeros((H, W), bool)
    for n, i in f.items():
        x, y = lugar[n]
        assert not ocupado[y:y + i.height, x:x + i.width].any(), f'{n} por cima de outra figura'
        ocupado[y:y + i.height, x:x + i.width] = True
        cor[y:y + i.height, x:x + i.width] = np.asarray(i)
    Image.fromarray(cor).save(COR, quality=90, alpha_quality=100, method=6)

    campos, y, guia = {}, 0, {}
    for p, s in SIGLA.items():   # as duas metades do PNG da prévia num RGBA só; o progresso não é usado aqui
        a = np.asarray(Image.open(previa / f'campo_{p}.png').convert('RGB'))
        campos[s] = np.dstack([a[:, :a.shape[1] // 2], a[:, a.shape[1] // 2:, 0]])
        guia[s] = y
        y += campos[s].shape[0] + 4
    a = np.asarray(Image.open(previa / 'campo_solenoide.png').convert('RGB'))   # um pixel sim, outro não
    campos['SOL'], guia['SOL'] = np.dstack([a[:, :a.shape[1] // 2], a[:, a.shape[1] // 2:, 0]])[(SOL[3] - SOL_FLUIDO[3]) * 10:(SOL[3] - SOL_FLUIDO[2]) * 10:2, ::2], y
    y += campos['SOL'].shape[0] + 4
    assert y - 4 <= 4096, y
    t = np.zeros((y - 4, max(c.shape[1] for c in campos.values()), 4), np.uint8)
    for s, c in campos.items():
        t[guia[s]:guia[s] + c.shape[0], :c.shape[1]] = c
    Image.fromarray(t).save(CAMPO, lossless=True, exact=True, method=6)   # exact: o quarto canal não é transparência

    vec = lambda v: f"vec4({', '.join(f'{x:.6f}' for x in v)})"
    s = '// Gerado por modelagem/vasos/motor.py. Nao editar.\n// Q*: quadro em mm (x0, x1, z0, z1). U*, C*: canto e tamanho em fracao da cor e do campo-guia.\n'
    for n, i in f.items():
        s += f'const vec4 Q_{n} = {vec(quadro[n])}, U_{n} = {vec((lugar[n][0] / W, lugar[n][1] / H, i.width / W, i.height / H))};\n'
    for n, c in campos.items():
        s += f'const vec4 C_{n} = {vec((0, guia[n] / t.shape[0], c.shape[1] / t.shape[1], c.shape[0] / t.shape[0]))};\n'
    s += f'const vec4 Q_SOL_FLUIDO = {vec(SOL_FLUIDO)};\n'
    s += f"const float PX_VASO = {PX['separador']}.0, PX_TAN = {PX['tanque']}.0, PX_SOL = {PX_SOL}.0, PX_SOL_FORA = {PX_SOL_FORA}.0, PX_SOL_MOVEL = {PX_SOL_RENDER}.0;  // pixels por milimetro\n"
    GLSL.write_text(s)
    print((W, H), t.shape, [f'{p.name} {p.stat().st_size / 1e3:.0f} kB' for p in (COR, CAMPO)])


def cru(pasta):
    a = np.asarray(Image.open(COR).convert('RGBA')).astype(np.uint16)
    a[..., :3] = (a[..., :3] * a[..., 3:] + 127) // 255
    c = np.asarray(Image.open(CAMPO).convert('RGBA'))
    a.astype(np.uint8).tofile(pasta / 'vasos.rgba')
    c.tofile(pasta / 'vasos-campo.rgba')
    (pasta / 'vasos.txt').write_text(f'{a.shape[1]} {a.shape[0]} {c.shape[1]} {c.shape[0]}\n')


if __name__ == '__main__':
    cru(Path(sys.argv[2])) if sys.argv[1] == '--cru' else main(Path(sys.argv[1]), Path(sys.argv[2]))
