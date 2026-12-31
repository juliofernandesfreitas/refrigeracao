// Cena do simulador (RSC1): contrato com o TypeScript, entradas invalidas, leiaute do texto e camera.
#include <algorithm>
#include <cmath>
#include <cstring>
#include <fstream>
#include <iterator>
#include <vector>

#include "render2d/escoamento.hpp"
#include "render2d/camera2d.hpp"
#include "render2d/cena.hpp"
#include "render2d/mecanismo.hpp"
#include "render2d/selecao.hpp"
#include "render2d/vista.hpp"
#include "dados/cinematica_mtz80.hpp"
#include "test_check.hpp"

using namespace refsim;
using render2d::Scene;

namespace {

std::vector<std::uint8_t> reference() {
    std::ifstream file(std::string(REFSIM_TEST_DATA) + "/cena_referencia.bin", std::ios::binary);
    return {std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
}

void put(std::vector<std::uint8_t>& b, std::size_t offset, float value) { std::memcpy(b.data() + offset, &value, 4); }
void put(std::vector<std::uint8_t>& b, std::size_t offset, std::uint32_t value) { std::memcpy(b.data() + offset, &value, 4); }

void testDecodeReference() {
    Scene scene;
    std::string error;
    CHECK(render2d::decodeScene(reference(), scene, error));
    CHECK(error.empty());
    CHECK_NEAR(scene.width, 1.0, 1e-6);
    CHECK(scene.height >= 1.0F);
    CHECK(scene.shapes.size() > 100);
    CHECK(scene.pulsePeriod > 0.0F);
    bool condenser = false;
    for (const auto& label : scene.labels) condenser = condenser || label.text == "Condensador";
    CHECK(condenser);
}

void testRejectsBadInput() {
    const auto good = reference();
    auto rejected = [](std::vector<std::uint8_t> bytes) {
        Scene scene;
        std::string error;
        const bool ok = render2d::decodeScene(bytes, scene, error);
        return !ok && !error.empty() && scene.shapes.empty() && scene.labels.empty();
    };
    CHECK(rejected({}));
    CHECK(rejected({good.begin(), good.begin() + 40}));
    CHECK(rejected({good.begin(), good.end() - 4}));
    auto extra = good;
    extra.insert(extra.end(), 4, 0);
    CHECK(rejected(extra));
    auto bad = good;
    bad[0] = 'X';
    CHECK(rejected(bad));
    bad = good;
    put(bad, 4, std::uint32_t{2});  // versao anterior
    CHECK(rejected(bad));
    bad = good;
    put(bad, 8, 0.0F);  // largura
    CHECK(rejected(bad));
    bad = good;
    put(bad, 72, std::uint32_t{0xFFFFFFFF});  // contagem que estouraria
    CHECK(rejected(bad));
    bad = good;
    put(bad, 92, std::numeric_limits<float>::quiet_NaN());  // primeiro numero da primeira forma
    CHECK(rejected(bad));
    for (const std::size_t count : {80U, 84U, 88U}) {  // partes, areas, movimentos
        bad = good;
        put(bad, count, std::uint32_t{0xFFFFFFFF});
        CHECK(rejected(bad));
    }
    // Indices que apontam para fora: tipo, movimento, material e parte da primeira forma.
    for (const std::size_t field : {4U, 24U, 28U, 30U}) {
        bad = good;
        put(bad, 92 + field * 4, 999.0F);
        CHECK(rejected(bad));
        put(bad, 92 + field * 4, -1.0F);
        CHECK(rejected(bad));
    }
    bad = good;
    put(bad, 92 + 4 * 4, 2.0F);  // letra nao vem no arquivo
    CHECK(rejected(bad));
}

void testDecodeIdentification() {
    Scene scene;
    std::string error;
    CHECK(render2d::decodeScene(reference(), scene, error));
    auto has = [&](const char* id) { return std::find(scene.parts.begin(), scene.parts.end(), id) != scene.parts.end(); };
    CHECK(has("condensador"));
    CHECK(has("compressor.pistao"));
    CHECK(has("medicao.sc"));
    CHECK(scene.areas.size() > 10);
    for (const render2d::Area& area : scene.areas) {
        CHECK(area.part >= 1 && area.part <= scene.parts.size());
        CHECK(area.w > 0.0F && area.h > 0.0F);
    }
    // Compressor em corte: pistao, manivela, biela (cinematicos), gas e duas valvulas (ilustrativos).
    CHECK(scene.levels == (std::vector<std::uint32_t>{1, 1, 1, 0, 0, 0}));
    CHECK(scene.table.size() == 6U * render2d::kSamples * render2d::kChannels);
    CHECK(sizeof(render2d::Shape) == 128);
    // Nivel de fidelidade desconhecido recusa a cena.
    auto bad = reference();
    put(bad, bad.size() - 8U - (1U + render2d::kSamples * render2d::kChannels) * 4U, std::uint32_t{9});
    CHECK(!render2d::decodeScene(bad, scene, error));
    CHECK(scene.shapes.empty() && scene.parts.empty() && scene.areas.empty() && scene.table.empty());
}

void testLabelLayout() {
    render2d::Label label;
    label.x = 0.5F;
    label.y = 0.5F;
    label.size = 0.1F;
    label.align = 1;
    label.color[0] = 1.0F;
    label.color[3] = 1.0F;
    label.halo = true;
    label.text = "AA A";
    std::vector<render2d::Shape> out;
    render2d::layoutLabel(label, out);
    CHECK(out.size() == 6);  // o espaco so avanca; o halo vem inteiro antes das letras
    CHECK(out[0].radius == 1.0F && out[3].radius == 0.0F);
    out.erase(out.begin(), out.begin() + 3);
    CHECK(out[0].kind == render2d::kShapeGlyph);
    CHECK(out[1].geom[0] > out[0].geom[0]);
    // Centralizado: as pontas ficam a mesma distancia do ponto de ancora.
    const float left = out.front().geom[0] - out.front().geom[2];
    const float right = out.back().geom[0] + out.back().geom[2];
    CHECK_NEAR(0.5F - left, right - 0.5F, 0.01);
    CHECK_NEAR(out[0].geom[1], 0.5, 0.02);  // meio visual na altura pedida
    for (int k = 0; k < 4; ++k) CHECK(out[0].color2[k] >= 0.0F && out[0].color2[k] <= 1.0F);

    label.align = 2;  // direita
    out.clear();
    render2d::layoutLabel(label, out);
    CHECK(out.back().geom[0] + out.back().geom[2] < 0.53F);

    // Letra sem desenho no atlas vira interrogacao; UTF-8 quebrado nao derruba nada.
    label.text = "\xE4\xB8\xAD\xC3";
    out.clear();
    render2d::layoutLabel(label, out);
    CHECK(!out.empty());
    CHECK(render2d::textWidth("é", 1.0F) > 0.2F);
}

void testCameraWithSceneWorld() {
    render2d::Camera2D camera;
    camera.setWorld(1.0F, 1.0F);
    camera.resize(1440.0F, 3120.0F);
    CHECK_NEAR(camera.scale(), 1440.0, 1e-3);
    CHECK_NEAR(camera.center().x, 0.5, 1e-6);
    CHECK_NEAR(camera.center().y, 0.5, 1e-6);
    camera.zoomAt(4.0F, 0.0F, 0.0F);
    camera.panBy(1.0e6F, 1.0e6F);
    CHECK(camera.center().x > 0.0F && camera.center().x < 0.5F);
}

// Duas pecas: "a" grande e "b" pequena dentro dela (como uma sonda sobre uma linha).
Scene duasPecas() {
    Scene scene;
    scene.parts = {"a", "b"};
    scene.areas = {{1, 0.2F, 0.2F, 0.6F, 0.6F}, {2, 0.4F, 0.4F, 0.1F, 0.1F}};
    return scene;
}

// 2B.3: a regra do Canvas (alvoNoPonto): a menor area sob o dedo vence, com 0,006 de folga.
void testPartAt() {
    const Scene scene = duasPecas();
    CHECK(render2d::partAt(scene, 0.45F, 0.45F) == 2);
    CHECK(render2d::partAt(scene, 0.25F, 0.25F) == 1);
    CHECK(render2d::partAt(scene, 0.396F, 0.45F) == 2);  // 0,004 fora de "b": a folga alcanca, e "b" e a menor
    CHECK(render2d::partAt(scene, 0.196F, 0.5F) == 1);
    CHECK(render2d::partAt(scene, 0.18F, 0.5F) == 0);
    CHECK(render2d::partAt(Scene{}, 0.5F, 0.5F) == 0);
    CHECK(render2d::partName(scene, 2) == "b");
    CHECK(render2d::partName(scene, 0).empty());
    CHECK(render2d::partName(scene, 3).empty());
    CHECK(render2d::partIndex(scene, "a") == 1);
    CHECK(render2d::partIndex(scene, "x") == 0);
    CHECK(render2d::partIndex(scene, "") == 0);

    Scene real;
    std::string error;
    CHECK(render2d::decodeScene(reference(), real, error));
    CHECK(render2d::partIndex(real, "compressor") > 0);
    for (const auto& area : real.areas) {
        CHECK(render2d::partAt(real, area.x + area.w * 0.5F, area.y + area.h * 0.5F) != 0);
    }
}

bool isColor(const float* color, int r, int g, int b) {
    return std::fabs(color[0] * 255.0F - static_cast<float>(r)) < 1.0F &&
           std::fabs(color[1] * 255.0F - static_cast<float>(g)) < 1.0F &&
           std::fabs(color[2] * 255.0F - static_cast<float>(b)) < 1.0F;
}

// A moldura de foco entra por cima das formas, so em volta das areas da peca, com as cores do tema.
void testHighlight() {
    Scene scene = duasPecas();
    scene.shapes.resize(3);
    const Scene dark = render2d::highlighted(scene, 2);
    CHECK(dark.shapes.size() > 3);
    CHECK(dark.areas.size() == 2 && dark.parts.size() == 2);
    bool frame = false;
    for (std::size_t i = 3; i < dark.shapes.size(); ++i) {
        const render2d::Shape& s = dark.shapes[i];
        CHECK((static_cast<int>(s.flags) & static_cast<int>(render2d::kFlagScreen)) != 0);
        const bool box = s.kind == render2d::kShapeBox;
        const float x0 = box ? s.geom[0] - s.geom[2] : std::min(s.geom[0], s.geom[2]);
        const float x1 = box ? s.geom[0] + s.geom[2] : std::max(s.geom[0], s.geom[2]);
        const float y0 = box ? s.geom[1] - s.geom[3] : std::min(s.geom[1], s.geom[3]);
        const float y1 = box ? s.geom[1] + s.geom[3] : std::max(s.geom[1], s.geom[3]);
        CHECK(x0 >= 0.39F - 1e-5F && x1 <= 0.51F + 1e-5F && y0 >= 0.39F - 1e-5F && y1 <= 0.51F + 1e-5F);
        frame = frame || isColor(s.color, 0x38, 0xBD, 0xF8);
    }
    CHECK(frame);

    scene.background[0] = scene.background[1] = scene.background[2] = 0.95F;  // tema claro
    const Scene light = render2d::highlighted(scene, 2);
    bool blue = false, white = false;
    for (std::size_t i = 3; i < light.shapes.size(); ++i) {
        blue = blue || isColor(light.shapes[i].color, 0x03, 0x69, 0xA1);
        white = white || isColor(light.shapes[i].color, 255, 255, 255);
    }
    CHECK(blue && white);

    CHECK(render2d::highlighted(scene, 0).shapes.size() == 3);
    CHECK(render2d::highlighted(scene, 7).shapes.size() == 3);
}

/** Manifesto de vista: 2 camadas num atlas 8x4, 1 peca e 1 movimento. */
std::vector<std::uint8_t> view() {
    std::vector<std::uint8_t> b;
    auto word = [&](std::uint32_t v) { b.insert(b.end(), 4, 0); put(b, b.size() - 4, v); };
    auto real = [&](float v) { b.insert(b.end(), 4, 0); put(b, b.size() - 4, v); };
    for (const char c : {'R', 'S', 'I', '1'}) b.push_back(static_cast<std::uint8_t>(c));
    word(1);
    for (const float v : {0.8F, 1.0F, 0.0F, 0.1F, 0.2F, 1.0F, 2.0F}) real(v);  // mundo, fundo, rad/s
    for (const std::uint32_t v : {8U, 4U, 2U, 1U, 1U}) word(v);                  // atlas, camadas, pecas, movimentos
    for (const std::uint32_t movement : {0U, 1U}) {
        for (const std::uint32_t v : {0U, 0U, 4U, 4U}) word(v);
        for (const float v : {0.4F, 0.5F, 0.3F, 0.25F, 0.75F, 0.1F, 0.2F}) real(v);  // centro, meia, opacidade, pivo
        word(movement);
        word(movement);  // papel
    }
    word(6);
    for (const char c : {'p', 'i', 's', 't', 'a', 'o', '\0', '\0'}) b.push_back(static_cast<std::uint8_t>(c));
    for (std::uint32_t i = 0; i < render2d::kSamples * render2d::kChannels; ++i) real(i % render2d::kChannels == 6 ? 1.0F : 0.0F);
    return b;
}

// 2B.4-B: o arquivo da vista em camadas (RSI1); as imagens chegam ja decodificadas, a parte.
void testView() {
    const std::vector<std::uint8_t> pixels(8 * 4 * 4, 200), ids(8 * 4, 1);
    Scene scene;
    std::string error;
    CHECK(render2d::decodeView(view(), pixels, ids, scene, error));
    CHECK(error.empty());
    CHECK(scene.width == 0.8F && scene.height == 1.0F && scene.background[2] == 0.2F);
    CHECK(scene.atlas && scene.atlas->width == 8 && scene.atlas->consistent() && scene.atlas->ids[0] == 1);
    CHECK(scene.shapes.size() == 2 && scene.parts.size() == 1 && scene.parts[0] == "pistao");
    CHECK(scene.levels.size() == 1 && scene.table.size() == render2d::kSamples * render2d::kChannels);
    const render2d::Shape& second = scene.shapes[1];
    CHECK(second.kind == render2d::kShapeImage && second.movement == 1.0F && second.tau0 == 2.0F);
    CHECK(second.geom[0] == 0.4F && second.geom[3] == 0.25F && second.color[3] == 0.75F);
    CHECK(second.color2[2] == 0.5F && second.color2[3] == 1.0F && second.pivotY == 0.2F);
    CHECK(render2d::layerRole(second) == 1 && render2d::layerRole(scene.shapes[0]) == 0);

    // Transparencia por papel: so as camadas do papel mudam, e o atlas e o mesmo.
    const Scene faded = render2d::withLayerOpacity(scene, 1, 0.25F);
    CHECK(faded.shapes[0].color[3] == 0.75F && faded.shapes[1].color[3] == 0.25F && faded.atlas == scene.atlas);

    auto rejects = [&](std::vector<std::uint8_t> bytes, std::span<const std::uint8_t> rgba,
                       std::span<const std::uint8_t> map) {
        Scene out;
        std::string why;
        const bool ok = render2d::decodeView(bytes, rgba, map, out, why);
        return !ok && !why.empty() && out.shapes.empty() && !out.atlas;
    };
    for (std::size_t cut = 0; cut < view().size(); cut += 97) {
        auto torn = view();
        torn.resize(cut);
        CHECK(rejects(torn, pixels, ids));
    }
    auto longer = view();
    longer.push_back(0);
    CHECK(rejects(longer, pixels, ids));
    auto magic = view();
    magic[3] = '2';
    CHECK(rejects(magic, pixels, ids));
    auto outside = view();
    put(outside, 56 + 8, std::uint32_t{9});  // largura do primeiro recorte maior que o atlas
    CHECK(rejects(outside, pixels, ids));
    auto movement = view();
    put(movement, 56 + 44, std::uint32_t{2});  // movimento que nao existe
    CHECK(rejects(movement, pixels, ids));
    auto nan = view();
    put(nan, 56 + 16, std::nanf(""));
    CHECK(rejects(nan, pixels, ids));
    CHECK(rejects(view(), std::span(pixels).first(10), ids));
    CHECK(rejects(view(), pixels, std::span(ids).first(10)));
}

// O mecanismo em C++ segue os mesmos numeros do Canvas 2D (amostras geradas pelo TypeScript).
void testKinematics() {
    for (const KinematicSample& s : kKinematicSamples) {
        const float f = render2d::mechanism::phase(s.cylinder, s.angle);
        CHECK(std::fabs(render2d::mechanism::pin(s.cylinder, s.angle) - s.pin) < 0.001F);
        CHECK(std::fabs(f - s.phase) < 1e-4F);
        CHECK(std::fabs(render2d::mechanism::suctionLift(f) - s.suction) < 0.002F);
        CHECK(std::fabs(render2d::mechanism::dischargeLift(f) - s.discharge) < 0.002F);
    }
}

void testDecodeScale() {
    std::ifstream file(std::string(REFSIM_TEST_DATA) + "/cena_escala.bin", std::ios::binary);
    const std::vector<std::uint8_t> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
    Scene scene;
    std::string error;
    CHECK(render2d::decodeScene(bytes, scene, error));
    CHECK(scene.approach && scene.atlasName == "camara-fria" && scene.mechanism.has_value());
    CHECK(render2d::partName(scene, scene.mechanism->part) == "compressor");
    CHECK(scene.mechanism->before > 0 && scene.mechanism->before < scene.shapes.size());
    // O caminho do refrigerante sai das proprias formas: emendado do compressor a succao, e com a tabela da aparencia.
    const float path = render2d::flowLength(scene);
    CHECK(path > 15.0F && path < 30.0F && scene.levels.size() >= 5);
    render2d::FlowPoint before = render2d::flowPoint(scene, 0.0F);
    CHECK(before.valid && before.speed > 0.0F);
    float along = 0.0F;
    for (float at = 0.01F; at < path; at += 0.01F) {
        const render2d::FlowPoint p = render2d::flowPoint(scene, at);
        const float step = std::hypot(p.x - before.x, p.y - before.y);
        CHECK(p.valid && step < 0.02F);
        along += step;
        before = p;
    }
    CHECK(std::fabs(along - path) < 0.2F);
    CHECK(!render2d::flowPoint(Scene{}, 1.0F).valid && render2d::flowLength(Scene{}) == 0.0F);
    // Cortada em qualquer ponto do fim, e recusada.
    for (std::size_t cut = 4; cut <= 256; cut += 4) {
        CHECK(!render2d::decodeScene(std::span(bytes).first(bytes.size() - cut), scene, error));
    }
}

// Toque no tubo: o ponto do caminho sob o dedo, em reta e em curva; longe do tubo, nenhum.
void testFlowNear() {
    std::ifstream file(std::string(REFSIM_TEST_DATA) + "/cena_escala.bin", std::ios::binary);
    const std::vector<std::uint8_t> bytes{std::istreambuf_iterator<char>(file), std::istreambuf_iterator<char>()};
    Scene scene;
    std::string error;
    CHECK(render2d::decodeScene(bytes, scene, error));
    const float path = render2d::flowLength(scene);
    for (float at = 0.05F; at < path; at += 0.137F) {
        const render2d::FlowPoint p = render2d::flowPoint(scene, at);
        const float found = render2d::flowNear(scene, p.x, p.y, 0.008F, 1.0F);
        CHECK(found >= 0.0F);
        const render2d::FlowPoint q = render2d::flowPoint(scene, found);
        CHECK(std::hypot(q.x - p.x, q.y - p.y) < 0.005F);  // no cruzamento de dois trechos vale o lugar, nao a ordem
    }
    // Ao lado do primeiro pedaco reto: fora do tubo em escala, dentro com o tubo grosso.
    for (const render2d::Shape& s : scene.shapes) {
        if (!render2d::isFlow(s) || s.kind == render2d::kShapeArc) continue;
        const float dx = s.geom[2] - s.geom[0], dy = s.geom[3] - s.geom[1], n = std::hypot(dx, dy);
        if (n < 0.2F) continue;
        const float off = s.radius * 1.8F, x = (s.geom[0] + s.geom[2]) / 2 - dy / n * off, y = (s.geom[1] + s.geom[3]) / 2 + dx / n * off;
        CHECK(render2d::flowNear(scene, x, y, 0.0F, 1.0F) < 0.0F);
        CHECK(render2d::flowNear(scene, x, y, 0.0F, 2.4F) >= 0.0F);
        break;
    }
    CHECK(render2d::flowNear(scene, -50.0F, -50.0F, 0.02F, 2.4F) < 0.0F);
    CHECK(render2d::flowNear(Scene{}, 0.0F, 0.0F, 1.0F, 1.0F) < 0.0F);
}

}  // namespace

int main() {
    testFlowNear();
    testKinematics();
    testDecodeScale();
    testDecodeReference();
    testRejectsBadInput();
    testDecodeIdentification();
    testLabelLayout();
    testCameraWithSceneWorld();
    testPartAt();
    testHighlight();
    testView();
    return test::summary("vk_cena_test");
}
