// Perda da GPU, atrasos, encerramento com a GPU presa, medidas e ritmo adaptativo, com Validation Layers.
#include <volk.h>

#include <array>
#include <atomic>
#include <chrono>
#include <cstring>
#include <filesystem>
#include <functional>
#include <memory>
#include <mutex>
#include <random>
#include <string>
#include <thread>
#include <vector>

#include "runtime/engine.hpp"
#include "test_check.hpp"
#include "vk_engine_test_support.hpp"

using namespace refsim;
using namespace test;
using Clock = std::chrono::steady_clock;

namespace {

// O volk expoe as funcoes Vulkan como ponteiros globais. O teste troca os ponteiros dentro do aviso de estado, que
// roda na propria thread de desenho: sem corrida. Cada contexto novo recarrega os ponteiros e desfaz a troca.
namespace fake {
PFN_vkWaitForFences realWait;
PFN_vkAcquireNextImageKHR realAcquire;
PFN_vkQueueSubmit realSubmit;
PFN_vkQueuePresentKHR realPresent;
PFN_vkDeviceWaitIdle realIdle;
PFN_vkCreateQueryPool realCreatePool;
PFN_vkDestroyQueryPool realDestroyPool;
PFN_vkCmdWriteTimestamp realTimestamp;
PFN_vkCmdPushConstants realPush;
PFN_vkGetPipelineCacheData realCacheData;
PFN_vkDestroySurfaceKHR realDestroySurface;
PFN_vkGetQueryPoolResults realQueryResults;
PFN_vkEndCommandBuffer realEndCommands;
PFN_vkCreateSwapchainKHR realCreateSwapchain;

std::atomic<int> waitFailures{0}, acquireFailures{0}, submitFailures{0}, presentFailures{0};
std::atomic<int> queryFailures{0}, idleFailures{0}, endFailures{0}, swapchainFailures{0};
std::atomic<VkResult> failure{VK_ERROR_DEVICE_LOST};
std::atomic<int> idleMs{0};
std::atomic<bool> truncatedCache{false};
std::atomic<int> idleCalls{0}, poolsAlive{0}, poolsCreated{0}, timestamps{0}, cacheReads{0}, surfacesDestroyed{0};
std::function<void()> duringAcquire;  // chamada uma vez, na thread de desenho, enquanto espera a imagem
std::atomic<bool> hookArmed{false}, captureNext{false};
std::vector<float> firstViewAfterHook;
std::mutex pushMutex;
std::vector<float> lastView;  // largura, altura, escala, centro x, centro y
float lastTime = 0.0F;

bool take(std::atomic<int>& counter) {
    int left = counter.load();
    while (left > 0) {
        if (counter.compare_exchange_weak(left, left - 1)) return true;
    }
    return false;
}

VKAPI_ATTR VkResult VKAPI_CALL wait(VkDevice d, std::uint32_t n, const VkFence* f, VkBool32 all, std::uint64_t ns) {
    if (!take(waitFailures)) return realWait(d, n, f, all, ns);
    if (failure == VK_TIMEOUT) std::this_thread::sleep_for(std::chrono::nanoseconds(ns));
    return failure;
}
VKAPI_ATTR VkResult VKAPI_CALL acquire(VkDevice d, VkSwapchainKHR s, std::uint64_t ns, VkSemaphore sem, VkFence f,
                                       std::uint32_t* image) {
    if (hookArmed.exchange(false)) {
        duringAcquire();
        captureNext = true;
    }
    if (!take(acquireFailures)) return realAcquire(d, s, ns, sem, f, image);
    if (failure == VK_TIMEOUT) std::this_thread::sleep_for(std::chrono::nanoseconds(ns));
    return failure;
}
VKAPI_ATTR VkResult VKAPI_CALL queryResults(VkDevice d, VkQueryPool p, std::uint32_t first, std::uint32_t n,
                                            std::size_t size, void* data, VkDeviceSize stride, VkQueryResultFlags flags) {
    return take(queryFailures) ? VK_ERROR_DEVICE_LOST : realQueryResults(d, p, first, n, size, data, stride, flags);
}
VKAPI_ATTR VkResult VKAPI_CALL endCommands(VkCommandBuffer c) {
    const VkResult result = realEndCommands(c);
    return take(endFailures) ? VK_ERROR_OUT_OF_HOST_MEMORY : result;
}
VKAPI_ATTR VkResult VKAPI_CALL createSwapchain(VkDevice d, const VkSwapchainCreateInfoKHR* i,
                                               const VkAllocationCallbacks* a, VkSwapchainKHR* out) {
    return take(swapchainFailures) ? VK_ERROR_DEVICE_LOST : realCreateSwapchain(d, i, a, out);
}
VKAPI_ATTR VkResult VKAPI_CALL submit(VkQueue q, std::uint32_t n, const VkSubmitInfo* info, VkFence f) {
    return take(submitFailures) ? failure.load() : realSubmit(q, n, info, f);
}
VKAPI_ATTR VkResult VKAPI_CALL present(VkQueue q, const VkPresentInfoKHR* info) {
    const VkResult result = realPresent(q, info);
    return take(presentFailures) ? failure.load() : result;
}
VKAPI_ATTR VkResult VKAPI_CALL idle(VkDevice d) {
    ++idleCalls;
    std::this_thread::sleep_for(std::chrono::milliseconds(idleMs));
    const VkResult result = realIdle(d);
    return take(idleFailures) ? VK_ERROR_DEVICE_LOST : result;
}
VKAPI_ATTR VkResult VKAPI_CALL createPool(VkDevice d, const VkQueryPoolCreateInfo* i, const VkAllocationCallbacks* a,
                                          VkQueryPool* pool) {
    ++poolsCreated;
    ++poolsAlive;
    return realCreatePool(d, i, a, pool);
}
VKAPI_ATTR void VKAPI_CALL destroyPool(VkDevice d, VkQueryPool pool, const VkAllocationCallbacks* a) {
    --poolsAlive;
    realDestroyPool(d, pool, a);
}
VKAPI_ATTR void VKAPI_CALL timestamp(VkCommandBuffer c, VkPipelineStageFlagBits s, VkQueryPool p, std::uint32_t q) {
    ++timestamps;
    realTimestamp(c, s, p, q);
}
VKAPI_ATTR void VKAPI_CALL push(VkCommandBuffer c, VkPipelineLayout l, VkShaderStageFlags s, std::uint32_t offset,
                                std::uint32_t size, const void* data) {
    std::array<float, 12> values{};
    if (offset == 0 && size == sizeof(values)) {
        std::memcpy(values.data(), data, sizeof(values));
        const std::lock_guard<std::mutex> lock(pushMutex);
        lastView = {values[4], values[5], values[6], values[8], values[9]};
        lastTime = values[7];
        if (captureNext.exchange(false)) firstViewAfterHook = lastView;
    }
    realPush(c, l, s, offset, size, data);
}
VKAPI_ATTR VkResult VKAPI_CALL cacheData(VkDevice d, VkPipelineCache c, std::size_t* size, void* data) {
    ++cacheReads;
    const VkResult result = cacheDataWithFullHeader(realCacheData, d, c, size, data);
    if (truncatedCache && data != nullptr) *size = 20;
    return result;
}
VKAPI_ATTR void VKAPI_CALL destroySurface(VkInstance i, VkSurfaceKHR s, const VkAllocationCallbacks* a) {
    ++surfacesDestroyed;
    realDestroySurface(i, s, a);
}

template <typename F>
void swap(F& global, F& real, F replacement) {
    if (global == replacement) return;
    real = global;
    global = replacement;
}

/** Chamar na thread de desenho. */
void install() {
    swap(vkWaitForFences, realWait, &wait);
    swap(vkAcquireNextImageKHR, realAcquire, &acquire);
    swap(vkQueueSubmit, realSubmit, &submit);
    swap(vkQueuePresentKHR, realPresent, &present);
    swap(vkDeviceWaitIdle, realIdle, &idle);
    swap(vkCreateQueryPool, realCreatePool, &createPool);
    swap(vkDestroyQueryPool, realDestroyPool, &destroyPool);
    swap(vkCmdWriteTimestamp, realTimestamp, &timestamp);
    swap(vkCmdPushConstants, realPush, &push);
    swap(vkGetPipelineCacheData, realCacheData, &cacheData);
    swap(vkDestroySurfaceKHR, realDestroySurface, &destroySurface);
    swap(vkGetQueryPoolResults, realQueryResults, &queryResults);
    swap(vkEndCommandBuffer, realEndCommands, &endCommands);
    swap(vkCreateSwapchainKHR, realCreateSwapchain, &createSwapchain);
}

void reset() {
    waitFailures = acquireFailures = submitFailures = presentFailures = 0;
    queryFailures = idleFailures = endFailures = swapchainFailures = 0;
    failure = VK_ERROR_DEVICE_LOST;
    idleMs = 0;
    truncatedCache = false;
    idleCalls = poolsAlive = poolsCreated = timestamps = cacheReads = surfacesDestroyed = 0;
}

std::vector<float> view() {
    const std::lock_guard<std::mutex> lock(pushMutex);
    return lastView;
}
float animationTime() {
    const std::lock_guard<std::mutex> lock(pushMutex);
    return lastTime;
}
}  // namespace fake

VKAPI_ATTR VkResult VKAPI_CALL lostCreateDevice(VkPhysicalDevice, const VkDeviceCreateInfo*,
                                                const VkAllocationCallbacks*, VkDevice*) {
    return VK_ERROR_DEVICE_LOST;
}

PFN_vkCreateDevice realCreateDevice;

/** Motor com os ponteiros trocados assim que comeca a desenhar, e o historico dos estados. */
struct Rig {
    std::atomic<std::uint32_t> ownLosses{0};
    std::atomic<int> recoverings{0};
    std::function<void(EngineState)> onState;
    std::unique_ptr<Engine> engine;
    Engine* running = nullptr;  // o aviso tambem chega durante a destruicao, com `engine` ja nulo

    explicit Rig(std::function<void(runtime::EngineConfig&)> tweak = {}, bool resumed = true) {
        fake::reset();
        runtime::EngineConfig c = config();
        c.deviceLosses = &ownLosses;
        c.onStateChange = [this] {
            const EngineState state = running->state();
            if (state == EngineState::Recovering) ++recoverings;
            else if (state == EngineState::Running || state == EngineState::Paused) fake::install();
            if (onState) onState(state);
        };
        if (tweak) tweak(c);
        engine = std::make_unique<Engine>(std::move(c));
        running = engine.get();
        engine->setResumed(resumed);
    }
    Engine& operator*() const { return *engine; }
    Engine* operator->() const { return engine.get(); }
};

float ms(Clock::duration d) { return std::chrono::duration<float, std::milli>(d).count(); }

/** A-01: um atraso que passa sozinho nao encerra o motor nem gasta a recuperacao. */
void transientStall() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    fake::failure = VK_TIMEOUT;
    fake::waitFailures = 5;  // 500 ms sem resposta
    CHECK(waitFor([] { return fake::waitFailures == 0; }));
    CHECK(advances(*rig));
    CHECK(rig->state() == EngineState::Running);
    CHECK(rig->metrics().stalls >= 1);
    CHECK(rig->metrics().deviceLosses == 0);
    CHECK(rig.recoverings == 0);
}

bool scaleIs(float expected) {
    const std::vector<float> v = fake::view();
    return v.size() == 5 && std::fabs(v[2] - expected) < 0.5F;
}

/** A area livre muda o enquadramento; a inercia e o restaurar aparecem no que vai para o shader. */
void viewportAndMotion() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    CHECK(waitFor([] { return scaleIs(360.0F); }));  // janela 360x780, mundo 1 x 1,46
    rig->setViewportInsets(360, 780, {0.0F, 300.0F, 0.0F, 100.0F});
    CHECK(waitFor([] { return scaleIs(380.0F / 1.46F); }));
    // Medidas da tela deitada antes do giro chegar ao motor: guardadas, nao aplicadas na tela em pe.
    rig->setViewportInsets(780, 360, {200.0F, 0.0F, 200.0F, 0.0F});
    CHECK(advances(*rig, 5));
    CHECK(scaleIs(380.0F / 1.46F));
    rig->resize(780, 360);
    CHECK(waitFor([] { return scaleIs(360.0F / 1.46F); }));

    rig->zoom(6.0F, 390.0F, 180.0F);
    CHECK(advances(*rig, 5));
    const std::vector<float> before = fake::view();
    rig->fling(-600.0F, 0.0F);  // desenho para a esquerda: a camera anda para a direita
    CHECK(waitFor([&] { return fake::view()[3] > before[3] + 0.05F; }));
    rig->resetView();
    CHECK(waitFor([] { return scaleIs(360.0F / 1.46F); }));
}

/** O toque que chega enquanto o quadro espera a tela entra nesse mesmo quadro, sem um quadro de atraso. */
void lateInputSameFrame() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig, 10));
    const std::vector<float> before = fake::view();
    fake::duringAcquire = [&rig] { rig->pan(40.0F, 0.0F); };
    fake::hookArmed = true;
    CHECK(advances(*rig, 10));
    std::vector<float> seen;
    {
        const std::lock_guard<std::mutex> lock(fake::pushMutex);
        seen = fake::firstViewAfterHook;
    }
    CHECK(seen.size() == 5 && before.size() == 5 && seen[3] < before[3] - 0.05F);
}

/** Perda em cada ponto do quadro: recupera uma vez, com a mesma camera, e na segunda desiste. */
void lossAtEveryStep() {
    for (std::atomic<int>* step : {&fake::waitFailures, &fake::acquireFailures, &fake::submitFailures,
                                   &fake::presentFailures}) {
        Rig rig;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        rig->zoom(3.0F, 100.0F, 200.0F);
        CHECK(advances(*rig, 10));
        const std::vector<float> before = fake::view();
        const float time = fake::animationTime();

        *step = 1;
        CHECK(waitFor([&] { return rig.recoverings == 1; }));
        CHECK(waitFor([&] { return rig->state() == EngineState::Running; }));
        CHECK(advances(*rig, 10));
        CHECK(rig->metrics().deviceLosses == 1);
        CHECK(rig->failureReason().empty());
        CHECK(!before.empty() && fake::view() == before);
        CHECK(time > 0.0F && fake::animationTime() > time);  // a animacao continua, nao recomeca

        *step = 1;
        CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
        CHECK(rig->failureReason() == "device_lost");
        CHECK(rig.recoverings == 1);
        CHECK(rig->detachSurface(5s));
        CHECK(!attach(*rig));
    }
}

/** Pausado, a imagem tem de reaparecer depois da recuperacao, mesmo sem animacao. */
void lossWhilePaused() {
    Rig rig;
    CHECK(attach(*rig));
    rig->setPaused(true);
    CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(*rig) == 0);
    const std::uint64_t frames = rig->metrics().frames;
    rig->simulateDeviceLost();
    CHECK(waitFor([&] { return rig.recoverings == 1 && rig->state() == EngineState::Paused; }));
    CHECK(waitFor([&] { return rig->metrics().frames > frames; }));
    CHECK(framesWhileIdle(*rig) == 0);
}

/** Perda descoberta so ao voltar do segundo plano. */
void lossInBackground() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    rig->setResumed(false);
    CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
    fake::swapchainFailures = 1;
    rig->setResumed(true);
    CHECK(waitFor([&] { return rig.recoverings == 1; }));
    CHECK(advances(*rig));
    CHECK(rig->state() == EngineState::Running);
}

/** Se a GPU nao volta, a falha diz que foi na recuperacao, e nao ha terceira tentativa. */
void lossDuringRecovery() {
    int opened = 0;
    Rig rig;
    CHECK(attach(*rig, [&opened](VkInstance instance) {
        if (++opened == 2) {
            realCreateDevice = vkCreateDevice;
            vkCreateDevice = lostCreateDevice;
        }
        return headlessSurface(instance);
    }));
    CHECK(advances(*rig));
    rig->simulateDeviceLost();
    CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
    CHECK(rig->failureReason() == "recovery_failed:device_lost");
    CHECK(rig->waitCommands(5s));
    std::this_thread::sleep_for(100ms);
    CHECK(rig->detachSurface(5s));
    CHECK(opened == 2);
    vkCreateDevice = realCreateDevice;
}

/** Falta de memoria e janela perdida nao sao perda da GPU: nao gastam a tentativa. */
void otherErrorsAreNotDeviceLoss() {
    for (const auto& [error, reason] :
         {std::pair{VK_ERROR_OUT_OF_DEVICE_MEMORY, "out_of_memory"}, std::pair{VK_ERROR_SURFACE_LOST_KHR, "surface_lost"}}) {
        Rig rig;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        fake::failure = error;
        fake::acquireFailures = 1;
        CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
        CHECK(rig->failureReason() == reason);
        CHECK(rig.ownLosses == 0);
        CHECK(rig.recoverings == 0);
    }
}

/** Reabrir a tela nao devolve a tentativa: a conta e do processo. */
void budgetSurvivesReopening() {
    std::atomic<std::uint32_t> process{0};
    for (int i = 0; i < 2; ++i) {
        Rig rig([&](runtime::EngineConfig& c) { c.deviceLosses = &process; });
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        rig->simulateDeviceLost();
        if (i == 0) {
            CHECK(waitFor([&] { return rig.recoverings == 1; }));
            CHECK(advances(*rig));
        } else {
            CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
            CHECK(rig.recoverings == 0);
        }
    }
}

/** GPU que nunca responde: recupera no limite, e desiste se continuar presa. */
void hungGpu() {
    Rig rig([](runtime::EngineConfig& c) { c.hangLimit = 300ms; });
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    fake::failure = VK_TIMEOUT;
    fake::waitFailures = 1000;
    CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
    CHECK(rig->failureReason() == "gpu_hung");
    CHECK(rig.recoverings == 1);
}

/** A-02: com a GPU presa, quem chama espera so o limite; a superficie e a janela seguem validas ate o fim. */
void detachDoesNotBlock() {
    Rig rig;
    auto window = std::make_shared<int>(0);
    std::weak_ptr<int> alive = window;
    rig->attachSurface([window](VkInstance i) { return headlessSurface(i); }, {360, 780});
    window.reset();
    CHECK(advances(*rig));
    fake::idleMs = 1500;
    fake::idleCalls = 0;
    const Clock::time_point begin = Clock::now();
    CHECK(!rig->detachSurface(250ms));
    CHECK(ms(Clock::now() - begin) < 1000.0F);
    CHECK(!alive.expired());
    CHECK(fake::surfacesDestroyed == 0);
    CHECK(waitFor([&] { return alive.expired(); }));
    CHECK(fake::surfacesDestroyed == 1);
    CHECK(fake::idleCalls == 1);  // antes eram duas esperas seguidas
    CHECK(rig->waitCommands(5s));
    CHECK(rig->state() == EngineState::Idle);
}

/** A superficie some durante uma espera longa ou no meio da recuperacao. */
void detachDuringTrouble() {
    {
        Rig rig;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        fake::failure = VK_TIMEOUT;
        fake::waitFailures = 1000;
        std::this_thread::sleep_for(150ms);
        const Clock::time_point begin = Clock::now();
        CHECK(rig->detachSurface(1s));  // a espera e em fatias de 100 ms
        CHECK(ms(Clock::now() - begin) < 1000.0F);
        CHECK(rig->state() == EngineState::Idle);
        fake::waitFailures = 0;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        CHECK(rig->metrics().deviceLosses == 0);
    }
    {
        int opened = 0;
        Rig rig;
        rig.onState = [&](EngineState s) {
            if (s == EngineState::Recovering) fake::idleMs = 400;
        };
        const auto factory = [&opened](VkInstance i) { return ++opened, headlessSurface(i); };
        CHECK(attach(*rig, factory));
        CHECK(advances(*rig));
        rig->simulateDeviceLost();
        CHECK(waitFor([&] { return rig.recoverings == 1; }));
        rig->detachSurface(50ms);
        CHECK(rig->waitCommands(5s));
        CHECK(opened == 1);  // nao recriou nada para uma janela que ja foi embora
        CHECK(rig->state() == EngineState::Idle);
        CHECK(rig->failureReason().empty());
        fake::idleMs = 0;
        CHECK(attach(*rig, factory));
        CHECK(advances(*rig));
    }
}

/** Diagnostico desligado: nenhum objeto nem comando de medicao. Ligado: medidas separadas. */
void gpuTimeOnlyOnDemand() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig, 40));
    CHECK(fake::poolsCreated == 0 && fake::timestamps == 0);
    runtime::EngineMetrics m = rig->metrics();
    CHECK(m.fps == 0.0F && m.cpuMs == 0.0F && m.gpuMs < 0.0F);

    rig->setDiagnostics(true, 120.0F);
    const std::uint64_t start = m.frames;
    CHECK(waitFor([&] { return rig->metrics().gpuMs > 0.0F; }));
    CHECK(advances(*rig, 40));
    m = rig->metrics();
    CHECK(m.fps > 0.0F && m.cpuMs > 0.0F && m.waitMs > 0.0F && m.gpuP95Ms >= m.gpuMs * 0.5F);
    CHECK(fake::poolsCreated == 1);
    const auto sampled = static_cast<std::uint64_t>(fake::timestamps / 2);
    CHECK(sampled > 0 && sampled <= (rig->metrics().frames - start) / 8 + 2);  // so 1 a cada 8 quadros

    rig->setDiagnostics(false, 120.0F);
    CHECK(waitFor([] { return fake::poolsAlive == 0; }));
    const int stamps = fake::timestamps;
    CHECK(advances(*rig, 20));
    CHECK(fake::timestamps == stamps);

    // Depois de uma recuperacao, o relogio volta com o contexto novo.
    rig->setDiagnostics(true, 120.0F);
    CHECK(waitFor([] { return fake::poolsAlive == 1; }));
    rig->simulateDeviceLost();
    CHECK(waitFor([&] { return rig.recoverings == 1; }));
    CHECK(waitFor([&] { return rig->metrics().gpuMs > 0.0F; }));
}

VKAPI_ATTR void VKAPI_CALL queuesWithoutClock(VkPhysicalDevice device, std::uint32_t* count,
                                              VkQueueFamilyProperties* families);
PFN_vkGetPhysicalDeviceQueueFamilyProperties realQueues;
VKAPI_ATTR void VKAPI_CALL queuesWithoutClock(VkPhysicalDevice device, std::uint32_t* count,
                                              VkQueueFamilyProperties* families) {
    realQueues(device, count, families);
    for (std::uint32_t i = 0; families != nullptr && i < *count; ++i) families[i].timestampValidBits = 0;
}

/** Sem relogio na fila, a medida e omitida; as outras continuam. */
void gpuTimeUnsupported() {
    Rig rig;
    CHECK(attach(*rig, [](VkInstance instance) {
        realQueues = vkGetPhysicalDeviceQueueFamilyProperties;
        vkGetPhysicalDeviceQueueFamilyProperties = queuesWithoutClock;
        return headlessSurface(instance);
    }));
    rig->setDiagnostics(true, 120.0F);
    CHECK(advances(*rig, 40));
    CHECK(rig->metrics().gpuMs < 0.0F);
    CHECK(rig->metrics().cpuMs > 0.0F);
    CHECK(fake::poolsCreated == 0);
    CHECK(rig->detachSurface(5s));
    vkGetPhysicalDeviceQueueFamilyProperties = realQueues;
}

/** A-03: o cache vai para o disco uma vez, nunca depois de uma perda. */
void pipelineCacheWrites() {
    const std::string path = (std::filesystem::temp_directory_path() / "refsim_recovery_cache.bin").string();
    std::filesystem::remove(path);
    const auto withCache = [&](runtime::EngineConfig& c) { c.pipelineCachePath = path; };
    {
        Rig rig(withCache);
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        rig->simulateDeviceLost();
        CHECK(waitFor([&] { return rig.recoverings == 1; }));
        CHECK(advances(*rig));
        CHECK(!std::filesystem::exists(path));  // a perda descartou o cache
        CHECK(rig->detachSurface(5s));
        CHECK(std::filesystem::exists(path));
        const int reads = fake::cacheReads;
        CHECK(attach(*rig));
        CHECK(rig->detachSurface(5s));
        CHECK(fake::cacheReads == reads);  // ja gravado nesta sessao
    }
    const auto written = std::filesystem::last_write_time(path);
    std::this_thread::sleep_for(20ms);
    {
        Rig rig(withCache);
        CHECK(attach(*rig));
        CHECK(advances(*rig));
    }
    CHECK(std::filesystem::last_write_time(path) == written);  // mesmo conteudo: nao regrava
    std::filesystem::remove(path);
}

/** Um cache que o proprio motor recusaria ao abrir nao vai para o disco (o Mesa 26.2 informa 20 bytes). */
void truncatedCacheIsNotSaved() {
    const std::string path = (std::filesystem::temp_directory_path() / "refsim_truncated_cache.bin").string();
    std::filesystem::remove(path);
    {
        Rig rig([&](runtime::EngineConfig& c) { c.pipelineCachePath = path; });
        fake::truncatedCache = true;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        CHECK(rig->detachSurface(5s));
        CHECK(fake::cacheReads > 0);
        CHECK(rig->state() != EngineState::Failed);
    }
    CHECK(!std::filesystem::exists(path));
    std::filesystem::remove(path);
}

/** Calor: o ritmo cai de verdade, um gesto nao fura o limite, e em pausa nada e desenhado. */
void thermalPace() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    CHECK(rig->metrics().targetFps == 0.0F);
    rig->setThermalStatus(3);
    CHECK(waitFor([&] { return rig->metrics().targetFps == 30.0F; }));
    CHECK(rig->metrics().paceReason == runtime::PaceReason::Thermal);
    const std::uint64_t start = rig->metrics().frames;
    const Clock::time_point begin = Clock::now();
    while (Clock::now() - begin < 1s) {
        rig->pan(1.0F, 0.0F);
        std::this_thread::sleep_for(4ms);
    }
    const std::uint64_t frames = rig->metrics().frames - start;
    CHECK(frames >= 10 && frames <= 32);
    rig->setPaused(true);
    CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(*rig) == 0);
    rig->pan(5.0F, 0.0F);
    CHECK(advances(*rig, 1));
}

/** Repouso: 60 FPS sem interacao; gesto e "continuar" devolvem a taxa cheia, e a medicao nao e afetada. */
void idlePace() {
    Rig rig([](runtime::EngineConfig& c) { c.idleAfter = 200ms; });
    CHECK(attach(*rig));
    CHECK(waitFor([&] { return rig->metrics().paceReason == runtime::PaceReason::Idle; }));
    CHECK(rig->metrics().targetFps == 60.0F);
    rig->pan(1.0F, 0.0F);
    CHECK(waitFor([&] { return rig->metrics().paceReason == runtime::PaceReason::Full; }));
    rig->setPaused(true);
    CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
    std::this_thread::sleep_for(300ms);
    const std::uint64_t frames = rig->metrics().frames;
    rig->setPaused(false);
    CHECK(waitFor([&] { return rig->metrics().frames >= frames + 4; }));
    CHECK(rig->metrics().paceReason == runtime::PaceReason::Full);
    rig->setDiagnostics(true, 120.0F);
    std::this_thread::sleep_for(400ms);
    CHECK(rig->metrics().paceReason == runtime::PaceReason::Full);
}

/** REV07-02: imagem da tela que nunca chega tambem e GPU presa. */
void acquireNeverReturns() {
    for (const VkResult result : {VK_TIMEOUT, VK_NOT_READY}) {
        Rig rig([](runtime::EngineConfig& c) { c.hangLimit = 300ms; c.waitSlice = 20ms; });
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        fake::failure = result;
        fake::acquireFailures = 1000000;
        CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
        CHECK(rig->failureReason() == "gpu_hung");
        CHECK(rig->metrics().stalls >= 1);
        CHECK(rig.recoverings == 1);
    }
}

/** REV07-03: a perda avisada pelo relogio da GPU ou pela espera ao desligar as medidas tambem recupera. */
void lossSeenByDiagnostics() {
    {
        Rig rig;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        rig->setDiagnostics(true, 120.0F);
        CHECK(waitFor([&] { return rig->metrics().gpuMs > 0.0F; }));
        fake::queryFailures = 1;
        CHECK(waitFor([&] { return rig.recoverings == 1; }));
        CHECK(advances(*rig));
        CHECK(rig->metrics().deviceLosses == 1);
    }
    {
        Rig rig;
        CHECK(attach(*rig));
        CHECK(advances(*rig));
        rig->setDiagnostics(true, 120.0F);
        CHECK(waitFor([] { return fake::poolsAlive == 1; }));
        rig->setPaused(true);
        CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
        fake::idleFailures = 1;
        rig->setDiagnostics(false, 120.0F);
        CHECK(waitFor([&] { return rig.recoverings == 1; }));
        CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
        CHECK(rig->metrics().deviceLosses == 1);
    }
}

/** REV07-04: falha entre pedir a imagem e enviar o quadro ainda espera a GPU antes de destruir. */
void failureAfterAcquireWaits() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    rig->setPaused(true);
    CHECK(waitFor([&] { return rig->state() == EngineState::Paused; }));
    CHECK(framesWhileIdle(*rig) == 0);
    fake::idleCalls = 0;
    fake::endFailures = 1;
    rig->resize(200, 400);
    CHECK(waitFor([&] { return rig->state() == EngineState::Failed; }));
    CHECK(rig->waitCommands(5s));
    CHECK(rig->detachSurface(5s));
    CHECK(fake::idleCalls == 2);  // uma para recriar a swapchain, outra antes de soltar tudo
}

/** REV07-05: perda e encerramento esperam a GPU uma vez so. */
void teardownWaitsOnce() {
    Rig rig;
    CHECK(attach(*rig));
    CHECK(advances(*rig));
    fake::idleCalls = 0;
    rig->simulateDeviceLost();
    CHECK(waitFor([&] { return rig.recoverings == 1; }));
    CHECK(advances(*rig));
    CHECK(fake::idleCalls == 1);
    fake::idleCalls = 0;
    rig.engine.reset();
    CHECK(fake::idleCalls == 1);
}

/** REV07-08: aberto em segundo plano, nao segura imagens da tela ate voltar. */
void attachInBackground() {
    Rig rig({}, false);
    CHECK(attach(*rig));
    CHECK(rig->state() == EngineState::Paused);
    CHECK(rig->metrics().width == 0);
    rig->setResumed(true);
    CHECK(advances(*rig));
    CHECK(rig->metrics().width == 360);
}

/** REV07-10: a troca de ritmo nao mistura intervalos do ritmo anterior. */
void paceChangeClearsIntervals() {
    Rig rig;
    CHECK(attach(*rig));
    rig->setDiagnostics(true, 120.0F);
    CHECK(advances(*rig, 100));
    rig->setThermalStatus(3);
    CHECK(waitFor([&] { return rig->metrics().targetFps == 30.0F; }));
    CHECK(advances(*rig, 4));
    CHECK(rig->metrics().fps > 0.0F && rig->metrics().fps < 45.0F);
}

/** Comandos em qualquer ordem, com falhas no meio: nunca trava, nunca vaza a janela. */
void adversarial() {
    std::mt19937 random(20261225);
    const auto pick = [&](int n) { return static_cast<int>(random() % static_cast<unsigned>(n)); };
    auto window = std::make_shared<int>(0);
    for (int round = 0; round < 12; ++round) {
        Rig rig([](runtime::EngineConfig& c) { c.hangLimit = 200ms; c.waitSlice = 20ms; });
        for (int step = 0; step < 60; ++step) {
            switch (pick(13)) {
                case 0:
                case 1:
                case 2: rig->attachSurface([window](VkInstance i) { return headlessSurface(i); }, {360, 780}); break;
                case 3: rig->detachSurface(std::chrono::milliseconds(pick(20))); break;
                case 4: rig->setResumed(pick(3) != 0); break;
                case 5: rig->setPaused(pick(2) == 0); break;
                case 6: rig->resize(static_cast<std::uint32_t>(pick(3) * 200), 700); break;
                case 7: rig->setDiagnostics(pick(2) == 0, 120.0F); break;
                case 8: rig->zoom(1.3F, 10.0F, 10.0F); break;
                case 9: rig->trimMemory(); break;
                case 10: rig->setThermalStatus(pick(5)); break;
                case 11: if (pick(4) == 0) rig->simulateDeviceLost(); break;
                default:
                    fake::failure = pick(2) == 0 ? VK_TIMEOUT : VK_ERROR_DEVICE_LOST;
                    if (pick(3) == 0) fake::waitFailures = pick(4);
                    break;
            }
            std::this_thread::sleep_for(std::chrono::milliseconds(pick(6)));
        }
        const Clock::time_point begin = Clock::now();
        rig.engine->detachSurface(5s);
        CHECK(ms(Clock::now() - begin) < 4000.0F);
        CHECK(window.use_count() == 1);
        CHECK(rig.ownLosses <= 2);
    }
}

}  // namespace

int main() {
    const std::array<std::pair<const char*, void (*)()>, 25> tests{{
        {"transientStall", transientStall},
        {"lossAtEveryStep", lossAtEveryStep},
        {"lossWhilePaused", lossWhilePaused},
        {"lossInBackground", lossInBackground},
        {"lossDuringRecovery", lossDuringRecovery},
        {"otherErrorsAreNotDeviceLoss", otherErrorsAreNotDeviceLoss},
        {"budgetSurvivesReopening", budgetSurvivesReopening},
        {"hungGpu", hungGpu},
        {"detachDoesNotBlock", detachDoesNotBlock},
        {"detachDuringTrouble", detachDuringTrouble},
        {"gpuTimeOnlyOnDemand", gpuTimeOnlyOnDemand},
        {"gpuTimeUnsupported", gpuTimeUnsupported},
        {"pipelineCacheWrites", pipelineCacheWrites},
        {"truncatedCacheIsNotSaved", truncatedCacheIsNotSaved},
        {"viewportAndMotion", viewportAndMotion},
        {"lateInputSameFrame", lateInputSameFrame},
        {"thermalPace", thermalPace},
        {"idlePace", idlePace},
        {"acquireNeverReturns", acquireNeverReturns},
        {"lossSeenByDiagnostics", lossSeenByDiagnostics},
        {"failureAfterAcquireWaits", failureAfterAcquireWaits},
        {"teardownWaitsOnce", teardownWaitsOnce},
        {"attachInBackground", attachInBackground},
        {"paceChangeClearsIntervals", paceChangeClearsIntervals},
        {"adversarial", adversarial},
    }};
    for (const auto& [name, run] : tests) {
        const Clock::time_point begin = Clock::now();
        const int failed = test::failures;
        const std::uint32_t messages = validationMessages;
        run();
        CHECK(validationMessages == messages);
        std::cout << (test::failures == failed ? "ok   " : "FALHA ") << name << " (" << static_cast<int>(ms(Clock::now() - begin))
                  << " ms)" << std::endl;
    }
    return test::summary("vk_engine_recovery_test");
}
