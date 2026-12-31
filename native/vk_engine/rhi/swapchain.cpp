#include "rhi/swapchain.hpp"

#include <algorithm>

namespace refsim::rhi {

SurfaceState surfaceState(const VkSurfaceCapabilitiesKHR& capabilities, VkExtent2D sizeHint) {
    SurfaceState state;
    state.transform = capabilities.currentTransform;
    // Zero: o Android escondeu a janela (multijanela), ou a propria superficie nao tem area.
    if (sizeHint.width == 0 || sizeHint.height == 0 || capabilities.currentExtent.width == 0 ||
        capabilities.currentExtent.height == 0) {
        return state;
    }
    // Vale o tamanho que a tela informou (surfaceChanged): o currentExtent pode chegar atrasado depois do giro,
    // sem OUT_OF_DATE nem SUBOPTIMAL em seguida, e o desenho ficaria esticado ate o proximo giro.
    const VkExtent2D lo = capabilities.minImageExtent;
    const VkExtent2D hi = capabilities.maxImageExtent;
    state.window.width = std::clamp(sizeHint.width, lo.width, hi.width);
    state.window.height = std::clamp(sizeHint.height, lo.height, hi.height);
    return state;
}

bool chooseSurfaceFormat(VkPhysicalDevice device, VkSurfaceKHR surface, VkSurfaceFormatKHR& format) {
    std::uint32_t count = 0;
    if (vkGetPhysicalDeviceSurfaceFormatsKHR(device, surface, &count, nullptr) != VK_SUCCESS || count == 0) return false;
    std::vector<VkSurfaceFormatKHR> formats(count);
    if (vkGetPhysicalDeviceSurfaceFormatsKHR(device, surface, &count, formats.data()) < 0) return false;
    format = formats[0];
    for (const auto& candidate : formats) {
        // Cores escritas ja em sRGB: formato UNORM, sem conversao dupla.
        if ((candidate.format == VK_FORMAT_R8G8B8A8_UNORM || candidate.format == VK_FORMAT_B8G8R8A8_UNORM) &&
            candidate.colorSpace == VK_COLOR_SPACE_SRGB_NONLINEAR_KHR) {
            format = candidate;
            break;
        }
    }
    return true;
}

bool Swapchain::create(Context& context, VkSurfaceKHR surface, const VkSurfaceCapabilitiesKHR& capabilities,
                       VkSurfaceFormatKHR format, const SurfaceState& state, VkRenderPass renderPass,
                       std::string& error) {
    context_ = &context;
    context.waitIdle();
    destroyImages();
    const VkDevice device = context.device();
    const VkSwapchainKHR previous = handle_;

    VkSwapchainCreateInfoKHR info{VK_STRUCTURE_TYPE_SWAPCHAIN_CREATE_INFO_KHR};
    info.surface = surface;
    info.minImageCount = chooseImageCount(capabilities.minImageCount, capabilities.maxImageCount);
    info.imageFormat = format.format;
    info.imageColorSpace = format.colorSpace;
    info.imageExtent = swapchainExtent(state.window, state.transform);
    info.imageArrayLayers = 1;
    info.imageUsage = VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT;
    info.imageSharingMode = VK_SHARING_MODE_EXCLUSIVE;
    info.preTransform = state.transform;
    for (const VkCompositeAlphaFlagBitsKHR alpha :
         {VK_COMPOSITE_ALPHA_OPAQUE_BIT_KHR, VK_COMPOSITE_ALPHA_INHERIT_BIT_KHR,
          VK_COMPOSITE_ALPHA_PRE_MULTIPLIED_BIT_KHR, VK_COMPOSITE_ALPHA_POST_MULTIPLIED_BIT_KHR}) {
        if ((capabilities.supportedCompositeAlpha & alpha) != 0) {
            info.compositeAlpha = alpha;
            break;
        }
    }
    info.presentMode = VK_PRESENT_MODE_FIFO_KHR;
    info.clipped = VK_TRUE;
    info.oldSwapchain = previous;

    VkSwapchainKHR created = VK_NULL_HANDLE;
    const VkResult result = context.note(vkCreateSwapchainKHR(device, &info, nullptr, &created));
    if (previous != VK_NULL_HANDLE) vkDestroySwapchainKHR(device, previous, nullptr);
    handle_ = created;
    if (result != VK_SUCCESS) {
        handle_ = VK_NULL_HANDLE;
        error = "swapchain_creation_failed";
        return false;
    }
    extent_ = info.imageExtent;
    state_ = state;

    // Sem a lista completa de imagens nada e criado: um indice do acquire cairia fora dos framebuffers.
    std::uint32_t count = 0;
    std::vector<VkImage> images;
    VkResult listed = vkGetSwapchainImagesKHR(device, handle_, &count, nullptr);
    if (listed == VK_SUCCESS && count > 0) {
        images.resize(count);
        listed = vkGetSwapchainImagesKHR(device, handle_, &count, images.data());  // VK_INCOMPLETE tambem e falha
        images.resize(count);
    }
    if (listed != VK_SUCCESS || images.empty()) {
        error = "swapchain_images_unavailable";
        destroy();
        return false;
    }
    for (const VkImage image : images) {
        VkImageViewCreateInfo view{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO};
        view.image = image;
        view.viewType = VK_IMAGE_VIEW_TYPE_2D;
        view.format = format.format;
        view.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};
        VkImageView imageView = VK_NULL_HANDLE;
        VkFramebuffer framebuffer = VK_NULL_HANDLE;
        VkSemaphore semaphore = VK_NULL_HANDLE;
        VkSemaphoreCreateInfo semaphoreInfo{VK_STRUCTURE_TYPE_SEMAPHORE_CREATE_INFO};
        bool ok = vkCreateImageView(device, &view, nullptr, &imageView) == VK_SUCCESS;
        views_.push_back(imageView);
        VkFramebufferCreateInfo fb{VK_STRUCTURE_TYPE_FRAMEBUFFER_CREATE_INFO};
        fb.renderPass = renderPass;
        fb.attachmentCount = 1;
        fb.pAttachments = &imageView;
        fb.width = extent_.width;
        fb.height = extent_.height;
        fb.layers = 1;
        ok = ok && vkCreateFramebuffer(device, &fb, nullptr, &framebuffer) == VK_SUCCESS;
        framebuffers_.push_back(framebuffer);
        ok = ok && vkCreateSemaphore(device, &semaphoreInfo, nullptr, &semaphore) == VK_SUCCESS;
        finished_.push_back(semaphore);
        if (!ok) {
            error = "framebuffer_creation_failed";
            destroy();
            return false;
        }
    }
    return true;
}

void Swapchain::destroyImages() {
    if (context_ == nullptr) return;
    const VkDevice device = context_->device();
    for (const VkFramebuffer framebuffer : framebuffers_) vkDestroyFramebuffer(device, framebuffer, nullptr);
    for (const VkImageView view : views_) vkDestroyImageView(device, view, nullptr);
    for (const VkSemaphore semaphore : finished_) vkDestroySemaphore(device, semaphore, nullptr);
    framebuffers_.clear();
    views_.clear();
    finished_.clear();
}

void Swapchain::destroy() {
    if (context_ == nullptr || context_->device() == VK_NULL_HANDLE) return;
    context_->waitIdle();
    destroyImages();
    if (handle_ != VK_NULL_HANDLE) vkDestroySwapchainKHR(context_->device(), handle_, nullptr);
    handle_ = VK_NULL_HANDLE;
    extent_ = {0, 0};
}

}  // namespace refsim::rhi
