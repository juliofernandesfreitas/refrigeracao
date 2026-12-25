#pragma once

// Swapchain na orientacao nativa do painel: 3 imagens, FIFO, preTransform = currentTransform.
#include <string>
#include <vector>

#include "rhi/context.hpp"
#include "rhi/surface_policy.hpp"

namespace refsim::rhi {

/** Janela e rotacao atuais; `sizeHint` vale quando a superficie nao informa o proprio tamanho. */
SurfaceState surfaceState(const VkSurfaceCapabilitiesKHR& capabilities, VkExtent2D sizeHint);

bool chooseSurfaceFormat(VkPhysicalDevice device, VkSurfaceKHR surface, VkSurfaceFormatKHR& format);

class Swapchain {
public:
    Swapchain() = default;
    ~Swapchain() { destroy(); }
    Swapchain(const Swapchain&) = delete;
    Swapchain& operator=(const Swapchain&) = delete;

    /** `state` precisa ser desenhavel (nao 0x0). Reaproveita a swapchain anterior, se houver. */
    bool create(Context& context, VkSurfaceKHR surface, const VkSurfaceCapabilitiesKHR& capabilities,
                VkSurfaceFormatKHR format, const SurfaceState& state, VkRenderPass renderPass, std::string& error);
    void destroy();

    [[nodiscard]] bool valid() const { return handle_ != VK_NULL_HANDLE; }
    [[nodiscard]] VkSwapchainKHR handle() const { return handle_; }
    [[nodiscard]] VkExtent2D extent() const { return extent_; }
    [[nodiscard]] const SurfaceState& state() const { return state_; }
    [[nodiscard]] VkFramebuffer framebuffer(std::uint32_t image) const { return framebuffers_[image]; }
    /** Um semaforo por imagem: so e reutilizado quando a imagem volta da apresentacao. */
    [[nodiscard]] VkSemaphore renderFinished(std::uint32_t image) const { return finished_[image]; }

private:
    void destroyImages();

    Context* context_ = nullptr;
    VkSwapchainKHR handle_ = VK_NULL_HANDLE;
    VkExtent2D extent_{0, 0};
    SurfaceState state_{};
    std::vector<VkImageView> views_;
    std::vector<VkFramebuffer> framebuffers_;
    std::vector<VkSemaphore> finished_;
};

}  // namespace refsim::rhi
