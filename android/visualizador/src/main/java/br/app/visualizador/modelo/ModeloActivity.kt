package br.app.visualizador.modelo

import android.animation.ValueAnimator
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import android.view.Gravity
import android.view.MotionEvent
import android.view.Surface
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import br.app.visualizador.core.CameraOrbital
import br.app.visualizador.core.Formatos
import br.app.visualizador.core.Gltf
import br.app.visualizador.core.Matriz4
import br.app.visualizador.core.Medida
import br.app.visualizador.core.Pinca
import br.app.visualizador.dados.Projeto
import br.app.visualizador.desempenho.MonitorDesempenho
import br.app.visualizador.ui.BaseActivity
import br.app.visualizador.ui.Cores
import br.app.visualizador.ui.FotoVinculada
import br.app.visualizador.ui.Navegacao
import br.app.visualizador.ui.alerta
import br.app.visualizador.ui.botaoFerramenta
import br.app.visualizador.ui.coluna
import br.app.visualizador.ui.dp
import br.app.visualizador.ui.fundoArredondado
import br.app.visualizador.ui.linha
import br.app.visualizador.ui.lp
import br.app.visualizador.ui.marcar
import br.app.visualizador.ui.passo
import br.app.visualizador.ui.texto
import com.google.android.filament.Box
import com.google.android.filament.Engine
import com.google.android.filament.IndirectLight
import com.google.android.filament.Skybox
import com.google.android.filament.View.DynamicResolutionOptions
import com.google.android.filament.View.QualityLevel
import com.google.android.filament.gltfio.FilamentAsset
import com.google.android.filament.utils.ModelViewer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.math.atan

/**
 * Modelos 3D (GLB/glTF) com Google Filament na GPU Adreno.
 * Um dedo gira, dois dedos aproximam e deslocam ao mesmo tempo. Toque (dedo ou S Pen) seleciona e mostra
 * propriedades; toque duplo passa a girar em torno do ponto tocado.
 */
class ModeloActivity : BaseActivity(), Choreographer.FrameCallback {

    enum class Ferramenta(val rotulo: String) { NAVEGAR("Navegar"), MEDIR("Medir"), FOTO("Foto") }

    private lateinit var projeto: Projeto
    private lateinit var caminho: String
    private lateinit var superficie: SurfaceView
    private lateinit var visor: ModelViewer
    private lateinit var sobreposicao: Sobreposicao
    private lateinit var monitor: MonitorDesempenho
    private lateinit var fotos: FotoVinculada
    private lateinit var anotArq: File
    private var luz: IndirectLight? = null
    private var ceu: Skybox? = null
    private val coreografo = Choreographer.getInstance()
    private val principal = Handler(Looper.getMainLooper())

    private lateinit var raiz: FrameLayout
    private lateinit var barraTopo: LinearLayout
    private lateinit var barraFerr: ViewGroup
    private lateinit var painel: LinearLayout
    private lateinit var painelTexto: TextView
    private lateinit var hud: TextView
    private lateinit var dica: TextView
    private lateinit var corte: SeekBar
    private val botoes = mutableMapOf<Ferramenta, Button>()
    private var botaoTeste: Button? = null

    private var ferramenta = Ferramenta.NAVEGAR
    private var dedoUsaFerramenta = false
    private var vulkan = false
    private var resolucaoDinamica = false

    private var asset: FilamentAsset? = null
    private var caixaMin = DoubleArray(3)
    private var caixaMax = DoubleArray(3)
    private var raizModelo = DoubleArray(16)      // modelo → mundo (após "ajustar ao cubo")
    private var raizInversa = DoubleArray(16)     // mundo → modelo
    private var selecionado = 0
    private val ocultos = mutableSetOf<Int>()
    private val medidas = mutableListOf<Pair<DoubleArray, DoubleArray>>() // em coordenadas do modelo
    private var pontoPendente: DoubleArray? = null
    private val fotos3d = mutableListOf<Pair<DoubleArray, String>>()

    // interação / desempenho
    private var interagindo = false
    private var ultimoQuadro = 0L
    private val fimInteracao = Runnable { interagindo = false; ultimoQuadro = 0; monitor.limparAoVivo(); taxa.movimento(false) }
    private var toqueX = 0f
    private var toqueY = 0f
    private var toqueT = 0L
    private var moveu = false
    private var rotaFerramenta = false
    /** O botão da S Pen foi apertado neste toque: ele não marca ponto. */
    private var toqueAnulado = false
    private val camera = CameraOrbital(2 * atan(12.0 / 28.0)) // lente de 28 mm do ModelViewer
    private val pinca = Pinca()
    /** Houve dois dedos neste toque: ao soltar um deles, o outro não gira o modelo. */
    private var girouComDois = false
    private var toqueAnteriorT = 0L
    private var toqueAnteriorX = 0f
    private var toqueAnteriorY = 0f
    private var transicao: ValueAnimator? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val p = repo.obter(intent.getStringExtra(Navegacao.EXTRA_PROJETO) ?: "")
        caminho = intent.getStringExtra(Navegacao.EXTRA_CAMINHO) ?: ""
        if (p == null || caminho.isEmpty()) { finish(); return }
        projeto = p
        val prefs = getSharedPreferences("visor3d", Context.MODE_PRIVATE)
        // Vulkan por padrão. Se a última tentativa derrubou o app antes de desenhar, volta para o OpenGL ES.
        vulkan = prefs.getBoolean("vulkan", true)
        if (vulkan && prefs.getBoolean(VULKAN_EM_TESTE, false)) {
            vulkan = false
            prefs.edit().putBoolean("vulkan", false).remove(VULKAN_EM_TESTE).apply()
        }
        resolucaoDinamica = prefs.getBoolean("resolucaoDinamica", false)
        monitor = MonitorDesempenho(this, "3D", taxa).apply { arquivo = caminho }
        fotos = FotoVinculada(this, p.anotacoesDir)
        anotArq = File(p.anotacoesDir, caminho.replace('/', '_') + ".3d.json")

        superficie = SurfaceView(this)
        sobreposicao = Sobreposicao(this)
        raiz = FrameLayout(this)
        raiz.addView(superficie, FrameLayout.LayoutParams(-1, -1))
        raiz.addView(sobreposicao, FrameLayout.LayoutParams(-1, -1))
        setContentView(raiz)
        telaCheia(true)

        val motor = criarMotor()
        // sem o manipulador do Filament: os gestos e a câmera são os do visualizador
        visor = ModelViewer(superficie, motor, manipulator = null)
        // o ModelViewer vem limitado a 60 quadros por segundo; acompanha a taxa máxima da tela
        val taxaMaxima = taxa.maxima()
        visor.framePacer.configure(taxaMaxima, (2.5e9 / taxaMaxima).toLong())
        configurarCena(motor)
        superficie.holder.addCallback(object : SurfaceHolder.Callback {
            override fun surfaceCreated(h: SurfaceHolder) {
                // a superfície do 3D recebe o mesmo pedido de taxa: 120 Hz ao girar e navegar
                taxa.superficie(h.surface)
            }
            override fun surfaceChanged(h: SurfaceHolder, f: Int, w: Int, hh: Int) {}
            override fun surfaceDestroyed(h: SurfaceHolder) { taxa.superficie(null) }
        })
        superficie.setOnTouchListener { _, e -> toque(e); true }
        montarBarras()
        carregar(File(p.arquivosDir, caminho))
    }

    private fun criarMotor(): Engine {
        if (!vulkan) return Engine.create()
        val prefs = getSharedPreferences("visor3d", Context.MODE_PRIVATE)
        // commit: a marca precisa estar gravada se o driver fechar o app
        prefs.edit().putBoolean(VULKAN_EM_TESTE, true).commit()
        return try {
            Engine.Builder().backend(Engine.Backend.VULKAN).build()
        } catch (e: RuntimeException) {
            vulkan = false
            prefs.edit().putBoolean("vulkan", false).remove(VULKAN_EM_TESTE).apply()
            Engine.create()
        }
    }

    private var quadrosDesenhados = 0
    private fun confirmarVulkan() =
        getSharedPreferences("visor3d", Context.MODE_PRIVATE).edit().remove(VULKAN_EM_TESTE).apply()

    private fun configurarCena(motor: Engine) {
        // iluminação ambiente simples (harmônicos esféricos), sem depender de arquivos de ambiente
        luz = IndirectLight.Builder()
            .irradiance(1, floatArrayOf(0.85f, 0.87f, 0.92f))
            .intensity(32_000f)
            .build(motor)
        visor.scene.indirectLight = luz
        ceu = Skybox.Builder().color(0.16f, 0.18f, 0.21f, 1f).build(motor)
        visor.scene.skybox = ceu
        aplicarResolucaoDinamica()
    }

    private fun aplicarResolucaoDinamica() {
        visor.view.dynamicResolutionOptions = DynamicResolutionOptions().apply {
            enabled = resolucaoDinamica
            minScale = 0.6f
            maxScale = 1f
            quality = QualityLevel.MEDIUM
        }
    }

    // ================= Carregamento =================

    private fun lerDireto(f: File): ByteBuffer {
        RandomAccessFile(f, "r").use { raf ->
            val ch = raf.channel
            val buf = ByteBuffer.allocateDirect(ch.size().toInt()).order(ByteOrder.nativeOrder())
            while (buf.hasRemaining()) if (ch.read(buf) < 0) break
            buf.flip()
            return buf
        }
    }

    private fun carregar(arquivo: File) {
        escopo.launch {
            try {
                val faltando = withContext(Dispatchers.IO) {
                    Gltf.referenciasDoArquivo(arquivo).map { it.uri }.filter { u ->
                        val f = Gltf.resolver(projeto.arquivosDir, arquivo, u); f == null || !f.isFile
                    }
                }
                if (faltando.isNotEmpty()) {
                    AlertDialog.Builder(this@ModeloActivity, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                        .setTitle("Faltam arquivos vinculados")
                        .setMessage("O modelo usa arquivos que não vieram junto:\n\n" + faltando.joinToString("\n") { "• $it" } +
                            "\n\nAbra o projeto e use \"Localizar pasta com esses arquivos\".")
                        .setPositiveButton("Localizar") { _, _ -> Navegacao.abrirProjeto(this@ModeloActivity, projeto); finish() }
                        .setNegativeButton("Voltar") { _, _ -> finish() }
                        .setCancelable(false).show()
                    return@launch
                }
                val buf = withContext(Dispatchers.IO) { lerDireto(arquivo) }
                dica("Carregando ${arquivo.name}…")
                if (Formatos.extensao(arquivo.name) == "gltf") {
                    visor.loadModelGltf(buf) { uri ->
                        val f = Gltf.resolver(projeto.arquivosDir, arquivo, Gltf.decodificarUri(uri))
                        lerDireto(f ?: throw IllegalStateException("Recurso fora do projeto: $uri"))
                    }
                } else visor.loadModelGlb(buf)
                visor.transformToUnitCube()
                depoisDeCarregar()
                superficie.post { enquadrar() }
            } catch (e: Throwable) {
                alerta("Não foi possível abrir o modelo", "${arquivo.name}: ${e.message ?: e.javaClass.simpleName}")
            }
        }
    }

    private fun depoisDeCarregar() {
        val a = visor.asset ?: return alerta("Modelo", "O arquivo não contém um modelo glTF válido.")
        asset = a
        val tm = visor.engine.transformManager
        raizModelo = Matriz4.deFloat(tm.getWorldTransform(tm.getInstance(a.root), FloatArray(16)))
        raizInversa = Matriz4.inverter(raizModelo) ?: DoubleArray(16).also { for (i in 0..3) it[i * 5] = 1.0 }
        val bb: Box = a.boundingBox
        val c = bb.center; val h = bb.halfExtent
        // caixa no mundo (o modelo foi ajustado ao cubo unitário só para a câmera; medidas usam a origem)
        val mn = Matriz4.transformar(raizModelo, (c[0] - h[0]).toDouble(), (c[1] - h[1]).toDouble(), (c[2] - h[2]).toDouble())
        val mx = Matriz4.transformar(raizModelo, (c[0] + h[0]).toDouble(), (c[1] + h[1]).toDouble(), (c[2] + h[2]).toDouble())
        caixaMin = DoubleArray(3) { minOf(mn[it], mx[it]) }
        caixaMax = DoubleArray(3) { maxOf(mn[it], mx[it]) }
        carregarAnotacoes()
        val tam = DoubleArray(3) { 2.0 * h[it] }
        dica("${a.renderableEntities.size} elementos · ${Medida.formatarMetros(tam[0])} × ${Medida.formatarMetros(tam[1])} × " +
            "${Medida.formatarMetros(tam[2])} (unidades do arquivo, glTF = metros)", 6000)
    }

    // ================= Quadro a quadro =================

    override fun onResume() { super.onResume(); coreografo.postFrameCallback(this) }
    override fun onPause() { coreografo.removeFrameCallback(this); super.onPause() }

    override fun doFrame(frameTimeNanos: Long) {
        coreografo.postFrameCallback(this)
        val olho = camera.posicao()
        val c = camera.centro
        visor.camera.lookAt(olho[0], olho[1], olho[2], c[0], c[1], c[2], 0.0, 1.0, 0.0)
        val t0 = System.nanoTime()
        val desenhou = visor.render(frameTimeNanos)
        if (desenhou && vulkan && quadrosDesenhados < 30 && ++quadrosDesenhados == 30) confirmarVulkan()
        val trabalho = System.nanoTime() - t0
        if (desenhou && interagindo) {
            if (ultimoQuadro != 0L) monitor.quadro(frameTimeNanos - ultimoQuadro, trabalho)
            ultimoQuadro = frameTimeNanos
        }
        if (selecionado != 0 || medidas.isNotEmpty() || pontoPendente != null || fotos3d.isNotEmpty()) sobreposicao.invalidate()
        if (hud.visibility == View.VISIBLE) atualizarHud()
    }

    override fun onDestroy() {
        coreografo.removeFrameCallback(this)
        if (::visor.isInitialized) {
            if (vulkan) confirmarVulkan() // saiu normalmente: não foi queda
            val motor = visor.engine
            visor.scene.indirectLight = null
            visor.scene.skybox = null
            luz?.let { motor.destroyIndirectLight(it) }
            ceu?.let { motor.destroySkybox(it) }
            // o motor é destruído pelo próprio ModelViewer quando a superfície sai da janela;
            // destruir aqui também derrubava o app ao sair do modelo
        }
        super.onDestroy()
    }

    // ================= Toque =================

    private fun toque(e: MotionEvent) {
        if (e.actionMasked == MotionEvent.ACTION_DOWN) {
            val caneta = e.getToolType(0) == MotionEvent.TOOL_TYPE_STYLUS
            rotaFerramenta = ferramenta != Ferramenta.NAVEGAR && (caneta || dedoUsaFerramenta)
            toqueAnulado = caneta && ferramenta == Ferramenta.MEDIR && botaoApertado(e)
            toqueX = e.x; toqueY = e.y; toqueT = e.eventTime; moveu = false; girouComDois = false
        }
        if (e.pointerCount > 1) { moveu = true; girouComDois = true }
        if (e.actionMasked == MotionEvent.ACTION_MOVE &&
            (abs(e.x - toqueX) > ViewConfiguration.get(this).scaledTouchSlop || abs(e.y - toqueY) > ViewConfiguration.get(this).scaledTouchSlop)) moveu = true

        interagindo = true
        taxa.movimento(true)
        principal.removeCallbacks(fimInteracao)
        if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) principal.postDelayed(fimInteracao, 400)

        navegar(e)
        val toqueCurto = e.actionMasked == MotionEvent.ACTION_UP && !moveu && !toqueAnulado && e.eventTime - toqueT < 350
        if (!toqueCurto) return
        val duplo = !rotaFerramenta && e.eventTime - toqueAnteriorT < ViewConfiguration.getDoubleTapTimeout() + 100 &&
            abs(e.x - toqueAnteriorX) < dp(40) && abs(e.y - toqueAnteriorY) < dp(40)
        toqueAnteriorT = if (duplo) 0L else e.eventTime; toqueAnteriorX = e.x; toqueAnteriorY = e.y
        if (duplo) {
            escolherNoPonto(e.x, e.y) { _, p -> p?.let { centralizar(it) } }
            return
        }
        when {
            !rotaFerramenta -> escolherNoPonto(e.x, e.y) { ent, _ -> selecionar(ent) }
            ferramenta == Ferramenta.MEDIR -> escolherNoPonto(e.x, e.y) { _, p -> p?.let { pontoMedida(it) } }
            ferramenta == Ferramenta.FOTO -> escolherNoPonto(e.x, e.y) { _, p ->
                if (p == null) return@escolherNoPonto dica("Toque sobre o modelo para posicionar a foto")
                val m = paraModelo(p)
                fotos.pedir { nome -> fotos3d += m to nome; salvarAnotacoes() }
            }
        }
    }

    /** Um dedo gira; dois deslocam e aproximam no ponto entre eles. */
    private fun navegar(e: MotionEvent) {
        if (e.actionMasked == MotionEvent.ACTION_DOWN) transicao?.cancel()
        val p = pinca.passo(e) ?: return
        val w = superficie.width; val h = superficie.height
        if (p.dedos >= 2) {
            camera.deslocar(p.dx, p.dy, h)
            camera.aproximar(p.fator, p.x, p.y, w, h)
        } else if (moveu && !girouComDois) camera.girar(p.dx, p.dy, w, h)
    }

    private fun centralizar(ponto: DoubleArray) {
        val de = camera.centro.copyOf()
        transicao?.cancel()
        transicao = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 220
            addUpdateListener {
                val t = (it.animatedValue as Float).toDouble()
                camera.centralizar(DoubleArray(3) { i -> de[i] + (ponto[i] - de[i]) * t })
            }
            start()
        }
    }

    private fun enquadrar() {
        transicao?.cancel()
        camera.enquadrar(caixaMin, caixaMax, superficie.width.coerceAtLeast(1), superficie.height.coerceAtLeast(1))
        corte.progress = 0
    }

    /** Voltar fecha o painel, o corte ou a ferramenta antes de sair do modelo. */
    override fun fecharAlgo(): Boolean {
        when {
            painel.visibility == View.VISIBLE -> selecionar(0)
            corte.visibility == View.VISIBLE -> alternarCorte()
            ferramenta != Ferramenta.NAVEGAR -> escolher(ferramenta)
            else -> return false
        }
        return true
    }

    private fun atualizarVoltar() = interceptarVoltar(
        painel.visibility == View.VISIBLE || corte.visibility == View.VISIBLE || ferramenta != Ferramenta.NAVEGAR)

    private fun alternarCorte() {
        corte.visibility = if (corte.visibility == View.VISIBLE) View.GONE else View.VISIBLE
        atualizarVoltar()
    }

    /** Seleção na GPU (View.pick) + posição 3D a partir da profundidade. */
    private fun escolherNoPonto(x: Float, y: Float, cb: (Int, DoubleArray?) -> Unit) {
        // foto existente perto do toque?
        val pv = matrizPV()
        for ((pm, nome) in fotos3d) {
            val t = Matriz4.projetar(pv, paraMundo(pm), superficie.width, superficie.height) ?: continue
            if (abs(t[0] - x) < dp(28) && abs(t[1] - y) < dp(28)) {
                fotos.mostrar(nome) { fotos3d.removeAll { it.second == nome }; salvarAnotacoes() }
                return
            }
        }
        val vp = visor.view.viewport
        val sx = x / superficie.width * vp.width
        val sy = y / superficie.height * vp.height
        visor.view.pick(sx.toInt(), (vp.height - sy).toInt(), principal) { r ->
            if (r.renderable == 0) { cb(0, null); return@pick }
            val inv = Matriz4.inverter(pv)
            val p = inv?.let { Matriz4.desprojetar(it, x, y, superficie.width, superficie.height, r.fragCoords[2], caixaMin, caixaMax) }
            cb(r.renderable, p)
        }
    }

    private fun matrizPV(): DoubleArray {
        val cam = visor.camera
        val proj = cam.getProjectionMatrix(DoubleArray(16))
        val vista = cam.getViewMatrix(DoubleArray(16))
        return Matriz4.multiplicar(proj, vista)
    }

    private fun paraModelo(mundo: DoubleArray): DoubleArray = Matriz4.transformar(raizInversa, mundo[0], mundo[1], mundo[2]).copyOf(3)
    private fun paraMundo(modelo: DoubleArray): DoubleArray = Matriz4.transformar(raizModelo, modelo[0], modelo[1], modelo[2]).copyOf(3)

    /** Um aperto tira um ponto: primeiro o que está solto, depois o fim da última medida. */
    override fun aoBotaoCaneta() {
        if (ferramenta != Ferramenta.MEDIR) return
        toqueAnulado = true
        when {
            pontoPendente != null -> { pontoPendente = null; dica("Ponto desfeito") }
            medidas.isNotEmpty() -> {
                pontoPendente = medidas.removeAt(medidas.lastIndex).first
                salvarAnotacoes()
                dica("Ponto desfeito. Toque no segundo ponto ou aperte de novo.")
            }
            else -> return
        }
        sobreposicao.invalidate()
    }

    private fun pontoMedida(mundo: DoubleArray) {
        val m = paraModelo(mundo)
        val a = pontoPendente
        if (a == null) { pontoPendente = m; dica("Toque no segundo ponto") }
        else {
            medidas += a to m; pontoPendente = null
            dica("Distância ≈ ${Medida.formatarMetros(Medida.distancia3(a, m))} (unidades do arquivo)", 5000)
            salvarAnotacoes()
        }
    }

    // ================= Seleção, ocultar, isolar =================

    private fun nome(ent: Int): String = asset?.getName(ent)?.takeIf { it.isNotBlank() } ?: "(sem nome)"

    /** Caminho na hierarquia: "Pavimento 1 › Hidráulica › Tubo 50". */
    private fun hierarquia(ent: Int): String {
        val a = asset ?: return ""
        val tm = visor.engine.transformManager
        val nomes = mutableListOf<String>()
        var atual = ent
        var guarda = 0
        while (atual != 0 && atual != a.root && guarda++ < 32) {
            a.getName(atual)?.takeIf { it.isNotBlank() }?.let { nomes += it }
            val inst = tm.getInstance(atual)
            if (inst == 0) break
            atual = tm.getParent(inst)
        }
        return nomes.reversed().joinToString(" › ")
    }

    private fun propriedades(ent: Int): String {
        val a = asset ?: return ""
        val tm = visor.engine.transformManager
        val sb = StringBuilder()
        var atual = ent
        var guarda = 0
        // propriedades do elemento e dos pais (conversores de IFC/Revit costumam gravar no nó pai)
        while (atual != 0 && guarda++ < 8) {
            val extras = runCatching { a.getExtras(atual) }.getOrNull()
            if (!extras.isNullOrBlank()) runCatching {
                val o = JSONObject(extras)
                if (o.length() > 0) {
                    if (sb.isNotEmpty()) sb.append("\n— ").append(nome(atual)).append(" —\n")
                    achatar(o, "", sb)
                }
            }
            val inst = tm.getInstance(atual)
            if (inst == 0 || atual == a.root) break
            atual = tm.getParent(inst)
        }
        return sb.toString().ifEmpty { "Este arquivo não traz propriedades (extras do glTF) para o elemento." }
    }

    private fun achatar(o: JSONObject, prefixo: String, sb: StringBuilder) {
        for (k in o.keys()) {
            when (val v = o.get(k)) {
                is JSONObject -> achatar(v, "$prefixo$k.", sb)
                is JSONArray -> sb.append(prefixo).append(k).append(": ").append(v.join(", ")).append('\n')
                else -> sb.append(prefixo).append(k).append(": ").append(v).append('\n')
            }
        }
    }

    private fun selecionar(ent: Int) {
        selecionado = ent
        if (ent == 0) { painel.visibility = View.GONE; atualizarVoltar(); sobreposicao.invalidate(); return }
        painelTexto.text = buildString {
            append(nome(ent)).append('\n')
            hierarquia(ent).takeIf { it.isNotEmpty() }?.let { append(it).append("\n\n") }
            append(propriedades(ent))
        }
        painel.visibility = View.VISIBLE
        atualizarVoltar()
        sobreposicao.invalidate()
    }

    private fun definirVisivel(ents: Collection<Int>, visivel: Boolean) {
        val arr = ents.toIntArray()
        if (visivel) { visor.scene.addEntities(arr); ocultos.removeAll(ents.toSet()) }
        else { visor.scene.removeEntities(arr); ocultos.addAll(ents) }
    }

    private fun renderizaveisDe(ent: Int): List<Int> {
        val a = asset ?: return emptyList()
        val tm = visor.engine.transformManager
        val rm = visor.engine.renderableManager
        val todos = a.renderableEntities.toHashSet()
        val res = mutableListOf<Int>()
        fun desce(e: Int, nivel: Int) {
            if (nivel > 64) return
            if (e in todos || rm.hasComponent(e)) res += e
            val inst = tm.getInstance(e)
            if (inst == 0) return
            val n = tm.getChildCount(inst)
            if (n == 0) return
            val filhos = IntArray(n)
            tm.getChildren(inst, filhos, n)
            filhos.forEach { desce(it, nivel + 1) }
        }
        desce(ent, 0)
        return res
    }

    /** Grupos de primeiro nível (em modelos exportados de BIM costumam ser pavimentos ou disciplinas). */
    private fun grupos(): List<Pair<String, Int>> {
        val a = asset ?: return emptyList()
        val tm = visor.engine.transformManager
        var atual = a.root
        // desce enquanto houver um único filho (cenas de exportadores costumam ter nós "Scene" > "Root")
        repeat(4) {
            val inst = tm.getInstance(atual)
            if (inst == 0 || tm.getChildCount(inst) != 1) return@repeat
            val f = IntArray(1); tm.getChildren(inst, f, 1); atual = f[0]
        }
        val inst = tm.getInstance(atual)
        val n = if (inst == 0) 0 else tm.getChildCount(inst)
        val filhos = IntArray(n)
        if (n > 0) tm.getChildren(inst, filhos, n)
        return filhos.mapIndexed { i, e -> (a.getName(e)?.takeIf { it.isNotBlank() } ?: "Grupo ${i + 1}") to e }
    }

    private fun mostrarGrupos() {
        val gs = grupos()
        if (gs.isEmpty()) return alerta("Grupos", "O modelo não tem grupos separados.")
        val marcados = BooleanArray(gs.size) { i -> renderizaveisDe(gs[i].second).any { it !in ocultos } }
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Grupos / pavimentos visíveis")
            .setMultiChoiceItems(gs.map { it.first }.toTypedArray(), marcados) { _, i, v -> marcados[i] = v }
            .setPositiveButton("Aplicar") { _, _ ->
                gs.forEachIndexed { i, g -> definirVisivel(renderizaveisDe(g.second), marcados[i]) }
            }
            .setNegativeButton("Cancelar", null).show()
    }

    // ================= Anotações 3D =================

    private fun carregarAnotacoes() {
        if (!anotArq.isFile) return
        runCatching {
            val o = JSONObject(anotArq.readText())
            fun ponto(a: JSONArray) = DoubleArray(3) { a.getDouble(it) }
            o.optJSONArray("medidas")?.let { arr ->
                for (i in 0 until arr.length()) { val m = arr.getJSONObject(i); medidas += ponto(m.getJSONArray("a")) to ponto(m.getJSONArray("b")) }
            }
            o.optJSONArray("fotos")?.let { arr ->
                for (i in 0 until arr.length()) { val f = arr.getJSONObject(i); fotos3d += ponto(f.getJSONArray("p")) to f.getString("arquivo") }
            }
        }
    }

    private fun salvarAnotacoes() {
        fun arr(p: DoubleArray) = JSONArray().apply { p.forEach { put(it) } }
        val o = JSONObject()
            .put("medidas", JSONArray().apply { medidas.forEach { put(JSONObject().put("a", arr(it.first)).put("b", arr(it.second))) } })
            .put("fotos", JSONArray().apply { fotos3d.forEach { put(JSONObject().put("p", arr(it.first)).put("arquivo", it.second)) } })
        val txt = o.toString()
        escopo.launch(Dispatchers.IO) { runCatching { anotArq.parentFile?.mkdirs(); anotArq.writeText(txt) } }
        sobreposicao.invalidate()
    }

    @Deprecated("API de Activity do framework")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        fotos.resultado(requestCode, resultCode, data)
    }

    // ================= Interface =================

    private fun paisagem() = resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        listOf<View>(barraTopo, barraFerr, painel, hud, dica, corte).forEach { raiz.removeView(it) }
        montarBarras()
        if (selecionado != 0) selecionar(selecionado)
    }

    private fun montarBarras() {
        barraTopo = linha().apply {
            background = fundoArredondado(Cores.BARRA, dp(14).toFloat())
            setPadding(dp(4), dp(2), dp(12), dp(2))
            addView(botaoFerramenta("‹") { finish() })
            addView(texto(File(caminho).name, 15f, negrito = true).apply { maxLines = 1; maxWidth = dp(260) })
            addView(texto(if (vulkan) "  Vulkan" else "  OpenGL ES", 13f, Cores.TEXTO_2))
        }
        raiz.addView(barraTopo, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.START).apply { setMargins(dp(10), dp(10), 0, 0) })

        val itens = mutableListOf<View>()
        itens += botaoFerramenta("Enquadrar") { enquadrar() }
        for (f in Ferramenta.values()) { val b = botaoFerramenta(f.rotulo) { escolher(f) }; botoes[f] = b; itens += b }
        itens += botaoFerramenta("Grupos") { mostrarGrupos() }
        itens += botaoFerramenta("Mostrar tudo") { definirVisivel(ocultos.toList(), true) }
        itens += botaoFerramenta("Corte") { alternarCorte() }
        itens += botaoFerramenta("Limpar medidas") { medidas.clear(); pontoPendente = null; salvarAnotacoes() }
        itens += botaoFerramenta(if (dedoUsaFerramenta) "Dedo: ferramenta" else "Dedo: navegar") { b ->
            dedoUsaFerramenta = !dedoUsaFerramenta; (b as Button).text = if (dedoUsaFerramenta) "Dedo: ferramenta" else "Dedo: navegar"
        }
        itens += botaoFerramenta(if (resolucaoDinamica) "Resolução: adaptativa" else "Resolução: nativa") { b ->
            resolucaoDinamica = !resolucaoDinamica; aplicarResolucaoDinamica()
            getSharedPreferences("visor3d", Context.MODE_PRIVATE).edit().putBoolean("resolucaoDinamica", resolucaoDinamica).apply()
            (b as Button).text = if (resolucaoDinamica) "Resolução: adaptativa" else "Resolução: nativa"
        }
        itens += botaoFerramenta(if (vulkan) "Usar OpenGL ES" else "Usar Vulkan") {
            getSharedPreferences("visor3d", Context.MODE_PRIVATE).edit().putBoolean("vulkan", !vulkan).commit()
            recreate()
        }
        itens += botaoFerramenta("FPS") { hud.visibility = if (hud.visibility == View.VISIBLE) View.GONE else View.VISIBLE }
        botaoTeste = botaoFerramenta("Teste 120 Hz") { alternarTeste() }
        itens += botaoTeste!!

        if (paisagem()) {
            val col = coluna().apply { setPadding(dp(4), dp(4), dp(4), dp(4)) }
            itens.forEach { col.addView(it, lp()) }
            barraFerr = ScrollView(this).apply { background = fundoArredondado(Cores.BARRA, dp(14).toFloat()); addView(col) }
            raiz.addView(barraFerr, FrameLayout.LayoutParams(dp(150), -1, Gravity.END).apply { setMargins(0, dp(10), dp(10), dp(10)) })
        } else {
            val lin = linha().apply { setPadding(dp(4), dp(2), dp(4), dp(2)) }
            itens.forEach { lin.addView(it) }
            barraFerr = HorizontalScrollView(this).apply { background = fundoArredondado(Cores.BARRA, dp(14).toFloat()); addView(lin); isHorizontalScrollBarEnabled = false }
            raiz.addView(barraFerr, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM).apply { setMargins(dp(10), 0, dp(10), dp(14)) })
        }

        painelTexto = texto("", 14f).apply { setTextIsSelectable(true) }
        painel = coluna().apply {
            background = fundoArredondado(Cores.BARRA, dp(14).toFloat())
            setPadding(dp(14), dp(10), dp(14), dp(10))
            visibility = View.GONE
            addView(ScrollView(this@ModeloActivity).apply { addView(painelTexto) }, lp(h = dp(150)))
            addView(linha().apply {
                addView(botaoFerramenta("Ocultar") { definirVisivel(listOf(selecionado), false); selecionar(0) })
                addView(botaoFerramenta("Isolar") {
                    val outros = asset?.renderableEntities?.filter { it != selecionado && it !in ocultos } ?: emptyList()
                    definirVisivel(outros, false)
                })
                addView(botaoFerramenta("Fechar") { selecionar(0) })
            })
        }
        val larguraPainel = if (paisagem()) dp(380) else -1
        raiz.addView(painel, FrameLayout.LayoutParams(larguraPainel, -2, Gravity.TOP or Gravity.START).apply {
            setMargins(dp(10), dp(70), if (paisagem()) 0 else dp(10), 0)
        })

        corte = SeekBar(this).apply {
            max = 1000; visibility = View.GONE
            background = fundoArredondado(Cores.BARRA, dp(14).toFloat())
            setPadding(dp(24), dp(16), dp(24), dp(16))
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar, v: Int, user: Boolean) { aplicarCorte(v / 1000f) }
                override fun onStartTrackingTouch(s: SeekBar) {}
                override fun onStopTrackingTouch(s: SeekBar) {}
            })
        }
        raiz.addView(corte, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM).apply {
            setMargins(dp(10), 0, if (paisagem()) dp(170) else dp(10), if (paisagem()) dp(14) else dp(90))
        })

        hud = texto("", 13f, Cores.OK, negrito = true).apply {
            background = fundoArredondado(Cores.BARRA, dp(8).toFloat()); setPadding(dp(8), dp(4), dp(8), dp(4)); visibility = View.GONE
        }
        raiz.addView(hud, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.END).apply { setMargins(0, dp(12), dp(if (paisagem()) 170 else 12), 0) })
        dica = texto("", 14f).apply {
            background = fundoArredondado(Cores.BARRA, dp(10).toFloat()); setPadding(dp(12), dp(6), dp(12), dp(6)); visibility = View.GONE
        }
        raiz.addView(dica, FrameLayout.LayoutParams(-2, -2, Gravity.CENTER_HORIZONTAL or Gravity.BOTTOM).apply {
            setMargins(dp(10), 0, dp(10), if (paisagem()) dp(20) else dp(150))
        })
        for ((f, b) in botoes) b.marcar(f == ferramenta && f != Ferramenta.NAVEGAR)
        atualizarVoltar()
    }

    /**
     * Corte pela câmera: afasta o plano de recorte próximo para ver o interior.
     * (Plano de corte fixo no modelo exige material próprio; está planejado.)
     */
    private fun aplicarCorte(t: Float) {
        val pos = visor.camera.getPosition(DoubleArray(3))
        val centro = DoubleArray(3) { (caixaMin[it] + caixaMax[it]) / 2 }
        val dist = Medida.distancia3(pos, centro) + Medida.distancia3(caixaMin, caixaMax) / 2
        visor.cameraNear = (0.05 + t * dist).toFloat()
        dica(if (t == 0f) "Corte desligado" else "Corte a ${Medida.numero(t * 100.0, 0)}% da profundidade", 1500)
    }

    private fun escolher(f: Ferramenta) {
        ferramenta = if (ferramenta == f) Ferramenta.NAVEGAR else f
        pontoPendente = null
        for ((k, b) in botoes) b.marcar(k == ferramenta && k != Ferramenta.NAVEGAR)
        atualizarVoltar()
        val quem = if (dedoUsaFerramenta) "a S Pen ou o dedo" else "a S Pen"
        when (ferramenta) {
            Ferramenta.MEDIR -> dica("Medir: toque com $quem em dois pontos; o botão da S Pen desfaz. Resultado aproximado (profundidade da tela).", 5000)
            Ferramenta.FOTO -> dica("Foto: toque com $quem no ponto da instalação.", 4000)
            Ferramenta.NAVEGAR -> dica("Toque em um elemento para identificá-lo.", 2500)
        }
    }

    private val esconderDica = Runnable { dica.visibility = View.GONE }
    private fun dica(t: String, ms: Long = 3000) {
        dica.text = t; dica.visibility = View.VISIBLE
        principal.removeCallbacks(esconderDica); principal.postDelayed(esconderDica, ms)
    }

    // ================= Desempenho =================

    private fun resolucaoEfetiva(): String {
        val esc = visor.view.getLastDynamicResolutionScale(FloatArray(2))
        val w = superficie.width; val h = superficie.height
        return if (resolucaoDinamica) "${(w * esc[0]).toInt()}x${(h * esc[1]).toInt()} de ${w}x$h (adaptativa)" else "${w}x$h (nativa)"
    }

    private var ultimoHud = 0L
    private fun atualizarHud() {
        val agora = System.nanoTime()
        if (agora - ultimoHud < 250_000_000L) return
        ultimoHud = agora
        hud.text = monitor.textoAoVivo()
        if (monitor.testando && monitor.segundosDeTeste >= 20.0) alternarTeste()
    }

    private fun alternarTeste() {
        monitor.resolucao = resolucaoEfetiva()
        monitor.detalhe = (if (vulkan) "Vulkan" else "OpenGL ES") + ", " + (if (resolucaoDinamica) "resolucao adaptativa" else "resolucao nativa") +
            ", ${asset?.renderableEntities?.size ?: 0} elementos"
        if (!monitor.testando) {
            monitor.iniciarTeste()
            botaoTeste?.marcar(true)
            hud.visibility = View.VISIBLE
            alerta("Teste de desempenho", "Durante 20 s de interação, gire e aproxime o modelo continuamente.\n" +
                "O teste termina sozinho. Repita depois de alguns minutos de uso para ver o aquecimento.")
        } else {
            val r = monitor.concluirTeste()
            botaoTeste?.marcar(false)
            alerta("Resultado do teste (3D)", r)
        }
    }

    // ================= Sobreposição (seleção, medidas, fotos) =================

    private inner class Sobreposicao(ctx: Context) : View(ctx) {
        private val linhaSel = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#FFB300"); strokeWidth = dp(2.5f).toFloat(); style = Paint.Style.STROKE }
        private val linhaMed = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#00B0FF"); strokeWidth = dp(3).toFloat(); strokeCap = Paint.Cap.ROUND }
        private val ponto = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#00B0FF") }
        private val foto = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#AA00FF") }
        private val rotulo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textSize = dp(15).toFloat(); isFakeBoldText = true }
        private val fundoRotulo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#E6003C8F") }

        init { isClickable = false; isFocusable = false }

        override fun onTouchEvent(event: MotionEvent?) = false

        override fun onDraw(c: Canvas) {
            if (asset == null || width == 0) return
            val pv = matrizPV()
            if (selecionado != 0) desenharCaixa(c, pv, selecionado)
            for ((a, b) in medidas) {
                val ta = Matriz4.projetar(pv, paraMundo(a), width, height) ?: continue
                val tb = Matriz4.projetar(pv, paraMundo(b), width, height) ?: continue
                c.drawLine(ta[0], ta[1], tb[0], tb[1], linhaMed)
                c.drawCircle(ta[0], ta[1], dp(5).toFloat(), ponto); c.drawCircle(tb[0], tb[1], dp(5).toFloat(), ponto)
                val txt = "≈ " + Medida.formatarMetros(Medida.distancia3(a, b))
                val w = rotulo.measureText(txt); val mx = (ta[0] + tb[0]) / 2; val my = (ta[1] + tb[1]) / 2
                c.drawRoundRect(RectF(mx - w / 2 - dp(8), my - dp(30), mx + w / 2 + dp(8), my - dp(6)), dp(6).toFloat(), dp(6).toFloat(), fundoRotulo)
                c.drawText(txt, mx - w / 2, my - dp(12), rotulo)
            }
            pontoPendente?.let { p -> Matriz4.projetar(pv, paraMundo(p), width, height)?.let { c.drawCircle(it[0], it[1], dp(7).toFloat(), ponto) } }
            for ((p, _) in fotos3d) Matriz4.projetar(pv, paraMundo(p), width, height)?.let {
                c.drawCircle(it[0], it[1], dp(13).toFloat(), foto)
                c.drawText("📷", it[0] - dp(8), it[1] + dp(6), rotulo)
            }
        }

        private fun desenharCaixa(c: Canvas, pv: DoubleArray, ent: Int) {
            val rm = visor.engine.renderableManager
            val tm = visor.engine.transformManager
            val ri = rm.getInstance(ent)
            if (ri == 0) return
            val box = rm.getAxisAlignedBoundingBox(ri, Box())
            val m = Matriz4.deFloat(tm.getWorldTransform(tm.getInstance(ent), FloatArray(16)))
            val ce = box.center; val he = box.halfExtent
            val cantos = Array(8) { i ->
                val sx = if (i and 1 == 0) -1 else 1; val sy = if (i and 2 == 0) -1 else 1; val sz = if (i and 4 == 0) -1 else 1
                val w = Matriz4.transformar(m, (ce[0] + sx * he[0]).toDouble(), (ce[1] + sy * he[1]).toDouble(), (ce[2] + sz * he[2]).toDouble())
                Matriz4.projetar(pv, w, width, height)
            }
            val arestas = arrayOf(0 to 1, 2 to 3, 4 to 5, 6 to 7, 0 to 2, 1 to 3, 4 to 6, 5 to 7, 0 to 4, 1 to 5, 2 to 6, 3 to 7)
            for ((i, j) in arestas) {
                val a = cantos[i] ?: continue; val b = cantos[j] ?: continue
                c.drawLine(a[0], a[1], b[0], b[1], linhaSel)
            }
        }
    }

    private companion object { const val VULKAN_EM_TESTE = "vulkanEmTeste" }
}
