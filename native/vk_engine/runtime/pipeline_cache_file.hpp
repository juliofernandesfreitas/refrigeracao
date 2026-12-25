#pragma once

// O VkPipelineCache salvo so e reaproveitado se for do mesmo fabricante, dispositivo e driver.
#include <cstdint>
#include <cstring>
#include <vector>
#include <vulkan/vulkan.h>

namespace refsim::runtime {

inline bool isPipelineCacheCompatible(const std::vector<std::uint8_t>& data, const VkPhysicalDeviceProperties& props) {
    VkPipelineCacheHeaderVersionOne header{};
    if (data.size() < sizeof(header)) return false;
    std::memcpy(&header, data.data(), sizeof(header));
    return header.headerSize >= sizeof(header) && header.headerSize <= data.size() &&
           header.headerVersion == VK_PIPELINE_CACHE_HEADER_VERSION_ONE && header.vendorID == props.vendorID &&
           header.deviceID == props.deviceID &&
           std::memcmp(header.pipelineCacheUUID, props.pipelineCacheUUID, VK_UUID_SIZE) == 0;
}

}  // namespace refsim::runtime
