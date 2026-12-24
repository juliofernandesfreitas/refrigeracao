package app.refrigeracao.campo.simulador

import android.util.Log
import androidx.annotation.Keep
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/**
 * Plugin Capacitor da infraestrutura nativa Vulkan do simulador (V0.1 - Parte 1).
 *
 * Executa a sondagem de capacidades Vulkan fora da UI thread para nao interferir
 * no frame pacing de 120 Hz do WebView nem nas leituras BLE / Wear OS.
 * Em qualquer incompatibilidade ou enquanto o renderizador nativo nao estiver ativo,
 * retorna fallback explicito para o Canvas 2D existente.
 */
@Keep
@CapacitorPlugin(name = "SimuladorVulkan")
class SimuladorVulkanPlugin : Plugin() {

    private val probeExecutor: ExecutorService = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "SimuladorVulkanProbe").apply { isDaemon = true }
    }

    @PluginMethod
    fun capabilities(call: PluginCall) {
        val forceRefresh = call.getBoolean("forceRefresh", false) ?: false
        val appContext = context.applicationContext
        try {
            probeExecutor.execute {
                try {
                    val caps = NativeVulkanBridge.queryCapabilities(appContext, forceRefresh)
                    call.resolve(caps)
                } catch (t: Throwable) {
                    Log.e(TAG, "Falha inesperada na sondagem SimuladorVulkan.capabilities()", t)
                    call.resolve(emergencyFallbackJson(t))
                }
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Executor indisponivel em SimuladorVulkan.capabilities()", t)
            call.resolve(emergencyFallbackJson(t))
        }
    }

    @PluginMethod
    fun status(call: PluginCall) {
        val res = JSObject()
        res.put("stage", NativeVulkanBridge.STAGE)
        res.put("activeEngine", "canvas2d")
        res.put("fallback", "canvas2d")
        res.put("rendererReady", false)
        res.put("nativeLoaded", NativeVulkanBridge.isLibraryLoaded)
        res.put("abiVersion", NativeVulkanBridge.abiVersion)
        res.put("loadError", NativeVulkanBridge.loadError ?: "")
        call.resolve(res)
    }

    override fun handleOnDestroy() {
        probeExecutor.shutdown()
        super.handleOnDestroy()
    }

    private fun emergencyFallbackJson(t: Throwable): JSObject {
        val obj = JSObject()
        obj.put("abiVersion", NativeVulkanBridge.abiVersion)
        obj.put("stage", NativeVulkanBridge.STAGE)
        obj.put("nativeLoaded", NativeVulkanBridge.isLibraryLoaded)
        obj.put("vulkanLoaderAvailable", false)
        obj.put("supported", false)
        obj.put("avp2022Compliant", false)
        obj.put("blocklisted", false)
        obj.put("softwareGpu", false)
        obj.put("rendererReady", false)
        obj.put("activeEngine", "canvas2d")
        obj.put("fallback", "canvas2d")
        obj.put("reason", "plugin_exception")
        obj.put("loadError", "${t.javaClass.simpleName}: ${t.message ?: "unknown"}")
        obj.put("tierRecommended", 0)
        return obj
    }

    companion object {
        private const val TAG = "RefrigeracaoVulkan"
    }
}
