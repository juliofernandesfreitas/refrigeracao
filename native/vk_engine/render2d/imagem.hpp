#pragma once

// Vistas em camadas (2B.4-B): recortes de um atlas desenhados como formas da cena. As imagens saem do modelo
// CadQuery/OCCT (modelagem/); o motor nao sabe o que mostram. So dados, sem Vulkan: testado no computador.
#include <cstdint>
#include <vector>

#include "render2d/cena.hpp"

namespace refsim::render2d {

/** Forma criada no motor, nunca aceita no arquivo da cena: recorte do atlas num quadrilatero, que se desloca e
 *  gira pela tabela de movimentos (geom = centro e meia medida; color2 = retangulo no atlas; p[0] = angulo). */
inline constexpr float kShapeImage = 5.0F;

/** Retangulo em pixels dentro do atlas. Precisa de 1 pixel transparente em volta: a amostragem e linear. */
struct Region {
    std::uint32_t x = 0, y = 0, w = 0, h = 0;
};

struct Atlas {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;  // 4 bytes por pixel, cor ja multiplicada pelo alfa
    std::vector<std::uint8_t> ids;   // 1 byte por pixel: 1 + indice em Scene::parts; 0 = nenhuma peca

    [[nodiscard]] bool consistent() const {
        const std::size_t pixels = static_cast<std::size_t>(width) * height;
        return pixels != 0 && rgba.size() == pixels * 4 && ids.size() == pixels;
    }
};

/** A regiao centrada em (cx, cy), com meia largura hw e meia altura hh em unidades do mundo. 1 ciclo/s. */
inline Shape imageShape(const Atlas& atlas, Region r, float cx, float cy, float hw, float hh) {
    Shape s{};
    s.geom[0] = cx;
    s.geom[1] = cy;
    s.geom[2] = hw;
    s.geom[3] = hh;
    s.kind = kShapeImage;
    s.color[0] = s.color[1] = s.color[2] = s.color[3] = 1.0F;
    s.color2[0] = static_cast<float>(r.x) / static_cast<float>(atlas.width);
    s.color2[1] = static_cast<float>(r.y) / static_cast<float>(atlas.height);
    s.color2[2] = static_cast<float>(r.x + r.w) / static_cast<float>(atlas.width);
    s.color2[3] = static_cast<float>(r.y + r.h) / static_cast<float>(atlas.height);
    s.tau0 = 6.28318530718F;
    s.movementScale = 1.0F;
    return s;
}

}  // namespace refsim::render2d
