#include "vk_capabilities.hpp"

#include "refrigeracao/abi_version.hpp"

#include <cassert>
#include <cstring>
#include <iostream>
#include <string>
#include <vector>

namespace {

struct FakeGpuState {
    std::uint32_t instanceVersion = VK_MAKE_API_VERSION(0, 1, 3, 275);
    VkResult createInstanceResult = VK_SUCCESS;
    bool includeSurfaceExt = true;
    bool includeAndroidSurfaceExt = true;

    std::uint32_t deviceApiVersion = VK_MAKE_API_VERSION(0, 1, 3, 128);
    std::uint32_t vendorId = 0x5143U;  // Qualcomm
    std::uint32_t deviceId = 0x43050A01U;
    std::uint32_t driverVersion = VK_MAKE_API_VERSION(0, 512, 800, 0);
    std::string deviceName = "Adreno (TM) 830";
    VkPhysicalDeviceType deviceType = VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU;

    std::uint64_t localMemoryMb = 12288ULL;
    std::uint32_t maxImageDim2D = 16384U;
    std::uint32_t maxWorkGroupInvocations = 1024U;
    bool hasSwapchain = true;
    bool hasRenderPass2Ext = true;
    bool hasPresentTimingExt = true;
    bool hasGraphicsQueue = true;
    bool hasComputeQueue = true;
    bool shaderInt16 = true;
    bool shaderFloat16 = true;
    bool synchronization2 = true;
    bool destroyCalled = false;
};

FakeGpuState gState;

VKAPI_ATTR VkResult VKAPI_CALL fakeEnumerateInstanceVersion(std::uint32_t* pApiVersion) {
    *pApiVersion = gState.instanceVersion;
    return VK_SUCCESS;
}

VKAPI_ATTR VkResult VKAPI_CALL fakeEnumerateInstanceExtensions(
    const char* /*pLayerName*/,
    std::uint32_t* pPropertyCount,
    VkExtensionProperties* pProperties) {
    std::vector<std::string> exts;
    if (gState.includeSurfaceExt) {
        exts.emplace_back("VK_KHR_surface");
    }
    if (gState.includeAndroidSurfaceExt) {
        exts.emplace_back("VK_KHR_android_surface");
    }
    if (pProperties == nullptr) {
        *pPropertyCount = static_cast<std::uint32_t>(exts.size());
        return VK_SUCCESS;
    }
    const std::uint32_t count =
        std::min(*pPropertyCount, static_cast<std::uint32_t>(exts.size()));
    for (std::uint32_t i = 0; i < count; ++i) {
        std::memset(&pProperties[i], 0, sizeof(VkExtensionProperties));
        std::strncpy(
            pProperties[i].extensionName, exts[i].c_str(), VK_MAX_EXTENSION_NAME_SIZE - 1);
        pProperties[i].specVersion = 1;
    }
    *pPropertyCount = count;
    return VK_SUCCESS;
}

VKAPI_ATTR VkResult VKAPI_CALL fakeCreateInstance(
    const VkInstanceCreateInfo* /*pCreateInfo*/,
    const VkAllocationCallbacks* /*pAllocator*/,
    VkInstance* pInstance) {
    if (gState.createInstanceResult != VK_SUCCESS) {
        return gState.createInstanceResult;
    }
    *pInstance = reinterpret_cast<VkInstance>(0x1234ULL);
    return VK_SUCCESS;
}

VKAPI_ATTR void VKAPI_CALL fakeDestroyInstance(
    VkInstance /*instance*/,
    const VkAllocationCallbacks* /*pAllocator*/) {
    gState.destroyCalled = true;
}

VKAPI_ATTR VkResult VKAPI_CALL fakeEnumeratePhysicalDevices(
    VkInstance /*instance*/,
    std::uint32_t* pPhysicalDeviceCount,
    VkPhysicalDevice* pPhysicalDevices) {
    if (pPhysicalDevices == nullptr) {
        *pPhysicalDeviceCount = 1U;
        return VK_SUCCESS;
    }
    if (*pPhysicalDeviceCount >= 1U) {
        pPhysicalDevices[0] = reinterpret_cast<VkPhysicalDevice>(0x5678ULL);
        *pPhysicalDeviceCount = 1U;
    }
    return VK_SUCCESS;
}

VKAPI_ATTR void VKAPI_CALL fakeGetPhysicalDeviceProperties(
    VkPhysicalDevice /*physicalDevice*/,
    VkPhysicalDeviceProperties* pProperties) {
    std::memset(pProperties, 0, sizeof(VkPhysicalDeviceProperties));
    pProperties->apiVersion = gState.deviceApiVersion;
    pProperties->driverVersion = gState.driverVersion;
    pProperties->vendorID = gState.vendorId;
    pProperties->deviceID = gState.deviceId;
    pProperties->deviceType = gState.deviceType;
    std::strncpy(
        pProperties->deviceName, gState.deviceName.c_str(), VK_MAX_PHYSICAL_DEVICE_NAME_SIZE - 1);
    pProperties->limits.maxImageDimension2D = gState.maxImageDim2D;
    pProperties->limits.maxComputeWorkGroupInvocations = gState.maxWorkGroupInvocations;
    pProperties->limits.maxComputeSharedMemorySize = 49152U;
}

VKAPI_ATTR void VKAPI_CALL fakeGetPhysicalDeviceFeatures(
    VkPhysicalDevice /*physicalDevice*/,
    VkPhysicalDeviceFeatures* pFeatures) {
    std::memset(pFeatures, 0, sizeof(VkPhysicalDeviceFeatures));
    pFeatures->shaderInt16 = gState.shaderInt16 ? VK_TRUE : VK_FALSE;
    pFeatures->samplerAnisotropy = VK_TRUE;
}

VKAPI_ATTR void VKAPI_CALL fakeGetPhysicalDeviceFeatures2(
    VkPhysicalDevice physicalDevice,
    VkPhysicalDeviceFeatures2* pFeatures) {
    fakeGetPhysicalDeviceFeatures(physicalDevice, &pFeatures->features);
    auto* next = static_cast<VkBaseOutStructure*>(pFeatures->pNext);
    while (next != nullptr) {
        if (next->sType == VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_SHADER_FLOAT16_INT8_FEATURES) {
            auto* fp16 = reinterpret_cast<VkPhysicalDeviceShaderFloat16Int8Features*>(next);
            fp16->shaderFloat16 = gState.shaderFloat16 ? VK_TRUE : VK_FALSE;
        } else if (next->sType == VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_SYNCHRONIZATION_2_FEATURES) {
            auto* sync2 = reinterpret_cast<VkPhysicalDeviceSynchronization2Features*>(next);
            sync2->synchronization2 = gState.synchronization2 ? VK_TRUE : VK_FALSE;
        }
        next = next->pNext;
    }
}

VKAPI_ATTR void VKAPI_CALL fakeGetPhysicalDeviceMemoryProperties(
    VkPhysicalDevice /*physicalDevice*/,
    VkPhysicalDeviceMemoryProperties* pMemoryProperties) {
    std::memset(pMemoryProperties, 0, sizeof(VkPhysicalDeviceMemoryProperties));
    pMemoryProperties->memoryHeapCount = 1U;
    pMemoryProperties->memoryHeaps[0].flags = VK_MEMORY_HEAP_DEVICE_LOCAL_BIT;
    pMemoryProperties->memoryHeaps[0].size = gState.localMemoryMb * 1024ULL * 1024ULL;
}

VKAPI_ATTR void VKAPI_CALL fakeGetPhysicalDeviceQueueFamilyProperties(
    VkPhysicalDevice /*physicalDevice*/,
    std::uint32_t* pQueueFamilyPropertyCount,
    VkQueueFamilyProperties* pQueueFamilyProperties) {
    if (pQueueFamilyProperties == nullptr) {
        *pQueueFamilyPropertyCount = 1U;
        return;
    }
    std::memset(&pQueueFamilyProperties[0], 0, sizeof(VkQueueFamilyProperties));
    pQueueFamilyProperties[0].queueCount = 2U;
    if (gState.hasGraphicsQueue) {
        pQueueFamilyProperties[0].queueFlags |= VK_QUEUE_GRAPHICS_BIT;
    }
    if (gState.hasComputeQueue) {
        pQueueFamilyProperties[0].queueFlags |= VK_QUEUE_COMPUTE_BIT;
    }
    *pQueueFamilyPropertyCount = 1U;
}

VKAPI_ATTR VkResult VKAPI_CALL fakeEnumerateDeviceExtensions(
    VkPhysicalDevice /*physicalDevice*/,
    const char* /*pLayerName*/,
    std::uint32_t* pPropertyCount,
    VkExtensionProperties* pProperties) {
    std::vector<std::string> exts;
    if (gState.hasSwapchain) {
        exts.emplace_back("VK_KHR_swapchain");
    }
    if (gState.hasRenderPass2Ext) {
        exts.emplace_back("VK_KHR_create_renderpass2");
    }
    if (gState.hasPresentTimingExt) {
        exts.emplace_back("VK_EXT_present_timing");
    }
    if (pProperties == nullptr) {
        *pPropertyCount = static_cast<std::uint32_t>(exts.size());
        return VK_SUCCESS;
    }
    const std::uint32_t count =
        std::min(*pPropertyCount, static_cast<std::uint32_t>(exts.size()));
    for (std::uint32_t i = 0; i < count; ++i) {
        std::memset(&pProperties[i], 0, sizeof(VkExtensionProperties));
        std::strncpy(
            pProperties[i].extensionName, exts[i].c_str(), VK_MAX_EXTENSION_NAME_SIZE - 1);
        pProperties[i].specVersion = 1;
    }
    *pPropertyCount = count;
    return VK_SUCCESS;
}

refsim::vk::VulkanLoaderTable makeFakeTable() {
    refsim::vk::VulkanLoaderTable t{};
    t.loaderOpened = true;
    t.enumerateInstanceVersion = fakeEnumerateInstanceVersion;
    t.enumerateInstanceExtensionProperties = fakeEnumerateInstanceExtensions;
    t.createInstance = fakeCreateInstance;
    t.destroyInstance = fakeDestroyInstance;
    t.enumeratePhysicalDevices = fakeEnumeratePhysicalDevices;
    t.getPhysicalDeviceProperties = fakeGetPhysicalDeviceProperties;
    t.getPhysicalDeviceFeatures = fakeGetPhysicalDeviceFeatures;
    t.getPhysicalDeviceFeatures2 = fakeGetPhysicalDeviceFeatures2;
    t.getPhysicalDeviceMemoryProperties = fakeGetPhysicalDeviceMemoryProperties;
    t.getPhysicalDeviceQueueFamilyProperties = fakeGetPhysicalDeviceQueueFamilyProperties;
    t.enumerateDeviceExtensionProperties = fakeEnumerateDeviceExtensions;
    return t;
}

}  // namespace

int main() {
    using namespace refsim::vk;

    // 1. Hardware alvo: Adreno 830 (S25 Ultra) -> Tier 3, AVP 2022 OK, VkInstance destruida via RAII.
    gState = FakeGpuState{};
    auto table = makeFakeTable();
    const auto s25 = probeWithTable(table, true, 35, true, true);
    assert(s25.abiVersion == refsim::kAbiVersion);
    assert(s25.supported);
    assert(s25.avp2022Compliant);
    assert(s25.tierRecommended == 3);
    assert(s25.driverVersionDecoded == "512.800.0");
    assert(s25.hasPresentTiming);
    assert(s25.hasShaderFloat16);
    assert(s25.hasSynchronization2);
    assert(!s25.rendererReady);
    assert(s25.fallback == "canvas2d");
    assert(gState.destroyCalled);

    const std::string json = serializeCapabilitiesJson(s25);
    assert(json.find("\"supported\":true") != std::string::npos);
    assert(json.find("\"deviceName\":\"Adreno (TM) 830\"") != std::string::npos);
    assert(json.find("\"tierRecommended\":3") != std::string::npos);

    // 2. Loader ausente -> fallback seguro Canvas 2D sem crash.
    VulkanLoaderTable emptyTable{};
    const auto noLoader = probeWithTable(emptyTable, true, 24, false, false);
    assert(!noLoader.supported);
    assert(!noLoader.vulkanLoaderAvailable);
    assert(noLoader.reason == "vulkan_loader_unavailable");
    assert(noLoader.fallback == "canvas2d");

    // 3. Dispositivo Vulkan 1.0 legado -> rejeitado com fallback Canvas 2D.
    gState = FakeGpuState{};
    gState.instanceVersion = VK_MAKE_API_VERSION(0, 1, 0, 54);
    table = makeFakeTable();
    const auto vk10 = probeWithTable(table, true, 26, false, false);
    assert(!vk10.supported);
    assert(vk10.reason == "vulkan_1_0_only");

    // 4. Rasterizador por software (SwiftShader / CPU) -> rejeitado em favor do Canvas 2D.
    gState = FakeGpuState{};
    gState.deviceType = VK_PHYSICAL_DEVICE_TYPE_CPU;
    gState.deviceName = "SwiftShader Device (Subzero)";
    table = makeFakeTable();
    const auto sw = probeWithTable(table, true, 34, true, true);
    assert(!sw.supported);
    assert(sw.softwareGpu);
    assert(sw.reason == "software_rasterizer_rejected");

    // 5. Driver na blocklist (Adreno 5xx antigo em Android 8 / API 27).
    gState = FakeGpuState{};
    gState.deviceName = "Adreno (TM) 530";
    gState.driverVersion = VK_MAKE_API_VERSION(0, 512, 300, 0);
    table = makeFakeTable();
    const auto blocked = probeWithTable(table, true, 27, false, false);
    assert(!blocked.supported);
    assert(blocked.blocklisted);
    assert(blocked.reason == "driver_blocklisted_adreno5xx_old");

    // Revisao corrigida do mesmo Adreno (>= 512.415) nao e bloqueada.
    gState = FakeGpuState{};
    gState.deviceName = "Adreno (TM) 530";
    gState.driverVersion = VK_MAKE_API_VERSION(0, 512, 500, 0);
    table = makeFakeTable();
    assert(!probeWithTable(table, true, 27, false, false).blocklisted);

    // 6. Dispositivo Vulkan 1.1 sem shaderInt16 (nao cumpre AVP 2022) -> fallback Canvas 2D.
    gState = FakeGpuState{};
    gState.deviceApiVersion = VK_MAKE_API_VERSION(0, 1, 1, 0);
    gState.shaderInt16 = false;
    table = makeFakeTable();
    const auto noAvp = probeWithTable(table, true, 30, true, false);
    assert(!noAvp.supported);
    assert(!noAvp.avp2022Compliant);
    assert(noAvp.reason == "avp2022_missing_features");

    // 7. Sondagem real do host Linux (nao deve falhar nem vazar recursos, com ou sem GPU fisica).
    const auto hostCaps = detectSystemVulkanCapabilities();
    const std::string hostJson = serializeCapabilitiesJson(hostCaps);
    assert(hostCaps.abiVersion == refsim::kAbiVersion);
    assert(hostJson.front() == '{' && hostJson.back() == '}');

    std::cout << "[OK] Todos os testes C++20 de vk_capabilities passaram. Host probe reason="
              << hostCaps.reason << "\n";
    return 0;
}
