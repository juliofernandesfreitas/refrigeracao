#pragma once

// Cena do simulador (formato RSC1, escrito por src/ui/simulador/native/cenaVulkan.ts). O motor so desenha:
// nenhuma conta de refrigeracao aqui. Portatil, sem Vulkan: testado no computador.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iterator>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "render2d/fonte_sdf_metricas.hpp"

namespace refsim::render2d {

inline constexpr float kShapeCapsule = 0.0F;
inline constexpr float kShapeBox = 1.0F;
inline constexpr float kShapeGlyph = 2.0F;

/** Uma instancia, no mesmo layout do arquivo e do buffer de vertices. */
struct Shape {
    float geom[4];
    float kind, radius, border, flags;
    float color[4];
    float color2[4];  // glifo: retangulo no atlas (u0, v0, u1, v1)
    float tau0, tau1, f0, f1;
};
static_assert(sizeof(Shape) == 80);

struct Label {
    float x = 0.0F, y = 0.0F, size = 0.0F;
    std::uint32_t align = 0;  // 0 esquerda, 1 centro, 2 direita
    bool halo = false;
    float color[4] = {0.0F, 0.0F, 0.0F, 1.0F};
    std::string text;
};

struct Scene {
    float width = 1.0F, height = 1.0F;
    float background[4] = {}, halo[4] = {};
    float pulsePeriod = 1.0F;
    float huntEnd = 0.0F, huntAmplitude = 0.0F, huntPeriod = 0.0F;
    std::vector<Shape> shapes;
    std::vector<Label> labels;
};

inline constexpr std::uint32_t kSceneVersion = 1;
inline constexpr std::uint32_t kMaxShapes = 8000;
inline constexpr std::uint32_t kMaxLabels = 200;
inline constexpr std::uint32_t kMaxLabelBytes = 200;

/** `false` deixa `scene` vazia e explica em `error`. */
inline bool decodeScene(std::span<const std::uint8_t> bytes, Scene& scene, std::string& error) {
    scene = Scene{};
    error.clear();
    std::size_t offset = 0;
    bool finite = true;
    auto fail = [&](const char* reason) {
        scene = Scene{};
        error = reason;
        return false;
    };
    auto read = [&](void* target, std::size_t size) {
        if (size > bytes.size() - offset) return false;
        std::memcpy(target, bytes.data() + offset, size);
        offset += size;
        return true;
    };
    auto floats = [&](float* target, std::size_t count) {
        if (!read(target, count * sizeof(float))) return false;
        for (std::size_t i = 0; i < count; ++i) finite = finite && std::isfinite(target[i]);
        return true;
    };
    auto word = [&](std::uint32_t& target) { return read(&target, sizeof(target)); };

    char magic[4] = {};
    std::uint32_t version = 0, shapeCount = 0, labelCount = 0;
    if (!read(magic, 4) || std::memcmp(magic, "RSC1", 4) != 0) return fail("cena_sem_assinatura");
    if (!word(version) || version != kSceneVersion) return fail("cena_de_outra_versao");
    float head[16] = {};  // largura, altura, fundo, halo, periodo, hunting (3), volta, reservado
    if (!floats(head, 16) || !word(shapeCount) || !word(labelCount)) return fail("cena_truncada");
    scene.width = head[0];
    scene.height = head[1];
    std::copy_n(head + 2, 4, scene.background);
    std::copy_n(head + 6, 4, scene.halo);
    scene.pulsePeriod = head[10];
    scene.huntEnd = head[11];
    scene.huntAmplitude = head[12];
    scene.huntPeriod = head[13];
    if (!finite || !(scene.width > 0.0F) || !(scene.height > 0.0F) || scene.width > 100.0F || scene.height > 100.0F ||
        !(scene.pulsePeriod > 0.0F) || (scene.huntAmplitude != 0.0F && !(scene.huntPeriod > 0.0F))) {
        return fail("cena_com_medidas_invalidas");
    }
    if (shapeCount > kMaxShapes || labelCount > kMaxLabels) return fail("cena_grande_demais");
    if (static_cast<std::size_t>(shapeCount) * sizeof(Shape) > bytes.size() - offset) return fail("cena_truncada");
    scene.shapes.resize(shapeCount);
    for (Shape& shape : scene.shapes) {
        if (!floats(shape.geom, sizeof(Shape) / sizeof(float))) return fail("cena_truncada");
        if (shape.kind != kShapeCapsule && shape.kind != kShapeBox) return fail("cena_com_forma_desconhecida");
    }
    scene.labels.resize(labelCount);
    for (Label& label : scene.labels) {
        float place[3] = {};
        std::uint32_t align = 0, length = 0;
        if (!floats(place, 3) || !word(align) || !floats(label.color, 4) || !word(length)) return fail("cena_truncada");
        if (length > kMaxLabelBytes || (align & 0xFFU) > 2U) return fail("cena_com_rotulo_invalido");
        label.x = place[0];
        label.y = place[1];
        label.size = place[2];
        label.align = align & 0xFFU;
        label.halo = (align & 0x100U) != 0U;
        const std::size_t padded = (static_cast<std::size_t>(length) + 3U) & ~std::size_t{3};
        if (padded > bytes.size() - offset) return fail("cena_truncada");
        label.text.assign(reinterpret_cast<const char*>(bytes.data() + offset), length);
        offset += padded;
    }
    if (!finite) return fail("cena_com_numero_invalido");
    if (offset != bytes.size()) return fail("cena_com_sobra");
    return true;
}

/** Proximo codigo de um texto UTF-8; sequencia quebrada vira '?' e anda um byte. */
inline std::uint32_t nextCodepoint(std::string_view text, std::size_t& i) {
    const auto first = static_cast<std::uint8_t>(text[i++]);
    if (first < 0x80U) return first;
    const int extra = first >= 0xF0U && first < 0xF8U ? 3 : first >= 0xE0U ? 2 : first >= 0xC0U ? 1 : 0;
    if (extra == 0 || first >= 0xF8U) return '?';
    std::uint32_t code = first & (0x3FU >> extra);
    for (int k = 0; k < extra; ++k) {
        if (i >= text.size() || (static_cast<std::uint8_t>(text[i]) & 0xC0U) != 0x80U) return '?';
        code = (code << 6U) | (static_cast<std::uint8_t>(text[i++]) & 0x3FU);
    }
    return code;
}

inline const fonte::Glifo& glyphFor(std::uint32_t code) {
    const auto* end = std::end(fonte::kGlifos);
    const auto* found = std::lower_bound(std::begin(fonte::kGlifos), end, code,
                                         [](const fonte::Glifo& g, std::uint32_t c) { return g.cp < c; });
    if (found != end && found->cp == code) return *found;
    return glyphFor('?');
}

inline float textWidth(std::string_view text, float size) {
    float width = 0.0F;
    for (std::size_t i = 0; i < text.size();) width += glyphFor(nextCodepoint(text, i)).avanco;
    return width * size;
}

/** Transforma o rotulo em um quadrado por letra, ancorado como o fillText do Canvas. Com halo, os quadrados do
 *  contorno (radius = 1) vem todos antes dos das letras, para uma nao apagar a vizinha. */
inline void layoutLabel(const Label& label, std::vector<Shape>& out) {
    const float start = label.x - textWidth(label.text, label.size) * 0.5F * static_cast<float>(label.align);
    const float baseline = label.y + fonte::kMeio * label.size;
    for (int pass = label.halo ? 0 : 1; pass < 2; ++pass) {
        float x = start;
        for (std::size_t i = 0; i < label.text.size();) {
            const fonte::Glifo& g = glyphFor(nextCodepoint(label.text, i));
            if (g.w > 0) {
                const float w = static_cast<float>(g.w) / fonte::kEm * label.size;
                const float h = static_cast<float>(g.h) / fonte::kEm * label.size;
                Shape shape{};
                shape.geom[0] = x + g.dx * label.size + w * 0.5F;
                shape.geom[1] = baseline + g.dy * label.size + h * 0.5F;
                shape.geom[2] = w * 0.5F;
                shape.geom[3] = h * 0.5F;
                shape.kind = kShapeGlyph;
                shape.radius = pass == 0 ? 1.0F : 0.0F;
                std::copy_n(label.color, 4, shape.color);
                shape.color2[0] = static_cast<float>(g.x) / static_cast<float>(fonte::kLargura);
                shape.color2[1] = static_cast<float>(g.y) / static_cast<float>(fonte::kAltura);
                shape.color2[2] = static_cast<float>(g.x + g.w) / static_cast<float>(fonte::kLargura);
                shape.color2[3] = static_cast<float>(g.y + g.h) / static_cast<float>(fonte::kAltura);
                out.push_back(shape);
            }
            x += g.avanco * label.size;
        }
    }
}

}  // namespace refsim::render2d
