package app.refrigeracao.campo.simulador

import android.app.Activity
import android.util.Base64
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.annotation.Keep
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger

/** A PoC so pode ser montada numa Activity de pe: o pedido de abrir chega depois, por outra thread. */
internal fun activityPodeReceberPoc(activity: Activity): Boolean =
    !activity.isFinishing && !activity.isDestroyed

/**
 * Plugin Capacitor da infraestrutura nativa Vulkan do simulador (V0.1 - Parte 3).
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

    /** PoC aberta, se houver. Lida e escrita apenas na thread de interface. */
    private var host: SimuladorSurfaceHost? = null

    /** Sobe a cada pedido de fechar: uma abertura que ainda esperava a sondagem desiste. */
    private val closeRequests = AtomicInteger()

    /** Abre a PoC 2D de laboratorio. Nao muda o motor do simulador, que segue no Canvas 2D. */
    @PluginMethod
    fun openPoc(call: PluginCall) = openNative(call, "tube", null, SimuladorSurfaceHost.POC_TITLE, null)

    /**
     * V0.2: desenha em Vulkan a cena montada pela interface a partir da BCCT (`scene` = RSC1 em base64).
     * `sceneLandscape` e o mesmo circuito arranjado para a tela deitada.
     */
    @PluginMethod
    fun openSimulator(call: PluginCall) {
        val scene = readScenes(call)
        if (scene == null) {
            call.resolve(pocResult(false, "invalid_scene"))
            return
        }
        val fullScreen = call.getObject("fullScreen")?.let { TelaEscala.ler(it) }
        if (fullScreen == null && call.getObject("fullScreen") != null) {
            call.resolve(pocResult(false, "invalid_scene"))
            return
        }
        openNative(call, "scene", scene, readTitle(call), fullScreen)
    }

    /**
     * V0.2 2A: troca a cena da tela ja aberta, sem recriar o motor. `reason` vazio = cena aceita;
     * senao, a anterior continua na tela.
     */
    @PluginMethod
    fun updateScene(call: PluginCall) {
        val scene = readScenes(call)
        if (scene == null) {
            call.resolve(pocResult(false, "invalid_scene"))
            return
        }
        val title = readTitle(call)
        val fullScreen = call.getObject("fullScreen")?.let { TelaEscala.ler(it) }
        activity.runOnUiThread {
            val current = host
            if (current == null) {
                call.resolve(pocResult(false, "not_open"))
            } else {
                val accepted = current.updateScene(scene.portrait, scene.landscape, title, fullScreen)
                call.resolve(pocResult(true, if (accepted) "" else "invalid_scene"))
            }
        }
    }

    /** V0.2 2B.3: cartao da peca tocada, com os textos ja prontos pela interface. */
    @PluginMethod
    fun showCard(call: PluginCall) {
        val card = readCard(call)
        if (card == null) {
            call.resolve(pocResult(false, "invalid_card"))
            return
        }
        activity.runOnUiThread {
            val current = host
            if (current == null) call.resolve(pocResult(false, "not_open"))
            else call.resolve(pocResult(true, if (current.showCard(card)) "" else "not_selected"))
        }
    }

    /** V0.2 2B.3: desenho de inspecao de uma peca (entra na vista ou atualiza a que esta aberta). */
    @PluginMethod
    fun openInspection(call: PluginCall) {
        val part = text(call.getString("part", ""), MAX_PART)
        val scene = readScenes(call)
        if (part.isEmpty() || scene == null) {
            call.resolve(pocResult(false, "invalid_scene"))
            return
        }
        val title = readTitle(call)
        activity.runOnUiThread {
            val current = host
            if (current == null) {
                call.resolve(pocResult(false, "not_open"))
            } else {
                val accepted = current.openInspection(part, scene.portrait, scene.landscape, title)
                call.resolve(pocResult(true, if (accepted) "" else "invalid_scene"))
            }
        }
    }

    private fun readCard(call: PluginCall): CartaoPeca? {
        val part = text(call.getString("part", ""), MAX_PART)
        val title = text(call.getString("title", ""), MAX_TITLE)
        val sections = call.getArray("sections") ?: return null
        if (part.isEmpty() || title.isEmpty()) return null
        val parsed = readSections(sections) ?: return null
        val details = call.getArray("details")?.let { readSections(it) ?: return null } ?: emptyList()
        val view = call.getObject("view")?.let {
            val label = text(it.optString("label"), MAX_TITLE)
            if (label.isEmpty()) null else OutraVista(label, text(it.optString("title"), MAX_TITLE))
        }
        return CartaoPeca(
            part, title, text(call.getString("subtitle", ""), MAX_TITLE),
            text(call.getString("alert", ""), MAX_CARD_TEXT), call.getBoolean("critical", false) ?: false,
            parsed, text(call.getString("footer", ""), MAX_CARD_TEXT), call.getBoolean("canInspect", false) ?: false,
            details, view, call.getObject("summary")?.let(::readSummary)
        )
    }

    private fun readSummary(json: JSObject): ResumoCartao {
        fun fluid(key: String) = json.optJSONObject(key)?.let {
            val name = text(it.optString("text"), MAX_TITLE)
            if (name.isEmpty()) null else FluidoCartao(name, TelaEscala.corHex(it.optString("color")) ?: 0xFFCBD5E1.toInt())
        }
        return ResumoCartao(fluid("before"), fluid("after"), text(json.optString("text"), MAX_CARD_TEXT))
    }

    private fun readSections(sections: JSArray): List<SecaoCartao>? {
        if (sections.length() > MAX_SECTIONS) return null
        val parsed = ArrayList<SecaoCartao>(sections.length())
        for (i in 0 until sections.length()) {
            val section = sections.optJSONObject(i) ?: return null
            val origin = section.optJSONObject("origin")?.let {
                Origem(text(it.optString("label"), MAX_TITLE), text(it.optString("color"), MAX_COLOR))
            }
            parsed.add(SecaoCartao(
                text(section.optString("label"), MAX_TITLE), text(section.optString("text"), MAX_CARD_TEXT), origin,
                text(section.optString("source"), MAX_SOURCE), text(section.optString("note"), MAX_SOURCE)))
        }
        return parsed
    }

    private fun text(value: String?, limit: Int): String = (value ?: "").take(limit)

    private fun readScenes(call: PluginCall): SceneBytes? {
        val portrait = decodeScene(call.getString("scene", "")) ?: return null
        val landscape = call.getString("sceneLandscape", "")
        if (landscape.isNullOrEmpty()) return SceneBytes(portrait, null)
        return SceneBytes(portrait, decodeScene(landscape) ?: return null)
    }

    private fun readTitle(call: PluginCall): String =
        (call.getString("title", "") ?: "").take(MAX_TITLE).ifBlank { "Simulador em Vulkan (Lab)" }

    private fun decodeScene(encoded: String?): ByteArray? {
        if (encoded == null || encoded.length !in 1..MAX_SCENE_BASE64) return null
        return try {
            Base64.decode(encoded, Base64.DEFAULT)
        } catch (_: IllegalArgumentException) {
            null
        }
    }

    /** A cena de retrato e, quando a interface a manda, a de paisagem. */
    private class SceneBytes(val portrait: ByteArray, val landscape: ByteArray?)

    private fun openNative(
        call: PluginCall, shader: String, scene: SceneBytes?, title: String, fullScreen: TelaEscala?
    ) {
        val appContext = context.applicationContext
        val request = closeRequests.get()
        try {
            probeExecutor.execute {
                try {
                    val caps = NativeVulkanBridge.queryCapabilities(appContext, false)
                    if (!caps.optBoolean("pocAvailable", false)) {
                        call.resolve(pocResult(false, caps.optString("reason", "unsupported")))
                        return@execute
                    }
                    val vertex = appContext.assets.open("shaders/$shader.vert.spv").use { it.readBytes() }
                    val fragment = appContext.assets.open("shaders/$shader.frag.spv").use { it.readBytes() }
                    val images = fullScreen?.let { ImagensEscala.carregar(appContext.assets, it.atlas) }
                    if (fullScreen != null && images == null) {
                        call.resolve(pocResult(false, "images_unavailable"))
                        return@execute
                    }
                    activity.runOnUiThread {
                        try {
                            if (request != closeRequests.get()) call.resolve(pocResult(false, "cancelled"))
                            else openOnUiThread(call, vertex, fragment, scene, title, fullScreen, images)
                        } finally {
                            images?.soltar()  // o motor ja ficou com o conteudo
                        }
                    }
                } catch (t: Throwable) {
                    Log.e(TAG, "Falha ao abrir a tela nativa", t)
                    call.resolve(pocResult(false, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}"))
                }
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Executor indisponivel ao abrir a tela nativa", t)
            call.resolve(pocResult(false, "plugin_exception"))
        }
    }

    private fun openOnUiThread(
        call: PluginCall,
        vertex: ByteArray,
        fragment: ByteArray,
        scene: SceneBytes?,
        title: String,
        fullScreen: TelaEscala?,
        images: ImagensEscala.Dados?
    ) {
        if (host != null) {
            call.resolve(pocResult(true, "already_open"))
            return
        }
        val componentActivity = activity as? ComponentActivity
        if (componentActivity == null || !activityPodeReceberPoc(componentActivity)) {
            call.resolve(pocResult(false, "activity_unavailable"))
            return
        }
        try {
            val created = SimuladorSurfaceHost(componentActivity, object : SimuladorSurfaceHost.Listener {
                override fun onReady() = emit("ready", "")
                override fun onRecovering() = emit("recovering", "")
                override fun onRecovered() = emit("recovered", "")
                override fun onFallback(reason: String) = emit("fallbackActivated", reason)
                override fun onClosed() {
                    host = null
                    emit("closed", "")
                }
                override fun onMetrics(metrics: JSObject) = notifyListeners("metrics", metrics)
                override fun onSelected(part: String, view: Boolean) = emit("selected", "", part, view)
                override fun onInspect(part: String) = emit("inspect", "", part)
                override fun onInspectionClosed() = emit("inspectClosed", "")
                override fun onChoice(menu: String, option: String) {
                    notifyListeners("event", JSObject().put("type", "choice").put("reason", "")
                        .put("menu", menu).put("option", option))
                }
            }, scene?.portrait, title, scene?.landscape, fullScreen)
            // Guardado antes de abrir: uma falha durante a abertura ja passa por onClosed.
            host = created
            if (created.open(vertex, fragment, images)) {
                call.resolve(pocResult(true, ""))
            } else {
                host = null
                val busy = NativeVulkanBridge.nativePocBusy()  // o motor anterior ainda esta terminando
                call.resolve(pocResult(false, if (busy) "engine_busy" else "engine_creation_failed"))
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Falha ao montar a tela da PoC 2D", t)
            host?.close()
            host = null
            call.resolve(pocResult(false, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}"))
        }
    }

    @PluginMethod
    fun closePoc(call: PluginCall) {
        closeRequests.incrementAndGet()
        activity.runOnUiThread {
            host?.close()
            call.resolve(pocResult(false, ""))
        }
    }

    @PluginMethod
    fun setPaused(call: PluginCall) {
        val paused = call.getBoolean("paused", false) ?: false
        activity.runOnUiThread {
            host?.setPaused(paused)
            call.resolve(pocResult(host != null, ""))
        }
    }

    /** Liga ou desliga as medidas de CPU, GPU, apresentacao e fluidez. */
    @PluginMethod
    fun setDiagnostics(call: PluginCall) {
        val enabled = call.getBoolean("enabled", false) ?: false
        activity.runOnUiThread {
            host?.setDiagnostics(enabled)
            call.resolve(pocResult(host != null, ""))
        }
    }

    /** Teste da recuperacao. O release nem compila a simulacao, e responde "unavailable". */
    @PluginMethod
    fun simulateDeviceLost(call: PluginCall) {
        activity.runOnUiThread {
            val accepted = host?.simulateDeviceLost() ?: false
            call.resolve(pocResult(host != null, if (accepted) "" else "unavailable"))
        }
    }

    override fun handleOnPause() {
        super.handleOnPause()
        host?.setResumed(false)
    }

    override fun handleOnResume() {
        super.handleOnResume()
        host?.setResumed(true)
    }

    private fun emit(type: String, reason: String, part: String = "", view: Boolean = false) {
        notifyListeners("event", JSObject().put("type", type).put("reason", reason).put("part", part).put("view", view))
    }

    private fun pocResult(open: Boolean, reason: String): JSObject =
        JSObject().put("open", open).put("reason", reason)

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
        closeRequests.incrementAndGet()
        activity.runOnUiThread { host?.close() }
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
        // Folga sobre o maior caso de uma cena dentro dos limites de cena.hpp (perto de 1 MB em base64).
        private const val MAX_SCENE_BASE64 = 2 * 1024 * 1024
        private const val MAX_TITLE = 120
        private const val MAX_PART = 64
        private const val MAX_SECTIONS = 24
        private const val MAX_SOURCE = 240
        private const val MAX_COLOR = 9
        private const val MAX_CARD_TEXT = 2000
    }
}
