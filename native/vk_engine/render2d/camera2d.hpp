#pragma once

// Camera 2D em coordenadas logicas da janela (as mesmas do toque), independente da pre-rotation (REV-05).
//
// A janela inteira e desenhada; o enquadramento usa so a area livre (`Insets`: titulo, botoes e barras do
// Android). Os limites deixam uma folga de kOverscroll alem da borda, continua em qualquer zoom: assim o foco da
// pinca nao salta e o desenho pode ser arrastado mesmo enquadrado, sem sumir da tela.
#include <algorithm>
#include <cmath>

#include "render2d/tube_path.hpp"

namespace refsim::render2d {

struct Point2 {
    float x, y;
};

/** Margens da janela ocupadas por controles e barras, em pixels. */
struct Insets {
    float left = 0.0F, top = 0.0F, right = 0.0F, bottom = 0.0F;
    bool operator==(const Insets&) const = default;
};

class Camera2D {
public:
    static constexpr float kMinZoom = 1.0F;
    static constexpr float kMaxZoom = 16.0F;
    /** Folga alem da borda, em fracao de meia area livre. */
    static constexpr float kOverscroll = 0.3F;

    /** Tamanho do mundo desenhado; o padrao e o circuito sintetico da PoC. */
    void setWorld(float width, float height) {
        if (!(width > 0.0F) || !(height > 0.0F)) return;
        worldW_ = width;
        worldH_ = height;
        reset();
    }

    /** Cena trocada com a tela aberta: enquadrado continua enquadrado; senao, mesmo zoom e mesmo ponto no meio. */
    void changeWorld(float width, float height) {
        if (!(width > 0.0F) || !(height > 0.0F) || (width == worldW_ && height == worldH_)) return;
        worldW_ = width;
        worldH_ = height;
        if (framed_) reset();
        else clampCenter();
    }

    /** Janela nova (abertura ou giro): enquadrado continua enquadrado; senao, mesmo zoom e mesmo ponto no meio. */
    void resize(float width, float height) {
        if (!(width > 0.0F) || !(height > 0.0F) || (width == width_ && height == height_)) return;
        width_ = width;
        height_ = height;
        resized_ = true;
        if (framed_) reset();
        else clampCenter();
    }

    /**
     * Area livre nova. Depois de um giro, o ponto do meio vai para o meio da area nova; sem giro (ex.: painel de
     * medidas), o desenho aproximado nao se mexe. Valores impossiveis sao ignorados.
     */
    void setInsets(const Insets& insets) {
        const bool usable = insets.left >= 0.0F && insets.top >= 0.0F && insets.right >= 0.0F && insets.bottom >= 0.0F &&
                            insets.left + insets.right < width_ && insets.top + insets.bottom < height_;
        if (!usable) return;  // NaN tambem cai aqui
        const bool afterResize = resized_;
        resized_ = false;
        if (insets == insets_) return;
        if (framed_) {
            insets_ = insets;
            reset();
            return;
        }
        const Point2 held = screenToWorld(width_ * 0.5F, height_ * 0.5F);
        insets_ = insets;
        if (!afterResize) {
            const float s = scale();
            const Point2 a = anchor();
            cx_ = held.x - (width_ * 0.5F - a.x) / s;
            cy_ = held.y - (height_ * 0.5F - a.y) / s;
        }
        clampCenter();
    }

    /** Pixels logicos por unidade de mundo. */
    [[nodiscard]] float scale() const { return std::min(areaWidth() / worldW_, areaHeight() / worldH_) * zoom_; }
    [[nodiscard]] float zoom() const { return zoom_; }
    /** Janela logica atual, em pixels. */
    [[nodiscard]] Point2 window() const { return {width_, height_}; }
    /** Ponto do mundo no meio da area livre. */
    [[nodiscard]] Point2 center() const { return {cx_, cy_}; }
    /** Ponto do mundo no meio da janela: e o que o shader recebe. */
    [[nodiscard]] Point2 viewCenter() const { return screenToWorld(width_ * 0.5F, height_ * 0.5F); }
    /** Ponto do mundo no enquadramento inicial. */
    [[nodiscard]] Point2 home() const { return {worldW_ * 0.5F, worldH_ * 0.5F}; }
    /** Ainda no enquadramento inicial (nenhum gesto desde a abertura ou o ultimo reset). */
    [[nodiscard]] bool framed() const { return framed_; }

    [[nodiscard]] Point2 worldToScreen(float x, float y) const {
        const float s = scale();
        const Point2 a = anchor();
        return {(x - cx_) * s + a.x, (y - cy_) * s + a.y};
    }
    [[nodiscard]] Point2 screenToWorld(float x, float y) const {
        const float s = scale();
        const Point2 a = anchor();
        return {(x - a.x) / s + cx_, (y - a.y) / s + cy_};
    }

    /** Zoom em que uma caixa `w` x `h` do mundo ocupa estas fracoes da area livre. */
    [[nodiscard]] float zoomToFit(float w, float h, float fractionX, float fractionY) const {
        const float whole = std::min(areaWidth() / worldW_, areaHeight() / worldH_);
        return std::min(areaWidth() * fractionX / w, areaHeight() * fractionY / h) / whole;
    }

    /** Centraliza e restaura o enquadramento. */
    void reset() {
        zoom_ = 1.0F;
        cx_ = worldW_ * 0.5F;
        cy_ = worldH_ * 0.5F;
        framed_ = true;
    }

    /** Posicao intermediaria de uma animacao (dentro dos limites). */
    void setView(float zoom, Point2 center) {
        if (!std::isfinite(zoom) || !std::isfinite(center.x) || !std::isfinite(center.y)) return;
        zoom_ = std::clamp(zoom, kMinZoom, kMaxZoom);
        cx_ = center.x;
        cy_ = center.y;
        framed_ = resized_ = false;
        clampCenter();
    }

    /**
     * Um passo de gesto: o ponto do mundo que estava em (fx - dx, fy - dy) passa a estar em (fx, fy), com o zoom
     * multiplicado por `factor`. Um dedo: factor 1. Os limites sao aplicados uma vez so, no fim.
     */
    void transform(float dx, float dy, float factor, float fx, float fy) {
        if (!std::isfinite(dx) || !std::isfinite(dy) || !std::isfinite(factor) || !(factor > 0.0F) ||
            !std::isfinite(fx) || !std::isfinite(fy)) {
            return;
        }
        if (dx == 0.0F && dy == 0.0F && factor == 1.0F) return;
        const Point2 held = screenToWorld(fx - dx, fy - dy);
        zoom_ = std::clamp(zoom_ * factor, kMinZoom, kMaxZoom);
        const float s = scale();
        const Point2 a = anchor();
        cx_ = held.x - (fx - a.x) / s;
        cy_ = held.y - (fy - a.y) / s;
        framed_ = resized_ = false;
        clampCenter();
    }

    /** Arrasto: o desenho acompanha o dedo. */
    void panBy(float dx, float dy) { transform(dx, dy, 1.0F, 0.0F, 0.0F); }

    /** Pinca: o ponto do mundo sob (fx, fy) permanece no mesmo lugar da tela. */
    void zoomAt(float factor, float fx, float fy) { transform(0.0F, 0.0F, factor, fx, fy); }

private:
    [[nodiscard]] float areaWidth() const { return std::max(width_ - insets_.left - insets_.right, 1.0F); }
    [[nodiscard]] float areaHeight() const { return std::max(height_ - insets_.top - insets_.bottom, 1.0F); }
    /** Meio da area livre, na janela. */
    [[nodiscard]] Point2 anchor() const {
        return {insets_.left + areaWidth() * 0.5F, insets_.top + areaHeight() * 0.5F};
    }

    static float clampAxis(float center, float halfView, float world) {
        const float slack = halfView * kOverscroll;
        return std::clamp(center, std::min(halfView, world - halfView) - slack,
                          std::max(halfView, world - halfView) + slack);
    }
    void clampCenter() {
        const float s = scale();
        cx_ = clampAxis(cx_, areaWidth() * 0.5F / s, worldW_);
        cy_ = clampAxis(cy_, areaHeight() * 0.5F / s, worldH_);
    }

    float width_ = 1.0F;
    float height_ = 1.0F;
    Insets insets_{};
    float worldW_ = kWorldWidth;
    float worldH_ = kWorldHeight;
    float zoom_ = 1.0F;
    float cx_ = kWorldWidth * 0.5F;
    float cy_ = kWorldHeight * 0.5F;
    bool framed_ = true;
    bool resized_ = false;
};

}  // namespace refsim::render2d
