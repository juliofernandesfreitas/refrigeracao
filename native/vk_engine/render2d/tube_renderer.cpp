#include "render2d/tube_renderer.hpp"

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <functional>
#include <iterator>
#include <string_view>
#include <vector>

#include "rhi/surface_policy.hpp"
#include "runtime/pipeline_cache_file.hpp"

namespace refsim::render2d {
namespace {

struct Instance {
    float geom[4];
    float param[4];
    float kind;
};

struct Push {
    float preRot[4];
    float view[4];
    float camera[4];
};

constexpr std::uint32_t kLutSize = 256;

/** Temperatura sintetica ao longo do circuito (N0, so ilustrativa): quente na descarga, fria apos a expansao. */
std::array<std::uint8_t, kLutSize * 4> buildColorMap() {
    struct Stop {
        float s, r, g, b;
    };
    constexpr Stop kStops[] = {{0.00F, 235, 56, 40},   {0.18F, 245, 120, 30}, {0.40F, 250, 200, 50},
                               {0.48F, 230, 150, 70},  {0.53F, 40, 90, 230},  {0.72F, 40, 170, 245},
                               {0.86F, 110, 200, 230}, {0.93F, 180, 90, 160}, {1.00F, 235, 56, 40}};
    std::array<std::uint8_t, kLutSize * 4> pixels{};
    for (std::uint32_t i = 0; i < kLutSize; ++i) {
        const float s = (static_cast<float>(i) + 0.5F) / static_cast<float>(kLutSize);
        std::size_t k = 0;
        while (s > kStops[k + 1].s) ++k;
        const Stop& a = kStops[k];
        const Stop& b = kStops[k + 1];
        const float t = (s - a.s) / (b.s - a.s);
        pixels[i * 4 + 0] = static_cast<std::uint8_t>(a.r + (b.r - a.r) * t);
        pixels[i * 4 + 1] = static_cast<std::uint8_t>(a.g + (b.g - a.g) * t);
        pixels[i * 4 + 2] = static_cast<std::uint8_t>(a.b + (b.b - a.b) * t);
        pixels[i * 4 + 3] = 255;
    }
    return pixels;
}

std::size_t hashBytes(const void* data, std::size_t size) {
    return std::hash<std::string_view>{}({static_cast<const char*>(data), size});
}

VkShaderModule createModule(VkDevice device, std::span<const std::uint32_t> code) {
    if (code.empty() || code[0] != 0x07230203U) return VK_NULL_HANDLE;
    VkShaderModuleCreateInfo info{VK_STRUCTURE_TYPE_SHADER_MODULE_CREATE_INFO};
    info.codeSize = code.size_bytes();
    info.pCode = code.data();
    VkShaderModule module = VK_NULL_HANDLE;
    return vkCreateShaderModule(device, &info, nullptr, &module) == VK_SUCCESS ? module : VK_NULL_HANDLE;
}

}  // namespace

bool TubeRenderer::init(rhi::Context& context, VkFormat format, VkImageLayout finalLayout, const ShaderCode& shaders,
                        const std::string& pipelineCachePath, std::string& error) {
    destroy();
    context_ = &context;
    cachePath_ = pipelineCachePath;
    if (!createColorMap()) error = "color_map_failed";
    else if (!createInstances()) error = "instance_buffer_failed";
    else if (!createDescriptors()) error = "descriptor_failed";
    else if (!createRenderPass(format, finalLayout)) error = "render_pass_failed";
    else if (loadPipelineCache(), !createPipeline(shaders)) error = "pipeline_failed";
    else return true;
    destroy();
    return false;
}

bool TubeRenderer::createColorMap() {
    const VkDevice device = context_->device();
    const VmaAllocator allocator = context_->allocator();
    const auto pixels = buildColorMap();

    VkImageCreateInfo image{VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO};
    image.imageType = VK_IMAGE_TYPE_1D;
    image.format = VK_FORMAT_R8G8B8A8_UNORM;
    image.extent = {kLutSize, 1, 1};
    image.mipLevels = 1;
    image.arrayLayers = 1;
    image.samples = VK_SAMPLE_COUNT_1_BIT;
    image.usage = VK_IMAGE_USAGE_SAMPLED_BIT | VK_IMAGE_USAGE_TRANSFER_DST_BIT;
    VmaAllocationCreateInfo gpu{};
    gpu.usage = VMA_MEMORY_USAGE_AUTO;
    if (vmaCreateImage(allocator, &image, &gpu, &lut_, &lutAlloc_, nullptr) != VK_SUCCESS) return false;

    VkBufferCreateInfo buffer{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
    buffer.size = pixels.size();
    buffer.usage = VK_BUFFER_USAGE_TRANSFER_SRC_BIT;
    VmaAllocationCreateInfo host{};
    host.usage = VMA_MEMORY_USAGE_AUTO;
    host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_SEQUENTIAL_WRITE_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
    VkBuffer staging = VK_NULL_HANDLE;
    VmaAllocation stagingAlloc = VK_NULL_HANDLE;
    VmaAllocationInfo stagingInfo{};
    if (vmaCreateBuffer(allocator, &buffer, &host, &staging, &stagingAlloc, &stagingInfo) != VK_SUCCESS) return false;
    std::memcpy(stagingInfo.pMappedData, pixels.data(), pixels.size());
    vmaFlushAllocation(allocator, stagingAlloc, 0, VK_WHOLE_SIZE);

    const bool uploaded = context_->submitOnce([&](VkCommandBuffer cmd) {
        VkImageMemoryBarrier barrier{VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER};
        barrier.srcQueueFamilyIndex = barrier.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
        barrier.image = lut_;
        barrier.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};
        barrier.oldLayout = VK_IMAGE_LAYOUT_UNDEFINED;
        barrier.newLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        barrier.dstAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT, 0, 0, nullptr, 0,
                             nullptr, 1, &barrier);
        VkBufferImageCopy copy{};
        copy.imageSubresource = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 0, 1};
        copy.imageExtent = {kLutSize, 1, 1};
        vkCmdCopyBufferToImage(cmd, staging, lut_, VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1, &copy);
        barrier.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        barrier.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
        barrier.srcAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
        barrier.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT, 0, 0, nullptr,
                             0, nullptr, 1, &barrier);
    });
    vmaDestroyBuffer(allocator, staging, stagingAlloc);
    if (!uploaded) return false;

    VkImageViewCreateInfo view{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO};
    view.image = lut_;
    view.viewType = VK_IMAGE_VIEW_TYPE_1D;
    view.format = image.format;
    view.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};
    VkSamplerCreateInfo sampler{VK_STRUCTURE_TYPE_SAMPLER_CREATE_INFO};
    sampler.magFilter = sampler.minFilter = VK_FILTER_LINEAR;
    sampler.addressModeU = sampler.addressModeV = sampler.addressModeW = VK_SAMPLER_ADDRESS_MODE_REPEAT;
    return vkCreateImageView(device, &view, nullptr, &lutView_) == VK_SUCCESS &&
           vkCreateSampler(device, &sampler, nullptr, &sampler_) == VK_SUCCESS;
}

bool TubeRenderer::createInstances() {
    const auto path = buildTubePath();
    std::vector<Instance> data;
    data.reserve(path.size());
    for (const TubePrimitive& p : path) {
        const bool line = p.kind == PrimitiveKind::Line;
        data.push_back({{p.x0, p.y0, line ? p.x1 : p.radius, line ? p.y1 : 0.0F},
                        {p.startAngle, p.sweep, p.s0, p.s1},
                        line ? 0.0F : 1.0F});
    }
    instanceCount_ = static_cast<std::uint32_t>(data.size());

    VkBufferCreateInfo buffer{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
    buffer.size = data.size() * sizeof(Instance);
    buffer.usage = VK_BUFFER_USAGE_VERTEX_BUFFER_BIT;
    VmaAllocationCreateInfo host{};
    host.usage = VMA_MEMORY_USAGE_AUTO;
    host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_SEQUENTIAL_WRITE_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
    VmaAllocationInfo info{};
    if (vmaCreateBuffer(context_->allocator(), &buffer, &host, &instances_, &instancesAlloc_, &info) != VK_SUCCESS) {
        return false;
    }
    std::memcpy(info.pMappedData, data.data(), buffer.size);
    return vmaFlushAllocation(context_->allocator(), instancesAlloc_, 0, VK_WHOLE_SIZE) == VK_SUCCESS;
}

bool TubeRenderer::createDescriptors() {
    const VkDevice device = context_->device();
    VkDescriptorSetLayoutBinding binding{};
    binding.binding = 0;
    binding.descriptorType = VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER;
    binding.descriptorCount = 1;
    binding.stageFlags = VK_SHADER_STAGE_FRAGMENT_BIT;
    VkDescriptorSetLayoutCreateInfo layout{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO};
    layout.bindingCount = 1;
    layout.pBindings = &binding;
    if (vkCreateDescriptorSetLayout(device, &layout, nullptr, &setLayout_) != VK_SUCCESS) return false;

    const VkDescriptorPoolSize size{VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, 1};
    VkDescriptorPoolCreateInfo pool{VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO};
    pool.maxSets = 1;
    pool.poolSizeCount = 1;
    pool.pPoolSizes = &size;
    if (vkCreateDescriptorPool(device, &pool, nullptr, &descriptorPool_) != VK_SUCCESS) return false;

    VkDescriptorSetAllocateInfo allocate{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO};
    allocate.descriptorPool = descriptorPool_;
    allocate.descriptorSetCount = 1;
    allocate.pSetLayouts = &setLayout_;
    if (vkAllocateDescriptorSets(device, &allocate, &set_) != VK_SUCCESS) return false;

    const VkDescriptorImageInfo image{sampler_, lutView_, VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL};
    VkWriteDescriptorSet write{VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET};
    write.dstSet = set_;
    write.descriptorCount = 1;
    write.descriptorType = VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER;
    write.pImageInfo = &image;
    vkUpdateDescriptorSets(device, 1, &write, 0, nullptr);
    return true;
}

bool TubeRenderer::createRenderPass(VkFormat format, VkImageLayout finalLayout) {
    VkAttachmentDescription color{};
    color.format = format;
    color.samples = VK_SAMPLE_COUNT_1_BIT;
    color.loadOp = VK_ATTACHMENT_LOAD_OP_CLEAR;
    color.storeOp = VK_ATTACHMENT_STORE_OP_STORE;
    color.stencilLoadOp = VK_ATTACHMENT_LOAD_OP_DONT_CARE;
    color.stencilStoreOp = VK_ATTACHMENT_STORE_OP_DONT_CARE;
    color.initialLayout = VK_IMAGE_LAYOUT_UNDEFINED;
    color.finalLayout = finalLayout;

    const VkAttachmentReference reference{0, VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL};
    VkSubpassDescription subpass{};
    subpass.pipelineBindPoint = VK_PIPELINE_BIND_POINT_GRAPHICS;
    subpass.colorAttachmentCount = 1;
    subpass.pColorAttachments = &reference;

    const bool toTransfer = finalLayout == VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL;
    std::array<VkSubpassDependency, 2> dependencies{};
    dependencies[0].srcSubpass = VK_SUBPASS_EXTERNAL;
    dependencies[0].dstSubpass = 0;
    dependencies[0].srcStageMask = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    dependencies[0].dstStageMask = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    dependencies[0].dstAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    dependencies[1].srcSubpass = 0;
    dependencies[1].dstSubpass = VK_SUBPASS_EXTERNAL;
    dependencies[1].srcStageMask = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    dependencies[1].srcAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
    dependencies[1].dstStageMask = toTransfer ? VK_PIPELINE_STAGE_TRANSFER_BIT : VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT;
    dependencies[1].dstAccessMask = toTransfer ? VK_ACCESS_TRANSFER_READ_BIT : 0;

    VkRenderPassCreateInfo info{VK_STRUCTURE_TYPE_RENDER_PASS_CREATE_INFO};
    info.attachmentCount = 1;
    info.pAttachments = &color;
    info.subpassCount = 1;
    info.pSubpasses = &subpass;
    info.dependencyCount = static_cast<std::uint32_t>(dependencies.size());
    info.pDependencies = dependencies.data();
    return vkCreateRenderPass(context_->device(), &info, nullptr, &renderPass_) == VK_SUCCESS;
}

void TubeRenderer::loadPipelineCache() {
    std::vector<std::uint8_t> blob;
    if (!cachePath_.empty()) {
        std::ifstream file(cachePath_, std::ios::binary);
        blob.assign(std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>());
        // Cache de outro aparelho, de outro driver ou truncado: ignora e recompila.
        if (!runtime::isPipelineCacheCompatible(blob, context_->properties())) blob.clear();
    }
    cacheSaved_ = false;
    loadedCacheHash_ = blob.empty() ? 0 : hashBytes(blob.data(), blob.size());
    VkPipelineCacheCreateInfo info{VK_STRUCTURE_TYPE_PIPELINE_CACHE_CREATE_INFO};
    info.initialDataSize = blob.size();
    info.pInitialData = blob.empty() ? nullptr : blob.data();
    if (vkCreatePipelineCache(context_->device(), &info, nullptr, &cache_) != VK_SUCCESS) cache_ = VK_NULL_HANDLE;
}

bool TubeRenderer::savePipelineCache() {
    if (cacheSaved_) return true;
    if (cache_ == VK_NULL_HANDLE || cachePath_.empty()) return false;
    std::size_t size = 0;
    if (vkGetPipelineCacheData(context_->device(), cache_, &size, nullptr) != VK_SUCCESS || size == 0) return false;
    std::vector<std::uint8_t> data(size);
    if (vkGetPipelineCacheData(context_->device(), cache_, &size, data.data()) != VK_SUCCESS) return false;
    data.resize(std::min(size, data.size()));
    // Se o driver devolver algo que a proxima abertura recusaria, gravar seria trabalho perdido a cada sessao.
    if (!runtime::isPipelineCacheCompatible(data, context_->properties())) return false;
    if (hashBytes(data.data(), data.size()) == loadedCacheHash_) {
        cacheSaved_ = true;  // o disco ja tem este conteudo
        return true;
    }
    const std::string temporary = cachePath_ + ".tmp";
    {
        std::ofstream file(temporary, std::ios::binary | std::ios::trunc);
        file.write(reinterpret_cast<const char*>(data.data()), static_cast<std::streamsize>(data.size()));
        if (!file.good()) return false;
    }
    cacheSaved_ = std::rename(temporary.c_str(), cachePath_.c_str()) == 0;
    return cacheSaved_;
}

bool TubeRenderer::createPipeline(const ShaderCode& shaders) {
    const VkDevice device = context_->device();
    const VkPushConstantRange push{VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT, 0, sizeof(Push)};
    VkPipelineLayoutCreateInfo layout{VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO};
    layout.setLayoutCount = 1;
    layout.pSetLayouts = &setLayout_;
    layout.pushConstantRangeCount = 1;
    layout.pPushConstantRanges = &push;
    if (vkCreatePipelineLayout(device, &layout, nullptr, &pipelineLayout_) != VK_SUCCESS) return false;

    const VkShaderModule vert = createModule(device, shaders.vert);
    const VkShaderModule frag = createModule(device, shaders.frag);
    bool ok = vert != VK_NULL_HANDLE && frag != VK_NULL_HANDLE;
    if (ok) {
        std::array<VkPipelineShaderStageCreateInfo, 2> stages{};
        stages[0] = {VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO};
        stages[0].stage = VK_SHADER_STAGE_VERTEX_BIT;
        stages[0].module = vert;
        stages[0].pName = "main";
        stages[1] = stages[0];
        stages[1].stage = VK_SHADER_STAGE_FRAGMENT_BIT;
        stages[1].module = frag;

        const VkVertexInputBindingDescription binding{0, sizeof(Instance), VK_VERTEX_INPUT_RATE_INSTANCE};
        const std::array<VkVertexInputAttributeDescription, 3> attributes{{
            {0, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Instance, geom)},
            {1, 0, VK_FORMAT_R32G32B32A32_SFLOAT, offsetof(Instance, param)},
            {2, 0, VK_FORMAT_R32_SFLOAT, offsetof(Instance, kind)},
        }};
        VkPipelineVertexInputStateCreateInfo input{VK_STRUCTURE_TYPE_PIPELINE_VERTEX_INPUT_STATE_CREATE_INFO};
        input.vertexBindingDescriptionCount = 1;
        input.pVertexBindingDescriptions = &binding;
        input.vertexAttributeDescriptionCount = static_cast<std::uint32_t>(attributes.size());
        input.pVertexAttributeDescriptions = attributes.data();

        VkPipelineInputAssemblyStateCreateInfo assembly{VK_STRUCTURE_TYPE_PIPELINE_INPUT_ASSEMBLY_STATE_CREATE_INFO};
        assembly.topology = VK_PRIMITIVE_TOPOLOGY_TRIANGLE_LIST;
        VkPipelineViewportStateCreateInfo viewport{VK_STRUCTURE_TYPE_PIPELINE_VIEWPORT_STATE_CREATE_INFO};
        viewport.viewportCount = 1;
        viewport.scissorCount = 1;
        VkPipelineRasterizationStateCreateInfo raster{VK_STRUCTURE_TYPE_PIPELINE_RASTERIZATION_STATE_CREATE_INFO};
        raster.polygonMode = VK_POLYGON_MODE_FILL;
        raster.cullMode = VK_CULL_MODE_NONE;
        raster.lineWidth = 1.0F;
        VkPipelineMultisampleStateCreateInfo samples{VK_STRUCTURE_TYPE_PIPELINE_MULTISAMPLE_STATE_CREATE_INFO};
        samples.rasterizationSamples = VK_SAMPLE_COUNT_1_BIT;
        VkPipelineColorBlendAttachmentState blend{};
        blend.blendEnable = VK_TRUE;
        blend.srcColorBlendFactor = VK_BLEND_FACTOR_SRC_ALPHA;
        blend.dstColorBlendFactor = VK_BLEND_FACTOR_ONE_MINUS_SRC_ALPHA;
        blend.colorBlendOp = VK_BLEND_OP_ADD;
        blend.srcAlphaBlendFactor = VK_BLEND_FACTOR_ONE;
        blend.dstAlphaBlendFactor = VK_BLEND_FACTOR_ONE_MINUS_SRC_ALPHA;
        blend.alphaBlendOp = VK_BLEND_OP_ADD;
        blend.colorWriteMask = VK_COLOR_COMPONENT_R_BIT | VK_COLOR_COMPONENT_G_BIT | VK_COLOR_COMPONENT_B_BIT |
                               VK_COLOR_COMPONENT_A_BIT;
        VkPipelineColorBlendStateCreateInfo blending{VK_STRUCTURE_TYPE_PIPELINE_COLOR_BLEND_STATE_CREATE_INFO};
        blending.attachmentCount = 1;
        blending.pAttachments = &blend;
        const std::array<VkDynamicState, 2> dynamic{VK_DYNAMIC_STATE_VIEWPORT, VK_DYNAMIC_STATE_SCISSOR};
        VkPipelineDynamicStateCreateInfo states{VK_STRUCTURE_TYPE_PIPELINE_DYNAMIC_STATE_CREATE_INFO};
        states.dynamicStateCount = static_cast<std::uint32_t>(dynamic.size());
        states.pDynamicStates = dynamic.data();

        VkGraphicsPipelineCreateInfo info{VK_STRUCTURE_TYPE_GRAPHICS_PIPELINE_CREATE_INFO};
        info.stageCount = static_cast<std::uint32_t>(stages.size());
        info.pStages = stages.data();
        info.pVertexInputState = &input;
        info.pInputAssemblyState = &assembly;
        info.pViewportState = &viewport;
        info.pRasterizationState = &raster;
        info.pMultisampleState = &samples;
        info.pColorBlendState = &blending;
        info.pDynamicState = &states;
        info.layout = pipelineLayout_;
        info.renderPass = renderPass_;
        ok = vkCreateGraphicsPipelines(device, cache_, 1, &info, nullptr, &pipeline_) == VK_SUCCESS;
    }
    if (vert != VK_NULL_HANDLE) vkDestroyShaderModule(device, vert, nullptr);
    if (frag != VK_NULL_HANDLE) vkDestroyShaderModule(device, frag, nullptr);
    return ok;
}

void TubeRenderer::record(VkCommandBuffer cmd, VkFramebuffer framebuffer, VkExtent2D swapchain,
                          VkSurfaceTransformFlagBitsKHR transform, const Camera2D& camera, float timeSeconds) const {
    VkClearValue clear{};
    clear.color = {{0.0F, 0.0F, 0.0F, 1.0F}};
    VkRenderPassBeginInfo begin{VK_STRUCTURE_TYPE_RENDER_PASS_BEGIN_INFO};
    begin.renderPass = renderPass_;
    begin.framebuffer = framebuffer;
    begin.renderArea.extent = swapchain;
    begin.clearValueCount = 1;
    begin.pClearValues = &clear;
    vkCmdBeginRenderPass(cmd, &begin, VK_SUBPASS_CONTENTS_INLINE);

    const VkViewport viewport{0.0F, 0.0F, static_cast<float>(swapchain.width), static_cast<float>(swapchain.height),
                              0.0F, 1.0F};
    const VkRect2D scissor{{0, 0}, swapchain};
    vkCmdSetViewport(cmd, 0, 1, &viewport);
    vkCmdSetScissor(cmd, 0, 1, &scissor);
    vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, pipeline_);
    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, pipelineLayout_, 0, 1, &set_, 0, nullptr);
    const VkDeviceSize offset = 0;
    vkCmdBindVertexBuffers(cmd, 0, 1, &instances_, &offset);

    const VkExtent2D logical = rhi::logicalExtent(swapchain, transform);
    const auto rotation = rhi::preRotationMatrix(transform);
    const Point2 center = camera.center();
    const Push push{{rotation[0], rotation[1], rotation[2], rotation[3]},
                    {static_cast<float>(logical.width), static_cast<float>(logical.height), camera.scale(), timeSeconds},
                    {center.x, center.y, kTubeHalfWidth, 0.0F}};
    vkCmdPushConstants(cmd, pipelineLayout_, VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT, 0, sizeof(Push),
                       &push);
    vkCmdDraw(cmd, 6, instanceCount_, 0, 0);
    vkCmdEndRenderPass(cmd);
}

void TubeRenderer::destroy() {
    if (context_ == nullptr || context_->device() == VK_NULL_HANDLE) return;
    const VkDevice device = context_->device();
    vkDeviceWaitIdle(device);
    if (pipeline_ != VK_NULL_HANDLE) vkDestroyPipeline(device, pipeline_, nullptr);
    if (cache_ != VK_NULL_HANDLE) vkDestroyPipelineCache(device, cache_, nullptr);
    if (pipelineLayout_ != VK_NULL_HANDLE) vkDestroyPipelineLayout(device, pipelineLayout_, nullptr);
    if (renderPass_ != VK_NULL_HANDLE) vkDestroyRenderPass(device, renderPass_, nullptr);
    if (descriptorPool_ != VK_NULL_HANDLE) vkDestroyDescriptorPool(device, descriptorPool_, nullptr);
    if (setLayout_ != VK_NULL_HANDLE) vkDestroyDescriptorSetLayout(device, setLayout_, nullptr);
    if (sampler_ != VK_NULL_HANDLE) vkDestroySampler(device, sampler_, nullptr);
    if (lutView_ != VK_NULL_HANDLE) vkDestroyImageView(device, lutView_, nullptr);
    if (lut_ != VK_NULL_HANDLE) vmaDestroyImage(context_->allocator(), lut_, lutAlloc_);
    if (instances_ != VK_NULL_HANDLE) vmaDestroyBuffer(context_->allocator(), instances_, instancesAlloc_);
    pipeline_ = VK_NULL_HANDLE;
    cache_ = VK_NULL_HANDLE;
    pipelineLayout_ = VK_NULL_HANDLE;
    renderPass_ = VK_NULL_HANDLE;
    descriptorPool_ = VK_NULL_HANDLE;
    set_ = VK_NULL_HANDLE;
    setLayout_ = VK_NULL_HANDLE;
    sampler_ = VK_NULL_HANDLE;
    lutView_ = VK_NULL_HANDLE;
    lut_ = VK_NULL_HANDLE;
    instances_ = VK_NULL_HANDLE;
    instanceCount_ = 0;
}

}  // namespace refsim::render2d
