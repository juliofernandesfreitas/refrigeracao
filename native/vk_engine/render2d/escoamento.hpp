#pragma once

// O caminho do refrigerante na tela em escala, lido das proprias formas da cena (marca ESCOAMENTO, em ordem desde a
// saida do compressor): serve para levar a camera a um estado e para acompanhar uma porcao do fluido. So geometria.
#include <algorithm>
#include <cmath>

#include "render2d/cena.hpp"

namespace refsim::render2d {

/** MARCA.ESCOAMENTO em pintorCena.ts. */
inline constexpr int kFlagFlow = 32768;
/** Grossura dos tubos no desenho: 1 = em escala. */
inline constexpr float kMinTubes = 1.0F, kMaxTubes = 2.4F;

/** O que muda no desenho sem trocar a cena. Coordenada negativa = nenhum ponto acompanhado. */
struct FlowLook {
    float tubes = 1.0F;
    float heat = 0.0F;
    float markX = -1.0F, markY = -1.0F;
};

struct FlowPoint {
    float x = 0.0F, y = 0.0F;
    float speed = 0.0F;  // unidades do mundo por segundo da animacao
    bool valid = false;
};

[[nodiscard]] inline bool isFlow(const Shape& s) {
    return (static_cast<int>(s.flags) & kFlagFlow) != 0 && (s.kind == kShapeCapsule || s.kind == kShapeArc);
}

[[nodiscard]] inline float flowPieceLength(const Shape& s) {
    return s.kind == kShapeArc ? s.p[1] * s.geom[2] : std::hypot(s.geom[2] - s.geom[0], s.geom[3] - s.geom[1]);
}

/** Comprimento do caminho, em unidades do mundo; 0 = a cena nao tem caminho. */
[[nodiscard]] inline float flowLength(const Scene& scene) {
    float end = 0.0F;
    for (const Shape& s : scene.shapes) {
        if (isFlow(s)) end = std::max(end, s.movementScale + flowPieceLength(s));
    }
    return end;
}

/** O ponto a `at` da saida do compressor (movementScale guarda onde cada pedaco comeca). */
[[nodiscard]] inline FlowPoint flowPoint(const Scene& scene, float at) {
    const Shape* found = nullptr;
    for (const Shape& s : scene.shapes) {
        if (!isFlow(s)) continue;
        if (found != nullptr && s.movementScale > at) break;
        found = &s;
    }
    if (found == nullptr) return {};
    const Shape& s = *found;
    const float length = std::max(flowPieceLength(s), 1e-6F);
    const float u = std::clamp((at - s.movementScale) / length, 0.0F, 1.0F);
    FlowPoint p;
    p.valid = true;
    p.speed = length / std::max(std::fabs(s.tau1 - s.tau0), 1e-5F);
    if (s.kind == kShapeArc) {  // tau1 < tau0: o fluido vai contra o angulo
        const float angle = s.p[0] + s.p[1] * (s.tau1 < s.tau0 ? 1.0F - u : u);
        p.x = s.geom[0] + s.geom[2] * std::cos(angle);
        p.y = s.geom[1] + s.geom[2] * std::sin(angle);
    } else {
        p.x = s.geom[0] + (s.geom[2] - s.geom[0]) * u;
        p.y = s.geom[1] + (s.geom[3] - s.geom[1]) * u;
    }
    return p;
}

}  // namespace refsim::render2d
