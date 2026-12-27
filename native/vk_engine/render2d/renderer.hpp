#pragma once

// Base dos desenhos 2D: um render pass, um pipeline de quadrados instanciados, uma textura, imagens e uma
// tabela opcionais e o cache em disco. Cada desenho informa a textura, as instancias, os atributos, o fundo e as constantes do quadro.
#include <array>
#include <cstddef>
#include <functional>
#include <span>
#include <string>
#include <utility>
#include <vector>

#include "render2d/camera2d.hpp"
#include "rhi/context.hpp"

namespace refsim::render2d {

/** SPIR-V dos dois estagios (lido dos assets no Android, de arquivo nos testes). `frag` pode trazer varios programas
 *  emendados, um por familia de forma (cmake/CompileShaders.cmake). */
struct ShaderCode {
    std::span<const std::uint32_t> vert;
    std::span<const std::uint32_t> frag;
};

/** Separa os programas emendados num arquivo. Vazio = arquivo cortado ou que nao e SPIR-V. */
std::vector<std::span<const std::uint32_t>> splitModules(std::span<const std::uint32_t> code);

/** Instancias seguidas que usam o mesmo programa. */
struct Run {
    std::uint32_t program, first, count;
    bool operator==(const Run&) const = default;
};

class Renderer {
public:
    /** Maximo de bytes das constantes do quadro (o minimo garantido pelo Vulkan). */
    static constexpr std::size_t kMaxPushBytes = 128;

    /** Quadros em voo que o desenho por quadro aceita (setDynamic). */
    static constexpr std::uint32_t kMaxFrameSlots = 3;

    virtual ~Renderer() { destroy(); }
    Renderer(const Renderer&) = delete;
    Renderer& operator=(const Renderer&) = delete;

    /** `pipelineCachePath` vazio desliga o cache em disco. O contexto precisa viver mais que o renderizador. */
    bool init(rhi::Context& context, VkFormat format, VkImageLayout finalLayout, const ShaderCode& shaders,
              const std::string& pipelineCachePath, std::string& error);
    void destroy();
    /** Recebe cada passo demorado de init(), antes de comecar (diario da abertura). */
    void setStepListener(std::function<void(const char*)> listener) { step_ = std::move(listener); }

    /** Grava o quadro inteiro (abre e fecha o render pass). `camera` usa o tamanho logico da janela. */
    void record(VkCommandBuffer cmd, VkFramebuffer framebuffer, VkExtent2D swapchain,
                VkSurfaceTransformFlagBitsKHR transform, const Camera2D& camera, float timeSeconds) const;

    /** Grava o cache so na primeira vez e se ele mudou: depois da criacao nenhum pipeline novo e compilado. */
    bool savePipelineCache();
    [[nodiscard]] VkRenderPass renderPass() const { return renderPass_; }
    /** Tamanho do mundo que a camera enquadra. */
    [[nodiscard]] virtual Point2 worldSize() const = 0;

protected:
    struct Texture {
        VkImageType type;
        VkImageViewType view;
        VkFormat format;
        std::uint32_t width, height;
        std::span<const std::uint8_t> pixels;
        VkSamplerAddressMode address;
        bool mips = false;  // so RGBA8: niveis menores, para a imagem reduzida na tela nao cintilar
    };
    struct Instances {
        const void* data;
        std::uint32_t stride, count;
        std::vector<VkVertexInputAttributeDescription> attributes;
    };
    struct Frame {
        float preRotation[4];
        float logicalWidth, logicalHeight, scale, timeSeconds;
        Point2 center;
        float zoom;
    };

    Renderer() = default;
    /** Valido de dentro de createResources em diante. */
    [[nodiscard]] const rhi::Context& context() const { return *context_; }
    /** Cria textura e instancias; chamado por init. */
    virtual bool createResources() = 0;
    [[nodiscard]] virtual VkClearColorValue clearColor() const = 0;
    /** Escreve as constantes do quadro em `out` (kMaxPushBytes) e devolve quantos bytes usou. */
    virtual std::uint32_t pushConstants(const Frame& frame, void* out) const = 0;
    [[nodiscard]] virtual std::uint32_t pushSize() const = 0;
    /** Qual dos programas de ShaderCode::frag desenha a instancia. */
    [[nodiscard]] virtual std::uint32_t programOf(const void* /*instance*/) const { return 0; }

    bool createTexture(const Texture& texture);
    /** Mais texturas do fragment shader (set 0, binding 2 + slot), com o mesmo amostrador; opcionais. */
    bool createPicture(std::uint32_t slot, const Texture& texture);
    bool createInstances(const Instances& instances);
    /** Troca as instancias sem recriar pipeline, textura nem render pass: espera os quadros em voo e reaproveita o
     *  buffer quando cabe. `false` = sem memoria ou GPU perdida, e as anteriores continuam. */
    bool replaceInstances(const void* data, std::uint32_t count);
    /** Reserva lugar para ate `capacity` instancias que mudam a cada quadro. */
    bool createDynamic(std::uint32_t capacity);
    /** As instancias do quadro `slot` (nenhum quadro em voo usa o mesmo), desenhadas depois das `before` primeiras
     *  fixas. So muda memoria mapeada. */
    void setDynamic(std::uint32_t slot, const void* data, std::uint32_t count, std::uint32_t before);
    /** Buffer de leitura do vertex shader (set 0, binding 1), de tamanho fixo `capacity`; opcional. */
    bool createTable(const void* data, std::size_t bytes, std::size_t capacity);
    /** Reescreve o buffer. So depois de replaceInstances, que ja esperou os quadros em voo. */
    bool writeTable(const void* data, std::size_t bytes);

private:
    /** Buffer de vertices mapeado, ja com `bytes` copiados de `data`. */
    struct Picture {
        VkImage image = VK_NULL_HANDLE;
        VmaAllocation allocation = VK_NULL_HANDLE;
        VkImageView view = VK_NULL_HANDLE;
    };
    bool upload(const Texture& texture, Picture& out);
    bool createInstanceBuffer(VkDeviceSize size, const void* data, std::size_t bytes, VkBuffer& buffer,
                              VmaAllocation& allocation, void*& mapped);
    bool createDescriptors();
    bool createRenderPass(VkFormat format, VkImageLayout finalLayout);
    bool createPipelines(const ShaderCode& shaders);
    VkResult createPipeline(VkShaderModule vert, VkShaderModule frag, VkPipeline& out) const;
    /** Agrupa as instancias por programa, sem mudar a ordem: ela e a do desenho. */
    void group(const void* data, std::uint32_t count, std::vector<Run>& out) const;
    /** Desenha as instancias [from, to) de `runs`; a primeira do buffer e a `base`. */
    void draw(VkCommandBuffer cmd, const std::vector<Run>& runs, std::uint32_t from, std::uint32_t to, std::uint32_t base,
              std::uint32_t& bound) const;
    void loadPipelineCache();

    std::function<void(const char*)> step_;
    rhi::Context* context_ = nullptr;
    std::string cachePath_;
    std::size_t loadedCacheHash_ = 0;  // 0 = nada valido em disco
    bool cacheSaved_ = false;

    Picture texture_;
    static constexpr std::size_t kPictures = 10;
    std::array<Picture, kPictures> pictures_;
    VkSampler sampler_ = VK_NULL_HANDLE;
    VkBuffer instances_ = VK_NULL_HANDLE;
    VmaAllocation instancesAlloc_ = VK_NULL_HANDLE;
    void* instancesData_ = nullptr;
    VkDeviceSize instancesSize_ = 0;
    std::uint32_t instanceCount_ = 0;
    std::uint32_t stride_ = 0;
    VkBuffer dynamic_ = VK_NULL_HANDLE;
    VmaAllocation dynamicAlloc_ = VK_NULL_HANDLE;
    void* dynamicData_ = nullptr;
    std::uint32_t dynamicCapacity_ = 0, dynamicSlot_ = 0, dynamicCount_ = 0, dynamicBefore_ = 0;
    VkBuffer table_ = VK_NULL_HANDLE;
    VmaAllocation tableAlloc_ = VK_NULL_HANDLE;
    void* tableData_ = nullptr;
    VkDeviceSize tableSize_ = 0;
    std::vector<VkVertexInputAttributeDescription> attributes_;
    VkDescriptorSetLayout setLayout_ = VK_NULL_HANDLE;
    VkDescriptorPool descriptorPool_ = VK_NULL_HANDLE;
    VkDescriptorSet set_ = VK_NULL_HANDLE;
    VkRenderPass renderPass_ = VK_NULL_HANDLE;
    VkPipelineLayout pipelineLayout_ = VK_NULL_HANDLE;
    VkPipelineCache cache_ = VK_NULL_HANDLE;
    std::vector<VkPipeline> pipelines_;
    std::vector<Run> runs_, dynamicRuns_;
};

}  // namespace refsim::render2d
