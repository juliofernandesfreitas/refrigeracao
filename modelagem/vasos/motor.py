"""Imagens do separador, do acumulador e do reservatório para o motor Vulkan (native/shaders/vasos.glsl).

uso: python -m vasos.motor <pasta_dos_renders> <pasta_da_previa>   (depois de campo.py)
     python -m vasos.motor --cru <pasta>   abre os já gerados e grava sem compressão, para o teste de imagem

Gera android/app/src/main/assets/cenas/camara-fria-vasos.webp        cor: os três cortes, a boia, a agulha e a malha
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
QUADRO = {'separador': (-100, 92, -6, 270), 'acumulador': (-72, 72, -24, 336), 'reservatorio': (-24, 552, -16, 258)}   # mm da peça: x0, x1, z0, z1
PX = {'separador': 6, 'acumulador': 6, 'reservatorio': 4}
SIGLA = {'separador': 'SEP', 'acumulador': 'ACU', 'reservatorio': 'RES'}
M = 16


def main(renders, previa):
    figuras, quadro = {}, {}
    for p, s in SIGLA.items():
        figuras[s], quadro[s] = Image.open(renders / f'{p}_corte.png').convert('RGBA'), QUADRO[p]
    q, k = QUADRO['separador'], PX['separador']
    for v in ('boia', 'agulha', 'malha'):   # só o pedaço que tem desenho
        im = Image.open(renders / f'separador_{v}.png').convert('RGBA')
        x0, y0, x1, y1 = im.getchannel('A').getbbox()
        x0, y0, x1, y1 = max(0, x0 - 6), max(0, y0 - 6), min(im.width, x1 + 6), min(im.height, y1 + 6)
        figuras[v.upper()] = im.crop((x0, y0, x1, y1))
        quadro[v.upper()] = (q[0] + x0 / k, q[0] + x1 / k, q[3] - y1 / k, q[3] - y0 / k)
    f, y1 = figuras, figuras['RES'].height + 3 * M
    xa = f['SEP'].width + 3 * M
    xm = xa + f['ACU'].width + 2 * M
    lugar = {'RES': (M, M), 'SEP': (M, y1), 'ACU': (xa, y1), 'BOIA': (M, y1 + f['SEP'].height + 2 * M),
             'AGULHA': (M + f['BOIA'].width + 2 * M, y1 + f['SEP'].height + 2 * M), 'MALHA': (xm, y1)}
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
    s += f"const float PX_VASO = {PX['separador']}.0, PX_RES = {PX['reservatorio']}.0;  // pixels por milimetro\n"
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
