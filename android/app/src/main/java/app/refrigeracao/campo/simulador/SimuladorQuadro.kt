package app.refrigeracao.campo.simulador

import android.content.ComponentCallbacks2
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Outline
import android.graphics.Rect
import android.graphics.SurfaceTexture
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.MessageQueue
import android.os.ParcelFileDescriptor
import android.os.PowerManager
import android.util.Log
import android.view.Surface
import android.view.TextureView
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.view.ViewTreeObserver
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.lifecycle.Lifecycle

/**
 * O simulador em Vulkan dentro da pagina: uma TextureView por cima da WebView, so sobre o quadro que a interface mede,
 * e recortada nas barras. Nao consome toques: eles chegam a pagina, que os devolve como gestos ([tocar], [transformar]).
 * Anda junto com a rolagem pela propria WebView, sem esperar o JavaScript. Todos os metodos rodam na thread de interface.
 */
class SimuladorQuadro(
    private val activity: ComponentActivity,
    private val pagina: View,
    private val listener: Listener,
    private val cena: ByteArray,
    private var tela: TelaEscala
) : TextureView.SurfaceTextureListener, ComponentCallbacks2 {

    interface Listener {
        fun onReady()
        fun onFailed(reason: String)
    }

    private var handle = 0L
    private var camada: FrameLayout? = null
    private var vista: TextureView? = null
    private var superficie: Surface? = null
    private var pedido: PosicaoQuadro? = null
    private var lugar: LugarDoQuadro? = null
    private var cobertoEnviado = -1
    private var tamanhoEnviado = 0 to 0
    private var pronto = false
    private var recuperando = false
    private var appAtivo = false
    private var desenhando: Boolean? = null
    private var eventos: ParcelFileDescriptor? = null
    private var termico: PowerManager.OnThermalStatusChangedListener? = null
    private val handler = Handler(Looper.getMainLooper())
    private val camera = FloatArray(3)
    private val vigia = Runnable { if (handle != 0L) falhar(if (recuperando) "recovery_timeout" else "open_timeout") }
    private val rolou = ViewTreeObserver.OnScrollChangedListener { arrumar() }

    fun open(vertex: ByteArray, fragment: ByteArray, imagens: ImagensEscala.Dados, posicao: PosicaoQuadro): Boolean {
        val grupo = pagina.parent as? ViewGroup ?: return false
        val cache = activity.cacheDir.resolve("vk_scene_pipeline_${versaoDoApp()}.bin").absolutePath
        val depuracao = activity.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        handle = NativeVulkanBridge.nativePocCreate(
            vertex, fragment, cache, depuracao, cena, null, imagens.imagens, DiarioAbertura.caminho())
        if (handle == 0L) return false
        if (!ouvirMotor()) {
            NativeVulkanBridge.nativePocDestroy(handle)
            handle = 0L
            return false
        }
        appAtivo = activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)
        ajustar(tela)
        val textura = TextureView(activity).apply {
            isOpaque = true
            surfaceTextureListener = this@SimuladorQuadro
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            // Cantos arredondados como os da caixa da pagina.
            val raio = 14 * resources.displayMetrics.density
            outlineProvider = object : ViewOutlineProvider() {
                override fun getOutline(view: View, outline: Outline) = outline.setRoundRect(0, 0, view.width, view.height, raio)
            }
            clipToOutline = true
        }
        val folha = FrameLayout(activity).apply {
            clipBounds = Rect()  // nada aparece antes da primeira medida
            addView(textura, FrameLayout.LayoutParams(1, 1))
        }
        grupo.addView(folha, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        camada = folha
        vista = textura
        pedido = posicao
        pagina.viewTreeObserver.addOnScrollChangedListener(rolou)
        activity.registerComponentCallbacks(this)
        ouvirCalor()
        DiarioAbertura.passo("quadro montado; esperando a superfície")
        arrumar()
        return true
    }

    fun mover(posicao: PosicaoQuadro) {
        pedido = posicao
        arrumar()
    }

    /** Cenario ou montagem novos com o quadro aberto. */
    fun updateScene(bytes: ByteArray, nova: TelaEscala): Boolean {
        if (handle == 0L || !NativeVulkanBridge.nativePocUpdateScene(handle, bytes, null)) return false
        ajustar(nova)
        return true
    }

    fun ritmo(pausado: Boolean, passo: Float) {
        if (handle == 0L) return
        NativeVulkanBridge.nativePocSetPace(handle, passo)
        NativeVulkanBridge.nativePocSetPaused(handle, pausado)
    }

    /** Gestos em px CSS do quadro. */
    fun tocar(x: Float, y: Float) {
        if (handle != 0L) NativeVulkanBridge.nativePocTap(handle, x * escala(), y * escala())
    }

    fun transformar(dx: Float, dy: Float, fator: Float, x: Float, y: Float) {
        if (handle == 0L || floatArrayOf(dx, dy, fator, x, y).any { !it.isFinite() } || fator <= 0f) return
        val k = escala()
        NativeVulkanBridge.nativePocTransform(handle, dx * k, dy * k, fator, x * k, y * k)
    }

    fun inteiro() {
        if (handle == 0L) return
        NativeVulkanBridge.nativePocClearSelection(handle)
        NativeVulkanBridge.nativePocResetView(handle)
    }

    fun escolher(parte: String) {
        if (handle != 0L) NativeVulkanBridge.nativePocSelectPart(handle, parte)
    }

    /** Peca escolhida (vazio = nenhuma) e o zoom do ultimo quadro. */
    fun estado(): Pair<String, Float> {
        if (handle == 0L) return "" to 1f
        val zoom = if (NativeVulkanBridge.nativePocCamera(handle, camera)) camera[0] else 1f
        return NativeVulkanBridge.nativePocSelection(handle) to zoom
    }

    fun setResumed(ativo: Boolean) {
        appAtivo = ativo
        arrumar()
    }

    fun close() {
        if (handle == 0L) return
        DiarioAbertura.passo(DiarioAbertura.FECHOU)
        soltar()
    }

    private fun escala(): Float {
        val p = pedido ?: return 1f
        return if (p.larguraDaPagina > 0f) pagina.width / p.larguraDaPagina else 1f
    }

    private fun ajustar(nova: TelaEscala) {
        tela = nova
        NativeVulkanBridge.nativePocSetMechanism(handle, nova.velocidade, true, true)
        val r = nova.regulador?.let { RegulagemPressao(it) }
        // Sem pressostatos na cena, o motor recebe os contatos fechados.
        if (r == null) NativeVulkanBridge.nativePocSetPressure(handle, 0f, 0f, 0f, false, false)
        else NativeVulkanBridge.nativePocSetPressure(handle, r.pressao, r.desarme, r.diferencial, r.kp5Aberto, r.acbAberto)
    }

    /** Poe a camada sobre o quadro e recorta o que as barras cobrem; fora da tela, o motor para de desenhar. */
    private fun arrumar() {
        val folha = camada ?: return
        val textura = vista ?: return
        val p = pedido ?: return
        val novo = LayoutQuadro.calcular(p, pagina.width, pagina.scrollX, pagina.scrollY)
        val recorte = novo?.recorte
        if (novo != null) {
            val medidas = textura.layoutParams
            if (medidas.width != novo.largura || medidas.height != novo.altura) {
                textura.layoutParams = FrameLayout.LayoutParams(novo.largura, novo.altura)
            }
            textura.translationX = (pagina.left + novo.esquerda).toFloat()
            textura.translationY = (pagina.top + novo.topo).toFloat()
            enviarArea(novo)
        }
        folha.clipBounds = if (recorte == null) Rect() else Rect(pagina.left + recorte.esquerda, pagina.top + recorte.topo,
            pagina.left + recorte.direita, pagina.top + recorte.baixo)
        desenhar(appAtivo && recorte != null)
    }

    /** O cartao da peca cobre o pe do quadro: o motor enquadra no que sobra. */
    private fun enviarArea(l: LugarDoQuadro) {
        val tamanho = l.largura to l.altura
        if (handle == 0L || (tamanho == tamanhoEnviado && l.cobertoPx == cobertoEnviado)) return
        tamanhoEnviado = tamanho
        cobertoEnviado = l.cobertoPx
        NativeVulkanBridge.nativePocSetViewportInsets(handle, l.largura, l.altura, 0, 0, 0, l.cobertoPx)
    }

    private fun desenhar(sim: Boolean) {
        if (handle == 0L || desenhando == sim) return
        desenhando = sim
        NativeVulkanBridge.nativePocSetResumed(handle, sim)
        if (sim) vista?.invalidate()
        vigiar()
    }

    /** O vigia so conta com o quadro na tela: fora dela o motor nao desenha, e esperar nao e falha. */
    private fun vigiar() {
        handler.removeCallbacks(vigia)
        if (desenhando != true) return
        if (!pronto) handler.postDelayed(vigia, ABERTURA_MS)
        else if (recuperando) handler.postDelayed(vigia, VIGIA_MS)
    }

    override fun onSurfaceTextureAvailable(textura: SurfaceTexture, largura: Int, altura: Int) {
        if (handle == 0L) return
        DiarioAbertura.passo("superfície do quadro: $largura x $altura")
        textura.setDefaultBufferSize(largura, altura)
        val nova = Surface(textura)
        superficie = nova
        if (!NativeVulkanBridge.nativePocSurfaceChanged(handle, nova, largura, altura)) {
            handler.post { falhar("surface_attach_failed") }
        }
    }

    override fun onSurfaceTextureSizeChanged(textura: SurfaceTexture, largura: Int, altura: Int) {
        val atual = superficie ?: return
        if (handle == 0L) return
        textura.setDefaultBufferSize(largura, altura)
        NativeVulkanBridge.nativePocSurfaceChanged(handle, atual, largura, altura)
    }

    override fun onSurfaceTextureDestroyed(textura: SurfaceTexture): Boolean {
        if (handle != 0L) NativeVulkanBridge.nativePocSurfaceDestroyed(handle)
        superficie?.release()
        superficie = null
        return true
    }

    override fun onSurfaceTextureUpdated(textura: SurfaceTexture) = Unit

    private fun ouvirMotor(): Boolean {
        val fd = NativeVulkanBridge.nativePocEventFd(handle)
        if (fd < 0) return false
        val descritor = ParcelFileDescriptor.adoptFd(fd)
        eventos = descritor
        Looper.getMainLooper().queue.addOnFileDescriptorEventListener(
            descritor.fileDescriptor, MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT
        ) { _, _ ->
            if (handle == 0L) return@addOnFileDescriptorEventListener 0
            mudou(NativeVulkanBridge.nativePocTakeState(handle))
            if (handle != 0L) MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT else 0
        }
        return true
    }

    private fun mudou(estado: Int) {
        when (estado) {
            RECUPERANDO -> {
                recuperando = true
                vigiar()
            }
            RODANDO, PAUSADO -> {
                handler.removeCallbacks(vigia)
                recuperando = false
                if (!pronto) {
                    pronto = true
                    DiarioAbertura.passo(DiarioAbertura.ABRIU)
                    listener.onReady()
                }
            }
            FALHOU -> falhar(NativeVulkanBridge.nativePocFailureReason(handle).ifEmpty { "render_failed" })
        }
    }

    private fun falhar(motivo: String) {
        if (handle == 0L) return
        Log.w(TAG, "Quadro em Vulkan encerrado, fica o Canvas 2D: $motivo")
        DiarioAbertura.passo("${DiarioAbertura.FALHOU}: $motivo")
        soltar()
        listener.onFailed(motivo)
    }

    private fun soltar() {
        handler.removeCallbacks(vigia)
        eventos?.let {
            Looper.getMainLooper().queue.removeOnFileDescriptorEventListener(it.fileDescriptor)
            it.close()
        }
        eventos = null
        val calor = termico
        termico = null
        if (calor != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            activity.getSystemService(PowerManager::class.java)?.removeThermalStatusListener(calor)
        }
        pagina.viewTreeObserver.removeOnScrollChangedListener(rolou)
        activity.unregisterComponentCallbacks(this)
        // Retirar a camada chama onSurfaceTextureDestroyed: o motor solta a superficie antes de terminar.
        camada?.let { (it.parent as? ViewGroup)?.removeView(it) }
        camada = null
        vista = null
        val velho = handle
        handle = 0L
        superficie?.release()
        superficie = null
        if (velho != 0L) NativeVulkanBridge.nativePocDestroy(velho)
    }

    private fun ouvirCalor() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val novo = PowerManager.OnThermalStatusChangedListener { situacao ->
            if (handle != 0L) NativeVulkanBridge.nativePocSetThermalStatus(handle, situacao)
        }
        activity.getSystemService(PowerManager::class.java)?.addThermalStatusListener(activity.mainExecutor, novo)
        termico = novo
    }

    override fun onTrimMemory(level: Int) {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    override fun onConfigurationChanged(newConfig: Configuration) = Unit

    @Deprecated("Deprecated in Java")
    override fun onLowMemory() {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    private fun versaoDoApp(): String = try {
        activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "0"
    } catch (_: Exception) {
        "0"
    }.replace(Regex("[^A-Za-z0-9._-]"), "_")

    private companion object {
        const val TAG = "RefrigeracaoVulkan"
        const val VIGIA_MS = 6000L
        const val ABERTURA_MS = 30000L
        // EngineState em engine.hpp.
        const val RODANDO = 1
        const val PAUSADO = 2
        const val FALHOU = 3
        const val RECUPERANDO = 4
    }
}
