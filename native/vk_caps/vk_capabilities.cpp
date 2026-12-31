#include "vk_capabilities.hpp"

#include "refrigeracao/abi_version.hpp"

#include <algorithm>
#include <cctype>
#include <cstring>
#include <dlfcn.h>
#include <sstream>
#include <vector>

#if defined(__ANDROID__)
#include <android/api-level.h>
#endif

namespace refsim::vk {

namespace {

constexpr std::uint32_t kVendorQualcomm = 0x5143U;
constexpr std::uint32_t kVendorArm = 0x13B5U;
constexpr const char* kExtSurface = "VK_KHR_surface";
constexpr const char* kExtAndroidSurface = "VK_KHR_android_surface";
constexpr const char* kExtSwapchain = "VK_KHR_swapchain";
constexpr const char* kExtCreateRenderPass2 = "VK_KHR_create_renderpass2";
constexpr const char* kExtSynchronization2 = "VK_KHR_synchronization2";
constexpr const char* kExtPresentTiming = "VK_EXT_present_timing";
constexpr const char* kExtGoogleDisplayTiming = "VK_GOOGLE_display_timing";
constexpr const char* kExtShaderFloat16Int8 = "VK_KHR_shader_float16_int8";

class ScopedDlHandle {
public:
    explicit ScopedDlHandle(void* handle) noexcept : handle_(handle) {}
    ~ScopedDlHandle() {
        if (handle_ != nullptr) {
            dlclose(handle_);
        }
    }
    ScopedDlHandle(const ScopedDlHandle&) = delete;
    ScopedDlHandle& operator=(const ScopedDlHandle&) = delete;

    [[nodiscard]] void* get() const noexcept { return handle_; }
    [[nodiscard]] explicit operator bool() const noexcept { return handle_ != nullptr; }

private:
    void* handle_ = nullptr;
};

class ScopedVkInstance {
public:
    ScopedVkInstance(VkInstance instance, PFN_vkDestroyInstance destroyFn) noexcept
        : instance_(instance), destroyFn_(destroyFn) {}
    ~ScopedVkInstance() {
        if (instance_ != VK_NULL_HANDLE && destroyFn_ != nullptr) {
            destroyFn_(instance_, nullptr);
        }
    }
    ScopedVkInstance(const ScopedVkInstance&) = delete;
    ScopedVkInstance& operator=(const ScopedVkInstance&) = delete;

    [[nodiscard]] VkInstance get() const noexcept { return instance_; }

private:
    VkInstance instance_ = VK_NULL_HANDLE;
    PFN_vkDestroyInstance destroyFn_ = nullptr;
};

std::string toLowerAscii(std::string s) {
    std::transform(s.begin(), s.end(), s.begin(), [](unsigned char c) {
        return static_cast<char>(std::tolower(c));
    });
    return s;
}

std::string deviceTypeToString(VkPhysicalDeviceType type) {
    switch (type) {
        case VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU:
            return "integrated_gpu";
        case VK_PHYSICAL_DEVICE_TYPE_DISCRETE_GPU:
            return "discrete_gpu";
        case VK_PHYSICAL_DEVICE_TYPE_VIRTUAL_GPU:
            return "virtual_gpu";
        case VK_PHYSICAL_DEVICE_TYPE_CPU:
            return "cpu";
        default:
            return "other";
    }
}

bool isSoftwareDevice(VkPhysicalDeviceType type, const std::string& name) {
    if (type == VK_PHYSICAL_DEVICE_TYPE_CPU) {
        return true;
    }
    const std::string lower = toLowerAscii(name);
    return lower.find("swiftshader") != std::string::npos ||
           lower.find("llvmpipe") != std::string::npos ||
           lower.find("lavapipe") != std::string::npos ||
           lower.find("software") != std::string::npos;
}

int scorePhysicalDevice(const VkPhysicalDeviceProperties& props) {
    if (isSoftwareDevice(props.deviceType, props.deviceName)) {
        return -100;
    }
    int score = 0;
    if (props.deviceType == VK_PHYSICAL_DEVICE_TYPE_DISCRETE_GPU) {
        score += 1000;
    } else if (props.deviceType == VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU) {
        score += 800;
    } else if (props.deviceType == VK_PHYSICAL_DEVICE_TYPE_VIRTUAL_GPU) {
        score += 300;
    } else {
        score += 100;
    }
    score += static_cast<int>(VK_API_VERSION_MAJOR(props.apiVersion)) * 100;
    score += static_cast<int>(VK_API_VERSION_MINOR(props.apiVersion)) * 10;
    return score;
}

bool hasExtension(const std::vector<VkExtensionProperties>& list, const char* target) {
    return std::any_of(list.begin(), list.end(), [target](const VkExtensionProperties& ext) {
        return std::strncmp(ext.extensionName, target, VK_MAX_EXTENSION_NAME_SIZE) == 0;
    });
}

std::string escapeJson(const std::string& input) {
    std::ostringstream out;
    for (unsigned char c : input) {
        switch (c) {
            case '"':
                out << "\\\"";
                break;
            case '\\':
                out << "\\\\";
                break;
            case '\b':
                out << "\\b";
                break;
            case '\f':
                out << "\\f";
                break;
            case '\n':
                out << "\\n";
                break;
            case '\r':
                out << "\\r";
                break;
            case '\t':
                out << "\\t";
                break;
            default:
                if (c < 0x20U) {
                    out << ' ';
                } else {
                    out << static_cast<char>(c);
                }
                break;
        }
    }
    return out.str();
}

void resolveInstanceFunctions(VulkanLoaderTable& table, VkInstance instance) {
    if (table.getInstanceProcAddr == nullptr || instance == VK_NULL_HANDLE) {
        return;
    }
    auto load = [&](const char* name) {
        return table.getInstanceProcAddr(instance, name);
    };
    if (table.destroyInstance == nullptr) {
        table.destroyInstance = reinterpret_cast<PFN_vkDestroyInstance>(load("vkDestroyInstance"));
    }
    if (table.enumeratePhysicalDevices == nullptr) {
        table.enumeratePhysicalDevices =
            reinterpret_cast<PFN_vkEnumeratePhysicalDevices>(load("vkEnumeratePhysicalDevices"));
    }
    if (table.getPhysicalDeviceProperties == nullptr) {
        table.getPhysicalDeviceProperties = reinterpret_cast<PFN_vkGetPhysicalDeviceProperties>(
            load("vkGetPhysicalDeviceProperties"));
    }
    if (table.getPhysicalDeviceFeatures == nullptr) {
        table.getPhysicalDeviceFeatures =
            reinterpret_cast<PFN_vkGetPhysicalDeviceFeatures>(load("vkGetPhysicalDeviceFeatures"));
    }
    if (table.getPhysicalDeviceMemoryProperties == nullptr) {
        table.getPhysicalDeviceMemoryProperties =
            reinterpret_cast<PFN_vkGetPhysicalDeviceMemoryProperties>(
                load("vkGetPhysicalDeviceMemoryProperties"));
    }
    if (table.getPhysicalDeviceQueueFamilyProperties == nullptr) {
        table.getPhysicalDeviceQueueFamilyProperties =
            reinterpret_cast<PFN_vkGetPhysicalDeviceQueueFamilyProperties>(
                load("vkGetPhysicalDeviceQueueFamilyProperties"));
    }
    if (table.enumerateDeviceExtensionProperties == nullptr) {
        table.enumerateDeviceExtensionProperties =
            reinterpret_cast<PFN_vkEnumerateDeviceExtensionProperties>(
                load("vkEnumerateDeviceExtensionProperties"));
    }
    if (table.getPhysicalDeviceFeatures2 == nullptr) {
        table.getPhysicalDeviceFeatures2 = reinterpret_cast<PFN_vkGetPhysicalDeviceFeatures2>(
            load("vkGetPhysicalDeviceFeatures2"));
        if (table.getPhysicalDeviceFeatures2 == nullptr) {
            table.getPhysicalDeviceFeatures2 = reinterpret_cast<PFN_vkGetPhysicalDeviceFeatures2>(
                load("vkGetPhysicalDeviceFeatures2KHR"));
        }
    }
    if (table.getPhysicalDeviceProperties2 == nullptr) {
        table.getPhysicalDeviceProperties2 = reinterpret_cast<PFN_vkGetPhysicalDeviceProperties2>(
            load("vkGetPhysicalDeviceProperties2"));
        if (table.getPhysicalDeviceProperties2 == nullptr) {
            table.getPhysicalDeviceProperties2 =
                reinterpret_cast<PFN_vkGetPhysicalDeviceProperties2>(
                    load("vkGetPhysicalDeviceProperties2KHR"));
        }
    }
}

}  // namespace

std::string formatVulkanVersion(std::uint32_t rawVersion) {
    if (rawVersion == 0U) {
        return "0.0.0";
    }
    std::ostringstream os;
    os << VK_API_VERSION_MAJOR(rawVersion) << '.'
       << VK_API_VERSION_MINOR(rawVersion) << '.'
       << VK_API_VERSION_PATCH(rawVersion);
    return os.str();
}

std::string formatDriverVersion(std::uint32_t vendorId, std::uint32_t rawDriverVersion) {
    if (rawDriverVersion == 0U) {
        return "0.0.0";
    }
    // Qualcomm Adreno e ARM Mali usam codificacao VK_MAKE_VERSION, com 10 bits no primeiro numero: o 512 da
    // Qualcomm vira 0 com VK_API_VERSION_MAJOR, que reserva 3 desses bits para a variante.
    (void)vendorId;
    std::ostringstream os;
    os << (rawDriverVersion >> 22U) << '.' << VK_API_VERSION_MINOR(rawDriverVersion) << '.'
       << VK_API_VERSION_PATCH(rawDriverVersion);
    return os.str();
}

bool isDriverBlocklisted(
    std::uint32_t vendorId,
    std::uint32_t deviceId,
    std::uint32_t driverVersionRaw,
    std::uint32_t deviceApiVersionRaw,
    const std::string& deviceName,
    int androidApiLevel,
    std::string* outBlockReason) {
    (void)deviceId;
    const std::string lowerName = toLowerAscii(deviceName);

    // 1. Drivers iniciais pre-Android 10 (API < 29) com Vulkan 1.0/1.1 inicial apresentavam falhas
    // severas de sincronizacao e swapchain em WebView + SurfaceView concorrentes.
    if (androidApiLevel > 0 && androidApiLevel < 29 &&
        deviceApiVersionRaw < VK_MAKE_API_VERSION(0, 1, 1, 0)) {
        if (outBlockReason != nullptr) {
            *outBlockReason = "driver_blocklisted_legacy_android_pre29";
        }
        return true;
    }

    // 2. Qualcomm Adreno serie 5xx em Android < 10 com revisao antiga (< 512.415).
    if (vendorId == kVendorQualcomm && lowerName.find("adreno") != std::string::npos &&
        lowerName.find(" 5") != std::string::npos && androidApiLevel > 0 && androidApiLevel < 29) {
        const std::uint32_t major = driverVersionRaw >> 22U;
        const std::uint32_t minor = VK_API_VERSION_MINOR(driverVersionRaw);
        if (major < 512U || (major == 512U && minor < 415U)) {
            if (outBlockReason != nullptr) {
                *outBlockReason = "driver_blocklisted_adreno5xx_old";
            }
            return true;
        }
    }

    // 3. ARM Mali-T7xx / Mali-T8xx (arquitetura Midgard pre-Bifrost): suporte Vulkan 1.0 incompleto.
    if (vendorId == kVendorArm &&
        (lowerName.find("mali-t7") != std::string::npos ||
         lowerName.find("mali-t8") != std::string::npos)) {
        if (outBlockReason != nullptr) {
            *outBlockReason = "driver_blocklisted_mali_midgard";
        }
        return true;
    }

    return false;
}

VulkanCapabilities probeWithTable(
    VulkanLoaderTable& table,
    bool requireAndroidSurface,
    int androidApiLevel,
    bool adpfThermalAvailable,
    bool adpfPerformanceHintAvailable) {
    VulkanCapabilities caps;
    caps.abiVersion = kAbiVersion;
    caps.stage = kNativeStage;
    caps.androidApiLevel = androidApiLevel;
    caps.adpfThermalAvailable = adpfThermalAvailable;
    caps.adpfPerformanceHintAvailable = adpfPerformanceHintAvailable;

    if (!table.loaderOpened ||
        (table.createInstance == nullptr && table.getInstanceProcAddr == nullptr)) {
        caps.vulkanLoaderAvailable = false;
        caps.supported = false;
        caps.reason = "vulkan_loader_unavailable";
        return caps;
    }
    caps.vulkanLoaderAvailable = true;

    if (table.getInstanceProcAddr != nullptr) {
        if (table.createInstance == nullptr) {
            table.createInstance = reinterpret_cast<PFN_vkCreateInstance>(
                table.getInstanceProcAddr(VK_NULL_HANDLE, "vkCreateInstance"));
        }
        if (table.enumerateInstanceExtensionProperties == nullptr) {
            table.enumerateInstanceExtensionProperties =
                reinterpret_cast<PFN_vkEnumerateInstanceExtensionProperties>(
                    table.getInstanceProcAddr(
                        VK_NULL_HANDLE, "vkEnumerateInstanceExtensionProperties"));
        }
        if (table.enumerateInstanceVersion == nullptr) {
            table.enumerateInstanceVersion = reinterpret_cast<PFN_vkEnumerateInstanceVersion>(
                table.getInstanceProcAddr(VK_NULL_HANDLE, "vkEnumerateInstanceVersion"));
        }
    }

    if (table.createInstance == nullptr || table.enumerateInstanceExtensionProperties == nullptr) {
        caps.supported = false;
        caps.reason = "vulkan_entry_points_missing";
        return caps;
    }

    // Versao do loader Vulkan (se vkEnumerateInstanceVersion for nulo, o loader eh Vulkan 1.0).
    std::uint32_t instanceVersion = VK_MAKE_API_VERSION(0, 1, 0, 0);
    if (table.enumerateInstanceVersion != nullptr) {
        if (table.enumerateInstanceVersion(&instanceVersion) != VK_SUCCESS) {
            instanceVersion = VK_MAKE_API_VERSION(0, 1, 0, 0);
        }
    }
    caps.instanceApiVersionRaw = instanceVersion;
    caps.instanceApiVersion = formatVulkanVersion(instanceVersion);

    if (instanceVersion < VK_MAKE_API_VERSION(0, 1, 1, 0)) {
        caps.supported = false;
        caps.reason = "vulkan_1_0_only";
        return caps;
    }

    // Extensoes de instancia
    std::uint32_t instExtCount = 0U;
    if (table.enumerateInstanceExtensionProperties(nullptr, &instExtCount, nullptr) == VK_SUCCESS &&
        instExtCount > 0U) {
        std::vector<VkExtensionProperties> instExts(instExtCount);
        if (table.enumerateInstanceExtensionProperties(nullptr, &instExtCount, instExts.data()) ==
            VK_SUCCESS) {
            caps.hasSurfaceExtension = hasExtension(instExts, kExtSurface);
            caps.hasAndroidSurfaceExtension = hasExtension(instExts, kExtAndroidSurface);
        }
    }

    if (!caps.hasSurfaceExtension || (requireAndroidSurface && !caps.hasAndroidSurfaceExtension)) {
        caps.supported = false;
        caps.reason = "missing_surface_extension";
        return caps;
    }

    // Criacao de VkInstance leve apenas para sondagem de VkPhysicalDevice (zero Validation Layers em prod).
    VkApplicationInfo appInfo{};
    appInfo.sType = VK_STRUCTURE_TYPE_APPLICATION_INFO;
    appInfo.pApplicationName = "RefrigeracaoVulkanProbe";
    appInfo.applicationVersion = VK_MAKE_API_VERSION(0, 0, 1, 0);
    appInfo.pEngineName = "RefrigeracaoNative";
    appInfo.engineVersion = VK_MAKE_API_VERSION(0, 0, 1, 0);
    appInfo.apiVersion = std::min(instanceVersion, VK_MAKE_API_VERSION(0, 1, 3, 0));

    VkInstanceCreateInfo createInfo{};
    createInfo.sType = VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO;
    createInfo.pApplicationInfo = &appInfo;

    VkInstance rawInstance = VK_NULL_HANDLE;
    const VkResult createRes = table.createInstance(&createInfo, nullptr, &rawInstance);
    if (createRes != VK_SUCCESS || rawInstance == VK_NULL_HANDLE) {
        caps.supported = false;
        caps.reason = (createRes == VK_ERROR_INCOMPATIBLE_DRIVER)
                          ? "incompatible_vulkan_driver"
                          : "vk_instance_creation_failed";
        return caps;
    }

    resolveInstanceFunctions(table, rawInstance);
    ScopedVkInstance scopedInstance(rawInstance, table.destroyInstance);

    if (table.enumeratePhysicalDevices == nullptr ||
        table.getPhysicalDeviceProperties == nullptr ||
        table.getPhysicalDeviceFeatures == nullptr ||
        table.getPhysicalDeviceMemoryProperties == nullptr ||
        table.getPhysicalDeviceQueueFamilyProperties == nullptr ||
        table.enumerateDeviceExtensionProperties == nullptr) {
        caps.supported = false;
        caps.reason = "vulkan_instance_functions_missing";
        return caps;
    }

    std::uint32_t gpuCount = 0U;
    VkResult enumRes = table.enumeratePhysicalDevices(scopedInstance.get(), &gpuCount, nullptr);
    if (enumRes != VK_SUCCESS || gpuCount == 0U) {
        caps.supported = false;
        caps.reason = "no_physical_device";
        return caps;
    }
    caps.physicalDeviceCount = gpuCount;

    std::vector<VkPhysicalDevice> devices(gpuCount);
    enumRes = table.enumeratePhysicalDevices(scopedInstance.get(), &gpuCount, devices.data());
    if (enumRes != VK_SUCCESS || devices.empty()) {
        caps.supported = false;
        caps.reason = "physical_device_enumeration_failed";
        return caps;
    }

    // Seleciona a melhor GPU fisica (despriorizando rasterizadores por software).
    VkPhysicalDevice chosenDevice = devices[0];
    VkPhysicalDeviceProperties chosenProps{};
    table.getPhysicalDeviceProperties(chosenDevice, &chosenProps);
    int bestScore = scorePhysicalDevice(chosenProps);

    for (std::size_t i = 1; i < devices.size(); ++i) {
        VkPhysicalDeviceProperties candidateProps{};
        table.getPhysicalDeviceProperties(devices[i], &candidateProps);
        const int candidateScore = scorePhysicalDevice(candidateProps);
        if (candidateScore > bestScore) {
            bestScore = candidateScore;
            chosenDevice = devices[i];
            chosenProps = candidateProps;
        }
    }

    caps.deviceApiVersionRaw = chosenProps.apiVersion;
    caps.deviceApiVersion = formatVulkanVersion(chosenProps.apiVersion);
    caps.vendorId = chosenProps.vendorID;
    caps.deviceId = chosenProps.deviceID;
    caps.driverVersionRaw = chosenProps.driverVersion;
    caps.driverVersionDecoded =
        formatDriverVersion(chosenProps.vendorID, chosenProps.driverVersion);
    caps.deviceName = chosenProps.deviceName;
    caps.deviceType = deviceTypeToString(chosenProps.deviceType);
    caps.softwareGpu = isSoftwareDevice(chosenProps.deviceType, caps.deviceName);
    caps.maxImageDimension2D = chosenProps.limits.maxImageDimension2D;
    caps.maxComputeWorkGroupInvocations = chosenProps.limits.maxComputeWorkGroupInvocations;
    caps.maxComputeSharedMemoryBytes = chosenProps.limits.maxComputeSharedMemorySize;

    // Memoria DEVICE_LOCAL total
    VkPhysicalDeviceMemoryProperties memProps{};
    table.getPhysicalDeviceMemoryProperties(chosenDevice, &memProps);
    std::uint64_t localBytes = 0ULL;
    for (std::uint32_t i = 0U; i < memProps.memoryHeapCount; ++i) {
        if ((memProps.memoryHeaps[i].flags & VK_MEMORY_HEAP_DEVICE_LOCAL_BIT) != 0U) {
            localBytes += memProps.memoryHeaps[i].size;
        }
    }
    caps.deviceLocalMemoryMb = localBytes / (1024ULL * 1024ULL);

    // Familias de filas
    std::uint32_t queueCount = 0U;
    table.getPhysicalDeviceQueueFamilyProperties(chosenDevice, &queueCount, nullptr);
    if (queueCount > 0U) {
        std::vector<VkQueueFamilyProperties> queues(queueCount);
        table.getPhysicalDeviceQueueFamilyProperties(chosenDevice, &queueCount, queues.data());
        for (const auto& q : queues) {
            if (q.queueCount == 0U) {
                continue;
            }
            const bool gfx = (q.queueFlags & VK_QUEUE_GRAPHICS_BIT) != 0U;
            const bool comp = (q.queueFlags & VK_QUEUE_COMPUTE_BIT) != 0U;
            const bool xfer = (q.queueFlags & VK_QUEUE_TRANSFER_BIT) != 0U;
            if (gfx) {
                caps.hasGraphicsQueue = true;
            }
            if (comp) {
                caps.hasComputeQueue = true;
            }
            if (xfer && !gfx && !comp) {
                caps.hasDedicatedTransferQueue = true;
            }
        }
    }

    // Extensoes do dispositivo
    std::uint32_t devExtCount = 0U;
    std::vector<VkExtensionProperties> devExts;
    if (table.enumerateDeviceExtensionProperties(chosenDevice, nullptr, &devExtCount, nullptr) ==
            VK_SUCCESS &&
        devExtCount > 0U) {
        devExts.resize(devExtCount);
        table.enumerateDeviceExtensionProperties(
            chosenDevice, nullptr, &devExtCount, devExts.data());
    }

    const bool isVk12OrNewer = chosenProps.apiVersion >= VK_MAKE_API_VERSION(0, 1, 2, 0);
    const bool isVk13OrNewer = chosenProps.apiVersion >= VK_MAKE_API_VERSION(0, 1, 3, 0);

    caps.hasSwapchainExtension = hasExtension(devExts, kExtSwapchain);
    caps.hasRenderPass2 = isVk12OrNewer || hasExtension(devExts, kExtCreateRenderPass2);
    caps.hasPresentTiming =
        hasExtension(devExts, kExtPresentTiming) || hasExtension(devExts, kExtGoogleDisplayTiming);

    const bool hasFloat16Ext = isVk12OrNewer || hasExtension(devExts, kExtShaderFloat16Int8);
    const bool hasSync2Ext = isVk13OrNewer || hasExtension(devExts, kExtSynchronization2);

    // Features core + encadeadas (shaderFloat16 e synchronization2)
    VkPhysicalDeviceFeatures coreFeatures{};
    if (table.getPhysicalDeviceFeatures2 != nullptr) {
        VkPhysicalDeviceSynchronization2Features sync2Feat{};
        sync2Feat.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_SYNCHRONIZATION_2_FEATURES;

        VkPhysicalDeviceShaderFloat16Int8Features fp16Feat{};
        fp16Feat.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_SHADER_FLOAT16_INT8_FEATURES;

        VkPhysicalDeviceFeatures2 feat2{};
        feat2.sType = VK_STRUCTURE_TYPE_PHYSICAL_DEVICE_FEATURES_2;
        void** tail = &feat2.pNext;
        if (hasFloat16Ext) {
            *tail = &fp16Feat;
            tail = &fp16Feat.pNext;
        }
        if (hasSync2Ext) {
            *tail = &sync2Feat;
            tail = &sync2Feat.pNext;
        }

        table.getPhysicalDeviceFeatures2(chosenDevice, &feat2);
        coreFeatures = feat2.features;
        caps.hasShaderFloat16 = hasFloat16Ext && (fp16Feat.shaderFloat16 == VK_TRUE);
        caps.hasSynchronization2 = hasSync2Ext && (sync2Feat.synchronization2 == VK_TRUE);
    } else {
        table.getPhysicalDeviceFeatures(chosenDevice, &coreFeatures);
        caps.hasSynchronization2 = isVk13OrNewer;
    }

    caps.hasShaderInt16 = (coreFeatures.shaderInt16 == VK_TRUE);
    caps.hasSamplerAnisotropy = (coreFeatures.samplerAnisotropy == VK_TRUE);

    // Avaliacao de elegibilidade, blocklist e conformidade AVP 2022
    if (caps.softwareGpu) {
        caps.supported = false;
        caps.reason = "software_rasterizer_rejected";
        return caps;
    }

    std::string blockReason;
    if (isDriverBlocklisted(
            caps.vendorId,
            caps.deviceId,
            caps.driverVersionRaw,
            caps.deviceApiVersionRaw,
            caps.deviceName,
            androidApiLevel,
            &blockReason)) {
        caps.blocklisted = true;
        caps.supported = false;
        caps.reason = blockReason;
        return caps;
    }

    if (caps.deviceApiVersionRaw < VK_MAKE_API_VERSION(0, 1, 1, 0)) {
        caps.supported = false;
        caps.reason = "device_vulkan_below_1_1";
        return caps;
    }

    if (!caps.hasSwapchainExtension || !caps.hasGraphicsQueue || !caps.hasComputeQueue) {
        caps.supported = false;
        caps.reason = "missing_swapchain_or_queues";
        return caps;
    }

    // Baseline AVP 2022 (Vulkan 1.1+, RenderPass2, shaderInt16, maxImageDimension2D >= 4096)
    caps.avp2022Compliant = caps.hasRenderPass2 && caps.hasShaderInt16 &&
                            (caps.maxImageDimension2D >= 4096U) &&
                            (caps.maxComputeWorkGroupInvocations >= 128U);

    if (!caps.avp2022Compliant) {
        caps.supported = false;
        caps.reason = "avp2022_missing_features";
        return caps;
    }

    // Dispositivo aprovado na deteccao Vulkan!
    caps.supported = true;
    caps.reason = "ok_vulkan_ready_canvas2d_active_v01_part1";

    // Recomendacao inicial de Tier (sujeita a calibracao termica em runtime via ADPF):
    // Tier 3: Vulkan 1.3+, FP16, Synchronization2 e >= 4 GB de memoria local/unificada (ex.: Adreno 830 / S25 Ultra).
    // Tier 2: Vulkan 1.2+ e >= 2 GB.
    // Tier 1: Baseline AVP 2022 minimo.
    if (isVk13OrNewer && caps.hasShaderFloat16 && caps.hasSynchronization2 &&
        caps.deviceLocalMemoryMb >= 4096ULL) {
        caps.tierRecommended = 3;
    } else if (isVk12OrNewer && caps.deviceLocalMemoryMb >= 2048ULL) {
        caps.tierRecommended = 2;
    } else {
        caps.tierRecommended = 1;
    }

    return caps;
}

VulkanCapabilities detectSystemVulkanCapabilities() {
    int apiLevel = 0;
    bool adpfThermal = false;
    bool adpfHint = false;

#if defined(__ANDROID__)
    apiLevel = android_get_device_api_level();
    // REV-01 / ADR-010: nunca linkar simbolos ADPF diretamente devido ao minSdk 24.
    if (apiLevel >= 30) {
        ScopedDlHandle androidLib(dlopen("libandroid.so", RTLD_NOW | RTLD_LOCAL));
        if (androidLib) {
            adpfThermal = (dlsym(androidLib.get(), "AThermal_acquireManager") != nullptr);
            if (apiLevel >= 33) {
                adpfHint = (dlsym(androidLib.get(), "APerformanceHint_getManager") != nullptr);
            }
        }
    }
    const char* loaderCandidates[] = {"libvulkan.so"};
    constexpr bool requireAndroidSurface = true;
#else
    const char* loaderCandidates[] = {"libvulkan.so.1", "libvulkan.so"};
    constexpr bool requireAndroidSurface = false;
#endif

    void* rawHandle = nullptr;
    for (const char* name : loaderCandidates) {
        rawHandle = dlopen(name, RTLD_NOW | RTLD_LOCAL);
        if (rawHandle != nullptr) {
            break;
        }
    }
    ScopedDlHandle vulkanLib(rawHandle);

    VulkanLoaderTable table{};
    if (vulkanLib) {
        table.loaderOpened = true;
        table.getInstanceProcAddr = reinterpret_cast<PFN_vkGetInstanceProcAddr>(
            dlsym(vulkanLib.get(), "vkGetInstanceProcAddr"));
    }

    return probeWithTable(table, requireAndroidSurface, apiLevel, adpfThermal, adpfHint);
}

std::string serializeCapabilitiesJson(const VulkanCapabilities& caps) {
    auto b = [](bool v) { return v ? "true" : "false"; };
    std::ostringstream out;
    out << '{'
        << "\"abiVersion\":" << caps.abiVersion << ','
        << "\"stage\":\"" << escapeJson(caps.stage) << "\","
        << "\"nativeLoaded\":" << b(caps.nativeLoaded) << ','
        << "\"vulkanLoaderAvailable\":" << b(caps.vulkanLoaderAvailable) << ','
        << "\"supported\":" << b(caps.supported) << ','
        << "\"avp2022Compliant\":" << b(caps.avp2022Compliant) << ','
        << "\"blocklisted\":" << b(caps.blocklisted) << ','
        << "\"softwareGpu\":" << b(caps.softwareGpu) << ','
        << "\"rendererReady\":" << b(caps.rendererReady) << ','
        << "\"fallback\":\"" << escapeJson(caps.fallback) << "\","
        << "\"reason\":\"" << escapeJson(caps.reason) << "\","
        << "\"tierRecommended\":" << caps.tierRecommended << ','
        << "\"instanceApiVersion\":\"" << escapeJson(caps.instanceApiVersion) << "\","
        << "\"deviceApiVersion\":\"" << escapeJson(caps.deviceApiVersion) << "\","
        << "\"vendorId\":" << caps.vendorId << ','
        << "\"deviceId\":" << caps.deviceId << ','
        << "\"driverVersionRaw\":" << caps.driverVersionRaw << ','
        << "\"driverVersion\":\"" << escapeJson(caps.driverVersionDecoded) << "\","
        << "\"deviceName\":\"" << escapeJson(caps.deviceName) << "\","
        << "\"deviceType\":\"" << escapeJson(caps.deviceType) << "\","
        << "\"physicalDeviceCount\":" << caps.physicalDeviceCount << ','
        << "\"hasSurfaceExtension\":" << b(caps.hasSurfaceExtension) << ','
        << "\"hasAndroidSurfaceExtension\":" << b(caps.hasAndroidSurfaceExtension) << ','
        << "\"hasSwapchainExtension\":" << b(caps.hasSwapchainExtension) << ','
        << "\"hasRenderPass2\":" << b(caps.hasRenderPass2) << ','
        << "\"hasSynchronization2\":" << b(caps.hasSynchronization2) << ','
        << "\"hasPresentTiming\":" << b(caps.hasPresentTiming) << ','
        << "\"hasGraphicsQueue\":" << b(caps.hasGraphicsQueue) << ','
        << "\"hasComputeQueue\":" << b(caps.hasComputeQueue) << ','
        << "\"hasDedicatedTransferQueue\":" << b(caps.hasDedicatedTransferQueue) << ','
        << "\"hasShaderInt16\":" << b(caps.hasShaderInt16) << ','
        << "\"hasShaderFloat16\":" << b(caps.hasShaderFloat16) << ','
        << "\"hasSamplerAnisotropy\":" << b(caps.hasSamplerAnisotropy) << ','
        << "\"maxImageDimension2D\":" << caps.maxImageDimension2D << ','
        << "\"maxComputeWorkGroupInvocations\":" << caps.maxComputeWorkGroupInvocations << ','
        << "\"maxComputeSharedMemoryBytes\":" << caps.maxComputeSharedMemoryBytes << ','
        << "\"deviceLocalMemoryMb\":" << caps.deviceLocalMemoryMb << ','
        << "\"androidApiLevel\":" << caps.androidApiLevel << ','
        << "\"adpfThermalAvailable\":" << b(caps.adpfThermalAvailable) << ','
        << "\"adpfPerformanceHintAvailable\":" << b(caps.adpfPerformanceHintAvailable)
        << '}';
    return out.str();
}

}  // namespace refsim::vk
