package app.refrigeracao.campo.simulador

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.annotation.Keep
import com.getcapacitor.JSObject

/**
 * Ponte JNI segura com librefrigeracao_sim.so (V0.1 - Parte 1).
 *
 * Se a biblioteca nativa nao estiver presente na ABI do aparelho (ex.: ARM 32-bit, ADR-006)
 * ou falhar ao carregar, captura o erro sem encerrar o processo e orienta fallback imediato
 * para o simulador Canvas 2D existente (ADR-005).
 */
@Keep
object NativeVulkanBridge {
    private const val TAG = "RefrigeracaoVulkan"
    const val EXPECTED_ABI_VERSION: Int = 1
    const val STAGE: String = "V0.1-parte1-infra-caps"

    val isLibraryLoaded: Boolean
    val loadError: String?
    val abiVersion: Int

    @Volatile
    private var cachedCapabilitiesJson: String? = null

    init {
        var loaded = false
        var err: String? = null
        var abi = 0
        try {
            System.loadLibrary("refrigeracao_sim")
            loaded = true
            abi = nativeGetAbiVersion()
        } catch (ule: UnsatisfiedLinkError) {
            err = ule.message ?: "UnsatisfiedLinkError"
            Log.w(TAG, "Biblioteca nativa indisponivel nesta ABI; fallback Canvas 2D ativado: $err")
        } catch (t: Throwable) {
            err = "${t.javaClass.simpleName}: ${t.message ?: "unknown"}"
            Log.e(TAG, "Falha inesperada ao carregar librefrigeracao_sim.so; fallback Canvas 2D ativado", t)
        }
        isLibraryLoaded = loaded
        loadError = err
        abiVersion = abi
    }

    @Keep
    @JvmStatic
    private external fun nativeGetAbiVersion(): Int

    @Keep
    @JvmStatic
    private external fun nativeDetectCapabilitiesJson(): String

    @Synchronized
    fun queryCapabilities(context: Context, forceRefresh: Boolean = false): JSObject {
        if (!forceRefresh) {
            cachedCapabilitiesJson?.let { cached ->
                try {
                    return JSObject(cached)
                } catch (_: Throwable) {
                    cachedCapabilitiesJson = null
                }
            }
        }

        val result = buildCapabilitiesPayload(context)
        cachedCapabilitiesJson = result.toString()
        return JSObject(cachedCapabilitiesJson!!)
    }

    private fun buildCapabilitiesPayload(context: Context): JSObject {
        val deviceInfo = buildAndroidDeviceMetadata(context)

        if (!isLibraryLoaded) {
            return buildFallbackPayload(
                reason = "native_library_unavailable",
                detail = loadError ?: "librefrigeracao_sim.so ausente para esta ABI",
                deviceInfo = deviceInfo,
                nativeLoaded = false,
                detectedAbi = 0
            )
        }

        if (abiVersion != EXPECTED_ABI_VERSION) {
            return buildFallbackPayload(
                reason = "native_abi_mismatch",
                detail = "ABI nativa $abiVersion difere da esperada $EXPECTED_ABI_VERSION",
                deviceInfo = deviceInfo,
                nativeLoaded = true,
                detectedAbi = abiVersion
            )
        }

        return try {
            val rawJson = nativeDetectCapabilitiesJson()
            val obj = JSObject(rawJson)
            obj.put("activeEngine", "canvas2d")
            obj.put("loadError", "")
            obj.put("androidDevice", deviceInfo)
            obj
        } catch (t: Throwable) {
            Log.e(TAG, "Erro ao consultar capacidades Vulkan via JNI; fallback Canvas 2D ativado", t)
            buildFallbackPayload(
                reason = "jni_probe_failed",
                detail = "${t.javaClass.simpleName}: ${t.message ?: "erro JNI"}",
                deviceInfo = deviceInfo,
                nativeLoaded = true,
                detectedAbi = abiVersion
            )
        }
    }

    private fun buildAndroidDeviceMetadata(context: Context): JSObject {
        val pm = context.packageManager
        val hasVkLevel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            pm.hasSystemFeature(PackageManager.FEATURE_VULKAN_HARDWARE_LEVEL)
        } else {
            false
        }
        val hasVkVersion = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            pm.hasSystemFeature(PackageManager.FEATURE_VULKAN_HARDWARE_VERSION)
        } else {
            false
        }
        val socModel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Build.SOC_MODEL ?: ""
        } else {
            ""
        }

        val info = JSObject()
        info.put("manufacturer", Build.MANUFACTURER ?: "")
        info.put("model", Build.MODEL ?: "")
        info.put("device", Build.DEVICE ?: "")
        info.put("socModel", socModel)
        info.put("sdkInt", Build.VERSION.SDK_INT)
        info.put("release", Build.VERSION.RELEASE ?: "")
        info.put("supportedAbis", Build.SUPPORTED_ABIS?.joinToString(",") ?: "")
        info.put("pmVulkanHardwareLevel", hasVkLevel)
        info.put("pmVulkanHardwareVersion", hasVkVersion)
        return info
    }

    private fun buildFallbackPayload(
        reason: String,
        detail: String,
        deviceInfo: JSObject,
        nativeLoaded: Boolean,
        detectedAbi: Int
    ): JSObject {
        val obj = JSObject()
        obj.put("abiVersion", detectedAbi)
        obj.put("stage", STAGE)
        obj.put("nativeLoaded", nativeLoaded)
        obj.put("vulkanLoaderAvailable", false)
        obj.put("supported", false)
        obj.put("avp2022Compliant", false)
        obj.put("blocklisted", false)
        obj.put("softwareGpu", false)
        obj.put("rendererReady", false)
        obj.put("activeEngine", "canvas2d")
        obj.put("fallback", "canvas2d")
        obj.put("reason", reason)
        obj.put("loadError", detail)
        obj.put("tierRecommended", 0)
        obj.put("instanceApiVersion", "0.0.0")
        obj.put("deviceApiVersion", "0.0.0")
        obj.put("vendorId", 0)
        obj.put("deviceId", 0)
        obj.put("driverVersionRaw", 0)
        obj.put("driverVersion", "0.0.0")
        obj.put("deviceName", "")
        obj.put("deviceType", "unknown")
        obj.put("physicalDeviceCount", 0)
        obj.put("deviceLocalMemoryMb", 0)
        obj.put("androidApiLevel", Build.VERSION.SDK_INT)
        obj.put("adpfThermalAvailable", false)
        obj.put("adpfPerformanceHintAvailable", false)
        obj.put("androidDevice", deviceInfo)
        return obj
    }
}
