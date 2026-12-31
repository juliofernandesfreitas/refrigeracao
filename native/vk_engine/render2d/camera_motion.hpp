#pragma once

// Movimento da camera depois que o dedo sai da tela: inercia, duplo toque e restaurar. Roda na thread de
// desenho, um passo por quadro, sem alocar. O tempo entra em segundos: o resultado nao depende da taxa de quadros.
#include <algorithm>
#include <cmath>

#include "render2d/camera2d.hpp"

namespace refsim::render2d {

class CameraMotion {
public:
    /** Quanto maior, mais curta a inercia: a distancia percorrida e perto de velocidade / kDecayPerSecond. */
    static constexpr float kDecayPerSecond = 5.0F;
    static constexpr float kStopSpeed = 40.0F;  // px/s
    static constexpr float kMaxSpeed = 20000.0F;
    static constexpr float kAnimationSeconds = 0.25F;
    static constexpr float kDoubleTapZoom = 2.5F;
    /** Deste zoom para cima, o duplo toque volta ao enquadramento em vez de ampliar mais. */
    static constexpr float kDoubleTapResetAt = 6.0F;
    /** Aproximacao de uma peca (os mesmos numeros de vistaEscala.ts): constante de tempo, quanto da area livre a peca
     *  ocupa e faixa do zoom. */
    static constexpr float kApproachSeconds = 0.13F;
    static constexpr float kApproachWidth = 0.82F, kApproachHeight = 0.78F;
    static constexpr float kApproachMin = 1.35F, kApproachMax = 6.0F;

    [[nodiscard]] bool active() const { return mode_ != Mode::Idle; }

    /** Qualquer toque novo interrompe o movimento onde ele esta. */
    void stop() { mode_ = Mode::Idle; }

    /** Velocidade do dedo ao soltar, em px/s. */
    void fling(float vx, float vy) {
        stop();
        const float speed = std::hypot(vx, vy);
        if (!std::isfinite(speed) || speed < kStopSpeed) return;
        const float limit = std::min(speed, kMaxSpeed) / speed;
        vx_ = vx * limit;
        vy_ = vy * limit;
        mode_ = Mode::Fling;
    }

    /** `back`: ja muito perto, volta ao enquadramento inteiro; sem ele, para no zoom maximo. */
    void doubleTap(const Camera2D& camera, float x, float y, bool back = true) {
        if (!std::isfinite(x) || !std::isfinite(y)) return;
        if (back && camera.zoom() >= kDoubleTapResetAt) {
            reset(camera);
            return;
        }
        x_ = x;
        y_ = y;
        logFactor_ = std::log(std::min(kDoubleTapZoom, Camera2D::kMaxZoom / camera.zoom()));
        start(Mode::Zoom);
    }

    /** Aproxima e centraliza a caixa do mundo na area livre. Se a area livre mudar no caminho (o cartao abriu), o
     *  destino muda junto. */
    void approach(float x, float y, float w, float h) {
        if (!(w > 0.0F) || !(h > 0.0F)) return;
        box_ = {x + w * 0.5F, y + h * 0.5F, w, h};
        start(Mode::Approach);
    }

    void reset(const Camera2D& camera) {
        fromZoom_ = camera.zoom();
        fromCenter_ = camera.center();
        start(Mode::Reset);
    }

    /** Um quadro. `true` se a camera mudou. */
    bool step(float dtSeconds, Camera2D& camera) {
        if (mode_ == Mode::Idle || !(dtSeconds > 0.0F)) return false;
        const float dt = std::min(dtSeconds, 0.05F);  // um quadro atrasado nao vira um salto
        if (mode_ == Mode::Fling) return stepFling(dt, camera);
        if (mode_ == Mode::Approach) return stepApproach(dt, camera);

        const float before = progress_;
        elapsed_ += dt;
        const float t = std::min(elapsed_ / kAnimationSeconds, 1.0F);
        progress_ = 1.0F - (1.0F - t) * (1.0F - t) * (1.0F - t);  // desacelera no fim
        const bool done = t >= 1.0F;
        if (mode_ == Mode::Zoom) {
            camera.zoomAt(std::exp(logFactor_ * (progress_ - before)), x_, y_);
        } else if (done) {
            camera.reset();
        } else {
            const float zoom = std::exp(std::log(fromZoom_) * (1.0F - progress_));
            // O centro anda junto com o tamanho visivel: o desenho nao "varre" a tela ao afastar.
            const float weight = fromZoom_ > 1.001F ? (1.0F / zoom - 1.0F) / (1.0F / fromZoom_ - 1.0F)
                                                    : 1.0F - progress_;
            const Point2 home = camera.home();
            camera.setView(zoom, {home.x + (fromCenter_.x - home.x) * weight,
                                  home.y + (fromCenter_.y - home.y) * weight});
        }
        if (done) mode_ = Mode::Idle;
        return true;
    }

private:
    enum class Mode { Idle, Fling, Zoom, Reset, Approach };

    void start(Mode mode) {
        mode_ = mode;
        elapsed_ = progress_ = 0.0F;
    }

    bool stepFling(float dt, Camera2D& camera) {
        const float keep = std::exp(-kDecayPerSecond * dt);
        const float travel = (1.0F - keep) / kDecayPerSecond;  // integral exata da velocidade no passo
        const float dx = vx_ * travel;
        const float dy = vy_ * travel;
        const Point2 before = camera.center();
        camera.panBy(dx, dy);
        const float s = camera.scale();
        const Point2 after = camera.center();
        // Eixo parado pelo limite perde a velocidade, em vez de continuar empurrando.
        if (std::fabs((before.x - after.x) * s - dx) > 0.5F) vx_ = 0.0F;
        if (std::fabs((before.y - after.y) * s - dy) > 0.5F) vy_ = 0.0F;
        vx_ *= keep;
        vy_ *= keep;
        if (std::hypot(vx_, vy_) < kStopSpeed) mode_ = Mode::Idle;
        return true;
    }

    bool stepApproach(float dt, Camera2D& camera) {
        const float target = std::clamp(camera.zoomToFit(box_.w, box_.h, kApproachWidth, kApproachHeight), kApproachMin,
                                        kApproachMax);
        const float k = 1.0F - std::exp(-dt / kApproachSeconds);
        const float zoom = camera.zoom() * std::pow(target / camera.zoom(), k);
        const Point2 from = camera.center();
        const Point2 to{from.x + (box_.x - from.x) * k, from.y + (box_.y - from.y) * k};
        const float left = std::hypot(box_.x - to.x, box_.y - to.y) * camera.scale();
        const bool done = std::fabs(zoom / target - 1.0F) < 0.0008F && left < 0.5F;
        const Point2 before = camera.center();
        const float zoomBefore = camera.zoom();
        if (done) camera.setView(target, {box_.x, box_.y});
        else camera.setView(zoom, to);
        // Perto da borda do mundo o centro para antes: tambem e chegada.
        const Point2 after = camera.center();
        const bool stuck = std::fabs(zoom / target - 1.0F) < 0.0008F && camera.zoom() == zoomBefore &&
                           after.x == before.x && after.y == before.y;
        elapsed_ += dt;
        if (done || stuck || elapsed_ > 2.0F) mode_ = Mode::Idle;
        return true;
    }

    struct Box {
        float x = 0.0F, y = 0.0F, w = 1.0F, h = 1.0F;  // centro e medidas
    };
    Box box_{};
    Mode mode_ = Mode::Idle;
    float vx_ = 0.0F, vy_ = 0.0F;
    float x_ = 0.0F, y_ = 0.0F, logFactor_ = 0.0F;
    float fromZoom_ = 1.0F;
    Point2 fromCenter_{0.0F, 0.0F};
    float elapsed_ = 0.0F, progress_ = 0.0F;
};

}  // namespace refsim::render2d
