"""Imagens da válvula de expansão e do bulbo para o motor Vulkan (native/shaders/valvula.glsl).

uso: python -m vet.motor <pasta_dos_renders> <pasta_da_previa>   (depois de campo.py e empacotar.py)
     python -m vet.motor --cru <pasta>   abre os já gerados e grava sem compressão, para o teste de imagem

Gera android/app/src/main/assets/cenas/camara-fria-vet.webp        cor: corte, vista externa, orifício ampliado, peças móveis e bulbo
     android/app/src/main/assets/cenas/camara-fria-vet-campo.webp  campo-guia ILUSTRATIVO: direção x e z, distância à parede, região
     native/shaders/valvula_atlas.glsl                             lugar de cada figura
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
CENAS = RAIZ / 'android/app/src/main/assets/cenas'
COR, CAMPO = CENAS / 'camara-fria-vet.webp', CENAS / 'camara-fria-vet-campo.webp'
GLSL = RAIZ / 'native/shaders/valvula_atlas.glsl'
CORTE, FORA, ORIFICIO, BULBO = 14, 8, 28, 10    # pixels por mm
QB = (-21, 54, 64, 104)                         # recorte do bulbo no desenho do circuito (x0, x1, z0, z1)
M = 16


def recorte(im, quadro, alvo):
    k = im.width / (quadro[1] - quadro[0])
    return im.crop([round(v * k) for v in (alvo[0] - quadro[0], quadro[3] - alvo[3], alvo[1] - quadro[0], quadro[3] - alvo[2])])


def reduz(im, mm, px):
    """Reduz com a cor multiplicada pelo alfa, para a borda não puxar a cor do fundo."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    a[..., :3] *= a[..., 3:]
    t = (round((mm[1] - mm[0]) * px), round((mm[3] - mm[2]) * px))
    b = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize(t, Image.BOX if im.width > t[0] else Image.BILINEAR)) for i in range(4)])
    b[..., :3] /= np.maximum(b[..., 3:], 1e-4)
    return Image.fromarray(np.rint(np.clip(b, 0, 1) * 255).astype(np.uint8))


def bulbo(renders, vista, quadro):
    """Só o bulbo, as cintas e o capilar: por baixo aparece a sucção do circuito, com o refrigerante dela."""
    im = Image.open(renders / f'{vista}.png').convert('RGBA')
    nomes = json.loads((renders / f'{vista}_ids.json').read_text())
    a = np.array(im)
    a[~np.isin(np.load(renders / f'{vista}_ids.npy'), [int(k) for k, v in nomes.items() if 'bulbo' in v or 'capilar' in v]), 3] = 0
    return reduz(recorte(Image.fromarray(a), quadro, QB), QB, BULBO)


def main(renders, previa):
    v = json.loads((previa / 'vista.json').read_text())
    vet, det = v['vet'], v['det']
    abre = lambda n: Image.open(renders / f'{n}.png').convert('RGBA')
    folha = Image.open(previa / 'moveis.webp').convert('RGBA')
    figuras = {'VC': reduz(abre('fundo'), vet, CORTE), 'VF': reduz(abre('fora'), vet, FORA), 'VO': reduz(abre('det_fundo'), det, ORIFICIO),
               'BC': bulbo(renders, 'circuito_corte', v['circuito']), 'BF': bulbo(renders, 'circuito_fora', v['circuito'])}
    y1 = figuras['VC'].height + 3 * M
    x1 = figuras['VC'].width + 3 * M
    lugar = {'VC': (M, M), 'VO': (M, y1), 'VF': (x1, M)}
    lugar['BC'] = (x1, 3 * M + figuras['VF'].height)
    lugar['BF'] = (x1, lugar['BC'][1] + figuras['BC'].height + 2 * M)
    x0 = x, y, alto = lugar['VO'][0] + figuras['VO'].width + 2 * M, y1, 0
    pecas = {k: q for k, q in v['moveis'].items() if k not in ('agulha', 'mola_orificio')}
    for k, q in sorted(pecas.items(), key=lambda i: i[1]['mm'][2] - i[1]['mm'][3]):
        u = q['uv']
        im = folha.crop([round(t * folha.width) for t in (u[0], u[1], u[0] + u[2], u[1] + u[3])])
        im = reduz(im, q['mm'], ORIFICIO if k.startswith('d_') else CORTE)
        if x + im.width + M > x1:
            x, y, alto = x0[0], y + alto + 8, 0
        figuras[k], lugar[k] = im, (x, y)
        x, alto = x + im.width + 8, max(alto, im.height)
    W = (max(lugar[k][0] + f.width for k, f in figuras.items()) + M + 15) // 16 * 16
    H = (max(lugar[k][1] + f.height for k, f in figuras.items()) + M + 15) // 16 * 16
    assert max(W, H) <= 4096, (W, H)
    cor, ocupado = np.zeros((H, W, 4), np.uint8), np.zeros((H, W), bool)
    for k, f in figuras.items():
        x, y = lugar[k]
        assert not ocupado[y:y + f.height, x:x + f.width].any(), f'{k} por cima de outra figura'
        ocupado[y:y + f.height, x:x + f.width] = True
        cor[y:y + f.height, x:x + f.width] = np.asarray(f)
    Image.fromarray(cor).save(COR, quality=90, alpha_quality=100, method=6)

    def guia(nome):   # as duas metades do PNG da prévia num RGBA só; o progresso ao longo do evaporador não é usado aqui
        a = np.asarray(Image.open(previa / f'{nome}.png').convert('RGB'))
        return np.dstack([a[:, :a.shape[1] // 2], a[:, a.shape[1] // 2:, 0]])
    a, c = guia('campo_vet'), v['campo']
    b = np.asarray(recorte(Image.fromarray(guia('campo_circuito')), c['circuito']['quadro'], QB))
    t = np.zeros((a.shape[0] + b.shape[0] + 4, max(a.shape[1], b.shape[1]), 4), np.uint8)
    t[:a.shape[0], :a.shape[1]] = a
    t[a.shape[0] + 4:, :b.shape[1]] = b
    Image.fromarray(t).save(CAMPO, lossless=True, exact=True, method=6)   # exact: o quarto canal não é transparência

    vec = lambda q: f"vec4({', '.join(f'{x:.6f}' for x in q)})"
    uv = lambda x, y, w, h, W, H: vec((x / W, y / H, w / W, h / H))
    s = '// Gerado por modelagem/vet/motor.py. Nao editar.\n// Q*: quadro em mm (x0, x1, z0, z1). U*: canto e tamanho em fracao da textura.\n'
    for k, q in (('VET', vet), ('DET', det), ('BULBO', QB), ('CV', c['vet']['quadro'])):
        s += f'const vec4 Q_{k} = {vec(q)};\n'
    for k, f in figuras.items():
        n = k.upper()
        if k in pecas:
            s += f"const vec4 Q_{n} = {vec(pecas[k]['mm'])};\n"
        s += f'const vec4 U_{n} = {uv(*lugar[k], f.width, f.height, W, H)};\n'
    s += f'const vec4 U_CV = {uv(0, 0, a.shape[1], a.shape[0], t.shape[1], t.shape[0])};\n'
    s += f'const vec4 U_CB = {uv(0, a.shape[0] + 4, b.shape[1], b.shape[0], t.shape[1], t.shape[0])};\n'
    s += f'const float PX_CORTE = {CORTE}.0, PX_FORA = {FORA}.0, PX_ORIFICIO = {ORIFICIO}.0, PX_BULBO = {BULBO}.0;  // pixels por milimetro\n'
    GLSL.write_text(s)
    print((W, H), t.shape, [f'{p.name} {p.stat().st_size / 1e3:.0f} kB' for p in (COR, CAMPO)])


def cru(pasta):
    a = np.asarray(Image.open(COR).convert('RGBA')).astype(np.uint16)
    a[..., :3] = (a[..., :3] * a[..., 3:] + 127) // 255
    c = np.asarray(Image.open(CAMPO).convert('RGBA'))
    a.astype(np.uint8).tofile(pasta / 'vet.rgba')
    c.tofile(pasta / 'vet-campo.rgba')
    (pasta / 'vet.txt').write_text(f'{a.shape[1]} {a.shape[0]} {c.shape[1]} {c.shape[0]}\n')


if __name__ == '__main__':
    cru(Path(sys.argv[2])) if sys.argv[1] == '--cru' else main(Path(sys.argv[1]), Path(sys.argv[2]))
