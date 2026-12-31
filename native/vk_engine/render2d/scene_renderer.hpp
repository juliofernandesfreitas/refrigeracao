#pragma once

// Desenha a cena do simulador (RSC1): formas e letras num unico desenho instanciado.
#include <span>
#include <utility>
#include <vector>

#include "render2d/cena.hpp"
#include "render2d/escoamento.hpp"
#include "render2d/renderer.hpp"

namespace refsim::render2d {

class SceneRenderer final : public Renderer {
public:
    /** `scene` ja decodificada e validada. */
    explicit SceneRenderer(const Scene& scene);
    ~SceneRenderer() override { destroy(); }
    /** Troca a cena (ja decodificada) depois do init, sem recriar nada. `false` = fica a anterior. */
    bool update(const Scene& scene);
    /** O compressor animado deste quadro (mecanismo.hpp), se a cena tiver um. Antes de record(), a cada quadro;
     *  `slot` e o quadro em voo. */
    void animate(std::uint32_t slot, std::span<const Shape> shapes, float mechanismTime);
    /** Grossura dos tubos, setas de calor e ponto acompanhado, na tela em escala. Antes de record(). */
    void setFlow(const FlowLook& flow) { flow_ = flow; }
    void setPressure(const PressureLook& pressure) { pressure_ = pressure; }
    [[nodiscard]] Point2 worldSize() const override { return {scene_.width, scene_.height}; }

private:
    bool createResources() override;
    bool createPictures();
    [[nodiscard]] VkClearColorValue clearColor() const override;
    std::uint32_t pushConstants(const Frame& frame, void* out) const override;
    [[nodiscard]] std::uint32_t pushSize() const override;
    [[nodiscard]] std::uint32_t programOf(const void* instance) const override;

    Scene scene_;
    float mechanismTime_ = 0.0F;
    FlowLook flow_;
    PressureLook pressure_;
};

}  // namespace refsim::render2d
