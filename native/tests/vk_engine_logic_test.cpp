// Logica pura do motor (sem Vulkan em execucao): superficie, trajeto, camera, fila, estatisticas e cache.
#include <array>
#include <cstdint>
#include <cstring>
#include <limits>
#include <thread>
#include <vector>

#include "render2d/camera2d.hpp"
#include "render2d/camera_motion.hpp"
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

bool near(render2d::Point2 p, float x, float y, float eps = 0.5F) {
    return std::fabs(p.x - x) <= eps && std::fabs(p.y - y) <= eps;
}

/** Retrato 1440x3120, mundo 1x1: a largura manda (1440 px por unidade). */
render2d::Camera2D portraitCamera() {
    render2d::Camera2D cam;
    cam.setWorld(1.0F, 1.0F);
    cam.resize(1440.0F, 3120.0F);
    return cam;
}

/** O enquadramento usa so a area livre: titulo, botoes e barras do Android ficam fora dele. */
void testCameraSafeArea() {
    render2d::Camera2D cam = portraitCamera();
    cam.setInsets({0.0F, 500.0F, 0.0F, 300.0F});
    CHECK_NEAR(cam.scale(), 1440.0, 1e-3);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 720.0F, 1660.0F));

    // Deitado, com colunas nas laterais: a altura livre manda e nada entra nas colunas.
    cam.resize(3120.0F, 1440.0F);
    cam.setInsets({840.0F, 100.0F, 840.0F, 60.0F});
    CHECK_NEAR(cam.scale(), 1280.0, 1e-3);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 1560.0F, 740.0F));
    CHECK(cam.worldToScreen(0.0F, 0.0F).x >= 840.0F && cam.worldToScreen(0.0F, 0.0F).y >= 100.0F);
    CHECK(cam.worldToScreen(1.0F, 1.0F).x <= 2280.0F && cam.worldToScreen(1.0F, 1.0F).y <= 1380.0F);
    const auto back = cam.screenToWorld(1560.0F, 740.0F);
    CHECK_NEAR(back.x, 0.5, 1e-5);
    CHECK_NEAR(back.y, 0.5, 1e-5);
    // O desenho recebe o ponto do mundo que esta no centro da janela.
    const auto view = cam.viewCenter();
    const auto middle = cam.screenToWorld(1560.0F, 720.0F);
    CHECK_NEAR(view.x, middle.x, 1e-6);
    CHECK_NEAR(view.y, middle.y, 1e-6);

    // Medidas impossiveis sao ignoradas: nada de escala nula ou negativa.
    cam.setInsets({-10.0F, 0.0F, 0.0F, 0.0F});
    cam.setInsets({std::numeric_limits<float>::quiet_NaN(), 0.0F, 0.0F, 0.0F});
    cam.setInsets({2000.0F, 0.0F, 2000.0F, 0.0F});
    CHECK_NEAR(cam.scale(), 1280.0, 1e-3);
}

/** Dois dedos: o ponto sob o foco anterior vai para o foco novo, com o zoom junto. */
void testCameraTransform() {
    render2d::Camera2D cam = portraitCamera();
    cam.zoomAt(4.0F, 720.0F, 1560.0F);
    const auto held = cam.screenToWorld(500.0F, 1400.0F);
    cam.transform(30.0F, -20.0F, 1.5F, 530.0F, 1380.0F);
    CHECK_NEAR(cam.zoom(), 6.0, 1e-4);
    CHECK(near(cam.worldToScreen(held.x, held.y), 530.0F, 1380.0F));
    // No limite do zoom o arrasto dos dois dedos continua valendo.
    cam.zoomAt(100.0F, 720.0F, 1560.0F);
    const auto at = cam.screenToWorld(700.0F, 1500.0F);
    cam.transform(40.0F, 10.0F, 2.0F, 740.0F, 1510.0F);
    CHECK(near(cam.worldToScreen(at.x, at.y), 740.0F, 1510.0F));
    const float zoom = cam.zoom();
    cam.transform(std::numeric_limits<float>::quiet_NaN(), 0.0F, 1.0F, 1.0F, 1.0F);
    cam.transform(0.0F, 0.0F, 0.0F, 1.0F, 1.0F);
    CHECK(cam.zoom() == zoom && std::isfinite(cam.screenToWorld(0.0F, 0.0F).x));
}

/** Folga nos limites: arrasta mesmo enquadrado, sem perder o desenho e sem puxar o foco para o centro. */
void testCameraOverscroll() {
    render2d::Camera2D cam = portraitCamera();
    cam.panBy(100.0F, 0.0F);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 820.0F, 1560.0F));
    cam.panBy(1.0e6F, 0.0F);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 720.0F + 0.3F * 720.0F, 1560.0F));
    cam.panBy(0.0F, -1.0e6F);
    CHECK_NEAR(cam.worldToScreen(0.5F, 0.0F).y, -0.3 * 1560.0, 0.5);

    // Perto do enquadramento, a pinca nao salta: o ponto sob os dedos fica parado.
    cam.reset();
    const auto held = cam.screenToWorld(200.0F, 1900.0F);
    cam.zoomAt(1.2F, 200.0F, 1900.0F);
    CHECK(near(cam.worldToScreen(held.x, held.y), 200.0F, 1900.0F));

    cam.zoomAt(6.0F, 720.0F, 1560.0F);
    cam.panBy(1.0e6F, 1.0e6F);
    CHECK_NEAR(cam.worldToScreen(0.0F, 0.0F).x, 0.3 * 720.0, 0.5);
    CHECK_NEAR(cam.worldToScreen(0.0F, 0.0F).y, 0.3 * 1560.0, 0.5);
}

/** Restaurar, girar a tela e abrir as medidas. */
void testCameraViewportChanges() {
    render2d::Camera2D cam = portraitCamera();
    CHECK(cam.framed());
    cam.zoomAt(4.0F, 100.0F, 1000.0F);
    cam.panBy(50.0F, 60.0F);
    CHECK(!cam.framed());
    cam.reset();
    CHECK(cam.framed() && cam.zoom() == 1.0F);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 720.0F, 1560.0F));

    // Girando depois de aproximar: mesmo zoom e o mesmo ponto no meio da area livre.
    cam.zoomAt(4.0F, 400.0F, 1300.0F);
    const auto middle = cam.screenToWorld(720.0F, 1560.0F);
    cam.resize(3120.0F, 1440.0F);
    cam.setInsets({840.0F, 100.0F, 840.0F, 60.0F});
    CHECK_NEAR(cam.zoom(), 4.0, 1e-5);
    CHECK(near(cam.worldToScreen(middle.x, middle.y), 1560.0F, 740.0F));

    // Abrir o painel de medidas com o desenho aproximado nao o move.
    cam.resize(1440.0F, 3120.0F);
    cam.setInsets({0.0F, 200.0F, 0.0F, 300.0F});
    cam.panBy(10.0F, 10.0F);
    const auto held = cam.screenToWorld(600.0F, 1500.0F);
    cam.setInsets({0.0F, 600.0F, 0.0F, 300.0F});
    CHECK(near(cam.worldToScreen(held.x, held.y), 600.0F, 1500.0F));
}

/** Passa `seconds` em quadros de 1/`hz`. */
/** 2A: a cena troca com a tela aberta. Zoom e ponto no meio ficam; enquadrado continua enquadrado. */
void testCameraWorldChange() {
    render2d::Camera2D cam = portraitCamera();
    cam.changeWorld(1.0F, 1.2F);
    CHECK(cam.framed());
    CHECK_NEAR(cam.center().y, 0.6, 1e-6);

    cam.zoomAt(4.0F, 500.0F, 1000.0F);
    cam.panBy(-100.0F, 50.0F);
    const float zoom = cam.zoom();
    const auto held = cam.center();
    for (const float height : {1.2F, 1.25F, 1.2F}) {
        cam.changeWorld(1.0F, height);
        CHECK(!cam.framed());
        CHECK(cam.zoom() == zoom);
        CHECK_NEAR(cam.center().x, held.x, 1e-6);
        CHECK_NEAR(cam.center().y, held.y, 1e-6);
    }
    cam.changeWorld(0.0F, -1.0F);  // medidas impossiveis: nada muda
    CHECK(cam.zoom() == zoom);
}

void run(render2d::CameraMotion& motion, render2d::Camera2D& cam, float seconds, float hz = 120.0F) {
    const int frames = static_cast<int>(std::lround(seconds * hz));
    for (int i = 0; i < frames; ++i) motion.step(1.0F / hz, cam);
}

void testCameraInertia() {
    render2d::CameraMotion motion;
    render2d::Camera2D cam = portraitCamera();
    cam.zoomAt(8.0F, 720.0F, 1560.0F);
    CHECK(!motion.active() && !motion.step(0.01F, cam));

    const auto start = cam.worldToScreen(0.5F, 0.5F);
    motion.fling(1000.0F, -500.0F);
    CHECK(motion.active());
    run(motion, cam, 3.0F);
    CHECK(!motion.active());  // para sozinha
    const auto end = cam.worldToScreen(0.5F, 0.5F);
    // Distancia curta e previsivel: perto de velocidade / amortecimento (200 px por 1000 px/s).
    CHECK(end.x - start.x > 180.0F && end.x - start.x <= 200.0F);
    CHECK(start.y - end.y > 85.0F && start.y - end.y <= 100.0F);

    // A 60 ou a 120 quadros por segundo o desenho chega ao mesmo lugar.
    render2d::Camera2D slow = cam;
    motion.fling(1000.0F, 0.0F);
    run(motion, cam, 0.5F, 120.0F);
    render2d::CameraMotion other;
    other.fling(1000.0F, 0.0F);
    run(other, slow, 0.5F, 60.0F);
    CHECK_NEAR(cam.worldToScreen(0.5F, 0.5F).x, slow.worldToScreen(0.5F, 0.5F).x, 0.5);

    motion.fling(1000.0F, 0.0F);
    motion.stop();  // o dedo voltou a tela
    CHECK(!motion.active() && !motion.step(0.01F, cam));
    motion.fling(std::numeric_limits<float>::quiet_NaN(), 0.0F);
    CHECK(!motion.active());

    // Batendo no limite, para em vez de continuar "empurrando".
    cam.reset();
    motion.fling(20000.0F, 0.0F);
    run(motion, cam, 0.1F);
    CHECK(!motion.active());
}

void testCameraAnimations() {
    render2d::CameraMotion motion;
    render2d::Camera2D cam = portraitCamera();
    const auto tapped = cam.screenToWorld(400.0F, 1300.0F);
    motion.doubleTap(cam, 400.0F, 1300.0F);
    CHECK(motion.active());
    float last = cam.zoom();
    for (int i = 0; i < 60; ++i) {
        motion.step(1.0F / 120.0F, cam);
        CHECK(cam.zoom() >= last);
        CHECK(near(cam.worldToScreen(tapped.x, tapped.y), 400.0F, 1300.0F));
        last = cam.zoom();
    }
    CHECK(!motion.active());
    CHECK_NEAR(cam.zoom(), 2.5, 1e-3);

    cam.zoomAt(3.0F, 400.0F, 1300.0F);  // ja bem perto: o duplo toque volta ao enquadramento
    cam.panBy(200.0F, 100.0F);
    motion.doubleTap(cam, 100.0F, 100.0F);
    last = cam.zoom();
    for (int i = 0; i < 60; ++i) {
        motion.step(1.0F / 120.0F, cam);
        CHECK(cam.zoom() <= last);
        last = cam.zoom();
    }
    CHECK(!motion.active() && cam.framed() && cam.zoom() == 1.0F);
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 720.0F, 1560.0F));

    cam.panBy(300.0F, 0.0F);  // restaurar sem zoom: so o centro volta
    motion.reset(cam);
    run(motion, cam, 0.5F);
    CHECK(!motion.active() && cam.framed());
    CHECK(near(cam.worldToScreen(0.5F, 0.5F), 720.0F, 1560.0F));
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
    testCameraSafeArea();
    testCameraTransform();
    testCameraOverscroll();
    testCameraViewportChanges();
    testCameraWorldChange();
    testCameraInertia();
    testCameraAnimations();
    testSpscQueue();
    testFrameStats();
    testLateFrames();
    testFrameGovernor();
    testPipelineCacheHeader();
    return test::summary("vk_engine_logic_test");
}
