#pragma once

// Compressor hermetico em corte (referencia MTZ80) funcionando no proprio circuito: cada peca e uma forma, posta no
// lugar a cada quadro pelo angulo do virabrequim. E o mesmo desenho de src/ui/simulador/escala/mtz80 (WebGL do
// Canvas 2D); a comparacao da cinematica entre os dois esta em native/tests/vk_cena_test.cpp.
//
// Biela-manivela e cinematica, com medidas propostas; gas, oleo, cores e janelas das valvulas sao ilustrativos.
// Medidas em milimetros: x para a direita a partir do eixo, altura para cima a partir da base.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <span>
#include <vector>

#include "render2d/cena.hpp"
#include "render2d/mecanismo_percursos.hpp"  // gerado por tests/simulador-mecanismo-vulkan.test.ts

namespace refsim::render2d {

/** Formas so do mecanismo (scene.vert e scene.frag); nunca vem no arquivo da cena. */
enum class MechanismShape : int { Picture = 6, Shaft, Chamber, Oil, Mist, Pocket, Facet, Plate, Pipe, Drop };

namespace mechanism {

inline constexpr float kTurn = 6.28318530718F;
/** Raio da manivela, comprimento da biela, altura do pistao acima do pino e face da placa de valvulas. */
inline constexpr float kCrank = 17.29F, kRod = 62.0F, kCrown = 25.0F, kFace = 104.79F;
/** Altura do eixo de cada cilindro, a partir da base. */
inline constexpr float kCylinder[2] = {112.0F, 96.0F};
/** Cilindros a 90 graus, vistos na diagonal. */
inline constexpr float kDiagonal = 0.70710678F;
inline constexpr float kDefaultSpeed = 1.5F, kMinSpeed = 0.05F, kMaxSpeed = 8.0F;  // voltas por segundo
/** Desenho do corpo: de -190 a 190 mm, com a altura de -13 a 427. */
inline constexpr float kHalfWidth = 190.0F, kBottom = -13.0F, kTop = 427.0F;

inline float unit(float x) { return std::clamp(x, 0.0F, 1.0F); }
inline float smooth(float a, float b, float x) {
    const float u = unit((x - a) / (b - a));
    return u * u * (3.0F - 2.0F * u);
}

/** Distancia do eixo ao pino do pistao `i` com o virabrequim no angulo `a`. */
inline float pin(int i, float a) {
    const float f = a - static_cast<float>(i) * kTurn / 4.0F, s = kCrank * std::sin(f);
    return kCrank * std::cos(f) + std::sqrt(kRod * kRod - s * s);
}

/** Fracao do ciclo: 0 no ponto morto superior; ate 0,5 admite, depois comprime e descarrega. */
inline float phase(int i, double a) {
    const double f = a / 6.283185307179586 - static_cast<double>(i) / 4.0;
    return static_cast<float>(f - std::floor(f));
}

/** Janelas ilustrativas das valvulas, as mesmas de src/mecanismos/alternativo.ts. */
inline float window(float f, float a, float b) {
    const float j = (f - a) / (b - a);
    return j > 0.0F && j < 1.0F ? smooth(0.0F, 0.2F, j) * (1.0F - smooth(0.8F, 1.0F, j)) : 0.0F;
}
inline float suctionLift(float f) { return window(f, 0.03F, 0.5F); }
inline float dischargeLift(float f) { return window(f, 0.8F, 1.0F); }

using Color = std::array<float, 3>;
inline Color blend(const Color& a, const Color& b, float k) {
    return {a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k};
}

/** Caminho [x, altura] com o comprimento acumulado ate cada ponto. */
struct Path {
    std::vector<Point> points;
    std::vector<float> length;
    explicit Path(std::span<const Point> p) : points(p.begin(), p.end()), length(1, 0.0F) {
        for (std::size_t i = 1; i < points.size(); ++i) {
            length.push_back(length.back() + std::hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
        }
    }
    [[nodiscard]] float total() const { return length.back(); }
    struct Place {
        float x, y, dx, dy;
    };
    [[nodiscard]] Place at(float s) const {
        const auto next = std::upper_bound(length.begin() + 1, length.end() - 1, s);
        const auto b = static_cast<std::size_t>(next - length.begin()), a = b - 1;
        const float u = unit((s - length[a]) / std::max(1e-6F, length[b] - length[a]));
        const float dx = points[b].x - points[a].x, dy = points[b].y - points[a].y;
        const float n = std::max(std::hypot(dx, dy), 1e-6F);
        return {points[a].x + dx * u, points[a].y + dy * u, dx / n, dy / n};
    }
};

inline Path straight(float x0, float x1, float h) {
    std::array<Point, 25> p{};
    for (std::size_t i = 0; i < p.size(); ++i) p[i] = {x0 + (x1 - x0) * static_cast<float>(i) / 24.0F, h};
    return Path(p);
}

/** Vertice da lateral de um prisma que gira: ponto e normal, no plano do virabrequim. */
struct Edge {
    float x, y, nx, ny;
};

inline void arc(std::vector<Edge>& out, float cx, float r, float a0, float a1, int n) {
    for (int i = 0; i <= n; ++i) {
        const float a = (a0 + (a1 - a0) * static_cast<float>(i) / static_cast<float>(n)) * kTurn / 360.0F;
        out.push_back({cx + r * std::cos(a), r * std::sin(a), std::cos(a), std::sin(a)});
    }
}

inline std::vector<Edge> flat(const Edge& a, const Edge& b) {
    const float l = std::hypot(b.x - a.x, b.y - a.y), nx = (b.y - a.y) / l, ny = -(b.x - a.x) / l;
    return {{a.x, a.y, nx, ny}, {b.x, b.y, nx, ny}};
}

}  // namespace mechanism

class Mechanism {
public:
    /** Folga sobre o que um quadro usa (testado): o buffer do desenho nasce com este tamanho. */
    static constexpr std::uint32_t kMaxShapes = 1536;

    Mechanism() {
        using namespace mechanism;
        arc(arm_, 0.0F, 19.0F, 90.0F, 270.0F, 18);
        arc(arm_, kCrank, 17.0F, -90.0F, 90.0F, 18);
        std::vector<Edge> outer;
        arc(outer, 0.0F, 45.0F, 115.0F, 245.0F, 26);
        const float a = 85.0F * kTurn / 360.0F;
        const Edge up{16.0F * std::cos(a), 16.0F * std::sin(a), 0.0F, 0.0F}, down{up.x, -up.y, 0.0F, 0.0F};
        counterweight_ = {outer, flat(up, outer.front()), flat(outer.back(), down), flat(down, up)};

        seed(kDirect, 46);
        seed(kMotor, 104);
        seed(kDischarge1, 16);
        seed(kDischarge2, 16);
        seed(kPipe1, 24);
        seed(kPipe2, 13);
        seed(kDown, 40);
        seed(kOut, 26);
        for (std::size_t i = 0; i < drops_.size(); ++i) {
            drops_[i] = {static_cast<float>(i) / static_cast<float>(drops_.size()), random() * kTurn, 0.8F + random() * 0.5F};
        }
        for (auto& b : bubbles_) b = {(random() * 2.0F - 1.0F) * 90.0F, 20.0F + random() * 40.0F, 0.5F + random() * 0.8F};
    }

    /** Voltas por segundo pedidas; a velocidade chega la aos poucos e o angulo nunca salta. */
    void setSpeed(float turnsPerSecond) {
        if (std::isfinite(turnsPerSecond)) wanted_ = std::clamp(turnsPerSecond, mechanism::kMinSpeed, mechanism::kMaxSpeed);
    }
    /** Desligado por um pressostato: para aos poucos e, ao religar, volta a velocidade pedida. */
    void setRunning(bool running) { running_ = running; }
    void setLayers(bool gas, bool oil) {
        gas_ = gas;
        oil_ = oil;
    }
    [[nodiscard]] double angle() const { return angle_; }
    [[nodiscard]] float speed() const { return speed_; }
    /** Relogio do oleo e do gas. */
    [[nodiscard]] float time() const { return time_; }
    /** Quanto o fluido e os ventiladores do circuito andam para cada segundo (telaEscala.ts, ritmo()). */
    [[nodiscard]] float pace() const { return paceOf(speed_) * (running_ ? 1.0F : mechanism::unit(speed_ / 0.4F)); }
    /** O mesmo ritmo com o compressor ligado: o ventilador da evaporadora nao para com ele. */
    [[nodiscard]] float ratedPace() const { return paceOf(wanted_); }

    void advance(float dt) {
        using namespace mechanism;
        if (!(dt > 0.0F)) return;
        speed_ += ((running_ ? wanted_ : 0.0F) - speed_) * (1.0F - std::exp(-dt / 0.35F));
        if (!running_ && speed_ < 0.01F) speed_ = 0.0F;
        step_ = speed_ * kTurn * dt;
        angle_ += static_cast<double>(step_);
        const float alive = unit(speed_ / 0.4F);
        time_ += dt * (0.25F + 0.75F * std::min(speed_ / 1.5F, 1.6F)) * alive;
        const float v = std::min(330.0F, 78.0F * std::pow(speed_, 0.8F)) * dt;
        flow_ = std::fmod(flow_ + v * 1.5F, kTurn / 0.16F * 1000.0F);
        const auto a = static_cast<float>(std::fmod(angle_, 6.283185307179586));
        const float highPulse = 1.0F + 0.35F * std::sin(2.0F * a), lowPulse = 1.0F + 0.25F * std::sin(2.0F * a + 2.0F);
        for (Particle& p : gases_) {
            const float total = paths_[p.path].total();
            p.s += v * p.pace * (isSuction(p.path) ? lowPulse : highPulse) * (isPipe(p.path) ? 1.7F : 1.1F);
            if (p.s > total) {
                p.s = std::fmod(p.s, total);
                p.offset = random() * 2.0F - 1.0F;
                p.pace = 0.75F + random() * 0.5F;
                p.phase = random() * 100.0F;
            }
        }
        for (OilDrop& g : drops_) {
            g.k += dt * 1.6F * alive * g.v;
            if (g.k > 1.0F) g = {0.0F, random() * kTurn, 0.7F + random() * 0.6F};
        }
        for (Bubble& b : bubbles_) {
            b.h += dt * 7.0F * alive * (0.5F + b.r);
            if (b.h > 62.0F) b = {(random() * 2.0F - 1.0F) * 90.0F, 22.0F + random() * 10.0F, 0.5F + random() * 0.8F};
        }
    }

    /** As formas deste instante, de tras para a frente. `pixelsPerMm`: tamanho na tela, para nada sumir de tao fino. */
    void build(const MechanismPlace& place, float pixelsPerMm, std::vector<Shape>& out) {
        using namespace mechanism;
        out.clear();
        out_ = &out;
        place_ = &place;
        fine_ = 1.15F / std::max(pixelsPerMm, 1e-3F);
        low_ = {place.low[0], place.low[1], place.low[2]};
        middle_ = {place.middle[0], place.middle[1], place.middle[2]};
        high_ = {place.high[0], place.high[1], place.high[2]};
        a_ = static_cast<float>(std::fmod(angle_, 6.283185307179586));

        picture(MechanismPicture::Body, -kHalfWidth, kBottom, kHalfWidth, kTop, Mask::None);
        if (gas_) paint(MechanismShape::Mist, {-145.0F, 0.0F, 145.0F, 420.0F}, low_);
        rotating();
        if (oil_) oil();
        cylinder(0);
        cylinder(1);
        if (gas_) gas();
        if (oil_) splashes();
    }

private:
    enum class Mask : int { None = 0, Rotating = 1, Rods = 2, Cylinder = 3 };
    enum PathId : std::size_t { kDirect, kMotor, kDischarge1, kDischarge2, kPipe1, kPipe2, kDown, kOut, kPathCount };
    struct Particle {
        std::size_t path;
        float s, offset, pace, phase;
    };
    struct OilDrop {
        float k, a, v;
    };
    struct Bubble {
        float x, h, r;
    };

    static bool isSuction(std::size_t p) { return p == kDirect || p == kMotor; }
    static bool isPipe(std::size_t p) { return p >= kPipe1; }

    /** Sequencia propria: o desenho de um instante e sempre o mesmo nos testes. */
    float random() {
        seed_ ^= seed_ << 13U;
        seed_ ^= seed_ >> 17U;
        seed_ ^= seed_ << 5U;
        return static_cast<float>(seed_ >> 8U) / 16777216.0F;
    }

    void seed(std::size_t path, int count) {
        for (int i = 0; i < count; ++i) {
            gases_.push_back({path, random() * paths_[path].total(), random() * 2.0F - 1.0F, 0.75F + random() * 0.5F,
                              random() * 100.0F});
        }
    }

    /** Meia largura por onde o gas se espalha a `s` mm do comeco. */
    [[nodiscard]] float spread(std::size_t path, float s) const {
        using mechanism::smooth;
        switch (path) {
            case kDirect: return s < 45.0F ? 8.0F : 4.0F + 6.0F * smooth(45, 80, s) * (1.0F - smooth(120, 170, s));
            case kMotor:
                return s < 45.0F ? 8.0F : s < 330.0F ? 9.0F + 6.0F * smooth(60, 160, s) * (1.0F - smooth(260, 330, s)) : 3.2F;
            case kDischarge1: return s < 60.0F ? 3.0F : 5.0F;
            case kDischarge2: return s < 60.0F ? 3.0F : 7.0F;
            case kOut: return s > paths_[kOut].total() - 14.0F ? 6.0F : 1.9F;
            default: return 1.9F;
        }
    }

    // ── Pecas basicas do quadro ──

    Shape& add(MechanismShape kind, const std::array<float, 4>& geom, const mechanism::Color& color = {1, 1, 1},
               float alpha = 1.0F) {
        Shape s{};
        std::copy_n(geom.begin(), 4, s.geom);
        s.kind = static_cast<float>(kind);
        s.color[0] = color[0];
        s.color[1] = color[1];
        s.color[2] = color[2];
        s.color[3] = alpha;
        s.movement = place_->originX;  // o mecanismo nao usa a tabela: aqui vai o lugar dele
        s.movementScale = place_->base;
        s.pivotX = place_->scale;
        out_->push_back(s);
        return out_->back();
    }
    /** geom = x0, altura 0, x1, altura 1. */
    Shape& paint(MechanismShape kind, const std::array<float, 4>& box, const mechanism::Color& color) {
        return add(kind, box, color);
    }
    void region(float (&target)[4], MechanismPicture p) const {
        std::copy_n(place_->regions[static_cast<std::size_t>(p)], 4, target);
    }
    /** Imagem com a luz pronta; `b` e `k`: mistura entre duas posicoes. */
    void picture(MechanismPicture a, float x0, float h0, float x1, float h1, Mask mask, MechanismPicture b, float k) {
        Shape& s = add(MechanismShape::Picture, {x0, h0, x1, h1});
        s.flags = static_cast<float>(mask);
        region(s.color2, a);
        region(s.p, b);
        s.tau0 = k;
    }
    void picture(MechanismPicture a, float x0, float h0, float x1, float h1, Mask mask) {
        picture(a, x0, h0, x1, h1, mask, a, 0.0F);
    }

    /** Faixa de uma superficie curva: a cor vem da imagem do eixo, consultada em u (mm) e `height`; negativa = a
     *  propria altura. `sides`: 1 = borda esquerda suave, 2 = direita. */
    void facet(float x0, float h0, float x1, float h1, float u0, float u1, float light0, float light1, float height, int sides) {
        if (x1 < x0) {
            std::swap(x0, x1);
            std::swap(u0, u1);
            std::swap(light0, light1);
        }
        Shape& s = add(MechanismShape::Facet, {x0, h0, x1, h1});
        s.radius = static_cast<float>(sides);
        s.flags = static_cast<float>(Mask::Rotating);
        region(s.color2, MechanismPicture::Shaft);
        s.p[0] = u0;
        s.p[1] = u1;
        s.p[2] = light0;
        s.p[3] = light1;
        s.tau0 = height;
    }

    /** Lateral de um prisma que gira: so as faces voltadas para quem olha, com a luz tirada da normal. */
    void side(const std::vector<mechanism::Edge>& edges, float h0, float h1, float radius) {
        using namespace mechanism;
        const float c = std::cos(a_), s = std::sin(a_);
        struct Seen {
            float x, z, u, light;
        };
        std::array<Seen, 40> seen{};
        const std::size_t n = std::min(edges.size(), seen.size());
        for (std::size_t i = 0; i < n; ++i) {
            const Edge& e = edges[i];
            const float x = e.x * c - e.y * s, y = e.x * s + e.y * c, nx = e.nx * c - e.ny * s, ny = e.nx * s + e.ny * c;
            const float across = kDiagonal * (ny - nx), toward = kDiagonal * (nx + ny), depth = kDiagonal * (x + y);
            const float steep = std::fabs(across);
            seen[i] = {kDiagonal * (y - x), toward,
                       (steep < 0.5F ? across : std::copysign(0.5F + (steep - 0.5F) * 0.16F, across)) * radius,
                       (0.62F + 0.38F * smooth(-40.0F, 30.0F, depth)) * (0.42F + 0.58F * unit(toward * 1.35F))};
        }
        const auto visible = [&](std::size_t i) { return i + 1 < n && seen[i].z + seen[i + 1].z > 0.001F; };
        for (std::size_t i = 0; i + 1 < n; ++i) {
            if (!visible(i)) continue;
            const Seen &p = seen[i], &q = seen[i + 1];
            const bool loose0 = i == 0 || !visible(i - 1), loose1 = !visible(i + 1);  // sem vizinha: borda da peca
            const bool swapped = q.x < p.x;
            const int sides = ((swapped ? loose1 : loose0) ? 1 : 0) + ((swapped ? loose0 : loose1) ? 2 : 0);
            facet(p.x, h0, q.x, h1, p.u, q.u, p.light, q.light, -1.0F, sides);
        }
    }

    void drop(float x, float y, float angle, float length, float width, const mechanism::Color& color, float alpha) {
        if (alpha <= 0.004F) return;
        add(MechanismShape::Drop, {x, y, length, width}, color, alpha).tau0 = angle;
    }

    /** Pipa a pipa, com largura e opacidade por ponta; `inside` = recorta pela mascara dos tubos. */
    template <typename Radius, typename Alpha>
    void pipe(const mechanism::Path& path, const mechanism::Color& color, bool inside, Radius radius, Alpha alpha) {
        const auto& p = path.points;
        const auto cut = [&](std::size_t j) {
            const auto &before = p[j > 0 ? j - 1 : 0], &after = p[std::min(p.size() - 1, j + 1)];
            const float n = std::max(std::hypot(after.x - before.x, after.y - before.y), 1e-6F), w = radius(path.length[j]);
            const float nx = -(after.y - before.y) / n * w, ny = (after.x - before.x) / n * w;
            return std::array<float, 4>{p[j].x + nx, p[j].y + ny, p[j].x - nx, p[j].y - ny};
        };
        auto a = cut(0);
        for (std::size_t i = 0; i + 1 < p.size(); ++i) {
            const auto b = cut(i + 1);
            const float s0 = path.length[i], s1 = path.length[i + 1], alpha0 = alpha(s0), alpha1 = alpha(s1);
            if (alpha0 > 0.0F || alpha1 > 0.0F) {
                Shape& s = add(MechanismShape::Pipe, a, color);
                std::copy_n(b.begin(), 4, s.p);
                s.tau0 = s0;
                s.tau1 = s1;
                s.f0 = alpha0;
                s.f1 = alpha1;
                s.material = flow_;
                s.hatch = inside ? 1.0F : 0.0F;
            }
            a = b;
        }
    }

    [[nodiscard]] mechanism::Color gasColor(float f) const {
        using namespace mechanism;
        if (f < 0.5F) return blend(high_, low_, smooth(0.0F, 0.06F, f));
        if (f < 0.75F) return blend(low_, middle_, smooth(0.52F, 0.75F, f));
        return blend(middle_, high_, smooth(0.75F, 0.86F, f));
    }

    // ── Quadro ──

    void rotating() {
        using namespace mechanism;
        const float c = std::cos(a_), s = std::sin(a_), xm = kDiagonal * kCrank * (s - c), blur = smooth(0.15F, 0.9F, step_);
        const auto shaft = [&](float h0, float h1, float r) {
            Shape& q = add(MechanismShape::Shaft, {-r, h0, r, h1});
            q.flags = static_cast<float>(Mask::Rotating);
            region(q.color2, MechanismPicture::Shaft);
            region(q.p, MechanismPicture::RotorBars);
            q.tau0 = a_;
            q.tau1 = blur;
            q.f0 = oil_ ? 1.0F : 0.0F;
        };
        shaft(17.0F, 81.0F, 17.2F);
        shaft(126.0F, 144.0F, 14.2F);
        shaft(157.0F, 304.0F, 36.0F);
        const auto neck = [&] { facet(-12.5F, 144.0F, 12.5F, 157.0F, -12.5F, 12.5F, 0.9F, 0.9F, 165.0F, 3); };
        const bool weightInFront = c + s < 0.0F;
        if (weightInFront) neck();
        for (const auto& l : counterweight_) side(l, 144.0F, 157.0F, 44.0F);
        if (!weightInFront) neck();
        // Moente e bracos
        const float light = 0.8F + 0.2F * smooth(-17.0F, 17.0F, kDiagonal * kCrank * (c + s));
        facet(xm - 13.5F, 88.0F, xm + 13.5F, 120.0F, -13.4F, 13.4F, light, light, -1.0F, 3);
        side(arm_, 81.0F, 88.5F, 34.0F);
        side(arm_, 119.5F, 126.0F, 34.0F);
        // Bielas: a cabeca acompanha o moente; a haste liga o moente ao pino
        for (int i = 0; i < 2; ++i) {
            const float way = i != 0 ? 1.0F : -1.0F, k = (way * kDiagonal * pin(i, a_) - xm) / (kDiagonal * kRod), h = kCylinder[i];
            const float r0 = i != 0 ? 11.0F : -42.0F, r1 = i != 0 ? 42.0F : -11.0F;
            picture(i != 0 ? MechanismPicture::RodBar2 : MechanismPicture::RodBar1, xm + r0 * k * way, h - 9.0F,
                    xm + r1 * k * way, h + 9.0F, Mask::Rods);
            picture(i != 0 ? MechanismPicture::RodHead2 : MechanismPicture::RodHead1, xm - 21.0F, h - 9.0F, xm + 21.0F,
                    h + 9.0F, Mask::Rods);
        }
    }

    void oil() {
        using mechanism::smooth;
        paint(MechanismShape::Oil, {-132.0F, 12.0F, 132.0F, 67.0F}, {1, 1, 1}).tau0 = 0.35F + 0.9F * mechanism::unit(speed_ / 3.0F);
        for (const Bubble& b : bubbles_) {
            const float x = std::fabs(b.x), r = std::max(b.r, fine_ * 0.7F);
            if (x <= 36.0F) continue;
            drop(b.x, b.h, 0.0F, r, r, {1.0F, 0.93F, 0.6F},
                 0.55F * smooth(62.0F, 58.0F, b.h) * smooth(20.0F + x * 0.1F, 34.0F + x * 0.1F, b.h));
        }
    }

    /** Pistao, gas na camara e valvulas anelares (curso ampliado para ser visto: ilustrativo). */
    void cylinder(int i) {
        using namespace mechanism;
        const float way = i != 0 ? 1.0F : -1.0F, x = pin(i, a_), h = kCylinder[i], f = phase(i, angle_), crown = x + kCrown;
        const float cx = way * kDiagonal * (x + 3.75F);
        picture(i != 0 ? MechanismPicture::Piston2a : MechanismPicture::Piston1a, cx - 34.0F, h - 26.5F, cx + 34.0F,
                h + 26.5F, Mask::Cylinder, i != 0 ? MechanismPicture::Piston2b : MechanismPicture::Piston1b,
                unit((79.29F - x) / 34.58F));
        if (gas_) {
            const float a = way * 20.0F, b = way * 96.0F;
            Shape& s = paint(MechanismShape::Chamber, {std::min(a, b), h - 25.0F, std::max(a, b), h + 25.0F}, gasColor(f));
            s.flags = static_cast<float>(Mask::Cylinder);
            s.tau0 = way;
            s.tau1 = crown;
            s.f0 = kFace;
            s.f1 = h;
            s.material = 0.012F + 0.05F * smooth(0.5F, 0.85F, f) * (1.0F - smooth(0.95F, 1.0F, f) * 0.6F);
        }
        const auto plate = [&](float u0, float u1, float h0, float h1, const std::array<float, 4>& low,
                               const std::array<float, 4>& high) {
            const float x0 = way * kDiagonal * u0, x1 = way * kDiagonal * u1;
            Shape& s = add(MechanismShape::Plate, {std::min(x0, x1), h0, std::max(x0, x1), h1}, {low[0], low[1], low[2]}, low[3]);
            std::copy_n(high.begin(), 4, s.color2);
            s.radius = 3.0F;
        };
        constexpr std::array<float, 4> kLight{0.97F, 0.98F, 1.0F, 1.0F}, kDark{0.62F, 0.65F, 0.7F, 1.0F},
            kRim{0.04F, 0.05F, 0.07F, 0.9F}, kSpring{0.8F, 0.83F, 0.88F, 1.0F};
        constexpr float kThick = 1.5F;
        const float suction = kFace + 3.4F - std::min(suctionLift(f) * 4.2F, kFace + 1.8F - crown);
        const float discharge = kFace + 9.2F + dischargeLift(f) * 3.6F;
        for (const float g : {1.0F, -1.0F}) {
            const auto ring = [&](float u0, float r0, float r1) {
                const float a = h + std::min(g * r0, g * r1), b = h + std::max(g * r0, g * r1);
                plate(u0 - 0.5F, u0 + kThick + 0.5F, a - 0.4F, b + 0.4F, kRim, kRim);
                plate(u0, u0 + kThick, a, b, kDark, kLight);
            };
            ring(suction, 15.2F, 23.8F);
            ring(discharge, 3.6F, 10.6F);
            const float start = discharge + kThick, step = (kFace + 14.6F - start) / 4.0F;
            for (int j = 0; j < 4; ++j) {
                const float at = start + step * static_cast<float>(j), odd = j % 2 != 0 ? 1.6F : 0.6F;
                plate(at + 0.15F, at + step - 0.15F, h + g * 7.0F - odd, h + g * 7.0F + 2.2F - odd, kSpring, kSpring);
            }
        }
    }

    /** Interior de silenciosos e plenos. */
    void pocket(float x0, float h0, float x1, float h1, float alpha, float radius) {
        Shape& s = paint(MechanismShape::Pocket, {x0, h0, x1, h1}, high_);
        s.tau0 = alpha;
        s.tau1 = radius;
    }

    void gas() {
        using namespace mechanism;
        pocket(-88.4F, 161.0F, -60.0F, 297.5F, 0.4F, 11.0F);
        pocket(60.0F, 161.0F, 88.4F, 297.5F, 0.4F, 11.0F);
        for (int i = 0; i < 2; ++i) {
            const float way = i != 0 ? 1.0F : -1.0F, a = way * kDiagonal * (kFace + 9.0F), b = way * kDiagonal * (kFace + 18.0F);
            pocket(std::min(a, b), kCylinder[i] - 17.6F, std::max(a, b), kCylinder[i] + 17.6F, 0.5F, 1.0F);
        }
        const auto thin = [](float) { return 3.9F; };
        const auto solid = [](float) { return 0.92F; };
        const float end = paths_[kOut].total();
        pipe(paths_[kPipe1], high_, true, thin, solid);
        pipe(paths_[kPipe2], high_, true, thin, solid);
        pipe(paths_[kDown], high_, true, thin, solid);
        pipe(paths_[kOut], high_, true, thin, [&](float s) { return 0.92F * (1.0F - smooth(end - 16.0F, end - 6.0F, s)); });
        pipe(entry_, low_, false, [](float s) { return s < 30.0F ? 11.0F : 11.0F + (s - 30.0F) * 0.25F; },
             [](float s) { return 1.0F - smooth(28.0F, 60.0F, s); });
        pipe(exit_, high_, false, [](float s) { return 4.0F + 7.0F * smooth(4.0F, 20.0F, s); },
             [](float s) { return smooth(0.0F, 8.0F, s); });

        const Color white{1.0F, 1.0F, 1.0F}, paleLow = blend(low_, white, 0.35F), paleHigh = blend(high_, white, 0.55F);
        const float stretch = 1.0F + 0.25F * std::sqrt(speed_);
        for (const Particle& p : gases_) {
            const Path& path = paths_[p.path];
            const auto q = path.at(p.s);
            const bool suction = isSuction(p.path);
            const float total = path.total();
            const float off = (p.offset * 0.85F + 0.15F * std::sin(time_ * 1.7F * p.pace + p.phase)) * spread(p.path, p.s);
            const float x = q.x - q.dy * off, y = q.y + q.dx * off;
            float alpha = 0.95F * (1.0F - smooth(total - (suction ? 6.0F : 8.0F), total, p.s));
            if (!suction) alpha *= smooth(0.0F, 8.0F, p.s);
            if ((p.path == kDischarge1 || p.path == kDischarge2) && p.s < 48.0F) alpha *= 0.55F;
            if (p.path == kDown) alpha *= 1.0F - smooth(total * 0.8F, total * 0.9F, p.s);
            if (p.path == kOut) alpha *= smooth(total - 34.0F, total - 24.0F, p.s);
            if (isPipe(p.path)) alpha *= smooth(60.0F, 66.0F, y);
            drop(x, y, std::atan2(q.dy, q.dx), std::max((suction ? 3.3F : 2.0F) * stretch, fine_ * 1.3F),
                 std::max(suction ? 1.35F : 1.05F, fine_), suction ? paleLow : paleHigh, alpha);
        }
        molecules(0);
        molecules(1);
    }

    static float hash(double n) {
        const double s = std::sin(n * 127.1 + 311.7) * 43758.5453;
        return static_cast<float>(s - std::floor(s));
    }

    /** Em cada ciclo: entram pela valvula de succao, ficam mais juntas na compressao e saem pela de descarga. */
    void molecules(int i) {
        using namespace mechanism;
        constexpr int kMolecules = 44;
        const float way = i != 0 ? 1.0F : -1.0F, f = phase(i, angle_), crown = pin(i, a_) + kCrown, h = kCylinder[i], t = time_;
        const double cycle = std::floor(angle_ / 6.283185307179586 - i / 4.0);
        const Color color = blend(gasColor(f), {1.0F, 1.0F, 1.0F}, 0.45F);
        for (int j = 0; j < kMolecules; ++j) {
            const auto r = [&](int n) { return hash(cycle * 13.7 + j * 3.1 + n * 57.3 + i * 911.0); };
            const float in = 0.05F + 0.4F * (static_cast<float>(j) + r(1)) / kMolecules, out = 0.81F + 0.16F * r(2);
            if (f < in - 0.05F || f > out + 0.07F) continue;
            const float b = (r(3) * 2.0F - 1.0F) * 20.5F + std::sin(t * 3.0F * (0.6F + r(4)) + r(5) * 9.0F) * 1.3F;
            const float chord = std::sqrt(std::max(0.0F, 529.0F - b * b));
            const float v = (r(6) * 2.0F - 1.0F) * chord * 0.85F + std::cos(t * 2.3F * (0.6F + r(7)) + r(8) * 9.0F) * 1.2F;
            float u = crown + std::clamp(r(9) + 0.05F * std::sin(t * 2.7F + r(4) * 9.0F), 0.03F, 0.97F) * (kFace + 2.4F - crown);
            float bb = b, vv = v, alpha = 1.0F;
            const float g = b > 0.0F ? 1.0F : -1.0F;
            if (f < in) {
                const float k = (f - in + 0.05F) / 0.05F;
                if (k < 0.45F) {
                    const float e = k / 0.45F;
                    u = kFace + 8.0F - 2.2F * e;
                    bb = g * (31.0F - 11.5F * e);
                    vv = 0.0F;
                } else {
                    const float e = smooth(0.45F, 1.0F, k);
                    u = kFace + 5.8F + (u - kFace - 5.8F) * e;
                    bb = g * 19.5F + (b - g * 19.5F) * e;
                    vv = v * e;
                }
                alpha = smooth(0.0F, 0.2F, k);
            } else if (f > out) {
                const float k = (f - out) / 0.07F;
                if (k < 0.55F) {
                    const float e = smooth(0.0F, 0.55F, k);
                    u += (kFace + 8.0F - u) * e;
                    bb += (g * 6.5F - bb) * e;
                    vv *= 1.0F - e;
                } else {
                    const float e = (k - 0.55F) / 0.45F;
                    u = kFace + 8.0F + 7.0F * e;
                    bb = g * (6.5F + 7.0F * e);
                    vv = 0.0F;
                    alpha = 1.0F - smooth(0.6F, 1.0F, e);
                }
            }
            drop(way * kDiagonal * (u - vv), h + bb, r(5) * 6.28F + t * (r(6) - 0.5F) * 4.0F, std::max(1.7F, fine_ * 1.1F),
                 std::max(1.35F, fine_), color, alpha * 0.96F);
        }
    }

    void splashes() {
        using mechanism::smooth;
        for (const OilDrop& g : drops_) {
            drop(std::sin(g.a) * (13.0F + 26.0F * g.k * g.v), 302.0F + 13.0F * g.k - 26.0F * g.k * g.k, mechanism::kTurn / 4.0F,
                 std::max(1.5F, fine_), std::max(1.0F, fine_ * 0.8F), {1.0F, 0.78F, 0.12F},
                 0.95F * smooth(0.0F, 0.1F, g.k) * (1.0F - smooth(0.75F, 1.0F, g.k)) * mechanism::unit(speed_ * 2.0F));
        }
    }

    // Estado do movimento
    double angle_ = 0.6;
    [[nodiscard]] static float paceOf(float speed) { return std::clamp(std::sqrt(speed / 1.5F), 0.12F, 2.2F); }
    float speed_ = mechanism::kDefaultSpeed, wanted_ = mechanism::kDefaultSpeed;
    bool running_ = true;
    float time_ = 0.0F, step_ = 0.0F, flow_ = 0.0F;
    bool gas_ = true, oil_ = true;
    std::uint32_t seed_ = 0x9E3779B9U;
    std::vector<Particle> gases_;
    std::array<OilDrop, 14> drops_{};
    std::array<Bubble, 12> bubbles_{};

    // Geometria fixa
    std::vector<mechanism::Edge> arm_;
    std::array<std::vector<mechanism::Edge>, 4> counterweight_;
    const std::array<mechanism::Path, kPathCount> paths_{
        mechanism::Path(mechanism::kSuccaoDireta), mechanism::Path(mechanism::kSuccaoMotor),
        mechanism::Path(mechanism::kDescarga1),    mechanism::Path(mechanism::kDescarga2),
        mechanism::Path(mechanism::kCilindro1),    mechanism::Path(mechanism::kCilindro2),
        mechanism::Path(mechanism::kDesce),        mechanism::Path(mechanism::kSai)};
    const mechanism::Path entry_ = mechanism::straight(-173.0F, -112.0F, 265.0F);
    const mechanism::Path exit_ = mechanism::straight(126.0F, 173.0F, 74.0F);

    // So durante build()
    std::vector<Shape>* out_ = nullptr;
    const MechanismPlace* place_ = nullptr;
    float a_ = 0.0F, fine_ = 0.0F;
    mechanism::Color low_{}, middle_{}, high_{};
};

}  // namespace refsim::render2d
