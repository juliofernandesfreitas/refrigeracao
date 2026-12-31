package app.refrigeracao.campo.simulador

import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.util.Log
import android.view.Surface
import androidx.annotation.Keep
import com.getcapacitor.JSObject
import java.nio.ByteBuffer

/**
 * Ponte JNI segura com librefrigeracao_sim.so (V0.1 - Parte 2).
 *
 * Se a biblioteca nativa nao estiver presente na ABI do aparelho (ex.: ARM 32-bit, ADR-006)
 * ou falhar ao carregar, captura o erro sem encerrar o processo e orienta fallback imediato
 * para o simulador Canvas 2D existente (ADR-005).
 */
@Keep
object NativeVulkanBridge {
    private const val TAG = "RefrigeracaoVulkan"
    const val EXPECTED_ABI_VERSION: Int = 1
    const val STAGE: String = "V0.1-parte3-recuperacao"
    /** Igual a VERSAO_CENA (cenaVulkan.ts) e a cena.hpp. */
    const val SCENE_VERSION: Int = 4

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

    // Imagens do circuito em escala, fora da cota de memoria do Java (ImagensEscala).
    @Keep
    @JvmStatic
    external fun nativeImagensNova(): Long

    @Keep
    @JvmStatic
    external fun nativeImagensGuardar(images: Long, slot: Int, bitmap: Bitmap): Boolean

    @Keep
    @JvmStatic
    external fun nativeImagensCampoDaLinha(images: Long, field: ByteArray): Boolean

    @Keep
    @JvmStatic
    external fun nativeImagensSoltar(images: Long)

    // `images` vale para todas as cenas ate fechar; 0 sem o circuito em escala.
    // PoC 2D: chamadas apenas pela thread de interface, atraves do SimuladorSurfaceHost.
    @Keep
    @JvmStatic
    external fun nativePocCreate(
        vertex: ByteArray,
        fragment: ByteArray,
        cachePath: String,
        validation: Boolean,
        scene: ByteArray?,
        sceneLandscape: ByteArray?,
        images: Long,
        diaryPath: String
    ): Long

    @Keep
    @JvmStatic
    external fun nativePocSurfaceChanged(handle: Long, surface: Surface, width: Int, height: Int): Boolean

    /** Troca a cena sem recriar o motor. `false` = bytes recusados; fica a anterior. */
    @Keep
    @JvmStatic
    external fun nativePocUpdateScene(handle: Long, scene: ByteArray, sceneLandscape: ByteArray?): Boolean

    @Keep
    @JvmStatic
    external fun nativePocSurfaceDestroyed(handle: Long)

    @Keep
    @JvmStatic
    external fun nativePocSetResumed(handle: Long, resumed: Boolean)

    @Keep
    @JvmStatic
    external fun nativePocSetPaused(handle: Long, paused: Boolean)

    /** Um passo de gesto em px da superficie: arrasto (dx, dy) e zoom em torno de (x, y). Nao aloca. */
    @Keep
    @JvmStatic
    external fun nativePocTransform(handle: Long, dx: Float, dy: Float, factor: Float, x: Float, y: Float)

    /** Dedo solto em movimento (px/s): o motor segue por inercia. */
    @Keep
    @JvmStatic
    external fun nativePocFling(handle: Long, vx: Float, vy: Float)

    /** Dedo de volta a tela: o movimento para. */
    @Keep
    @JvmStatic
    external fun nativePocStopMotion(handle: Long)

    @Keep
    @JvmStatic
    /** Toque simples: o motor escolhe a peca sob o ponto e desenha a moldura. */
    external fun nativePocTap(handle: Long, x: Float, y: Float)
    external fun nativePocClearSelection(handle: Long)

    /** Escolhe a peca da cena em escala pelo identificador, e a camera vai ate ela. */
    external fun nativePocSelectPart(handle: Long, part: String)

    /** Identificador da peca escolhida; vazio = nenhuma. */
    external fun nativePocSelection(handle: Long): String

    /** Cena de inspecao de uma peca; `false` = bytes recusados. */
    external fun nativePocOpenDetail(handle: Long, scene: ByteArray, sceneLandscape: ByteArray?): Boolean
    external fun nativePocCloseDetail(handle: Long)

    /** Vista em camadas (manifesto, atlas pre-multiplicado e mapa de identificacao); `false` = recusada. */
    @Keep
    @JvmStatic
    external fun nativePocOpenView(handle: Long, manifest: ByteArray, color: ByteArray, ids: ByteArray): Boolean

    /** Opacidade (0 a 1) das camadas de um papel da vista. */
    @Keep
    @JvmStatic
    external fun nativePocSetLayerOpacity(handle: Long, role: Int, opacity: Float)

    /** Compressor animado da cena em escala: voltas por segundo, e se o refrigerante e o oleo aparecem. */
    @Keep
    @JvmStatic
    external fun nativePocSetMechanism(handle: Long, turnsPerSecond: Float, gas: Boolean, oil: Boolean)

    /** Regulador dos pressostatos de alta (bar) e se cada contato esta aberto: qualquer um aberto para o compressor. */
    @Keep
    @JvmStatic
    external fun nativePocSetPressure(handle: Long, bar: Float, cutOut: Float, differential: Float, mainOpen: Boolean, compactOpen: Boolean)

    /** Grossura dos tubos na cena em escala: 1 = medida real. */
    @Keep
    @JvmStatic
    external fun nativePocSetTubes(handle: Long, scale: Float)

    /** Mostra o ponto do caminho a `at` metros do compressor (negativo = nenhum) e, com `follow`, acompanha o fluido. */
    @Keep
    @JvmStatic
    external fun nativePocShowFlow(handle: Long, at: Float, follow: Boolean)

    /** Onde esta o ponto mostrado, em metros desde o compressor; negativo = nenhum. */
    @Keep
    @JvmStatic
    external fun nativePocFlowPosition(handle: Long): Float

    /** Camera do ultimo quadro, em `out`: zoom e o ponto do desenho (metros) no meio da area livre. */
    @Keep
    @JvmStatic
    external fun nativePocCamera(handle: Long, out: FloatArray): Boolean

    @Keep
    @JvmStatic
    external fun nativePocDoubleTap(handle: Long, x: Float, y: Float)

    /** Deslize rapido: 1 = proxima peca, -1 = anterior, 0 = circuito inteiro. Sem o que navegar, vira inercia. */
    @Keep
    @JvmStatic
    external fun nativePocSwipe(handle: Long, step: Int, vx: Float, vy: Float)

    /** Centraliza e restaura o enquadramento. */
    @Keep
    @JvmStatic
    external fun nativePocResetView(handle: Long)

    /** Ritmo da animacao: 1 = normal, 0.25 = camera lenta. */
    @Keep
    @JvmStatic
    external fun nativePocSetPace(handle: Long, factor: Float)

    /** Margens da superficie `width` x `height` cobertas por controles e barras, em px. */
    @Keep
    @JvmStatic
    external fun nativePocSetViewportInsets(
        handle: Long, width: Int, height: Int, left: Int, top: Int, right: Int, bottom: Int
    )

    @Keep
    @JvmStatic
    external fun nativePocTrimMemory(handle: Long)

    @Keep
    @JvmStatic
    external fun nativePocSetDiagnostics(handle: Long, enabled: Boolean, displayHz: Float)

    @Keep
    @JvmStatic
    external fun nativePocSetThermalStatus(handle: Long, status: Int)

    @Keep
    @JvmStatic
    external fun nativePocEventFd(handle: Long): Int

    @Keep
    @JvmStatic
    external fun nativePocTakeState(handle: Long): Int

    @Keep
    @JvmStatic
    external fun nativePocBusy(): Boolean

    /** So existe na biblioteca de depuracao: no release a chamada lanca UnsatisfiedLinkError. */
    @Keep
    @JvmStatic
    external fun nativePocSimulateDeviceLost(handle: Long)

    @Keep
    @JvmStatic
    external fun nativePocMetrics(handle: Long, buffer: ByteBuffer)

    @Keep
    @JvmStatic
    external fun nativePocFailureReason(handle: Long): String

    @Keep
    @JvmStatic
    external fun nativePocDestroy(handle: Long)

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
        // Campo novo da Parte 2 (ABI 1): o APK da Parte 1 nao o envia e a interface esconde a PoC.
        result.put("pocAvailable", result.optBoolean("supported", false))
        // V0.2: versao da cena (RSC1) que este APK desenha; 0 = sem simulador nativo.
        result.put("simuladorVersao", if (result.optBoolean("supported", false)) SCENE_VERSION else 0)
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
