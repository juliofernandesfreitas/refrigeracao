#include <jni.h>

#include <android/log.h>
#include <android/native_window.h>
#include <android/native_window_jni.h>
#include <exception>
#include <memory>
#include <string>
#include <vector>

#include "refrigeracao/abi_version.hpp"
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

/** Uma PoC aberta: o motor e a janela Android em uso. Acesso apenas pela thread de interface. */
struct PocSession {
    std::unique_ptr<refsim::runtime::Engine> engine;
    ANativeWindow* window = nullptr;

    void detach() {
        if (window == nullptr) return;
        engine->detachSurface();  // so retorna depois de a superficie ser destruida
        ANativeWindow_release(window);
        window = nullptr;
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

REFSIM_JNI(jlong, nativePocCreate)
(JNIEnv* env, jobject, jbyteArray vertex, jbyteArray fragment, jstring cachePath, jboolean validation) {
    try {
        refsim::runtime::EngineConfig config;
        config.vertexShader = spirv(env, vertex);
        config.fragmentShader = spirv(env, fragment);
        config.pipelineCachePath = utf8(env, cachePath);
        config.enableValidation = validation == JNI_TRUE;
        config.instanceExtensions = {VK_KHR_SURFACE_EXTENSION_NAME, VK_KHR_ANDROID_SURFACE_EXTENSION_NAME};
        auto created = std::make_unique<PocSession>();
        created->engine = std::make_unique<refsim::runtime::Engine>(std::move(config));
        return reinterpret_cast<jlong>(created.release());
    } catch (const std::exception& ex) {
        __android_log_print(ANDROID_LOG_ERROR, kLogTag, "Falha ao criar o motor 2D: %s", ex.what());
        return 0;
    }
}

REFSIM_JNI(jboolean, nativePocSurfaceChanged)
(JNIEnv* env, jobject, jlong handle, jobject surface, jint width, jint height) {
    PocSession* poc = session(handle);
    if (poc == nullptr || surface == nullptr || width < 0 || height < 0) return JNI_FALSE;
    const VkExtent2D size{static_cast<std::uint32_t>(width), static_cast<std::uint32_t>(height)};
    if (poc->window != nullptr) {
        poc->engine->resize(size.width, size.height);
        return JNI_TRUE;
    }
    poc->window = ANativeWindow_fromSurface(env, surface);
    if (poc->window == nullptr) return JNI_FALSE;
    ANativeWindow* window = poc->window;
    const bool attached = poc->engine->attachSurface(
        [window](VkInstance instance) {
            VkAndroidSurfaceCreateInfoKHR info{};
            info.sType = VK_STRUCTURE_TYPE_ANDROID_SURFACE_CREATE_INFO_KHR;
            info.window = window;
            VkSurfaceKHR created = VK_NULL_HANDLE;
            if (vkCreateAndroidSurfaceKHR == nullptr ||
                vkCreateAndroidSurfaceKHR(instance, &info, nullptr, &created) != VK_SUCCESS) {
                return VkSurfaceKHR{VK_NULL_HANDLE};
            }
            return created;
        },
        size);
    if (!attached) poc->detach();
    return attached ? JNI_TRUE : JNI_FALSE;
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

REFSIM_JNI(void, nativePocPan)(JNIEnv*, jobject, jlong handle, jfloat dx, jfloat dy) {
    if (PocSession* poc = session(handle)) poc->engine->pan(dx, dy);
}

REFSIM_JNI(void, nativePocZoom)(JNIEnv*, jobject, jlong handle, jfloat factor, jfloat x, jfloat y) {
    if (PocSession* poc = session(handle)) poc->engine->zoom(factor, x, y);
}

REFSIM_JNI(void, nativePocTrimMemory)(JNIEnv*, jobject, jlong handle) {
    if (PocSession* poc = session(handle)) poc->engine->trimMemory();
}

/** 8 floats: fps, p95 (ms), cpu (ms), largura, altura, rotacao (graus), quadros, estado. */
REFSIM_JNI(void, nativePocMetrics)(JNIEnv* env, jobject, jlong handle, jobject buffer) {
    PocSession* poc = session(handle);
    if (poc == nullptr || buffer == nullptr || env->GetDirectBufferCapacity(buffer) < 32) return;
    auto* out = static_cast<float*>(env->GetDirectBufferAddress(buffer));
    if (out == nullptr) return;
    const refsim::runtime::EngineMetrics m = poc->engine->metrics();
    out[0] = m.fps;
    out[1] = m.frameP95Ms;
    out[2] = m.cpuMs;
    out[3] = static_cast<float>(m.width);
    out[4] = static_cast<float>(m.height);
    out[5] = static_cast<float>(m.transformDegrees);
    out[6] = static_cast<float>(m.frames);
    out[7] = static_cast<float>(m.state);
}

REFSIM_JNI(jstring, nativePocFailureReason)(JNIEnv* env, jobject, jlong handle) {
    PocSession* poc = session(handle);
    return env->NewStringUTF(poc != nullptr ? poc->engine->failureReason().c_str() : "");
}

REFSIM_JNI(void, nativePocDestroy)(JNIEnv*, jobject, jlong handle) {
    PocSession* poc = session(handle);
    if (poc == nullptr) return;
    poc->detach();
    delete poc;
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
