// Ciclo de vida do motor numa superficie sem tela (VK_EXT_headless_surface), com Validation Layers.
#include <volk.h>

#include <atomic>
#include <chrono>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <functional>
#include <memory>
#include <string>
#include <thread>

#include "rhi/swapchain.hpp"
#include "runtime/engine.hpp"
#include "test_check.hpp"
#include "vk_test_support.hpp"

using namespace refsim;
using runtime::Engine;
using runtime::EngineState;
using namespace std::chrono_literals;

namespace {

std::atomic<std::uint32_t> validationMessages{0};
int surfacesCreated = 0;

VkSurfaceKHR headlessSurface(VkInstance instance) {
    VkHeadlessSurfaceCreateInfoEXT info{};
    info.sType = VK_STRUCTURE_TYPE_HEADLESS_SURFACE_CREATE_INFO_EXT;
    VkSurfaceKHR surface = VK_NULL_HANDLE;
    vkCreateHeadlessSurfaceEXT(instance, &info, nullptr, &surface);
    ++surfacesCreated;
    return surface;
}

runtime::EngineConfig config(const std::string& cachePath = {}) {
    const test::Shaders shaders = test::loadShaders();
    runtime::EngineConfig c;
    c.vertexShader = shaders.vert;
    c.fragmentShader = shaders.frag;
    c.pipelineCachePath = cachePath;
    c.enableValidation = true;
    c.validationMessages = &validationMessages;
    c.instanceExtensions = {VK_KHR_SURFACE_EXTENSION_NAME, VK_EXT_HEADLESS_SURFACE_EXTENSION_NAME};
    return c;
}

bool waitFor(const std::function<bool()>& done) {
    const auto limit = std::chrono::steady_clock::now() + 5s;
    while (std::chrono::steady_clock::now() < limit) {
        if (done()) return true;
        std::this_thread::sleep_for(2ms);
    }
    return done();
}

bool advances(const Engine& engine, std::uint64_t frames = 5) {
    const std::uint64_t start = engine.metrics().frames;
    return waitFor([&] { return engine.metrics().frames >= start + frames; });
}

/** Quadros desenhados em 150 ms, depois de o motor assentar. */
std::uint64_t framesWhileIdle(const Engine& engine) {
    std::this_thread::sleep_for(60ms);
    const std::uint64_t start = engine.metrics().frames;
    std::this_thread::sleep_for(150ms);
    return engine.metrics().frames - start;
}

void lifecycle() {
    Engine engine(config());
    CHECK(engine.state() == EngineState::Idle);
    engine.detachSurface();  // sem superficie: nao trava
    engine.pan(10.0F, 10.0F);

    CHECK(engine.attachSurface(headlessSurface, {360, 780}));
    engine.setResumed(true);
    CHECK(advances(engine));
    runtime::EngineMetrics m = engine.metrics();
    CHECK(m.state == EngineState::Running);
    CHECK(m.width == 360 && m.height == 780);
    CHECK(m.transformDegrees == 0);
    CHECK(waitFor([&] { return engine.metrics().fps > 0.0F; }));

    // Pausado: 0 quadros ate haver um gesto.
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    CHECK(engine.metrics().fps == 0.0F);
    const std::uint64_t before = engine.metrics().frames;
    engine.zoom(2.0F, 180.0F, 390.0F);
    CHECK(waitFor([&] { return engine.metrics().frames > before; }));
    CHECK(framesWhileIdle(engine) == 0);
    engine.setPaused(false);
    CHECK(advances(engine));

    // Segundo plano: nada e desenhado; ao voltar, a swapchain e recriada.
    engine.setResumed(false);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    engine.setResumed(true);
    CHECK(advances(engine));

    // Multijanela 0x0: sem swapchain e sem falha; volta quando houver tamanho.
    engine.resize(0, 0);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    engine.resize(500, 900);
    CHECK(advances(engine));
    CHECK(engine.metrics().width == 500 && engine.metrics().height == 900);

    // surfaceDestroyed: detach so retorna depois de soltar a superficie.
    engine.detachSurface();
    CHECK(engine.state() == EngineState::Idle);
    CHECK(framesWhileIdle(engine) == 0);
    engine.detachSurface();
    CHECK(engine.attachSurface(headlessSurface, {360, 780}));
    CHECK(advances(engine));

    // Rajada de gestos (fila cheia descarta, sem travar).
    for (int i = 0; i < 20000; ++i) engine.pan(1.0F, -1.0F);
    CHECK(advances(engine));
    CHECK(engine.failureReason().empty());
}

void openCloseCycles() {
    for (int i = 0; i < 20; ++i) {
        Engine engine(config());
        engine.setResumed(true);
        CHECK(engine.attachSurface(headlessSurface, {360, 780}));
        CHECK(advances(engine, 1));
    }
}

void surfaceFailure() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(!engine.attachSurface([](VkInstance) { return VkSurfaceKHR{VK_NULL_HANDLE}; }, {360, 780}));
    CHECK(engine.state() == EngineState::Failed);
    CHECK(engine.failureReason() == "surface_creation_failed");
    engine.detachSurface();
    CHECK(!engine.attachSurface(headlessSurface, {360, 780}));  // Parte 2 nao tenta de novo
}

void brokenShaders() {
    runtime::EngineConfig c = config();
    c.vertexShader.clear();
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(!engine.attachSurface(headlessSurface, {360, 780}));
    CHECK(engine.state() == EngineState::Failed);
    CHECK(engine.failureReason() == "pipeline_failed");
}

void pipelineCache() {
    const std::string path = (std::filesystem::temp_directory_path() / "refsim_engine_test_cache.bin").string();
    std::ofstream(path, std::ios::binary) << "isto nao e um cache de pipeline";
    const auto corrupted = std::filesystem::file_size(path);
    {
        Engine engine(config(path));
        engine.setResumed(true);
        CHECK(engine.attachSurface(headlessSurface, {360, 780}));
        CHECK(advances(engine, 1));
        engine.trimMemory();
        CHECK(waitFor([&] { return std::filesystem::file_size(path) != corrupted; }));
    }
    CHECK(std::filesystem::file_size(path) >= 32);
    std::filesystem::remove(path);
}

// Falhas e atrasos injetados. O volk expoe as funcoes Vulkan como ponteiros globais: o teste troca o ponteiro
// depois de o dispositivo existir e com a thread de desenho parada, e devolve o original em seguida.
namespace injected {

enum class Images { CountFails, CountZero, ListFails, ListIncomplete };
Images mode = Images::CountFails;
PFN_vkGetSwapchainImagesKHR realGetImages = nullptr;
PFN_vkCreateImageView realCreateView = nullptr;
PFN_vkDestroySwapchainKHR realDestroySwapchain = nullptr;
PFN_vkQueuePresentKHR realPresent = nullptr;
int viewsRequested = 0;
int swapchainsDestroyed = 0;
int presents = 0;

VKAPI_ATTR VkResult VKAPI_CALL getImages(VkDevice device, VkSwapchainKHR swapchain, std::uint32_t* count,
                                         VkImage* images) {
    if (images == nullptr) {
        if (mode == Images::CountFails) return VK_ERROR_OUT_OF_HOST_MEMORY;
        if (mode == Images::CountZero) {
            *count = 0;
            return VK_SUCCESS;
        }
        return realGetImages(device, swapchain, count, images);
    }
    if (mode == Images::ListFails) return VK_ERROR_OUT_OF_DEVICE_MEMORY;
    if (mode == Images::ListIncomplete) --*count;  // o driver responde VK_INCOMPLETE
    return realGetImages(device, swapchain, count, images);
}

VKAPI_ATTR VkResult VKAPI_CALL createView(VkDevice device, const VkImageViewCreateInfo* info,
                                          const VkAllocationCallbacks* allocator, VkImageView* view) {
    ++viewsRequested;
    // Imagem nula nao chega ao driver: o teste falha na verificacao, sem derrubar o processo.
    if (info->image == VK_NULL_HANDLE) return VK_ERROR_INITIALIZATION_FAILED;
    return realCreateView(device, info, allocator, view);
}

VKAPI_ATTR void VKAPI_CALL destroySwapchain(VkDevice device, VkSwapchainKHR swapchain,
                                            const VkAllocationCallbacks* allocator) {
    ++swapchainsDestroyed;
    realDestroySwapchain(device, swapchain, allocator);
}

/** Um a cada dez quadros demora 100 ms: o p95 tem de cair sobre eles. */
VKAPI_ATTR VkResult VKAPI_CALL slowPresent(VkQueue queue, const VkPresentInfoKHR* info) {
    if (++presents % 10 == 0) std::this_thread::sleep_for(100ms);
    return realPresent(queue, info);
}

void breakSwapchainImages(Images how) {
    mode = how;
    viewsRequested = 0;
    swapchainsDestroyed = 0;
    realGetImages = vkGetSwapchainImagesKHR;
    realCreateView = vkCreateImageView;
    realDestroySwapchain = vkDestroySwapchainKHR;
    vkGetSwapchainImagesKHR = getImages;
    vkCreateImageView = createView;
    vkDestroySwapchainKHR = destroySwapchain;
}

void restoreSwapchainImages() {
    vkGetSwapchainImagesKHR = realGetImages;
    vkCreateImageView = realCreateView;
    vkDestroySwapchainKHR = realDestroySwapchain;
}

}  // namespace injected

/** G-01: sem a lista de imagens, a swapchain devolve erro e nao deixa nada criado. */
void swapchainImagesFailure() {
    const test::Shaders shaders = test::loadShaders();
    std::string error;
    rhi::ContextConfig contextConfig;
    contextConfig.enableValidation = true;
    contextConfig.validationMessages = &validationMessages;
    contextConfig.instanceExtensions = {VK_KHR_SURFACE_EXTENSION_NAME, VK_EXT_HEADLESS_SURFACE_EXTENSION_NAME};
    const auto context = rhi::Context::create(contextConfig, error);
    CHECK(context != nullptr);
    if (!context) return;
    const VkSurfaceKHR surface = headlessSurface(context->instance());
    CHECK(context->initDevice(surface, error));
    {
        VkSurfaceCapabilitiesKHR capabilities{};
        CHECK(vkGetPhysicalDeviceSurfaceCapabilitiesKHR(context->physical(), surface, &capabilities) == VK_SUCCESS);
        VkSurfaceFormatKHR format{};
        CHECK(rhi::chooseSurfaceFormat(context->physical(), surface, format));
        const rhi::SurfaceState state = rhi::surfaceState(capabilities, {360, 780});
        render2d::TubeRenderer renderer;
        CHECK(renderer.init(*context, format.format, VK_IMAGE_LAYOUT_PRESENT_SRC_KHR, shaders.view(), {}, error));
        rhi::Swapchain swapchain;
        for (const auto how : {injected::Images::CountFails, injected::Images::CountZero, injected::Images::ListFails,
                               injected::Images::ListIncomplete}) {
            injected::breakSwapchainImages(how);
            error.clear();
            const bool created = swapchain.create(*context, surface, capabilities, format, state,
                                                  renderer.renderPass(), error);
            injected::restoreSwapchainImages();
            CHECK(!created);
            CHECK(error == "swapchain_images_unavailable");
            CHECK(!swapchain.valid());
            CHECK(injected::viewsRequested == 0);
            CHECK(injected::swapchainsDestroyed == 1);
            swapchain.destroy();
        }
        // Passada a falha, o mesmo objeto volta a criar a swapchain.
        CHECK(swapchain.create(*context, surface, capabilities, format, state, renderer.renderPass(), error));
        CHECK(swapchain.valid());
    }
    vkDestroySurfaceKHR(context->instance(), surface, nullptr);
}

/** G-01 no motor: falha na recriacao leva ao estado Failed (o app volta ao Canvas 2D) e o ciclo de vida segue. */
void swapchainImagesFailureInEngine() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(engine.attachSurface(headlessSurface, {360, 780}));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    injected::breakSwapchainImages(injected::Images::ListFails);
    engine.resize(500, 900);
    CHECK(waitFor([&] { return engine.state() == EngineState::Failed; }));
    CHECK(engine.failureReason() == "swapchain_images_unavailable");
    engine.setResumed(false);
    engine.setResumed(true);
    engine.detachSurface();
    injected::restoreSwapchainImages();
    CHECK(!engine.attachSurface(headlessSurface, {360, 780}));
}

/** R-01: o p95 publicado pelo motor tem de ser o dos quadros lentos, nao o dos rapidos. */
void engineReportsSlowFramesInP95() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(engine.attachSurface(headlessSurface, {360, 780}));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    injected::presents = 0;
    injected::realPresent = vkQueuePresentKHR;
    vkQueuePresentKHR = injected::slowPresent;
    engine.setPaused(false);
    CHECK(advances(engine, 60));
    CHECK(engine.metrics().frameP95Ms >= 90.0F);
    engine.detachSurface();
    vkQueuePresentKHR = injected::realPresent;
}

}  // namespace

int main() {
    lifecycle();
    openCloseCycles();
    surfaceFailure();
    brokenShaders();
    pipelineCache();
    swapchainImagesFailure();
    swapchainImagesFailureInEngine();
    engineReportsSlowFramesInP95();
    CHECK(surfacesCreated > 20);
    CHECK(validationMessages == 0);
    return test::summary("vk_engine_surface_test");
}
