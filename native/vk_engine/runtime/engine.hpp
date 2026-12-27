#pragma once

// Motor com thread propria de desenho. A interface (UI) so envia comandos; nada de Vulkan fora dessa thread.
// A interface nunca espera a GPU, salvo detachSurface(), que tem limite de tempo.
#include <volk.h>

#include <array>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <deque>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#include "render2d/camera_motion.hpp"
#include "render2d/cena.hpp"
#include "render2d/escoamento.hpp"
#include "render2d/mecanismo.hpp"
#include "render2d/renderer.hpp"
#include "rhi/gpu_timer.hpp"
#include "rhi/swapchain.hpp"
#include "runtime/frame_governor.hpp"
#include "runtime/frame_stats.hpp"
#include "runtime/spsc_queue.hpp"

namespace refsim::runtime {

enum class EngineState : int { Idle = 0, Running = 1, Paused = 2, Failed = 3, Recovering = 4 };

/** Medidas separadas por origem. Os tempos so sao preenchidos com o diagnostico ligado. */
struct EngineMetrics {
    // CPU: gravar e enviar os comandos, sem as esperas.
    float cpuMs = 0.0F;
    float cpuP95Ms = 0.0F;
    // GPU: trabalho do quadro. Negativo = nao medido ou sem suporte.
    float gpuMs = -1.0F;
    float gpuP95Ms = -1.0F;
    // Apresentacao: tempo que a CPU esperou pela fila e pela tela (cerca, imagem e present).
    float waitMs = 0.0F;
    float waitP95Ms = 0.0F;
    // Fluidez: intervalo entre quadros. A 120 Hz com sincronia vertical, o ideal e 8,33 ms, nao menos.
    float fps = 0.0F;
    float frameP95Ms = 0.0F;
    float latePercent = 0.0F;
    // Ritmo pedido pelo motor: 0 = acompanha a tela.
    float targetFps = 0.0F;
    PaceReason paceReason = PaceReason::Full;

    std::uint32_t width = 0, height = 0;
    std::int32_t transformDegrees = 0;
    std::uint64_t frames = 0;
    std::uint32_t deviceLosses = 0;  // no processo
    std::uint32_t stalls = 0;        // atrasos da GPU que passaram sozinhos ou viraram perda
    EngineState state = EngineState::Idle;
};

/** Enquadramento do ultimo quadro desenhado (mapa pequeno e testes). */
struct ViewState {
    float zoom = 1.0F;
    float x = 0.0F, y = 0.0F;  // ponto do mundo no meio da area livre
    float time = 0.0F;         // relogio da animacao, em segundos (para com a pausa; anda no ritmo pedido)
};

struct EngineConfig {
    /** Cena do simulador (V0.2), ja decodificada; os shaders acima devem ser os da cena. Nulo = PoC de tubos. */
    std::shared_ptr<const render2d::Scene> scene;
    /** Arranjo da mesma cena para a janela mais larga que alta. Nulo = `scene` em qualquer posicao. */
    std::shared_ptr<const render2d::Scene> sceneLandscape;
    std::vector<std::uint32_t> vertexShader;
    std::vector<std::uint32_t> fragmentShader;
    std::string pipelineCachePath;
    bool enableValidation = false;
    std::atomic<std::uint32_t>* validationMessages = nullptr;
    std::vector<const char*> instanceExtensions;  // VK_KHR_surface e a da plataforma

    /** Chamada na thread de desenho a cada mudanca de estado; nao pode bloquear nem chamar o motor. */
    std::function<void()> onStateChange;
    /** Diario da abertura: cada passo antes de comecar (`passo`), na thread de desenho, so ate o primeiro quadro. */
    std::function<void(const char* step)> onStep;
    /** Perdas da GPU no processo inteiro: reabrir a tela nao devolve a tentativa. Nulo = conta por motor. */
    std::atomic<std::uint32_t>* deviceLosses = nullptr;
    /** Uma espera normal acaba muito antes; a fatia so limita o tempo ate notar um pedido de fechar. */
    std::chrono::milliseconds waitSlice{100};
    /** GPU sem responder por este tempo seguido e tratada como perdida. */
    std::chrono::milliseconds hangLimit{4000};
    /** Sem interacao por este tempo, a animacao cai para 60 FPS. */
    std::chrono::milliseconds idleAfter{30000};
};

/** Cria a superficie da plataforma na thread de desenho; VK_NULL_HANDLE indica falha. O motor guarda a funcao
 *  (e o que ela captura, como a referencia da janela) ate a superficie ser destruida. */
using SurfaceFactory = std::function<VkSurfaceKHR(VkInstance)>;

/** So um Engine por processo de cada vez: o volk guarda as funcoes Vulkan em ponteiros globais (REV07-09). */
class Engine {
public:
    static constexpr std::uint32_t kMaxRecoveries = 1;

    explicit Engine(EngineConfig config);
    /** Espera a thread de desenho acabar: com a GPU presa pode demorar. Nao chamar na thread de interface. */
    ~Engine();
    Engine(const Engine&) = delete;
    Engine& operator=(const Engine&) = delete;

    /** Nao bloqueia: o resultado chega por onStateChange (Running/Paused, ou Failed). */
    void attachSurface(SurfaceFactory factory, VkExtent2D sizeHint);
    /** Espera a superficie ser destruida, no maximo `limit`. `false` = a thread de desenho ainda vai termina-la. */
    bool detachSurface(std::chrono::milliseconds limit);
    /** Espera os comandos ja enviados (testes). */
    bool waitCommands(std::chrono::milliseconds limit);

    /**
     * Troca a cena com o motor aberto, sem recriar contexto, swapchain nem pipeline: camera, gestos, pausa e tempo
     * da animacao continuam. Nao bloqueia; de varias pendentes vale a ultima. Ignorado na PoC (sem cena).
     */
    void updateScene(std::shared_ptr<const render2d::Scene> scene,
                     std::shared_ptr<const render2d::Scene> sceneLandscape);
    void resize(std::uint32_t width, std::uint32_t height);
    void setResumed(bool resumed);
    void setPaused(bool paused);
    /** Gestos em pixels da janela; chamar de uma unica thread (a da interface). Nenhum deles aloca. */
    void transform(float dx, float dy, float factor, float focusX, float focusY);
    void pan(float dx, float dy) { transform(dx, dy, 1.0F, 0.0F, 0.0F); }
    void zoom(float factor, float focusX, float focusY) { transform(0.0F, 0.0F, factor, focusX, focusY); }
    /** Dedo solto em movimento (px/s): segue por inercia. */
    void fling(float vx, float vy);
    /** Dedo de volta a tela: o movimento para onde esta. */
    void stopMotion();
    /**
     * Na cena em escala: numa peca, ela fica escolhida e a camera vai ate ela; na que ja estava escolhida, amplia mais;
     * no fundo, volta ao circuito inteiro; na linha, amplia o ponto. Nas outras cenas so amplia, sem escolher.
     */
    void doubleTap(float x, float y);
    /**
     * Deslize rapido, na cena em escala: `step` 1 = proxima peca do circuito, -1 = anterior, 0 = circuito inteiro.
     * So navega se, ao encostar o dedo, a camera estava enquadrada (circuito inteiro ou peca escolhida). Com a camera
     * levada a mao, ou noutra cena, vira inercia com a velocidade `vx`, `vy` (px/s).
     */
    void swipe(int step, float vx, float vy);
    /** Centraliza e restaura o enquadramento. */
    void resetView();
    /**
     * V0.2 2B.3. Toque simples: escolhe a peca sob o ponto (ou nenhuma) e desenha a moldura de foco. O duplo toque
     * que vier em seguida desfaz a escolha. Mesma thread dos gestos. Sem cena (PoC), nada muda.
     */
    void tap(float x, float y);
    void clearSelection();
    /** Escolhe a peca pelo identificador e leva a camera ate ela, como o toque. So na cena em escala; nome que nao esta
     *  na cena nao muda nada. Thread dos gestos. */
    void selectPart(std::string id);
    /** Identificador da peca escolhida no modelo tecnico; vazio = nenhuma. */
    [[nodiscard]] std::string selection() const;
    /**
     * Inspecao de uma peca: outra cena no mesmo motor. A primeira chamada guarda o enquadramento do circuito; as
     * seguintes so trocam o desenho. Nao bloqueia. Ignorado na PoC.
     *
     * 2B.4-B: uma cena com imagens (vista.hpp) e uma vista em camadas: tem escolha propria, destacada pelo
     * contorno, e a do circuito volta ao sair. Imagens maiores que o aparelho aceita sao ignoradas.
     */
    void openDetail(std::shared_ptr<const render2d::Scene> scene,
                    std::shared_ptr<const render2d::Scene> sceneLandscape);
    void closeDetail();
    /** Opacidade (0 a 1) das camadas de um papel da vista (vista.hpp); volta ao padrao ao sair. Thread dos gestos. */
    void setLayerOpacity(std::uint32_t role, float opacity);
    /** Compressor em movimento da cena em escala: voltas por segundo (mechanism::kMinSpeed a kMaxSpeed) e o que se
     *  mostra dele. O fluido e os ventiladores acompanham. Thread dos gestos. */
    void setMechanism(float turnsPerSecond, bool gas, bool oil);
    /**
     * Regulador de pressao dos pressostatos de alta: pressao e ajustes do KP5 em bar, e se cada contato esta aberto (quem
     * decide e a interface). Qualquer um aberto para o compressor e o fluido; o ventilador da evaporadora continua. Thread
     * dos gestos.
     */
    void setPressure(float bar, float cutOut, float differential, bool mainOpen, bool compactOpen);
    /** Ritmo do relogio da animacao: 1 = normal, 0.25 = camera lenta (entre 0.05 e 1; numero invalido nao entra). */
    void setPace(float factor);
    /** Grossura dos tubos na cena em escala (render2d::kMinTubes a kMaxTubes). Thread dos gestos. */
    void setTubes(float scale);
    /**
     * Mudancas de estado, na cena em escala: leva a camera ao ponto do caminho a `at` (unidades do mundo) da saida do
     * compressor e mostra as setas de calor. `follow` acompanha dali em diante a porcao do fluido. Mexer na camera para
     * de acompanhar; tocar, navegar ou `at` negativo encerra. Thread dos gestos.
     */
    void showFlow(float at, bool follow);
    /** Onde esta o ponto mostrado, em unidades do mundo desde o compressor; negativo = nenhum. */
    [[nodiscard]] float flowPosition() const { return publishedFlow_.load(std::memory_order_acquire); }
    /** Area da janela `width` x `height` ocupada por controles e barras: o enquadramento fica fora dela. */
    void setViewportInsets(std::uint32_t width, std::uint32_t height, const render2d::Insets& insets);
    void trimMemory();
    /** Liga as medidas (e o relogio da GPU, por amostragem). Desligado, o motor nao mede nada. */
    void setDiagnostics(bool enabled, float displayHz);
    /** Pressao termica do Android (0 a 6). */
    void setThermalStatus(int status);
#ifdef REFSIM_FAULT_INJECTION
    /** Finge a perda da GPU no proximo quadro. */
    void simulateDeviceLost();
#endif

    /** Largura do mundo em desenho (muda quando o motor troca de cena ao girar); 0 antes da primeira janela. */
    [[nodiscard]] float worldWidth() const { return worldWidth_.load(std::memory_order_acquire); }
    /** Quantas vezes o desenho (pipeline) foi montado: trocar a cena nao conta. */
    [[nodiscard]] std::uint32_t rendererBuilds() const { return rendererBuilds_.load(std::memory_order_acquire); }
    [[nodiscard]] ViewState view() const;
    [[nodiscard]] EngineMetrics metrics() const;
    [[nodiscard]] EngineState state() const;
    [[nodiscard]] std::string failureReason() const;

private:
    using Clock = std::chrono::steady_clock;
    struct Input {
        enum class Kind : std::uint8_t { Transform, Fling, Stop, DoubleTap, Reset, Tap, Deselect, Select, Swipe, Opacity, Mechanism, Tubes, Flow, Pressure, Pace };
        Kind kind;
        float a, b, c, d, e;
    };
    struct Viewport {
        std::uint32_t width = 0, height = 0;
        render2d::Insets insets;
    };
    enum class CommandType { Attach, Detach, Stop, Scene, Detail };
    struct Command {
        CommandType type;
        SurfaceFactory factory;
        std::shared_ptr<const render2d::Scene> scene, sceneLandscape;  // Scene e Detail (nulas = sair)
    };
    struct Windows {
        FrameStats interval, cpu, wait, gpu;
    };
    static constexpr std::size_t kFramesInFlight = rhi::GpuTimer::kSlots;
    static constexpr std::uint64_t kGpuSampleEvery = 8;
    /** Fracao do menor lado da janela. */
    static constexpr float kTapSlackOnScreen = 0.025F;
    /** Ate aqui a tela ainda mostra o circuito inteiro. */
    static constexpr float kFramedZoom = 1.02F;
    /** Parte do circuito que se ve ao mostrar um estado (unidades do mundo). */
    static constexpr float kFlowWidth = 0.34F, kFlowHeight = 0.12F;

    void send(const Input& input);
    std::uint64_t enqueue(CommandType type, SurfaceFactory factory = nullptr);
    bool waitTicket(std::uint64_t ticket, std::chrono::milliseconds limit);
    void loop();
    // Somente na thread de desenho:
    void execute(Command& command);
    /** Escreve um passo no diario da abertura; nada depois que o primeiro quadro saiu. */
    void step(const char* text) const {
        if (config_.onStep && !opened_) config_.onStep(text);
    }
    void attach();
    void release();
    void applyScene(std::shared_ptr<const render2d::Scene> scene,
                    std::shared_ptr<const render2d::Scene> sceneLandscape);
    void applyDetail(std::shared_ptr<const render2d::Scene> scene,
                     std::shared_ptr<const render2d::Scene> sceneLandscape);
    /** A cena que a janela atual pede: inspecao ou circuito, em pe ou deitada. Nula = PoC. */
    [[nodiscard]] const render2d::Scene* sceneFor(bool landscape) const;
    /** A vista em camadas com as opacidades pedidas; o circuito como veio. */
    [[nodiscard]] render2d::Scene withOpacities(const render2d::Scene& scene) const;
    /** O que se desenha de `scene`: com a peca escolhida destacada (circuito e vista em camadas). */
    [[nodiscard]] render2d::Scene composed(const render2d::Scene& scene) const;
    /** Entrega a cena atual ao desenho ja montado. `false` = a anterior continua. */
    bool present(const render2d::Scene& scene);
    void choose(std::string id);
    /** Cena em escala: leva a camera ate a peca escolhida, ou de volta ao circuito inteiro. A animacao nao para. */
    void approachSelection();
    void doubleTapOnScale(float x, float y);
    /** Remonta o desenho com outras imagens. `false` = as imagens sao as mesmas. */
    bool dropRendererFor(const render2d::Scene& scene);
    void select(std::string id);
    bool recreate(std::string& error);
    bool recreateOrFail();
    void drawFrame();
    /** Folga do toque em volta das pecas, em unidades do mundo. */
    [[nodiscard]] float tapSlack() const;
    /** Aplica a camera os gestos pendentes. */
    void applyInputs();
    /** Move o ponto mostrado e leva a camera ate ele; as setas de calor aparecem e somem aos poucos. */
    void stepFlow(float seconds, float fluidSeconds);
    void stepSwitches(float seconds);
    void leaveFlow();
    [[nodiscard]] bool flowMoving() const { return flowCamera_ || flowLook_.heat != heatTarget(); }
    [[nodiscard]] float heatTarget() const { return flowAt_ >= 0.0F && flowArrows_ ? 1.0F : 0.0F; }
    /** Aplica a area livre, se ela for da janela atual (no giro, uma chega antes da outra). */
    void applyViewport();
    bool waitForSlot();
    void noteStall();
    bool createFrames();
    void onError(VkResult result, const char* reason);
    void onSetupError(const std::string& error);
    void lose(const char* reason);
    void fail(const std::string& reason);
    void publishState();
    /** Ha um pedido de soltar a superficie ou de encerrar: abandona esperas e recuperacao. */
    [[nodiscard]] bool interrupted() const { return releases_.load(std::memory_order_acquire) > 0; }
    [[nodiscard]] bool canDraw() const;
    [[nodiscard]] bool wantsAnimation() const { return canDraw() && !activePaused_; }

    EngineConfig config_;
    std::atomic<std::uint32_t> ownLosses_{0};

    mutable std::mutex mutex_;
    std::condition_variable wake_;
    std::condition_variable done_;
    std::deque<Command> queue_;
    std::uint64_t issued_ = 0;
    std::uint64_t completed_ = 0;
    std::atomic<int> releases_{0};
    VkExtent2D sizeHint_{0, 0};
    bool sizeChanged_ = false;
    bool resumed_ = false;
    bool paused_ = false;
    bool stateChanged_ = false;
    bool trimRequested_ = false;
    bool diagnosticsWanted_ = false;
    float displayHz_ = 0.0F;
    int thermalStatus_ = -1;  // aviso ainda nao aplicado
    EngineMetrics metrics_{};
    Windows windows_;
    std::string failure_;
    std::string publishedSelection_;  // protegido por mutex_
    std::string requestedPart_;       // idem: a peca de selectPart
    std::atomic<std::uint64_t> frames_{0};
    std::atomic<float> worldWidth_{0.0F};
    std::atomic<std::uint32_t> rendererBuilds_{0};
    std::atomic<float> publishedFlow_{-1.0F};
    ViewState view_;  // protegido por mutex_
    SpscQueue<Input, 256> inputs_;
    Viewport viewport_;  // protegido por mutex_
    bool viewportChanged_ = false;
#ifdef REFSIM_FAULT_INJECTION
    bool faultRequested_ = false;
#endif

    // Estado exclusivo da thread de desenho.
    SurfaceFactory factory_;
    bool opened_ = false;  // a placa de video ja terminou um quadro
    std::unique_ptr<rhi::Context> context_;
    std::unique_ptr<render2d::Renderer> renderer_;
    const render2d::Scene* shownScene_ = nullptr;  // a cena do enquadramento atual
    std::shared_ptr<const render2d::Scene> detail_, detailLandscape_;  // nulas fora da inspecao
    /** Enquadramento do circuito enquanto a inspecao esta na tela. */
    struct SavedView {
        float zoom = 1.0F;
        render2d::Point2 center{};
        render2d::Point2 world{};
        bool framed = true;
    };
    SavedView circuitView_;
    std::string selected_, beforeTap_;
    /** Peca sob o ultimo toque, tambem quando ele marcou o tubo em vez de escolher. */
    std::string tapped_;
    std::string circuitSelected_;                      // a escolha do circuito enquanto a vista em camadas esta aberta
    std::array<float, 3> layerOpacity_{-1.0F, -1.0F, -1.0F};  // por papel; negativo = o da vista
    const render2d::Atlas* rendererAtlas_ = nullptr;   // as imagens com que o desenho foi montado
    VkFormat rendererFormat_ = VK_FORMAT_UNDEFINED;
    std::unique_ptr<rhi::Swapchain> swapchain_;
    std::unique_ptr<rhi::GpuTimer> gpuTimer_;
    bool gpuTimerTried_ = false;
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
    bool recovering_ = false;
    bool diagnostics_ = false;
    EngineState published_ = EngineState::Idle;
    render2d::Camera2D camera_;
    render2d::CameraMotion motion_;
    bool framed_ = true;        // nenhum gesto tirou a camera do circuito inteiro ou da peca escolhida
    bool swipeReady_ = true;    // `framed_` quando o dedo encostou: o proprio deslize ja move a camera
    bool onSelection_ = false;  // a camera esta na peca escolhida: nenhum gesto depois do toque
    float pace_ = 1.0F;  // so na thread de desenho
    render2d::Mechanism mechanism_;
    std::vector<render2d::Shape> mechanismShapes_;
    render2d::FlowLook flowLook_;
    render2d::PressureLook pressure_;
    float mainTarget_ = 0.0F, compactTarget_ = 0.0F;  // para onde vai o estalo de cada pressostato
    float flowAt_ = -1.0F;      // ponto mostrado; negativo = nenhum
    bool flowFollow_ = false;   // acompanha a porcao do fluido
    bool flowCamera_ = false;   // a camera ainda vai ate o ponto
    bool flowHeld_ = false;     // nenhum gesto levou a camera embora
    bool flowArrows_ = false;   // setas de calor: so nos estados, nao no ponto tocado
    Clock::time_point lastFlow_{};
    Viewport activeViewport_;
    Clock::time_point lastMotion_{};
    FrameGovernor governor_{config_.idleAfter};
    double animationSeconds_ = 0.0;
    Clock::time_point lastFrame_{};
    Clock::time_point nextDue_{};
    Clock::time_point stallStart_{};
    bool stalled_ = false;
    bool continuous_ = false;  // o quadro anterior tambem era de animacao

    std::thread thread_;  // ultimo membro: tudo acima ja existe quando a thread comeca
};

}  // namespace refsim::runtime
