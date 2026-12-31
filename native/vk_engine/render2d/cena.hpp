#pragma once

// Cena do simulador (formato RSC1, escrito por src/ui/simulador/native/cenaVulkan.ts). O motor so desenha:
// nenhuma conta de refrigeracao aqui. Portatil, sem Vulkan: testado no computador.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <iterator>
#include <memory>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "render2d/fonte_sdf_metricas.hpp"

namespace refsim::render2d {

inline constexpr float kShapeCapsule = 0.0F;
inline constexpr float kShapeBox = 1.0F;
inline constexpr float kShapeGlyph = 2.0F;  // criada no motor; nunca vem no arquivo
inline constexpr float kShapeArc = 3.0F;
inline constexpr float kShapeQuad = 4.0F;
/** Recorte do atlas num quadrilatero, que se desloca e gira pela tabela de movimentos (geom = centro e meia medida;
 *  color2 = retangulo no atlas; p[0] = angulo). No arquivo, so numa cena que diz o nome do atlas. */
inline constexpr float kShapeImage = 5.0F;
/** Acabamentos 0..6 (MATERIAL em pintorCena.ts): so aparencia. */
inline constexpr float kLastMaterial = 6.0F;
/** Marcas das letras de um rotulo (MARCA em pintorCena.ts): mesmo tamanho em qualquer zoom, em volta da ancora
 *  (f0, f1), e some quando a camera se aproxima. */
inline constexpr float kFlagFixed = 2048.0F;
inline constexpr float kFlagFar = 8192.0F;
/** Tabela de movimentos (src/mecanismos): quadros por ciclo e numeros por quadro. */
inline constexpr std::uint32_t kSamples = 128;
inline constexpr std::uint32_t kChannels = 8;
/** Niveis de fidelidade do modelo tecnico, na ordem do contrato. */
inline constexpr std::uint32_t kLastLevel = 3;

/** Uma instancia, no mesmo layout do arquivo e do buffer de vertices. */
struct Shape {
    float geom[4];
    float kind, radius, border, flags;
    float color[4];
    float color2[4];  // glifo: retangulo no atlas (u0, v0, u1, v1)
    float tau0, tau1, f0, f1;
    float p[4];  // caixa: angulo; arco: inicio e varredura; quadrilatero: terceiro e quarto vertices
    float movement, movementScale, pivotX, pivotY;  // movement: 1 + indice na tabela; 0 = parada
    float material, hatch, part, reserved;          // part: 1 + indice em Scene::parts; 0 = sem identificacao
};
static_assert(sizeof(Shape) == 128);

/** Regiao que identifica uma peca para a interacao (o toque e da interface, ainda por fazer). */
struct Area {
    std::uint32_t part = 0;  // 1 + indice em Scene::parts
    float x = 0.0F, y = 0.0F, w = 0.0F, h = 0.0F;
};

struct Label {
    float x = 0.0F, y = 0.0F, size = 0.0F;
    std::uint32_t align = 0;  // 0 esquerda, 1 centro, 2 direita
    bool halo = false;
    bool fixed = false;  // mesmo tamanho na tela em qualquer zoom
    bool farOnly = false;  // so com o circuito inteiro na tela
    float anchorX = 0.0F, anchorY = 0.0F;
    float color[4] = {0.0F, 0.0F, 0.0F, 1.0F};
    std::string text;
};

struct Atlas;  // imagem.hpp

/** Imagens das pecas do compressor hermetico, na ordem em que o arquivo traz os recortes. */
enum class MechanismPicture : std::uint32_t { Body, Shaft, RotorBars, Piston1a, Piston1b, Piston2a, Piston2b,
                                              RodHead1, RodBar1, RodHead2, RodBar2, Count };

/** Onde o compressor hermetico animado (mecanismo.hpp) entra na cena, e com que cores. */
struct MechanismPlace {
    float originX = 0.0F, base = 0.0F;  // eixo e apoio, em unidades do mundo
    float scale = 0.0F;                 // unidades do mundo por milimetro
    float low[3] = {}, middle[3] = {}, high[3] = {};  // cores da succao, da compressao e da descarga
    std::uint32_t before = 0;  // quantas formas da cena ficam atras dele
    std::uint32_t part = 0;    // 1 + indice em Scene::parts
    float regions[static_cast<std::size_t>(MechanismPicture::Count)][4] = {};  // retangulos no atlas
};

struct Scene {
    float width = 1.0F, height = 1.0F;
    float background[4] = {}, halo[4] = {};
    float pulsePeriod = 1.0F;
    float huntEnd = 0.0F, huntAmplitude = 0.0F, huntPeriod = 0.0F;
    std::vector<Shape> shapes;
    std::vector<Label> labels;
    std::vector<std::string> parts;  // identificadores do modelo tecnico
    std::vector<Area> areas;
    std::vector<std::uint32_t> levels;  // nivel de fidelidade de cada movimento
    std::vector<float> table;           // movimentos x kSamples x kChannels
    /** O toque leva a camera ate a peca, sem trocar de cena. */
    bool approach = false;
    std::string atlasName;  // vazio = sem imagens
    std::optional<MechanismPlace> mechanism;
    /** Imagens das formas kShapeImage; nulo no circuito sem escala. Imutavel: trocar pede outro renderizador. */
    std::shared_ptr<const Atlas> atlas;
};

inline constexpr std::uint32_t kSceneVersion = 4;
inline constexpr std::uint32_t kMaxShapes = 8000;
inline constexpr std::uint32_t kMaxLabels = 200;
inline constexpr std::uint32_t kMaxLabelBytes = 200;
inline constexpr std::uint32_t kMaxParts = 200;
inline constexpr std::uint32_t kMaxAreas = 200;
inline constexpr std::uint32_t kMaxMovements = 64;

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
    // Texto precedido do tamanho e completado ate multiplo de 4.
    auto text = [&](std::string& target, std::uint32_t length) {
        const std::size_t padded = (static_cast<std::size_t>(length) + 3U) & ~std::size_t{3};
        if (padded > bytes.size() - offset) return false;
        target.assign(reinterpret_cast<const char*>(bytes.data() + offset), length);
        offset += padded;
        return true;
    };

    char magic[4] = {};
    std::uint32_t version = 0, shapeCount = 0, labelCount = 0, partCount = 0, areaCount = 0, movementCount = 0;
    if (!read(magic, 4) || std::memcmp(magic, "RSC1", 4) != 0) return fail("cena_sem_assinatura");
    if (!word(version) || version != kSceneVersion) return fail("cena_de_outra_versao");
    float head[16] = {};  // largura, altura, fundo, halo, periodo, hunting (3), volta, aproxima
    if (!floats(head, 16) || !word(shapeCount) || !word(labelCount) || !word(partCount) || !word(areaCount) ||
        !word(movementCount)) {
        return fail("cena_truncada");
    }
    scene.width = head[0];
    scene.height = head[1];
    std::copy_n(head + 2, 4, scene.background);
    std::copy_n(head + 6, 4, scene.halo);
    scene.pulsePeriod = head[10];
    scene.huntEnd = head[11];
    scene.huntAmplitude = head[12];
    scene.huntPeriod = head[13];
    scene.approach = head[15] != 0.0F;
    if (!finite || !(scene.width > 0.0F) || !(scene.height > 0.0F) || scene.width > 100.0F || scene.height > 100.0F ||
        !(scene.pulsePeriod > 0.0F) || (scene.huntAmplitude != 0.0F && !(scene.huntPeriod > 0.0F))) {
        return fail("cena_com_medidas_invalidas");
    }
    if (shapeCount > kMaxShapes || labelCount > kMaxLabels || partCount > kMaxParts || areaCount > kMaxAreas ||
        movementCount > kMaxMovements) {
        return fail("cena_grande_demais");
    }
    if (static_cast<std::size_t>(shapeCount) * sizeof(Shape) > bytes.size() - offset) return fail("cena_truncada");
    scene.shapes.resize(shapeCount);
    bool pictures = false;
    for (Shape& shape : scene.shapes) {
        if (!floats(shape.geom, sizeof(Shape) / sizeof(float))) return fail("cena_truncada");
        if (shape.kind != kShapeCapsule && shape.kind != kShapeBox && shape.kind != kShapeArc &&
            shape.kind != kShapeQuad && shape.kind != kShapeImage) {
            return fail("cena_com_forma_desconhecida");
        }
        pictures = pictures || shape.kind == kShapeImage;
        // Os indices vem como numero: precisam ser inteiros e apontar para algo que o arquivo declara.
        auto index = [](float value, float last) { return value >= 0.0F && value <= last && value == std::floor(value); };
        if (!index(shape.movement, static_cast<float>(movementCount)) || !index(shape.material, kLastMaterial) ||
            !index(shape.part, static_cast<float>(partCount)) || !(shape.hatch >= 0.0F)) {
            return fail("cena_com_indice_invalido");
        }
    }
    scene.labels.resize(labelCount);
    for (Label& label : scene.labels) {
        float place[5] = {};
        std::uint32_t align = 0, length = 0;
        if (!floats(place, 5) || !word(align) || !floats(label.color, 4) || !word(length)) return fail("cena_truncada");
        if (length > kMaxLabelBytes || (align & 0xFFU) > 2U) return fail("cena_com_rotulo_invalido");
        label.x = place[0];
        label.y = place[1];
        label.size = place[2];
        label.align = align & 0xFFU;
        label.halo = (align & 0x100U) != 0U;
        label.fixed = (align & 0x200U) != 0U;
        label.farOnly = (align & 0x400U) != 0U;
        label.anchorX = place[3];
        label.anchorY = place[4];
        if (!text(label.text, length)) return fail("cena_truncada");
    }
    scene.parts.resize(partCount);
    for (std::string& part : scene.parts) {
        std::uint32_t length = 0;
        if (!word(length)) return fail("cena_truncada");
        if (length == 0 || length > kMaxLabelBytes) return fail("cena_com_parte_invalida");
        if (!text(part, length)) return fail("cena_truncada");
    }
    scene.areas.resize(areaCount);
    for (Area& area : scene.areas) {
        float box[4] = {};
        if (!word(area.part) || !floats(box, 4)) return fail("cena_truncada");
        if (area.part == 0 || area.part > partCount || !(box[2] > 0.0F) || !(box[3] > 0.0F)) {
            return fail("cena_com_area_invalida");
        }
        area.x = box[0];
        area.y = box[1];
        area.w = box[2];
        area.h = box[3];
    }
    constexpr std::size_t kTrack = static_cast<std::size_t>(kSamples) * kChannels;
    scene.levels.resize(movementCount);
    scene.table.resize(movementCount * kTrack);
    for (std::uint32_t i = 0; i < movementCount; ++i) {
        if (!word(scene.levels[i])) return fail("cena_truncada");
        if (scene.levels[i] > kLastLevel) return fail("cena_com_movimento_invalido");
        if (!floats(scene.table.data() + i * kTrack, kTrack)) return fail("cena_truncada");
    }
    std::uint32_t nameLength = 0, hasMechanism = 0;
    if (!word(nameLength)) return fail("cena_truncada");
    if (nameLength > kMaxLabelBytes) return fail("cena_com_atlas_invalido");
    if (!text(scene.atlasName, nameLength) || !word(hasMechanism)) return fail("cena_truncada");
    if (scene.atlasName.empty() && (pictures || hasMechanism != 0)) return fail("cena_sem_atlas");
    if (hasMechanism != 0) {
        MechanismPlace m;
        if (!floats(&m.originX, 3) || !floats(m.low, 3) || !floats(m.middle, 3) || !floats(m.high, 3) ||
            !word(m.before) || !word(m.part)) {
            return fail("cena_truncada");
        }
        for (auto& region : m.regions) {
            if (!floats(region, 4)) return fail("cena_truncada");
        }
        if (!(m.scale > 0.0F) || m.before > shapeCount || m.part == 0 || m.part > partCount) {
            return fail("cena_com_mecanismo_invalido");
        }
        scene.mechanism = m;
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
                shape.flags = (label.fixed ? kFlagFixed : 0.0F) + (label.farOnly ? kFlagFar : 0.0F);
                shape.f0 = label.anchorX;
                shape.f1 = label.anchorY;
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
