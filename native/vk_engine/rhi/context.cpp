#include "rhi/context.hpp"

#include <cstring>
#ifdef __ANDROID__
#include <android/log.h>
#else
#include <cstdio>
#endif

namespace refsim::rhi {
namespace {

VKAPI_ATTR VkBool32 VKAPI_CALL onValidation(VkDebugUtilsMessageSeverityFlagBitsEXT,
                                            VkDebugUtilsMessageTypeFlagsEXT,
                                            const VkDebugUtilsMessengerCallbackDataEXT* data, void* user) {
#ifdef __ANDROID__
    __android_log_print(ANDROID_LOG_WARN, "refsim-vk", "%s", data->pMessage);
#else
    std::fprintf(stderr, "[validacao] %s\n", data->pMessage);
#endif
    if (user != nullptr) static_cast<std::atomic<std::uint32_t>*>(user)->fetch_add(1);
    return VK_FALSE;
}

bool hasLayer(const char* name) {
    std::uint32_t count = 0;
    vkEnumerateInstanceLayerProperties(&count, nullptr);
    std::vector<VkLayerProperties> layers(count);
    vkEnumerateInstanceLayerProperties(&count, layers.data());
    for (const auto& layer : layers) {
        if (std::strcmp(layer.layerName, name) == 0) return true;
    }
    return false;
}

bool hasExtension(VkPhysicalDevice device, const char* name) {
    std::uint32_t count = 0;
    vkEnumerateDeviceExtensionProperties(device, nullptr, &count, nullptr);
    std::vector<VkExtensionProperties> extensions(count);
    vkEnumerateDeviceExtensionProperties(device, nullptr, &count, extensions.data());
    for (const auto& extension : extensions) {
        if (std::strcmp(extension.extensionName, name) == 0) return true;
    }
    return false;
}

}  // namespace

std::unique_ptr<Context> Context::create(const ContextConfig& config, std::string& error) {
    if (config.loader != nullptr) {
        volkInitializeCustom(config.loader);
    } else if (volkInitialize() != VK_SUCCESS) {
        error = "vulkan_loader_unavailable";
        return nullptr;
    }
    if (vkEnumerateInstanceVersion == nullptr || volkGetInstanceVersion() < VK_API_VERSION_1_1) {
        error = "instance_vulkan_below_1_1";
        return nullptr;
    }

    std::unique_ptr<Context> context(new Context());
    context->validation_ = config.enableValidation && hasLayer("VK_LAYER_KHRONOS_validation");

    std::vector<const char*> extensions = config.instanceExtensions;
    const char* layer = "VK_LAYER_KHRONOS_validation";
    VkDebugUtilsMessengerCreateInfoEXT debug{VK_STRUCTURE_TYPE_DEBUG_UTILS_MESSENGER_CREATE_INFO_EXT};
    debug.messageSeverity =
        VK_DEBUG_UTILS_MESSAGE_SEVERITY_WARNING_BIT_EXT | VK_DEBUG_UTILS_MESSAGE_SEVERITY_ERROR_BIT_EXT;
    debug.messageType = VK_DEBUG_UTILS_MESSAGE_TYPE_VALIDATION_BIT_EXT;
    debug.pfnUserCallback = onValidation;
    debug.pUserData = config.validationMessages;
    if (context->validation_) extensions.push_back(VK_EXT_DEBUG_UTILS_EXTENSION_NAME);

    VkApplicationInfo app{VK_STRUCTURE_TYPE_APPLICATION_INFO};
    app.pApplicationName = "refrigeracao-simulador";
    app.apiVersion = VK_API_VERSION_1_1;

    VkInstanceCreateInfo info{VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO};
    info.pApplicationInfo = &app;
    info.enabledExtensionCount = static_cast<std::uint32_t>(extensions.size());
    info.ppEnabledExtensionNames = extensions.data();
    if (context->validation_) {
        info.enabledLayerCount = 1;
        info.ppEnabledLayerNames = &layer;
        info.pNext = &debug;
    }
    if (vkCreateInstance(&info, nullptr, &context->instance_) != VK_SUCCESS) {
        error = "instance_creation_failed";
        return nullptr;
    }
    volkLoadInstance(context->instance_);
    if (context->validation_) {
        vkCreateDebugUtilsMessengerEXT(context->instance_, &debug, nullptr, &context->messenger_);
    }
    return context;
}

bool Context::initDevice(VkSurfaceKHR surface, std::string& error) {
    if (device_ != VK_NULL_HANDLE) {
        if (surface == VK_NULL_HANDLE) return true;
        VkBool32 supported = VK_FALSE;
        vkGetPhysicalDeviceSurfaceSupportKHR(physical_, queueFamily_, surface, &supported);
        if (supported != VK_TRUE) error = "surface_not_supported";
        return supported == VK_TRUE;
    }

    std::uint32_t count = 0;
    vkEnumeratePhysicalDevices(instance_, &count, nullptr);
    std::vector<VkPhysicalDevice> devices(count);
    vkEnumeratePhysicalDevices(instance_, &count, devices.data());

    for (VkPhysicalDevice device : devices) {
        VkPhysicalDeviceProperties properties{};
        vkGetPhysicalDeviceProperties(device, &properties);
        if (properties.apiVersion < VK_API_VERSION_1_1) continue;
        if (surface != VK_NULL_HANDLE && !hasExtension(device, VK_KHR_SWAPCHAIN_EXTENSION_NAME)) continue;

        std::uint32_t familyCount = 0;
        vkGetPhysicalDeviceQueueFamilyProperties(device, &familyCount, nullptr);
        std::vector<VkQueueFamilyProperties> families(familyCount);
        vkGetPhysicalDeviceQueueFamilyProperties(device, &familyCount, families.data());
        for (std::uint32_t i = 0; i < familyCount; ++i) {
            constexpr VkQueueFlags kNeeded = VK_QUEUE_GRAPHICS_BIT | VK_QUEUE_COMPUTE_BIT;
            if ((families[i].queueFlags & kNeeded) != kNeeded) continue;
            if (surface != VK_NULL_HANDLE) {
                VkBool32 present = VK_FALSE;
                vkGetPhysicalDeviceSurfaceSupportKHR(device, i, surface, &present);
                if (present != VK_TRUE) continue;
            }
            physical_ = device;
            queueFamily_ = i;
            timestampBits_ = families[i].timestampValidBits;
            properties_ = properties;
            break;
        }
        if (physical_ != VK_NULL_HANDLE) break;
    }
    if (physical_ == VK_NULL_HANDLE) {
        error = "no_suitable_gpu";
        return false;
    }

    const float priority = 1.0F;
    VkDeviceQueueCreateInfo queue{VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO};
    queue.queueFamilyIndex = queueFamily_;
    queue.queueCount = 1;
    queue.pQueuePriorities = &priority;

    const char* swapchain = VK_KHR_SWAPCHAIN_EXTENSION_NAME;
    VkDeviceCreateInfo info{VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO};
    info.queueCreateInfoCount = 1;
    info.pQueueCreateInfos = &queue;
    if (surface != VK_NULL_HANDLE) {
        info.enabledExtensionCount = 1;
        info.ppEnabledExtensionNames = &swapchain;
    }
    if (note(vkCreateDevice(physical_, &info, nullptr, &device_)) != VK_SUCCESS) {
        error = "device_creation_failed";
        physical_ = VK_NULL_HANDLE;
        return false;
    }
    volkLoadDevice(device_);
    vkGetDeviceQueue(device_, queueFamily_, 0, &queue_);

    VmaVulkanFunctions functions{};
    functions.vkGetInstanceProcAddr = vkGetInstanceProcAddr;
    functions.vkGetDeviceProcAddr = vkGetDeviceProcAddr;
    VmaAllocatorCreateInfo allocator{};
    allocator.physicalDevice = physical_;
    allocator.device = device_;
    allocator.instance = instance_;
    allocator.vulkanApiVersion = VK_API_VERSION_1_1;
    allocator.pVulkanFunctions = &functions;
    VkCommandPoolCreateInfo pool{VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO};
    pool.flags = VK_COMMAND_POOL_CREATE_TRANSIENT_BIT;
    pool.queueFamilyIndex = queueFamily_;
    if (vmaCreateAllocator(&allocator, &allocator_) != VK_SUCCESS ||
        vkCreateCommandPool(device_, &pool, nullptr, &oncePool_) != VK_SUCCESS) {
        error = "allocator_creation_failed";
        return false;
    }
    return true;
}

bool Context::submitOnce(const std::function<void(VkCommandBuffer)>& record) {
    VkCommandBufferAllocateInfo allocate{VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO};
    allocate.commandPool = oncePool_;
    allocate.level = VK_COMMAND_BUFFER_LEVEL_PRIMARY;
    allocate.commandBufferCount = 1;
    VkCommandBuffer cmd = VK_NULL_HANDLE;
    if (vkAllocateCommandBuffers(device_, &allocate, &cmd) != VK_SUCCESS) return false;

    VkCommandBufferBeginInfo begin{VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};
    begin.flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT;
    VkFenceCreateInfo fenceInfo{VK_STRUCTURE_TYPE_FENCE_CREATE_INFO};
    VkFence fence = VK_NULL_HANDLE;
    bool ok = vkBeginCommandBuffer(cmd, &begin) == VK_SUCCESS;
    if (ok) {
        record(cmd);
        VkSubmitInfo submit{VK_STRUCTURE_TYPE_SUBMIT_INFO};
        submit.commandBufferCount = 1;
        submit.pCommandBuffers = &cmd;
        ok = vkEndCommandBuffer(cmd) == VK_SUCCESS && vkCreateFence(device_, &fenceInfo, nullptr, &fence) == VK_SUCCESS &&
             note(vkQueueSubmit(queue_, 1, &submit, fence)) == VK_SUCCESS &&
             note(vkWaitForFences(device_, 1, &fence, VK_TRUE, UINT64_MAX)) == VK_SUCCESS;
    }
    if (!ok) {  // o envio pode ter ido e a espera falhado: nada pode ser destruido em uso
        busy_ = true;
        waitIdle();
    }
    if (fence != VK_NULL_HANDLE) vkDestroyFence(device_, fence, nullptr);
    vkFreeCommandBuffers(device_, oncePool_, 1, &cmd);
    return ok;
}

void Context::waitIdle() {
    if (device_ == VK_NULL_HANDLE || !busy_) return;
    note(vkDeviceWaitIdle(device_));
    busy_ = false;
}

Context::~Context() {
    if (device_ != VK_NULL_HANDLE) {
        waitIdle();
        if (oncePool_ != VK_NULL_HANDLE) vkDestroyCommandPool(device_, oncePool_, nullptr);
        if (allocator_ != VK_NULL_HANDLE) vmaDestroyAllocator(allocator_);
        vkDestroyDevice(device_, nullptr);
    }
    if (messenger_ != VK_NULL_HANDLE) vkDestroyDebugUtilsMessengerEXT(instance_, messenger_, nullptr);
    if (instance_ != VK_NULL_HANDLE) vkDestroyInstance(instance_, nullptr);
}

}  // namespace refsim::rhi
