package app.refrigeracao.campo.simulador

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.util.Log
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.annotation.Keep
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.WebViewListener
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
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

    /** O Vulkan dentro da pagina, se houver (so um motor por vez: a tela cheia o fecha antes de abrir). */
    private var quadro: SimuladorQuadro? = null
    private val pedidosDeQuadro = AtomicInteger()

    override fun load() {
        super.load()
        // A pagina recarregada (atualizacao das telas) nao sabe do quadro: ele sai junto.
        bridge.addWebViewListener(object : WebViewListener() {
            override fun onPageStarted(webView: WebView?) = fecharQuadroAgora()
        })
    }

    private fun fecharQuadroAgora() {
        pedidosDeQuadro.incrementAndGet()
        activity.runOnUiThread {
            quadro?.close()
            quadro = null
        }
    }

    /** Abre a PoC 2D de laboratorio. Nao muda o motor do simulador, que segue no Canvas 2D. */
    @PluginMethod
    fun openPoc(call: PluginCall) {
        if (host == null) DiarioAbertura.iniciar(context.applicationContext, "laboratório")
        openNative(call, "tube", null, SimuladorSurfaceHost.POC_TITLE, null)
    }

    /**
     * V0.2: desenha em Vulkan a cena montada pela interface a partir da BCCT (`scene` = RSC1 em base64).
     * `sceneLandscape` e o mesmo circuito arranjado para a tela deitada.
     */
    @PluginMethod
    fun openSimulator(call: PluginCall) {
        // Toque repetido com a tela aberta: o diario em curso continua.
        if (host == null) DiarioAbertura.iniciar(context.applicationContext, "simulador")
        val scene = readScenes(call)
        if (scene == null) {
            recusar(call, "invalid_scene")
            return
        }
        val fullScreen = call.getObject("fullScreen")?.let { TelaEscala.ler(it) }
        if (fullScreen == null && call.getObject("fullScreen") != null) {
            recusar(call, "invalid_full_screen")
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
        fecharQuadroAgora()
        try {
            DiarioAbertura.passo("cena recebida")
            probeExecutor.execute {
                try {
                    esperarMotorLivre()
                    val caps = NativeVulkanBridge.queryCapabilities(appContext, false)
                    if (!caps.optBoolean("pocAvailable", false)) {
                        recusar(call, caps.optString("reason", "unsupported"))
                        return@execute
                    }
                    DiarioAbertura.passo("placa de vídeo aceita: ${caps.optString("deviceName")} ${caps.optString("driverVersion")}")
                    val vertex = appContext.assets.open("shaders/$shader.vert.spv").use { it.readBytes() }
                    val fragment = appContext.assets.open("shaders/$shader.frag.spv").use { it.readBytes() }
                    DiarioAbertura.passo("programa de desenho lido (${fragment.size / 1024} kB); lendo as imagens")
                    val images = fullScreen?.let { ImagensEscala.carregar(appContext.assets, it.atlas) }
                    if (fullScreen != null && images == null) {
                        recusar(call, "images_unavailable")
                        return@execute
                    }
                    DiarioAbertura.passo("imagens lidas; montando a tela")
                    activity.runOnUiThread {
                        try {
                            if (request != closeRequests.get()) recusar(call, "cancelled")
                            else openOnUiThread(call, vertex, fragment, scene, title, fullScreen, images)
                        } finally {
                            images?.soltar()  // o motor ja ficou com o conteudo
                        }
                    }
                } catch (t: Throwable) {
                    Log.e(TAG, "Falha ao abrir a tela nativa", t)
                    DiarioAbertura.passo(DiarioAbertura.resumoDoErro(t))
                    recusar(call, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}")
                }
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Executor indisponivel ao abrir a tela nativa", t)
            recusar(call, "plugin_exception")
        }
    }

    /** O motor anterior termina em segundo plano; abrir antes disso seria recusado. So na thread de sondagem. */
    private fun esperarMotorLivre() {
        // A thread de interface fecha o quadro primeiro.
        val fechado = CountDownLatch(1)
        activity.runOnUiThread { fechado.countDown() }
        fechado.await(1, TimeUnit.SECONDS)
        var espera = 0
        while (host == null && NativeVulkanBridge.isLibraryLoaded && NativeVulkanBridge.nativePocBusy() && espera < 60) {
            Thread.sleep(50)
            espera++
        }
    }

    private fun recusar(call: PluginCall, motivo: String) {
        DiarioAbertura.passo("${DiarioAbertura.FALHOU}: $motivo")
        call.resolve(pocResult(false, motivo))
    }

    /** O texto da ultima abertura, para a pessoa copiar, e como ela terminou. */
    @PluginMethod
    fun openingReport(call: PluginCall) {
        val appContext = context.applicationContext
        val aberta = host != null
        try {
            probeExecutor.execute {
                val ultima = DiarioAbertura.ultima(appContext)
                val placa = try {
                    val c = NativeVulkanBridge.queryCapabilities(appContext, false)
                    "Placa: ${c.optString("deviceName")} · driver ${c.optString("driverVersion")} · ${c.optString("reason")}"
                } catch (t: Throwable) {
                    "Placa: consulta falhou (${t.javaClass.simpleName})"
                }
                call.resolve(JSObject()
                    .put("status", if (aberta) "abriu" else DiarioAbertura.situacao(ultima))
                    .put("text", DiarioAbertura.relatorio(appContext, placa)))
            }
        } catch (t: Throwable) {
            call.reject("diario_indisponivel")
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
            recusar(call, "activity_unavailable")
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
                recusar(call, if (busy) "engine_busy" else "engine_creation_failed")
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Falha ao montar a tela da PoC 2D", t)
            DiarioAbertura.passo(DiarioAbertura.resumoDoErro(t))
            host?.close()
            host = null
            recusar(call, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}")
        }
    }

    /**
     * O simulador dentro da pagina, sobre o quadro que a interface mede. Recebe a mesma cena em escala da tela cheia
     * (`scene` e `fullScreen`) e a posicao do quadro.
     */
    @PluginMethod
    fun quadroAbrir(call: PluginCall) {
        val cena = decodeScene(call.getString("scene", ""))
        val tela = call.getObject("fullScreen")?.let { TelaEscala.ler(it) }
        val posicao = lerPosicao(call.getObject("position"))
        if (cena == null || tela == null || posicao == null) {
            call.resolve(pocResult(false, "invalid_scene"))
            return
        }
        fecharQuadroAgora()
        val pedido = pedidosDeQuadro.get()
        val appContext = context.applicationContext
        DiarioAbertura.iniciar(appContext, "quadro")
        probeExecutor.execute {
            try {
                esperarMotorLivre()
                val caps = NativeVulkanBridge.queryCapabilities(appContext, false)
                if (!caps.optBoolean("pocAvailable", false)) {
                    recusar(call, caps.optString("reason", "unsupported"))
                    return@execute
                }
                val vertex = appContext.assets.open("shaders/scene.vert.spv").use { it.readBytes() }
                val fragment = appContext.assets.open("shaders/scene.frag.spv").use { it.readBytes() }
                val imagens = ImagensEscala.carregar(appContext.assets, tela.atlas)
                if (imagens == null) {
                    recusar(call, "images_unavailable")
                    return@execute
                }
                activity.runOnUiThread {
                    try {
                        abrirQuadro(call, pedido, vertex, fragment, cena, tela, imagens, posicao)
                    } finally {
                        imagens.soltar()  // o motor ja ficou com o conteudo
                    }
                }
            } catch (t: Throwable) {
                Log.e(TAG, "Falha ao abrir o quadro em Vulkan", t)
                DiarioAbertura.passo(DiarioAbertura.resumoDoErro(t))
                recusar(call, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}")
            }
        }
    }

    private fun abrirQuadro(call: PluginCall, pedido: Int, vertex: ByteArray, fragment: ByteArray, cena: ByteArray,
        tela: TelaEscala, imagens: ImagensEscala.Dados, posicao: PosicaoQuadro) {
        val componentActivity = activity as? ComponentActivity
        if (pedido != pedidosDeQuadro.get()) return recusar(call, "cancelled")
        if (host != null) return recusar(call, "fullscreen_open")
        if (componentActivity == null || !activityPodeReceberPoc(componentActivity)) return recusar(call, "activity_unavailable")
        var novo: SimuladorQuadro? = null
        try {
            novo = SimuladorQuadro(componentActivity, bridge.webView, object : SimuladorQuadro.Listener {
                override fun onReady() = emit("quadroPronto", "")
                override fun onFailed(reason: String) {
                    if (quadro === novo) quadro = null
                    emit("quadroFalhou", reason)
                }
            }, cena, tela)
            quadro = novo
            if (novo.open(vertex, fragment, imagens, posicao)) {
                call.resolve(pocResult(true, ""))
            } else {
                quadro = null
                recusar(call, "engine_creation_failed")
            }
        } catch (t: Throwable) {
            Log.e(TAG, "Falha ao montar o quadro em Vulkan", t)
            DiarioAbertura.passo(DiarioAbertura.resumoDoErro(t))
            quadro?.close()
            quadro = null
            recusar(call, "${t.javaClass.simpleName}: ${t.message ?: "unknown"}")
        }
    }

    @PluginMethod
    fun quadroPosicao(call: PluginCall) {
        val posicao = lerPosicao(call.getObject("position"))
        activity.runOnUiThread {
            if (posicao != null) quadro?.mover(posicao)
            call.resolve(pocResult(quadro != null, ""))
        }
    }

    @PluginMethod
    fun quadroCena(call: PluginCall) {
        val cena = decodeScene(call.getString("scene", ""))
        val tela = call.getObject("fullScreen")?.let { TelaEscala.ler(it) }
        activity.runOnUiThread {
            val aceita = cena != null && tela != null && quadro?.updateScene(cena, tela) == true
            call.resolve(pocResult(quadro != null, if (aceita) "" else "invalid_scene"))
        }
    }

    @PluginMethod
    fun quadroRitmo(call: PluginCall) {
        val pausado = call.getBoolean("paused", false) ?: false
        val passo = call.getFloat("pace", 1f) ?: 1f
        activity.runOnUiThread {
            quadro?.ritmo(pausado, passo)
            call.resolve(pocResult(quadro != null, ""))
        }
    }

    /**
     * Gesto feito na pagina, em px CSS do quadro. Depois de um toque ou de uma escolha, responde com a peca e o zoom
     * quando o motor ja os aplicou.
     */
    @PluginMethod
    fun quadroGesto(call: PluginCall) {
        val tipo = call.getString("type", "") ?: ""
        fun numero(chave: String, padrao: Float) = call.getFloat(chave, padrao) ?: padrao
        val x = numero("x", 0f); val y = numero("y", 0f)
        val dx = numero("dx", 0f); val dy = numero("dy", 0f); val fator = numero("factor", 1f)
        val parte = text(call.getString("part", ""), MAX_PART)
        activity.runOnUiThread {
            val atual = quadro
            when (tipo) {
                "tap" -> atual?.tocar(x, y)
                "move" -> atual?.transformar(dx, dy, fator, x, y)
                "reset" -> atual?.inteiro()
                "select" -> if (parte.isNotEmpty()) atual?.escolher(parte)
            }
            fun responder() {
                val (escolhida, zoom) = quadro?.estado() ?: ("" to 1f)
                call.resolve(JSObject().put("open", quadro != null).put("part", escolhida).put("zoom", zoom.toDouble()))
            }
            if (tipo == "move") responder()
            else Handler(Looper.getMainLooper()).postDelayed({ responder() }, ESPERA_GESTO_MS)
        }
    }

    @PluginMethod
    fun quadroFechar(call: PluginCall) {
        fecharQuadroAgora()
        call.resolve(pocResult(false, ""))
    }

    private fun lerPosicao(json: JSObject?): PosicaoQuadro? {
        if (json == null) return null
        fun numero(chave: String) = json.optDouble(chave, Double.NaN).toFloat()
        return PosicaoQuadro(numero("x"), numero("y"), numero("width"), numero("height"), numero("clipTop"),
            numero("clipBottom"), numero("cover"), numero("viewportWidth"), json.optBoolean("visible", false))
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
        quadro?.setResumed(false)
    }

    override fun handleOnResume() {
        super.handleOnResume()
        host?.setResumed(true)
        quadro?.setResumed(true)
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
                    // Este APK sabe desenhar dentro da pagina (a parte web pode ser mais nova que o APK).
                    call.resolve(caps.put("quadroVersao", VERSAO_QUADRO))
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
        pedidosDeQuadro.incrementAndGet()
        activity.runOnUiThread {
            host?.close()
            quadro?.close()
            quadro = null
        }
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
        private const val VERSAO_QUADRO = 1
        private const val ESPERA_GESTO_MS = 80L
        private const val MAX_TITLE = 120
        private const val MAX_PART = 64
        private const val MAX_SECTIONS = 24
        private const val MAX_SOURCE = 240
        private const val MAX_COLOR = 9
        private const val MAX_CARD_TEXT = 2000
    }
}
