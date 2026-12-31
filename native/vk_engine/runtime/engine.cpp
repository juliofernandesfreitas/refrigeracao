#include "runtime/engine.hpp"

#include <algorithm>
#include <cmath>
#include <utility>

#include "render2d/scene_renderer.hpp"
#include "render2d/selecao.hpp"
#include "render2d/vista.hpp"
#include "render2d/tube_renderer.hpp"

namespace refsim::runtime {
namespace {

static_assert(rhi::GpuTimer::kSlots <= render2d::Renderer::kMaxFrameSlots);

std::int32_t degrees(VkSurfaceTransformFlagBitsKHR t) {
    switch (t) {
        case VK_SURFACE_TRANSFORM_ROTATE_90_BIT_KHR: return 90;
        case VK_SURFACE_TRANSFORM_ROTATE_180_BIT_KHR: return 180;
        case VK_SURFACE_TRANSFORM_ROTATE_270_BIT_KHR: return 270;
        default: return 0;
    }
}

}  // namespace

Engine::Engine(EngineConfig config) : config_(std::move(config)), thread_([this] { loop(); }) {}

Engine::~Engine() {
    enqueue(CommandType::Stop);
    thread_.join();
}

std::uint64_t Engine::enqueue(CommandType type, SurfaceFactory factory) {
    const std::lock_guard<std::mutex> lock(mutex_);
    queue_.push_back({type, std::move(factory), nullptr, nullptr});
    if (type != CommandType::Attach) releases_.fetch_add(1, std::memory_order_acq_rel);
    wake_.notify_all();
    return ++issued_;
}

bool Engine::waitTicket(std::uint64_t ticket, std::chrono::milliseconds limit) {
    std::unique_lock<std::mutex> lock(mutex_);
    return done_.wait_for(lock, limit, [&] { return completed_ >= ticket; });
}

void Engine::attachSurface(SurfaceFactory factory, VkExtent2D sizeHint) {
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        sizeHint_ = sizeHint;
        sizeChanged_ = false;
    }
    enqueue(CommandType::Attach, std::move(factory));
}

bool Engine::detachSurface(std::chrono::milliseconds limit) { return waitTicket(enqueue(CommandType::Detach), limit); }

bool Engine::waitCommands(std::chrono::milliseconds limit) {
    std::uint64_t ticket = 0;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        ticket = issued_;
    }
    return waitTicket(ticket, limit);
}

void Engine::updateScene(std::shared_ptr<const render2d::Scene> scene,
                         std::shared_ptr<const render2d::Scene> sceneLandscape) {
    if (!scene) return;
    const std::lock_guard<std::mutex> lock(mutex_);
    // Ainda nao aplicada: a nova toma o lugar dela, e a fila nao cresce.
    if (!queue_.empty() && queue_.back().type == CommandType::Scene) {
        queue_.back().scene = std::move(scene);
        queue_.back().sceneLandscape = std::move(sceneLandscape);
        return;
    }
    queue_.push_back({CommandType::Scene, nullptr, std::move(scene), std::move(sceneLandscape)});
    ++issued_;
    wake_.notify_all();
}

ViewState Engine::view() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return view_;
}

void Engine::resize(std::uint32_t width, std::uint32_t height) {
    const std::lock_guard<std::mutex> lock(mutex_);
    sizeHint_ = {width, height};
    sizeChanged_ = true;
    wake_.notify_all();
}

void Engine::setResumed(bool resumed) {
    const std::lock_guard<std::mutex> lock(mutex_);
    resumed_ = resumed;
    stateChanged_ = true;
    wake_.notify_all();
}

void Engine::setPaused(bool paused) {
    const std::lock_guard<std::mutex> lock(mutex_);
    paused_ = paused;
    stateChanged_ = true;
    wake_.notify_all();
}

void Engine::send(const Input& input) {
    inputs_.push(input);
    const std::lock_guard<std::mutex> lock(mutex_);  // so para nao perder o aviso
    wake_.notify_all();
}

void Engine::transform(float dx, float dy, float factor, float focusX, float focusY) {
    send({Input::Kind::Transform, dx, dy, factor, focusX, focusY});
}

void Engine::fling(float vx, float vy) { send({Input::Kind::Fling, vx, vy, 0.0F, 0.0F, 0.0F}); }
void Engine::stopMotion() { send({Input::Kind::Stop, 0.0F, 0.0F, 0.0F, 0.0F, 0.0F}); }
void Engine::doubleTap(float x, float y) { send({Input::Kind::DoubleTap, x, y, 0.0F, 0.0F, 0.0F}); }
void Engine::swipe(int step, float vx, float vy) {
    send({Input::Kind::Swipe, static_cast<float>(step), vx, vy, 0.0F, 0.0F});
}
void Engine::resetView() { send({Input::Kind::Reset, 0.0F, 0.0F, 0.0F, 0.0F, 0.0F}); }

void Engine::tap(float x, float y) { send({Input::Kind::Tap, x, y, 0.0F, 0.0F, 0.0F}); }
void Engine::selectPart(std::string id) {
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        requestedPart_ = std::move(id);
    }
    send({Input::Kind::Select, 0.0F, 0.0F, 0.0F, 0.0F, 0.0F});
}
void Engine::clearSelection() { send({Input::Kind::Deselect, 0.0F, 0.0F, 0.0F, 0.0F, 0.0F}); }

std::string Engine::selection() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return publishedSelection_;
}

void Engine::openDetail(std::shared_ptr<const render2d::Scene> scene,
                        std::shared_ptr<const render2d::Scene> sceneLandscape) {
    if (!scene) return;
    const std::lock_guard<std::mutex> lock(mutex_);
    queue_.push_back({CommandType::Detail, nullptr, std::move(scene), std::move(sceneLandscape)});
    ++issued_;
    wake_.notify_all();
}

void Engine::closeDetail() {
    const std::lock_guard<std::mutex> lock(mutex_);
    queue_.push_back({CommandType::Detail, nullptr, nullptr, nullptr});
    ++issued_;
    wake_.notify_all();
}

void Engine::setLayerOpacity(std::uint32_t role, float opacity) {
    send({Input::Kind::Opacity, static_cast<float>(role), opacity, 0.0F, 0.0F, 0.0F});
}

void Engine::setMechanism(float turnsPerSecond, bool gas, bool oil) {
    send({Input::Kind::Mechanism, turnsPerSecond, gas ? 1.0F : 0.0F, oil ? 1.0F : 0.0F, 0.0F, 0.0F});
}

void Engine::setPressure(float bar, float cutOut, float differential, bool mainOpen, bool compactOpen) {
    if (!std::isfinite(bar) || !std::isfinite(cutOut) || !std::isfinite(differential)) return;
    send({Input::Kind::Pressure, bar, cutOut, differential, mainOpen ? 1.0F : 0.0F, compactOpen ? 1.0F : 0.0F});
}

void Engine::setPace(float factor) {
    if (!std::isfinite(factor)) return;
    send({Input::Kind::Pace, std::clamp(factor, 0.05F, 1.0F), 0.0F, 0.0F, 0.0F, 0.0F});
}

void Engine::setTubes(float scale) { send({Input::Kind::Tubes, scale, 0.0F, 0.0F, 0.0F, 0.0F}); }
void Engine::showFlow(float at, bool follow) {
    if (at >= 0.0F && std::isfinite(at)) publishedFlow_.store(at, std::memory_order_release);  // quem consulta ja ve o pedido
    send({Input::Kind::Flow, at, follow ? 1.0F : 0.0F, 0.0F, 0.0F, 0.0F});
}

void Engine::setViewportInsets(std::uint32_t width, std::uint32_t height, const render2d::Insets& insets) {
    const std::lock_guard<std::mutex> lock(mutex_);
    viewport_ = {width, height, insets};
    viewportChanged_ = true;
    wake_.notify_all();
}

void Engine::applyInputs() {
    Input input{};
    bool recompose = false;  // varias mudancas de opacidade de uma vez redesenham uma so
    while (inputs_.pop(input)) {
        const Clock::time_point now = Clock::now();
        governor_.touch(now);
        if (input.kind == Input::Kind::Mechanism) {
            mechanism_.setSpeed(input.a);
            mechanism_.setLayers(input.b != 0.0F, input.c != 0.0F);
            dirty_ = true;
            continue;
        }
        if (input.kind == Input::Kind::Pressure) {
            pressure_.bar = std::clamp(input.a, 0.0F, 60.0F);
            pressure_.cutOut = std::clamp(input.b, 0.0F, 60.0F);
            pressure_.differential = std::clamp(input.c, 0.0F, 9.9F);
            mainTarget_ = input.d;
            compactTarget_ = input.e;
            mechanism_.setRunning(input.d == 0.0F && input.e == 0.0F);
            if (!wantsAnimation()) stepSwitches(1.0F);  // pausado: vai direto para a posicao nova
            dirty_ = true;
            continue;
        }
        if (input.kind == Input::Kind::Pace) {
            pace_ = input.a;
            dirty_ = true;
            continue;
        }
        if (input.kind == Input::Kind::Tubes) {
            if (std::isfinite(input.a)) flowLook_.tubes = std::clamp(input.a, render2d::kMinTubes, render2d::kMaxTubes);
            dirty_ = true;
            continue;
        }
        motion_.stop();  // qualquer comando novo substitui o movimento em curso
        if (input.kind == Input::Kind::Transform || input.kind == Input::Kind::Fling || input.kind == Input::Kind::DoubleTap) {
            flowFollow_ = flowCamera_ = flowHeld_ = false;  // a pessoa levou a camera; o ponto continua marcado
        } else if (input.kind != Input::Kind::Stop && input.kind != Input::Kind::Opacity && input.kind != Input::Kind::Mechanism &&
                   input.kind != Input::Kind::Flow) {
            leaveFlow();
        }
        if (input.kind != Input::Kind::Opacity) onSelection_ = false;
        if (input.kind == Input::Kind::Stop) swipeReady_ = framed_ || camera_.zoom() <= kFramedZoom;
        else if (input.kind == Input::Kind::Transform || input.kind == Input::Kind::DoubleTap) framed_ = false;
        else if (input.kind == Input::Kind::Tap || input.kind == Input::Kind::Deselect || input.kind == Input::Kind::Reset) framed_ = true;
        switch (input.kind) {
            case Input::Kind::Transform: camera_.transform(input.a, input.b, input.c, input.d, input.e); break;
            case Input::Kind::Fling: motion_.fling(input.a, input.b); break;
            case Input::Kind::DoubleTap:
                if (shownScene_ && shownScene_->approach) {
                    doubleTapOnScale(input.a, input.b);
                    break;
                }
                choose(std::string(beforeTap_));  // o primeiro toque do par nao escolhe
                motion_.doubleTap(camera_, input.a, input.b);
                break;
            case Input::Kind::Tap: {
                if (!shownScene_) continue;  // PoC: nao ha pecas
                beforeTap_ = selected_;
                const render2d::Point2 p = camera_.screenToWorld(input.a, input.b);
                // Na vista em camadas vale o que se ve agora: opacidade pedida e peca no lugar em que esta.
                const std::uint32_t part =
                    render2d::layered(*shownScene_) ? render2d::partAt(withOpacities(*shownScene_), p.x, p.y, render2d::kTapSlack,
                                                          static_cast<float>(animationSeconds_))
                                       : render2d::partAt(*shownScene_, p.x, p.y, tapSlack());
                const std::string_view name = render2d::partName(*shownScene_, part);
                tapped_ = name;
                // No tubo (serpentina ou linha; peca pequena por cima dele ganha) marca o ponto, sem mover a camera.
                if (shownScene_->approach &&
                    (name.empty() || name == "evaporador" || name == "condensador" || name.starts_with("linha_"))) {
                    const float at = render2d::flowNear(*shownScene_, p.x, p.y, tapSlack(), flowLook_.tubes);
                    if (at >= 0.0F) {
                        choose({});
                        flowAt_ = at;
                        flowArrows_ = false;
                        lastFlow_ = now;
                        publishedFlow_.store(at, std::memory_order_release);
                        break;
                    }
                }
                choose(std::string(name));
                approachSelection();
                break;
            }
            case Input::Kind::Deselect:
                beforeTap_.clear();
                choose({});
                approachSelection();
                break;
            case Input::Kind::Reset: motion_.reset(camera_); break;
            case Input::Kind::Select: {
                if (!shownScene_ || !shownScene_->approach) continue;
                std::string id;
                {
                    const std::lock_guard<std::mutex> lock(mutex_);
                    id = requestedPart_;
                }
                if (render2d::partIndex(*shownScene_, id) == 0) continue;
                beforeTap_.clear();
                choose(std::move(id));
                approachSelection();
                framed_ = true;
                break;
            }
            case Input::Kind::Swipe: {
                if (!swipeReady_ || !shownScene_ || !shownScene_->approach) {
                    motion_.fling(input.b, input.c);
                    break;
                }
                beforeTap_.clear();
                choose(input.a == 0.0F ? std::string{}
                                       : std::string(render2d::tourNeighbor(*shownScene_, selected_, input.a > 0.0F ? 1 : -1)));
                approachSelection();
                framed_ = true;
                break;
            }
            case Input::Kind::Flow:
                if (!shownScene_ || !shownScene_->approach || !(input.a >= 0.0F) || !(render2d::flowLength(*shownScene_) > 0.0F)) {
                    leaveFlow();
                    break;
                }
                beforeTap_.clear();
                choose({});
                flowAt_ = input.a;
                flowFollow_ = input.b != 0.0F;
                flowCamera_ = flowHeld_ = true;
                flowArrows_ = true;
                lastFlow_ = now;
                break;
            case Input::Kind::Mechanism:
            case Input::Kind::Tubes:
            case Input::Kind::Pressure:
            case Input::Kind::Pace:
            case Input::Kind::Stop: continue;  // nada mudou na tela
            case Input::Kind::Opacity: {
                const auto role = static_cast<std::size_t>(std::max(input.a, 0.0F));
                if (role >= layerOpacity_.size()) continue;
                layerOpacity_[role] = std::fmin(std::fmax(input.b, 0.0F), 1.0F);
                recompose = true;
                break;
            }
        }
        lastMotion_ = now;
        dirty_ = true;
    }
    if (recompose && shownScene_ && render2d::layered(*shownScene_)) present(*shownScene_);
}

float Engine::tapSlack() const {
    if (!shownScene_->approach) return render2d::kTapSlack;
    const render2d::Point2 window = camera_.window();  // em escala o mundo e em metros: a folga e do dedo na tela
    return kTapSlackOnScreen * std::fmin(window.x, window.y) / camera_.scale();
}

void Engine::applyViewport() {
    const render2d::Point2 window = camera_.window();
    if (std::fabs(static_cast<float>(activeViewport_.width) - window.x) <= 2.0F &&
        std::fabs(static_cast<float>(activeViewport_.height) - window.y) <= 2.0F) {
        const bool inPlace = onSelection_ && !motion_.active();
        camera_.setInsets(activeViewport_.insets);
        flowCamera_ = flowCamera_ || flowHeld_;
        if (inPlace) approachSelection();  // o cartao abriu ou fechou: a peca vai para o meio do que sobrou
    }
}

void Engine::trimMemory() {
    const std::lock_guard<std::mutex> lock(mutex_);
    trimRequested_ = true;
    wake_.notify_all();
}

void Engine::setDiagnostics(bool enabled, float displayHz) {
    const std::lock_guard<std::mutex> lock(mutex_);
    diagnosticsWanted_ = enabled;
    displayHz_ = displayHz;
    stateChanged_ = true;
    wake_.notify_all();
}

void Engine::setThermalStatus(int status) {
    const std::lock_guard<std::mutex> lock(mutex_);
    thermalStatus_ = status;
    stateChanged_ = true;
    wake_.notify_all();
}

#ifdef REFSIM_FAULT_INJECTION
void Engine::simulateDeviceLost() {
    const std::lock_guard<std::mutex> lock(mutex_);
    faultRequested_ = true;
    stateChanged_ = true;
    wake_.notify_all();
}
#endif

/** As contas ficam com quem pede, fora da trava: a thread de desenho so guarda amostras. */
EngineMetrics Engine::metrics() const {
    EngineMetrics m;
    Windows w;
    float displayHz = 0.0F;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        m = metrics_;
        w = windows_;
        displayHz = displayHz_;
    }
    m.frames = frames_.load(std::memory_order_relaxed);
    m.cpuMs = w.cpu.meanMs();
    m.cpuP95Ms = w.cpu.p95Ms();
    m.waitMs = w.wait.meanMs();
    m.waitP95Ms = w.wait.p95Ms();
    if (!w.gpu.empty()) {
        m.gpuMs = w.gpu.meanMs();
        m.gpuP95Ms = w.gpu.p95Ms();
    }
    m.fps = w.interval.fps();
    m.frameP95Ms = w.interval.p95Ms();
    const float expectedFps = m.targetFps > 0.0F && displayHz > 0.0F ? std::min(m.targetFps, displayHz) : displayHz;
    if (expectedFps > 0.0F) m.latePercent = w.interval.latePercent(1000.0F / expectedFps);
    return m;
}

EngineState Engine::state() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return metrics_.state;
}

std::string Engine::failureReason() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return failure_;
}

bool Engine::canDraw() const {
    return !failed_ && swapchain_ && swapchain_->valid() && activeResumed_;
}

/** So trava e avisa quando o estado muda: num quadro comum, nao faz nada. */
void Engine::publishState() {
    const bool animating = wantsAnimation();
    if (!animating) continuous_ = false;
    const EngineState state = failed_        ? EngineState::Failed
                              : recovering_  ? EngineState::Recovering
                              : surface_ == VK_NULL_HANDLE ? EngineState::Idle
                              : animating    ? EngineState::Running
                                             : EngineState::Paused;
    if (state == published_) return;
    published_ = state;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        metrics_.state = state;
        if (!animating) windows_ = {};
    }
    if (config_.onStateChange) config_.onStateChange();
}

void Engine::loop() {
    // Antes do primeiro tamanho: a camera enquadra o mundo da cena (a PoC usa o padrao).
    if (config_.scene) {
        shownScene_ = config_.scene.get();
        camera_.setWorld(shownScene_->width, shownScene_->height);
    }
    for (;;) {
        Command command{};
        bool hasCommand = false;
        bool sizeChanged = false;
        bool trim = false;
        bool suspended = false;
        bool diagnosticsChanged = false;
        bool viewportChanged = false;
        int thermal = -1;
#ifdef REFSIM_FAULT_INJECTION
        bool fault = false;
#endif
        // Ritmo reduzido (repouso ou calor): dorme ate a hora do proximo quadro. Sem reducao, segue a tela.
        const bool wantsFrame = wantsAnimation() || ((dirty_ || motion_.active() || flowMoving()) && canDraw());
        const Pace pace = wantsFrame ? governor_.pace(Clock::now()) : Pace{};
        {
            std::unique_lock<std::mutex> lock(mutex_);
            const auto pending = [this] {
                return !queue_.empty() || sizeChanged_ || stateChanged_ || trimRequested_ || viewportChanged_ ||
                       !inputs_.empty();
            };
            if (!wantsFrame) wake_.wait(lock, pending);
            else if (pace.periodSeconds > 0.0) wake_.wait_until(lock, nextDue_, pending);
            const float targetFps = pace.periodSeconds > 0.0 ? static_cast<float>(1.0 / pace.periodSeconds) : 0.0F;
            if (targetFps != metrics_.targetFps) {
                windows_.interval = {};  // intervalos do ritmo anterior nao contam como atraso
                continuous_ = false;
            }
            metrics_.targetFps = targetFps;
            metrics_.paceReason = pace.reason;

            if (!queue_.empty()) {
                command = std::move(queue_.front());
                queue_.pop_front();
                hasCommand = true;
            }
            sizeChanged = sizeChanged_;
            trim = trimRequested_;
            thermal = std::exchange(thermalStatus_, -1);
#ifdef REFSIM_FAULT_INJECTION
            fault = std::exchange(faultRequested_, false);
#endif
            viewportChanged = std::exchange(viewportChanged_, false);
            if (viewportChanged) activeViewport_ = viewport_;
            sizeChanged_ = stateChanged_ = trimRequested_ = false;
            windowHint_ = sizeHint_;
            if (activeResumed_ != resumed_) {
                activeResumed_ = resumed_;
                if (activeResumed_) sizeChanged = true;
                else suspended = true;
            }
            if (activePaused_ != paused_) {
                activePaused_ = paused_;
                dirty_ = true;
                governor_.touch(Clock::now());
            }
            if (diagnostics_ != diagnosticsWanted_) {
                diagnostics_ = diagnosticsWanted_;
                windows_ = {};
                diagnosticsChanged = true;
            }
        }

        const Clock::time_point now = Clock::now();
        if (diagnosticsChanged) {
            governor_.setIdleReduction(!diagnostics_);
            governor_.touch(now);
            continuous_ = false;
            if (!diagnostics_ && gpuTimer_) {
                context_->waitIdle();
                gpuTimer_.reset();
                if (context_->lost()) lose("device_lost");
            }
            gpuTimerTried_ = false;
        }
        if (thermal >= 0) governor_.setThermal(thermal, now);
        if (sizeChanged) governor_.touch(now);
        if (suspended && swapchain_) swapchain_->destroy();  // onStop: solta as imagens e guarda a superficie

        if (hasCommand) {
            const CommandType type = command.type;
            execute(command);
            const bool stop = type == CommandType::Stop;
            command = {};  // solta a janela antes de avisar que terminou
            publishState();
            {
                const std::lock_guard<std::mutex> lock(mutex_);
                ++completed_;
                done_.notify_all();
            }
            if (stop) return;
            // Trocar a cena nao mexe na superficie: os avisos lidos junto (giro, margens) seguem neste ciclo.
            if (type != CommandType::Scene && type != CommandType::Detail) continue;
        }

        if (trim && renderer_) renderer_->savePipelineCache();

        if (viewportChanged) {
            applyViewport();
            dirty_ = true;
        }
        applyInputs();

#ifdef REFSIM_FAULT_INJECTION
        if (fault && canDraw()) lose("device_lost");
#endif
        if (sizeChanged && !failed_ && surface_ != VK_NULL_HANDLE && activeResumed_) recreateOrFail();

        if (!canDraw()) {
            stalled_ = false;  // parado de proposito nao conta como GPU presa
            dirty_ = false;  // nada para mostrar agora; recriar a swapchain volta a marcar
            motion_.stop();
        } else if (wantsAnimation() || dirty_ || motion_.active() || flowMoving()) {
            // Um gesto tira do repouso na hora, mas nao fura o limite por calor: espera a vez do quadro.
            if (governor_.pace(now).periodSeconds <= 0.0 || now >= nextDue_) drawFrame();
        }
        publishState();
    }
}

/** Troca so o que e desenhado. Sem desenho montado ainda, a cena nova e a que o primeiro attach vai usar. */
void Engine::applyScene(std::shared_ptr<const render2d::Scene> scene,
                        std::shared_ptr<const render2d::Scene> sceneLandscape) {
    if (failed_ || !config_.scene) return;  // a PoC nao tem cena
    const render2d::Point2 window = camera_.window();
    const bool landscape = window.x > window.y;
    const render2d::Scene* wanted = landscape && sceneLandscape ? sceneLandscape.get() : scene.get();
    // A peca escolhida sumiu do circuito: a escolha cai. Com a vista em camadas aberta, a do circuito esta guardada.
    if (detail_ && render2d::layered(*detail_)) {
        if (render2d::partIndex(*wanted, circuitSelected_) == 0) circuitSelected_.clear();
    } else {
        if (!selected_.empty() && render2d::partIndex(*wanted, selected_) == 0) {
            beforeTap_.clear();
            select({});
        }
        if (!beforeTap_.empty() && render2d::partIndex(*wanted, beforeTap_) == 0) beforeTap_.clear();
    }
    if (detail_) {  // a inspecao segue na tela; o circuito novo aparece na saida
        config_.scene = std::move(scene);
        config_.sceneLandscape = std::move(sceneLandscape);
        return;
    }
    const bool rebuilt = dropRendererFor(*wanted);  // entrou ou saiu da cena em escala
    const bool ok = rebuilt || present(*wanted);
    const bool lost = !ok && context_ && context_->lost();
    if (!ok && !lost) return;  // sem memoria: fica a cena anterior
    config_.scene = std::move(scene);
    config_.sceneLandscape = std::move(sceneLandscape);
    shownScene_ = wanted;
    camera_.changeWorld(wanted->width, wanted->height);
    worldWidth_.store(wanted->width, std::memory_order_release);
    dirty_ = true;
    if (lost) lose("device_lost");  // recomeca ja com a cena nova
    if (rebuilt && surface_ != VK_NULL_HANDLE && activeResumed_) recreateOrFail();
}

/** `scene` nula sai da inspecao e devolve o enquadramento que o circuito tinha. */
void Engine::applyDetail(std::shared_ptr<const render2d::Scene> scene,
                         std::shared_ptr<const render2d::Scene> sceneLandscape) {
    if (failed_ || !config_.scene) return;
    const bool entering = scene && !detail_;
    const bool leaving = !scene && detail_;
    if (!scene && !detail_) return;
    // Imagens que o aparelho nao aceita: fica o que estava na tela.
    if (scene && scene->atlas && context_ && context_->device() != VK_NULL_HANDLE) {
        const std::uint32_t limit = context_->properties().limits.maxImageDimension2D;
        if (scene->atlas->width > limit || scene->atlas->height > limit) return;
    }
    const bool wasView = detail_ && render2d::layered(*detail_);
    const bool isView = scene && render2d::layered(*scene);
    if (entering) {
        circuitView_ = {camera_.zoom(), camera_.center(), {shownScene_->width, shownScene_->height}, camera_.framed()};
    }
    if (isView && !wasView) {  // a vista tem escolha propria
        circuitSelected_ = selected_;
        beforeTap_.clear();
        select({});
    }
    detail_ = std::move(scene);
    detailLandscape_ = std::move(sceneLandscape);
    if (wasView && !isView) {
        beforeTap_.clear();
        select(circuitSelected_);
        layerOpacity_.fill(-1.0F);
    }
    const render2d::Point2 window = camera_.window();
    const render2d::Scene* wanted = sceneFor(window.x > window.y);
    if (isView && !selected_.empty() && render2d::partIndex(*wanted, selected_) == 0) {
        beforeTap_.clear();
        select({});
    }
    // Outras imagens: o desenho e remontado abaixo
    if (!dropRendererFor(*wanted) && !present(*wanted) && context_ && context_->lost()) {
        lose("device_lost");
    }
    shownScene_ = wanted;
    if (entering || leaving) {
        motion_.stop();
        camera_.setWorld(wanted->width, wanted->height);
        // Girou durante a inspecao (outro mundo) ou estava enquadrado: o circuito volta inteiro.
        if (leaving && !circuitView_.framed && circuitView_.world.x == wanted->width &&
            circuitView_.world.y == wanted->height) {
            camera_.setView(circuitView_.zoom, circuitView_.center);
        }
    } else {
        camera_.changeWorld(wanted->width, wanted->height);
    }
    worldWidth_.store(wanted->width, std::memory_order_release);
    dirty_ = true;
    // Sem superficie ou em segundo plano, o desenho e montado na volta.
    if (!renderer_ && !failed_ && surface_ != VK_NULL_HANDLE && activeResumed_) recreateOrFail();
}

bool Engine::dropRendererFor(const render2d::Scene& scene) {
    if (!renderer_ || scene.atlas.get() == rendererAtlas_) return false;
    context_->waitIdle();
    if (swapchain_) swapchain_->destroy();
    renderer_.reset();
    return true;
}

/** O estalo: o contato muda de lado em cerca de 0,13 s, no relogio de verdade (o do circuito para com o compressor). */
void Engine::stepSwitches(float seconds) {
    const float most = seconds / 0.13F;
    pressure_.main += std::clamp(mainTarget_ - pressure_.main, -most, most);
    pressure_.compact += std::clamp(compactTarget_ - pressure_.compact, -most, most);
}

void Engine::leaveFlow() {
    flowAt_ = -1.0F;
    flowFollow_ = flowCamera_ = flowHeld_ = false;
    lastFlow_ = Clock::now();
    publishedFlow_.store(-1.0F, std::memory_order_release);
}

void Engine::stepFlow(float seconds, float fluidSeconds) {
    seconds = std::clamp(seconds, 0.0F, 0.05F);  // um quadro atrasado nao vira um salto
    const float target = heatTarget(), change = seconds * 4.0F;
    flowLook_.heat = target > flowLook_.heat ? std::min(target, flowLook_.heat + change) : std::max(target, flowLook_.heat - change);
    flowLook_.markX = flowLook_.markY = -1.0F;
    if (flowAt_ >= 0.0F) {
        const float length = shownScene_ && shownScene_->approach ? render2d::flowLength(*shownScene_) : 0.0F;
        render2d::FlowPoint point = render2d::flowPoint(*shownScene_, std::min(flowAt_, length));
        if (!(length > 0.0F) || !point.valid) {
            leaveFlow();
        } else {
            bool again = false;
            if (flowFollow_) {
                flowAt_ += fluidSeconds * point.speed;
                again = flowAt_ >= length;  // entrou no compressor: recomeca na descarga
                if (again) flowAt_ = 0.0F;
            }
            flowAt_ = std::min(flowAt_, length);
            point = render2d::flowPoint(*shownScene_, flowAt_);
            flowLook_.markX = point.x;
            flowLook_.markY = point.y;
            if (flowCamera_ || flowFollow_) {
                const float zoom = std::clamp(camera_.zoomToFit(kFlowWidth, kFlowHeight, 1.0F, 1.0F), render2d::Camera2D::kMinZoom,
                                              render2d::Camera2D::kMaxZoom);
                const float k = again ? 1.0F : 1.0F - std::exp(-seconds * 6.0F);
                const render2d::Point2 from = camera_.center();
                const float to = camera_.zoom() * std::pow(zoom / camera_.zoom(), k);
                camera_.setView(to, {from.x + (point.x - from.x) * k, from.y + (point.y - from.y) * k});
                const render2d::Point2 after = camera_.center();
                const float moved = std::hypot(after.x - from.x, after.y - from.y) * camera_.scale();
                // Perto da borda do mundo a camera para antes do ponto: tambem e chegada.
                if (!flowFollow_ && seconds > 0.0F && moved < 0.05F && std::fabs(to / zoom - 1.0F) < 0.001F) flowCamera_ = false;
            }
        }
    }
    publishedFlow_.store(flowAt_, std::memory_order_release);
}

void Engine::approachSelection() {
    onSelection_ = false;
    if (!shownScene_ || !shownScene_->approach) return;
    const render2d::Area box = render2d::bounds(*shownScene_, render2d::partIndex(*shownScene_, selected_));
    lastMotion_ = Clock::now();
    if (selected_.empty() || box.w <= 0.0F) {
        motion_.reset(camera_);
        return;
    }
    motion_.approach(box.x, box.y, box.w, box.h);
    onSelection_ = true;
}

void Engine::doubleTapOnScale(float x, float y) {
    const bool line = tapped_.starts_with("linha_");
    if (line || (!tapped_.empty() && tapped_ == beforeTap_)) {  // linha, ou a peca que ja estava escolhida
        if (!line) choose(tapped_);
        motion_.doubleTap(camera_, x, y, line);
        return;
    }
    if (flowAt_ >= 0.0F) leaveFlow();  // o primeiro toque caiu na serpentina: vale a peca inteira
    choose(tapped_);
    approachSelection();  // sem peca, o circuito inteiro
    framed_ = true;
}

const render2d::Scene* Engine::sceneFor(bool landscape) const {
    const auto& portrait = detail_ ? detail_ : config_.scene;
    const auto& wide = detail_ ? detailLandscape_ : config_.sceneLandscape;
    return landscape && portrait && wide ? wide.get() : portrait.get();
}

render2d::Scene Engine::withOpacities(const render2d::Scene& scene) const {
    render2d::Scene shown = scene;
    for (std::uint32_t role = 0; render2d::layered(scene) && role < layerOpacity_.size(); ++role) {
        if (layerOpacity_[role] >= 0.0F) shown = render2d::withLayerOpacity(shown, role, layerOpacity_[role]);
    }
    return shown;
}

render2d::Scene Engine::composed(const render2d::Scene& scene) const {
    if (detail_ && !render2d::layered(scene)) return scene;  // inspecao sem imagens: sem moldura, como na 2B.3
    if (selected_.empty()) return withOpacities(scene);
    return render2d::highlighted(withOpacities(scene), render2d::partIndex(scene, selected_));
}

bool Engine::present(const render2d::Scene& scene) {
    // Com cena na configuracao, o desenho montado e sempre o da cena.
    return !renderer_ || static_cast<render2d::SceneRenderer&>(*renderer_).update(composed(scene));
}

/** Escolha feita por um toque: redesenha a moldura se mudou. Uma GPU perdida aqui aparece no envio do quadro. */
void Engine::choose(std::string id) {
    if (id == selected_) return;
    select(std::move(id));
    if (shownScene_ && (!detail_ || render2d::layered(*shownScene_)) && present(*shownScene_)) dirty_ = true;
}

void Engine::select(std::string id) {
    if (id == selected_) return;
    selected_ = std::move(id);
    const std::lock_guard<std::mutex> lock(mutex_);
    publishedSelection_ = selected_;
}

void Engine::execute(Command& command) {
    if (command.type == CommandType::Detail) {
        applyDetail(std::move(command.scene), std::move(command.sceneLandscape));
        return;
    }
    if (command.type == CommandType::Scene) {
        applyScene(std::move(command.scene), std::move(command.sceneLandscape));
        return;
    }
    if (command.type == CommandType::Attach) {
        // Se a superficie ja foi destruida enquanto isto esperava na fila, nem comeca.
        if (failed_ || interrupted()) return;
        release();
        factory_ = std::move(command.factory);
        governor_.touch(Clock::now());
        attach();
        return;
    }
    release();
    factory_ = nullptr;
    if (command.type == CommandType::Stop) {
        renderer_.reset();
        context_.reset();
    }
    releases_.fetch_sub(1, std::memory_order_acq_rel);
}

/** Cria o que faltar para desenhar em `factory_`. Usado na abertura e na recuperacao. */
void Engine::attach() {
    std::string error;
    if (!context_) {
        step("ligando o Vulkan");
        rhi::ContextConfig config;
        config.enableValidation = config_.enableValidation;
        config.validationMessages = config_.validationMessages;
        config.instanceExtensions = config_.instanceExtensions;
        context_ = rhi::Context::create(config, error);
        if (!context_) {
            fail(error);
            return;
        }
    }
    if (interrupted()) return;
    step("criando a superficie de desenho");
    surface_ = factory_ ? factory_(context_->instance()) : VK_NULL_HANDLE;
    if (surface_ == VK_NULL_HANDLE) {
        fail("surface_creation_failed");
        return;
    }
    step("ligando a placa de video");
    if (!context_->initDevice(surface_, error) || !createFrames()) {
        onSetupError(error.empty() ? "frame_resources_failed" : error);
        return;
    }
    // Em segundo plano a swapchain so nasce na volta: loop() marca sizeChanged e chama recreateOrFail().
    if (!interrupted() && activeResumed_) recreateOrFail();
}

/** `false` se a swapchain nao foi recriada aqui: o motor falhou ou ja recomecou do zero. */
bool Engine::recreateOrFail() {
    std::string error;
    if (recreate(error)) return true;
    onSetupError(error);
    return false;
}

bool Engine::createFrames() {
    if (pool_ != VK_NULL_HANDLE) return true;
    const VkDevice device = context_->device();
    VkCommandPoolCreateInfo pool{VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO};
    pool.flags = VK_COMMAND_POOL_CREATE_RESET_COMMAND_BUFFER_BIT;
    pool.queueFamilyIndex = context_->queueFamily();
    if (vkCreateCommandPool(device, &pool, nullptr, &pool_) != VK_SUCCESS) return false;
    VkCommandBufferAllocateInfo allocate{VK_STRUCTURE_TYPE_COMMAND_BUFFER_ALLOCATE_INFO};
    allocate.commandPool = pool_;
    allocate.level = VK_COMMAND_BUFFER_LEVEL_PRIMARY;
    allocate.commandBufferCount = static_cast<std::uint32_t>(kFramesInFlight);
    if (vkAllocateCommandBuffers(device, &allocate, commands_.data()) != VK_SUCCESS) return false;
    VkFenceCreateInfo fence{VK_STRUCTURE_TYPE_FENCE_CREATE_INFO};
    fence.flags = VK_FENCE_CREATE_SIGNALED_BIT;
    VkSemaphoreCreateInfo semaphore{VK_STRUCTURE_TYPE_SEMAPHORE_CREATE_INFO};
    for (std::size_t i = 0; i < kFramesInFlight; ++i) {
        if (vkCreateFence(device, &fence, nullptr, &fences_[i]) != VK_SUCCESS ||
            vkCreateSemaphore(device, &semaphore, nullptr, &acquired_[i]) != VK_SUCCESS) {
            return false;
        }
    }
    return true;
}

/** Cria ou recria a swapchain se o tamanho ou a rotacao mudaram. Janela 0x0 nao e erro. */
bool Engine::recreate(std::string& error) {
    VkSurfaceCapabilitiesKHR capabilities{};
    if (vkGetPhysicalDeviceSurfaceCapabilitiesKHR(context_->physical(), surface_, &capabilities) != VK_SUCCESS) {
        error = "surface_lost";
        return false;
    }
    const rhi::SurfaceState state = rhi::surfaceState(capabilities, windowHint_);
    if (!rhi::isDrawable(state.window)) {
        if (swapchain_) swapchain_->destroy();
        return true;
    }
    if (swapchain_ && swapchain_->valid() && !rhi::needsRecreate(swapchain_->state(), state)) {
        dirty_ = true;
        return true;
    }

    VkSurfaceFormatKHR format{};
    if (!rhi::chooseSurfaceFormat(context_->physical(), surface_, format)) {
        error = "surface_format_unavailable";
        return false;
    }
    context_->waitIdle();
    if (context_->lost()) {
        error = "device_lost";
        return false;
    }
    const bool landscape = state.window.width > state.window.height;
    const render2d::Scene* wanted = sceneFor(landscape);
    if (!renderer_ || rendererFormat_ != format.format || wanted != shownScene_) {
        if (swapchain_) swapchain_->destroy();
        if (wanted != shownScene_) {  // outro mundo: o enquadramento recomeca
            shownScene_ = wanted;
            motion_.stop();
            onSelection_ = false;
            framed_ = swipeReady_ = true;
            camera_.setWorld(wanted->width, wanted->height);
        }
        if (wanted) renderer_ = std::make_unique<render2d::SceneRenderer>(composed(*wanted));
        else renderer_ = std::make_unique<render2d::TubeRenderer>();
        renderer_->setStepListener([this](const char* text) { step(text); });
        const render2d::ShaderCode shaders{config_.vertexShader, config_.fragmentShader};
        if (!renderer_->init(*context_, format.format, VK_IMAGE_LAYOUT_PRESENT_SRC_KHR, shaders,
                             config_.pipelineCachePath, error)) {
            renderer_.reset();
            return false;
        }
        rendererFormat_ = format.format;
        rendererAtlas_ = wanted ? wanted->atlas.get() : nullptr;
        rendererBuilds_.fetch_add(1, std::memory_order_acq_rel);
        worldWidth_.store(wanted ? wanted->width : 1.0F, std::memory_order_release);
    }
    step("criando as imagens da tela");
    if (!swapchain_) swapchain_ = std::make_unique<rhi::Swapchain>();
    if (!swapchain_->create(*context_, surface_, capabilities, format, state, renderer_->renderPass(), error)) {
        return false;
    }
    camera_.resize(static_cast<float>(state.window.width), static_cast<float>(state.window.height));
    applyViewport();
    dirty_ = true;
    const std::lock_guard<std::mutex> lock(mutex_);
    metrics_.width = state.window.width;
    metrics_.height = state.window.height;
    metrics_.transformDegrees = degrees(state.transform);
    return true;
}

/** Espera o quadro mais antigo sair da GPU. Atraso nao e perda: volta ao laco e tenta de novo ate `hangLimit`. */
bool Engine::waitForSlot() {
    const auto slice = std::chrono::duration_cast<std::chrono::nanoseconds>(config_.waitSlice);
    const VkResult result = context_->note(vkWaitForFences(context_->device(), 1, &fences_[frame_], VK_TRUE,
                                                           static_cast<std::uint64_t>(slice.count())));
    if (result == VK_SUCCESS) return true;
    if (result != VK_TIMEOUT) {
        onError(result, "fence_wait_failed");
        return false;
    }
    noteStall();
    return false;
}

/** Nem a cerca nem a imagem da tela responderam: conta o atraso e, passado `hangLimit`, trata como perda. */
void Engine::noteStall() {
    const Clock::time_point now = Clock::now();
    if (!stalled_) {
        stalled_ = true;
        stallStart_ = now - config_.waitSlice;
        const std::lock_guard<std::mutex> lock(mutex_);
        ++metrics_.stalls;
    }
    if (now - stallStart_ >= config_.hangLimit && !interrupted()) lose("gpu_hung");
}

void Engine::drawFrame() {
    const Clock::time_point begin = diagnostics_ ? Clock::now() : Clock::time_point{};
    if (!waitForSlot()) return;

    const VkDevice device = context_->device();
    float gpuMs = 0.0F;
    const bool gpuMeasured = gpuTimer_ && gpuTimer_->read(frame_, gpuMs);
    if (context_->lost()) {
        lose("device_lost");
        return;
    }

    if (!opened_) {
        const std::uint64_t sent = frames_.load(std::memory_order_relaxed);
        if (sent == 0) step("desenhando o primeiro quadro");
        else if (sent == kFramesInFlight) {  // waitForSlot() so passa aqui com o primeiro quadro terminado
            step("primeiro quadro terminado pela placa de video");
            opened_ = true;
        }
    }

    std::uint32_t image = 0;
    const auto limit = std::chrono::duration_cast<std::chrono::nanoseconds>(config_.waitSlice);
    const VkResult acquire =
        vkAcquireNextImageKHR(device, swapchain_->handle(), static_cast<std::uint64_t>(limit.count()), acquired_[frame_],
                              VK_NULL_HANDLE, &image);
    if (acquire == VK_TIMEOUT || acquire == VK_NOT_READY) {  // tenta no proximo ciclo
        if (acquire == VK_NOT_READY) std::this_thread::sleep_for(std::chrono::milliseconds(1));  // volta na hora
        noteStall();
        return;
    }
    if (acquire == VK_ERROR_OUT_OF_DATE_KHR) {
        swapchain_->destroy();
        recreateOrFail();
        return;
    }
    if (acquire != VK_SUCCESS && acquire != VK_SUBOPTIMAL_KHR) {
        onError(acquire, "surface_lost");
        return;
    }
    stalled_ = false;
    context_->markSubmitted();  // a imagem pedida ainda vai sinalizar o semaforo: esperar antes de destruir

    const Clock::time_point start = Clock::now();
    const bool animating = wantsAnimation();
    const double interval = continuous_ ? std::chrono::duration<double>(start - lastFrame_).count() : 0.0;
    const double before = animationSeconds_;
    if (animating) {
        double step = std::min(interval, 0.1) * static_cast<double>(pace_);
        if (shownScene_ && shownScene_->approach) {  // o circuito segue o ritmo do compressor
            const auto real = static_cast<float>(step);
            mechanism_.advance(real);
            stepSwitches(real);
            step *= static_cast<double>(mechanism_.pace());
            pressure_.fanLead += real * mechanism_.ratedPace() - static_cast<float>(step);
        }
        animationSeconds_ += step;
    }

    // Relogio da GPU: so com o diagnostico ligado, e so em parte dos quadros.
    bool sampleGpu = false;
    if (diagnostics_ && animating && frames_.load(std::memory_order_relaxed) % kGpuSampleEvery == 0) {
        if (!gpuTimerTried_) {
            gpuTimerTried_ = true;
            gpuTimer_ = std::make_unique<rhi::GpuTimer>();
            if (!gpuTimer_->init(*context_)) gpuTimer_.reset();
        }
        sampleGpu = gpuTimer_ != nullptr;
    }

    const VkCommandBuffer cmd = commands_[frame_];
    VkCommandBufferBeginInfo beginInfo{VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};
    beginInfo.flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT;
    VkResult begun = vkResetCommandBuffer(cmd, 0);
    if (begun == VK_SUCCESS) begun = vkBeginCommandBuffer(cmd, &beginInfo);
    if (begun != VK_SUCCESS) {
        onError(begun, "command_buffer_failed");
        return;
    }
    // O mais tarde possivel: o toque que chegou enquanto se esperava a tela ainda entra neste quadro.
    applyInputs();
    if (motion_.active()) {
        const Clock::time_point moment = Clock::now();
        if (motion_.step(std::chrono::duration<float>(moment - lastMotion_).count(), camera_)) governor_.touch(moment);
        lastMotion_ = moment;
    }
    if (flowAt_ >= 0.0F || flowLook_.heat > 0.0F) {
        const Clock::time_point moment = Clock::now();
        const float elapsed = std::chrono::duration<float>(moment - lastFlow_).count();
        lastFlow_ = moment;
        stepFlow(elapsed, animating ? static_cast<float>(animationSeconds_ - before) : 0.0F);
        if (flowCamera_ || flowFollow_) governor_.touch(moment);
    }
    if (shownScene_ && shownScene_->approach) {
        static_cast<render2d::SceneRenderer&>(*renderer_).setFlow(flowLook_);
        static_cast<render2d::SceneRenderer&>(*renderer_).setPressure(pressure_);
    }
    if (shownScene_ && shownScene_->atlas && !render2d::layered(*shownScene_)) {
        mechanismShapes_.clear();
        if (shownScene_->mechanism) {
            const render2d::MechanismPlace& place = *shownScene_->mechanism;
            mechanism_.build(place, camera_.scale() * place.scale, mechanismShapes_);
        }
        static_cast<render2d::SceneRenderer&>(*renderer_)
            .animate(static_cast<std::uint32_t>(frame_), mechanismShapes_, mechanism_.time());
    }
    if (sampleGpu) gpuTimer_->begin(cmd, frame_);
    renderer_->record(cmd, swapchain_->framebuffer(image), swapchain_->extent(), swapchain_->state().transform, camera_,
                      static_cast<float>(animationSeconds_));
    if (sampleGpu) gpuTimer_->end(cmd, frame_);
    const VkResult recorded = vkEndCommandBuffer(cmd);
    if (recorded != VK_SUCCESS) {
        onError(recorded, "command_buffer_failed");
        return;
    }

    const VkSemaphore finished = swapchain_->renderFinished(image);
    // No quadro medido, tudo espera a imagem da tela: assim a espera fica fora do tempo de GPU.
    const VkPipelineStageFlags waitStage =
        sampleGpu ? VK_PIPELINE_STAGE_ALL_COMMANDS_BIT : VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    VkSubmitInfo submit{VK_STRUCTURE_TYPE_SUBMIT_INFO};
    submit.waitSemaphoreCount = 1;
    submit.pWaitSemaphores = &acquired_[frame_];
    submit.pWaitDstStageMask = &waitStage;
    submit.commandBufferCount = 1;
    submit.pCommandBuffers = &cmd;
    submit.signalSemaphoreCount = 1;
    submit.pSignalSemaphores = &finished;
    const VkResult reset = vkResetFences(device, 1, &fences_[frame_]);
    if (reset != VK_SUCCESS) {
        onError(reset, "fence_reset_failed");
        return;
    }
    context_->markSubmitted();  // um toque lido neste quadro pode ter esperado a GPU e apagado o primeiro aviso
    const VkResult submitted = vkQueueSubmit(context_->queue(), 1, &submit, fences_[frame_]);
    if (submitted != VK_SUCCESS) {
        onError(submitted, "submit_failed");
        return;
    }
    const Clock::time_point sent = diagnostics_ ? Clock::now() : start;

    const VkSwapchainKHR handle = swapchain_->handle();
    VkPresentInfoKHR present{VK_STRUCTURE_TYPE_PRESENT_INFO_KHR};
    present.waitSemaphoreCount = 1;
    present.pWaitSemaphores = &finished;
    present.swapchainCount = 1;
    present.pSwapchains = &handle;
    present.pImageIndices = &image;
    const VkResult presented = vkQueuePresentKHR(context_->queue(), &present);
    frame_ = (frame_ + 1) % kFramesInFlight;
    dirty_ = false;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        view_ = {camera_.zoom(), camera_.center().x, camera_.center().y, static_cast<float>(animationSeconds_)};
    }
    frames_.fetch_add(1, std::memory_order_relaxed);

    if (diagnostics_ && animating) {
        using Ms = std::chrono::duration<float, std::milli>;
        const float cpuMs = Ms(sent - start).count();
        const float waitMs = Ms((start - begin) + (Clock::now() - sent)).count();
        const std::lock_guard<std::mutex> lock(mutex_);
        if (continuous_) windows_.interval.push(static_cast<float>(interval * 1000.0));
        windows_.cpu.push(cpuMs);
        windows_.wait.push(waitMs);
        if (gpuMeasured) windows_.gpu.push(gpuMs);
    }
    continuous_ = animating;
    lastFrame_ = start;
    // Hora do proximo quadro no ritmo reduzido, sem acumular atraso nem quadros em dobro.
    const auto period = std::chrono::duration_cast<Clock::duration>(
        std::chrono::duration<double>(governor_.pace(start).periodSeconds));
    nextDue_ = nextDue_ + period > start ? std::min(nextDue_ + period, start + period) : start + period;

    if (presented == VK_ERROR_OUT_OF_DATE_KHR) {
        swapchain_->destroy();
        recreateOrFail();
    } else if (presented == VK_SUBOPTIMAL_KHR || (presented == VK_SUCCESS && acquire == VK_SUBOPTIMAL_KHR)) {
        // Rotacao de 180 graus nao muda o tamanho: so o present avisa. recreate() compara antes de recriar.
        const rhi::SurfaceState used = swapchain_->state();
        if (recreateOrFail() && swapchain_->valid() && !rhi::needsRecreate(used, swapchain_->state())) {
            dirty_ = false;
        }
    } else if (presented != VK_SUCCESS) {
        onError(presented, "surface_lost");
    }
}

void Engine::onError(VkResult result, const char* reason) {
    if (config_.onStep) {
        config_.onStep((std::string("erro do Vulkan ") + std::to_string(static_cast<int>(result)) + " em " + reason).c_str());
    }
    if (result == VK_ERROR_DEVICE_LOST) lose("device_lost");
    else if (result == VK_ERROR_OUT_OF_HOST_MEMORY || result == VK_ERROR_OUT_OF_DEVICE_MEMORY) fail("out_of_memory");
    else fail(reason);
}

/** Falha ao criar algo: se a causa foi a perda da GPU, segue o caminho da recuperacao. */
void Engine::onSetupError(const std::string& error) {
    if (context_ && context_->lost()) lose("device_lost");
    else fail(error);
}

/** GPU perdida: recomeca do zero uma vez; na proxima, desiste e o app volta ao Canvas 2D. */
void Engine::lose(const char* reason) {
    if (config_.onStep) config_.onStep((std::string("a placa de video parou: ") + reason).c_str());
    if (context_) context_->markLost();
    std::atomic<std::uint32_t>& losses = config_.deviceLosses != nullptr ? *config_.deviceLosses : ownLosses_;
    const std::uint32_t count = losses.fetch_add(1) + 1;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        metrics_.deviceLosses = count;
    }
    if (count > kMaxRecoveries) {
        fail(reason);
        return;
    }
    recovering_ = true;
    publishState();  // antes de soltar: com a GPU presa, a limpeza pode demorar e o app precisa saber
    release();
    if (!interrupted()) attach();  // camera, tempo da animacao e tamanho continuam os mesmos
    recovering_ = false;
}

void Engine::fail(const std::string& reason) {
    // Fechar no meio de uma operacao faz o driver devolver erros da janela: nao e uma falha do motor.
    if (!interrupted() && !failed_) {
        failed_ = true;
        {
            const std::lock_guard<std::mutex> lock(mutex_);
            failure_ = recovering_ ? "recovery_failed:" + reason : reason;
        }
        publishState();  // antes de soltar: o app volta ao Canvas sem esperar a limpeza
    }
    release();
    factory_ = nullptr;
}

/** Destroi tudo o que depende da superficie; com a GPU perdida, tambem o renderizador e o contexto. */
void Engine::release() {
    if (context_) {
        context_->waitIdle();
        // Depois de uma perda, o cache pode ser a propria causa: nao vai para o disco.
        if (renderer_ && !context_->lost()) renderer_->savePipelineCache();
        gpuTimer_.reset();
        gpuTimerTried_ = false;
        swapchain_.reset();
        const VkDevice device = context_->device();
        if (device != VK_NULL_HANDLE) {
            for (std::size_t i = 0; i < kFramesInFlight; ++i) {
                if (fences_[i] != VK_NULL_HANDLE) vkDestroyFence(device, fences_[i], nullptr);
                if (acquired_[i] != VK_NULL_HANDLE) vkDestroySemaphore(device, acquired_[i], nullptr);
                fences_[i] = VK_NULL_HANDLE;
                acquired_[i] = VK_NULL_HANDLE;
            }
            if (pool_ != VK_NULL_HANDLE) vkDestroyCommandPool(device, pool_, nullptr);
            pool_ = VK_NULL_HANDLE;
        }
        if (surface_ != VK_NULL_HANDLE) vkDestroySurfaceKHR(context_->instance(), surface_, nullptr);
        if (context_->lost()) {
            renderer_.reset();
            context_.reset();
        }
    }
    surface_ = VK_NULL_HANDLE;
    frame_ = 0;
    dirty_ = false;
    stalled_ = false;
    continuous_ = false;
}

}  // namespace refsim::runtime
