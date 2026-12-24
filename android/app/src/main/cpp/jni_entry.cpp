#include <jni.h>

#include <android/log.h>
#include <exception>
#include <string>

#include "refrigeracao/abi_version.hpp"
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

}  // namespace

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
