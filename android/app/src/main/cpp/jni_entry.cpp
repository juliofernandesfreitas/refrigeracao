#include <jni.h>

#include <android/bitmap.h>
#include <android/log.h>
#include <android/native_window.h>
#include <android/native_window_jni.h>
#include <sys/eventfd.h>
#include <fcntl.h>
#include <unistd.h>

#include <atomic>
#include <chrono>
#include <cstring>
#include <exception>
#include <functional>
#include <memory>
#include <new>
#include <optional>
#include <string>
#include <thread>
#include <vector>

#include "refrigeracao/abi_version.hpp"
#include "render2d/cena.hpp"
#include "render2d/imagem.hpp"
#include "render2d/vista.hpp"
#include "runtime/engine.hpp"
#include "vk_capabilities.hpp"

namespace {

constexpr const char* kLogTag = "RefrigeracaoVulkan";

std::string fallbackErrorJson(const char* reason) {
    refsim::vk::VulkanCapabilities caps{};
    caps.abiVersion = refsim::kAbiVersion;
    caps.stage = refsim::kNativeStage;
    caps.nativeLoaded = true;
    caps.supported = false;
    caps.fallback = "canvas2d";
    caps.reason = (reason != nullptr) ? reason : "jni_unexpected_exception";
    return refsim::vk::serializeCapabilitiesJson(caps);
}

// Espera maxima da interface ao soltar a superficie. Passado isso, a thread de desenho termina sozinha.
constexpr std::chrono::milliseconds kDetachLimit{250};

// Perdas da GPU no processo: fechar e reabrir a tela nao devolve a tentativa de recuperacao.
std::atomic<std::uint32_t> deviceLosses{0};
// So um motor por vez: os ponteiros do volk sao globais, e o anterior pode ainda estar terminando.
std::atomic<bool> engineAlive{false};

/**
 * Acrescenta cada passo da abertura ao diario (DiarioAbertura.kt). Abre e fecha o arquivo a cada linha: se o
 * processo cair no passo seguinte, a ultima linha ja esta gravada e diz onde foi.
 */
std::function<void(const char*)> openingDiary(const std::string& path) {
    if (path.empty()) return nullptr;
    return [path, start = std::chrono::steady_clock::now()](const char* step) {
        const auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - start);
        const std::string line = "motor +" + std::to_string(ms.count()) + " ms: " + step + "\n";
        const int fd = open(path.c_str(), O_WRONLY | O_APPEND | O_CREAT | O_CLOEXEC, 0600);
        if (fd < 0) return;
        [[maybe_unused]] const ssize_t written = write(fd, line.data(), line.size());
        close(fd);
    };
}

/** Aviso de mudanca de estado, lido pelo Looper principal: a interface nao precisa consultar o motor. */
class StateEvent {
public:
    StateEvent() : fd_(eventfd(0, EFD_NONBLOCK | EFD_CLOEXEC)) {}
    ~StateEvent() {
        if (fd_ >= 0) close(fd_);
    }
    StateEvent(const StateEvent&) = delete;
    StateEvent& operator=(const StateEvent&) = delete;
    [[nodiscard]] int fd() const { return fd_; }
    void signal() const {
        const std::uint64_t one = 1;
        [[maybe_unused]] const ssize_t written = write(fd_, &one, sizeof(one));
    }
    void drain() const {
        std::uint64_t count = 0;
        [[maybe_unused]] const ssize_t got = read(fd_, &count, sizeof(count));
    }

private:
    int fd_;
};

/** Uma PoC aberta. Acesso apenas pela thread de interface. */
struct PocSession {
    std::shared_ptr<StateEvent> event = std::make_shared<StateEvent>();
    std::shared_ptr<const refsim::render2d::Atlas> atlas;  // imagens do circuito em escala; as mesmas ate fechar
    std::unique_ptr<refsim::runtime::Engine> engine;
    bool attached = false;

    void detach() {
        if (!attached) return;
        attached = false;
        if (!engine->detachSurface(kDetachLimit)) {
            __android_log_print(ANDROID_LOG_WARN, kLogTag, "GPU ocupada: a superficie termina de ser solta em segundo plano");
        }
    }
};

PocSession* session(jlong handle) { return reinterpret_cast<PocSession*>(handle); }

std::vector<std::uint32_t> spirv(JNIEnv* env, jbyteArray bytes) {
    const jsize size = bytes != nullptr ? env->GetArrayLength(bytes) : 0;
    std::vector<std::uint32_t> words(static_cast<std::size_t>(size) / 4U);
    if (!words.empty()) {
        env->GetByteArrayRegion(bytes, 0, static_cast<jsize>(words.size() * 4U), reinterpret_cast<jbyte*>(words.data()));
    }
    return words;
}

std::vector<std::uint8_t> bytesOf(JNIEnv* env, jbyteArray bytes) {
    std::vector<std::uint8_t> data(static_cast<std::size_t>(env->GetArrayLength(bytes)));
    env->GetByteArrayRegion(bytes, 0, static_cast<jsize>(data.size()), reinterpret_cast<jbyte*>(data.data()));
    return data;
}

/**
 * Cena vinda da interface (RSC1). Nulo = PoC; bytes invalidos = `false`, e nada abre. A cena que usa imagens
 * recebe `atlas`; sem ele, e recusada.
 */
bool readScene(JNIEnv* env, jbyteArray bytes, const std::shared_ptr<const refsim::render2d::Atlas>& atlas,
               std::shared_ptr<const refsim::render2d::Scene>& out) {
    if (bytes == nullptr) return true;
    auto scene = std::make_shared<refsim::render2d::Scene>();
    std::string error;
    if (!refsim::render2d::decodeScene(bytesOf(env, bytes), *scene, error)) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Cena recusada: %s", error.c_str());
        return false;
    }
    if (!scene->atlasName.empty()) {
        if (!atlas) {
            __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Cena recusada: sem as imagens %s", scene->atlasName.c_str());
            return false;
        }
        scene->atlas = atlas;
    }
    out = std::move(scene);
    return true;
}

std::string utf8(JNIEnv* env, jstring value) {
    if (value == nullptr) return {};
    const char* chars = env->GetStringUTFChars(value, nullptr);
    if (chars == nullptr) return {};
    std::string result(chars);
    env->ReleaseStringUTFChars(value, chars);
    return result;
}

}  // namespace

#define REFSIM_JNI(ret, name) \
    extern "C" JNIEXPORT ret JNICALL Java_app_refrigeracao_campo_simulador_NativeVulkanBridge_##name

// Imagens do circuito em escala: entram uma a uma, direto do Bitmap, sem passar por um ByteArray. O ByteArray conta na
// cota de memoria do Java, que e pequena; esta memoria, nao. Os lugares sao os de ImagensEscala.kt.
REFSIM_JNI(jlong, nativeImagensNova)(JNIEnv*, jobject) {
    return reinterpret_cast<jlong>(new (std::nothrow) refsim::render2d::Atlas());
}

REFSIM_JNI(jboolean, nativeImagensGuardar)(JNIEnv* env, jobject, jlong images, jint slot, jobject bitmap) {
    auto* atlas = reinterpret_cast<refsim::render2d::Atlas*>(images);
    AndroidBitmapInfo info{};
    if (atlas == nullptr || bitmap == nullptr || AndroidBitmap_getInfo(env, bitmap, &info) != ANDROID_BITMAP_RESULT_SUCCESS ||
        info.format != ANDROID_BITMAP_FORMAT_RGBA_8888 || info.width == 0 || info.height == 0) {
        return JNI_FALSE;
    }
    try {
        const std::size_t row = static_cast<std::size_t>(info.width) * 4U;
        std::vector<std::uint8_t> pixels(row * info.height);
        void* source = nullptr;
        if (AndroidBitmap_lockPixels(env, bitmap, &source) != ANDROID_BITMAP_RESULT_SUCCESS) return JNI_FALSE;
        for (std::size_t y = 0; y < info.height; ++y) {
            std::memcpy(pixels.data() + y * row, static_cast<const std::uint8_t*>(source) + y * info.stride, row);
        }
        AndroidBitmap_unlockPixels(env, bitmap);
        const auto put = [&](std::uint32_t& width, std::uint32_t& height, std::vector<std::uint8_t>& out) {
            width = info.width;
            height = info.height;
            out = std::move(pixels);
        };
        const auto of = [](auto& set) -> auto& { return set ? *set : set.emplace(); };
        switch (slot) {
            case 0: put(atlas->width, atlas->height, atlas->rgba); break;
            case 1: put(atlas->maskWidth, atlas->maskHeight, atlas->masks); break;
            case 2: put(of(atlas->liquidLine).width, of(atlas->liquidLine).height, of(atlas->liquidLine).rgba); break;
            case 3: put(of(atlas->liquidLine).dataWidth, of(atlas->liquidLine).dataHeight, of(atlas->liquidLine).data); break;
            case 4: put(of(atlas->valve).width, of(atlas->valve).height, of(atlas->valve).rgba); break;
            case 5: put(of(atlas->valve).fieldWidth, of(atlas->valve).fieldHeight, of(atlas->valve).field); break;
            case 6: put(of(atlas->vessels).width, of(atlas->vessels).height, of(atlas->vessels).rgba); break;
            case 7: put(of(atlas->vessels).fieldWidth, of(atlas->vessels).fieldHeight, of(atlas->vessels).field); break;
            case 8: put(of(atlas->pressureSwitches).width, of(atlas->pressureSwitches).height, of(atlas->pressureSwitches).rgba); break;
            default: return JNI_FALSE;
        }
        return JNI_TRUE;
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Imagem %d nao guardada: %s", static_cast<int>(slot), ex.what());
        return JNI_FALSE;
    }
}

REFSIM_JNI(jboolean, nativeImagensCampoDaLinha)(JNIEnv* env, jobject, jlong images, jbyteArray field) {
    auto* atlas = reinterpret_cast<refsim::render2d::Atlas*>(images);
    if (atlas == nullptr || field == nullptr || !atlas->liquidLine) return JNI_FALSE;
    try {
        atlas->liquidLine->field = bytesOf(env, field);
        return JNI_TRUE;
    } catch (const std::exception&) {
        return JNI_FALSE;
    }
}

REFSIM_JNI(void, nativeImagensSoltar)(JNIEnv*, jobject, jlong images) {
    delete reinterpret_cast<refsim::render2d::Atlas*>(images);
}

/** `images`: de nativeImagensNova, ou 0. O motor fica com o conteudo; quem criou ainda solta o objeto. */
REFSIM_JNI(jlong, nativePocCreate)
(JNIEnv* env, jobject, jbyteArray vertex, jbyteArray fragment, jstring cachePath, jboolean validation,
 jbyteArray scene, jbyteArray sceneLandscape, jlong images, jstring diaryPath) {
    if (engineAlive.exchange(true)) return 0;
    try {
        auto created = std::make_unique<PocSession>();
        refsim::runtime::EngineConfig config;
        if (auto* loaded = reinterpret_cast<refsim::render2d::Atlas*>(images)) {
            // Conjunto incompleto: as pecas dele ficam no desenho simples.
            const auto check = [](auto& set, const char* name) {
                if (!set || set->consistent()) return;
                set.reset();
                __android_log_print(ANDROID_LOG_WARN, kLogTag, "Imagens recusadas (%s): desenho simples", name);
            };
            check(loaded->liquidLine, "filtro e visor");
            check(loaded->valve, "valvula de expansao");
            check(loaded->vessels, "vasos");
            check(loaded->pressureSwitches, "pressostatos");
            if (!loaded->masks.empty() && loaded->consistent()) {
                created->atlas = std::make_shared<const refsim::render2d::Atlas>(std::move(*loaded));
            }
        }
        if (!readScene(env, scene, created->atlas, config.scene) ||
            !readScene(env, sceneLandscape, created->atlas, config.sceneLandscape)) {
            engineAlive = false;
            return 0;
        }
        config.vertexShader = spirv(env, vertex);
        config.fragmentShader = spirv(env, fragment);
        config.pipelineCachePath = utf8(env, cachePath);
        config.enableValidation = validation == JNI_TRUE;
        config.instanceExtensions = {VK_KHR_SURFACE_EXTENSION_NAME, VK_KHR_ANDROID_SURFACE_EXTENSION_NAME};
        config.deviceLosses = &deviceLosses;
        config.onStep = openingDiary(utf8(env, diaryPath));
        config.onStateChange = [event = created->event] { event->signal(); };
        created->engine = std::make_unique<refsim::runtime::Engine>(std::move(config));
        return reinterpret_cast<jlong>(created.release());
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Falha ao criar o motor 2D: %s", ex.what());
        engineAlive = false;
        return 0;
    }
}

REFSIM_JNI(jboolean, nativePocSurfaceChanged)
(JNIEnv* env, jobject, jlong handle, jobject surface, jint width, jint height) {
    PocSession* poc = session(handle);
    if (poc == nullptr || surface == nullptr || width < 0 || height < 0) return JNI_FALSE;
    const VkExtent2D size{static_cast<std::uint32_t>(width), static_cast<std::uint32_t>(height)};
    if (poc->attached) {
        poc->engine->resize(size.width, size.height);
        return JNI_TRUE;
    }
    // A janela fica retida enquanto o motor a usar, mesmo que a interface ja a tenha soltado.
    const std::shared_ptr<ANativeWindow> window(ANativeWindow_fromSurface(env, surface), [](ANativeWindow* w) {
        if (w != nullptr) ANativeWindow_release(w);
    });
    if (!window) return JNI_FALSE;
    poc->engine->attachSurface(
        [window](VkInstance instance) {
            VkAndroidSurfaceCreateInfoKHR info{};
            info.sType = VK_STRUCTURE_TYPE_ANDROID_SURFACE_CREATE_INFO_KHR;
            info.window = window.get();
            VkSurfaceKHR created = VK_NULL_HANDLE;
            if (vkCreateAndroidSurfaceKHR == nullptr ||
                vkCreateAndroidSurfaceKHR(instance, &info, nullptr, &created) != VK_SUCCESS) {
                return VkSurfaceKHR{VK_NULL_HANDLE};
            }
            return created;
        },
        size);
    poc->attached = true;
    return JNI_TRUE;
}

/** Cena nova com a tela aberta. `false` = bytes recusados; a cena anterior fica. */
REFSIM_JNI(jboolean, nativePocUpdateScene)
(JNIEnv* env, jobject, jlong handle, jbyteArray scene, jbyteArray sceneLandscape) {
    PocSession* poc = session(handle);
    if (poc == nullptr || scene == nullptr) return JNI_FALSE;
    try {
        std::shared_ptr<const refsim::render2d::Scene> portrait;
        std::shared_ptr<const refsim::render2d::Scene> landscape;
        if (!readScene(env, scene, poc->atlas, portrait) || !readScene(env, sceneLandscape, poc->atlas, landscape)) {
            return JNI_FALSE;
        }
        poc->engine->updateScene(std::move(portrait), std::move(landscape));
        return JNI_TRUE;
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Falha ao trocar a cena: %s", ex.what());
        return JNI_FALSE;
    }
}

REFSIM_JNI(void, nativePocSurfaceDestroyed)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->detach();
}

REFSIM_JNI(void, nativePocSetResumed)(JNIEnv*, jobject, jlong handle, jboolean resumed) {
    if (PocSession* poc = session(handle)) poc->engine->setResumed(resumed == JNI_TRUE);
}

REFSIM_JNI(void, nativePocSetPaused)(JNIEnv*, jobject, jlong handle, jboolean paused) {
    if (PocSession* poc = session(handle)) poc->engine->setPaused(paused == JNI_TRUE);
}

REFSIM_JNI(void, nativePocTransform)
(JNIEnv*, jobject, jlong handle, jfloat dx, jfloat dy, jfloat factor, jfloat x, jfloat y) {
    if (PocSession* poc = session(handle)) poc->engine->transform(dx, dy, factor, x, y);
}

REFSIM_JNI(void, nativePocFling)(JNIEnv*, jobject, jlong handle, jfloat vx, jfloat vy) {
    if (PocSession* poc = session(handle)) poc->engine->fling(vx, vy);
}

REFSIM_JNI(void, nativePocStopMotion)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->stopMotion();
}

REFSIM_JNI(void, nativePocDoubleTap)(JNIEnv*, jobject, jlong handle, jfloat x, jfloat y) {
    if (PocSession* poc = session(handle)) poc->engine->doubleTap(x, y);
}

REFSIM_JNI(void, nativePocSwipe)(JNIEnv*, jobject, jlong handle, jint step, jfloat vx, jfloat vy) {
    if (PocSession* poc = session(handle)) poc->engine->swipe(step, vx, vy);
}

REFSIM_JNI(void, nativePocTap)(JNIEnv*, jobject, jlong handle, jfloat x, jfloat y) {
    if (PocSession* poc = session(handle)) poc->engine->tap(x, y);
}

REFSIM_JNI(void, nativePocClearSelection)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->clearSelection();
}

REFSIM_JNI(void, nativePocSelectPart)(JNIEnv* env, jobject, jlong handle, jstring part) {
    PocSession* poc = session(handle);
    if (poc == nullptr || part == nullptr) return;
    const char* text = env->GetStringUTFChars(part, nullptr);
    if (text == nullptr) return;
    try {
        poc->engine->selectPart(text);
    } catch (const std::exception&) {  // sem memoria: a escolha fica como estava
    }
    env->ReleaseStringUTFChars(part, text);
}

/** Os identificadores do modelo tecnico sao ASCII. */
REFSIM_JNI(jstring, nativePocSelection)(JNIEnv* env, jobject, jlong handle) {
    PocSession* poc = session(handle);
    return env->NewStringUTF(poc != nullptr ? poc->engine->selection().c_str() : "");
}

REFSIM_JNI(jboolean, nativePocOpenDetail)
(JNIEnv* env, jobject, jlong handle, jbyteArray scene, jbyteArray sceneLandscape) {
    PocSession* poc = session(handle);
    if (poc == nullptr || scene == nullptr) return JNI_FALSE;
    try {
        std::shared_ptr<const refsim::render2d::Scene> portrait;
        std::shared_ptr<const refsim::render2d::Scene> landscape;
        if (!readScene(env, scene, poc->atlas, portrait) || !readScene(env, sceneLandscape, poc->atlas, landscape)) {
            return JNI_FALSE;
        }
        poc->engine->openDetail(std::move(portrait), std::move(landscape));
        return JNI_TRUE;
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Falha ao abrir a inspecao: %s", ex.what());
        return JNI_FALSE;
    }
}

REFSIM_JNI(jboolean, nativePocOpenView)
(JNIEnv* env, jobject, jlong handle, jbyteArray manifest, jbyteArray color, jbyteArray ids) {
    PocSession* poc = session(handle);
    if (poc == nullptr || manifest == nullptr || color == nullptr || ids == nullptr) return JNI_FALSE;
    try {
        auto view = std::make_shared<refsim::render2d::Scene>();
        std::string error;
        if (!refsim::render2d::decodeView(bytesOf(env, manifest), bytesOf(env, color), bytesOf(env, ids), *view, error)) {
            __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Vista recusada: %s", error.c_str());
            return JNI_FALSE;
        }
        poc->engine->openDetail(std::move(view), nullptr);
        return JNI_TRUE;
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Falha ao abrir a vista: %s", ex.what());
        return JNI_FALSE;
    }
}

REFSIM_JNI(void, nativePocSetLayerOpacity)(JNIEnv*, jobject, jlong handle, jint role, jfloat opacity) {
    PocSession* poc = session(handle);
    if (poc != nullptr && role >= 0) poc->engine->setLayerOpacity(static_cast<std::uint32_t>(role), opacity);
}

/** Compressor animado da cena em escala: voltas por segundo e o que se mostra dentro dele. */
REFSIM_JNI(void, nativePocSetMechanism)
(JNIEnv*, jobject, jlong handle, jfloat turnsPerSecond, jboolean gas, jboolean oil) {
    if (PocSession* poc = session(handle)) poc->engine->setMechanism(turnsPerSecond, gas == JNI_TRUE, oil == JNI_TRUE);
}

/** Regulador de pressao dos pressostatos de alta: em bar, e se cada contato esta aberto (para o compressor). */
REFSIM_JNI(void, nativePocSetPressure)
(JNIEnv*, jobject, jlong handle, jfloat bar, jfloat cutOut, jfloat differential, jboolean mainOpen, jboolean compactOpen) {
    if (PocSession* poc = session(handle)) poc->engine->setPressure(bar, cutOut, differential, mainOpen == JNI_TRUE, compactOpen == JNI_TRUE);
}

/** Ritmo da animacao: 1 = normal, 0.25 = camera lenta. */
REFSIM_JNI(void, nativePocSetPace)(JNIEnv*, jobject, jlong handle, jfloat factor) {
    if (PocSession* poc = session(handle)) poc->engine->setPace(factor);
}

/** Grossura dos tubos na cena em escala: 1 = medida real. */
REFSIM_JNI(void, nativePocSetTubes)(JNIEnv*, jobject, jlong handle, jfloat scale) {
    if (PocSession* poc = session(handle)) poc->engine->setTubes(scale);
}

/** Mostra o ponto do caminho a `at` metros do compressor (negativo = nenhum) e, com `follow`, acompanha o fluido. */
REFSIM_JNI(void, nativePocShowFlow)(JNIEnv*, jobject, jlong handle, jfloat at, jboolean follow) {
    if (PocSession* poc = session(handle)) poc->engine->showFlow(at, follow == JNI_TRUE);
}

REFSIM_JNI(jfloat, nativePocFlowPosition)(JNIEnv*, jobject, jlong handle) {
    PocSession* poc = session(handle);
    return poc != nullptr ? poc->engine->flowPosition() : -1.0F;
}

REFSIM_JNI(jboolean, nativePocCamera)(JNIEnv* env, jobject, jlong handle, jfloatArray out) {
    PocSession* poc = session(handle);
    if (poc == nullptr || out == nullptr || env->GetArrayLength(out) < 3) return JNI_FALSE;
    const refsim::runtime::ViewState v = poc->engine->view();
    const jfloat values[3] = {v.zoom, v.x, v.y};
    env->SetFloatArrayRegion(out, 0, 3, values);
    return JNI_TRUE;
}

REFSIM_JNI(void, nativePocCloseDetail)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->closeDetail();
}

REFSIM_JNI(void, nativePocResetView)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->resetView();
}

REFSIM_JNI(void, nativePocSetViewportInsets)
(JNIEnv*, jobject, jlong handle, jint width, jint height, jint left, jint top, jint right, jint bottom) {
    PocSession* poc = session(handle);
    if (poc == nullptr || width < 0 || height < 0) return;
    poc->engine->setViewportInsets(static_cast<std::uint32_t>(width), static_cast<std::uint32_t>(height),
                                   {static_cast<float>(left), static_cast<float>(top), static_cast<float>(right),
                                    static_cast<float>(bottom)});
}

REFSIM_JNI(void, nativePocTrimMemory)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->trimMemory();
}

REFSIM_JNI(void, nativePocSetDiagnostics)(JNIEnv*, jobject, jlong handle, jboolean enabled, jfloat displayHz) {
    if (PocSession* poc = session(handle)) poc->engine->setDiagnostics(enabled == JNI_TRUE, displayHz);
}

REFSIM_JNI(void, nativePocSetThermalStatus)(JNIEnv*, jobject, jlong handle, jint status) {
    if (PocSession* poc = session(handle)) poc->engine->setThermalStatus(status);
}

/** Descritor que fica legivel a cada mudanca de estado. Quem chama fica dono da copia; -1 = sem aviso. */
REFSIM_JNI(jint, nativePocEventFd)(JNIEnv*, jobject, jlong handle) {
    PocSession* poc = session(handle);
    return poc != nullptr && poc->event->fd() >= 0 ? fcntl(poc->event->fd(), F_DUPFD_CLOEXEC, 0) : -1;
}

/** Limpa o aviso e devolve o estado atual (EngineState). */
REFSIM_JNI(jint, nativePocTakeState)(JNIEnv*, jobject, jlong handle) {
    PocSession* poc = session(handle);
    if (poc == nullptr) return 0;
    poc->event->drain();
    return static_cast<jint>(poc->engine->state());
}

#ifdef REFSIM_FAULT_INJECTION
REFSIM_JNI(void, nativePocSimulateDeviceLost)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->simulateDeviceLost();
}
#endif

/** A ordem dos valores e a de PocMetrics.kt. */
REFSIM_JNI(void, nativePocMetrics)(JNIEnv* env, jobject, jlong handle, jobject buffer) {
    PocSession* poc = session(handle);
    if (poc == nullptr || buffer == nullptr) return;
    const refsim::runtime::EngineMetrics m = poc->engine->metrics();
    const float values[] = {
        m.cpuMs, m.cpuP95Ms, m.gpuMs, m.gpuP95Ms, m.waitMs, m.waitP95Ms, m.fps, m.frameP95Ms, m.latePercent,
        m.targetFps, static_cast<float>(m.paceReason), static_cast<float>(m.width), static_cast<float>(m.height),
        static_cast<float>(m.transformDegrees), static_cast<float>(m.frames), static_cast<float>(m.deviceLosses),
        static_cast<float>(m.stalls)};
    void* out = env->GetDirectBufferAddress(buffer);
    if (out == nullptr || env->GetDirectBufferCapacity(buffer) < static_cast<jlong>(sizeof(values))) return;
    std::memcpy(out, values, sizeof(values));
}

REFSIM_JNI(jstring, nativePocFailureReason)(JNIEnv* env, jobject, jlong handle) {
    PocSession* poc = session(handle);
    return env->NewStringUTF(poc != nullptr ? poc->engine->failureReason().c_str() : "");
}

/** Um motor anterior ainda existe (aberto ou terminando em segundo plano). */
REFSIM_JNI(jboolean, nativePocBusy)(JNIEnv*, jobject) { return engineAlive ? JNI_TRUE : JNI_FALSE; }

REFSIM_JNI(void, nativePocDestroy)(JNIEnv*, jobject, jlong handle) {
    PocSession* poc = session(handle);
    if (poc == nullptr) return;
    poc->detach();
    // Encerrar o motor espera a GPU: vai para uma thread propria, nunca na interface.
    try {
        std::thread([poc] {
            delete poc;
            engineAlive = false;
        }).detach();
    } catch (const std::exception& ex) {
        // Sem thread para encerrar, o motor fica parado e nenhum outro abre: o app segue no Canvas 2D.
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Motor 2D nao encerrado: %s", ex.what());
    }
}

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void* /*reserved*/) {
    if (vm == nullptr) {
        return JNI_ERR;
    }
    JNIEnv* env = nullptr;
    if (vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) != JNI_OK) {
        return JNI_ERR;
    }
    __android_log_print(
        ANDROID_LOG_INFO,
        kLogTag,
        "librefrigeracao_sim.so carregada (ABI=%u, etapa=%s)",
        refsim::kAbiVersion,
        refsim::kNativeStage);
    return JNI_VERSION_1_6;
}

extern "C" JNIEXPORT jint JNICALL
Java_app_refrigeracao_campo_simulador_NativeVulkanBridge_nativeGetAbiVersion(
    JNIEnv* /*env*/,
    jobject /*thiz*/) {
    return static_cast<jint>(refsim::kAbiVersion);
}

extern "C" JNIEXPORT jstring JNICALL
Java_app_refrigeracao_campo_simulador_NativeVulkanBridge_nativeDetectCapabilitiesJson(
    JNIEnv* env,
    jobject /*thiz*/) {
    std::string payload;
    try {
        const auto caps = refsim::vk::detectSystemVulkanCapabilities();
        payload = refsim::vk::serializeCapabilitiesJson(caps);
    } catch (const std::exception& ex) {
        __android_log_print(
            ANDROID_LOG_ERROR, kLogTag, "Excecao C++ em nativeDetectCapabilitiesJson: %s", ex.what());
        payload = fallbackErrorJson("cpp_exception_during_vulkan_probe");
    } catch (...) {
        __android_log_print(
            ANDROID_LOG_ERROR, kLogTag, "Excecao desconhecida em nativeDetectCapabilitiesJson");
        payload = fallbackErrorJson("unknown_cpp_exception_during_vulkan_probe");
    }
    return env->NewStringUTF(payload.c_str());
}
