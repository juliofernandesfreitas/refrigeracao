#pragma once

// Desenha o circuito sintetico: um quadrado instanciado por trecho, mapa de cor 1D e pre-rotation.
#include <span>
#include <string>

#include "render2d/camera2d.hpp"
#include "rhi/context.hpp"

namespace refsim::render2d {

/** SPIR-V dos dois estagios (lido dos assets no Android, de arquivo nos testes). */
struct ShaderCode {
    std::span<const std::uint32_t> vert;
    std::span<const std::uint32_t> frag;
};

class TubeRenderer {
public:
    TubeRenderer() = default;
    ~TubeRenderer() { destroy(); }
    TubeRenderer(const TubeRenderer&) = delete;
    TubeRenderer& operator=(const TubeRenderer&) = delete;

    /** `pipelineCachePath` vazio desliga o cache em disco. O contexto precisa viver mais que o renderizador. */
    bool init(rhi::Context& context, VkFormat format, VkImageLayout finalLayout, const ShaderCode& shaders,
              const std::string& pipelineCachePath, std::string& error);
    void destroy();

    /** Grava o quadro inteiro (abre e fecha o render pass). `camera` usa o tamanho logico da janela. */
    void record(VkCommandBuffer cmd, VkFramebuffer framebuffer, VkExtent2D swapchain,
                VkSurfaceTransformFlagBitsKHR transform, const Camera2D& camera, float timeSeconds) const;

    /** Grava o cache so na primeira vez e se ele mudou: depois da criacao nenhum pipeline novo e compilado. */
    bool savePipelineCache();
    [[nodiscard]] VkRenderPass renderPass() const { return renderPass_; }

private:
    bool createColorMap();
    bool createInstances();
    bool createDescriptors();
    bool createRenderPass(VkFormat format, VkImageLayout finalLayout);
    bool createPipeline(const ShaderCode& shaders);
    void loadPipelineCache();

    rhi::Context* context_ = nullptr;
    std::string cachePath_;
    std::size_t loadedCacheHash_ = 0;  // 0 = nada valido em disco
    bool cacheSaved_ = false;

    VkImage lut_ = VK_NULL_HANDLE;
    VmaAllocation lutAlloc_ = VK_NULL_HANDLE;
    VkImageView lutView_ = VK_NULL_HANDLE;
    VkSampler sampler_ = VK_NULL_HANDLE;
    VkBuffer instances_ = VK_NULL_HANDLE;
    VmaAllocation instancesAlloc_ = VK_NULL_HANDLE;
    std::uint32_t instanceCount_ = 0;
    VkDescriptorSetLayout setLayout_ = VK_NULL_HANDLE;
    VkDescriptorPool descriptorPool_ = VK_NULL_HANDLE;
    VkDescriptorSet set_ = VK_NULL_HANDLE;
    VkRenderPass renderPass_ = VK_NULL_HANDLE;
    VkPipelineLayout pipelineLayout_ = VK_NULL_HANDLE;
    VkPipelineCache cache_ = VK_NULL_HANDLE;
    VkPipeline pipeline_ = VK_NULL_HANDLE;
};

}  // namespace refsim::render2d
