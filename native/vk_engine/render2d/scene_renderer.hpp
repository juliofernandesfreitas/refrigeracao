#pragma once

// Desenha a cena do simulador (RSC1): formas e letras num unico desenho instanciado.
#include <utility>
#include <vector>

#include "render2d/cena.hpp"
#include "render2d/renderer.hpp"

namespace refsim::render2d {

class SceneRenderer final : public Renderer {
public:
    /** `scene` ja decodificada e validada. */
    explicit SceneRenderer(const Scene& scene);
    ~SceneRenderer() override { destroy(); }
    /** Troca a cena (ja decodificada) depois do init, sem recriar nada. `false` = fica a anterior. */
    bool update(const Scene& scene);
    [[nodiscard]] Point2 worldSize() const override { return {scene_.width, scene_.height}; }

private:
    bool createResources() override;
    bool createPictures();
    [[nodiscard]] VkClearColorValue clearColor() const override;
    std::uint32_t pushConstants(const Frame& frame, void* out) const override;
    [[nodiscard]] std::uint32_t pushSize() const override;

    Scene scene_;
};

}  // namespace refsim::render2d
