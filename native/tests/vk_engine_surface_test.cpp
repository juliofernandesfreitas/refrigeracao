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

}  // namespace

int main() {
    lifecycle();
    openCloseCycles();
    surfaceFailure();
    brokenShaders();
    pipelineCache();
    CHECK(surfacesCreated > 20);
    CHECK(validationMessages == 0);
    return test::summary("vk_engine_surface_test");
}
