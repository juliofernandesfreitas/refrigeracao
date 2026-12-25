#include "runtime/engine.hpp"

#include <algorithm>

namespace refsim::runtime {
namespace {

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
    runCommand(Command::Stop);
    thread_.join();
}

bool Engine::runCommand(Command command) {
    const std::lock_guard<std::mutex> serialize(commandMutex_);
    std::unique_lock<std::mutex> lock(mutex_);
    command_ = command;
    wake_.notify_all();
    done_.wait(lock, [this] { return command_ == Command::None; });
    return commandResult_;
}

bool Engine::attachSurface(SurfaceFactory factory, VkExtent2D sizeHint) {
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        factory_ = std::move(factory);
        sizeHint_ = sizeHint;
        sizeChanged_ = false;
    }
    return runCommand(Command::Attach);
}

void Engine::detachSurface() { runCommand(Command::Detach); }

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

void Engine::pan(float dx, float dy) {
    inputs_.push({false, dx, dy, 0.0F});
    const std::lock_guard<std::mutex> lock(mutex_);  // so para nao perder o aviso
    wake_.notify_all();
}

void Engine::zoom(float factor, float focusX, float focusY) {
    inputs_.push({true, factor, focusX, focusY});
    const std::lock_guard<std::mutex> lock(mutex_);
    wake_.notify_all();
}

void Engine::trimMemory() {
    const std::lock_guard<std::mutex> lock(mutex_);
    trimRequested_ = true;
    wake_.notify_all();
}

EngineMetrics Engine::metrics() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return metrics_;
}

EngineState Engine::state() const { return metrics().state; }

std::string Engine::failureReason() const {
    const std::lock_guard<std::mutex> lock(mutex_);
    return failure_;
}

bool Engine::wantsAnimation() const {
    return !failed_ && swapchain_ && swapchain_->valid() && activeResumed_ && !activePaused_;
}

void Engine::publishState() {
    const bool animating = wantsAnimation();
    if (!animating) {
        stats_.clear();
        continuous_ = false;
    }
    const std::lock_guard<std::mutex> lock(mutex_);
    metrics_.state = failed_ ? EngineState::Failed
                             : (surface_ == VK_NULL_HANDLE ? EngineState::Idle
                                                           : (animating ? EngineState::Running : EngineState::Paused));
    if (!animating) metrics_.fps = 0.0F;
}

void Engine::loop() {
    for (;;) {
        Command command = Command::None;
        bool sizeChanged = false;
        bool trim = false;
        bool suspended = false;
        {
            std::unique_lock<std::mutex> lock(mutex_);
            wake_.wait(lock, [this] {
                return command_ != Command::None || sizeChanged_ || stateChanged_ || trimRequested_ || dirty_ ||
                       !inputs_.empty() || wantsAnimation();
            });
            command = command_;
            sizeChanged = sizeChanged_;
            trim = trimRequested_;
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
            }
        }

        if (suspended && swapchain_) swapchain_->destroy();  // onStop: solta as imagens e guarda a superficie

        if (command == Command::Attach || command == Command::Detach || command == Command::Stop) {
            bool result = true;
            if (command == Command::Attach) result = attach();
            else release();
            if (command == Command::Stop) {
                renderer_.reset();
                context_.reset();
            }
            publishState();
            {
                const std::lock_guard<std::mutex> lock(mutex_);
                commandResult_ = result;
                command_ = Command::None;
                done_.notify_all();
            }
            if (command == Command::Stop) return;
            continue;
        }

        if (trim && renderer_) renderer_->savePipelineCache();

        Input input{};
        while (inputs_.pop(input)) {
            if (input.zoom) camera_.zoomAt(input.a, input.b, input.c);
            else camera_.panBy(input.a, input.b);
            dirty_ = true;
        }

        if (sizeChanged && !failed_ && surface_ != VK_NULL_HANDLE && activeResumed_) recreateOrFail();

        if (wantsAnimation() || (dirty_ && !failed_ && swapchain_ && swapchain_->valid() && activeResumed_)) {
            drawFrame();
        } else {
            dirty_ = false;  // nada para mostrar agora; recriar a swapchain volta a marcar
        }
        publishState();
    }
}

bool Engine::attach() {
    if (failed_) return false;
    release();
    std::string error;
    if (!context_) {
        rhi::ContextConfig config;
        config.enableValidation = config_.enableValidation;
        config.validationMessages = config_.validationMessages;
        config.instanceExtensions = config_.instanceExtensions;
        context_ = rhi::Context::create(config, error);
        if (!context_) {
            fail(error);
            return false;
        }
    }
    SurfaceFactory factory;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        factory = factory_;
        windowHint_ = sizeHint_;
    }
    surface_ = factory ? factory(context_->instance()) : VK_NULL_HANDLE;
    if (surface_ == VK_NULL_HANDLE) {
        fail("surface_creation_failed");
        return false;
    }
    if (!context_->initDevice(surface_, error) || !createFrames()) {
        fail(error.empty() ? "frame_resources_failed" : error);
        return false;
    }
    return recreateOrFail();
}

bool Engine::recreateOrFail() {
    std::string error;
    if (recreate(error)) return true;
    fail(error);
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
    if (!renderer_ || rendererFormat_ != format.format) {
        if (swapchain_) swapchain_->destroy();
        renderer_ = std::make_unique<render2d::TubeRenderer>();
        const render2d::ShaderCode shaders{config_.vertexShader, config_.fragmentShader};
        if (!renderer_->init(*context_, format.format, VK_IMAGE_LAYOUT_PRESENT_SRC_KHR, shaders,
                             config_.pipelineCachePath, error)) {
            renderer_.reset();
            return false;
        }
        rendererFormat_ = format.format;
    }
    if (!swapchain_) swapchain_ = std::make_unique<rhi::Swapchain>();
    if (!swapchain_->create(*context_, surface_, capabilities, format, state, renderer_->renderPass(), error)) {
        return false;
    }
    camera_.resize(static_cast<float>(state.window.width), static_cast<float>(state.window.height));
    dirty_ = true;
    const std::lock_guard<std::mutex> lock(mutex_);
    metrics_.width = state.window.width;
    metrics_.height = state.window.height;
    metrics_.transformDegrees = degrees(state.transform);
    return true;
}

void Engine::drawFrame() {
    const VkDevice device = context_->device();
    constexpr std::uint64_t kSecond = 1'000'000'000ULL;
    if (vkWaitForFences(device, 1, &fences_[frame_], VK_TRUE, kSecond) != VK_SUCCESS) {
        fail("device_lost_or_hung");
        return;
    }
    std::uint32_t image = 0;
    const VkResult acquire =
        vkAcquireNextImageKHR(device, swapchain_->handle(), kSecond / 10, acquired_[frame_], VK_NULL_HANDLE, &image);
    if (acquire == VK_TIMEOUT || acquire == VK_NOT_READY) return;  // tenta no proximo ciclo
    if (acquire == VK_ERROR_OUT_OF_DATE_KHR) {
        swapchain_->destroy();
        recreateOrFail();
        return;
    }
    if (acquire != VK_SUCCESS && acquire != VK_SUBOPTIMAL_KHR) {
        fail(acquire == VK_ERROR_DEVICE_LOST ? "device_lost" : "surface_lost");
        return;
    }

    const auto start = std::chrono::steady_clock::now();
    const bool animating = wantsAnimation();
    const double interval =
        continuous_ ? std::chrono::duration<double>(start - lastFrame_).count() : 0.0;
    if (animating) animationSeconds_ += std::min(interval, 0.1);

    const VkCommandBuffer cmd = commands_[frame_];
    VkCommandBufferBeginInfo begin{VK_STRUCTURE_TYPE_COMMAND_BUFFER_BEGIN_INFO};
    begin.flags = VK_COMMAND_BUFFER_USAGE_ONE_TIME_SUBMIT_BIT;
    vkResetCommandBuffer(cmd, 0);
    vkBeginCommandBuffer(cmd, &begin);
    renderer_->record(cmd, swapchain_->framebuffer(image), swapchain_->extent(), swapchain_->state().transform, camera_,
                      static_cast<float>(animationSeconds_));
    vkEndCommandBuffer(cmd);

    const VkSemaphore finished = swapchain_->renderFinished(image);
    const VkPipelineStageFlags waitStage = VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT;
    VkSubmitInfo submit{VK_STRUCTURE_TYPE_SUBMIT_INFO};
    submit.waitSemaphoreCount = 1;
    submit.pWaitSemaphores = &acquired_[frame_];
    submit.pWaitDstStageMask = &waitStage;
    submit.commandBufferCount = 1;
    submit.pCommandBuffers = &cmd;
    submit.signalSemaphoreCount = 1;
    submit.pSignalSemaphores = &finished;
    vkResetFences(device, 1, &fences_[frame_]);
    if (vkQueueSubmit(context_->queue(), 1, &submit, fences_[frame_]) != VK_SUCCESS) {
        fail("device_lost");
        return;
    }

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

    const auto end = std::chrono::steady_clock::now();
    if (animating && continuous_) stats_.push(static_cast<float>(interval * 1000.0));
    continuous_ = animating;
    lastFrame_ = start;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        ++metrics_.frames;
        metrics_.cpuMs = std::chrono::duration<float, std::milli>(end - start).count();
        metrics_.fps = animating ? stats_.fps() : 0.0F;
        metrics_.frameP95Ms = stats_.percentileMs(0.95F);
    }

    if (presented == VK_ERROR_OUT_OF_DATE_KHR) {
        swapchain_->destroy();
        recreateOrFail();
    } else if (presented == VK_SUBOPTIMAL_KHR || acquire == VK_SUBOPTIMAL_KHR) {
        // Rotacao de 180 graus nao muda o tamanho: so o present avisa. recreate() compara antes de recriar.
        const rhi::SurfaceState used = swapchain_->state();
        if (recreateOrFail() && swapchain_->valid() && !rhi::needsRecreate(used, swapchain_->state())) dirty_ = false;
    } else if (presented != VK_SUCCESS) {
        fail(presented == VK_ERROR_DEVICE_LOST ? "device_lost" : "surface_lost");
    }
}

void Engine::fail(const std::string& reason) {
    release();
    if (failed_) return;
    failed_ = true;
    {
        const std::lock_guard<std::mutex> lock(mutex_);
        failure_ = reason;
    }
    publishState();
    if (config_.onFailure) config_.onFailure();
}

void Engine::release() {
    if (context_) {
        context_->waitIdle();
        if (renderer_) renderer_->savePipelineCache();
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
    }
    surface_ = VK_NULL_HANDLE;
    frame_ = 0;
    dirty_ = false;
}

}  // namespace refsim::runtime
