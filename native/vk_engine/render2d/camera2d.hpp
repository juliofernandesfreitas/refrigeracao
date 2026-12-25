#pragma once

// Camera 2D em coordenadas logicas da janela (as mesmas do toque), independente da pre-rotation (REV-05).
#include <algorithm>
#include <cmath>

#include "render2d/tube_path.hpp"

namespace refsim::render2d {

struct Point2 {
    float x, y;
};

class Camera2D {
public:
    static constexpr float kMinZoom = 1.0F;
    static constexpr float kMaxZoom = 16.0F;

    /** Tamanho do mundo desenhado; o padrao e o circuito sintetico da PoC. */
    void setWorld(float width, float height) {
        if (!(width > 0.0F) || !(height > 0.0F)) return;
        worldW_ = width;
        worldH_ = height;
        zoom_ = 1.0F;
        cx_ = width * 0.5F;
        cy_ = height * 0.5F;
        clampCenter();
    }

    void resize(float width, float height) {
        if (!(width > 0.0F) || !(height > 0.0F)) return;
        width_ = width;
        height_ = height;
        clampCenter();
    }

    /** Pixels logicos por unidade de mundo. */
    [[nodiscard]] float scale() const {
        return std::min(width_ / worldW_, height_ / worldH_) * zoom_;
    }
    [[nodiscard]] float zoom() const { return zoom_; }
    [[nodiscard]] Point2 center() const { return {cx_, cy_}; }

    [[nodiscard]] Point2 worldToScreen(float x, float y) const {
        const float s = scale();
        return {(x - cx_) * s + width_ * 0.5F, (y - cy_) * s + height_ * 0.5F};
    }
    [[nodiscard]] Point2 screenToWorld(float x, float y) const {
        const float s = scale();
        return {(x - width_ * 0.5F) / s + cx_, (y - height_ * 0.5F) / s + cy_};
    }

    /** Arrasto: o desenho acompanha o dedo. */
    void panBy(float dx, float dy) {
        if (!std::isfinite(dx) || !std::isfinite(dy)) return;
        const float s = scale();
        cx_ -= dx / s;
        cy_ -= dy / s;
        clampCenter();
    }

    /** Pinca: o ponto do mundo sob (fx, fy) permanece no mesmo lugar da tela. */
    void zoomAt(float factor, float fx, float fy) {
        if (!std::isfinite(factor) || !(factor > 0.0F) || !std::isfinite(fx) || !std::isfinite(fy)) return;
        const Point2 anchor = screenToWorld(fx, fy);
        zoom_ = std::clamp(zoom_ * factor, kMinZoom, kMaxZoom);
        const float s = scale();
        cx_ = anchor.x - (fx - width_ * 0.5F) / s;
        cy_ = anchor.y - (fy - height_ * 0.5F) / s;
        clampCenter();
    }

private:
    static float clampAxis(float center, float halfView, float world) {
        return (halfView * 2.0F >= world) ? world * 0.5F : std::clamp(center, halfView, world - halfView);
    }
    void clampCenter() {
        const float s = scale();
        cx_ = clampAxis(cx_, width_ * 0.5F / s, worldW_);
        cy_ = clampAxis(cy_, height_ * 0.5F / s, worldH_);
    }

    float width_ = 1.0F;
    float height_ = 1.0F;
    float worldW_ = kWorldWidth;
    float worldH_ = kWorldHeight;
    float zoom_ = 1.0F;
    float cx_ = kWorldWidth * 0.5F;
    float cy_ = kWorldHeight * 0.5F;
};

}  // namespace refsim::render2d
