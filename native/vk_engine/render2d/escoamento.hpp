#pragma once

// O caminho do refrigerante na tela em escala, lido das proprias formas da cena (marca ESCOAMENTO, em ordem desde a
// saida do compressor): serve para levar a camera a um estado e para acompanhar uma porcao do fluido. So geometria.
#include <algorithm>
#include <cmath>

#include "render2d/cena.hpp"

namespace refsim::render2d {

/** MARCA.ESCOAMENTO em pintorCena.ts. */
inline constexpr int kFlagFlow = 32768;
/** MARCA.REPETE: desenho repetido de um pedaco do caminho; nao conta. */
inline constexpr int kFlagRepeat = 1048576;
/** Grossura dos tubos no desenho: 1 = em escala. */
inline constexpr float kMinTubes = 1.0F, kMaxTubes = 2.4F;

/** O que muda no desenho sem trocar a cena. Coordenada negativa = nenhum ponto acompanhado. */
struct FlowLook {
    float tubes = 1.0F;
    float heat = 0.0F;
    float markX = -1.0F, markY = -1.0F;
};

/** Regulador de pressao dos pressostatos de alta, como o desenho mostra. Pressoes em bar. */
struct PressureLook {
    float bar = 14.0F;
    float cutOut = 24.0F, differential = 4.0F;  // ajustes do KP5
    float main = 0.0F, compact = 0.0F;          // estalo do KP5 e do ACB: 0 = normal, 1 = desarmado
    float fanLead = 0.0F;                       // segundos que o ventilador da evaporadora andou com o compressor parado
};

struct FlowPoint {
    float x = 0.0F, y = 0.0F;
    float speed = 0.0F;  // unidades do mundo por segundo da animacao
    bool valid = false;
};

[[nodiscard]] inline bool isFlow(const Shape& s) {
    return (static_cast<int>(s.flags) & (kFlagFlow | kFlagRepeat)) == kFlagFlow && (s.kind == kShapeCapsule || s.kind == kShapeArc);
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

/** Posicao no caminho do tubo sob o ponto do mundo (a folga e a do dedo); negativo = nenhum tubo ali.
 *  `tubes` e a grossura escolhida do desenho. */
[[nodiscard]] inline float flowNear(const Scene& scene, float x, float y, float slack, float tubes) {
    constexpr float kTurn = 6.28318531F;
    float best = -1.0F, nearest = 0.0F;
    for (const Shape& s : scene.shapes) {
        if (!isFlow(s)) continue;
        float u = 0.0F, distance = 0.0F;
        if (s.kind == kShapeArc) {
            const float sweep = s.p[1];
            float delta = std::fmod(std::atan2(y - s.geom[1], x - s.geom[0]) - s.p[0], kTurn);
            if (delta < 0.0F) delta += kTurn;
            if (!(sweep > 0.0F) || delta > sweep) continue;  // fora da curva: a reta vizinha cobre a ponta
            u = delta / sweep;
            if (s.tau1 < s.tau0) u = 1.0F - u;
            distance = std::fabs(std::hypot(x - s.geom[0], y - s.geom[1]) - s.geom[2]);
        } else {
            const float dx = s.geom[2] - s.geom[0], dy = s.geom[3] - s.geom[1];
            u = std::clamp(((x - s.geom[0]) * dx + (y - s.geom[1]) * dy) / std::max(dx * dx + dy * dy, 1e-12F), 0.0F, 1.0F);
            distance = std::hypot(x - s.geom[0] - dx * u, y - s.geom[1] - dy * u);
        }
        if (distance > s.radius * tubes + slack || (best >= 0.0F && distance >= nearest)) continue;
        nearest = distance;
        best = s.movementScale + u * flowPieceLength(s);
    }
    return best;
}

}  // namespace refsim::render2d
