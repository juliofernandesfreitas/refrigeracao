#pragma once

#include <cstdint>
#include <string>
#include <vulkan/vulkan.h>

namespace refsim::vk {

/**
 * Tabela minima de ponteiros de funcao Vulkan resolvida dinamicamente via dlopen/vkGetInstanceProcAddr.
 * Evita linkagem direta (-lvulkan) para garantir carregamento seguro desde minSdk 24 (REV-01)
 * e permitir injecao deterministica em testes unitarios C++20 no host Linux.
 */
struct VulkanLoaderTable {
    bool loaderOpened = false;
    PFN_vkGetInstanceProcAddr getInstanceProcAddr = nullptr;
    PFN_vkEnumerateInstanceVersion enumerateInstanceVersion = nullptr;
    PFN_vkEnumerateInstanceExtensionProperties enumerateInstanceExtensionProperties = nullptr;
    PFN_vkCreateInstance createInstance = nullptr;

    // Resolvidas apos vkCreateInstance (ou injetadas em testes):
    PFN_vkDestroyInstance destroyInstance = nullptr;
    PFN_vkEnumeratePhysicalDevices enumeratePhysicalDevices = nullptr;
    PFN_vkGetPhysicalDeviceProperties getPhysicalDeviceProperties = nullptr;
    PFN_vkGetPhysicalDeviceFeatures getPhysicalDeviceFeatures = nullptr;
    PFN_vkGetPhysicalDeviceMemoryProperties getPhysicalDeviceMemoryProperties = nullptr;
    PFN_vkGetPhysicalDeviceQueueFamilyProperties getPhysicalDeviceQueueFamilyProperties = nullptr;
    PFN_vkEnumerateDeviceExtensionProperties enumerateDeviceExtensionProperties = nullptr;
    PFN_vkGetPhysicalDeviceFeatures2 getPhysicalDeviceFeatures2 = nullptr;
    PFN_vkGetPhysicalDeviceProperties2 getPhysicalDeviceProperties2 = nullptr;
};

/** Resultado completo e autocontido da sondagem inicial de capacidades Vulkan e ADPF. */
struct VulkanCapabilities {
    std::uint32_t abiVersion = 1U;
    std::string stage = "V0.1-parte3-recuperacao";

    bool nativeLoaded = true;
    bool vulkanLoaderAvailable = false;
    bool supported = false;
    bool avp2022Compliant = false;
    bool blocklisted = false;
    bool softwareGpu = false;
    bool rendererReady = false;  // O simulador segue no Canvas 2D; a Parte 2 so tem a PoC de laboratorio.

    std::string fallback = "canvas2d";
    std::string reason = "uninitialized";
    int tierRecommended = 0;

    std::uint32_t instanceApiVersionRaw = 0U;
    std::string instanceApiVersion = "0.0.0";
    std::uint32_t deviceApiVersionRaw = 0U;
    std::string deviceApiVersion = "0.0.0";

    std::uint32_t vendorId = 0U;
    std::uint32_t deviceId = 0U;
    std::uint32_t driverVersionRaw = 0U;
    std::string driverVersionDecoded = "0.0.0";
    std::string deviceName;
    std::string deviceType = "unknown";
    std::uint32_t physicalDeviceCount = 0U;

    // Filas e extensoes criticas
    bool hasSurfaceExtension = false;
    bool hasAndroidSurfaceExtension = false;
    bool hasSwapchainExtension = false;
    bool hasRenderPass2 = false;
    bool hasSynchronization2 = false;
    bool hasPresentTiming = false;
    bool hasGraphicsQueue = false;
    bool hasComputeQueue = false;
    bool hasDedicatedTransferQueue = false;

    // Features e limites de hardware
    bool hasShaderInt16 = false;
    bool hasShaderFloat16 = false;
    bool hasSamplerAnisotropy = false;
    std::uint32_t maxImageDimension2D = 0U;
    std::uint32_t maxComputeWorkGroupInvocations = 0U;
    std::uint32_t maxComputeSharedMemoryBytes = 0U;
    std::uint64_t deviceLocalMemoryMb = 0ULL;

    // Sonda segura de simbolos ADPF via dlsym (REV-01: compatibilidade minSdk 24)
    int androidApiLevel = 0;
    bool adpfThermalAvailable = false;
    bool adpfPerformanceHintAvailable = false;
};

/** Formata versao packed do Vulkan (VK_MAKE_API_VERSION) como "major.minor.patch". */
std::string formatVulkanVersion(std::uint32_t rawVersion);

/** Decodifica driverVersion por vendor (Qualcomm/ARM/padrao Vulkan). */
std::string formatDriverVersion(std::uint32_t vendorId, std::uint32_t rawDriverVersion);

/** Verifica se a combinacao vendor/dispositivo/driver consta na blocklist preventiva. */
bool isDriverBlocklisted(
    std::uint32_t vendorId,
    std::uint32_t deviceId,
    std::uint32_t driverVersionRaw,
    std::uint32_t deviceApiVersionRaw,
    const std::string& deviceName,
    int androidApiLevel,
    std::string* outBlockReason = nullptr);

/** Executa a sondagem usando uma tabela de funcoes Vulkan ja fornecida (usado tambem em testes). */
VulkanCapabilities probeWithTable(
    VulkanLoaderTable& table,
    bool requireAndroidSurface,
    int androidApiLevel,
    bool adpfThermalAvailable,
    bool adpfPerformanceHintAvailable);

/** Executa a sondagem real no dispositivo carregando libvulkan.so (e libandroid.so) via dlopen/dlsym. */
VulkanCapabilities detectSystemVulkanCapabilities();

/** Serializa o resultado em JSON UTF-8 valido e deterministico, sem dependencias externas. */
std::string serializeCapabilitiesJson(const VulkanCapabilities& caps);

}  // namespace refsim::vk
