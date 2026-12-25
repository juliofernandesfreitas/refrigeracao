// Desenho da cena do simulador no lavapipe: cores da BCCT nos tubos, texto, animacao e pre-rotation.
// REFSIM_DUMP_DIR=<pasta> grava as imagens em PPM (previa sem aparelho).
#include <cstdlib>

#include "render2d/scene_renderer.hpp"
#include "rhi/surface_policy.hpp"
#include "vk_test_support.hpp"

using namespace refsim;

namespace {

std::vector<std::uint8_t> readBytes(const std::string& path) {
    std::ifstream file(path, std::ios::binary);
    return {std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
}

using test::Image;

void dump(const Image& img, const std::string& name) {
    const char* dir = std::getenv("REFSIM_DUMP_DIR");
    if (dir == nullptr) return;
    std::ofstream out(std::string(dir) + "/" + name + ".ppm", std::ios::binary);
    out << "P6\n" << img.width << ' ' << img.height << "\n255\n";
    for (std::uint32_t y = 0; y < img.height; ++y) {
        for (std::uint32_t x = 0; x < img.width; ++x) {
            const std::uint8_t* p = img.at(x, y);
            out.put(static_cast<char>(p[0])).put(static_cast<char>(p[1])).put(static_cast<char>(p[2]));
        }
    }
}

int colorDistance(const std::uint8_t* a, const float* b) {
    int total = 0;
    for (int k = 0; k < 3; ++k) total += std::abs(static_cast<int>(a[k]) - static_cast<int>(b[k] * 255.0F));
    return total;
}

}  // namespace

int main(int argc, char** argv) {
    std::atomic<std::uint32_t> messages{0};
    std::string error;
    rhi::ContextConfig config;
    config.enableValidation = true;
    config.validationMessages = &messages;
    std::unique_ptr<rhi::Context> context = rhi::Context::create(config, error);
    CHECK(context != nullptr);
    if (!context || !context->initDevice(VK_NULL_HANDLE, error)) {
        std::cerr << error << '\n';
        CHECK(false);
        return test::summary("vk_scene_render_test");
    }
    CHECK(context->validationEnabled());

    const test::Shaders shaders = test::loadShaders("scene");
    const std::string path = argc > 1 ? argv[1] : std::string(REFSIM_TEST_DATA) + "/cena_referencia.bin";
    render2d::Scene scene;
    CHECK(render2d::decodeScene(readBytes(path), scene, error));
    const std::string name = argc > 2 ? argv[2] : "referencia";
    {
        render2d::SceneRenderer renderer(scene);
        CHECK(renderer.init(*context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                            std::string{}, error));
        constexpr std::uint32_t kW = 1080, kH = 1200;
        render2d::Camera2D camera;
        camera.setWorld(renderer.worldSize().x, renderer.worldSize().y);
        camera.resize(kW, kH);
        test::Offscreen target(*context, renderer.renderPass(), {kW, kH});
        auto draw = [&](test::Offscreen& on, VkSurfaceTransformFlagBitsKHR transform, float time) {
            Image img;
            img.width = on.extent.width;
            img.height = on.extent.height;
            img.rgba = on.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
                renderer.record(cmd, fb, on.extent, transform, camera, time);
            });
            return img;
        };
        const Image img = draw(target, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, 0.0F);
        dump(img, name);
        auto at = [&](float x, float y) {
            const auto s = camera.worldToScreen(x, y);
            return img.at(static_cast<std::uint32_t>(s.x), static_cast<std::uint32_t>(s.y));
        };

        // Fundo do tema no canto e a cor do fluido no meio de cada pedaco de tubo comprido e sem peca por cima.
        CHECK(colorDistance(img.at(2, 2), scene.background) < 6);
        int tubes = 0, matching = 0;
        for (const auto& shape : scene.shapes) {
            if (shape.kind != render2d::kShapeCapsule || (static_cast<int>(shape.flags) & 1) == 0) continue;
            ++tubes;
            const auto pixel = at((shape.geom[0] + shape.geom[2]) * 0.5F, (shape.geom[1] + shape.geom[3]) * 0.5F);
            if (colorDistance(pixel, shape.color) < 150) ++matching;
        }
        CHECK(tubes > 100);
        CHECK(matching > tubes * 3 / 4);

        // Texto: o rotulo "Condensador" tem tinta escura sobre o fundo claro.
        for (const auto& label : scene.labels) {
            if (label.text != "Condensador") continue;
            const float w = render2d::textWidth(label.text, label.size);
            int dark = 0;
            for (int i = 0; i <= 200; ++i) {
                const auto p = at(label.x - w * 0.5F + w * static_cast<float>(i) / 200.0F, label.y);
                if (p[0] + p[1] + p[2] < 300) ++dark;
            }
            CHECK(dark > 30);
        }

        // Os pulsos andam com o tempo.
        const Image later = draw(target, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, 0.3F);
        CHECK(img.rgba != later.rgba);

        // Pre-rotation: a imagem girada contem exatamente o mesmo desenho (REV-05).
        for (const VkSurfaceTransformFlagBitsKHR t :
             {VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR, VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR,
              VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR}) {
            test::Offscreen rotated(*context, renderer.renderPass(), rhi::swapchainExtent({kW, kH}, t));
            CHECK(test::rotatedDifference(img, draw(rotated, t, 0.0F), t) < 0.5);
        }

        // Zoom num ponto do condensador: continua desenhando nitido.
        camera.zoomAt(4.0F, kW * 0.5F, kH * 0.2F);
        dump(draw(target, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, 0.0F), name + "-zoom");
    }
    CHECK(messages == 0);
    return test::summary("vk_scene_render_test");
}
