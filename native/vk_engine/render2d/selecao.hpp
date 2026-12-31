#pragma once

// Selecao de pecas (V0.2 2B.3): qual peca esta sob o dedo e a moldura de foco em volta dela. So geometria e
// aparencia, sem Vulkan: testado no computador. O que a peca e, e o que mostrar, decide a interface.
#include <algorithm>
#include <cstdint>
#include <iterator>
#include <string_view>

#include "render2d/imagem.hpp"

namespace refsim::render2d {

/** Folga para o dedo, em unidades do mundo: a mesma do Canvas (alvoNoPonto em ZoomSuave.ts). */
inline constexpr float kTapSlack = 0.006F;
/** Marca de forma criada no motor: raio e borda em fracao do menor lado da janela, iguais em qualquer zoom
 *  (ver scene.vert). Nunca vem no arquivo. */
inline constexpr float kFlagScreen = 512.0F;

/** Cores da moldura: as de `foco` em SimulatorColorTokens.ts, para o fundo escuro e para o claro. */
struct FocusColors {
    std::uint32_t frame;  // 0xRRGGBB
    std::uint32_t halo;
    float haloAlpha;
    bool edge;  // contorno branco por baixo (tema claro)
};
inline constexpr FocusColors kFocusDark{0x38BDF8, 0x38BDF8, 0.28F, false};
inline constexpr FocusColors kFocusLight{0x0369A1, 0x0369A1, 0.20F, true};

/** Peca (1 + indice em Scene::parts) sob o ponto do mundo. Numa vista em camadas vale o pixel (no instante `time`);
 *  no circuito, a menor area que contem o ponto. 0 = nenhuma. */
inline std::uint32_t partAt(const Scene& scene, float x, float y, float slack = kTapSlack, float time = 0.0F) {
    if (layered(scene)) {
        std::uint32_t id = imageIdAt(scene, x, y, time);
        for (int k = 0; id == 0 && slack > 0.0F && k < 8; ++k) {  // folga do dedo em volta do ponto
            const float a = static_cast<float>(k) * 0.78539816F;
            id = imageIdAt(scene, x + slack * std::cos(a), y + slack * std::sin(a), time);
        }
        return id <= scene.parts.size() ? id : 0;
    }
    const auto smallest = [&](float margin, bool lines) {
        std::uint32_t best = 0;
        float size = 0.0F;
        for (const Area& a : scene.areas) {
            if (x < a.x - margin || x > a.x + a.w + margin || y < a.y - margin || y > a.y + a.h + margin) continue;
            if (!lines && scene.parts[a.part - 1].starts_with("linha_")) continue;
            if (best != 0 && a.w * a.h >= size) continue;
            best = a.part;
            size = a.w * a.h;
        }
        return best;
    };
    if (!scene.approach) return smallest(slack, true);
    // Em escala, as linhas passam por dentro das pecas: a peca sob o dedo ganha; a folga so vale sem nada embaixo.
    if (const std::uint32_t piece = smallest(0.0F, false)) return piece;
    if (const std::uint32_t line = smallest(0.0F, true)) return line;
    return smallest(slack, true);
}

/** A caixa em volta de todas as areas da peca; largura 0 se ela nao tem area. */
inline Area bounds(const Scene& scene, std::uint32_t part) {
    Area box{part};
    for (const Area& a : scene.areas) {
        if (a.part != part) continue;
        if (box.w <= 0.0F) {
            box = a;
            continue;
        }
        const float x1 = std::max(box.x + box.w, a.x + a.w), y1 = std::max(box.y + box.h, a.y + a.h);
        box.x = std::min(box.x, a.x);
        box.y = std::min(box.y, a.y);
        box.w = x1 - box.x;
        box.h = y1 - box.y;
    }
    return box;
}

inline std::string_view partName(const Scene& scene, std::uint32_t part) {
    if (part == 0 || part > scene.parts.size()) return {};
    return scene.parts[part - 1];
}

inline std::uint32_t partIndex(const Scene& scene, std::string_view id) {
    for (std::size_t i = 0; i < scene.parts.size(); ++i) {
        if (scene.parts[i] == id) return static_cast<std::uint32_t>(i + 1);
    }
    return 0;
}

/** A cena com a peca destacada: moldura (halo e colchetes) em cada area e, nas imagens, o contorno exato. */
inline Scene highlighted(const Scene& scene, std::uint32_t part) {
    Scene shown = scene;
    if (scene.mechanism && scene.mechanism->part == part) return shown;  // aproximado e em movimento: sem moldura
    const float luminance =
        0.2126F * scene.background[0] + 0.7152F * scene.background[1] + 0.0722F * scene.background[2];
    const FocusColors& colors = luminance < 0.5F ? kFocusDark : kFocusLight;
    auto add = [&](float kind, float g0, float g1, float g2, float g3, float radius, float border, std::uint32_t rgb,
                   float alpha) {
        Shape s{};
        s.geom[0] = g0;
        s.geom[1] = g1;
        s.geom[2] = g2;
        s.geom[3] = g3;
        s.kind = kind;
        s.radius = radius;
        s.border = border;
        s.flags = kFlagScreen;
        s.color[0] = static_cast<float>((rgb >> 16U) & 0xFFU) / 255.0F;
        s.color[1] = static_cast<float>((rgb >> 8U) & 0xFFU) / 255.0F;
        s.color[2] = static_cast<float>(rgb & 0xFFU) / 255.0F;
        s.color[3] = alpha;
        shown.shapes.push_back(s);
    };
    // Vista em camadas: o contorno exato, numa copia das camadas que tem a peca, por cima de tudo.
    if (layered(scene) && part != 0) {
        for (const Shape& layer : scene.shapes) {
            if (layer.kind != kShapeImage || layer.color[3] <= 0.0F || !regionHas(*scene.atlas, layer, part)) continue;
            Shape s = layer;
            s.flags = static_cast<float>(static_cast<int>(layer.flags) | static_cast<int>(kFlagContour) |
                                         static_cast<int>(kFlagScreen));
            s.radius = kContourRadius;
            s.color[0] = static_cast<float>((colors.frame >> 16U) & 0xFFU) / 255.0F;
            s.color[1] = static_cast<float>((colors.frame >> 8U) & 0xFFU) / 255.0F;
            s.color[2] = static_cast<float>(colors.frame & 0xFFU) / 255.0F;
            s.color[3] = 1.0F;
            s.part = static_cast<float>(part);
            shown.shapes.push_back(s);
        }
    }
    constexpr float kMargin = 0.01F;  // folga em volta da peca, como no Canvas
    for (const Area& a : scene.areas) {
        if (a.part != part) continue;
        const float x0 = a.x - kMargin, y0 = a.y - kMargin;
        const float x1 = a.x + a.w + kMargin, y1 = a.y + a.h + kMargin;
        add(kShapeBox, (x0 + x1) * 0.5F, (y0 + y1) * 0.5F, (x1 - x0) * 0.5F, (y1 - y0) * 0.5F, 0.012F, 0.012F,
            colors.halo, colors.haloAlpha);
        const float k = std::min(x1 - x0, y1 - y0) * 0.3F;
        const float arms[8][4] = {{x0, y0, x0, y0 + k}, {x0, y0, x0 + k, y0}, {x1, y0, x1 - k, y0},
                                  {x1, y0, x1, y0 + k}, {x1, y1, x1, y1 - k}, {x1, y1, x1 - k, y1},
                                  {x0, y1, x0 + k, y1}, {x0, y1, x0, y1 - k}};
        // Raio = meia largura do traco.
        if (colors.edge) {
            for (const auto& l : arms) add(kShapeCapsule, l[0], l[1], l[2], l[3], 0.00425F, 0.0F, 0xFFFFFF, 1.0F);
        }
        for (const auto& l : arms) add(kShapeCapsule, l[0], l[1], l[2], l[3], 0.0025F, 0.0F, colors.frame, 1.0F);
    }
    return shown;
}

/** Passeio pelas pecas: o caminho do refrigerante a partir do compressor. Linhas e pontos de medicao ficam de fora. */
inline constexpr std::string_view kTour[] = {"compressor", "condensador", "tanque_liquido", "filtro_secador",
                                             "visor_liquido", "solenoide", "expansao", "evaporador"};

/** Peca seguinte (`step` 1) ou anterior (-1) no passeio, so entre as que a cena desenha. O circuito e fechado: depois
 *  do evaporador vem o compressor. Escolhida fora do passeio, ou nenhuma: comeca pela primeira (ou pela ultima). */
[[nodiscard]] inline std::string_view tourNeighbor(const Scene& scene, std::string_view selected, int step) {
    constexpr int count = static_cast<int>(std::size(kTour));
    int at = step > 0 ? -1 : count;
    for (int i = 0; i < count; ++i) {
        if (kTour[i] == selected) at = i;
    }
    for (int tried = 0; tried < count; ++tried) {
        at = (at + (step > 0 ? 1 : -1) + count) % count;
        if (bounds(scene, partIndex(scene, kTour[at])).w > 0.0F) return kTour[at];
    }
    return {};
}

}  // namespace refsim::render2d
