#pragma once

// Decisoes puras sobre a superficie Android (pre-rotation, extensao e recriacao), testaveis sem GPU.
#include <algorithm>
#include <array>
#include <cstdint>
#include <vulkan/vulkan.h>

namespace refsim::rhi {

struct SurfaceState {
    VkExtent2D window{0, 0};  // tamanho informado pela tela, na orientacao atual da janela
    VkSurfaceTransformFlagBitsKHR transform = VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR;
};

inline bool swapsAxes(VkSurfaceTransformFlagBitsKHR t) {
    return t == VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR || t == VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR;
}

/** Extensao da swapchain na orientacao nativa do painel (o SurfaceFlinger nao precisa girar a imagem). */
inline VkExtent2D swapchainExtent(VkExtent2D window, VkSurfaceTransformFlagBitsKHR t) {
    return swapsAxes(t) ? VkExtent2D{window.height, window.width} : window;
}

/** Caminho inverso: tamanho logico (o dos toques) a partir da extensao da swapchain. */
inline VkExtent2D logicalExtent(VkExtent2D swapchain, VkSurfaceTransformFlagBitsKHR t) {
    return swapchainExtent(swapchain, t);
}

/** Matriz 2x2 por linhas aplicada apenas ao clip space; camera e toques continuam em coordenadas logicas (REV-05). */
inline std::array<float, 4> preRotationMatrix(VkSurfaceTransformFlagBitsKHR t) {
    switch (t) {
        case VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR: return {0.0F, -1.0F, 1.0F, 0.0F};
        case VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR: return {-1.0F, 0.0F, 0.0F, -1.0F};
        case VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR: return {0.0F, 1.0F, -1.0F, 0.0F};
        default: return {1.0F, 0.0F, 0.0F, 1.0F};
    }
}

/** Tres imagens quando a superficie permite (maxCount 0 = sem limite). */
inline std::uint32_t chooseImageCount(std::uint32_t minCount, std::uint32_t maxCount) {
    const std::uint32_t wanted = std::max<std::uint32_t>(3U, minCount);
    return (maxCount != 0U && wanted > maxCount) ? maxCount : wanted;
}

inline bool isDrawable(VkExtent2D extent) { return extent.width > 0U && extent.height > 0U; }

/** So recria quando a rotacao ou o tamanho mudam de fato, para VK_SUBOPTIMAL_KHR repetido nao virar laco. */
inline bool needsRecreate(const SurfaceState& used, const SurfaceState& now) {
    return used.transform != now.transform || used.window.width != now.window.width ||
           used.window.height != now.window.height;
}

}  // namespace refsim::rhi
