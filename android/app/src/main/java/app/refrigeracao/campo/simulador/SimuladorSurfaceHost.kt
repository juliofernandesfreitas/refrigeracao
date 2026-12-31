package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.ComponentCallbacks2
import android.content.pm.ActivityInfo
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.MessageQueue
import android.os.ParcelFileDescriptor
import android.os.PowerManager
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import com.getcapacitor.JSObject
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * Tela nativa (PoC 2D ou simulador em Vulkan): um SurfaceView opaco por cima da WebView, com botao de fechar, medidas opcionais e gestos
 * tratados aqui (sem passar pelo JavaScript).
 *
 * O motor avisa quando o estado muda; nada aqui consulta o motor periodicamente, salvo com "Medidas" ligado.
 * Todos os metodos rodam na thread de interface, e nenhum espera a GPU alem do limite de nativePocSurfaceDestroyed.
 */
class SimuladorSurfaceHost(
    private val activity: ComponentActivity,
    private val listener: Listener,
    /** Cena do simulador (RSC1); nula na PoC de dados sinteticos. */
    private val scene: ByteArray? = null,
    private var title: String = POC_TITLE,
    /** A mesma cena arranjada para a tela deitada. */
    private val sceneLandscape: ByteArray? = null,
    /** Circuito em escala, com controles proprios: deitado, ou nas duas posicoes se vier com o arranjo em pe; nulo no simulador sem escala. */
    private val escala: TelaEscala? = null
) : SurfaceHolder.Callback, ComponentCallbacks2 {

    interface Listener {
        fun onReady()
        fun onRecovering()
        fun onRecovered()
        fun onFallback(reason: String)
        fun onClosed()
        fun onMetrics(metrics: JSObject)
        /** Peca tocada (identificador do modelo tecnico): a interface responde com [showCard]. */
        fun onSelected(part: String, view: Boolean)
        /** Pedido de inspecao da peca: a interface responde com [openInspection]. */
        fun onInspect(part: String)
        fun onInspectionClosed()
        /** Escolha num menu da tela em escala: a interface responde com [updateScene]. */
        fun onChoice(menu: String, option: String)
    }

    private var handle = 0L
    private var overlay: FrameLayout? = null
    private var preparando: TextView? = null
    // Posicoes dos dedos, reaproveitadas a cada evento: nada e alocado durante o gesto.
    private val dedosX = FloatArray(MAX_DEDOS)
    private val dedosY = FloatArray(MAX_DEDOS)
    private var areaEnviada: Reserva? = null
    private var areaLargura = 0
    private var areaAltura = 0
    private var hud: TextView? = null
    private var surfaceView: SurfaceView? = null
    private var botaoVoltar: Button? = null
    private var cartao: View? = null
    private var cartaoDados: CartaoPeca? = null
    // Peca em inspecao e o titulo dessa vista; nulos no circuito.
    private var inspecao: String? = null
    private var tituloInspecao = ""
    // Vista em camadas aberta (nula no circuito e na inspecao de peca) e os controles dela.
    private var vista: VistaReferencia.Vista? = null
    private var controlesVista: View? = null
    private var linhaVista: LinearLayout? = null
    private var botaoVista: Button? = null
    private var botaoPausa: Button? = null
    private var botaoSetas: Button? = null
    private var rotuloAjuste: TextView? = null
    private var barraAjuste: SeekBar? = null
    private var pausada = false
    private var comSetas = true
    /** Cresce a cada pedido de vista e a cada saida: uma carga atrasada e descartada. */
    private var pedidoVista = 0
    private var toqueX = 0f
    private var toqueY = 0f
    private var gestos: GestosCircuito? = null
    // Tela em escala: os controles, a faixa do sistema, e o que restaurar ao fechar.
    private var controlesEscala: ControlesEscala? = null
    /** A ultima que a interface mandou, com os dois arranjos. */
    private var telaEscala = escala
    private var emPe = false
    /** O que o cartao cobre embaixo, com a tela em pe. */
    private var alturaDoCartao = 0
    private var sistema = Reserva(0, 0, 0, 0)
    /** "Ver detalhes" tocado: o cartao da peca abre inteiro. */
    private var cartaoCompleto = false
    private var escolhida = ""
    /** Zoom e o ponto do desenho (m) no meio da area livre. */
    private val camera = FloatArray(3)
    private var perto = false
    private var pertoAntesDoToque = false
    private var orientacaoAntes: Int? = null
    private var barrasAntes = false
    private val lerDeslize = Runnable { confirmarDeslize() }
    private val lerDuplo = Runnable { confirmarDuplo() }
    private val pedirCartao = Runnable { if (escolhida.isNotEmpty()) listener.onSelected(escolhida, false) }
    private val venceToque = Runnable { gestos?.vencerToque() }
    private var ready = false
    private var attached = false
    private var recovering = false
    private var resumed = false
    private var diagnostics = false
    private var sentHz = 0f
    private var thermalStatus = 0
    private var events: ParcelFileDescriptor? = null
    private var thermalListener: PowerManager.OnThermalStatusChangedListener? = null
    private val handler = Handler(Looper.getMainLooper())
    private val metricsBuffer: ByteBuffer = ByteBuffer.allocateDirect(PocMetrics.BUFFER_BYTES).order(ByteOrder.nativeOrder())

    // Voltar do Android: primeiro o cartao, depois a inspecao, por fim a tela.
    private val backCallback = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            when {
                controlesEscala?.fecharLista() == true -> Unit
                controlesEscala?.fecharAjustes() == true -> Unit
                controlesEscala?.mostrarBotoes() == true -> Unit
                escala != null && (escolhida.isNotEmpty() || perto || controlesEscala?.comFaixa == true) -> verInteiro()
                cartao != null -> dispensarCartao()
                inspecao != null -> sairDaInspecao()
                else -> close()
            }
        }
    }

    private val metricsTick = object : Runnable {
        override fun run() {
            if (handle == 0L) return
            publishMetrics()
            handler.postDelayed(this, METRICS_PERIOD_MS)
        }
    }

    /** Armado so ao abrir e ao recuperar: se a GPU nao responder, o app volta ao Canvas 2D sem esperar por ela. */
    private val watchdog = Runnable {
        if (handle != 0L) fail(if (recovering) "recovery_timeout" else "open_timeout")
    }

    /** `imagens`: as do circuito em escala, ja carregadas; o motor fica com o conteudo. */
    fun open(vertex: ByteArray, fragment: ByteArray, imagens: ImagensEscala.Dados? = null): Boolean {
        val name = if (scene == null) "vk_pipeline" else "vk_scene_pipeline"
        val cache = activity.cacheDir.resolve("${name}_${appVersion()}.bin").absolutePath
        val debuggable = activity.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        handle = NativeVulkanBridge.nativePocCreate(
            vertex, fragment, cache, debuggable, scene, sceneLandscape, imagens?.imagens ?: 0L,
            DiarioAbertura.caminho()
        )
        if (handle == 0L) return false
        DiarioAbertura.passo("motor criado; montando os botões")
        if (!listenToEngine()) {
            NativeVulkanBridge.nativePocDestroy(handle)
            handle = 0L
            return false
        }
        // O pedido de abrir chega depois, por outra thread: o app pode ja estar em segundo plano.
        setResumed(activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED))
        if (escala != null) prepararTela()
        buildViews(debuggable)
        controlesEscala?.iniciar()
        activity.onBackPressedDispatcher.addCallback(activity, backCallback)
        activity.registerComponentCallbacks(this)
        listenToThermal()
        DiarioAbertura.passo("botões prontos; esperando a superfície")
        return true
    }

    fun close() {
        if (handle == 0L) return
        DiarioAbertura.passo(DiarioAbertura.FECHOU)
        release()
        listener.onClosed()
    }

    /**
     * V0.2 2A: cena nova com a tela aberta. O motor troca so o desenho; camera, gestos, pausa e medidas continuam.
     * `false` = nada mudou (tela fechada, PoC ou bytes recusados).
     */
    fun updateScene(portrait: ByteArray, landscape: ByteArray?, newTitle: String, nova: TelaEscala? = null): Boolean {
        if (handle == 0L || scene == null) return false
        if (!NativeVulkanBridge.nativePocUpdateScene(handle, portrait, landscape)) return false
        if (newTitle != title) {
            title = newTitle
            // Com as medidas ligadas, o titulo novo entra na proxima leitura, sem apaga-las.
            if (!diagnostics) hud?.text = tituloAtual()
            surfaceView?.contentDescription = descricao()
        }
        nova?.let {
            telaEscala = it
            orientarTela()
            controlesEscala?.atualizar(it.paraTela(emPe))
        }
        // O texto do cartao aberto depende do cenario e da montagem.
        if (escala != null) cartaoDados?.let { listener.onSelected(it.parte, false) }
        return true
    }

    /** V0.2 2B.3: mostra o cartao se a peca ainda e a escolhida (a resposta da interface pode chegar tarde). */
    fun showCard(dados: CartaoPeca): Boolean {
        if (handle == 0L || scene == null || dados.parte != NativeVulkanBridge.nativePocSelection(handle)) return false
        montarCartao(dados)
        return true
    }

    /** V0.2 2B.3: entra na inspecao da peca, ou atualiza o desenho dela. `false` = nada mudou. */
    fun openInspection(part: String, portrait: ByteArray, landscape: ByteArray?, newTitle: String): Boolean {
        if (handle == 0L || scene == null || part.isEmpty()) return false
        if (!NativeVulkanBridge.nativePocOpenDetail(handle, portrait, landscape)) return false
        if (part != inspecao) fecharCartao()
        inspecao = part
        tituloInspecao = newTitle
        botaoVoltar?.visibility = View.VISIBLE
        if (!diagnostics) hud?.text = newTitle
        surfaceView?.contentDescription = descricao()
        return true
    }

    private fun sairDaInspecao() {
        if (handle == 0L || inspecao == null) return
        NativeVulkanBridge.nativePocCloseDetail(handle)
        fecharCartao()
        inspecao = null
        pedidoVista++
        vista = null
        if (pausada) alternarPausa()
        controlesVista?.visibility = View.GONE
        botaoVoltar?.visibility = View.GONE
        if (!diagnostics) hud?.text = title
        surfaceView?.contentDescription = descricao()
        listener.onInspectionClosed()
    }

    /** 2B.4-B: abre (ou troca) a vista em camadas. A carga das imagens corre fora da thread de interface. */
    private fun abrirVista(pedida: VistaReferencia.Vista, titulo: String) {
        if (handle == 0L || scene == null) return
        val pedido = ++pedidoVista
        val assets = activity.applicationContext.assets
        Thread {
            val dados = VistaReferencia.carregar(assets, pedida)
            handler.post { if (pedido == pedidoVista && handle != 0L) mostrarVista(pedida, titulo, dados) }
        }.start()
    }

    private fun mostrarVista(pedida: VistaReferencia.Vista, titulo: String, dados: VistaReferencia.Dados?) {
        if (dados == null || !NativeVulkanBridge.nativePocOpenView(handle, dados.manifesto, dados.cor, dados.ids)) {
            Log.w(TAG, "Vista ${pedida.arquivo} recusada: fica o que estava na tela")
            return
        }
        fecharCartao()
        vista = pedida
        inspecao = pedida.arquivo
        tituloInspecao = titulo
        if (pausada) alternarPausa()
        comSetas = true
        botaoVoltar?.visibility = View.VISIBLE
        controlesVista?.visibility = View.VISIBLE
        val conjunto = pedida == VistaReferencia.Vista.CONJUNTO
        botaoVista?.text = if (conjunto) "Ver mecanismo" else "Ver conjunto"
        botaoPausa?.visibility = if (conjunto) View.GONE else View.VISIBLE
        botaoSetas?.visibility = if (conjunto) View.VISIBLE else View.GONE
        botaoSetas?.text = "Ocultar setas"
        rotuloAjuste?.text = "${pedida.ajuste}: opacidade"
        barraAjuste?.apply {
            contentDescription = "${pedida.ajuste}: opacidade"
            progress = pedida.opacidade
        }
        NativeVulkanBridge.nativePocSetLayerOpacity(handle, VistaReferencia.PAPEL_AJUSTAVEL, pedida.opacidade / 100f)
        NativeVulkanBridge.nativePocSetLayerOpacity(handle, VistaReferencia.PAPEL_ESCOAMENTO, 1f)
        if (!diagnostics) hud?.text = titulo
        surfaceView?.contentDescription = descricao()
    }

    private fun alternarPausa() {
        pausada = !pausada
        setPaused(pausada)
        botaoPausa?.text = if (pausada) "Continuar" else "Pausar"
    }

    private fun montarControlesVista(botao: (String, Button.() -> Unit) -> Button): View {
        val trocar = botao("Ver mecanismo") {
            val outra = if (vista == VistaReferencia.Vista.CONJUNTO) VistaReferencia.Vista.MECANISMO
                        else VistaReferencia.Vista.CONJUNTO
            abrirVista(outra, tituloInspecao)
        }
        val pausa = botao("Pausar") { alternarPausa() }
        val setas = botao("Ocultar setas") {
            comSetas = !comSetas
            text = if (comSetas) "Ocultar setas" else "Mostrar setas"
            if (handle != 0L) {
                NativeVulkanBridge.nativePocSetLayerOpacity(
                    handle, VistaReferencia.PAPEL_ESCOAMENTO, if (comSetas) 1f else 0f)
            }
        }
        val rotulo = TextView(activity).apply {
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            gravity = Gravity.CENTER_HORIZONTAL
        }
        val barra = SeekBar(activity).apply {
            max = 100
            minimumHeight = dp(48)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(bar: SeekBar?, progresso: Int, doUsuario: Boolean) {
                    if (!doUsuario || handle == 0L) return
                    NativeVulkanBridge.nativePocSetLayerOpacity(handle, VistaReferencia.PAPEL_AJUSTAVEL, progresso / 100f)
                }
                override fun onStartTrackingTouch(bar: SeekBar?) = Unit
                override fun onStopTrackingTouch(bar: SeekBar?) = Unit
            })
        }
        botaoVista = trocar
        botaoPausa = pausa
        botaoSetas = setas
        rotuloAjuste = rotulo
        barraAjuste = barra
        return LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(0x99000000.toInt())
            addView(LinearLayout(activity).apply {
                linhaVista = this
                gravity = Gravity.CENTER_HORIZONTAL
                addView(trocar)
                addView(pausa)
                addView(setas)
            })
            addView(rotulo)
            addView(barra, LinearLayout.LayoutParams(dp(220), wrap()))
            visibility = View.GONE
        }
    }

    private fun tituloAtual(): String = if (inspecao == null) title else tituloInspecao

    /** Fim da janela do duplo toque: a peca escolhida, se houver, ganha o cartao. */
    private fun confirmarEscolha() {
        if (handle == 0L || scene == null) return
        val parte = NativeVulkanBridge.nativePocSelection(handle)
        if (parte != cartaoDados?.parte) fecharCartao()
        if (escala != null) {
            escolhida = parte
            controlesEscala?.fecharAjustes()  // o cartao ocupa o lugar deles
            // Toque no tubo: a camera fica onde estava e a faixa mostra o ponto.
            if (parte.isEmpty() && controlesEscala?.mostrarPonto() == true) perto = pertoAntesDoToque
            else controlesEscala?.fecharEstados()
            atualizarEscala()
        }
        if (parte.isNotEmpty()) listener.onSelected(parte, vista != null)
    }

    /** O motor ja aplicou o deslize: os controles seguem a peca nova, e o cartao so continua se estava aberto. */
    private fun confirmarDeslize() {
        if (handle == 0L || escala == null || inspecao != null) return
        val parte = NativeVulkanBridge.nativePocSelection(handle)
        if (parte == escolhida) return  // virou inercia, ou ja estava no inteiro
        val comCartao = cartao != null
        escolhida = parte
        perto = false
        fecharCartao()
        atualizarEscala()
        if (comCartao && parte.isNotEmpty()) listener.onSelected(parte, false)
    }

    /** O motor ja decidiu o que os dois toques fizeram: peca escolhida, ponto no tubo ou circuito inteiro. */
    private fun confirmarDuplo() {
        if (handle == 0L || escala == null) return
        val parte = NativeVulkanBridge.nativePocSelection(handle)
        val noTubo = parte.isEmpty() && controlesEscala?.mostrarPonto() == true
        if (!noTubo) controlesEscala?.fecharEstados()
        if (parte != cartaoDados?.parte) fecharCartao()
        escolhida = parte
        perto = noTubo
        if (parte.isNotEmpty()) controlesEscala?.fecharAjustes()
        atualizarEscala()
        if (parte.isNotEmpty() && cartao == null) listener.onSelected(parte, false)
    }

    /** Peca tocada na barra: o mesmo que tocar nela no desenho. */
    private fun irParaPeca(id: String) {
        if (handle == 0L) return
        controlesEscala?.fecharLista()
        controlesEscala?.fecharEstados()
        if (id != cartaoDados?.parte) fecharCartao()
        NativeVulkanBridge.nativePocSelectPart(handle, id)
        escolhida = id
        perto = false
        atualizarEscala()
        // O motor aplica a escolha no proximo quadro; o cartao so vale para a peca escolhida.
        handler.removeCallbacks(pedirCartao)
        handler.postDelayed(pedirCartao, ESPERA_DESLIZE_MS)
    }

    /** "x" ou voltar: no circuito a moldura sai junto; na inspecao so o cartao. */
    private fun dispensarCartao() {
        fecharCartao()
        if (escala != null) return atualizarEscala()  // a peca continua de perto
        if (handle != 0L && inspecao == null) NativeVulkanBridge.nativePocClearSelection(handle)
    }

    private fun fecharCartao() {
        cartao?.let { (it.parent as? ViewGroup)?.removeView(it) }
        cartao = null
        cartaoDados = null
        alturaDoCartao = 0
    }

    private fun montarCartao(dados: CartaoPeca) {
        val root = overlay ?: return
        val area = areaEnviada ?: return
        if (dados.parte != cartaoDados?.parte) cartaoCompleto = false
        fecharCartao()
        val quadro = if (escala != null) quadroEmEscala()
                     else LayoutSimulador.cartao(areaLargura, areaAltura, area, toqueX, toqueY)
        fun texto(conteudo: String, cor: Int, tamanho: Float, negrito: Boolean = false) = TextView(activity).apply {
            text = conteudo
            setTextColor(cor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, tamanho)
            if (negrito) setTypeface(typeface, Typeface.BOLD)
        }

        if (escala != null && dados.resumo != null && !cartaoCompleto) {
            colocarCartao(root, quadro, dados, CartaoCurto(activity, dados, dados.resumo, quadro.alturaMaxima - dp(16),
                controlesEscala?.regulador(dados.parte), ::dispensarCartao) {
                cartaoCompleto = true
                montarCartao(dados)
            })
            return
        }

        val painel = object : LinearLayout(activity) {
            override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
                val limite = minOf(quadro.alturaMaxima - dp(16), MeasureSpec.getSize(heightMeasureSpec))
                super.onMeasure(widthMeasureSpec, MeasureSpec.makeMeasureSpec(maxOf(limite, 0), MeasureSpec.AT_MOST))
            }
        }.apply {
            orientation = LinearLayout.VERTICAL
            isClickable = true  // o toque no cartao nao passa para o desenho
            setPadding(dp(14), dp(8), dp(8), dp(10))
            background = GradientDrawable().apply {
                setColor(0xF2101826.toInt())
                cornerRadius = dp(14).toFloat()
                setStroke(dp(1), if (dados.alerta.isEmpty()) 0x6638BDF8 else corDoAlerta(dados.critico))
            }
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        }

        val topo = LinearLayout(activity).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(texto(dados.titulo, Color.WHITE, 17f, true), LinearLayout.LayoutParams(0, wrap(), 1f))
            addView(Button(activity).apply {
                text = "×"
                contentDescription = "Fechar cartão"
                minWidth = dp(48)
                minimumWidth = dp(48)
                setOnClickListener { dispensarCartao() }
            }, LinearLayout.LayoutParams(wrap(), wrap()))
        }
        val corpo = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, dp(6), 0)
            if (dados.alerta.isNotEmpty()) addView(texto(dados.alerta, corDoAlerta(dados.critico), 14f, true))
            if (dados.subtitulo.isNotEmpty()) addView(texto(dados.subtitulo, 0xFFCBD5E1.toInt(), 13f))
            fun secao(destino: LinearLayout, secao: SecaoCartao) {
                if (secao.rotulo.isNotEmpty()) {
                    destino.addView(texto(secao.rotulo, 0xFF7DD3FC.toInt(), 13f, true).apply { setPadding(0, dp(8), 0, 0) })
                }
                // A classificacao vai por extenso; a cor so reforca.
                secao.origem?.let { origem ->
                    val cor = corDaOrigem(origem.cor)
                    destino.addView(texto(origem.nome, cor, 11f, true).apply {
                        setPadding(dp(6), dp(1), dp(6), dp(1))
                        background = GradientDrawable().apply {
                            setColor((cor and 0x00FFFFFF) or 0x26000000)
                            cornerRadius = dp(6).toFloat()
                            setStroke(dp(1), cor)
                        }
                    }, LinearLayout.LayoutParams(wrap(), wrap()).apply { topMargin = dp(6) })
                }
                destino.addView(texto(secao.texto, Color.WHITE, 14f))
                if (secao.nota.isNotEmpty()) destino.addView(texto(secao.nota, 0xFFC4B5FD.toInt(), 12f))
                if (secao.fonte.isNotEmpty()) destino.addView(texto("Fonte: ${secao.fonte}", 0xFF94A3B8.toInt(), 11f))
            }
            for (item in dados.secoes) secao(this, item)
            if (dados.detalhes.isNotEmpty()) {
                val tecnico = LinearLayout(activity).apply {
                    orientation = LinearLayout.VERTICAL
                    visibility = View.GONE
                    for (item in dados.detalhes) secao(this, item)
                }
                addView(Button(activity).apply {
                    text = "Aprofundar"
                    isAllCaps = false
                    minHeight = dp(48)
                    setOnClickListener {
                        val abrir = tecnico.visibility != View.VISIBLE
                        tecnico.visibility = if (abrir) View.VISIBLE else View.GONE
                        text = if (abrir) "Resumir" else "Aprofundar"
                    }
                }, LinearLayout.LayoutParams(wrap(), wrap()))
                addView(tecnico)
            }
        }
        painel.addView(topo, LinearLayout.LayoutParams(match(), wrap()))
        // Com peso, o texto longo rola e o rodape e o botao continuam a vista.
        painel.addView(ScrollView(activity).apply { addView(corpo) }, LinearLayout.LayoutParams(match(), wrap(), 1f))
        painel.addView(texto(dados.rodape, 0xFF94A3B8.toInt(), 11f).apply { setPadding(0, dp(6), 0, 0) })
        if (dados.podeInspecionar && inspecao == null) {
            painel.addView(Button(activity).apply {
                text = "Inspecionar"
                isAllCaps = false
                minHeight = dp(48)
                setOnClickListener { listener.onInspect(dados.parte) }
            }, LinearLayout.LayoutParams(match(), wrap()))
        }

        dados.outraVista?.let { outra ->
            if (inspecao == null) {
                painel.addView(Button(activity).apply {
                    text = outra.rotulo
                    isAllCaps = false
                    minHeight = dp(48)
                    setOnClickListener { abrirVista(VistaReferencia.Vista.CONJUNTO, outra.titulo) }
                }, LinearLayout.LayoutParams(match(), wrap()))
            }
        }

        colocarCartao(root, quadro, dados, painel)
    }

    /** No circuito em escala: abaixo dos botoes de cima e acima do que houver embaixo. */
    private fun quadroEmEscala() = LayoutSimulador.cartaoEmEscala(areaLargura, areaAltura, sistema, dp(50), controlesEscala?.embaixo ?: 0)

    private fun colocarCartao(root: FrameLayout, quadro: QuadroCartao, dados: CartaoPeca, painel: View) {
        val moldura = FrameLayout(activity).apply {
            setPadding(dp(8), dp(8), dp(8), dp(8))
            addView(painel, FrameLayout.LayoutParams(match(), wrap()))
        }
        val vertical = if (quadro.emCima) Gravity.TOP else Gravity.BOTTOM
        val horizontal = if (quadro.aEsquerda) Gravity.LEFT else Gravity.RIGHT
        root.addView(moldura, FrameLayout.LayoutParams(quadro.largura, wrap(), vertical or horizontal).apply {
            setMargins(quadro.margens.esquerda, quadro.margens.topo, quadro.margens.direita, quadro.margens.baixo)
        })
        if (escala != null && emPe) {
            // Em pe o cartao vai embaixo, com a altura do texto: o motor enquadra a peca no que sobra em cima.
            moldura.measure(View.MeasureSpec.makeMeasureSpec(quadro.largura, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(quadro.alturaMaxima, View.MeasureSpec.AT_MOST))
            alturaDoCartao = moldura.measuredHeight
        }
        cartao = moldura
        cartaoDados = dados
        if (escala != null) atualizarEscala()
    }

    /** Peca, cartao ou camera mudaram: arruma os controles e diz ao motor o que o cartao cobre. */
    private fun atualizarEscala() {
        val controles = controlesEscala ?: return
        val coberto = if (emPe || cartao == null || areaLargura == 0) controles.aDireita else quadroEmEscala().largura
        controles.escolhida(escolhida, perto)
        if (areaLargura > 0) {
            enviarArea(sistema.copy(direita = sistema.direita + coberto, baixo = sistema.baixo + controles.embaixo + alturaDoCartao), areaLargura, areaAltura)
        }
    }

    private fun verInteiro() {
        controlesEscala?.fecharEstados()
        escolhida = ""
        perto = false
        fecharCartao()
        if (handle != 0L) {
            NativeVulkanBridge.nativePocClearSelection(handle)
            NativeVulkanBridge.nativePocResetView(handle)
        }
        atualizarEscala()
    }

    /** Pinca, arrasto ou duplo toque: a camera saiu do circuito inteiro. */
    private fun cameraMexida() {
        if (escala == null || perto) return
        perto = true
        atualizarEscala()
    }

    /** Com o arranjo em pe, a tela segue o giro do celular; sem ele, o circuito e largo e a tela deita. */
    private fun orientarTela() {
        val pedida = if (telaEscala?.emPe != null) ActivityInfo.SCREEN_ORIENTATION_SENSOR else ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        if (activity.requestedOrientation != pedida) activity.requestedOrientation = pedida
    }

    /** As barras do sistema saem enquanto o circuito em escala estiver aberto. */
    private fun prepararTela() {
        orientacaoAntes = activity.requestedOrientation
        orientarTela()
        val janela = activity.window
        barrasAntes = ViewCompat.getRootWindowInsets(janela.decorView)
            ?.isVisible(WindowInsetsCompat.Type.statusBars()) ?: true
        WindowInsetsControllerCompat(janela, janela.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun restaurarTela() {
        val antes = orientacaoAntes ?: return
        orientacaoAntes = null
        activity.requestedOrientation = antes
        val janela = activity.window
        if (barrasAntes) WindowInsetsControllerCompat(janela, janela.decorView).show(WindowInsetsCompat.Type.systemBars())
    }

    /** Le a camera do motor e diz quantos pixels vale um milimetro do desenho; 0 = ainda sem tela. */
    private fun pixelsPorMm(mapa: MapaEscala): Float {
        val area = areaEnviada
        if (handle == 0L || area == null || !NativeVulkanBridge.nativePocCamera(handle, camera)) return 0f
        val largura = (areaLargura - area.esquerda - area.direita).toFloat()
        val altura = (areaAltura - area.topo - area.baixo).toFloat()
        return minOf(largura / mapa.largura, altura / mapa.altura) * camera[0]
    }

    private fun criarControlesEscala(tela: TelaEscala) = ControlesEscala(activity, tela, emPe, object : ControlesEscala.Saida {
        override fun sair() = close()
        override fun escolher(menu: String, opcao: String) = listener.onChoice(menu, opcao)
        override fun circuitoInteiro() = verInteiro()
        override fun irParaPeca(id: String) = this@SimuladorSurfaceHost.irParaPeca(id)
        override fun medidas(ligadas: Boolean) {
            setDiagnostics(ligadas)
            hud?.visibility = if (ligadas) View.VISIBLE else View.GONE
        }
        override fun pausar(pausada: Boolean) = setPaused(pausada)
        override fun mecanismo(voltas: Float, gas: Boolean, oleo: Boolean) {
            if (handle != 0L) NativeVulkanBridge.nativePocSetMechanism(handle, voltas, gas, oleo)
        }
        override fun pressao(r: RegulagemPressao?) {
            if (handle == 0L) return
            // Sem pressostatos na cena, o motor recebe os contatos fechados.
            if (r == null) NativeVulkanBridge.nativePocSetPressure(handle, 0f, 0f, 0f, false, false)
            else NativeVulkanBridge.nativePocSetPressure(handle, r.pressao, r.desarme, r.diferencial, r.kp5Aberto, r.acbAberto)
        }
        override fun tubos(grossura: Float) {
            if (handle != 0L) NativeVulkanBridge.nativePocSetTubes(handle, grossura)
        }
        override fun mostrarEstado(mm: Float, seguir: Boolean) {
            if (handle == 0L) return
            escolhida = ""
            perto = true
            fecharCartao()
            handler.removeCallbacks(lerDeslize)
            NativeVulkanBridge.nativePocShowFlow(handle, mm / 1000f, seguir)
            atualizarEscala()
        }
        override fun areaVisivel(mapa: MapaEscala, area: RectF): Boolean {
            val k = pixelsPorMm(mapa)
            if (k <= 0f) return false
            val meiaLargura = (areaLargura - (areaEnviada?.let { it.esquerda + it.direita } ?: 0)) / 2f / k
            val meiaAltura = (areaAltura - (areaEnviada?.let { it.topo + it.baixo } ?: 0)) / 2f / k
            area.set(camera[1] * 1000 - meiaLargura, camera[2] * 1000 - meiaAltura, camera[1] * 1000 + meiaLargura, camera[2] * 1000 + meiaAltura)
            return true
        }
        override fun irPara(mapa: MapaEscala, x: Float, y: Float) {
            val k = pixelsPorMm(mapa)
            if (k <= 0f) return
            controlesEscala?.fecharLista()
            NativeVulkanBridge.nativePocTransform(handle, (camera[1] * 1000 - x) * k, (camera[2] * 1000 - y) * k, 1f, 0f, 0f)
            cameraMexida()
        }
        override fun soltarPonto() {
            if (handle != 0L) NativeVulkanBridge.nativePocShowFlow(handle, -1f, false)
        }
        override fun pontoMostrado() = if (handle == 0L) -1f else NativeVulkanBridge.nativePocFlowPosition(handle) * 1000f
        override fun ajustesAbertos() = fecharCartao()
        override fun areaMudou() {
            // A barra ou a faixa mudou: o cartao aberto acompanha (e ele mesmo arruma o resto).
            cartaoDados?.let { montarCartao(it) } ?: atualizarEscala()
        }
    })

    private fun corDoAlerta(critico: Boolean): Int = if (critico) 0xFFF87171.toInt() else 0xFFFBBF24.toInt()

    private fun corDaOrigem(cor: String): Int =
        try { Color.parseColor(cor) } catch (_: IllegalArgumentException) { 0xFFCBD5E1.toInt() }

    private fun descricao(): String =
        if (scene == null) "Circuito sintético de teste desenhado em Vulkan"
        else if (inspecao != null) "$tituloInspecao. Toque na peça para ver as informações."
        else "$title. Circuito frigorífico. Toque numa peça para ver as informações."

    fun setPaused(paused: Boolean) {
        if (handle != 0L) NativeVulkanBridge.nativePocSetPaused(handle, paused)
    }

    fun setResumed(resumed: Boolean) {
        this.resumed = resumed
        if (handle == 0L) return
        NativeVulkanBridge.nativePocSetResumed(handle, resumed)
        scheduleMetrics()
    }

    /** Liga as medidas (e a leitura de 1 em 1 s). Desligado, o motor nao mede nada. */
    fun setDiagnostics(enabled: Boolean) {
        if (handle == 0L) return
        diagnostics = enabled
        sentHz = displayHz()
        NativeVulkanBridge.nativePocSetDiagnostics(handle, enabled, sentHz)
        if (!enabled) hud?.text = tituloAtual()
        scheduleMetrics()
    }

    /** So na versao de depuracao. `false` = indisponivel. */
    fun simulateDeviceLost(): Boolean {
        if (handle == 0L) return false
        return try {
            NativeVulkanBridge.nativePocSimulateDeviceLost(handle)
            true
        } catch (_: UnsatisfiedLinkError) {
            false
        }
    }

    private fun scheduleMetrics() {
        handler.removeCallbacks(metricsTick)
        if (diagnostics && resumed) handler.postDelayed(metricsTick, METRICS_PERIOD_MS)
    }

    private fun listenToEngine(): Boolean {
        val fd = NativeVulkanBridge.nativePocEventFd(handle)
        if (fd < 0) return false
        val descriptor = ParcelFileDescriptor.adoptFd(fd)
        events = descriptor
        Looper.getMainLooper().queue.addOnFileDescriptorEventListener(
            descriptor.fileDescriptor,
            MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT
        ) { _, _ ->
            if (handle == 0L) return@addOnFileDescriptorEventListener 0
            onEngineState(NativeVulkanBridge.nativePocTakeState(handle))
            if (handle != 0L) MessageQueue.OnFileDescriptorEventListener.EVENT_INPUT else 0
        }
        return true
    }

    private fun onEngineState(state: Int) {
        when (state) {
            STATE_RECOVERING -> {
                recovering = true
                handler.removeCallbacks(watchdog)
                // O aviso pode chegar depois de a tela sumir: ai nao ha o que vigiar.
                if (attached) handler.postDelayed(watchdog, WATCHDOG_MS)
                listener.onRecovering()
            }
            STATE_RUNNING, STATE_PAUSED -> {
                handler.removeCallbacks(watchdog)
                if (!ready) {
                    ready = true
                    DiarioAbertura.passo(DiarioAbertura.ABRIU)
                    preparando?.let { (it.parent as? ViewGroup)?.removeView(it) }
                    preparando = null
                    listener.onReady()
                }
                if (recovering) {
                    recovering = false
                    listener.onRecovered()
                }
            }
            // Com tela, este pode ser um aviso antigo lido ja com a nova abertura em curso: o watchdog fica.
            STATE_IDLE -> if (!attached) handler.removeCallbacks(watchdog)
            STATE_FAILED -> fail(NativeVulkanBridge.nativePocFailureReason(handle).ifEmpty { "render_failed" })
        }
    }

    /** O Android avisa quando a pressao termica muda (e uma vez ao registrar); nao ha consulta periodica. */
    private fun listenToThermal() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val created = PowerManager.OnThermalStatusChangedListener { status ->
            thermalStatus = status
            if (handle != 0L) NativeVulkanBridge.nativePocSetThermalStatus(handle, status)
        }
        activity.getSystemService(PowerManager::class.java)?.addThermalStatusListener(activity.mainExecutor, created)
        thermalListener = created
    }

    private fun stopListening() {
        events?.let {
            Looper.getMainLooper().queue.removeOnFileDescriptorEventListener(it.fileDescriptor)
            it.close()
        }
        events = null
        val thermal = thermalListener
        thermalListener = null
        if (thermal != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            activity.getSystemService(PowerManager::class.java)?.removeThermalStatusListener(thermal)
        }
    }

    @Suppress("DEPRECATION")
    private fun displayHz(): Float {
        val display = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) activity.display else null
        return (display ?: activity.windowManager.defaultDisplay).refreshRate
    }

    private fun fail(reason: String) {
        Log.w(TAG, "PoC 2D encerrada, fica o Canvas 2D: $reason")
        DiarioAbertura.passo("${DiarioAbertura.FALHOU}: $reason")
        release()
        listener.onFallback(reason)
        listener.onClosed()
    }

    private fun release() {
        handler.removeCallbacks(metricsTick)
        handler.removeCallbacks(watchdog)
        stopListening()
        backCallback.remove()
        restaurarTela()
        activity.unregisterComponentCallbacks(this)
        // Retirar a tela chama surfaceDestroyed. O motor termina em segundo plano, com a sua referencia da janela.
        overlay?.let { (it.parent as? ViewGroup)?.removeView(it) }
        handler.removeCallbacks(venceToque)
        handler.removeCallbacks(lerDeslize)
        handler.removeCallbacks(lerDuplo)
        handler.removeCallbacks(pedirCartao)
        overlay = null
        preparando = null
        cartao = null
        cartaoDados = null
        inspecao = null
        botaoVoltar = null
        pedidoVista++
        vista = null
        controlesVista = null
        linhaVista = null
        botaoVista = null
        botaoPausa = null
        botaoSetas = null
        rotuloAjuste = null
        barraAjuste = null
        pausada = false
        gestos = null
        controlesEscala = null
        escolhida = ""
        perto = false
        hud = null
        surfaceView = null
        areaEnviada = null
        val old = handle
        handle = 0L
        if (old != 0L) NativeVulkanBridge.nativePocDestroy(old)
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun buildViews(debuggable: Boolean) {
        val root = FrameLayout(activity).apply {
            setBackgroundColor(Color.BLACK)
            isClickable = true
        }
        val surface = SurfaceView(activity).apply {
            holder.addCallback(this@SimuladorSurfaceHost)
            contentDescription = descricao()
        }
        attachGestures(surface)

        val label = TextView(activity).apply {
            setTextColor(Color.WHITE)
            setBackgroundColor(0x99000000.toInt())
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
            setPadding(dp(10), dp(6), dp(10), dp(6))
            text = title
        }
        fun botao(texto: String, aoTocar: Button.() -> Unit) = Button(activity).apply {
            text = texto
            isAllCaps = false
            minHeight = dp(48)
            setOnClickListener { aoTocar() }
        }
        val voltar = botao("Voltar ao circuito") { sairDaInspecao() }.apply { visibility = View.GONE }
        botaoVoltar = voltar
        val daVista = montarControlesVista { texto, acao -> botao(texto, acao) }
        controlesVista = daVista
        val principais = LinearLayout(activity).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            addView(botao("Fechar") { close() })
            addView(botao("Centralizar") {
                if (handle != 0L) NativeVulkanBridge.nativePocResetView(handle)
            })
            addView(botao("Medidas") {
                setDiagnostics(!diagnostics)
                text = if (diagnostics) "Ocultar medidas" else "Medidas"
            })
        }
        val buttons = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            addView(daVista, LinearLayout.LayoutParams(wrap(), wrap()))
            addView(voltar, LinearLayout.LayoutParams(wrap(), wrap()))
            addView(principais)
            if (debuggable) addView(botao("Simular perda da GPU") { simulateDeviceLost() })
        }

        val controls = object : FrameLayout(activity) {
            override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
                if (escala == null) arrumar(
                    this, label, principais, buttons,
                    MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec)
                )
                super.onMeasure(widthMeasureSpec, heightMeasureSpec)
            }

            override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
                super.onLayout(changed, left, top, right, bottom)
                informarAreaLivre(this, label, buttons)
            }
        }
        controls.addView(
            label,
            FrameLayout.LayoutParams(wrap(), wrap(), Gravity.TOP or Gravity.START).apply {
                setMargins(dp(8), if (escala == null) dp(8) else dp(54), 0, 0)
            }
        )
        if (escala == null) {
            controls.addView(buttons, FrameLayout.LayoutParams(wrap(), wrap()))
        } else {
            label.visibility = View.GONE  // so com as medidas ligadas
            emPe = escala.emPe != null && activity.resources.configuration.orientation == Configuration.ORIENTATION_PORTRAIT
            controlesEscala = criarControlesEscala(escala.paraTela(emPe)).also {
                controls.addView(it.raiz, FrameLayout.LayoutParams(match(), match()))
            }
        }
        root.addView(surface, FrameLayout.LayoutParams(match(), match()))
        val aviso = TextView(activity).apply {
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            gravity = Gravity.CENTER
            text = "Preparando o simulador…\nNa primeira vez depois de atualizar, demora mais."
        }
        root.addView(aviso, FrameLayout.LayoutParams(wrap(), wrap(), Gravity.CENTER))
        preparando = aviso
        root.addView(controls, FrameLayout.LayoutParams(match(), match()))

        // REV-04: controles fora da barra de status, da navegacao e do recorte da camera.
        ViewCompat.setOnApplyWindowInsetsListener(controls) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        activity.findViewById<ViewGroup>(android.R.id.content).addView(root, ViewGroup.LayoutParams(match(), match()))
        ViewCompat.requestApplyInsets(controls)
        overlay = root
        hud = label
        surfaceView = surface
    }

    /** Em pe ou deitada: antes de medir os controles, para o giro nao precisar de uma segunda passada. */
    private fun arrumar(
        controls: View, label: TextView, principais: LinearLayout, buttons: LinearLayout, largura: Int, altura: Int
    ) {
        if (largura <= 0 || altura <= 0) return
        val deitado = LayoutSimulador.deitado(largura, altura)
        val direcao = if (deitado) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        if (principais.orientation != direcao) principais.orientation = direcao
        linhaVista?.let { if (it.orientation != direcao) it.orientation = direcao }
        (label.layoutParams as FrameLayout.LayoutParams).width = if (deitado) {
            // Largura fixa: as medidas quebram a linha na coluna, sem empurrar o circuito a cada leitura.
            val coluna = LayoutSimulador.larguraLateral(largura, altura, dp(160), dp(280))
            maxOf(coluna - controls.paddingLeft - dp(8), dp(120))
        } else {
            wrap()
        }
        (buttons.layoutParams as FrameLayout.LayoutParams).apply {
            gravity = if (deitado) Gravity.END or Gravity.CENTER_VERTICAL else Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
            setMargins(0, 0, if (deitado) dp(8) else 0, if (deitado) 0 else dp(16))
        }
    }

    /** Diz ao motor o que os controles e as barras cobrem; so quando muda. */
    private fun informarAreaLivre(controls: View, label: View, buttons: View) {
        val largura = controls.width
        val altura = controls.height
        if (handle == 0L || largura <= 0 || altura <= 0) return
        if (escala != null) {
            // Os controles ficam por cima do desenho, nas margens dele: so o sistema e o cartao ocupam lugar.
            val nova = Reserva(controls.paddingLeft, controls.paddingTop, controls.paddingRight, controls.paddingBottom)
            if (nova == sistema && largura == areaLargura && altura == areaAltura && areaEnviada != null) return
            sistema = nova
            enviarArea(nova, largura, altura)
            val agora = telaEscala?.emPe != null && LayoutSimulador.emPe(largura, altura)
            if (agora != emPe) return girou(agora)
            handler.post { cartaoDados?.let { montarCartao(it) } ?: atualizarEscala() }
            return
        }
        val area = LayoutSimulador.reserva(
            largura, altura,
            Reserva(controls.paddingLeft, controls.paddingTop, controls.paddingRight, controls.paddingBottom),
            label.right, label.bottom, buttons.left, buttons.top, dp(8)
        )
        if (!enviarArea(area, largura, altura)) return
        // Girou ou a area mudou com um cartao aberto: ele acompanha, fora do leiaute em curso.
        cartaoDados?.let { dados -> handler.post { if (cartaoDados === dados) montarCartao(dados) } }
    }

    /** O motor troca de cena com a tela; aqui os controles trocam de lugar e o desenho recomeca do circuito inteiro. */
    private fun girou(agora: Boolean) {
        emPe = agora
        handler.post {
            val tela = telaEscala ?: return@post
            if (handle == 0L) return@post
            controlesEscala?.girar(tela.paraTela(emPe), emPe)
            verInteiro()
        }
    }

    /** `false` = o motor ja tem esta area. */
    private fun enviarArea(area: Reserva, largura: Int, altura: Int): Boolean {
        if (handle == 0L || (area == areaEnviada && largura == areaLargura && altura == areaAltura)) return false
        areaEnviada = area
        areaLargura = largura
        areaAltura = altura
        NativeVulkanBridge.nativePocSetViewportInsets(
            handle, largura, altura, area.esquerda, area.topo, area.direita, area.baixo
        )
        return true
    }

    /** Le os dedos na tela, menos o que esta saindo (`fora`). */
    private fun lerDedos(event: MotionEvent, fora: Int): Int {
        var n = 0
        for (i in 0 until event.pointerCount) {
            if (i == fora || n == MAX_DEDOS) continue
            dedosX[n] = event.getX(i)
            dedosY[n] = event.getY(i)
            n++
        }
        return n
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun attachGestures(surface: SurfaceView) {
        val config = ViewConfiguration.get(activity)
        val gestos = GestosCircuito(
            GestosCircuito.Limites(
                folgaToque = config.scaledTouchSlop.toFloat(),
                folgaDuplo = config.scaledDoubleTapSlop.toFloat(),
                tempoToqueMs = ViewConfiguration.getDoubleTapTimeout().toLong(),
                velocidadeMinima = config.scaledMinimumFlingVelocity.toFloat(),
                velocidadeMaxima = config.scaledMaximumFlingVelocity.toFloat(),
                envergaduraMinima = dp(16).toFloat(),
                deslizeMinimo = dp(48).toFloat()
            ),
            object : GestosCircuito.Saida {
                override fun parar() {
                    if (handle != 0L) NativeVulkanBridge.nativePocStopMotion(handle)
                }
                override fun transformar(dx: Float, dy: Float, fator: Float, x: Float, y: Float) {
                    if (handle != 0L) NativeVulkanBridge.nativePocTransform(handle, dx, dy, fator, x, y)
                    cameraMexida()
                }
                override fun lancar(vx: Float, vy: Float) {
                    if (handle != 0L) NativeVulkanBridge.nativePocFling(handle, vx, vy)
                }
                override fun deslizar(passo: Int, vx: Float, vy: Float) {
                    if (handle == 0L) return
                    val estados = controlesEscala?.takeIf { it.comEstados }
                    if (estados != null) return if (passo == 0) verInteiro() else estados.etapaVizinha(passo)
                    NativeVulkanBridge.nativePocSwipe(handle, passo, vx, vy)
                    if (escala == null) return
                    controlesEscala?.fecharLista()
                    handler.removeCallbacks(lerDeslize)
                    handler.postDelayed(lerDeslize, ESPERA_DESLIZE_MS)
                }
                override fun duploToque(x: Float, y: Float) {
                    if (handle == 0L) return
                    NativeVulkanBridge.nativePocDoubleTap(handle, x, y)
                    if (escala == null) return
                    handler.removeCallbacks(lerDuplo)
                    handler.postDelayed(lerDuplo, ESPERA_DESLIZE_MS)
                }
                override fun tocar(x: Float, y: Float) {
                    if (handle == 0L || scene == null) return
                    // A faixa nao fecha aqui: mudar a area agora deslocaria o desenho debaixo do toque.
                    controlesEscala?.fecharLista()
                    pertoAntesDoToque = perto || escolhida.isNotEmpty()
                    perto = false  // o toque escolhe uma peca ou volta ao inteiro
                    toqueX = x
                    toqueY = y
                    NativeVulkanBridge.nativePocTap(handle, x, y)
                    handler.removeCallbacks(venceToque)
                    // Pouco depois da janela do duplo toque, para o segundo toque sempre chegar antes.
                    handler.postDelayed(venceToque, ViewConfiguration.getDoubleTapTimeout() + FOLGA_CONFIRMAR_MS)
                }
                override fun confirmarToque() = confirmarEscolha()
            }
        )
        this.gestos = gestos
        surface.setOnTouchListener { view, event ->
            val t = event.eventTime
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    view.requestUnbufferedDispatch(event)  // cada toque chega na hora, sem esperar o quadro
                    gestos.baixar(event.x, event.y, t)
                }
                MotionEvent.ACTION_POINTER_DOWN -> gestos.mudarDedos(dedosX, dedosY, lerDedos(event, -1), t)
                MotionEvent.ACTION_MOVE -> gestos.mover(dedosX, dedosY, lerDedos(event, -1), t)
                MotionEvent.ACTION_POINTER_UP ->
                    gestos.mudarDedos(dedosX, dedosY, lerDedos(event, event.actionIndex), t)
                MotionEvent.ACTION_UP ->
                    if (event.flags and MotionEvent.FLAG_CANCELED != 0) gestos.cancelar()
                    else gestos.soltar(event.x, event.y, t)
                MotionEvent.ACTION_CANCEL -> gestos.cancelar()
            }
            true
        }
    }

    override fun surfaceCreated(holder: SurfaceHolder) = Unit

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        if (handle == 0L) return
        if (!attached) DiarioAbertura.passo("superfície recebida: $width x $height")
        if (!NativeVulkanBridge.nativePocSurfaceChanged(handle, holder.surface, width, height)) {
            // Fora do callback da superficie: retirar a tela aqui dentro seria reentrante.
            handler.post { if (handle != 0L) fail("surface_attach_failed") }
        } else if (!attached) {
            attached = true
            handler.removeCallbacks(watchdog)
            handler.postDelayed(watchdog, if (ready) WATCHDOG_MS else ABERTURA_MS)
        }
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        attached = false
        handler.removeCallbacks(watchdog)
        if (handle != 0L) NativeVulkanBridge.nativePocSurfaceDestroyed(handle)
    }

    private fun publishMetrics() {
        NativeVulkanBridge.nativePocMetrics(handle, metricsBuffer)
        val metrics = PocMetrics(metricsBuffer.asFloatBuffer())
        val hz = displayHz()
        if (hz != sentHz) {  // a tela trocou de taxa com as medidas ligadas: o atraso se calcula contra a nova
            sentHz = hz
            NativeVulkanBridge.nativePocSetDiagnostics(handle, true, hz)
        }
        hud?.text = "${tituloAtual()}\n${metrics.hud(hz)}"
        val json = metrics.toJson(hz, thermalStatus)
        Log.i(TAG_METRICS, json.toString())  // lido pelo roteiro de medicao; so sai com "Medidas" ligado
        listener.onMetrics(json)
    }

    override fun onTrimMemory(level: Int) {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    override fun onConfigurationChanged(newConfig: Configuration) = Unit

    @Deprecated("Deprecated in Java")
    override fun onLowMemory() {
        if (handle != 0L) NativeVulkanBridge.nativePocTrimMemory(handle)
    }

    private fun appVersion(): String = try {
        activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "0"
    } catch (_: Exception) {
        "0"
    }.replace(Regex("[^A-Za-z0-9._-]"), "_")

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
    private fun match() = ViewGroup.LayoutParams.MATCH_PARENT
    private fun wrap() = ViewGroup.LayoutParams.WRAP_CONTENT

    companion object {
        const val POC_TITLE = "Teste PoC Vulkan (dados sintéticos)"

        private const val TAG = "RefrigeracaoVulkan"
        private const val METRICS_PERIOD_MS = 1000L
        private const val WATCHDOG_MS = 6000L
        // A primeira abertura de cada APK compila o programa de desenho no aparelho.
        private const val ABERTURA_MS = 30000L
        private const val TAG_METRICS = "RefSimMedidas"
        private const val MAX_DEDOS = 10
        private const val FOLGA_CONFIRMAR_MS = 30L
        /** Tempo para o motor aplicar o deslize antes de ler a peca nova. */
        const val ESPERA_DESLIZE_MS = 60L

        // EngineState em engine.hpp.
        private const val STATE_IDLE = 0
        private const val STATE_RUNNING = 1
        private const val STATE_PAUSED = 2
        private const val STATE_FAILED = 3
        private const val STATE_RECOVERING = 4
    }
}
