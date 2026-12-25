// Cena do simulador (RSC1): contrato com o TypeScript, entradas invalidas, leiaute do texto e camera.
#include <algorithm>
#include <cstring>
#include <fstream>
#include <iterator>
#include <vector>

#include "render2d/camera2d.hpp"
#include "render2d/cena.hpp"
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
    put(bad, bad.size() - (1U + render2d::kSamples * render2d::kChannels) * 4U, std::uint32_t{9});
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

}  // namespace

int main() {
    testDecodeReference();
    testRejectsBadInput();
    testDecodeIdentification();
    testLabelLayout();
    testCameraWithSceneWorld();
    return test::summary("vk_cena_test");
}
