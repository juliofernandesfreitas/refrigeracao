// Logica pura do motor (sem Vulkan em execucao): superficie, trajeto, camera, fila, estatisticas e cache.
#include <array>
#include <cstdint>
#include <cstring>
#include <limits>
#include <thread>
#include <vector>

#include "render2d/camera2d.hpp"
#include "render2d/tube_path.hpp"
#include "rhi/surface_policy.hpp"
#include "runtime/frame_governor.hpp"
#include "runtime/frame_stats.hpp"
#include "runtime/pipeline_cache_file.hpp"
#include "runtime/spsc_queue.hpp"
#include "test_check.hpp"

using namespace refsim;

namespace {

void testSurfacePolicy() {
    const VkExtent2D window{1440, 3120};

    // Pre-rotation: em 90/270 a swapchain usa a resolucao na orientacao nativa (lados trocados).
    const VkExtent2D r90 = rhi::swapchainExtent(window, VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR);
    CHECK(r90.width == 3120 && r90.height == 1440);
    const VkExtent2D r180 = rhi::swapchainExtent(window, VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR);
    CHECK(r180.width == 1440 && r180.height == 3120);
    const VkExtent2D back = rhi::logicalExtent(r90, VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR);
    CHECK(back.width == 1440 && back.height == 3120);

    // Matriz aplicada no clip space: identidade e as tres rotacoes (REV-05).
    auto apply = [](VkSurfaceTransformFlagBitsKHR t, float x, float y) {
        const auto m = rhi::preRotationMatrix(t);  // linhas: {m00, m01, m10, m11}
        return std::array<float, 2>{m[0] * x + m[1] * y, m[2] * x + m[3] * y};
    };
    const auto id = apply(VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR, 0.5F, -0.25F);
    CHECK_NEAR(id[0], 0.5, 1e-6);
    CHECK_NEAR(id[1], -0.25, 1e-6);
    const auto a90 = apply(VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR, 1.0F, 0.0F);
    CHECK_NEAR(a90[0], 0.0, 1e-6);
    CHECK_NEAR(a90[1], 1.0, 1e-6);
    const auto a180 = apply(VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR, 1.0F, 1.0F);
    CHECK_NEAR(a180[0], -1.0, 1e-6);
    CHECK_NEAR(a180[1], -1.0, 1e-6);
    const auto a270 = apply(VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR, 1.0F, 0.0F);
    CHECK_NEAR(a270[0], 0.0, 1e-6);
    CHECK_NEAR(a270[1], -1.0, 1e-6);

    CHECK(rhi::chooseImageCount(2, 0) == 3);
    CHECK(rhi::chooseImageCount(4, 0) == 4);
    CHECK(rhi::chooseImageCount(2, 2) == 2);

    // Janela 0x0 (multijanela/minimizada): nao ha swapchain possivel.
    CHECK(!rhi::isDrawable(VkExtent2D{0, 0}));
    CHECK(!rhi::isDrawable(VkExtent2D{1440, 0}));
    CHECK(rhi::isDrawable(window));

    // SUBOPTIMAL so recria quando rotacao ou tamanho mudam de fato (sem laco de recriacao).
    const rhi::SurfaceState current{window, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR};
    CHECK(!rhi::needsRecreate(current, rhi::SurfaceState{window, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR}));
    CHECK(rhi::needsRecreate(current, rhi::SurfaceState{window, VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR}));
    CHECK(rhi::needsRecreate(current, rhi::SurfaceState{VkExtent2D{3120, 1440}, VK_SURFACE_TRANSFORM_IDENTITY_BIT_KHR}));
}

void testTubePath() {
    const std::vector<render2d::TubePrimitive> path = render2d::buildTubePath();
    CHECK(path.size() == 16);
    CHECK_NEAR(path.front().s0, 0.0, 1e-6);
    CHECK_NEAR(path.back().s1, 1.0, 1e-5);

    int uBends = 0;
    for (std::size_t i = 0; i < path.size(); ++i) {
        const auto& cur = path[i];
        const auto& next = path[(i + 1) % path.size()];
        const render2d::PathPoint end = render2d::pointAt(cur, 1.0F);
        const render2d::PathPoint start = render2d::pointAt(next, 0.0F);
        // Circuito fechado e C1: posicao e tangente continuas em todas as emendas, inclusive a ultima.
        CHECK_NEAR(end.x, start.x, 1e-5);
        CHECK_NEAR(end.y, start.y, 1e-5);
        CHECK_NEAR(end.tx, start.tx, 1e-4);
        CHECK_NEAR(end.ty, start.ty, 1e-4);
        CHECK(cur.s1 > cur.s0);
        if (i + 1 < path.size()) CHECK_NEAR(cur.s1, next.s0, 1e-6);
        if (cur.kind == render2d::PrimitiveKind::Arc && std::fabs(cur.sweep) > 3.0F) ++uBends;
    }
    CHECK(uBends >= 4);
}

void testCamera() {
    render2d::Camera2D cam;
    cam.resize(1440.0F, 3120.0F);
    CHECK_NEAR(cam.zoom(), 1.0, 1e-6);

    // No zoom 1 o circuito inteiro cabe na janela.
    for (const auto& p : render2d::buildTubePath()) {
        const auto s = cam.worldToScreen(render2d::pointAt(p, 0.0F).x, render2d::pointAt(p, 0.0F).y);
        CHECK(s.x > 0.0F && s.x < 1440.0F && s.y > 0.0F && s.y < 3120.0F);
    }

    // O ponto sob os dedos fica parado durante a pinca.
    const float fx = 500.0F;
    const float fy = 1400.0F;
    const auto before = cam.screenToWorld(fx, fy);
    cam.zoomAt(4.0F, fx, fy);
    const auto after = cam.screenToWorld(fx, fy);
    CHECK_NEAR(cam.zoom(), 4.0, 1e-5);
    CHECK_NEAR(before.x, after.x, 1e-4);
    CHECK_NEAR(before.y, after.y, 1e-4);

    cam.zoomAt(100.0F, fx, fy);
    CHECK_NEAR(cam.zoom(), 16.0, 1e-5);
    cam.zoomAt(0.001F, fx, fy);
    CHECK_NEAR(cam.zoom(), 1.0, 1e-5);

    const float nan = std::numeric_limits<float>::quiet_NaN();
    cam.zoomAt(nan, fx, fy);
    cam.zoomAt(2.0F, nan, fy);
    cam.zoomAt(-3.0F, fx, fy);
    cam.panBy(nan, 0.0F);
    CHECK_NEAR(cam.zoom(), 1.0, 1e-5);
    CHECK(std::isfinite(cam.screenToWorld(0.0F, 0.0F).x));

    // Arrastar sem limite nunca leva o circuito para fora: o centro da tela continua sobre o desenho.
    cam.zoomAt(8.0F, fx, fy);
    for (int i = 0; i < 100; ++i) cam.panBy(-5000.0F, -5000.0F);
    const auto center = cam.screenToWorld(720.0F, 1560.0F);
    CHECK(center.x >= 0.0F && center.x <= 1.0F);
    CHECK(center.y >= 0.0F && center.y <= 1.46F);
}

void testSpscQueue() {
    runtime::SpscQueue<int, 4> q;
    int v = 0;
    CHECK(!q.pop(v));
    CHECK(q.push(1) && q.push(2) && q.push(3) && q.push(4));
    CHECK(!q.push(5));  // cheia: nao sobrescreve
    CHECK(q.pop(v) && v == 1);
    CHECK(q.push(5));

    runtime::SpscQueue<int, 64> shared;
    constexpr int kTotal = 20000;
    std::thread producer([&shared] {
        for (int i = 0; i < kTotal;) {
            if (shared.push(i)) ++i;
        }
    });
    int expected = 0;
    while (expected < kTotal) {
        int got = -1;
        if (shared.pop(got)) {
            if (got != expected) break;
            ++expected;
        }
    }
    producer.join();
    CHECK(expected == kTotal);
}

void testFrameStats() {
    runtime::FrameStats stats;
    CHECK_NEAR(stats.fps(), 0.0, 1e-9);
    CHECK_NEAR(stats.p95Ms(), 0.0, 1e-9);
    for (int i = 1; i <= 100; ++i) stats.push(static_cast<float>(i));
    CHECK_NEAR(stats.fps(), 1000.0 / 50.5, 1e-3);
    CHECK_NEAR(stats.p95Ms(), 95.0, 1e-4);
    stats.clear();
    CHECK_NEAR(stats.fps(), 0.0, 1e-9);
    // Caso da revisao (R-01): 10 % de quadros lentos e poucos muito rapidos.
    for (int i = 0; i < 4; ++i) stats.push(2.0F);
    for (int i = 0; i < 212; ++i) stats.push(8.3F);
    for (int i = 0; i < 24; ++i) stats.push(40.0F);
    CHECK_NEAR(stats.p95Ms(), 40.0, 1e-4);
}

/** Quadros atrasados: intervalo acima de 1,5 vez o periodo esperado. */
void testLateFrames() {
    runtime::FrameStats stats;
    CHECK_NEAR(stats.latePercent(8.33F), 0.0, 1e-9);
    for (int i = 0; i < 95; ++i) stats.push(8.4F);
    for (int i = 0; i < 5; ++i) stats.push(16.7F);
    CHECK_NEAR(stats.latePercent(8.33F), 5.0, 1e-3);
    CHECK_NEAR(stats.latePercent(16.67F), 0.0, 1e-9);  // a 60 FPS de proposito, 16,7 ms nao e atraso
    CHECK_NEAR(stats.latePercent(0.0F), 0.0, 1e-9);
    CHECK_NEAR(stats.meanMs(), (95.0 * 8.4 + 5.0 * 16.7) / 100.0, 1e-3);
}

void testFrameGovernor() {
    using namespace std::chrono_literals;
    using runtime::FrameGovernor;
    using runtime::PaceReason;
    const FrameGovernor::Clock::time_point t0{1h};
    constexpr double k60 = 1.0 / 60.0;
    constexpr double k30 = 1.0 / 30.0;

    FrameGovernor g{30s};
    g.touch(t0);
    CHECK_NEAR(g.pace(t0).periodSeconds, 0.0, 1e-9);  // uso normal: taxa cheia, sem limite
    CHECK(g.pace(t0).reason == PaceReason::Full);
    CHECK_NEAR(g.pace(t0 + 29s).periodSeconds, 0.0, 1e-9);
    CHECK_NEAR(g.pace(t0 + 30s).periodSeconds, k60, 1e-9);
    CHECK(g.pace(t0 + 30s).reason == PaceReason::Idle);
    g.touch(t0 + 40s);
    CHECK_NEAR(g.pace(t0 + 40s).periodSeconds, 0.0, 1e-9);  // o toque devolve a taxa cheia na hora
    g.setIdleReduction(false);
    CHECK_NEAR(g.pace(t0 + 300s).periodSeconds, 0.0, 1e-9);  // durante a medicao nao ha repouso
    g.setIdleReduction(true);
    g.touch(t0 + 300s);

    // Pressao termica: leve nao muda nada; moderada e severa reduzem na hora, mesmo com toque.
    g.setThermal(1, t0 + 300s);
    CHECK_NEAR(g.pace(t0 + 300s).periodSeconds, 0.0, 1e-9);
    g.setThermal(2, t0 + 301s);
    CHECK_NEAR(g.pace(t0 + 301s).periodSeconds, k60, 1e-9);
    CHECK(g.pace(t0 + 301s).reason == PaceReason::Thermal);
    g.setThermal(3, t0 + 302s);
    CHECK_NEAR(g.pace(t0 + 302s).periodSeconds, k30, 1e-9);
    g.touch(t0 + 303s);
    CHECK_NEAR(g.pace(t0 + 303s).periodSeconds, k30, 1e-9);
    // Esfriou: so volta depois de 10 s seguidos, para nao oscilar.
    g.setThermal(0, t0 + 304s);
    CHECK_NEAR(g.pace(t0 + 313s).periodSeconds, k30, 1e-9);
    g.setThermal(3, t0 + 313s);  // voltou a esquentar: a contagem recomeca
    g.setThermal(0, t0 + 314s);
    CHECK_NEAR(g.pace(t0 + 323s).periodSeconds, k30, 1e-9);
    CHECK_NEAR(g.pace(t0 + 324s).periodSeconds, 0.0, 1e-9);
    g.touch(t0 + 324s);
    // Outro aviso mais frio nao adia a volta.
    g.setThermal(4, t0 + 325s);
    g.setThermal(1, t0 + 326s);
    g.setThermal(0, t0 + 330s);
    CHECK_NEAR(g.pace(t0 + 336s).periodSeconds, 0.0, 1e-9);
    // REV07-07: reaquecer em um nivel intermediario ou descer em degraus recomeca a contagem.
    FrameGovernor h{std::chrono::hours(1)};
    h.touch(t0);
    h.setThermal(3, t0);
    h.setThermal(0, t0 + 1s);
    h.setThermal(2, t0 + 9s);
    h.setThermal(0, t0 + 10500ms);
    CHECK_NEAR(h.pace(t0 + 11s).periodSeconds, k30, 1e-9);
    CHECK_NEAR(h.pace(t0 + 21s).periodSeconds, 0.0, 1e-9);
    h.setThermal(3, t0 + 30s);
    h.setThermal(2, t0 + 31s);
    h.setThermal(0, t0 + 40900ms);
    CHECK_NEAR(h.pace(t0 + 41s).periodSeconds, k30, 1e-9);
    CHECK_NEAR(h.pace(t0 + 51s).periodSeconds, 0.0, 1e-9);
    g.setThermal(-1, t0 + 337s);  // valor desconhecido: ignora
    g.setThermal(99, t0 + 337s);
    CHECK_NEAR(g.pace(t0 + 337s).periodSeconds, k30, 1e-9);  // acima do conhecido: trata como o pior
}

void testPipelineCacheHeader() {
    VkPhysicalDeviceProperties props{};
    props.vendorID = 0x5143;
    props.deviceID = 0x43050A01;
    for (std::uint32_t i = 0; i < VK_UUID_SIZE; ++i) props.pipelineCacheUUID[i] = static_cast<std::uint8_t>(i);

    VkPipelineCacheHeaderVersionOne header{};
    header.headerSize = sizeof(header);
    header.headerVersion = VK_PIPELINE_CACHE_HEADER_VERSION_ONE;
    header.vendorID = props.vendorID;
    header.deviceID = props.deviceID;
    std::memcpy(header.pipelineCacheUUID, props.pipelineCacheUUID, VK_UUID_SIZE);
    std::vector<std::uint8_t> data(sizeof(header) + 8, 0);
    std::memcpy(data.data(), &header, sizeof(header));

    CHECK(runtime::isPipelineCacheCompatible(data, props));
    CHECK(!runtime::isPipelineCacheCompatible(std::vector<std::uint8_t>(4, 0), props));
    CHECK(!runtime::isPipelineCacheCompatible(std::vector<std::uint8_t>{}, props));
    auto other = data;
    other[sizeof(header) - 1] ^= 0xFF;  // UUID de outro driver
    CHECK(!runtime::isPipelineCacheCompatible(other, props));
    props.vendorID = 0x13B5;
    CHECK(!runtime::isPipelineCacheCompatible(data, props));
}

}  // namespace

int main() {
    testSurfacePolicy();
    testTubePath();
    testCamera();
    testSpscQueue();
    testFrameStats();
    testLateFrames();
    testFrameGovernor();
    testPipelineCacheHeader();
    return test::summary("vk_engine_logic_test");
}
