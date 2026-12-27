// Desenho da cena do simulador no lavapipe: cores da BCCT nos tubos, texto, animacao e pre-rotation.
// REFSIM_DUMP_DIR=<pasta> grava as imagens em PPM (previa sem aparelho).
#include <algorithm>
#include <cmath>
#include <cstdlib>

#include "render2d/scene_renderer.hpp"
#include "render2d/selecao.hpp"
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

// No eixo do tubo o shader desenha cor * 1,05 mais o pulso de fluxo (um clareamento de 0 a 0,28).
bool isTubeColor(const std::uint8_t* pixel, const float* color) {
    for (int step = 0; step <= 28; ++step) {
        float expected[3];
        for (int k = 0; k < 3; ++k) expected[k] = std::min(1.0F, color[k] * 1.05F + static_cast<float>(step) / 100.0F);
        if (colorDistance(pixel, expected) < 45) return true;
    }
    return false;
}

// Ha uma peca opaca (geada, componente, alerta) desenhada depois do tubo i por cima deste ponto?
bool covered(const render2d::Scene& scene, std::size_t i, float x, float y) {
    for (std::size_t j = i + 1; j < scene.shapes.size(); ++j) {
        const render2d::Shape& s = scene.shapes[j];
        if ((static_cast<int>(s.flags) & 1) != 0 || s.color[3] < 0.5F) continue;
        if (s.kind == render2d::kShapeCapsule) {
            const float ax = s.geom[2] - s.geom[0], ay = s.geom[3] - s.geom[1];
            const float len2 = ax * ax + ay * ay;
            float h = len2 > 0.0F ? ((x - s.geom[0]) * ax + (y - s.geom[1]) * ay) / len2 : 0.0F;
            h = std::min(1.0F, std::max(0.0F, h));
            if (std::hypot(x - s.geom[0] - ax * h, y - s.geom[1] - ay * h) <= s.radius) return true;
        } else {
            const float dx = std::fabs(x - s.geom[0]), dy = std::fabs(y - s.geom[1]);
            if (dx > s.geom[2] || dy > s.geom[3]) continue;
            // Caixa so com contorno cobre apenas a borda.
            if (s.border <= 0.0F || dx > s.geom[2] - s.border || dy > s.geom[3] - s.border) return true;
        }
    }
    return false;
}

// Uma forma parada, com 1 ciclo por segundo, para os testes abaixo.
render2d::Shape solid(float kind, float g0, float g1, float g2, float g3, float radius = 0.0F) {
    render2d::Shape s{};
    s.geom[0] = g0;
    s.geom[1] = g1;
    s.geom[2] = g2;
    s.geom[3] = g3;
    s.kind = kind;
    s.radius = radius;
    s.color[0] = s.color[1] = s.color[2] = s.color[3] = 1.0F;
    s.tau0 = 6.28318530718F;
    s.movementScale = 1.0F;
    return s;
}

// Acrescenta um movimento em que o canal `channel` vale `value` na segunda metade do ciclo (opacidade: 1 fora dela).
float track(render2d::Scene& scene, std::uint32_t channel, float value) {
    for (std::uint32_t i = 0; i < render2d::kSamples; ++i) {
        float frame[render2d::kChannels] = {};
        frame[6] = 1.0F;
        if (i >= render2d::kSamples / 4 && i < 3 * render2d::kSamples / 4) frame[channel] = value;
        scene.table.insert(scene.table.end(), frame, frame + render2d::kChannels);
    }
    scene.levels.push_back(0);
    return static_cast<float>(scene.levels.size());
}

struct Picture {
    Image image;
    render2d::Camera2D camera;
    [[nodiscard]] const std::uint8_t* at(float x, float y) const {
        const auto s = camera.worldToScreen(x, y);
        return image.at(static_cast<std::uint32_t>(s.x), static_cast<std::uint32_t>(s.y));
    }
    [[nodiscard]] bool lit(float x, float y) const { return at(x, y)[1] > 150; }
};

std::vector<Picture> picture(rhi::Context& context, const test::Shaders& shaders, const render2d::Scene& scene,
                             std::initializer_list<float> times) {
    render2d::SceneRenderer renderer(scene);
    std::string error;
    CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                        std::string{}, error));
    render2d::Camera2D camera;
    camera.setWorld(1.0F, 1.0F);
    camera.resize(500, 500);
    test::Offscreen target(context, renderer.renderPass(), {500, 500});
    std::vector<Picture> out;
    for (const float time : times) {
        Image img;
        img.width = img.height = 500;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, time);
        });
        out.push_back({std::move(img), camera});
    }
    return out;
}

// Cada canal da tabela, a escala do grupo, o pivo e o efeito PERCURSO, em instantes conhecidos.
void testMovimentos(rhi::Context& context, const test::Shaders& shaders) {
    const float box = render2d::kShapeBox, capsule = render2d::kShapeCapsule;
    render2d::Scene scene;
    // ty com escala 2: a caixa desce 0,1.
    auto moved = solid(box, 0.10F, 0.10F, 0.02F, 0.02F);
    moved.movement = track(scene, 1, 0.05F);
    moved.movementScale = 2.0F;
    scene.shapes.push_back(moved);
    // ey estica so o segundo ponto da capsula: ela cresce ate y = 0,4.
    auto stretched = solid(capsule, 0.35F, 0.15F, 0.35F, 0.25F, 0.012F);
    stretched.movement = track(scene, 3, 0.15F);
    scene.shapes.push_back(stretched);
    // mistura leva do vermelho ao azul.
    auto mixed = solid(box, 0.55F, 0.12F, 0.03F, 0.03F);
    mixed.color[1] = mixed.color[2] = 0.0F;
    mixed.color2[2] = mixed.color2[3] = 1.0F;
    mixed.movement = track(scene, 5, 1.0F);
    scene.shapes.push_back(mixed);
    // angulo: um quarto de volta para baixo, em torno de (0,10; 0,60).
    auto blade = solid(capsule, 0.10F, 0.60F, 0.20F, 0.60F, 0.008F);
    blade.movement = track(scene, 4, 1.5708F);
    blade.pivotX = 0.10F;
    blade.pivotY = 0.60F;
    scene.shapes.push_back(blade);
    // opacidade 0 apaga.
    auto hidden = solid(box, 0.80F, 0.12F, 0.03F, 0.03F);
    hidden.movement = track(scene, 6, 0.0F);
    scene.shapes.push_back(hidden);
    // PERCURSO (256): metade do caminho em meio ciclo; fora da janela nao aparece.
    auto particle = solid(box, 0.40F, 0.60F, 0.02F, 0.02F, 0.02F);
    particle.flags = 256.0F;
    particle.color2[1] = 1.0F;
    particle.f0 = particle.f1 = 0.60F;
    scene.shapes.push_back(particle);
    auto late = solid(box, 0.80F, 0.60F, 0.02F, 0.02F, 0.02F);
    late.flags = 256.0F;
    late.color2[0] = 0.6F;
    late.color2[1] = 0.9F;
    late.f0 = 0.80F;
    late.f1 = 0.70F;
    scene.shapes.push_back(late);

    // Quadrilatero inteiro no PERCURSO e no GIRA (4): os quatro vertices andam juntos.
    auto walking = solid(render2d::kShapeQuad, 0.10F, 0.82F, 0.16F, 0.82F);
    walking.p[0] = 0.16F;
    walking.p[1] = 0.88F;
    walking.p[2] = 0.10F;
    walking.p[3] = 0.88F;
    walking.flags = 256.0F;
    walking.color2[1] = 1.0F;
    walking.f0 = 0.30F;
    walking.f1 = 0.82F;
    scene.shapes.push_back(walking);
    auto spinning = solid(render2d::kShapeQuad, 0.70F, 0.84F, 0.80F, 0.84F);
    spinning.p[0] = 0.80F;
    spinning.p[1] = 0.90F;
    spinning.p[2] = 0.70F;
    spinning.p[3] = 0.90F;
    spinning.flags = 4.0F;
    spinning.f0 = 0.70F;
    spinning.f1 = 0.84F;
    scene.shapes.push_back(spinning);

    const auto frames = picture(context, shaders, scene, {0.0F, 0.5F});
    const Picture& start = frames[0];
    const Picture& half = frames[1];
    CHECK(start.lit(0.10F, 0.10F) && !half.lit(0.10F, 0.10F) && half.lit(0.10F, 0.20F));
    CHECK(!start.lit(0.35F, 0.38F) && half.lit(0.35F, 0.38F) && half.lit(0.35F, 0.16F));
    CHECK(start.at(0.55F, 0.12F)[0] > 180 && start.at(0.55F, 0.12F)[2] < 80);
    CHECK(half.at(0.55F, 0.12F)[2] > 180 && half.at(0.55F, 0.12F)[0] < 80);
    CHECK(start.lit(0.18F, 0.60F) && !half.lit(0.18F, 0.60F) && half.lit(0.10F, 0.68F));
    CHECK(start.lit(0.80F, 0.12F) && !half.lit(0.80F, 0.12F));
    CHECK(half.lit(0.50F, 0.60F) && !half.lit(0.40F, 0.60F));
    CHECK(!start.lit(0.80F, 0.60F) && !half.lit(0.80F, 0.60F));
    CHECK(half.lit(0.23F, 0.85F) && !half.lit(0.13F, 0.85F));
    CHECK(start.lit(0.75F, 0.87F) && !half.lit(0.75F, 0.87F) && half.lit(0.65F, 0.81F));
}

// Arco, quadrilatero, caixa girada e os materiais (so aparencia).
void testFormasEMateriais(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene;
    // Arco de meia volta por baixo do centro (y para baixo), raio 0,08 e espessura 0,02.
    auto arc = solid(render2d::kShapeArc, 0.15F, 0.15F, 0.08F, 0.08F, 0.01F);
    arc.p[1] = 3.14159265F;
    scene.shapes.push_back(arc);
    // Trapezio (cone de uma agulha).
    auto quad = solid(render2d::kShapeQuad, 0.35F, 0.10F, 0.55F, 0.10F);
    quad.p[0] = 0.47F;
    quad.p[1] = 0.25F;
    quad.p[2] = 0.43F;
    quad.p[3] = 0.25F;
    scene.shapes.push_back(quad);
    // Triangulo (vertice repetido), so o contorno.
    auto triangle = solid(render2d::kShapeQuad, 0.65F, 0.25F, 0.75F, 0.08F);
    triangle.p[0] = 0.85F;
    triangle.p[1] = 0.25F;
    triangle.p[2] = 0.65F;
    triangle.p[3] = 0.25F;
    triangle.border = 0.012F;
    scene.shapes.push_back(triangle);
    // Caixa 0,2 x 0,04 girada um quarto de volta.
    auto turned = solid(render2d::kShapeBox, 0.15F, 0.50F, 0.10F, 0.02F);
    turned.p[0] = 1.57079633F;
    scene.shapes.push_back(turned);
    // Secao hachurada: branco com linhas azuis a cada 0,02.
    auto hatch = solid(render2d::kShapeBox, 0.45F, 0.50F, 0.10F, 0.10F);
    hatch.color2[2] = hatch.color2[3] = 1.0F;
    hatch.material = 2.0F;
    hatch.hatch = 0.02F;
    scene.shapes.push_back(hatch);
    // Chapado nao tem a luz de cima; metal brilha no meio da largura.
    auto flat = solid(render2d::kShapeBox, 0.75F, 0.50F, 0.08F, 0.10F);
    flat.color[0] = flat.color[1] = flat.color[2] = 0.5F;
    flat.material = 1.0F;
    scene.shapes.push_back(flat);
    auto metal = flat;
    metal.geom[1] = 0.80F;
    metal.geom[2] = 0.04F;
    metal.material = 5.0F;
    scene.shapes.push_back(metal);

    const auto frames = picture(context, shaders, scene, {0.0F});
    const Picture& p = frames[0];
    CHECK(p.lit(0.15F, 0.23F) && !p.lit(0.15F, 0.07F) && !p.lit(0.15F, 0.15F) && p.lit(0.23F, 0.151F));
    CHECK(p.lit(0.45F, 0.17F) && p.lit(0.38F, 0.11F) && !p.lit(0.37F, 0.23F) && !p.lit(0.53F, 0.23F));
    CHECK(p.lit(0.75F, 0.246F) && !p.lit(0.75F, 0.19F) && !p.lit(0.66F, 0.12F));
    CHECK(p.lit(0.15F, 0.42F) && !p.lit(0.23F, 0.50F));
    int white = 0, blue = 0;
    for (int i = 0; i < 100; ++i) {
        const std::uint8_t* c = p.at(0.37F + 0.0016F * static_cast<float>(i), 0.50F);
        white += c[0] > 200 ? 1 : 0;
        blue += c[0] < 60 && c[2] > 200 ? 1 : 0;
    }
    CHECK(white > 40 && blue > 8);
    CHECK(std::abs(p.at(0.75F, 0.42F)[1] - p.at(0.75F, 0.58F)[1]) <= 1);
    CHECK(p.at(0.75F, 0.80F)[1] > p.at(0.713F, 0.80F)[1] + 30);
}

// 2A: trocar a cena no mesmo desenho (buffer reaproveitado ou maior) da a mesma imagem de um desenho novo.
void testTrocaDeCena(rhi::Context& context, const test::Shaders& shaders, const render2d::Scene& original) {
    render2d::Scene menor = original;
    menor.shapes.resize(menor.shapes.size() / 2);
    menor.labels.resize(1);
    menor.background[0] = 0.1F;
    menor.table.clear();  // sem movimentos: as formas que tinham um ficam paradas
    menor.levels.clear();
    for (render2d::Shape& shape : menor.shapes) shape.movement = 0.0F;
    render2d::Scene maior = original;
    maior.shapes.insert(maior.shapes.end(), original.shapes.begin(), original.shapes.end());
    auto extra = solid(render2d::kShapeBox, 0.5F, 0.5F, 0.3F, 0.3F);
    extra.color[1] = 0.0F;
    maior.shapes.push_back(extra);

    std::string error;
    auto make = [&](const render2d::Scene& scene) {
        auto renderer = std::make_unique<render2d::SceneRenderer>(scene);
        CHECK(renderer->init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                             std::string{}, error));
        return renderer;
    };
    const auto reused = make(original);
    const VkRenderPass renderPass = reused->renderPass();
    render2d::Camera2D camera;
    camera.setWorld(original.width, original.height);
    camera.resize(600, 700);
    test::Offscreen target(context, renderPass, {600, 700});
    auto draw = [&](const render2d::SceneRenderer& renderer) {
        return target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.37F);
        });
    };
    const auto before = draw(*reused);
    // Menor, maior que o buffer, e de volta.
    for (const render2d::Scene* next : std::initializer_list<const render2d::Scene*>{&menor, &maior, &original}) {
        CHECK(reused->update(*next));
        CHECK(reused->renderPass() == renderPass);  // nada foi recriado
        const auto fresh = make(*next);
        CHECK(draw(*reused) == draw(*fresh));
    }
    CHECK(draw(*reused) == before);
}

// 2B.3: a moldura de foco tem a mesma espessura na tela com qualquer aproximacao.
void testDestaque(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene;
    scene.parts = {"a"};
    scene.areas = {{1, 0.3F, 0.3F, 0.4F, 0.4F}};
    const render2d::Scene shown = render2d::highlighted(scene, 1);
    render2d::SceneRenderer renderer(shown);
    std::string error;
    CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                        std::string{}, error));
    test::Offscreen target(context, renderer.renderPass(), {500, 500});
    // Largura, em pixels, do braco vertical do canto de cima a esquerda (x = 0,29), na altura y = 0,33.
    auto width = [&](float zoom) {
        render2d::Camera2D camera;
        camera.setWorld(1.0F, 1.0F);
        camera.resize(500, 500);
        camera.setView(zoom, {zoom > 1.0F ? 0.33F : 0.5F, zoom > 1.0F ? 0.33F : 0.5F});
        Image img;
        img.width = img.height = 500;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.0F);
        });
        const auto at = camera.worldToScreen(0.29F, 0.33F);
        int lit = 0;
        for (int dx = -12; dx <= 12; ++dx) {
            const std::uint8_t* p = img.at(static_cast<std::uint32_t>(at.x + static_cast<float>(dx)),
                                           static_cast<std::uint32_t>(at.y));
            lit += p[2] > 180 ? 1 : 0;
        }
        return lit;
    };
    const int near = width(1.0F), zoomed = width(4.0F);
    CHECK(near >= 1 && near <= 4);
    CHECK(zoomed >= 1 && std::abs(zoomed - near) <= 1);
}

}  // namespace

/** O driver Adreno 830 recusou o programa unico de 638 kB: cada familia fica num programa pequeno. */
void testSplitPrograms(const test::Shaders& shaders) {
    const std::span<const std::uint32_t> all = shaders.view().frag;
    const auto programs = render2d::splitModules(all);
    CHECK(programs.size() == 7);
    std::size_t words = 0;
    for (const auto& program : programs) {
        CHECK(program.size_bytes() <= 300000);
        words += program.size();
    }
    CHECK(words == all.size());
    CHECK(!programs.empty() && render2d::splitModules(all.first(programs[0].size() + 3)).empty());  // cortado
    CHECK(render2d::splitModules(all.subspan(1)).empty());
    CHECK(render2d::splitModules({}).empty());
}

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

        // Fundo do tema no canto e a cor do fluido no meio de cada pedaco de tubo descoberto.
        CHECK(colorDistance(img.at(2, 2), scene.background) < 6);
        int tubes = 0, matching = 0;
        for (std::size_t i = 0; i < scene.shapes.size(); ++i) {
            const render2d::Shape& shape = scene.shapes[i];
            if (shape.kind != render2d::kShapeCapsule || (static_cast<int>(shape.flags) & 1) == 0) continue;
            const float x = (shape.geom[0] + shape.geom[2]) * 0.5F, y = (shape.geom[1] + shape.geom[3]) * 0.5F;
            if (covered(scene, i, x, y)) continue;
            ++tubes;
            const std::uint8_t* pixel = at(x, y);
            const bool hunting = (static_cast<int>(shape.flags) & 2) != 0;
            if (isTubeColor(pixel, shape.color) || (hunting && isTubeColor(pixel, shape.color2))) ++matching;
        }
        CHECK(tubes > 100);
        CHECK(matching > tubes * 95 / 100);
        std::cout << "tubos descobertos: " << tubes << ", na cor do fluido: " << matching << '\n';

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
    testSplitPrograms(shaders);
    testMovimentos(*context, shaders);
    testFormasEMateriais(*context, shaders);
    testTrocaDeCena(*context, shaders, scene);
    testDestaque(*context, shaders);
    CHECK(messages == 0);
    return test::summary("vk_scene_render_test");
}
