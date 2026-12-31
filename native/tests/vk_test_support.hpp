#pragma once

// Apoio so de teste: le os shaders compilados e desenha numa imagem fora da tela com leitura dos pixels.
#include <volk.h>

#include <cstdlib>
#include <cstring>
#include <fstream>
#include <functional>
#include <iterator>
#include <string>
#include <vector>

#include "render2d/tube_renderer.hpp"
#include "rhi/context.hpp"
#include "test_check.hpp"

namespace test {

inline std::vector<std::uint32_t> readSpirv(const std::string& path) {
    std::ifstream file(path, std::ios::binary);
    const std::vector<char> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
    std::vector<std::uint32_t> words(bytes.size() / 4);
    if (!words.empty()) std::memcpy(words.data(), bytes.data(), words.size() * 4);
    return words;
}

struct Shaders {
    std::vector<std::uint32_t> vert, frag;
    refsim::render2d::ShaderCode view() const { return {vert, frag}; }
};

inline Shaders loadShaders(const std::string& name = "tube") {
    return {readSpirv(std::string(REFSIM_SHADER_DIR) + "/" + name + ".vert.spv"),
            readSpirv(std::string(REFSIM_SHADER_DIR) + "/" + name + ".frag.spv")};
}

struct Image {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;
    const std::uint8_t* at(std::uint32_t x, std::uint32_t y) const { return rgba.data() + (y * width + x) * 4U; }
    int brightness(std::uint32_t x, std::uint32_t y) const {
        const std::uint8_t* p = at(x, y);
        return p[0] + p[1] + p[2];
    }
};

/** Diferenca media por canal entre a imagem identidade e a girada, mapeando cada pixel logico. */
double rotatedDifference(const Image& identity, const Image& rotated, VkSurfaceTransformFlagBitsKHR t) {
    double total = 0.0;
    for (std::uint32_t v = 0; v < identity.height; ++v) {
        for (std::uint32_t u = 0; u < identity.width; ++u) {
            std::uint32_t x = u, y = v;
            if (t == VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR) {
                x = identity.height - 1 - v;
                y = u;
            } else if (t == VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR) {
                x = identity.width - 1 - u;
                y = identity.height - 1 - v;
            } else {
                x = v;
                y = identity.width - 1 - u;
            }
            for (int c = 0; c < 3; ++c) total += std::abs(identity.at(u, v)[c] - rotated.at(x, y)[c]);
        }
    }
    return total / (static_cast<double>(identity.width) * identity.height * 3.0);
}


class Offscreen {
public:
    VkExtent2D extent;

    Offscreen(refsim::rhi::Context& context, VkRenderPass renderPass, VkExtent2D size) : extent(size), context_(context) {
        const VkDevice device = context_.device();

        VkImageCreateInfo image{VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO};
        image.imageType = VK_IMAGE_TYPE_2D;
        image.format = VK_FORMAT_R8G8B8A8_UNORM;
        image.extent = {size.width, size.height, 1};
        image.mipLevels = 1;
        image.arrayLayers = 1;
        image.samples = VK_SAMPLE_COUNT_1_BIT;
        image.usage = VK_IMAGE_USAGE_COLOR_ATTACHMENT_BIT | VK_IMAGE_USAGE_TRANSFER_SRC_BIT;
        VmaAllocationCreateInfo gpu{};
        gpu.usage = VMA_MEMORY_USAGE_AUTO;
        CHECK(vmaCreateImage(context_.allocator(), &image, &gpu, &image_, &imageAlloc_, nullptr) == VK_SUCCESS);

        VkImageViewCreateInfo view{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO};
        view.image = image_;
        view.viewType = VK_IMAGE_VIEW_TYPE_2D;
        view.format = image.format;
        view.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};
        CHECK(vkCreateImageView(device, &view, nullptr, &view_) == VK_SUCCESS);

        VkFramebufferCreateInfo fb{VK_STRUCTURE_TYPE_FRAMEBUFFER_CREATE_INFO};
        fb.renderPass = renderPass;
        fb.attachmentCount = 1;
        fb.pAttachments = &view_;
        fb.width = size.width;
        fb.height = size.height;
        fb.layers = 1;
        CHECK(vkCreateFramebuffer(device, &fb, nullptr, &framebuffer_) == VK_SUCCESS);

        VkBufferCreateInfo buffer{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
        buffer.size = static_cast<VkDeviceSize>(size.width) * size.height * 4;
        buffer.usage = VK_BUFFER_USAGE_TRANSFER_DST_BIT;
        VmaAllocationCreateInfo host{};
        host.usage = VMA_MEMORY_USAGE_AUTO;
        host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_RANDOM_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
        CHECK(vmaCreateBuffer(context_.allocator(), &buffer, &host, &readback_, &readbackAlloc_, &readbackInfo_) ==
              VK_SUCCESS);
    }

    ~Offscreen() {
        const VkDevice device = context_.device();
        vkDeviceWaitIdle(device);
        vkDestroyFramebuffer(device, framebuffer_, nullptr);
        vkDestroyImageView(device, view_, nullptr);
        vmaDestroyImage(context_.allocator(), image_, imageAlloc_);
        vmaDestroyBuffer(context_.allocator(), readback_, readbackAlloc_);
    }

    Offscreen(const Offscreen&) = delete;
    Offscreen& operator=(const Offscreen&) = delete;

    std::vector<std::uint8_t> draw(const std::function<void(VkCommandBuffer, VkFramebuffer)>& record) {
        CHECK(context_.submitOnce([&](VkCommandBuffer cmd) {
            record(cmd, framebuffer_);
            VkBufferImageCopy copy{};
            copy.imageSubresource = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 0, 1};
            copy.imageExtent = {extent.width, extent.height, 1};
            vkCmdCopyImageToBuffer(cmd, image_, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, readback_, 1, &copy);
        }));
        vmaInvalidateAllocation(context_.allocator(), readbackAlloc_, 0, VK_WHOLE_SIZE);
        const auto* data = static_cast<const std::uint8_t*>(readbackInfo_.pMappedData);
        return {data, data + static_cast<std::size_t>(extent.width) * extent.height * 4};
    }

private:
    refsim::rhi::Context& context_;
    VkImage image_ = VK_NULL_HANDLE;
    VmaAllocation imageAlloc_ = VK_NULL_HANDLE;
    VkImageView view_ = VK_NULL_HANDLE;
    VkFramebuffer framebuffer_ = VK_NULL_HANDLE;
    VkBuffer readback_ = VK_NULL_HANDLE;
    VmaAllocation readbackAlloc_ = VK_NULL_HANDLE;
    VmaAllocationInfo readbackInfo_{};
};

}  // namespace test
