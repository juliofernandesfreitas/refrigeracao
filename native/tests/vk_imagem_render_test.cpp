// Vistas em camadas (imagens) no lavapipe, com Validation Layers: cor, transparencia, borda, movimento e zoom.
#include <algorithm>
#include <iostream>
#include <memory>

#include "render2d/imagem.hpp"
#include "render2d/scene_renderer.hpp"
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

}  // namespace

int main() {
    std::atomic<std::uint32_t> messages{0};
    const auto context = test::offscreenContext(messages);
    if (!context) return test::summary("vk_imagem_render_test");
    const test::Shaders shaders = test::loadShaders("scene");
    testDesenho(*context, shaders);
    testZoom(*context, shaders);
    testRecusas(*context, shaders);
    CHECK(messages == 0);
    return test::summary("vk_imagem_render_test");
}
