#pragma once

// Instancia, dispositivo, fila e alocador (VMA). Carregamento dinamico por volk: nenhuma ligacao com libvulkan.
#include <volk.h>

#include <atomic>
#include <cstdint>
#include <functional>
#include <memory>
#include <string>
#include <vector>
#include <vk_mem_alloc.h>

namespace refsim::rhi {

struct ContextConfig {
    bool enableValidation = false;                           // Validation Layers, quando instaladas (builds de depuracao)
    std::atomic<std::uint32_t>* validationMessages = nullptr;  // conta avisos e erros das camadas
    std::vector<const char*> instanceExtensions;             // extensoes de superficie da plataforma
    PFN_vkGetInstanceProcAddr loader = nullptr;              // nulo: volk abre a libvulkan do sistema
};

class Context {
public:
    static std::unique_ptr<Context> create(const ContextConfig& config, std::string& error);
    ~Context();
    Context(const Context&) = delete;
    Context& operator=(const Context&) = delete;

    /** Escolhe a GPU e cria o dispositivo. Com superficie, exige apresentacao e VK_KHR_swapchain. */
    bool initDevice(VkSurfaceKHR surface, std::string& error);

    /** Grava, submete e espera um comando avulso (uploads e testes). */
    bool submitOnce(const std::function<void(VkCommandBuffer)>& record);
    void waitIdle();

    [[nodiscard]] VkInstance instance() const { return instance_; }
    [[nodiscard]] VkPhysicalDevice physical() const { return physical_; }
    [[nodiscard]] VkDevice device() const { return device_; }
    [[nodiscard]] VkQueue queue() const { return queue_; }
    [[nodiscard]] std::uint32_t queueFamily() const { return queueFamily_; }
    [[nodiscard]] VmaAllocator allocator() const { return allocator_; }
    [[nodiscard]] const VkPhysicalDeviceProperties& properties() const { return properties_; }
    [[nodiscard]] bool validationEnabled() const { return validation_; }

private:
    Context() = default;

    VkInstance instance_ = VK_NULL_HANDLE;
    VkDebugUtilsMessengerEXT messenger_ = VK_NULL_HANDLE;
    VkPhysicalDevice physical_ = VK_NULL_HANDLE;
    VkPhysicalDeviceProperties properties_{};
    VkDevice device_ = VK_NULL_HANDLE;
    VkQueue queue_ = VK_NULL_HANDLE;
    std::uint32_t queueFamily_ = 0;
    VmaAllocator allocator_ = VK_NULL_HANDLE;
    VkCommandPool oncePool_ = VK_NULL_HANDLE;
    bool validation_ = false;
};

}  // namespace refsim::rhi
