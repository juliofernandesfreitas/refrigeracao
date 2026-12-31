#!/usr/bin/env python3
"""
Gera o atlas SDF do texto do simulador Vulkan a partir da fonte do próprio app (Atkinson Hyperlegible
Next, SIL OFL; símbolos que ela não tem vêm da DejaVu Sans). Roda só em desenvolvimento, na raiz do
repositório, depois de `npm ci`; precisa de Pillow e numpy:

    python3 tools/simulador/gerar_atlas_sdf.py

Saídas versionadas:
    native/assets/fonte_sdf.r8                       atlas de 1 canal, LARGURA x ALTURA
    native/vk_engine/render2d/fonte_sdf_metricas.hpp  posição e métricas de cada glifo

Valor 0,5 = borda da letra; acima é dentro. A distância cobre +-ABERTURA texels do atlas.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONTE = "node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-{}-wght-normal.woff2"
RESERVA = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
CARACTERES = ([chr(c) for c in range(32, 127)]
              + list("ÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüçªº°·×÷±²³µ½–—‘’“”•…→←↑↓Δ≥≤≈"))
EM = 40        # tamanho do corpo no atlas, em texels
ABERTURA = 6   # alcance da distância, em texels
SS = 4         # superamostragem
LARGURA = 512


def fontes():
    lista = []
    for subconjunto in ("latin", "latin-ext"):
        f = ImageFont.truetype(FONTE.format(subconjunto), EM * SS)
        f.set_variation_by_name("SemiBold")
        lista.append(f)
    lista.append(ImageFont.truetype(RESERVA, EM * SS))
    return lista


def tem(fonte, c):
    """A fonte desenha o caractere (e não o quadrado de 'não encontrado')."""
    if c == " ":
        return True
    falta = fonte.getmask("\uffff")
    m = fonte.getmask(c)
    return m.getbbox() is not None and (m.size != falta.size or bytes(m) != bytes(falta))


def distancia(mascara, w, h):
    """SDF em resolução do atlas: distância ao contorno medida na máscara superamostrada."""
    m = np.pad(mascara, 1)
    dentro = m[1:-1, 1:-1]
    borda = np.zeros_like(dentro)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        borda |= dentro & ~m[1 + dy:m.shape[0] - 1 + dy, 1 + dx:m.shape[1] - 1 + dx]
    by, bx = np.nonzero(borda)
    ys, xs = (np.arange(h) + 0.5) * SS - 0.5, (np.arange(w) + 0.5) * SS - 0.5
    gx, gy = np.meshgrid(xs, ys)
    pontos = np.stack([gx.ravel(), gy.ravel()], axis=1)
    melhor = np.full(len(pontos), np.inf)
    for i in range(0, len(bx), 512):
        d = (pontos[:, None, 0] - bx[None, i:i + 512]) ** 2 + (pontos[:, None, 1] - by[None, i:i + 512]) ** 2
        melhor = np.minimum(melhor, d.min(axis=1))
    sinal = np.where(dentro[np.round(gy).astype(int), np.round(gx).astype(int)].ravel(), 1.0, -1.0)
    valor = 0.5 + sinal * (np.sqrt(melhor) / SS) / (2 * ABERTURA)
    return (np.clip(valor, 0, 1) * 255 + 0.5).astype(np.uint8).reshape(h, w)


def main():
    lista = fontes()
    glifos = []
    for c in sorted(set(CARACTERES), key=ord):
        fonte = next((f for f in lista if tem(f, c)), None)
        if fonte is None:
            raise SystemExit(f"Sem desenho para U+{ord(c):04X}")
        avanco = fonte.getlength(c) / SS
        # Coordenadas relativas ao começo da linha de base.
        caixa = fonte.getbbox(c, anchor="ls")
        if c.isspace() or caixa[2] <= caixa[0]:
            glifos.append((ord(c), None, 0, 0, avanco))
            continue
        x0, y0 = int(np.floor(caixa[0] / SS)) - ABERTURA, int(np.floor(caixa[1] / SS)) - ABERTURA
        w = int(np.ceil(caixa[2] / SS)) + ABERTURA - x0
        h = int(np.ceil(caixa[3] / SS)) + ABERTURA - y0
        imagem = Image.new("L", (w * SS, h * SS), 0)
        ImageDraw.Draw(imagem).text((-x0 * SS, -y0 * SS), c, font=fonte, fill=255, anchor="ls")
        glifos.append((ord(c), distancia(np.array(imagem) > 127, w, h), x0, y0, avanco))

    # Empacotamento em prateleiras.
    posicoes, x, y, linha = {}, 0, 0, 0
    for cp, sdf, *_ in sorted(glifos, key=lambda g: -(g[1].shape[0] if g[1] is not None else 0)):
        if sdf is None:
            continue
        h, w = sdf.shape
        if x + w > LARGURA:
            x, y, linha = 0, y + linha + 1, 0
        posicoes[cp] = (x, y)
        x, linha = x + w + 1, max(linha, h)
    altura = (y + linha + 3) // 4 * 4
    atlas = np.zeros((altura, LARGURA), np.uint8)
    for cp, sdf, *_ in glifos:
        if sdf is not None:
            px, py = posicoes[cp]
            atlas[py:py + sdf.shape[0], px:px + sdf.shape[1]] = sdf
    atlas.tofile("native/assets/fonte_sdf.r8")

    # Meio visual da linha (como textBaseline 'middle' do Canvas): metade das maiúsculas acima da base.
    meio = -lista[0].getbbox("H", anchor="ls")[1] / SS / 2 / EM
    linhas = []
    for cp, sdf, x0, y0, avanco in glifos:
        px, py = posicoes.get(cp, (0, 0))
        h, w = sdf.shape if sdf is not None else (0, 0)
        linhas.append(f"    {{0x{cp:04X}, {px}, {py}, {w}, {h}, {x0 / EM:.5f}F, {y0 / EM:.5f}F, {avanco / EM:.5f}F}},")
    with open("native/vk_engine/render2d/fonte_sdf_metricas.hpp", "w", encoding="utf-8") as f:
        f.write(f"""#pragma once

// GERADO por tools/simulador/gerar_atlas_sdf.py -- nao editar a mao.
#include <cstdint>

namespace refsim::render2d::fonte {{

struct Glifo {{
    std::uint32_t cp;
    std::uint16_t x, y, w, h;          // retangulo no atlas, em texels
    float dx, dy, avanco;              // em unidades do corpo (em), a partir da linha de base
}};

inline constexpr std::uint32_t kLargura = {LARGURA};
inline constexpr std::uint32_t kAltura = {altura};
inline constexpr float kEm = {EM}.0F;
inline constexpr float kAbertura = {ABERTURA}.0F;
/** Distancia do meio visual da linha ate a linha de base, em em. */
inline constexpr float kMeio = {meio:.5f}F;

/** Em ordem de codigo, para busca binaria. */
inline constexpr Glifo kGlifos[] = {{
""")
        f.write("\n".join(linhas))
        f.write("\n};\n\n}  // namespace refsim::render2d::fonte\n")
    print(f"{len(glifos)} glifos, atlas {LARGURA}x{altura}")


if __name__ == "__main__":
    main()
