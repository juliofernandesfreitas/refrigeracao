#pragma once

// Apoio so de teste das vistas em camadas: atlas sintetico, movimento e captura do quadro.
#include <array>
#include <cmath>
#include <memory>
#include <vector>

#include "render2d/imagem.hpp"
#include "render2d/scene_renderer.hpp"
#include "vk_test_support.hpp"

namespace test {

inline constexpr std::uint32_t kSide = 400;

inline refsim::render2d::Atlas emptyAtlas(std::uint32_t width, std::uint32_t height) {
    refsim::render2d::Atlas a;
    a.width = width;
    a.height = height;
    a.rgba.assign(static_cast<std::size_t>(width) * height * 4, 0);
    a.ids.assign(static_cast<std::size_t>(width) * height, 0);
    return a;
}

inline void fill(refsim::render2d::Atlas& a, refsim::render2d::Region r, std::array<std::uint8_t, 4> color,
                 std::uint8_t id = 0) {
    for (std::uint32_t y = r.y; y < r.y + r.h; ++y) {
        for (std::uint32_t x = r.x; x < r.x + r.w; ++x) {
            const std::size_t p = static_cast<std::size_t>(y) * a.width + x;
            std::copy(color.begin(), color.end(), a.rgba.begin() + static_cast<std::ptrdiff_t>(p * 4));
            a.ids[p] = id;
        }
    }
}

/** Cena 1x1 de fundo branco, ainda sem formas. */
inline refsim::render2d::Scene whiteScene(std::shared_ptr<const refsim::render2d::Atlas> atlas) {
    refsim::render2d::Scene scene;
    scene.background[0] = scene.background[1] = scene.background[2] = scene.background[3] = 1.0F;
    scene.atlas = std::move(atlas);
    return scene;
}

/** Movimento de 1 ciclo por segundo em que o canal `channel` vale `value` na segunda metade do ciclo. */
inline float track(refsim::render2d::Scene& scene, std::uint32_t channel, float value) {
    using namespace refsim::render2d;
    for (std::uint32_t i = 0; i < kSamples; ++i) {
        float frame[kChannels] = {};
        frame[6] = 1.0F;  // opacidade
        if (i >= kSamples / 4 && i < 3 * kSamples / 4) frame[channel] = value;
        scene.table.insert(scene.table.end(), frame, frame + kChannels);
    }
    scene.levels.push_back(1);
    return static_cast<float>(scene.levels.size());
}

struct Picture {
    Image image;
    refsim::render2d::Camera2D camera;
    [[nodiscard]] const std::uint8_t* at(float x, float y) const {
        const auto s = camera.worldToScreen(x, y);
        return image.at(static_cast<std::uint32_t>(s.x), static_cast<std::uint32_t>(s.y));
    }
    [[nodiscard]] bool is(float x, float y, int r, int g, int b) const {
        const std::uint8_t* p = at(x, y);
        return std::abs(p[0] - r) <= 4 && std::abs(p[1] - g) <= 4 && std::abs(p[2] - b) <= 4;
    }
};

/** Um quadro por instante. `zoom` amplia em torno do centro. Vazio se o renderizador nao abriu. */
inline std::vector<Picture> pictures(refsim::rhi::Context& context, const Shaders& shaders,
                                     const refsim::render2d::Scene& scene, std::initializer_list<float> times,
                                     float zoom = 1.0F, std::uint32_t side = kSide) {
    refsim::render2d::SceneRenderer renderer(scene);
    std::string error;
    const bool ok = renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL,
                                  shaders.view(), std::string{}, error);
    CHECK(ok);
    if (!ok) return {};
    refsim::render2d::Camera2D camera;
    camera.setWorld(scene.width, scene.height);
    camera.resize(static_cast<float>(side), static_cast<float>(side));
    if (zoom != 1.0F) camera.setView(zoom, {scene.width * 0.5F, scene.height * 0.5F});
    Offscreen target(context, renderer.renderPass(), {side, side});
    std::vector<Picture> out;
    for (const float time : times) {
        Image img;
        img.width = img.height = side;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, time);
        });
        out.push_back({std::move(img), camera});
    }
    return out;
}

inline std::unique_ptr<refsim::rhi::Context> offscreenContext(std::atomic<std::uint32_t>& messages) {
    refsim::rhi::ContextConfig config;
    config.enableValidation = true;
    config.validationMessages = &messages;
    std::string error;
    auto context = refsim::rhi::Context::create(config, error);
    CHECK(context != nullptr);
    if (!context || !context->initDevice(VK_NULL_HANDLE, error)) {
        std::cerr << error << '\n';
        CHECK(false);
        return nullptr;
    }
    CHECK(context->validationEnabled());
    return context;
}

}  // namespace test
