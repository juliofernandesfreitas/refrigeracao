"""Imagem dos pressostatos KP5 e ACB para o motor Vulkan (native/shaders/pressostatos.glsl).

uso: python -m pressostatos.motor <pasta_dos_renders>
     python -m pressostatos.motor --cru <pasta>   abre a já gerada e grava sem compressão, para o teste de imagem

Gera android/app/src/main/assets/cenas/camara-fria-pressostatos.webp   cortes, peças móveis e vistas externas
     native/shaders/pressostatos_atlas.glsl                            lugar de cada figura
Os números dos terminais e as duas escalas da tampa do KP5 são escritos aqui; os ponteiros, que andam, ficam no shader.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
COR = RAIZ / 'android/app/src/main/assets/cenas/camara-fria-pressostatos.webp'
GLSL = RAIZ / 'native/shaders/pressostatos_atlas.glsl'
QUADRO = {'kp5': ((-4, 88, -34, 74), 12), 'acb': ((-16, 16, -3, 66), 20)}   # os mesmos de vasos/render.py: mm e pixels por mm
CAMADAS = {'kp5': 'corte estribo fole mola mola_f mola_dif mola_dif_f porca porca_dif braco eixos gatilho contato'.split(),
           'acb': 'corte disco mola mola_f contato eixo'.split()}
M, LARGURA = 16, 2400
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def escreve(im, q, k, textos):
    d = ImageDraw.Draw(im)
    for s, x, z, tam, cor, ancora in textos:
        d.text(((x - q[0]) * k, (q[3] - z) * k), s, font=ImageFont.truetype(FONTE, round(tam * k)), fill=cor, anchor=ancora)


def escalas(im, q, k):
    """Duas escalas da tampa: desarme (8 a 32 bar) e diferencial (1,8 a 6 bar), de z = 19 a z = 46."""
    d, preto = ImageDraw.Draw(im), (27, 27, 27, 255)
    for x, a, b, marcas, nome, l in ((24.5, 8, 32, (8, 14, 20, 26, 32), 'bar', 21), (44.5, 1.8, 6, (2, 3, 4, 5, 6), 'dif.', 11)):
        caixa = lambda x0, z0, w, h, cor: d.rectangle([(x0 - q[0]) * k, (q[3] - z0 - h) * k, (x0 + w - q[0]) * k, (q[3] - z0) * k], fill=cor)
        caixa(x - l / 2, 16, l, 38, (244, 241, 234, 255))
        escreve(im, q, k, [(nome, x, 50.6, 3.4, preto, 'mm')])
        for m in marcas:
            z = 19 + 27 * (m - a) / (b - a)
            caixa(x - l / 2 + 1, z - .15, 3, .3, preto)
            escreve(im, q, k, [(str(m), x + l / 2 - 1, z, 3.4, preto, 'rm')])


def metade(im):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255   # sem franja escura nas bordas
    a = np.asarray(Image.fromarray(np.round(a).astype(np.uint8)).resize((im.width // 2, im.height // 2), Image.LANCZOS)).astype(np.float32)
    a[..., :3] = np.minimum(255, a[..., :3] * 255 / np.maximum(a[..., 3:], 1))
    return Image.fromarray(np.round(a).astype(np.uint8))


def recorte(im, q, k):
    x0, y0, x1, y1 = im.getchannel('A').getbbox()
    x0, y0, x1, y1 = max(0, x0 - 4), max(0, y0 - 4), min(im.width, x1 + 4), min(im.height, y1 + 4)
    return im.crop((x0, y0, x1, y1)), (q[0] + x0 / k, q[0] + x1 / k, q[3] - y1 / k, q[3] - y0 / k)


def main(renders):
    fig, quadro = {}, {}
    for p, (q, k) in QUADRO.items():
        for c in [*CAMADAS[p], 'fora']:
            im = Image.open(renders / f'{p}_{c}.png').convert('RGBA')
            if (p, c) == ('kp5', 'corte'):
                escreve(im, q, k, [(s, x, 22.6, 4.4, (255, 255, 255, 255), 'mm') for s, x in (('4', 56), ('2', 66), ('1', 76))])
            if (p, c) == ('kp5', 'fora'):
                escalas(im, q, k)
            if c == 'fora':
                im, k = metade(im), k / 2
            n = f'{p}_{c}'.upper()
            fig[n], quadro[n] = recorte(im, q, k)
    lugar, x, y, alto = {}, M, M, 0
    for n in sorted(fig, key=lambda n: -fig[n].height):   # em prateleiras, da mais alta para a mais baixa
        if x + fig[n].width + M > LARGURA:
            x, y, alto = M, y + alto + 2 * M, 0
        lugar[n] = (x, y)
        x, alto = x + fig[n].width + 2 * M, max(alto, fig[n].height)
    W, H = LARGURA, (y + alto + M + 15) // 16 * 16
    assert H <= 4096, H
    cor = np.zeros((H, W, 4), np.uint8)
    for n, i in fig.items():
        px, py = lugar[n]
        cor[py:py + i.height, px:px + i.width] = np.asarray(i)
    Image.fromarray(cor).save(COR, quality=90, alpha_quality=100, method=6)
    vec = lambda v: f"vec4({', '.join(f'{a:.6f}' for a in v)})"
    s = '// Gerado por modelagem/pressostatos/motor.py. Nao editar.\n// Q*: quadro em mm (x0, x1, z0, z1). U*: canto e tamanho em fracao da imagem.\n'
    for n, i in fig.items():
        s += f'const vec4 Q_{n} = {vec(quadro[n])}, U_{n} = {vec((lugar[n][0] / W, lugar[n][1] / H, i.width / W, i.height / H))};\n'
    s += f"const float PX_KP5 = {QUADRO['kp5'][1]}.0, PX_ACB = {QUADRO['acb'][1]}.0;  // pixels por milimetro; por fora, a metade\n"
    GLSL.write_text(s)
    print((W, H), f'{COR.stat().st_size / 1e3:.0f} kB')


def cru(pasta):
    a = np.asarray(Image.open(COR).convert('RGBA')).astype(np.uint16)
    a[..., :3] = (a[..., :3] * a[..., 3:] + 127) // 255
    a.astype(np.uint8).tofile(pasta / 'pressostatos.rgba')
    (pasta / 'pressostatos.txt').write_text(f'{a.shape[1]} {a.shape[0]}\n')


if __name__ == '__main__':
    cru(Path(sys.argv[2])) if sys.argv[1] == '--cru' else main(Path(sys.argv[1]))
