// Compressor hermetico animado no lavapipe, com Validation Layers: ordem do desenho, recortes, movimento e lugar.
// Com argumentos <atlas.rgba> <mascaras.rgba> <recortes.txt> <pasta de saida>, desenha tambem as imagens reais em
// PPM; com mais <cena.bin>, a cena em escala inteira (avaliacao; os arquivos crus saem de modelagem/movel/atlas.py --cru).
#include <algorithm>
#include <array>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <memory>
#include <sstream>
#include <string>

#include "render2d/imagem.hpp"
#include "render2d/mecanismo.hpp"
#include "render2d/scene_renderer.hpp"
#include "vk_imagem_test_support.hpp"

using namespace refsim;
using render2d::MechanismPicture;
using test::Image;

namespace {

constexpr std::uint32_t kPictures = static_cast<std::uint32_t>(MechanismPicture::Count);

std::vector<std::uint8_t> readBytes(const std::string& path) {
    std::ifstream file(path, std::ios::binary);
    return {std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
}

void dump(const Image& img, const std::string& path) {
    std::ofstream out(path, std::ios::binary);
    out << "P6\n" << img.width << ' ' << img.height << "\n255\n";
    for (std::size_t i = 0; i < img.rgba.size(); i += 4) out.write(reinterpret_cast<const char*>(&img.rgba[i]), 3);
}

/** Um metro de lado, com o compressor em (0,5; 0,9) e duas formas: uma atras e outra na frente dele. */
render2d::Scene scene(std::shared_ptr<const render2d::Atlas> atlas) {
    render2d::Scene s;
    s.width = s.height = 0.5F;
    s.background[3] = 1.0F;
    s.atlasName = "teste";
    s.atlas = std::move(atlas);
    s.parts = {"compressor"};
    render2d::MechanismPlace m;
    m.originX = 0.25F;
    m.base = 0.46F;
    m.scale = 0.001F;
    const float low[3] = {0.40F, 0.91F, 0.98F}, middle[3] = {0.75F, 0.52F, 0.99F}, high[3] = {0.98F, 0.57F, 0.24F};
    std::copy_n(low, 3, m.low);
    std::copy_n(middle, 3, m.middle);
    std::copy_n(high, 3, m.high);
    m.part = 1;
    s.mechanism = m;
    return s;
}

/** `side` pixels; um quadro por passo de `dt`, com o mecanismo avancando de verdade. */
std::vector<Image> frames(rhi::Context& context, const test::Shaders& shaders, const render2d::Scene& s, int count, float dt,
                          std::uint32_t side, float zoom = 1.0F, float speed = 1.5F) {
    render2d::SceneRenderer renderer(s);
    std::string error;
    const bool ok = renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(),
                                  std::string{}, error);
    CHECK(ok);
    if (!ok) return {};
    render2d::Camera2D camera;
    camera.setWorld(s.width, s.height);
    camera.resize(static_cast<float>(side), static_cast<float>(side));
    if (zoom != 1.0F) camera.setView(zoom, {0.25F, 0.36F});
    test::Offscreen target(context, renderer.renderPass(), {side, side});
    render2d::Mechanism mechanism;
    mechanism.setSpeed(speed);
    std::vector<render2d::Shape> shapes;
    std::vector<Image> out;
    for (int i = 0; i < count; ++i) {
        mechanism.advance(dt);
        mechanism.build(*s.mechanism, camera.scale() * s.mechanism->scale, shapes);
        CHECK(shapes.size() <= render2d::Mechanism::kMaxShapes);
        renderer.animate(static_cast<std::uint32_t>(i) % render2d::Renderer::kMaxFrameSlots, shapes, mechanism.time());
        Image img;
        img.width = img.height = side;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.0F);
        });
        out.push_back(std::move(img));
    }
    return out;
}

/** Cada imagem e um quadrado de cor lisa; as mascaras deixam passar tudo, menos os tubos e o oleo. */
std::shared_ptr<const render2d::Atlas> synthetic(render2d::MechanismPlace& place) {
    auto a = std::make_shared<render2d::Atlas>();
    constexpr std::uint32_t kCell = 64;
    a->width = kCell * kPictures;
    a->height = kCell;
    a->rgba.resize(static_cast<std::size_t>(a->width) * a->height * 4, 255);
    const std::uint8_t colors[kPictures][3] = {{40, 44, 52},   {150, 150, 150}, {90, 90, 90},   {200, 40, 40},
                                               {200, 40, 40},  {40, 200, 40},   {40, 200, 40},  {40, 40, 220},
                                               {40, 40, 220}, {220, 220, 40},  {220, 220, 40}};
    for (std::uint32_t y = 0; y < a->height; ++y) {
        for (std::uint32_t x = 0; x < a->width; ++x) {
            std::copy_n(colors[x / kCell], 3, a->rgba.begin() + static_cast<std::ptrdiff_t>((y * a->width + x) * 4));
        }
    }
    for (std::uint32_t i = 0; i < kPictures; ++i) {
        const float x = static_cast<float>(i) / static_cast<float>(kPictures), margin = 0.25F / static_cast<float>(kPictures);
        const float region[4] = {x + margin, 0.25F, x + 1.0F / static_cast<float>(kPictures) - margin, 0.75F};
        std::copy_n(region, 4, place.regions[i]);
    }
    a->maskWidth = 8;
    a->maskHeight = 4;
    a->masks.assign(static_cast<std::size_t>(a->maskWidth) * a->maskHeight * 4, 255);
    return a;
}

void testDesenho(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene s = scene(nullptr);
    s.atlas = synthetic(*s.mechanism);
    const auto box = [](float x, float y, float r, float g, float b) {
        render2d::Shape f{};
        f.geom[0] = x;
        f.geom[1] = y;
        f.geom[2] = f.geom[3] = 0.012F;
        f.kind = render2d::kShapeBox;
        f.material = 1.0F;
        f.color[0] = r;
        f.color[1] = g;
        f.color[2] = b;
        f.color[3] = 1.0F;
        return f;
    };
    // As duas no canto de cima do corpo, longe das pecas: a primeira fica atras da imagem, a segunda na frente.
    s.shapes = {box(0.09F, 0.05F, 1.0F, 0.0F, 0.0F), box(0.41F, 0.05F, 0.0F, 1.0F, 0.0F)};
    s.mechanism->before = 1;
    const auto shown = frames(context, shaders, s, 3, 0.05F, 500);
    if (shown.size() != 3) return;
    const std::uint8_t* behind = shown[0].at(90, 50);
    const std::uint8_t* front = shown[0].at(410, 50);
    CHECK(behind[0] < 80);                       // tapada pelo corpo
    CHECK(front[1] > 240 && front[0] < 10);      // por cima do corpo
    CHECK(shown[0].at(20, 250)[0] < 5);          // fora do corpo: fundo
    CHECK(shown[0].rgba != shown[1].rgba && shown[1].rgba != shown[2].rgba);

    // Recorte vazio: as pecas moveis somem e o corpo fica.
    auto hidden = std::make_shared<render2d::Atlas>(*s.atlas);
    std::fill(hidden->masks.begin(), hidden->masks.end(), std::uint8_t{0});
    render2d::Scene masked = s;
    masked.atlas = hidden;
    const auto cut = frames(context, shaders, masked, 1, 0.05F, 500);
    if (cut.empty()) return;
    const auto reddish = [](const Image& img) {  // o pistao 1 e a unica peca vermelha
        int n = 0;
        for (std::size_t i = 0; i < img.rgba.size(); i += 4) n += std::abs(img.rgba[i] - 200) < 20 && img.rgba[i + 1] < 60 && img.rgba[i + 2] < 60;
        return n;
    };
    CHECK(reddish(shown[0]) > 100);
    CHECK(reddish(cut[0]) == 0);
}

// Filtro e visor: sem as imagens a forma nao desenha nada; com elas, cobre so o proprio lugar, e o corte so ao aproximar.
void testLinhaLiquido(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene s = scene(nullptr);
    auto bare = synthetic(*s.mechanism);
    s.mechanism.reset();
    const auto piece = [](float y, float cut) {
        render2d::Shape f{};
        f.geom[0] = 0.25F;
        f.geom[1] = y;
        f.geom[2] = 0.16F;
        f.geom[3] = 0.031F;
        f.kind = render2d::kShapeImage;
        f.flags = 524288.0F;  // MARCA.LINHA_LIQUIDO
        f.color2[2] = f.color2[3] = 1.0F;
        f.p[1] = cut;
        return f;
    };
    s.shapes = {piece(0.36F, 0.0F), piece(0.44F, 1.0F)};
    const auto draw = [&](std::shared_ptr<const render2d::Atlas> atlas, float zoom) {
        s.atlas = std::move(atlas);
        render2d::SceneRenderer renderer(s);
        std::string error;
        CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(), std::string{}, error));
        render2d::Camera2D camera;
        camera.setWorld(s.width, s.height);
        camera.resize(400.0F, 400.0F);
        if (zoom > 1.0F) camera.setView(zoom, {0.25F, 0.40F});
        test::Offscreen target(context, renderer.renderPass(), {400, 400});
        Image img;
        img.width = img.height = 400;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.4F);
        });
        return img;
    };
    const auto lit = [](const Image& img, std::uint32_t y0, std::uint32_t y1) {
        int n = 0;
        for (std::uint32_t y = y0; y < y1; ++y) {
            for (std::uint32_t x = 0; x < img.width; ++x) n += img.at(x, y)[0] + img.at(x, y)[1] + img.at(x, y)[2] > 60;
        }
        return n;
    };
    CHECK(lit(draw(bare, 1.0F), 0, 400) == 0);
    auto full = std::make_shared<render2d::Atlas>(*bare);
    render2d::LiquidLinePictures line;
    line.width = line.height = 64;
    line.rgba.assign(64 * 64 * 4, 200);
    line.dataWidth = line.dataHeight = 32;
    line.data.assign(32 * 32 * 4, 128);
    const std::uint32_t side[2] = {4, 4};
    line.field.assign(8 + 16 * 8, 0);
    std::memcpy(line.field.data(), side, 8);
    CHECK(line.consistent());
    full->liquidLine = line;
    CHECK(full->consistent());
    line.field.pop_back();
    CHECK(!line.consistent());
    const Image far = draw(full, 1.0F), near = draw(full, 3.2F);
    CHECK(lit(far, 262, 314) > 2000);  // y = 0,36 m a 800 px por metro
    CHECK(lit(far, 0, 255) == 0 && lit(far, 325, 400) == 0);  // fora dela nada, e o corte ainda nao apareceu
    CHECK(lit(near, 220, 400) > 2000);
}

// Valvula e bulbo: so desenham com as imagens, cada um no seu lugar, e entao escondem o desenho simples (SO_ANTIGO).
void testValvula(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene s = scene(nullptr);
    auto bare = synthetic(*s.mechanism);
    s.mechanism.reset();
    const auto piece = [](float x, float bulb) {
        render2d::Shape f{};
        f.geom[0] = x;
        f.geom[1] = 0.40F;
        f.geom[2] = f.geom[3] = 0.09F;
        f.kind = render2d::kShapeImage;
        f.flags = 2097152.0F;  // MARCA.VALVULA
        f.color2[0] = 0.5F;
        f.color2[3] = bulb;
        f.tau0 = 16.0F;
        f.p[1] = 1.8F;
        f.p[2] = bulb > 0.5F ? 16.5F : 14.0F;
        f.p[3] = bulb > 0.5F ? 78.0F : -12.0F;
        return f;
    };
    render2d::Shape simple{};
    simple.geom[0] = 0.25F;
    simple.geom[1] = 0.10F;
    simple.geom[2] = simple.geom[3] = 0.03F;
    simple.kind = 1.0F;
    simple.flags = 4194304.0F;  // MARCA.SO_ANTIGO
    simple.color[0] = simple.color[1] = simple.color[2] = simple.color[3] = 1.0F;
    s.shapes = {simple, piece(0.13F, 0.0F), piece(0.37F, 1.0F)};
    const auto draw = [&](std::shared_ptr<const render2d::Atlas> atlas) {
        s.atlas = std::move(atlas);
        render2d::SceneRenderer renderer(s);
        std::string error;
        CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(), std::string{}, error));
        render2d::Camera2D camera;
        camera.setWorld(s.width, s.height);
        camera.resize(400.0F, 400.0F);
        test::Offscreen target(context, renderer.renderPass(), {400, 400});
        Image img;
        img.width = img.height = 400;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.4F);
        });
        return img;
    };
    const auto lit = [](const Image& img, std::uint32_t x0, std::uint32_t x1, std::uint32_t y0, std::uint32_t y1) {
        int n = 0;
        for (std::uint32_t y = y0; y < y1; ++y) {
            for (std::uint32_t x = x0; x < x1; ++x) n += img.at(x, y)[0] + img.at(x, y)[1] + img.at(x, y)[2] > 60;
        }
        return n;
    };
    const Image before = draw(bare);  // 800 px por metro
    CHECK(lit(before, 0, 400, 150, 400) == 0);
    CHECK(lit(before, 150, 250, 50, 110) > 1500);
    auto full = std::make_shared<render2d::Atlas>(*bare);
    render2d::ValvePictures valve;
    valve.width = valve.height = 64;
    valve.rgba.assign(64 * 64 * 4, 200);
    valve.fieldWidth = valve.fieldHeight = 16;
    valve.field.assign(16 * 16 * 4, 0);
    CHECK(valve.consistent());
    full->valve = valve;
    CHECK(full->consistent());
    valve.field.pop_back();
    CHECK(!valve.consistent());
    const Image after = draw(full);
    CHECK(lit(after, 0, 400, 0, 200) == 0);
    CHECK(lit(after, 30, 178, 245, 395) > 5000);
    CHECK(lit(after, 222, 370, 245, 395) > 2000);
}

// Separador, acumulador, tanque de liquido e solenoide: so desenham com as imagens, e entao escondem o desenho simples (marca VASO fora de imagem).
void testVasos(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene s = scene(nullptr);
    auto bare = synthetic(*s.mechanism);
    s.mechanism.reset();
    const auto piece = [](float which, float x) {
        render2d::Shape f{};
        f.geom[0] = x;
        f.geom[1] = 0.40F;
        f.geom[2] = f.geom[3] = 0.06F;
        f.kind = render2d::kShapeImage;
        f.flags = which > 2.5F ? 33554432.0F : which > 1.5F ? 16777216.0F : 8388608.0F;  // MARCA.SOLENOIDE, TANQUE e VASO
        f.color2[0] = which;
        f.color2[1] = -157.6F;
        f.color2[2] = -100.0F;
        f.tau0 = 21.6F;
        f.p[1] = 1.0F;
        f.p[3] = 130.0F;
        return f;
    };
    render2d::Shape simple{};
    simple.geom[0] = 0.25F;
    simple.geom[1] = 0.10F;
    simple.geom[2] = simple.geom[3] = 0.03F;
    simple.kind = 1.0F;
    simple.flags = 8388608.0F;
    simple.color[0] = simple.color[1] = simple.color[2] = simple.color[3] = 1.0F;
    render2d::Shape simpleTank = simple;
    simpleTank.geom[0] = 0.40F;
    simpleTank.flags = 16777216.0F;
    render2d::Shape simpleValve = simple;
    simpleValve.geom[0] = 0.10F;
    simpleValve.flags = 33554432.0F;
    render2d::Shape valve = piece(3.0F, 0.25F);
    valve.geom[1] = 0.22F;
    valve.p[3] = 32.0F;
    valve.color2[0] = valve.color2[1] = 1.0F;
    s.shapes = {simple, simpleTank, simpleValve, piece(0.0F, 0.09F), piece(1.0F, 0.25F), piece(2.0F, 0.41F), valve};
    const auto draw = [&](std::shared_ptr<const render2d::Atlas> atlas) {
        s.atlas = std::move(atlas);
        render2d::SceneRenderer renderer(s);
        std::string error;
        CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(), std::string{}, error));
        render2d::Camera2D camera;
        camera.setWorld(s.width, s.height);
        camera.resize(400.0F, 400.0F);
        test::Offscreen target(context, renderer.renderPass(), {400, 400});
        Image img;
        img.width = img.height = 400;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.4F);
        });
        return img;
    };
    const auto lit = [](const Image& img, std::uint32_t x0, std::uint32_t x1, std::uint32_t y0, std::uint32_t y1) {
        int n = 0;
        for (std::uint32_t y = y0; y < y1; ++y) {
            for (std::uint32_t x = x0; x < x1; ++x) n += img.at(x, y)[0] + img.at(x, y)[1] + img.at(x, y)[2] > 60;
        }
        return n;
    };
    const Image before = draw(bare);
    CHECK(lit(before, 0, 400, 150, 400) == 0);
    CHECK(lit(before, 150, 250, 50, 110) > 1500);
    CHECK(lit(before, 300, 400, 50, 110) > 1500);
    CHECK(lit(before, 30, 130, 50, 110) > 1500);
    auto full = std::make_shared<render2d::Atlas>(*bare);
    render2d::ValvePictures p;
    p.width = p.height = 64;
    p.rgba.assign(64 * 64 * 4, 200);
    p.fieldWidth = p.fieldHeight = 16;
    p.field.assign(16 * 16 * 4, 0);
    full->vessels = p;
    CHECK(full->consistent());
    const Image after = draw(full);
    CHECK(lit(after, 0, 400, 0, 125) == 0);
    CHECK(lit(after, 150, 250, 130, 225) > 3000);
    for (const std::uint32_t x : {24U, 152U, 280U}) CHECK(lit(after, x, x + 96, 272, 368) > 5000);
    p.rgba.pop_back();
    full->vessels = p;
    CHECK(!full->consistent());
}

// KP5 e ACB: so desenham com a imagem propria, que esconde o desenho simples; o estalo muda o desenho.
void testPressostatos(rhi::Context& context, const test::Shaders& shaders) {
    render2d::Scene s = scene(nullptr);
    auto bare = synthetic(*s.mechanism);
    s.mechanism.reset();
    render2d::Shape simple{};
    simple.geom[0] = 0.05F;
    simple.geom[1] = 0.10F;
    simple.geom[2] = simple.geom[3] = 0.03F;
    simple.kind = 1.0F;
    simple.flags = 67108864.0F;  // MARCA.PRESSOSTATO
    simple.color[0] = simple.color[1] = simple.color[2] = simple.color[3] = 1.0F;
    const auto piece = [](float acb, float x, float meioX, float meioZ, float w, float h) {
        render2d::Shape f{};
        f.geom[0] = x;
        f.geom[1] = 0.36F;
        f.geom[2] = w;
        f.geom[3] = h;
        f.kind = render2d::kShapeImage;
        f.flags = 67108864.0F;
        f.color2[0] = acb;
        f.p[1] = 1.0F;
        f.p[2] = meioX;
        f.p[3] = meioZ;
        return f;
    };
    s.shapes = {simple, piece(0.0F, 0.20F, 42.0F, 20.0F, 0.046F, 0.054F), piece(1.0F, 0.32F, 0.0F, 31.5F, 0.016F, 0.035F)};
    const auto draw = [&](std::shared_ptr<const render2d::Atlas> atlas, const render2d::PressureLook& look) {
        s.atlas = std::move(atlas);
        render2d::SceneRenderer renderer(s);
        std::string error;
        CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(), std::string{}, error));
        renderer.setPressure(look);
        render2d::Camera2D camera;
        camera.setWorld(s.width, s.height);
        camera.resize(400.0F, 400.0F);
        camera.setView(3.0F, {0.22F, 0.34F});
        test::Offscreen target(context, renderer.renderPass(), {400, 400});
        return target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, 0.4F);
        });
    };
    auto full = std::make_shared<render2d::Atlas>(*bare);
    full->pressureSwitches = render2d::ColorPicture{64, 64, std::vector<std::uint8_t>(64 * 64 * 4)};
    for (std::size_t i = 0; i < full->pressureSwitches->rgba.size(); ++i) {
        full->pressureSwitches->rgba[i] = i % 4 == 3 ? 255 : static_cast<std::uint8_t>((i / 4 % 64) * 3);
    }
    CHECK(full->consistent());
    const auto without = draw(bare, {}), normal = draw(full, {}), tripped = draw(full, {30.0F, 24.0F, 4.0F, 1.0F, 1.0F, 0.0F});
    CHECK(without != normal);
    CHECK(normal != tripped);
    CHECK(tripped == draw(full, {30.0F, 24.0F, 4.0F, 1.0F, 1.0F, 0.0F}));
    full->pressureSwitches->rgba.pop_back();
    CHECK(!full->consistent());
}

/** Desligado por um pressostato, o compressor para de todo e, ao religar, volta a velocidade pedida. */
void testParada() {
    render2d::Mechanism m;
    m.setSpeed(3.0F);
    const auto run = [&](int frames) {
        for (int i = 0; i < frames; ++i) m.advance(1.0F / 60.0F);
    };
    run(180);
    const float rated = m.pace();
    CHECK(m.speed() > 2.9F);
    m.setRunning(false);
    run(300);
    const double angle = m.angle();
    CHECK(m.speed() == 0.0F && m.pace() == 0.0F);
    CHECK(std::fabs(m.ratedPace() - rated) < 0.02F);
    run(60);
    CHECK(m.angle() == angle);
    m.setSpeed(1.0F);  // mexer na velocidade nao religa
    run(60);
    CHECK(m.speed() == 0.0F);
    m.setRunning(true);
    run(180);
    CHECK(std::fabs(m.speed() - 1.0F) < 0.01F);
}

/** A cena inteira do app (cenaEscala.ts) com as imagens reais, em 1782x822 (S25 Ultra deitado). */
int drawScene(rhi::Context& context, const test::Shaders& shaders, char** argv) {
    auto a = std::make_shared<render2d::Atlas>();
    std::ifstream(argv[3]) >> a->width >> a->height >> a->maskWidth >> a->maskHeight;
    a->rgba = readBytes(argv[1]);
    a->masks = readBytes(argv[2]);
    // Filtro e visor, da mesma pasta do atlas (modelagem/linha_liquido/motor.py --cru)
    const std::string folder = std::string(argv[1]).substr(0, std::string(argv[1]).find_last_of('/') + 1);
    if (std::ifstream sizes(folder + "linha.txt"); sizes) {
        render2d::LiquidLinePictures line;
        sizes >> line.width >> line.height >> line.dataWidth >> line.dataHeight;
        line.rgba = readBytes(folder + "linha.rgba");
        line.data = readBytes(folder + "linha-dados.rgba");
        line.field = readBytes(folder + "linha-campo.bin");
        a->liquidLine = std::move(line);
    }
    if (std::ifstream sizes(folder + "vet.txt"); sizes) {  // valvula e bulbo (modelagem/vet/motor.py --cru)
        render2d::ValvePictures valve;
        sizes >> valve.width >> valve.height >> valve.fieldWidth >> valve.fieldHeight;
        valve.rgba = readBytes(folder + "vet.rgba");
        valve.field = readBytes(folder + "vet-campo.rgba");
        a->valve = std::move(valve);
    }
    if (std::ifstream sizes(folder + "vasos.txt"); sizes) {  // separador, acumulador e tanque de liquido (modelagem/vasos/motor.py --cru)
        render2d::ValvePictures vessels;
        sizes >> vessels.width >> vessels.height >> vessels.fieldWidth >> vessels.fieldHeight;
        vessels.rgba = readBytes(folder + "vasos.rgba");
        vessels.field = readBytes(folder + "vasos-campo.rgba");
        a->vessels = std::move(vessels);
    }
    if (std::ifstream sizes(folder + "pressostatos.txt"); sizes) {  // KP5 e ACB (modelagem/pressostatos/motor.py --cru)
        render2d::ColorPicture switches;
        sizes >> switches.width >> switches.height;
        switches.rgba = readBytes(folder + "pressostatos.rgba");
        a->pressureSwitches = std::move(switches);
    }
    CHECK(a->consistent());
    render2d::Scene s;
    std::string error;
    CHECK(render2d::decodeScene(readBytes(argv[5]), s, error));
    s.atlas = a;
    render2d::SceneRenderer renderer(s);
    CHECK(renderer.init(context, VK_FORMAT_R8G8B8A8_UNORM, VK_IMAGE_LAYOUT_TRANSFER_SRC_OPTIMAL, shaders.view(), std::string{},
                        error));
    VkExtent2D kSize{1782, 822};  // REFSIM_TAM="822x1782": em pe
    if (const char* wanted = std::getenv("REFSIM_TAM")) std::sscanf(wanted, "%ux%u", &kSize.width, &kSize.height);
    test::Offscreen target(context, renderer.renderPass(), kSize);
    render2d::Mechanism mechanism;
    std::vector<render2d::Shape> shapes;
    const float views[][3] = {{1.0F, s.width * 0.5F, s.height * 0.5F}, {5.0F, 0.72F, 1.33F}, {4.5F, 3.2F, 0.95F},
                              {5.0F, 2.95F, 0.33F}, {4.0F, 0.45F, 0.65F}, {4.0F, 3.0F, 1.38F},
                              {5.5F, 2.93F, 1.14F}, {7.0F, 3.2F, 1.14F}, {9.0F, 3.224F, 1.09F}, {2.4F, 2.95F, 1.15F},
                              {7.0F, 2.95F, 0.255F}, {16.0F, 2.96F, 0.245F}, {8.0F, 0.245F, 0.68F}, {2.2F, 2.95F, 0.36F}, {1.6F, 0.6F, 0.6F},
                              {5.0F, 1.21F, 1.26F}, {4.0F, 0.2F, 1.28F}, {5.0F, 2.95F, 1.4F}, {2.4F, 0.72F, 1.2F}};
    // Depois das vistas, o caminho do refrigerante de perto, com as setas de calor; as duas ultimas com tubo grosso.
    std::vector<std::array<float, 5>> all;
    for (const auto& v : views) all.push_back({v[0], v[1], v[2], 1.0F, -1.0F});
    const float path = render2d::flowLength(s);
    for (int k = 0; k < 24; ++k) {
        const render2d::FlowPoint p = render2d::flowPoint(s, path * (static_cast<float>(k) + 0.5F) / 24.0F);
        all.push_back({9.0F, p.x, p.y, 1.0F, 1.0F});
    }
    all.push_back({1.0F, s.width * 0.5F, s.height * 0.5F, 2.4F, -1.0F});
    all.push_back({4.0F, 0.7F, 0.45F, 2.4F, 1.0F});
    all.push_back({5.0F, 2.95F, 0.3F, 2.4F, -1.0F});
    all.push_back({5.0F, 0.3F, 0.69F, 2.4F, -1.0F});
    // Solenoide: perto, o diafragma e longe
    all.push_back({8.0F, 3.33F, 0.68F, 1.0F, -1.0F});
    all.push_back({30.0F, 3.365F, 0.68F, 1.0F, -1.0F});
    all.push_back({1.7F, 2.7F, 0.6F, 1.0F, -1.0F});
    // REFSIM_ZOOM="zoom,x,y;...": so essas, no lugar das de cima; REFSIM_T: instante; REFSIM_PRESSAO="bar,desarme,diferencial,kp5,acb"
    if (const char* wanted = std::getenv("REFSIM_ZOOM")) {
        all.clear();
        std::stringstream list(wanted);
        for (std::string one; std::getline(list, one, ';');) {
            std::array<float, 5> v{1.0F, 0.0F, 0.0F, 1.0F, -1.0F};
            if (std::sscanf(one.c_str(), "%f,%f,%f", &v[0], &v[1], &v[2]) == 3) all.push_back(v);
        }
    }
    const char* instant = std::getenv("REFSIM_T");
    const float at = instant != nullptr ? std::strtof(instant, nullptr) : 0.7F;
    if (const char* wanted = std::getenv("REFSIM_PRESSAO")) {
        render2d::PressureLook look;
        std::sscanf(wanted, "%f,%f,%f,%f,%f", &look.bar, &look.cutOut, &look.differential, &look.main, &look.compact);
        renderer.setPressure(look);
    }
    // REFSIM_VISTAS=10-14: so essas vistas
    int i = 0, from = 0, to = 1 << 20;
    if (const char* only = std::getenv("REFSIM_VISTAS")) std::sscanf(only, "%d-%d", &from, &to);
    for (const auto& v : all) {
        if (i < from || i > to) {
            ++i;
            continue;
        }
        renderer.setFlow({v[3], v[4] > 0.0F ? 1.0F : 0.0F, v[4] > 0.0F ? v[1] : -1.0F, v[2]});
        render2d::Camera2D camera;
        camera.setWorld(s.width, s.height);
        camera.resize(static_cast<float>(kSize.width), static_cast<float>(kSize.height));
        if (v[0] > 1.0F) camera.setView(v[0], {v[1], v[2]});
        shapes.clear();
        if (s.mechanism) {
            for (int k = 0; k < 6; ++k) mechanism.advance(0.09F);
            mechanism.build(*s.mechanism, camera.scale() * s.mechanism->scale, shapes);
        }
        renderer.animate(0, shapes, mechanism.time());
        Image img;
        img.width = kSize.width;
        img.height = kSize.height;
        img.rgba = target.draw([&](VkCommandBuffer cmd, VkFramebuffer fb) {
            renderer.record(cmd, fb, target.extent, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, camera, at);
        });
        dump(img, std::string(argv[4]) + "/v" + std::to_string(i++) + ".ppm");
    }
    return 0;
}

int drawReal(rhi::Context& context, const test::Shaders& shaders, char** argv) {
    auto a = std::make_shared<render2d::Atlas>();
    render2d::Scene s = scene(nullptr);
    std::ifstream list(argv[3]);
    list >> a->width >> a->height >> a->maskWidth >> a->maskHeight;
    for (auto& region : s.mechanism->regions) {
        for (float& v : region) list >> v;
    }
    a->rgba = readBytes(argv[1]);
    a->masks = readBytes(argv[2]);
    CHECK(a->consistent());
    s.atlas = a;
    int i = 0;
    for (const Image& img : frames(context, shaders, s, 3, 0.09F, 1000)) dump(img, std::string(argv[4]) + "/inteiro-" + std::to_string(i++) + ".ppm");
    i = 0;
    for (const Image& img : frames(context, shaders, s, 2, 0.12F, 1000, 2.6F, 0.7F)) dump(img, std::string(argv[4]) + "/perto-" + std::to_string(i++) + ".ppm");
    return 0;
}

}  // namespace

int main(int argc, char** argv) {
    std::atomic<std::uint32_t> messages{0};
    auto context = test::offscreenContext(messages);
    if (!context) return test::summary("vk_mecanismo_render_test");
    const test::Shaders shaders = test::loadShaders("scene");
    if (argc == 5) return drawReal(*context, shaders, argv);
    if (argc == 6) return drawScene(*context, shaders, argv);
    testDesenho(*context, shaders);
    testLinhaLiquido(*context, shaders);
    testValvula(*context, shaders);
    testVasos(*context, shaders);
    testPressostatos(*context, shaders);
    testParada();
    CHECK(messages == 0);
    return test::summary("vk_mecanismo_render_test");
}
