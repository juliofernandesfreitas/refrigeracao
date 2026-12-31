#!/usr/bin/env python3
"""Ícone do APK experimental do Vulkan: o mesmo desenho do app, em laranja (opção C escolhida pelo proprietário).

Recolore os mipmaps de android/app/src/main/res para android/app/src/vulkanteste/res. Precisa de Pillow e numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image

RES = Path(__file__).resolve().parents[2] / 'android/app/src'
ANTIGAS = [np.array(c, float) for c in ((11, 92, 171), (255, 255, 255), (255, 138, 31))]  # fundo, desenho, centro
NOVAS = [np.array(c, float) for c in ((255, 152, 0), (38, 30, 24), (255, 255, 255))]


def recolorir(img: Image.Image) -> Image.Image:
    a = np.array(img.convert('RGBA'), dtype=float)
    rgb = a[..., :3]
    melhor, saida = np.full(rgb.shape[:2], np.inf), np.zeros_like(rgb)
    # Cada pixel é uma mistura de duas das três cores (bordas suaves): troca as pontas e mantém a proporção.
    for i, j in ((0, 1), (0, 2), (1, 2)):
        d = ANTIGAS[j] - ANTIGAS[i]
        t = np.clip(((rgb - ANTIGAS[i]) @ d) / (d @ d), 0, 1)[..., None]
        erro = ((rgb - (ANTIGAS[i] + t * d)) ** 2).sum(-1)
        usa = erro < melhor
        melhor = np.where(usa, erro, melhor)
        saida = np.where(usa[..., None], NOVAS[i] + t * (NOVAS[j] - NOVAS[i]), saida)
    a[..., :3] = saida
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


for origem in sorted((RES / 'main/res').glob('mipmap-*/ic_launcher*.png')):
    destino = RES / 'vulkanteste/res' / origem.parent.name / origem.name
    destino.parent.mkdir(parents=True, exist_ok=True)
    recolorir(Image.open(origem)).save(destino, optimize=True)
    print(destino.relative_to(RES))
