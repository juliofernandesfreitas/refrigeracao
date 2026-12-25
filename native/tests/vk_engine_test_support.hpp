#pragma once

// Apoio aos testes do motor: superficie sem tela (VK_EXT_headless_surface), Validation Layers e esperas curtas.
#include <volk.h>

#include <atomic>
#include <chrono>
#include <functional>
#include <string>
#include <thread>

#include "runtime/engine.hpp"
#include "test_check.hpp"
#include "vk_test_support.hpp"

namespace test {

using refsim::runtime::Engine;
using refsim::runtime::EngineState;
using namespace std::chrono_literals;

inline std::atomic<std::uint32_t> validationMessages{0};
inline std::atomic<int> surfacesCreated{0};

inline VkSurfaceKHR headlessSurface(VkInstance instance) {
    VkHeadlessSurfaceCreateInfoEXT info{};
    info.sType = VK_STRUCTURE_TYPE_HEADLESS_SURFACE_CREATE_INFO_EXT;
    VkSurfaceKHR surface = VK_NULL_HANDLE;
    vkCreateHeadlessSurfaceEXT(instance, &info, nullptr, &surface);
    ++surfacesCreated;
    return surface;
}

inline refsim::runtime::EngineConfig config(const std::string& cachePath = {}) {
    const Shaders shaders = loadShaders();
    refsim::runtime::EngineConfig c;
    c.vertexShader = shaders.vert;
    c.fragmentShader = shaders.frag;
    c.pipelineCachePath = cachePath;
    c.enableValidation = true;
    c.validationMessages = &validationMessages;
    c.instanceExtensions = {VK_KHR_SURFACE_EXTENSION_NAME, VK_EXT_HEADLESS_SURFACE_EXTENSION_NAME};
    return c;
}

inline bool waitFor(const std::function<bool()>& done) {
    const auto limit = std::chrono::steady_clock::now() + 5s;
    while (std::chrono::steady_clock::now() < limit) {
        if (done()) return true;
        std::this_thread::sleep_for(2ms);
    }
    return done();
}

inline bool advances(const Engine& engine, std::uint64_t frames = 5) {
    const std::uint64_t start = engine.metrics().frames;
    return waitFor([&] { return engine.metrics().frames >= start + frames; });
}

/** Quadros desenhados em 150 ms, depois de o motor assentar. */
inline std::uint64_t framesWhileIdle(const Engine& engine) {
    std::this_thread::sleep_for(60ms);
    const std::uint64_t start = engine.metrics().frames;
    std::this_thread::sleep_for(150ms);
    return engine.metrics().frames - start;
}

/** Abre e espera o resultado: no aplicativo a resposta chega por aviso, aqui o teste espera. */
inline bool attach(Engine& engine, refsim::runtime::SurfaceFactory factory = headlessSurface,
                   VkExtent2D size = {360, 780}) {
    engine.attachSurface(std::move(factory), size);
    return engine.waitCommands(5s) && engine.state() != EngineState::Failed;
}

}  // namespace test
