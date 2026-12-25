#pragma once

// Motor com thread propria de desenho. A interface (UI) so envia comandos; nada de Vulkan fora dessa thread.
#include <volk.h>

#include <array>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#include "render2d/tube_renderer.hpp"
#include "rhi/swapchain.hpp"
#include "runtime/frame_stats.hpp"
#include "runtime/spsc_queue.hpp"

namespace refsim::runtime {

enum class EngineState : int { Idle = 0, Running = 1, Paused = 2, Failed = 3 };

struct EngineMetrics {
    float fps = 0.0F;         // 0 quando nao ha animacao continua
    float frameP95Ms = 0.0F;  // intervalo entre quadros
    float cpuMs = 0.0F;       // gravacao e envio do ultimo quadro
    std::uint32_t width = 0, height = 0;
    std::int32_t transformDegrees = 0;
    std::uint64_t frames = 0;
    EngineState state = EngineState::Idle;
};

struct EngineConfig {
    std::vector<std::uint32_t> vertexShader;
    std::vector<std::uint32_t> fragmentShader;
    std::string pipelineCachePath;
    bool enableValidation = false;
    std::atomic<std::uint32_t>* validationMessages = nullptr;
    std::vector<const char*> instanceExtensions;  // VK_KHR_surface e a da plataforma
    std::function<void()> onFailure;              // chamado uma vez, na thread de desenho
};

/** Cria a superficie da plataforma na thread de desenho; VK_NULL_HANDLE indica falha. */
using SurfaceFactory = std::function<VkSurfaceKHR(VkInstance)>;

class Engine {
public:
    explicit Engine(EngineConfig config);
    ~Engine();
    Engine(const Engine&) = delete;
    Engine& operator=(const Engine&) = delete;

    /** Bloqueia ate a swapchain estar pronta (ou a janela 0x0). `false` = estado Failed. */
    bool attachSurface(SurfaceFactory factory, VkExtent2D sizeHint);
    /** Bloqueia ate a superficie ser destruida (surfaceDestroyed). */
    void detachSurface();

    void resize(std::uint32_t width, std::uint32_t height);
    void setResumed(bool resumed);
    void setPaused(bool paused);
    /** Gestos em pixels da janela; chamar de uma unica thread (a da interface). */
    void pan(float dx, float dy);
    void zoom(float factor, float focusX, float focusY);
    void trimMemory();

    [[nodiscard]] EngineMetrics metrics() const;
    [[nodiscard]] EngineState state() const;
    [[nodiscard]] std::string failureReason() const;

private:
    struct Input {
        bool zoom;
        float a, b, c;
    };
    enum class Command { None, Attach, Detach, Stop };
    static constexpr std::size_t kFramesInFlight = 2;

    bool runCommand(Command command);
    void loop();
    // Somente na thread de desenho:
    bool attach();
    void release();
    bool recreate(std::string& error);
    bool recreateOrFail();
    void drawFrame();
    bool createFrames();
    void fail(const std::string& reason);
    void publishState();
    [[nodiscard]] bool wantsAnimation() const;

    EngineConfig config_;

    mutable std::mutex mutex_;
    std::condition_variable wake_;
    std::condition_variable done_;
    Command command_ = Command::None;
    bool commandResult_ = false;
    SurfaceFactory factory_;
    VkExtent2D sizeHint_{0, 0};
    bool sizeChanged_ = false;
    bool resumed_ = false;
    bool paused_ = false;
    bool stateChanged_ = false;
    bool trimRequested_ = false;
    EngineMetrics metrics_{};
    std::string failure_;
    SpscQueue<Input, 256> inputs_;
    std::mutex commandMutex_;  // um comando bloqueante por vez

    // Estado exclusivo da thread de desenho.
    std::unique_ptr<rhi::Context> context_;
    std::unique_ptr<render2d::TubeRenderer> renderer_;
    VkFormat rendererFormat_ = VK_FORMAT_UNDEFINED;
    std::unique_ptr<rhi::Swapchain> swapchain_;
    VkSurfaceKHR surface_ = VK_NULL_HANDLE;
    VkCommandPool pool_ = VK_NULL_HANDLE;
    std::array<VkCommandBuffer, kFramesInFlight> commands_{};
    std::array<VkFence, kFramesInFlight> fences_{};
    std::array<VkSemaphore, kFramesInFlight> acquired_{};
    std::size_t frame_ = 0;
    VkExtent2D windowHint_{0, 0};
    bool activeResumed_ = false;
    bool activePaused_ = false;
    bool dirty_ = false;
    bool failed_ = false;
    render2d::Camera2D camera_;
    FrameStats stats_;
    double animationSeconds_ = 0.0;
    std::chrono::steady_clock::time_point lastFrame_{};
    bool continuous_ = false;  // o quadro anterior tambem era de animacao

    std::thread thread_;  // ultimo membro: tudo acima ja existe quando a thread comeca
};

}  // namespace refsim::runtime
