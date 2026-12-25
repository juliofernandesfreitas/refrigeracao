#pragma once

// Circuito sintetico fechado da PoC (N0, sem relacao com a BCCT): retas e curvas tangentes, comprimento normalizado.
#include <cmath>
#include <vector>

namespace refsim::render2d {

enum class PrimitiveKind : int { Line = 0, Arc = 1 };

struct TubePrimitive {
    PrimitiveKind kind = PrimitiveKind::Line;
    float x0 = 0.0F, y0 = 0.0F;  // reta: inicio; arco: centro
    float x1 = 0.0F, y1 = 0.0F;  // reta: fim
    float radius = 0.0F;
    float startAngle = 0.0F;  // radianos; y para baixo, sweep positivo = horario na tela
    float sweep = 0.0F;
    float s0 = 0.0F, s1 = 0.0F;  // posicao no circuito, 0..1
};

struct PathPoint {
    float x, y, tx, ty;
};

/** Limites do mundo do desenho (o circuito cabe inteiro, com margem). */
inline constexpr float kWorldWidth = 1.0F;
inline constexpr float kWorldHeight = 1.46F;
inline constexpr float kTubeHalfWidth = 0.022F;
inline constexpr float kPi = 3.14159265358979323846F;

inline PathPoint pointAt(const TubePrimitive& p, float t) {
    if (p.kind == PrimitiveKind::Line) {
        const float dx = p.x1 - p.x0;
        const float dy = p.y1 - p.y0;
        const float len = std::hypot(dx, dy);
        return {p.x0 + dx * t, p.y0 + dy * t, dx / len, dy / len};
    }
    const float a = p.startAngle + p.sweep * t;
    const float dir = p.sweep >= 0.0F ? 1.0F : -1.0F;
    return {p.x0 + p.radius * std::cos(a), p.y0 + p.radius * std::sin(a), -std::sin(a) * dir, std::cos(a) * dir};
}

inline std::vector<TubePrimitive> buildTubePath() {
    constexpr float kR = 0.07F;
    struct Step {
        float length;  // reta quando > 0
        float turnDeg;
    };
    constexpr Step kSteps[] = {{0.59F, 0},  {0, 180},  {0.52F, 0}, {0, -180}, {0.59F, 0}, {0, 90},
                               {0.52F, 0},  {0, 90},   {0.59F, 0}, {0, -180}, {0.52F, 0}, {0, 180},
                               {0.59F, 0},  {0, 90},   {1.08F, 0}, {0, 90}};

    std::vector<TubePrimitive> path;
    std::vector<float> lengths;
    float x = 0.17F, y = 0.12F, heading = 0.0F, total = 0.0F;
    for (const Step& step : kSteps) {
        TubePrimitive p{};
        float len = step.length;
        if (step.length > 0.0F) {
            p.kind = PrimitiveKind::Line;
            p.x0 = x;
            p.y0 = y;
            p.x1 = x + std::cos(heading) * step.length;
            p.y1 = y + std::sin(heading) * step.length;
            x = p.x1;
            y = p.y1;
        } else {
            const float sweep = step.turnDeg * kPi / 180.0F;
            const float side = sweep >= 0.0F ? 1.0F : -1.0F;
            p.kind = PrimitiveKind::Arc;
            p.radius = kR;
            p.x0 = x + kR * std::cos(heading + side * kPi / 2.0F);
            p.y0 = y + kR * std::sin(heading + side * kPi / 2.0F);
            p.startAngle = heading - side * kPi / 2.0F;
            p.sweep = sweep;
            heading += sweep;
            x = p.x0 + kR * std::cos(p.startAngle + sweep);
            y = p.y0 + kR * std::sin(p.startAngle + sweep);
            len = kR * std::fabs(sweep);
        }
        total += len;
        lengths.push_back(len);
        path.push_back(p);
    }
    float acc = 0.0F;
    for (std::size_t i = 0; i < path.size(); ++i) {
        path[i].s0 = acc / total;
        acc += lengths[i];
        path[i].s1 = acc / total;
    }
    return path;
}

}  // namespace refsim::render2d
