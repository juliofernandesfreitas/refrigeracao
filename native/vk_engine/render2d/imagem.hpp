#pragma once

// Vistas em camadas (2B.4-B): recortes de um atlas desenhados como formas da cena. As imagens saem do modelo
// CadQuery/OCCT (modelagem/); o motor nao sabe o que mostram. So dados, sem Vulkan: testado no computador.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <optional>
#include <vector>

#include "render2d/cena.hpp"

namespace refsim::render2d {

/** Marcas de scene.vert: giro continuo em torno de (f0, f1) e copia que so desenha o contorno de `part`. */
inline constexpr float kFlagSpin = 4.0F;
inline constexpr float kFlagContour = 1024.0F;
/** Meia largura do contorno em fracao do menor lado da janela (marca TELA), como o traco da moldura. */
inline constexpr float kContourRadius = 0.0025F;
/** Camada menos opaca que isto deixa o toque passar para a de baixo. */
inline constexpr float kTouchOpacity = 0.5F;

/** Retangulo em pixels dentro do atlas. Precisa de 1 pixel transparente em volta: a amostragem e linear. */
struct Region {
    std::uint32_t x = 0, y = 0, w = 0, h = 0;
};

/** Imagens do filtro secador e do visor (modelagem/linha_liquido/motor.py), para linha_liquido.glsl. */
struct LiquidLinePictures {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;  // cor ja multiplicada pelo alfa
    std::uint32_t dataWidth = 0, dataHeight = 0;
    std::vector<std::uint8_t> data;  // normal x, normal z, espessura livre, grupo da peca: sem multiplicar
    std::vector<std::uint8_t> field;  // campo-guia: largura e altura (uint32) e RGBA em meia precisao

    [[nodiscard]] std::uint32_t fieldSide(std::size_t axis) const {
        std::uint32_t v = 0;
        if (field.size() >= 8) std::memcpy(&v, field.data() + axis * 4, sizeof(v));
        return v;
    }
    [[nodiscard]] bool consistent() const {
        const auto area = [](std::uint32_t w, std::uint32_t h) { return static_cast<std::size_t>(w) * h; };
        const std::size_t cells = area(fieldSide(0), fieldSide(1));
        return width > 1 && height > 1 && rgba.size() == area(width, height) * 4 && dataWidth > 1 && dataHeight > 1 &&
               data.size() == area(dataWidth, dataHeight) * 4 && cells > 1 && cells < (1U << 24U) &&
               field.size() == 8 + cells * 8;
    }
};

/** Cor e campo-guia de um grupo de pecas em corte: valvula e bulbo (modelagem/vet/motor.py, valvula.glsl) ou separador,
 *  acumulador e tanque de liquido (modelagem/vasos/motor.py, vasos.glsl). */
struct ValvePictures {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;  // cor ja multiplicada pelo alfa
    std::uint32_t fieldWidth = 0, fieldHeight = 0;
    std::vector<std::uint8_t> field;  // campo-guia: direcao x e y, distancia a parede, regiao: sem multiplicar

    [[nodiscard]] bool consistent() const {
        const auto bytes = [](std::uint32_t w, std::uint32_t h) { return static_cast<std::size_t>(w) * h * 4; };
        return width > 1 && height > 1 && rgba.size() == bytes(width, height) && fieldWidth > 1 && fieldHeight > 1 &&
               field.size() == bytes(fieldWidth, fieldHeight);
    }
};

/** Uma imagem so de cor: pressostatos KP5 e ACB (modelagem/pressostatos/motor.py, pressostatos.glsl). */
struct ColorPicture {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;  // cor ja multiplicada pelo alfa

    [[nodiscard]] bool consistent() const {
        return width > 1 && height > 1 && rgba.size() == static_cast<std::size_t>(width) * height * 4;
    }
};

struct Atlas {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;  // 4 bytes por pixel, cor ja multiplicada pelo alfa
    /** 1 byte por pixel: 1 + indice em Scene::parts; 0 = nenhuma peca. Vazio = o toque vale pelas areas da cena. */
    std::vector<std::uint8_t> ids;
    /** Recortes do compressor animado (mecanismo.hpp), 4 bytes por pixel, no lugar do mapa de pecas. */
    std::uint32_t maskWidth = 0, maskHeight = 0;
    std::vector<std::uint8_t> masks;
    /** Opcional: sem elas, o filtro e o visor ficam no desenho simples da cena. */
    std::optional<LiquidLinePictures> liquidLine;
    /** Opcional: sem elas, a valvula de expansao e o bulbo ficam no desenho simples da cena. */
    std::optional<ValvePictures> valve;
    /** Opcional: sem elas, separador, acumulador e tanque de liquido ficam no desenho simples da cena. */
    std::optional<ValvePictures> vessels;
    /** Opcional: sem ela, os pressostatos de alta ficam no desenho simples da cena. */
    std::optional<ColorPicture> pressureSwitches;

    [[nodiscard]] bool consistent() const {
        const std::size_t pixels = static_cast<std::size_t>(width) * height;
        return pixels != 0 && rgba.size() == pixels * 4 && (ids.empty() || ids.size() == pixels) &&
               masks.size() == static_cast<std::size_t>(maskWidth) * maskHeight * 4 &&
               (!liquidLine || liquidLine->consistent()) && (!valve || valve->consistent()) && (!vessels || vessels->consistent()) &&
               (!pressureSwitches || pressureSwitches->consistent());
    }
};

/** Vista em camadas de uma peca: o atlas diz a peca de cada pixel. O circuito em escala tem imagens, mas nao isto. */
inline bool layered(const Scene& scene) { return scene.atlas && !scene.atlas->ids.empty(); }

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

/** Onde a imagem esta no instante `time`: o mesmo que animar() e girar() de scene.vert. */
struct Pose {
    float x, y, halfW, halfH, angle, opacity;
};

inline Pose poseAt(const Scene& scene, const Shape& s, float time) {
    constexpr float kTurn = 6.28318530718F;
    Pose p{s.geom[0], s.geom[1], s.geom[2], s.geom[3], s.p[0], s.color[3]};
    auto turn = [&](float pivotX, float pivotY, float angle) {
        const float c = std::cos(angle), n = std::sin(angle), dx = p.x - pivotX, dy = p.y - pivotY;
        p.x = pivotX + c * dx - n * dy;
        p.y = pivotY + n * dx + c * dy;
        p.angle += angle;
    };
    if (s.movement > 0.5F) {
        const float cycle = time * s.tau0 / kTurn + s.tau1;
        const float at = (cycle - std::floor(cycle)) * static_cast<float>(kSamples);
        const auto i = static_cast<std::uint32_t>(at) % kSamples;
        const float t = at - std::floor(at);
        const std::size_t base = (static_cast<std::size_t>(s.movement) - 1) * kSamples * kChannels;
        const float* a = scene.table.data() + base + i * kChannels;
        const float* b = scene.table.data() + base + ((i + 1) % kSamples) * kChannels;
        auto channel = [&](std::uint32_t c) { return a[c] + (b[c] - a[c]) * t; };
        p.x += channel(0) * s.movementScale;
        p.y += channel(1) * s.movementScale;
        p.halfW = std::max(p.halfW + channel(2) * s.movementScale, 0.0F);
        p.halfH = std::max(p.halfH + channel(3) * s.movementScale, 0.0F);
        const float step = b[4] - a[4];  // pelo caminho curto da volta
        const float angle = a[4] + (step - kTurn * std::floor(step / kTurn + 0.5F)) * t;
        if (angle != 0.0F) turn(s.pivotX, s.pivotY, angle);
        p.opacity *= channel(6);
    }
    if ((static_cast<int>(s.flags) & static_cast<int>(kFlagSpin)) != 0) turn(s.f0, s.f1, time * s.tau0);
    return p;
}

/** Identificador no ponto do mundo, ou 0: procura de cima para baixo nas camadas que seguram o toque. */
inline std::uint32_t imageIdAt(const Scene& scene, float x, float y, float time) {
    const Atlas& atlas = *scene.atlas;
    for (auto s = scene.shapes.rbegin(); s != scene.shapes.rend(); ++s) {
        if (s->kind != kShapeImage || (static_cast<int>(s->flags) & static_cast<int>(kFlagContour)) != 0) continue;
        const Pose p = poseAt(scene, *s, time);
        if (p.opacity < kTouchOpacity || p.halfW <= 0.0F || p.halfH <= 0.0F) continue;
        const float c = std::cos(p.angle), n = std::sin(p.angle), dx = x - p.x, dy = y - p.y;
        const float u = (c * dx + n * dy) / p.halfW * 0.5F + 0.5F;  // o giro desfeito
        const float v = (c * dy - n * dx) / p.halfH * 0.5F + 0.5F;
        if (u < 0.0F || u >= 1.0F || v < 0.0F || v >= 1.0F) continue;
        const float tx = (s->color2[0] + (s->color2[2] - s->color2[0]) * u) * static_cast<float>(atlas.width);
        const float ty = (s->color2[1] + (s->color2[3] - s->color2[1]) * v) * static_cast<float>(atlas.height);
        if (tx < 0.0F || ty < 0.0F || tx >= static_cast<float>(atlas.width) || ty >= static_cast<float>(atlas.height)) continue;
        const std::uint8_t id = atlas.ids[static_cast<std::size_t>(ty) * atlas.width + static_cast<std::size_t>(tx)];
        if (id != 0) return id;
    }
    return 0;
}

/** O recorte da forma tem algum pixel do identificador? */
inline bool regionHas(const Atlas& atlas, const Shape& s, std::uint32_t id) {
    auto pixel = [](float uv, std::uint32_t size) {
        return std::min(static_cast<std::uint32_t>(std::max(uv * static_cast<float>(size) + 0.5F, 0.0F)), size);
    };
    const std::uint32_t x0 = pixel(s.color2[0], atlas.width), x1 = pixel(s.color2[2], atlas.width);
    const std::uint32_t y0 = pixel(s.color2[1], atlas.height), y1 = pixel(s.color2[3], atlas.height);
    for (std::uint32_t y = y0; y < y1; ++y) {
        const auto row = atlas.ids.begin() + static_cast<std::ptrdiff_t>(y) * atlas.width;
        if (std::find(row + x0, row + x1, static_cast<std::uint8_t>(id)) != row + x1) return true;
    }
    return false;
}

}  // namespace refsim::render2d
