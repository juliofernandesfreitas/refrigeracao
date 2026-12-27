// Ciclo de vida do motor numa superficie sem tela (VK_EXT_headless_surface), com Validation Layers.
#include <volk.h>

#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <functional>
#include <iterator>
#include <memory>
#include <string>
#include <thread>
#include <vector>

#include "rhi/swapchain.hpp"
#include "runtime/engine.hpp"
#include "test_check.hpp"
#include "render2d/selecao.hpp"
#include "render2d/vista.hpp"
#include "vk_engine_test_support.hpp"

using namespace refsim;
using runtime::Engine;
using runtime::EngineState;
using namespace std::chrono_literals;
using namespace test;

namespace {

void lifecycle() {
    Engine engine(config());
    CHECK(engine.state() == EngineState::Idle);
    CHECK(engine.detachSurface(5s));  // sem superficie: nao trava
    engine.pan(10.0F, 10.0F);

    CHECK(attach(engine));
    engine.setResumed(true);
    CHECK(advances(engine));
    CHECK(engine.metrics().fps == 0.0F);  // diagnostico desligado: nada e medido
    engine.setDiagnostics(true, 120.0F);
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
    CHECK(engine.detachSurface(5s));
    CHECK(engine.state() == EngineState::Idle);
    CHECK(framesWhileIdle(engine) == 0);
    CHECK(engine.detachSurface(5s));
    CHECK(attach(engine));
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
        CHECK(attach(engine));
        CHECK(advances(engine, 1));
    }
}

void surfaceFailure() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(!attach(engine, [](VkInstance) { return VkSurfaceKHR{VK_NULL_HANDLE}; }));
    CHECK(engine.state() == EngineState::Failed);
    CHECK(engine.failureReason() == "surface_creation_failed");
    CHECK(engine.detachSurface(5s));
    CHECK(!attach(engine));  // so um motor novo tenta outra vez
}

void brokenShaders() {
    runtime::EngineConfig c = config();
    c.vertexShader.clear();
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(!attach(engine));
    CHECK(engine.state() == EngineState::Failed);
    CHECK(engine.failureReason() == "pipeline_failed");
}

PFN_vkGetPipelineCacheData realCacheData = nullptr;
VKAPI_ATTR VkResult VKAPI_CALL fullCacheData(VkDevice device, VkPipelineCache cache, std::size_t* size, void* data) {
    return cacheDataWithFullHeader(realCacheData, device, cache, size, data);
}

void pipelineCache() {
    const std::string path = (std::filesystem::temp_directory_path() / "refsim_engine_test_cache.bin").string();
    std::ofstream(path, std::ios::binary) << "isto nao e um cache de pipeline";
    const auto corrupted = std::filesystem::file_size(path);
    {
        Engine engine(config(path));
        engine.setResumed(true);
        CHECK(attach(engine));
        CHECK(advances(engine, 1));
        realCacheData = vkGetPipelineCacheData;  // so a gravacao usa este ponteiro, e ela ainda nao foi pedida
        vkGetPipelineCacheData = fullCacheData;
        engine.trimMemory();
        CHECK(waitFor([&] { return std::filesystem::file_size(path) != corrupted; }));
    }
    vkGetPipelineCacheData = realCacheData;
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

PFN_vkGetPhysicalDeviceSurfaceCapabilitiesKHR realCapabilities = nullptr;

/** Sistema atrasado depois do giro: ainda informa o tamanho da tela em pe. */
VKAPI_ATTR VkResult VKAPI_CALL staleCapabilities(VkPhysicalDevice device, VkSurfaceKHR surface,
                                                 VkSurfaceCapabilitiesKHR* capabilities) {
    const VkResult result = realCapabilities(device, surface, capabilities);
    capabilities->currentExtent = {360, 780};
    return result;
}

std::atomic<bool> holding{false};

/** Todo quadro demora 100 ms: o que chegar nesse tempo e lido de uma vez so. */
VKAPI_ATTR VkResult VKAPI_CALL heldPresent(VkQueue queue, const VkPresentInfoKHR* info) {
    holding = true;
    std::this_thread::sleep_for(100ms);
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
    CHECK(attach(engine));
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
    CHECK(engine.detachSurface(5s));
    injected::restoreSwapchainImages();
    CHECK(!attach(engine));
}

/** Giro com o sistema atrasado: vale o tamanho que a tela informou, senao o desenho fica esticado. */
void rotationWithStaleSystemSize() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    injected::realCapabilities = vkGetPhysicalDeviceSurfaceCapabilitiesKHR;
    vkGetPhysicalDeviceSurfaceCapabilitiesKHR = injected::staleCapabilities;
    engine.resize(780, 360);
    CHECK(waitFor([&] { return engine.metrics().width == 780 && engine.metrics().height == 360; }));
    engine.resize(360, 780);
    CHECK(waitFor([&] { return engine.metrics().width == 360 && engine.metrics().height == 780; }));
    CHECK(engine.failureReason().empty());
    CHECK(engine.detachSurface(5s));
    vkGetPhysicalDeviceSurfaceCapabilitiesKHR = injected::realCapabilities;
}

/** R-01: o p95 publicado pelo motor tem de ser o dos quadros lentos, nao o dos rapidos. */
void engineReportsSlowFramesInP95() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    engine.setDiagnostics(true, 120.0F);
    injected::presents = 0;
    injected::realPresent = vkQueuePresentKHR;
    vkQueuePresentKHR = injected::slowPresent;
    engine.setPaused(false);
    CHECK(advances(engine, 60));
    CHECK(engine.metrics().frameP95Ms >= 90.0F);
    CHECK(engine.detachSurface(5s));
    vkQueuePresentKHR = injected::realPresent;
}

// Depois que o dedo sai, o motor desenha sozinho ate o movimento acabar, mesmo com a animacao pausada.
void gesturesKeepMoving() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    engine.zoom(6.0F, 180.0F, 390.0F);
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));

    std::uint64_t before = engine.metrics().frames;
    engine.fling(900.0F, 600.0F);
    CHECK(waitFor([&] { return engine.metrics().frames >= before + 5; }));
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));  // a inercia acaba

    engine.fling(-900.0F, 0.0F);
    engine.stopMotion();  // o dedo voltou: para na hora (sem isso, iria por mais de 0,6 s)
    CHECK(framesWhileIdle(engine) == 0);

    before = engine.metrics().frames;
    engine.doubleTap(180.0F, 390.0F);
    CHECK(waitFor([&] { return engine.metrics().frames >= before + 3; }));
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));
    before = engine.metrics().frames;
    engine.resetView();
    CHECK(waitFor([&] { return engine.metrics().frames >= before + 3; }));
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));

    // Em segundo plano o movimento e descartado, e nao volta sozinho.
    engine.fling(900.0F, 0.0F);
    engine.setResumed(false);
    CHECK(framesWhileIdle(engine) == 0);
    engine.setResumed(true);
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));
    CHECK(engine.failureReason().empty());
}

// A cena do simulador (V0.2) no mesmo motor da PoC: desenha, redimensiona, reanexa e aceita gestos.
void sceneLifecycle() {
    std::ifstream file(std::string(REFSIM_TEST_DATA) + "/cena_referencia.bin", std::ios::binary);
    const std::vector<std::uint8_t> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
    auto scene = std::make_shared<render2d::Scene>();
    std::string error;
    CHECK(render2d::decodeScene(bytes, *scene, error));

    runtime::EngineConfig c = config();
    const Shaders shaders = loadShaders("scene");
    c.vertexShader = shaders.vert;
    c.fragmentShader = shaders.frag;
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    engine.zoom(2.0F, 180.0F, 390.0F);
    engine.pan(15.0F, -20.0F);
    engine.resize(780, 360);
    CHECK(advances(engine));
    CHECK(engine.detachSurface(5s));
    CHECK(attach(engine));
    CHECK(advances(engine));
    CHECK(engine.failureReason().empty());
}

// O celular deitado usa a cena de paisagem (quando ha uma) e volta a de retrato ao levantar.
void sceneFollowsOrientation() {
    auto load = [](const char* name) {
        std::ifstream file(std::string(REFSIM_TEST_DATA) + "/" + name, std::ios::binary);
        const std::vector<std::uint8_t> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
        auto scene = std::make_shared<render2d::Scene>();
        std::string error;
        CHECK(render2d::decodeScene(bytes, *scene, error));
        return scene;
    };
    const Shaders shaders = loadShaders("scene");
    for (const bool hasLandscape : {true, false}) {
        runtime::EngineConfig c = config();
        c.vertexShader = shaders.vert;
        c.fragmentShader = shaders.frag;
        c.scene = load("cena_referencia.bin");
        if (hasLandscape) c.sceneLandscape = load("cena_paisagem.bin");
        const float wide = hasLandscape ? c.sceneLandscape->width : 1.0F;
        Engine engine(std::move(c));
        engine.setResumed(true);
        auto shows = [&](float width) { return waitFor([&] { return engine.worldWidth() == width; }) && advances(engine); };
        CHECK(attach(engine));
        CHECK(shows(1.0F));
        engine.zoom(3.0F, 180.0F, 390.0F);
        engine.resize(780, 360);
        CHECK(shows(wide));
        CHECK(engine.detachSurface(5s));
        CHECK(attach(engine, headlessSurface, {780, 360}));
        CHECK(shows(wide));
        engine.resize(360, 780);
        CHECK(shows(1.0F));
        CHECK(engine.failureReason().empty());
    }
}

std::shared_ptr<render2d::Scene> loadScene(const char* name) {
    std::ifstream file(std::string(REFSIM_TEST_DATA) + "/" + name, std::ios::binary);
    const std::vector<std::uint8_t> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
    auto scene = std::make_shared<render2d::Scene>();
    std::string error;
    CHECK(render2d::decodeScene(bytes, *scene, error));
    return scene;
}

/** A mesma cena com outra largura de mundo (para saber qual esta na tela) e, se pedido, mais formas. */
std::shared_ptr<const render2d::Scene> variant(const render2d::Scene& base, float width, std::size_t extra = 0) {
    auto scene = std::make_shared<render2d::Scene>(base);
    scene->width = width;
    for (std::size_t i = 0; i < extra; ++i) scene->shapes.push_back(base.shapes[i % base.shapes.size()]);
    return scene;
}

runtime::EngineConfig sceneConfig() {
    runtime::EngineConfig c = config();
    const Shaders shaders = loadShaders("scene");
    c.vertexShader = shaders.vert;
    c.fragmentShader = shaders.frag;
    c.scene = loadScene("cena_referencia.bin");
    return c;
}

// 2A: a cena troca com a tela aberta, sem recriar o desenho e sem mexer no zoom nem na posicao.
void sceneUpdatesInPlace() {
    const auto base = loadScene("cena_referencia.bin");
    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);

    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    engine.zoom(3.0F, 100.0F, 300.0F);
    engine.pan(25.0F, -40.0F);
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));
    const runtime::ViewState view = engine.view();
    CHECK(view.zoom > 2.9F);

    std::uint64_t before = engine.metrics().frames;
    engine.updateScene(variant(*base, base->width, 500), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.metrics().frames > before; }));  // pausado: redesenha a cena nova
    CHECK(framesWhileIdle(engine) == 0);
    CHECK(engine.rendererBuilds() == 1);
    CHECK(engine.view().zoom == view.zoom && engine.view().x == view.x && engine.view().y == view.y);
    CHECK(engine.state() == EngineState::Paused);

    // Com a animacao rodando: muitas trocas seguidas, crescendo e encolhendo, com quadros em voo.
    engine.setPaused(false);
    CHECK(advances(engine));
    for (std::size_t i = 0; i < 100; ++i) {
        engine.updateScene(variant(*base, base->width, (i % 7) * 200), nullptr);
        if (i % 9 == 0) CHECK(engine.waitCommands(5s));
    }
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);
    CHECK(engine.view().zoom == view.zoom);

    CHECK(engine.failureReason().empty());
}

// Um giro que chega junto com a cena nao se perde: a thread fica presa num quadro lento enquanto os dois chegam.
void sceneUpdateKeepsResize() {
    const auto base = loadScene("cena_referencia.bin");
    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine, 1));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(engine) == 0);
    injected::realPresent = vkQueuePresentKHR;
    vkQueuePresentKHR = injected::heldPresent;
    injected::holding = false;
    engine.setPaused(false);
    CHECK(waitFor([] { return injected::holding.load(); }));
    engine.updateScene(variant(*base, base->width, 10), nullptr);
    engine.resize(500, 900);
    CHECK(waitFor([&] { return engine.metrics().width == 500 && engine.metrics().height == 900; }));
    CHECK(engine.detachSurface(5s));
    vkQueuePresentKHR = injected::realPresent;
    CHECK(engine.failureReason().empty());
}

// A cena nova vale tambem em segundo plano, sem superficie, na outra posicao da tela e depois de reanexar.
void sceneUpdatesAcrossLifecycle() {
    const auto base = loadScene("cena_referencia.bin");
    runtime::EngineConfig c = sceneConfig();
    c.sceneLandscape = loadScene("cena_paisagem.bin");
    Engine engine(std::move(c));
    auto shows = [&](float width) { return waitFor([&] { return engine.worldWidth() == width; }) && advances(engine); };

    engine.updateScene(variant(*base, 1.05F), variant(*base, 1.5F));  // antes da superficie
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(shows(1.05F));

    engine.resize(780, 360);
    CHECK(shows(1.5F));
    engine.updateScene(variant(*base, 1.06F), variant(*base, 1.6F));  // deitado: troca a de paisagem
    CHECK(shows(1.6F));
    engine.resize(360, 780);
    CHECK(shows(1.06F));

    engine.setResumed(false);
    engine.updateScene(variant(*base, 1.07F), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(framesWhileIdle(engine) == 0);
    engine.setResumed(true);
    CHECK(shows(1.07F));
    engine.resize(780, 360);  // sem cena de paisagem, a de retrato serve as duas posicoes
    CHECK(shows(1.07F));

    CHECK(engine.detachSurface(5s));
    engine.updateScene(variant(*base, 1.08F), nullptr);
    CHECK(attach(engine, headlessSurface, {360, 780}));
    CHECK(shows(1.08F));
    CHECK(engine.failureReason().empty());
}

// A PoC nao tem cena: o pedido e ignorado.
void pocIgnoresSceneUpdate() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    engine.updateScene(loadScene("cena_referencia.bin"), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);
    CHECK(engine.failureReason().empty());
}

}  // namespace

// Ponto da tela (janela de `w` x `h`, sem margens) onde esta o ponto (x, y) do mundo, pelo quadro atual.
std::pair<float, float> onScreen(const Engine& engine, const render2d::Scene& scene, float x, float y, float w = 360.0F,
                                 float h = 780.0F) {
    const runtime::ViewState view = engine.view();
    const float scale = std::min(w / scene.width, h / scene.height) * view.zoom;
    return {(x - view.x) * scale + w * 0.5F, (y - view.y) * scale + h * 0.5F};
}

/** Centro da area da peca `id` na cena, em coordenadas do mundo. */
std::pair<float, float> areaCenter(const render2d::Scene& scene, const char* id) {
    const std::uint32_t part = render2d::partIndex(scene, id);
    for (const auto& area : scene.areas) {
        if (area.part == part) return {area.x + area.w * 0.5F, area.y + area.h * 0.5F};
    }
    CHECK(false);
    return {0.0F, 0.0F};
}

bool selects(const Engine& engine, const std::string& id) {
    return waitFor([&] { return engine.selection() == id; });
}

// 2B.3: tocar escolhe a peca sob o dedo, tambem com zoom e deslocamento; tocar fora solta; o duplo toque nao escolhe.
void selectionFollowsTheTap() {
    const auto base = loadScene("cena_referencia.bin");
    const auto [cx, cy] = areaCenter(*base, "compressor");
    const auto [ex, ey] = areaCenter(*base, "evaporador");
    const std::string first = std::string(render2d::partName(*base, render2d::partAt(*base, cx, cy)));
    const std::string second = std::string(render2d::partName(*base, render2d::partAt(*base, ex, ey)));
    CHECK(!first.empty() && !second.empty() && first != second);

    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    CHECK(engine.selection().empty());
    auto tapOn = [&](float x, float y) {
        const auto [sx, sy] = onScreen(engine, *base, x, y);
        engine.tap(sx, sy);
    };
    tapOn(cx, cy);
    CHECK(selects(engine, first));
    engine.tap(1.0F, 1.0F);  // canto vazio
    CHECK(selects(engine, ""));

    engine.zoom(3.0F, 100.0F, 500.0F);
    engine.pan(20.0F, -35.0F);
    CHECK(advances(engine));
    tapOn(cx, cy);
    CHECK(selects(engine, first));

    // O primeiro toque de um duplo toque ja escolheu: o duplo toque desfaz e so amplia.
    tapOn(ex, ey);
    CHECK(selects(engine, second));
    const auto [sx, sy] = onScreen(engine, *base, ex, ey);
    engine.doubleTap(sx, sy);
    CHECK(selects(engine, first));

    engine.clearSelection();
    CHECK(selects(engine, ""));

    // Parado: o toque ainda redesenha (a moldura aparece) e depois o motor volta a dormir.
    engine.resetView();
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == EngineState::Paused; }));
    CHECK(waitFor([&] { return framesWhileIdle(engine) == 0; }));
    const std::uint64_t before = engine.metrics().frames;
    tapOn(cx, cy);
    CHECK(selects(engine, first));
    CHECK(waitFor([&] { return engine.metrics().frames > before; }));
    CHECK(framesWhileIdle(engine) == 0);

    // A escolha sobrevive a uma troca de cena que tem a peca, e cai quando ela some.
    engine.updateScene(variant(*base, base->width, 100), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.selection() == first);
    auto without = std::make_shared<render2d::Scene>(*base);
    without->areas.clear();
    without->parts.assign(without->parts.size(), "outra");
    engine.updateScene(without, nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.selection().empty());
    CHECK(engine.rendererBuilds() == 1);
    CHECK(engine.failureReason().empty());
}

// 2B.3: a inspecao e outra cena no mesmo motor; ao sair, o circuito volta no mesmo enquadramento.
void detailViewKeepsTheCircuitFraming() {
    const auto base = loadScene("cena_referencia.bin");
    const auto [cx, cy] = areaCenter(*base, "compressor");
    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    engine.setPaused(true);
    engine.zoom(3.0F, 100.0F, 500.0F);
    CHECK(waitFor([&] { return engine.view().zoom > 2.9F && framesWhileIdle(engine) == 0; }));
    const auto [sx, sy] = onScreen(engine, *base, cx, cy);
    engine.tap(sx, sy);
    CHECK(waitFor([&] { return !engine.selection().empty(); }));
    const std::string chosen = engine.selection();
    const runtime::ViewState circuit = engine.view();

    const float detailWidth = base->width * 2.0F;
    engine.openDetail(variant(*base, detailWidth), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.worldWidth() == detailWidth && engine.view().zoom == 1.0F; }));

    // Cena nova do circuito durante a inspecao: fica guardada, sem tirar a inspecao da tela.
    engine.updateScene(variant(*base, base->width, 50), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.worldWidth() == detailWidth);
    // Cena nova da propria inspecao: mesma vista, sem recomecar o enquadramento.
    engine.zoom(2.0F, 180.0F, 390.0F);
    CHECK(waitFor([&] { return engine.view().zoom > 1.9F; }));
    engine.openDetail(variant(*base, detailWidth, 10), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.view().zoom > 1.9F);

    engine.closeDetail();
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.worldWidth() == base->width && engine.view().zoom == circuit.zoom; }));
    CHECK_NEAR(engine.view().x, circuit.x, 1e-5);
    CHECK_NEAR(engine.view().y, circuit.y, 1e-5);
    CHECK(engine.selection() == chosen);
    CHECK(engine.rendererBuilds() == 1);

    // Sair sem estar na inspecao nao faz nada.
    engine.closeDetail();
    CHECK(engine.waitCommands(5s));
    CHECK(engine.view().zoom == circuit.zoom);

    // Girar durante a inspecao: ao sair, o circuito aparece inteiro, sem falha.
    engine.setPaused(false);
    engine.openDetail(variant(*base, detailWidth), nullptr);
    engine.resize(780, 360);
    CHECK(advances(engine));
    engine.closeDetail();
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.worldWidth() == base->width; }) && advances(engine));
    CHECK(engine.detachSurface(5s));
    CHECK(attach(engine));
    CHECK(advances(engine));
    CHECK(engine.failureReason().empty());
}

/** Vista em camadas de teste, mundo 1x1: "biela" no meio e uma carcaca opaca (papel 1) sobre a metade esquerda. */
std::shared_ptr<render2d::Scene> layeredView(std::uint32_t side = 64) {
    auto atlas = std::make_shared<render2d::Atlas>();
    atlas->width = side;
    atlas->height = 32;
    atlas->rgba.assign(static_cast<std::size_t>(side) * 32 * 4, 255);
    atlas->ids.assign(static_cast<std::size_t>(side) * 32, 0);
    for (std::uint32_t y = 0; y < 32; ++y) {
        for (std::uint32_t x = 0; x < 32 && x < side; ++x) atlas->ids[y * side + x] = x < 16 ? 1 : 2;
    }
    auto view = std::make_shared<render2d::Scene>();
    view->background[3] = 1.0F;
    view->parts = {"biela", "carcaca"};
    view->shapes.push_back(render2d::imageShape(*atlas, {0, 0, 16, 32}, 0.5F, 0.5F, 0.3F, 0.3F));
    auto casing = render2d::imageShape(*atlas, {16, 0, 16, 32}, 0.35F, 0.5F, 0.15F, 0.3F);
    casing.reserved = 1.0F;
    view->shapes.push_back(casing);
    view->atlas = atlas;
    return view;
}

/** O circuito em escala com imagens pequenas no lugar das de verdade. */
std::shared_ptr<render2d::Scene> scaleScene() {
    auto scene = loadScene("cena_escala.bin");
    auto atlas = std::make_shared<render2d::Atlas>();
    atlas->width = atlas->height = 64;
    atlas->rgba.assign(64 * 64 * 4, 255);
    atlas->maskWidth = 16;
    atlas->maskHeight = 8;
    atlas->masks.assign(16 * 8 * 4, 128);
    scene->atlas = std::move(atlas);
    return scene;
}

// Camera lenta no quadro da pagina: o relogio do desenho anda no ritmo pedido; numero invalido nao entra.
void paceSlowsTheDrawingClock() {
    runtime::EngineConfig c = sceneConfig();
    c.scene = scaleScene();
    Engine engine(std::move(c));
    engine.setMechanism(1.5F, true, true);
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    auto elapsed = [&] {
        const float before = engine.view().time;
        std::this_thread::sleep_for(400ms);
        return engine.view().time - before;
    };
    const float normal = elapsed();
    CHECK(normal > 0.0F);
    engine.setPace(0.25F);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(elapsed() < normal * 0.5F);
    engine.setPace(NAN);
    engine.setPace(1.0F);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(elapsed() > normal * 0.6F);
}

// O toque so aproxima: mesma cena, mesmo desenho, sem parar a animacao. Vale com o compressor em qualquer velocidade.
void scaleSceneApproaches() {
    const auto scene = scaleScene();
    const auto [cx, cy] = areaCenter(*scene, "compressor");
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setMechanism(1.5F, true, true);
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    CHECK(engine.view().zoom == 1.0F);
    auto closeTo = [&](float x, float y) {
        return waitFor([&] {
            const runtime::ViewState v = engine.view();
            return v.zoom > 2.0F && std::fabs(v.x - x) < 0.02F && std::fabs(v.y - y) < 0.12F;
        });
    };
    const auto [sx, sy] = onScreen(engine, *scene, cx, cy, 1782.0F, 822.0F);
    engine.tap(sx, sy);
    CHECK(selects(engine, "compressor"));
    CHECK(closeTo(cx, cy));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);

    // Outro cenario ou velocidade com a camera perto: nada volta ao inicio.
    auto other = std::make_shared<render2d::Scene>(*scene);
    other->shapes.erase(other->shapes.begin());
    --other->mechanism->before;
    engine.updateScene(other, nullptr);
    engine.setMechanism(8.0F, false, true);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.selection() == "compressor" && engine.rendererBuilds() == 1 && engine.view().zoom > 2.0F);

    // Pressostato aberto: o compressor para, mas a tela continua (o ventilador da evaporadora anda). Numero invalido nao entra.
    engine.setPressure(30.0F, 24.0F, 4.0F, true, true);
    engine.setPressure(NAN, 24.0F, 4.0F, false, false);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);
    engine.setPaused(true);
    engine.setPressure(14.0F, 24.0F, 4.0F, false, false);
    CHECK(engine.waitCommands(5s));
    engine.setPaused(false);
    CHECK(advances(engine));

    // O cartao cobre a direita: a peca vai para o meio do que sobrou.
    engine.setViewportInsets(1782, 822, {0.0F, 0.0F, 620.0F, 0.0F});
    CHECK(advances(engine));
    CHECK(closeTo(cx, cy));

    engine.setViewportInsets(1782, 822, {});
    engine.clearSelection();
    CHECK(waitFor([&] { return engine.view().zoom == 1.0F; }));
    CHECK(selects(engine, ""));

    // Sem o compressor animado (semi-hermetico), o mesmo desenho continua valendo.
    auto still = std::make_shared<render2d::Scene>(*scene);
    still->mechanism.reset();
    engine.updateScene(still, nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.rendererBuilds() == 1);
    CHECK(engine.failureReason().empty());
}

// Mudancas de estado: a camera vai ao ponto do caminho, acompanha o fluido, e o gesto a devolve a pessoa.
void flowIsShown() {
    const auto scene = scaleScene();
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    CHECK(engine.flowPosition() < 0.0F);
    const float at = render2d::flowLength(*scene) * 0.3F;
    const render2d::FlowPoint target = render2d::flowPoint(*scene, at);
    engine.setTubes(2.0F);
    engine.showFlow(at, false);
    CHECK(waitFor([&] {
        const runtime::ViewState v = engine.view();
        return v.zoom > 6.0F && std::fabs(v.x - target.x) < 0.02F && std::fabs(v.y - target.y) < 0.02F;
    }));
    CHECK(engine.flowPosition() == at);

    engine.showFlow(at, true);  // acompanha: anda no caminho, e parado na pausa
    CHECK(waitFor([&] { return engine.flowPosition() > at + 0.05F; }));
    engine.setPaused(true);
    CHECK(waitFor([&] { return engine.state() == runtime::EngineState::Paused; }));
    const float held = engine.flowPosition();
    std::this_thread::sleep_for(100ms);
    CHECK(engine.flowPosition() == held);
    engine.setPaused(false);

    engine.stopMotion();
    engine.pan(-60.0F, 0.0F);  // levou a camera: o ponto fica marcado, parado
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    const float marked = engine.flowPosition();
    CHECK(marked >= held);
    CHECK(advances(engine));
    CHECK(engine.flowPosition() == marked);

    engine.clearSelection();
    CHECK(waitFor([&] { return engine.flowPosition() < 0.0F && engine.view().zoom == 1.0F; }));
    engine.showFlow(-1.0F, true);
    engine.showFlow(std::nanf(""), true);
    CHECK(advances(engine));
    CHECK(engine.flowPosition() < 0.0F && engine.failureReason().empty());
}

// Toque no tubo: marca o ponto, sem escolher peca e sem mover a camera; no canto vazio o ponto sai.
void tapOnTube() {
    const auto scene = scaleScene();
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    float at = 0.0F;
    render2d::FlowPoint p;
    for (at = 0.3F; at < render2d::flowLength(*scene); at += 0.05F) {
        p = render2d::flowPoint(*scene, at);
        if (render2d::partName(*scene, render2d::partAt(*scene, p.x, p.y, 0.0F)) == "evaporador") break;
    }
    CHECK(at < render2d::flowLength(*scene));
    const auto [sx, sy] = onScreen(engine, *scene, p.x, p.y, 1782.0F, 822.0F);
    engine.tap(sx, sy);
    CHECK(waitFor([&] { return engine.flowPosition() >= 0.0F; }));
    const render2d::FlowPoint q = render2d::flowPoint(*scene, engine.flowPosition());
    CHECK(std::hypot(q.x - p.x, q.y - p.y) < 0.02F);
    CHECK(advances(engine));
    CHECK(engine.selection().empty() && engine.view().zoom == 1.0F);
    engine.tap(1.0F, 1.0F);
    CHECK(waitFor([&] { return engine.flowPosition() < 0.0F; }));
}

// Deslize: passa de peca pelo caminho do refrigerante, volta ao inteiro, e vira inercia com a camera levada a mao.
void swipeWalksTheCircuit() {
    const auto scene = scaleScene();
    CHECK(render2d::tourNeighbor(*scene, "", 1) == "compressor");
    CHECK(render2d::tourNeighbor(*scene, "", -1) == "evaporador");
    CHECK(render2d::tourNeighbor(*scene, "linha_succao", 1) == "compressor");
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    // Como o dedo faz: encosta, arrasta um pouco e solta depressa.
    auto swipe = [&](int step, float dx, float dy) {
        engine.stopMotion();
        engine.pan(dx, dy);
        engine.swipe(step, dx * 10.0F, dy * 10.0F);
    };
    auto at = [&](const char* id) {
        const auto [x, y] = areaCenter(*scene, id);
        return waitFor([&, x = x, y = y] {
            const runtime::ViewState v = engine.view();
            return v.zoom > 1.3F && std::fabs(v.x - x) < 0.25F && std::fabs(v.y - y) < 0.25F;
        });
    };
    for (const char* id : {"compressor", "condensador", "tanque_liquido", "filtro_secador", "visor_liquido", "solenoide",
                           "expansao", "evaporador", "compressor"}) {
        swipe(1, -160.0F, 4.0F);
        CHECK(selects(engine, id));
        if (std::string_view(id) == "tanque_liquido" || std::string_view(id) == "visor_liquido") CHECK(at(id));
    }
    swipe(-1, 160.0F, 0.0F);
    CHECK(selects(engine, "evaporador"));
    swipe(-1, 160.0F, 0.0F);
    CHECK(selects(engine, "expansao"));

    // A pessoa levou a camera a mao: o deslize move, nao troca de peca.
    engine.stopMotion();
    engine.pan(-40.0F, 0.0F);
    swipe(1, -160.0F, 0.0F);
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.selection() == "expansao" && engine.view().zoom > 1.3F);

    // Um toque enquadra de novo; para baixo volta ao circuito inteiro.
    {
        const auto [x, y] = areaCenter(*scene, "expansao");
        const auto [sx, sy] = onScreen(engine, *scene, x, y, 1782.0F, 822.0F);
        engine.tap(sx, sy);
    }
    CHECK(waitFor([&] { return !engine.selection().empty(); }));
    CHECK(advances(engine));
    swipe(0, 0.0F, 160.0F);
    CHECK(selects(engine, ""));
    CHECK(waitFor([&] { return engine.view().zoom == 1.0F; }));
    CHECK(engine.rendererBuilds() == 1 && engine.failureReason().empty());
}

// Dois toques: na peca, ela fica escolhida e de perto; de novo nela, amplia mais; no fundo, volta ao circuito inteiro.
// A barra de pecas escolhe pelo identificador.
void doubleTapAndPartsBar() {
    const auto scene = scaleScene();
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    auto twice = [&](float x, float y) {
        const auto [sx, sy] = onScreen(engine, *scene, x, y, 1782.0F, 822.0F);
        engine.tap(sx, sy);
        engine.doubleTap(sx, sy);
    };
    auto near = [&](const char* id, float zoom) {
        const auto [x, y] = areaCenter(*scene, id);
        return waitFor([&, x = x, y = y] {
            const runtime::ViewState v = engine.view();
            return v.zoom > zoom && std::fabs(v.x - x) < 0.3F && std::fabs(v.y - y) < 0.3F;
        });
    };
    const auto [tx, ty] = areaCenter(*scene, "tanque_liquido");
    twice(tx, ty);
    CHECK(selects(engine, "tanque_liquido"));
    CHECK(near("tanque_liquido", 1.5F));
    std::this_thread::sleep_for(700ms);  // a aproximacao termina
    const float before = engine.view().zoom;
    twice(tx, ty);
    CHECK(waitFor([&] { return engine.view().zoom > before * 1.5F; }));
    CHECK(engine.selection() == "tanque_liquido");
    engine.tap(1.0F, 1.0F);
    engine.doubleTap(1.0F, 1.0F);
    engine.clearSelection();
    engine.resetView();
    CHECK(waitFor([&] { return engine.view().zoom == 1.0F; }));

    // Na serpentina o primeiro toque marca o tubo; o segundo escolhe a peca inteira e tira a marca.
    float at = 0.3F;
    render2d::FlowPoint p;
    for (; at < render2d::flowLength(*scene); at += 0.05F) {
        p = render2d::flowPoint(*scene, at);
        if (render2d::partName(*scene, render2d::partAt(*scene, p.x, p.y, 0.0F)) == "evaporador") break;
    }
    twice(p.x, p.y);
    CHECK(selects(engine, "evaporador"));
    CHECK(waitFor([&] { return engine.flowPosition() < 0.0F; }));

    engine.selectPart("visor_liquido");
    CHECK(selects(engine, "visor_liquido"));
    CHECK(near("visor_liquido", 1.3F));
    engine.selectPart("nao_existe");
    CHECK(advances(engine));
    CHECK(engine.selection() == "visor_liquido");
    // Escolhida pela barra, o deslize segue dela.
    engine.stopMotion();
    engine.swipe(1, -1600.0F, 0.0F);
    CHECK(selects(engine, "solenoide"));
    CHECK(engine.failureReason().empty());
}

// Fundo: dois toques voltam ao circuito inteiro, com a camera levada a mao.
void doubleTapOnTheBackground() {
    const auto scene = scaleScene();
    runtime::EngineConfig c = sceneConfig();
    c.scene = scene;
    Engine engine(std::move(c));
    engine.setResumed(true);
    CHECK(attach(engine, headlessSurface, {1782, 822}));
    CHECK(advances(engine));
    // Um canto do mundo sem peca nem tubo.
    float ex = -1.0F, ey = -1.0F;
    for (float y = 0.05F; y < scene->height && ex < 0.0F; y += 0.05F) {
        for (float x = 0.05F; x < scene->width; x += 0.05F) {
            if (render2d::partAt(*scene, x, y, 0.08F) == 0 && render2d::flowNear(*scene, x, y, 0.08F, 1.0F) < 0.0F) {
                ex = x;
                ey = y;
                break;
            }
        }
    }
    CHECK(ex > 0.0F);
    {
        const auto [sx, sy] = onScreen(engine, *scene, ex, ey, 1782.0F, 822.0F);
        engine.zoom(2.0F, sx, sy);
    }
    CHECK(waitFor([&] { return engine.view().zoom > 1.9F; }));
    const auto [sx, sy] = onScreen(engine, *scene, ex, ey, 1782.0F, 822.0F);
    engine.tap(sx, sy);
    engine.doubleTap(sx, sy);
    CHECK(waitFor([&] { return engine.view().zoom == 1.0F; }));
    CHECK(engine.selection().empty());
}

// 2B.4-B: a vista em camadas e uma inspecao com imagens e escolha propria; o circuito volta como estava.
void layeredViewKeepsTheCircuit() {
    const auto base = loadScene("cena_referencia.bin");
    const auto [cx, cy] = areaCenter(*base, "compressor");
    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    {
        const auto [sx, sy] = onScreen(engine, *base, cx, cy);
        engine.tap(sx, sy);
    }
    CHECK(waitFor([&] { return !engine.selection().empty(); }));
    const std::string circuitPart = engine.selection();

    const auto view = layeredView();
    engine.openDetail(view, nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.worldWidth() == 1.0F && engine.selection().empty(); }));
    CHECK(engine.rendererBuilds() == 2);  // outras imagens: outro desenho
    CHECK(advances(engine));
    auto tapOn = [&](float x, float y) {
        const auto [sx, sy] = onScreen(engine, *view, x, y);
        engine.tap(sx, sy);
    };
    tapOn(0.30F, 0.50F);  // a carcaca, opaca, segura o toque
    CHECK(selects(engine, "carcaca"));
    engine.setLayerOpacity(1, 0.2F);
    tapOn(0.30F, 0.50F);  // transparente: o dedo alcanca a biela
    CHECK(selects(engine, "biela"));
    engine.tap(1.0F, 1.0F);
    CHECK(selects(engine, ""));
    tapOn(0.60F, 0.50F);
    CHECK(selects(engine, "biela"));

    // Cena nova do circuito enquanto a vista esta na tela: fica guardada e nao solta a escolha da vista.
    engine.updateScene(variant(*base, base->width, 100), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.selection() == "biela" && engine.worldWidth() == 1.0F);

    // Outra vista com a mesma peca: a escolha continua; o desenho e remontado pelas imagens novas.
    engine.openDetail(layeredView(96), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.selection() == "biela" && engine.rendererBuilds() == 3);
    CHECK(advances(engine));

    // Em segundo plano e sem superficie a vista continua sendo a vista.
    engine.setResumed(false);
    CHECK(framesWhileIdle(engine) == 0);
    engine.setResumed(true);
    CHECK(advances(engine));
    CHECK(engine.detachSurface(5s));
    CHECK(attach(engine));
    CHECK(advances(engine) && engine.worldWidth() == 1.0F);

    engine.closeDetail();
    CHECK(engine.waitCommands(5s));
    CHECK(waitFor([&] { return engine.worldWidth() == base->width; }) && advances(engine));
    CHECK(engine.selection() == circuitPart);

    // Imagem maior que o aparelho aceita: o pedido e ignorado e o circuito continua.
    auto huge = layeredView(8192 * 4);
    engine.openDetail(huge, nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(engine.worldWidth() == base->width && advances(engine));
    CHECK(engine.failureReason().empty());
}

// Vista aberta em segundo plano: o desenho so e montado na volta.
void layeredViewOpenedInBackground() {
    Engine engine(sceneConfig());
    engine.setResumed(true);
    CHECK(attach(engine));
    CHECK(advances(engine));
    engine.setResumed(false);
    engine.openDetail(layeredView(), nullptr);
    CHECK(engine.waitCommands(5s));
    CHECK(framesWhileIdle(engine) == 0);
    engine.setResumed(true);
    CHECK(advances(engine) && engine.worldWidth() == 1.0F);
    // GPU perdida com a vista aberta: a recuperacao remonta a vista, nao o circuito.
    const std::uint32_t builds = engine.rendererBuilds();
    engine.simulateDeviceLost();
    CHECK(waitFor([&] { return engine.rendererBuilds() > builds; }) && advances(engine));
    CHECK(engine.worldWidth() == 1.0F && engine.metrics().deviceLosses == 1);
    CHECK(engine.failureReason().empty());
}

// A PoC nao tem pecas: toque e inspecao nao fazem nada.
void pocIgnoresSelection() {
    Engine engine(config());
    engine.setResumed(true);
    CHECK(attach(engine));
    engine.tap(100.0F, 100.0F);
    engine.openDetail(loadScene("cena_referencia.bin"), nullptr);
    engine.closeDetail();
    CHECK(engine.waitCommands(5s));
    CHECK(advances(engine));
    CHECK(engine.selection().empty());
    CHECK(engine.failureReason().empty());
}

int main() {
    lifecycle();
    openCloseCycles();
    surfaceFailure();
    brokenShaders();
    pipelineCache();
    swapchainImagesFailure();
    swapchainImagesFailureInEngine();
    rotationWithStaleSystemSize();
    engineReportsSlowFramesInP95();
    sceneLifecycle();
    sceneFollowsOrientation();
    sceneUpdatesInPlace();
    sceneUpdateKeepsResize();
    sceneUpdatesAcrossLifecycle();
    pocIgnoresSceneUpdate();
    gesturesKeepMoving();
    selectionFollowsTheTap();
    detailViewKeepsTheCircuitFraming();
    scaleSceneApproaches();
    paceSlowsTheDrawingClock();
    swipeWalksTheCircuit();
    doubleTapAndPartsBar();
    doubleTapOnTheBackground();
    flowIsShown();
    tapOnTube();
    layeredViewKeepsTheCircuit();
    layeredViewOpenedInBackground();
    pocIgnoresSelection();
    CHECK(surfacesCreated > 20);
    CHECK(validationMessages == 0);
    return test::summary("vk_engine_surface_test");
}
