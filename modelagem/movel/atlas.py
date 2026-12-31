"""Atlas da tela em escala para o motor Vulkan: as mesmas imagens do Canvas 2D, lado a lado num arquivo só.

Uso: python modelagem/movel/atlas.py              gera os arquivos abaixo
     python modelagem/movel/atlas.py --cru <pasta>  abre os já gerados e grava sem compressão, para os testes
                                                    de imagem do motor (native/tests/vk_mecanismo_render_test.cpp)
Lê   src/ui/simulador/escala/imagens/*.webp
Gera android/app/src/main/assets/cenas/camara-fria.webp   (imagem)
     android/app/src/main/assets/cenas/camara-fria-mascaras.webp (m1 e m2 lado a lado, sem perda)
     src/ui/simulador/native/atlasEscala.json             (tamanho e lugar de cada imagem, em pixels)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / 'src/ui/simulador/escala/imagens'
ATLAS = RAIZ / 'android/app/src/main/assets/cenas/camara-fria.webp'
MASCARAS_JUNTAS = ATLAS.with_name(f'{ATLAS.stem}-mascaras.webp')
REGIOES = RAIZ / 'src/ui/simulador/native/atlasEscala.json'
# A ordem de MechanismPicture (native/vk_engine/render2d/cena.hpp)
PECAS = ('fundo', 'giro', 'barra', 'p1a', 'p1b', 'p2a', 'p2b', 'b1cabeca', 'b1haste', 'b2cabeca', 'b2haste')
LARGURA = 4096
# Borda repetida em volta de cada imagem: sem ela, as versões reduzidas misturariam a vizinha.
MARGEM = 16
# O atlas cabe em 4096 x 4096, o maior tamanho que todo aparelho com Vulkan aceita. Os trocadores
# ficam com 3/4: ainda mais de um ponto da imagem por ponto da tela com o circuito inteiro.
REDUZIR = {'evaporador-corpo': 0.75, 'evaporador-grade': 0.75, 'condensador-corpo': 0.75, 'condensador-grade': 0.75}
MASCARAS = ('m1', 'm2')
FORA = {'parado', *MASCARAS}


def nome(arquivo: Path) -> str:
    return arquivo.stem.removeprefix('mtz80-')


def abrir(arquivo: Path) -> Image.Image:
    im = Image.open(arquivo).convert('RGBA')
    k = REDUZIR.get(nome(arquivo))
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS) if k else im


def arrumar(tamanhos: dict[str, tuple[int, int]]) -> tuple[dict[str, tuple[int, int]], int]:
    """Põe cada retângulo, do mais alto ao mais baixo, no ponto livre mais alto (linha do horizonte)."""
    chao = [(0, 0, LARGURA)]  # x, y, largura
    lugar = {}
    for n, (w, h) in sorted(tamanhos.items(), key=lambda t: (-t[1][1], -t[1][0], t[0])):
        w, h = w + 2 * MARGEM, h + 2 * MARGEM
        melhor = None
        for i, (x, _, _) in enumerate(chao):
            if x + w > LARGURA:
                continue
            y, j, falta = 0, i, w
            while falta > 0:
                y = max(y, chao[j][1])
                falta -= chao[j][2]
                j += 1
            if melhor is None or (y, x) < melhor:
                melhor = (y, x)
        y, x = melhor
        lugar[n] = (x + MARGEM, y + MARGEM)
        novo = []
        for cx, cy, cw in chao:
            if cx + cw <= x or cx >= x + w:
                novo.append((cx, cy, cw))
                continue
            if cx < x:
                novo.append((cx, cy, x - cx))
            if cx + cw > x + w:
                novo.append((x + w, cy, cx + cw - x - w))
        novo.append((x, y + h, w))
        chao = sorted(novo)
    return lugar, max(y for _, y, _ in chao)


def cru(pasta: Path) -> None:
    dados = json.loads(REGIOES.read_text())
    atlas = np.asarray(Image.open(ATLAS).convert('RGBA')).astype(np.uint16)
    atlas[..., :3] = (atlas[..., :3] * atlas[..., 3:] + 127) // 255
    mascaras = Image.open(MASCARAS_JUNTAS).convert('RGBA')
    atlas.astype(np.uint8).tofile(pasta / 'atlas.rgba')
    np.asarray(mascaras).tofile(pasta / 'mascaras.rgba')
    w, h = dados['largura'], dados['altura']
    linhas = [f'{w} {h} {mascaras.width} {mascaras.height}']
    for n in PECAS:
        x, y, lw, lh = dados['recortes'][n]
        linhas.append(f'{x / w} {y / h} {(x + lw) / w} {(y + lh) / h}')
    (pasta / 'recortes.txt').write_text('\n'.join(linhas) + '\n')


def main() -> None:
    imagens = {nome(a): abrir(a) for a in sorted(ORIGEM.glob('*.webp')) if nome(a) not in FORA}
    lugar, altura = arrumar({n: im.size for n, im in imagens.items()})
    altura = (altura + 15) // 16 * 16
    assert altura <= LARGURA, f'O atlas passou de {LARGURA} pixels de altura: {altura}'
    atlas = np.zeros((altura, LARGURA, 4), np.uint8)
    for n, im in imagens.items():
        x, y = lugar[n]
        cheia = np.pad(np.asarray(im), ((MARGEM, MARGEM), (MARGEM, MARGEM), (0, 0)), mode='edge')
        atlas[y - MARGEM:y + im.height + MARGEM, x - MARGEM:x + im.width + MARGEM] = cheia
    ATLAS.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(atlas).save(ATLAS, quality=92, alpha_quality=100, method=6)
    # Cada canal é um recorte: compressão com perda misturaria um no outro
    mascaras = [np.asarray(Image.open(ORIGEM / f'mtz80-{n}.webp').convert('RGB')) for n in MASCARAS]
    Image.fromarray(np.concatenate(mascaras, axis=1)).save(MASCARAS_JUNTAS, lossless=True)
    dados = {
        'nome': ATLAS.stem, 'largura': LARGURA, 'altura': altura,
        'recortes': {n: [*lugar[n], *im.size] for n, im in sorted(imagens.items())},
    }
    REGIOES.write_text(
        json.dumps(dados, indent=1).replace('[\n   ', '[').replace(',\n   ', ', ').replace('\n  ]', ']') + '\n')
    print(f'{LARGURA} x {altura}, {ATLAS.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    cru(Path(sys.argv[2])) if len(sys.argv) == 3 and sys.argv[1] == '--cru' else main()
