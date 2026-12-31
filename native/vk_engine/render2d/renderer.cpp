#include "render2d/renderer.hpp"

#include <algorithm>
#include <array>
#include <bit>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <functional>
#include <iterator>
#include <string_view>

#include "rhi/surface_policy.hpp"
#include "runtime/pipeline_cache_file.hpp"

namespace refsim::render2d {
namespace {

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

std::vector<std::span<const std::uint32_t>> splitModules(std::span<const std::uint32_t> code) {
    constexpr std::uint32_t kMagic = 0x07230203;
    constexpr std::size_t kHeader = 5;
    std::vector<std::span<const std::uint32_t>> modules;
    for (std::size_t start = 0; start < code.size();) {
        if (code[start] != kMagic || code.size() - start < kHeader) return {};
        std::size_t end = start + kHeader;
        // Cada instrucao diz o proprio tamanho; nenhuma comeca com o numero que abre um programa.
        while (end < code.size() && code[end] != kMagic) {
            const std::size_t words = code[end] >> 16U;
            if (words == 0 || words > code.size() - end) return {};
            end += words;
        }
        modules.push_back(code.subspan(start, end - start));
        start = end;
    }
    return modules;
}

bool Renderer::init(rhi::Context& context, VkFormat format, VkImageLayout finalLayout, const ShaderCode& shaders,
                    const std::string& pipelineCachePath, std::string& error) {
    destroy();
    context_ = &context;
    cachePath_ = pipelineCachePath;
    const auto step = [this](const char* text) {
        if (step_) step_(text);
    };
    step("enviando as imagens a placa de video");
    if (!createResources()) error = "resources_failed";
    else if (!createDescriptors()) error = "descriptor_failed";
    else if (!createRenderPass(format, finalLayout)) error = "render_pass_failed";
    else if (loadPipelineCache(), !createPipelines(shaders)) {
        error = "pipeline_failed";
    } else {
        step("programa de desenho pronto");
        return true;
    }
    destroy();
    return false;
}

bool Renderer::upload(const Texture& texture, Picture& out) {
    const VkDevice device = context_->device();
    const VmaAllocator allocator = context_->allocator();

    VkImageCreateInfo image{VK_STRUCTURE_TYPE_IMAGE_CREATE_INFO};
    image.imageType = texture.type;
    image.format = texture.format;
    image.extent = {texture.width, texture.height, 1};
    // Quatro reducoes: o recorte mais proximo do vizinho no atlas ainda guarda 1 pixel de folga.
    const std::uint32_t levels =
        texture.mips ? std::min(5U, static_cast<std::uint32_t>(std::bit_width(std::min(texture.width, texture.height)))) : 1U;
    image.mipLevels = levels;
    image.arrayLayers = 1;
    image.samples = VK_SAMPLE_COUNT_1_BIT;
    image.usage = VK_IMAGE_USAGE_SAMPLED_BIT | VK_IMAGE_USAGE_TRANSFER_DST_BIT;
    if (levels > 1) image.usage |= VK_IMAGE_USAGE_TRANSFER_SRC_BIT;
    VmaAllocationCreateInfo gpu{};
    gpu.usage = VMA_MEMORY_USAGE_AUTO;
    if (vmaCreateImage(allocator, &image, &gpu, &out.image, &out.allocation, nullptr) != VK_SUCCESS) return false;

    VkBufferCreateInfo buffer{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
    buffer.size = texture.pixels.size();
    buffer.usage = VK_BUFFER_USAGE_TRANSFER_SRC_BIT;
    VmaAllocationCreateInfo host{};
    host.usage = VMA_MEMORY_USAGE_AUTO;
    host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_SEQUENTIAL_WRITE_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
    VkBuffer staging = VK_NULL_HANDLE;
    VmaAllocation stagingAlloc = VK_NULL_HANDLE;
    VmaAllocationInfo stagingInfo{};
    if (vmaCreateBuffer(allocator, &buffer, &host, &staging, &stagingAlloc, &stagingInfo) != VK_SUCCESS) return false;
    std::memcpy(stagingInfo.pMappedData, texture.pixels.data(), texture.pixels.size());
    vmaFlushAllocation(allocator, stagingAlloc, 0, VK_WHOLE_SIZE);

    const bool uploaded = context_->submitOnce([&](VkCommandBuffer cmd) {
        VkImageMemoryBarrier barrier{VK_STRUCTURE_TYPE_IMAGE_MEMORY_BARRIER};
        barrier.srcQueueFamilyIndex = barrier.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
        barrier.image = out.image;
        barrier.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, levels, 0, 1};
        barrier.oldLayout = VK_IMAGE_LAYOUT_UNDEFINED;
        barrier.newLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
        barrier.dstAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
        vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT, 0, 0, nullptr, 0,
                             nullptr, 1, &barrier);
        VkBufferImageCopy copy{};
        copy.imageSubresource = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 0, 1};
        copy.imageExtent = {texture.width, texture.height, 1};
        vkCmdCopyBufferToImage(cmd, staging, out.image, VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1, &copy);
        // Cada nivel sai do anterior, pela metade
        for (std::uint32_t level = 1; level < levels; ++level) {
            barrier.subresourceRange.baseMipLevel = level - 1;
            barrier.subresourceRange.levelCount = 1;
            barrier.oldLayout = VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL;
            barrier.newLayout = VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL;
            barrier.srcAccessMask = VK_ACCESS_TRANSFER_WRITE_BIT;
            barrier.dstAccessMask = VK_ACCESS_TRANSFER_READ_BIT;
            vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_TRANSFER_BIT, 0, 0, nullptr, 0,
                                 nullptr, 1, &barrier);
            const auto side = [&](std::uint32_t size, std::uint32_t l) { return static_cast<std::int32_t>(std::max(size >> l, 1U)); };
            VkImageBlit blit{};
            blit.srcSubresource = {VK_IMAGE_ASPECT_COLOR_BIT, level - 1, 0, 1};
            blit.srcOffsets[1] = {side(texture.width, level - 1), side(texture.height, level - 1), 1};
            blit.dstSubresource = {VK_IMAGE_ASPECT_COLOR_BIT, level, 0, 1};
            blit.dstOffsets[1] = {side(texture.width, level), side(texture.height, level), 1};
            vkCmdBlitImage(cmd, out.image, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, out.image,
                           VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, 1, &blit, VK_FILTER_LINEAR);
        }
        const auto readable = [&](std::uint32_t base, std::uint32_t count, VkImageLayout from, VkAccessFlags access) {
            barrier.subresourceRange.baseMipLevel = base;
            barrier.subresourceRange.levelCount = count;
            barrier.oldLayout = from;
            barrier.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
            barrier.srcAccessMask = access;
            barrier.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
            vkCmdPipelineBarrier(cmd, VK_PIPELINE_STAGE_TRANSFER_BIT, VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT, 0, 0, nullptr,
                                 0, nullptr, 1, &barrier);
        };
        if (levels > 1) readable(0, levels - 1, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, VK_ACCESS_TRANSFER_READ_BIT);
        readable(levels - 1, 1, VK_IMAGE_LAYOUT_TRANSFER_DST_OPTIMAL, VK_ACCESS_TRANSFER_WRITE_BIT);
    });
    vmaDestroyBuffer(allocator, staging, stagingAlloc);
    if (!uploaded) return false;

    VkImageViewCreateInfo view{VK_STRUCTURE_TYPE_IMAGE_VIEW_CREATE_INFO};
    view.image = out.image;
    view.viewType = texture.view;
    view.format = texture.format;
    view.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, levels, 0, 1};
    return vkCreateImageView(device, &view, nullptr, &out.view) == VK_SUCCESS;
}

bool Renderer::createTexture(const Texture& texture) {
    VkSamplerCreateInfo sampler{VK_STRUCTURE_TYPE_SAMPLER_CREATE_INFO};
    sampler.magFilter = sampler.minFilter = VK_FILTER_LINEAR;
    sampler.mipmapMode = VK_SAMPLER_MIPMAP_MODE_LINEAR;
    sampler.maxLod = VK_LOD_CLAMP_NONE;  // quem tem um nivel so continua nele
    sampler.addressModeU = sampler.addressModeV = sampler.addressModeW = texture.address;
    return upload(texture, texture_) &&
           vkCreateSampler(context_->device(), &sampler, nullptr, &sampler_) == VK_SUCCESS;
}

bool Renderer::createPicture(std::uint32_t slot, const Texture& texture) { return upload(texture, pictures_.at(slot)); }

bool Renderer::createInstances(const Instances& instances) {
    instanceCount_ = instances.count;
    stride_ = instances.stride;
    group(instances.data, instances.count, runs_);
    attributes_ = instances.attributes;
    instancesSize_ = static_cast<VkDeviceSize>(std::max(instances.count, 1U)) * instances.stride;
    return createInstanceBuffer(instancesSize_, instances.data, static_cast<std::size_t>(instances.count) * stride_,
                                instances_, instancesAlloc_, instancesData_);
}

bool Renderer::createInstanceBuffer(VkDeviceSize size, const void* data, std::size_t bytes, VkBuffer& buffer,
                                    VmaAllocation& allocation, void*& mapped) {
    VkBufferCreateInfo create{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
    create.size = size;
    create.usage = VK_BUFFER_USAGE_VERTEX_BUFFER_BIT;
    VmaAllocationCreateInfo host{};
    host.usage = VMA_MEMORY_USAGE_AUTO;
    host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_SEQUENTIAL_WRITE_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
    VmaAllocationInfo info{};
    if (vmaCreateBuffer(context_->allocator(), &create, &host, &buffer, &allocation, &info) != VK_SUCCESS) {
        return false;
    }
    mapped = info.pMappedData;
    if (bytes > 0) std::memcpy(mapped, data, bytes);
    return vmaFlushAllocation(context_->allocator(), allocation, 0, VK_WHOLE_SIZE) == VK_SUCCESS;
}

bool Renderer::replaceInstances(const void* data, std::uint32_t count) {
    if (instances_ == VK_NULL_HANDLE) return false;
    context_->waitIdle();  // nenhum quadro pode estar lendo o buffer
    if (context_->lost()) return false;
    const std::size_t bytes = static_cast<std::size_t>(count) * stride_;
    if (bytes <= instancesSize_) {
        std::memcpy(instancesData_, data, bytes);
        if (vmaFlushAllocation(context_->allocator(), instancesAlloc_, 0, VK_WHOLE_SIZE) != VK_SUCCESS) return false;
    } else {
        VkBuffer buffer = VK_NULL_HANDLE;
        VmaAllocation allocation = VK_NULL_HANDLE;
        void* mapped = nullptr;
        if (!createInstanceBuffer(bytes, data, bytes, buffer, allocation, mapped)) {
            if (buffer != VK_NULL_HANDLE) vmaDestroyBuffer(context_->allocator(), buffer, allocation);
            return false;
        }
        vmaDestroyBuffer(context_->allocator(), instances_, instancesAlloc_);
        instances_ = buffer;
        instancesAlloc_ = allocation;
        instancesData_ = mapped;
        instancesSize_ = bytes;
    }
    instanceCount_ = count;
    group(data, count, runs_);
    return true;
}

bool Renderer::createDynamic(std::uint32_t capacity) {
    dynamicCapacity_ = capacity;
    return createInstanceBuffer(VkDeviceSize{capacity} * stride_ * kMaxFrameSlots, nullptr, 0, dynamic_, dynamicAlloc_,
                                dynamicData_);
}

void Renderer::setDynamic(std::uint32_t slot, const void* data, std::uint32_t count, std::uint32_t before) {
    if (dynamic_ == VK_NULL_HANDLE || slot >= kMaxFrameSlots) return;
    dynamicSlot_ = slot;
    dynamicCount_ = std::min(count, dynamicCapacity_);
    dynamicBefore_ = before;
    if (dynamicCount_ == 0) return;
    group(data, dynamicCount_, dynamicRuns_);
    const std::size_t offset = std::size_t{slot} * dynamicCapacity_ * stride_, bytes = std::size_t{dynamicCount_} * stride_;
    std::memcpy(static_cast<std::byte*>(dynamicData_) + offset, data, bytes);
    vmaFlushAllocation(context_->allocator(), dynamicAlloc_, offset, bytes);
}

bool Renderer::createTable(const void* data, std::size_t bytes, std::size_t capacity) {
    VkBufferCreateInfo create{VK_STRUCTURE_TYPE_BUFFER_CREATE_INFO};
    create.size = capacity;
    create.usage = VK_BUFFER_USAGE_STORAGE_BUFFER_BIT;
    VmaAllocationCreateInfo host{};
    host.usage = VMA_MEMORY_USAGE_AUTO;
    host.flags = VMA_ALLOCATION_CREATE_HOST_ACCESS_SEQUENTIAL_WRITE_BIT | VMA_ALLOCATION_CREATE_MAPPED_BIT;
    VmaAllocationInfo info{};
    if (vmaCreateBuffer(context_->allocator(), &create, &host, &table_, &tableAlloc_, &info) != VK_SUCCESS) {
        return false;
    }
    tableData_ = info.pMappedData;
    tableSize_ = capacity;
    return writeTable(data, bytes);
}

bool Renderer::writeTable(const void* data, std::size_t bytes) {
    if (table_ == VK_NULL_HANDLE || bytes > tableSize_) return false;
    if (bytes > 0) std::memcpy(tableData_, data, bytes);
    return vmaFlushAllocation(context_->allocator(), tableAlloc_, 0, VK_WHOLE_SIZE) == VK_SUCCESS;
}

bool Renderer::createDescriptors() {
    const VkDevice device = context_->device();
    const VkDescriptorImageInfo font{sampler_, texture_.view, VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL};
    std::array<VkDescriptorImageInfo, kPictures> pictures{};
    const VkDescriptorBufferInfo movements{table_, 0, VK_WHOLE_SIZE};

    // Binding 0: textura; 1: tabela; 2 em diante: imagens. So entram os que o desenho criou.
    std::array<VkDescriptorSetLayoutBinding, 2 + kPictures> bindings{};
    std::array<VkWriteDescriptorSet, 2 + kPictures> writes{};
    std::uint32_t count = 0, samplers = 0;
    auto add = [&](std::uint32_t binding, VkDescriptorType type, VkShaderStageFlags stage,
                   const VkDescriptorImageInfo* image, const VkDescriptorBufferInfo* buffer) {
        bindings[count] = {binding, type, 1, stage, nullptr};
        writes[count] = {VK_STRUCTURE_TYPE_WRITE_DESCRIPTOR_SET};
        writes[count].dstBinding = binding;
        writes[count].descriptorCount = 1;
        writes[count].descriptorType = type;
        writes[count].pImageInfo = image;
        writes[count].pBufferInfo = buffer;
        samplers += image != nullptr ? 1U : 0U;
        ++count;
    };
    add(0, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, VK_SHADER_STAGE_FRAGMENT_BIT, &font, nullptr);
    if (table_ != VK_NULL_HANDLE) {
        add(1, VK_DESCRIPTOR_TYPE_STORAGE_BUFFER, VK_SHADER_STAGE_VERTEX_BIT, nullptr, &movements);
    }
    for (std::uint32_t slot = 0; slot < pictures_.size(); ++slot) {
        if (pictures_[slot].view == VK_NULL_HANDLE) continue;
        pictures[slot] = {sampler_, pictures_[slot].view, VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL};
        add(2 + slot, VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, VK_SHADER_STAGE_FRAGMENT_BIT, &pictures[slot], nullptr);
    }

    VkDescriptorSetLayoutCreateInfo layout{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO};
    layout.bindingCount = count;
    layout.pBindings = bindings.data();
    if (vkCreateDescriptorSetLayout(device, &layout, nullptr, &setLayout_) != VK_SUCCESS) return false;

    const std::array<VkDescriptorPoolSize, 2> sizes{{{VK_DESCRIPTOR_TYPE_COMBINED_IMAGE_SAMPLER, samplers},
                                                     {VK_DESCRIPTOR_TYPE_STORAGE_BUFFER, 1}}};
    VkDescriptorPoolCreateInfo pool{VK_STRUCTURE_TYPE_DESCRIPTOR_POOL_CREATE_INFO};
    pool.maxSets = 1;
    pool.poolSizeCount = table_ != VK_NULL_HANDLE ? 2U : 1U;
    pool.pPoolSizes = sizes.data();
    if (vkCreateDescriptorPool(device, &pool, nullptr, &descriptorPool_) != VK_SUCCESS) return false;

    VkDescriptorSetAllocateInfo allocate{VK_STRUCTURE_TYPE_DESCRIPTOR_SET_ALLOCATE_INFO};
    allocate.descriptorPool = descriptorPool_;
    allocate.descriptorSetCount = 1;
    allocate.pSetLayouts = &setLayout_;
    if (vkAllocateDescriptorSets(device, &allocate, &set_) != VK_SUCCESS) return false;
    for (std::uint32_t i = 0; i < count; ++i) writes[i].dstSet = set_;
    vkUpdateDescriptorSets(device, count, writes.data(), 0, nullptr);
    return true;
}

bool Renderer::createRenderPass(VkFormat format, VkImageLayout finalLayout) {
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

void Renderer::loadPipelineCache() {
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

bool Renderer::savePipelineCache() {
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

bool Renderer::createPipelines(const ShaderCode& shaders) {
    const VkDevice device = context_->device();
    const VkPushConstantRange push{VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT, 0, pushSize()};
    VkPipelineLayoutCreateInfo layout{VK_STRUCTURE_TYPE_PIPELINE_LAYOUT_CREATE_INFO};
    layout.setLayoutCount = 1;
    layout.pSetLayouts = &setLayout_;
    layout.pushConstantRangeCount = 1;
    layout.pPushConstantRanges = &push;
    if (vkCreatePipelineLayout(device, &layout, nullptr, &pipelineLayout_) != VK_SUCCESS) return false;

    const auto programs = splitModules(shaders.frag);
    const VkShaderModule vert = createModule(device, shaders.vert);
    bool ok = vert != VK_NULL_HANDLE && !programs.empty();
    for (std::size_t i = 0; ok && i < programs.size(); ++i) {
        const std::string name = std::to_string(i + 1) + " de " + std::to_string(programs.size());
        if (step_) step_(("montando o programa de desenho " + name + " (" + std::to_string(programs[i].size_bytes() / 1024) + " kB)").c_str());
        const VkShaderModule frag = createModule(device, programs[i]);
        VkPipeline pipeline = VK_NULL_HANDLE;
        const VkResult created = frag != VK_NULL_HANDLE ? createPipeline(vert, frag, pipeline) : VK_ERROR_INITIALIZATION_FAILED;
        if (frag != VK_NULL_HANDLE) vkDestroyShaderModule(device, frag, nullptr);
        if (created == VK_SUCCESS) pipelines_.push_back(pipeline);
        else if (ok = false; step_) step_(("erro do Vulkan " + std::to_string(static_cast<int>(created)) + " no programa de desenho " + name).c_str());
    }
    if (vert != VK_NULL_HANDLE) vkDestroyShaderModule(device, vert, nullptr);
    return ok;
}

VkResult Renderer::createPipeline(VkShaderModule vert, VkShaderModule frag, VkPipeline& out) const {
    std::array<VkPipelineShaderStageCreateInfo, 2> stages{};
    stages[0] = {VK_STRUCTURE_TYPE_PIPELINE_SHADER_STAGE_CREATE_INFO};
    stages[0].stage = VK_SHADER_STAGE_VERTEX_BIT;
    stages[0].module = vert;
    stages[0].pName = "main";
    stages[1] = stages[0];
    stages[1].stage = VK_SHADER_STAGE_FRAGMENT_BIT;
    stages[1].module = frag;

    const VkVertexInputBindingDescription binding{0, stride_, VK_VERTEX_INPUT_RATE_INSTANCE};
    VkPipelineVertexInputStateCreateInfo input{VK_STRUCTURE_TYPE_PIPELINE_VERTEX_INPUT_STATE_CREATE_INFO};
    input.vertexBindingDescriptionCount = 1;
    input.pVertexBindingDescriptions = &binding;
    input.vertexAttributeDescriptionCount = static_cast<std::uint32_t>(attributes_.size());
    input.pVertexAttributeDescriptions = attributes_.data();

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
    return vkCreateGraphicsPipelines(context_->device(), cache_, 1, &info, nullptr, &out);
}

void Renderer::group(const void* data, std::uint32_t count, std::vector<Run>& out) const {
    out.clear();
    const auto* instance = static_cast<const std::byte*>(data);
    for (std::uint32_t i = 0; i < count; ++i, instance += stride_) {
        const std::uint32_t program = programOf(instance);
        if (out.empty() || out.back().program != program) out.push_back({program, i, 0});
        ++out.back().count;
    }
}

void Renderer::draw(VkCommandBuffer cmd, const std::vector<Run>& runs, std::uint32_t from, std::uint32_t to,
                    std::uint32_t base, std::uint32_t& bound) const {
    for (const Run& run : runs) {
        const std::uint32_t first = std::max(run.first, from), last = std::min(run.first + run.count, to);
        if (first >= last || run.program >= pipelines_.size()) continue;
        if (run.program != bound) {
            vkCmdBindPipeline(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, pipelines_[run.program]);
            bound = run.program;
        }
        vkCmdDraw(cmd, 6, last - first, 0, base + first);
    }
}

void Renderer::record(VkCommandBuffer cmd, VkFramebuffer framebuffer, VkExtent2D swapchain,
                      VkSurfaceTransformFlagBitsKHR transform, const Camera2D& camera, float timeSeconds) const {
    VkClearValue clear{};
    clear.color = clearColor();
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
    vkCmdBindDescriptorSets(cmd, VK_PIPELINE_BIND_POINT_GRAPHICS, pipelineLayout_, 0, 1, &set_, 0, nullptr);
    const VkDeviceSize offset = 0;
    vkCmdBindVertexBuffers(cmd, 0, 1, &instances_, &offset);

    const VkExtent2D logical = rhi::logicalExtent(swapchain, transform);
    const auto rotation = rhi::preRotationMatrix(transform);
    const Frame frame{{rotation[0], rotation[1], rotation[2], rotation[3]},
                      static_cast<float>(logical.width),
                      static_cast<float>(logical.height),
                      camera.scale(),
                      timeSeconds,
                      camera.viewCenter(),
                      camera.zoom()};
    alignas(16) std::byte push[kMaxPushBytes] = {};
    const std::uint32_t size = pushConstants(frame, push);
    vkCmdPushConstants(cmd, pipelineLayout_, VK_SHADER_STAGE_VERTEX_BIT | VK_SHADER_STAGE_FRAGMENT_BIT, 0, size, push);
    // As formas do quadro entram no meio das fixas: a ordem do desenho e a da cena.
    const std::uint32_t first = dynamicCount_ > 0 ? std::min(dynamicBefore_, instanceCount_) : instanceCount_;
    auto bound = static_cast<std::uint32_t>(pipelines_.size());  // nenhum
    draw(cmd, runs_, 0, first, 0, bound);
    if (dynamicCount_ > 0) {
        vkCmdBindVertexBuffers(cmd, 0, 1, &dynamic_, &offset);
        draw(cmd, dynamicRuns_, 0, dynamicCount_, dynamicSlot_ * dynamicCapacity_, bound);
        vkCmdBindVertexBuffers(cmd, 0, 1, &instances_, &offset);
        draw(cmd, runs_, first, instanceCount_, 0, bound);
    }
    vkCmdEndRenderPass(cmd);
}

void Renderer::destroy() {
    if (context_ == nullptr || context_->device() == VK_NULL_HANDLE) return;
    const VkDevice device = context_->device();
    context_->waitIdle();
    for (const VkPipeline pipeline : pipelines_) vkDestroyPipeline(device, pipeline, nullptr);
    if (cache_ != VK_NULL_HANDLE) vkDestroyPipelineCache(device, cache_, nullptr);
    if (pipelineLayout_ != VK_NULL_HANDLE) vkDestroyPipelineLayout(device, pipelineLayout_, nullptr);
    if (renderPass_ != VK_NULL_HANDLE) vkDestroyRenderPass(device, renderPass_, nullptr);
    if (descriptorPool_ != VK_NULL_HANDLE) vkDestroyDescriptorPool(device, descriptorPool_, nullptr);
    if (setLayout_ != VK_NULL_HANDLE) vkDestroyDescriptorSetLayout(device, setLayout_, nullptr);
    if (sampler_ != VK_NULL_HANDLE) vkDestroySampler(device, sampler_, nullptr);
    const auto release = [&](Picture& picture) {
        if (picture.view != VK_NULL_HANDLE) vkDestroyImageView(device, picture.view, nullptr);
        if (picture.image != VK_NULL_HANDLE) vmaDestroyImage(context_->allocator(), picture.image, picture.allocation);
        picture = {};
    };
    release(texture_);
    for (Picture& picture : pictures_) release(picture);
    if (instances_ != VK_NULL_HANDLE) vmaDestroyBuffer(context_->allocator(), instances_, instancesAlloc_);
    if (dynamic_ != VK_NULL_HANDLE) vmaDestroyBuffer(context_->allocator(), dynamic_, dynamicAlloc_);
    dynamic_ = VK_NULL_HANDLE;
    dynamicData_ = nullptr;
    dynamicCapacity_ = dynamicSlot_ = dynamicCount_ = dynamicBefore_ = 0;
    if (table_ != VK_NULL_HANDLE) vmaDestroyBuffer(context_->allocator(), table_, tableAlloc_);
    table_ = VK_NULL_HANDLE;
    tableData_ = nullptr;
    tableSize_ = 0;
    pipelines_.clear();
    runs_.clear();
    dynamicRuns_.clear();
    cache_ = VK_NULL_HANDLE;
    pipelineLayout_ = VK_NULL_HANDLE;
    renderPass_ = VK_NULL_HANDLE;
    descriptorPool_ = VK_NULL_HANDLE;
    set_ = VK_NULL_HANDLE;
    setLayout_ = VK_NULL_HANDLE;
    sampler_ = VK_NULL_HANDLE;
    instances_ = VK_NULL_HANDLE;
    instancesData_ = nullptr;
    instancesSize_ = 0;
    instanceCount_ = 0;
}

}  // namespace refsim::render2d
