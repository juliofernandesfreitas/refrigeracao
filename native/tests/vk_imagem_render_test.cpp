// Vistas em camadas (imagens) no lavapipe, com Validation Layers: cor, transparencia, borda, movimento e zoom;
// toque por pixel e contorno da peca.
// Com argumentos <pasta de vista.py --cru> <pasta de saida>, desenha tambem as vistas reais em PPM (avaliacao).
#include <algorithm>
#include <fstream>
#include <iostream>
#include <memory>

#include "render2d/imagem.hpp"
#include "render2d/scene_renderer.hpp"
#include "render2d/selecao.hpp"
#include "render2d/vista.hpp"
#include "vk_imagem_test_support.hpp"

using namespace refsim;
using test::Picture;

namespace {

constexpr render2d::Region kRed{4, 4, 16, 16}, kGreen{28, 4, 16, 16}, kHalf{52, 4, 16, 16}, kBar{76, 4, 16, 16};

/** Atlas de teste: vermelho, verde a 50%, meio vermelho e meio vazio, e uma barra preta deitada. */
std::shared_ptr<const render2d::Atlas> atlas() {
    auto a = std::make_shared<render2d::Atlas>(test::emptyAtlas(96, 24));
    test::fill(*a, kRed, {255, 0, 0, 255});
    test::fill(*a, kGreen, {0, 128, 0, 128});  // pre-multiplicado: verde puro a 50%
    test::fill(*a, {kHalf.x, kHalf.y, 8, 16}, {255, 0, 0, 255});
    test::fill(*a, {kBar.x, kBar.y + 6, 16, 4}, {0, 0, 0, 255});
    return a;
}

void testDesenho(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene = test::whiteScene(atlas());
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kRed, 0.15F, 0.15F, 0.08F, 0.08F));
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kGreen, 0.40F, 0.15F, 0.08F, 0.08F));
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kHalf, 0.65F, 0.15F, 0.10F, 0.10F));
    // Giro de um quarto de volta em torno do proprio centro, na segunda metade do ciclo.
    auto bar = render2d::imageShape(*scene.atlas, kBar, 0.15F, 0.60F, 0.08F, 0.08F);
    bar.movement = test::track(scene, 4, 1.5708F);
    bar.pivotX = 0.15F;
    bar.pivotY = 0.60F;
    scene.shapes.push_back(bar);
    // Translacao em x.
    auto moving = render2d::imageShape(*scene.atlas, kRed, 0.45F, 0.60F, 0.05F, 0.05F);
    moving.movement = test::track(scene, 0, 0.20F);
    scene.shapes.push_back(moving);
    auto faint = render2d::imageShape(*scene.atlas, kRed, 0.80F, 0.85F, 0.08F, 0.08F);
    faint.color[3] = 0.25F;
    scene.shapes.push_back(faint);

    const auto frames = test::pictures(context, shaders, scene, {0.0F, 0.5F});
    CHECK(frames.size() == 2);
    if (frames.size() != 2) return;
    const Picture& start = frames[0];
    const Picture& half = frames[1];

    CHECK(start.is(0.15F, 0.15F, 255, 0, 0));
    CHECK(start.is(0.29F, 0.15F, 255, 255, 255));   // fora de qualquer imagem: fundo
    CHECK(start.is(0.40F, 0.15F, 127, 255, 127));   // verde a 50% sobre branco
    CHECK(start.is(0.80F, 0.85F, 255, 191, 191));   // opacidade 0,25
    // Na borda entre o opaco e o vazio a cor continua vermelha (sem franja escura do alfa nao multiplicado).
    const std::uint8_t* edge = start.at(0.65F, 0.15F);
    CHECK(edge[0] > 240 && edge[1] > 60 && edge[1] < 210);

    CHECK(start.is(0.21F, 0.60F, 0, 0, 0) && start.is(0.15F, 0.66F, 255, 255, 255));
    CHECK(half.is(0.15F, 0.66F, 0, 0, 0) && half.is(0.21F, 0.60F, 255, 255, 255));
    CHECK(start.is(0.45F, 0.60F, 255, 0, 0) && half.is(0.45F, 0.60F, 255, 255, 255) && half.is(0.65F, 0.60F, 255, 0, 0));
}

void testZoom(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene = test::whiteScene(atlas());
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kRed, 0.50F, 0.50F, 0.10F, 0.10F));
    const auto near = test::pictures(context, shaders, scene, {0.0F}, 4.0F);
    CHECK(near.size() == 1);
    if (near.size() != 1) return;
    CHECK(near[0].is(0.58F, 0.58F, 255, 0, 0));
    CHECK(near[0].is(0.615F, 0.50F, 255, 255, 255));
}

void testRecusas(rhi::Context& context, const test::Shaders& shaders) {
    std::string error;
    // Atlas maior que o aparelho aceita.
    auto huge = std::make_shared<render2d::Atlas>();
    huge->width = context.properties().limits.maxImageDimension2D + 1;
    huge->height = 1;
    huge->rgba.assign(static_cast<std::size_t>(huge->width) * 4, 0);
    huge->ids.assign(huge->width, 0);
    // Atlas com dados que nao batem com o tamanho.
    auto torn = std::make_shared<render2d::Atlas>(test::emptyAtlas(8, 8));
    torn->rgba.resize(10);
    for (const auto& bad : {huge, torn}) {
        render2d::SceneRenderer renderer(test::whiteScene(bad));
        CHECK(!renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                             std::string{}, error));
    }
    // Trocar as imagens pede outro renderizador: update() recusa e a cena anterior continua.
    render2d::SceneRenderer renderer(test::whiteScene(atlas()));
    CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                        std::string{}, error));
    CHECK(!renderer.update(test::whiteScene(atlas())));
}

constexpr render2d::Region kWhole{4, 4, 24, 24}, kLeft{36, 4, 24, 24};

/** "a": quadrado vermelho inteiro; "b": so a metade esquerda do recorte, azul. */
std::shared_ptr<const render2d::Atlas> partsAtlas() {
    auto a = std::make_shared<render2d::Atlas>(test::emptyAtlas(64, 32));
    test::fill(*a, kWhole, {255, 0, 0, 255}, 1);
    test::fill(*a, {kLeft.x, kLeft.y, 12, 24}, {0, 0, 255, 255}, 2);
    return a;
}

render2d::Scene partsScene() {
    render2d::Scene scene = test::whiteScene(partsAtlas());
    scene.parts = {"a", "b"};
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kWhole, 0.40F, 0.40F, 0.20F, 0.20F));
    scene.shapes.push_back(render2d::imageShape(*scene.atlas, kLeft, 0.50F, 0.40F, 0.20F, 0.20F));
    return scene;
}

void testToque() {
    render2d::Scene scene = partsScene();
    CHECK(render2d::partAt(scene, 0.35F, 0.40F) == 2);  // a metade pintada de "b" fica por cima
    CHECK(render2d::partAt(scene, 0.55F, 0.40F) == 1);  // na metade vazia o dedo alcanca "a"
    CHECK(render2d::partAt(scene, 0.25F, 0.40F) == 1);
    CHECK(render2d::partAt(scene, 0.85F, 0.85F) == 0);
    CHECK(render2d::partAt(scene, 0.60F + render2d::kTapSlack * 0.5F, 0.40F) == 1);  // folga do dedo
    CHECK(render2d::partAt(scene, 0.63F, 0.40F) == 0);
    scene.shapes[1].color[3] = 0.3F;  // camada transparente nao segura o toque
    CHECK(render2d::partAt(scene, 0.35F, 0.40F) == 1);
}

/** O toque tem de responder o mesmo que o desenho mostra, tambem em peca que anda e gira. */
void testToqueMovel(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene = test::whiteScene(partsAtlas());
    scene.parts = {"a"};
    auto part = render2d::imageShape(*scene.atlas, kWhole, 0.40F, 0.40F, 0.20F, 0.08F);
    part.movement = test::track(scene, 4, 0.9F);
    part.pivotX = 0.30F;
    part.pivotY = 0.45F;
    scene.shapes.push_back(part);
    auto moving = render2d::imageShape(*scene.atlas, kWhole, 0.65F, 0.70F, 0.06F, 0.06F);
    moving.movement = test::track(scene, 0, -0.15F);
    scene.shapes.push_back(moving);
    auto spinning = render2d::imageShape(*scene.atlas, kWhole, 0.80F, 0.20F, 0.09F, 0.03F);
    spinning.flags = 4.0F;  // GIRA em torno de (f0, f1)
    spinning.f0 = 0.80F;
    spinning.f1 = 0.20F;
    spinning.tau0 = 1.3F;
    scene.shapes.push_back(spinning);

    const auto frames = test::pictures(context, shaders, scene, {0.0F, 0.5F, 0.9F});
    CHECK(frames.size() == 3);
    const float times[] = {0.0F, 0.5F, 0.9F};
    for (std::size_t f = 0; f < frames.size(); ++f) {
        int inside = 0, wrong = 0;
        for (std::uint32_t y = 3; y < test::kSide - 3; y += 5) {
            for (std::uint32_t x = 3; x < test::kSide - 3; x += 5) {
                const bool red = frames[f].image.at(x, y)[1] < 128;
                // Pixels sobre a borda ficam de fora: la o arredondamento decide.
                bool border = false;
                for (int dy = -2; dy <= 2; ++dy) {
                    for (int dx = -2; dx <= 2; ++dx) {
                        border = border || (frames[f].image.at(x + static_cast<std::uint32_t>(dx),
                                                               y + static_cast<std::uint32_t>(dy))[1] < 128) != red;
                    }
                }
                if (border) continue;
                const auto world = frames[f].camera.screenToWorld(static_cast<float>(x) + 0.5F, static_cast<float>(y) + 0.5F);
                inside += red ? 1 : 0;
                wrong += (render2d::partAt(scene, world.x, world.y, 0.0F, times[f]) == 1) != red ? 1 : 0;
            }
        }
        CHECK(inside > 80);
        CHECK(wrong == 0);
    }
}

bool isFocus(const std::uint8_t* p) { return std::abs(p[0] - 3) < 8 && std::abs(p[1] - 105) < 8 && std::abs(p[2] - 161) < 8; }

/** Pixels da cor de foco numa linha horizontal de `half` pixels para cada lado do ponto. */
int focusRun(const Picture& picture, float x, float y, int half = 12) {
    const auto at = picture.camera.worldToScreen(x, y);
    int lit = 0;
    for (int dx = -half; dx <= half; ++dx) {
        lit += isFocus(picture.image.at(static_cast<std::uint32_t>(static_cast<int>(at.x) + dx),
                                        static_cast<std::uint32_t>(at.y)))
                   ? 1
                   : 0;
    }
    return lit;
}

void testContorno(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene scene = partsScene();
    const render2d::Scene one = render2d::highlighted(scene, 1);
    CHECK(one.shapes.size() == scene.shapes.size() + 1);  // so a camada que contem a peca
    CHECK(render2d::highlighted(scene, 0).shapes.size() == scene.shapes.size());
    const auto frames = test::pictures(context, shaders, one, {0.0F});
    CHECK(frames.size() == 1);
    if (frames.size() != 1) return;
    const Picture& shown = frames[0];
    const int right = focusRun(shown, 0.60F, 0.40F);
    CHECK(right >= 2 && right <= 5);                   // contorno fino na borda direita de "a"
    CHECK(focusRun(shown, 0.20F, 0.50F) >= 2);         // e na esquerda
    CHECK(shown.is(0.55F, 0.40F, 255, 0, 0));          // o miolo continua como era
    CHECK(shown.is(0.85F, 0.85F, 255, 255, 255));
    CHECK(focusRun(shown, 0.30F, 0.50F) == 0);         // nada no meio da peca
    CHECK(focusRun(shown, 0.50F, 0.40F) == 0);         // nem na borda de "b", que nao foi escolhida
    // A borda de "b", escolhida, fica no meio do recorte (onde acaba a tinta), nao no quadrado da imagem.
    const auto other = test::pictures(context, shaders, render2d::highlighted(scene, 2), {0.0F});
    CHECK(other.size() == 1 && focusRun(other[0], 0.50F, 0.40F) >= 2 && focusRun(other[0], 0.70F, 0.40F) == 0);
    // Largura constante na tela com zoom.
    const auto zoomed = test::pictures(context, shaders, one, {0.0F}, 4.0F);
    CHECK(zoomed.size() == 1);
    if (zoomed.size() != 1) return;
    const int close = focusRun(zoomed[0], 0.60F, 0.50F);
    CHECK(close >= 2 && std::abs(close - right) <= 2);

    // Numa janela maior (tela densa) o contorno engrossa junto, como a moldura do circuito.
    const auto dense = test::pictures(context, shaders, one, {0.0F}, 1.0F, 1440);
    CHECK(dense.size() == 1 && focusRun(dense[0], 0.60F, 0.40F) >= 6 && focusRun(dense[0], 0.60F, 0.40F) <= 9);

    // Peca que anda leva o contorno; camada escondida (opacidade 0) nao ganha contorno.
    render2d::Scene moving = test::whiteScene(partsAtlas());
    moving.parts = {"a"};
    auto part = render2d::imageShape(*moving.atlas, kWhole, 0.30F, 0.50F, 0.10F, 0.10F);
    part.movement = test::track(moving, 0, 0.30F);
    moving.shapes.push_back(part);
    const auto later = test::pictures(context, shaders, render2d::highlighted(moving, 1), {0.5F});
    CHECK(later.size() == 1 && focusRun(later[0], 0.70F, 0.50F) >= 2 && focusRun(later[0], 0.40F, 0.50F) == 0);
    moving.shapes[0].color[3] = 0.0F;
    CHECK(render2d::highlighted(moving, 1).shapes.size() == 1);
}

std::vector<std::uint8_t> readBytes(const std::string& path) {
    std::ifstream file(path, std::ios::binary);
    return {std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
}

/** Janela de telefone em pe; `focus` em fracao do mundo. */
void shot(rhi::Context& context, const test::Shaders& shaders, const render2d::Scene& scene, const std::string& path,
          float time, float zoom = 1.0F, render2d::Point2 focus = {0.5F, 0.5F}) {
    constexpr std::uint32_t kW = 1080, kH = 1500;
    render2d::SceneRenderer renderer(scene);
    std::string error;
    CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                        std::string{}, error));
    render2d::Camera2D camera;
    camera.setWorld(scene.width, scene.height);
    camera.resize(kW, kH);
    if (zoom != 1.0F) camera.setView(zoom, {scene.width * focus.x, scene.height * focus.y});
    test::Offscreen target(context, renderer.renderPass(), {kW, kH});
    const auto rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
        renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, time);
    });
    std::ofstream out(path, std::ios::binary);
    out << "P6\n" << kW << ' ' << kH << "\n255\n";
    for (std::size_t i = 0; i < rgba.size(); i += 4) out.write(reinterpret_cast<const char*>(&rgba[i]), 3);
}

void evaluate(rhi::Context& context, const test::Shaders& shaders, const std::string& from, const std::string& to) {
    for (const std::string name : {"geral", "mecanismo"}) {
        render2d::Scene scene;
        std::string error;
        const bool ok = render2d::decodeView(readBytes(from + "/" + name + ".rsi"), readBytes(from + "/" + name + ".rgba"),
                                             readBytes(from + "/" + name + ".ids"), scene, error);
        CHECK(ok);
        if (!ok) {
            std::cerr << name << ": " << error << '\n';
            continue;
        }
        const std::string base = to + "/" + name;
        const std::uint32_t rod = render2d::partIndex(scene, "biela_1");
        CHECK(rod != 0);
        shot(context, shaders, scene, base + "-normal.ppm", 0.0F);
        shot(context, shaders, render2d::highlighted(scene, rod), base + "-peca.ppm", 0.6F);
        shot(context, shaders, render2d::highlighted(scene, rod), base + "-zoom.ppm", 0.6F, 3.0F, {0.62F, 0.5F});
        if (name == "geral") {
            for (const float opacity : {0.5F, 1.0F}) {
                shot(context, shaders, render2d::withLayerOpacity(scene, 1, opacity),
                     base + (opacity < 1.0F ? "-carcaca-meia.ppm" : "-carcaca.ppm"), 0.0F);
            }
        }
        // Quantas pecas o toque alcanca numa grade sobre a vista.
        std::vector<int> seen(scene.parts.size() + 1, 0);
        for (int y = 0; y < 100; ++y) {
            for (int x = 0; x < 100; ++x) {
                ++seen[render2d::partAt(scene, scene.width * (static_cast<float>(x) + 0.5F) / 100.0F,
                                        scene.height * (static_cast<float>(y) + 0.5F) / 100.0F, 0.0F)];
            }
        }
        std::cout << name << ": pecas tocaveis:";
        for (std::size_t i = 1; i < seen.size(); ++i) {
            if (seen[i] > 0) std::cout << ' ' << scene.parts[i - 1];
        }
        std::cout << '\n';
    }
}

}  // namespace

int main(int argc, char** argv) {
    std::atomic<std::uint32_t> messages{0};
    const auto context = test::offscreenContext(messages);
    if (!context) return test::summary("vk_imagem_render_test");
    const test::Shaders shaders = test::loadShaders("scene");
    testDesenho(*context, shaders);
    testZoom(*context, shaders);
    testRecusas(*context, shaders);
    testToque();
    testToqueMovel(*context, shaders);
    testContorno(*context, shaders);
    if (argc > 2) evaluate(*context, shaders, argv[1], argv[2]);
    CHECK(messages == 0);
    return test::summary("vk_imagem_render_test");
}
