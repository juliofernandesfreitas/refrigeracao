#pragma once

// PoC da V0.1: o circuito sintetico, um quadrado instanciado por trecho e mapa de cor 1D.
#include "render2d/renderer.hpp"
#include "render2d/tube_path.hpp"

namespace refsim::render2d {

class TubeRenderer final : public Renderer {
public:
    ~TubeRenderer() override { destroy(); }
    [[nodiscard]] Point2 worldSize() const override { return {kWorldWidth, kWorldHeight}; }

private:
    bool createResources() override;
    [[nodiscard]] VkClearColorValue clearColor() const override;
    std::uint32_t pushConstants(const Frame& frame, void* out) const override;
    [[nodiscard]] std::uint32_t pushSize() const override;
};

}  // namespace refsim::render2d
