// Desenha o circuito sintetico numa imagem (lavapipe + Validation Layers) e confere os pixels.
#include <algorithm>
#include <atomic>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <string>
#include <vector>

#include "render2d/camera2d.hpp"
#include "render2d/tube_renderer.hpp"
#include "rhi/context.hpp"
#include "rhi/surface_policy.hpp"
#include "test_check.hpp"
#include "vk_test_support.hpp"

using namespace refsim;

namespace {

constexpr std::uint32_t kW = 360;
constexpr std::uint32_t kH = 780;

struct Image {
    std::uint32_t width = 0, height = 0;
    std::vector<std::uint8_t> rgba;
    const std::uint8_t* at(std::uint32_t x, std::uint32_t y) const { return rgba.data() + (y * width + x) * 4U; }
    int brightness(std::uint32_t x, std::uint32_t y) const {
        const std::uint8_t* p = at(x, y);
        return p[0] + p[1] + p[2];
    }
};

Image render(test::Offscreen& target, render2d::TubeRenderer& renderer, VkSurfaceTransformFlagBitsKHR transform,
             const render2d::Camera2D& camera) {
    Image img;
    img.width = target.extent.width;
    img.height = target.extent.height;
    img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
        renderer.record(cmd, fb, target.extent, transform, camera, 0.0F);
    });
    return img;
}

/** Diferenca media por canal entre a imagem identidade e a girada, mapeando cada pixel logico. */
double rotatedDifference(const Image& identity, const Image& rotated, VkSurfaceTransformFlagBitsKHR t) {
    double total = 0.0;
    for (std::uint32_t v = 0; v < identity.height; ++v) {
        for (std::uint32_t u = 0; u < identity.width; ++u) {
            std::uint32_t x = u, y = v;
            if (t == VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR) {
                x = identity.height - 1 - v;
                y = u;
            } else if (t == VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR) {
                x = identity.width - 1 - u;
                y = identity.height - 1 - v;
            } else {
                x = v;
                y = identity.width - 1 - u;
            }
            for (int c = 0; c < 3; ++c) total += std::abs(identity.at(u, v)[c] - rotated.at(x, y)[c]);
        }
    }
    return total / (static_cast<double>(identity.width) * identity.height * 3.0);
}

}  // namespace

int main() {
    std::atomic<std::uint32_t> validationMessages{0};
    std::string error;
    rhi::ContextConfig config;
    config.enableValidation = true;
    config.validationMessages = &validationMessages;
    std::unique_ptr<rhi::Context> context = rhi::Context::create(config, error);
    CHECK(context != nullptr);
    if (!context || !context->initDevice(VK_NULL_HANDLE, error)) {
        std::cerr << error << '\n';
        CHECK(false);
        return test::summary("vk_render_test");
    }
    CHECK(context->validationEnabled());

    render2d::Camera2D camera;
    camera.resize(kW, kH);
    const auto path = render2d::buildTubePath();

    {
        render2d::TubeRenderer renderer;
        const test::Shaders shaders = test::loadShaders();
        CHECK(renderer.init(*context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                            std::string{}, error));
        test::Offscreen portrait(*context, renderer.renderPass(), {kW, kH});
        const Image img = render(portrait, renderer, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera);

        // Fundo preto no meio (nao ha tubo) e tubo colorido sobre o trajeto de cada trecho.
        const auto middle = camera.worldToScreen(0.5F, 0.73F);
        CHECK(img.brightness(static_cast<std::uint32_t>(middle.x), static_cast<std::uint32_t>(middle.y)) == 0);
        for (const auto& primitive : path) {
            const auto world = render2d::pointAt(primitive, 0.5F);
            const auto s = camera.worldToScreen(world.x, world.y);
            CHECK(img.brightness(static_cast<std::uint32_t>(s.x), static_cast<std::uint32_t>(s.y)) > 60);
        }

        // Mapa de cor continuo: descarga avermelhada, baixa pressao azulada.
        auto colorOf = [&](std::size_t index) {
            const auto world = render2d::pointAt(path[index], 0.5F);
            const auto s = camera.worldToScreen(world.x, world.y);
            return img.at(static_cast<std::uint32_t>(s.x), static_cast<std::uint32_t>(s.y));
        };
        CHECK(colorOf(0)[0] > colorOf(0)[2] + 40);
        CHECK(colorOf(10)[2] > colorOf(10)[0] + 40);

        // Pre-rotation: a imagem girada contem exatamente o mesmo desenho (REV-05).
        for (const VkSurfaceTransformFlagBitsKHR t :
             {VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR, VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR,
              VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR}) {
            test::Offscreen rotated(*context, renderer.renderPass(), rhi::swapchainExtent({kW, kH}, t));
            const Image turned = render(rotated, renderer, t, camera);
            CHECK(rotatedDifference(img, turned, t) < 0.5);
        }

        // Zoom 16x: a borda continua nitida (no maximo 2 pixels de transicao de cada lado).
        render2d::Camera2D zoomed = camera;
        const auto focus = render2d::pointAt(path[0], 0.5F);
        const auto focusScreen = zoomed.worldToScreen(focus.x, focus.y);
        zoomed.zoomAt(16.0F, focusScreen.x, focusScreen.y);
        const Image close = render(portrait, renderer, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, zoomed);
        const auto at = zoomed.worldToScreen(focus.x, focus.y);
        const auto column = static_cast<std::uint32_t>(at.x);
        const float halfPx = render2d::kTubeHalfWidth * zoomed.scale();
        const auto top = static_cast<std::uint32_t>(at.y - halfPx);
        CHECK(close.brightness(column, top - 4) == 0);
        const int inside = close.brightness(column, top + 4);
        CHECK(inside > 60);
        int transition = 0;
        for (std::uint32_t y = top - 4; y <= top + 4; ++y) {
            const int b = close.brightness(column, y);
            if (b > 8 && b < inside - 40) ++transition;
        }
        CHECK(transition <= 2);

        // As setas de fluxo tambem tem borda suavizada: nenhum salto brusco entre pixels vizinhos no eixo.
        const auto row = static_cast<std::uint32_t>(at.y);
        int largestStep = 0;
        for (std::uint32_t x = 1; x + 1 < kW; ++x) {
            largestStep = std::max(largestStep, std::abs(close.brightness(x + 1, row) - close.brightness(x, row)));
        }
        std::cout << "maior salto entre pixels no eixo: " << largestStep << '\n';
        CHECK(largestStep <= 90);
    }

    context.reset();
    CHECK(validationMessages == 0);
    return test::summary("vk_render_test");
}
