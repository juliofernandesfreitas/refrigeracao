package br.app.visualizador.plano

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.Build
import android.animation.ValueAnimator
import android.view.GestureDetector
import android.widget.Magnifier
import android.view.MotionEvent
import android.view.View
import android.widget.OverScroller
import br.app.visualizador.core.Medida
import br.app.visualizador.core.Pinca
import br.app.visualizador.ui.passo
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Visualizador 2D. Durante o gesto a GPU só transforma bitmaps já prontos (barato a 120 Hz);
 * quando o gesto para, a área visível é renderizada de novo na resolução exata da tela,
 * mantendo textos e cotas nítidos em qualquer zoom.
 *
 * Dedos navegam. A S Pen usa a ferramenta ativa (medir, calibrar, marcar, foto).
 * Ao medir ou calibrar, o botão da S Pen desfaz; nas outras ferramentas, segurando o botão a caneta navega.
 */
class PlantaView(ctx: Context) : View(ctx) {

    enum class Ferramenta(val rotulo: String) {
        NAVEGAR("Navegar"), MEDIR("Medir"), CALIBRAR("Calibrar"), MARCAR("Marcar"), FOTO("Foto")
    }

    interface Ouvinte {
        fun aoMudarPagina(pagina: Int, total: Int)
        fun aoPedirCalibracao(comprimento: Double)
        fun aoPedirFoto(x: Float, y: Float)
        fun aoTocarFoto(foto: FotoPonto)
        fun aoMudarAnotacoes()
        /** Quadro desenhado durante interação: intervalo desde o anterior e tempo gasto no onDraw. */
        fun aoInteragir(ativo: Boolean)
    }

    var ouvinte: Ouvinte? = null
    var ferramenta = Ferramenta.NAVEGAR
        set(v) { field = v; cursor = null; invalidate() }
    /** Para quem estiver sem a S Pen: o dedo também usa a ferramenta (navegação com dois dedos). */
    var dedoUsaFerramenta = false
    var anotacoes: Anotacoes? = null
    var corMarcacao = Color.parseColor("#E53935")

    private var fonte: FontePaginas? = null
    var pagina = 0
        private set
    val totalPaginas: Int get() = fonte?.quantidade ?: 0
    val unidade: String get() = fonte?.unidade ?: "px"

    // ---- transformação página → tela ----
    private val matriz = Matrix()
    private val inversa = Matrix()
    private val valores = FloatArray(9)
    private var escalaAjuste = 1f
    private val escala: Float get() { matriz.getValues(valores); return valores[Matrix.MSCALE_X] }

    // ---- renderização ----
    private val executor = Executors.newSingleThreadExecutor { r -> Thread(r, "render-2d").apply { priority = Thread.NORM_PRIORITY + 1 } }
    private val geracao = AtomicInteger()
    private var base: Bitmap? = null
    private var baseEscala = 0f
    private var detalhe: Bitmap? = null
    private val detalheRegiao = RectF()
    private val detalheTarefa = Runnable { renderizarDetalhe() }

    private val pintaBitmap = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
    private val pintaFolha = Paint().apply { color = Color.WHITE }
    private val pintaSombra = Paint().apply { color = Color.parseColor("#55000000") }
    private val pintaTraco = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private val pintaMedida = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#0091EA"); strokeWidth = dp(3f); style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND }
    private val pintaCalibrar = Paint(pintaMedida).apply { color = Color.parseColor("#00C853"); pathEffect = DashPathEffect(floatArrayOf(dp(10f), dp(6f)), 0f) }
    private val pintaPonta = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#0091EA") }
    private val pintaRotulo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textSize = dp(15f); isFakeBoldText = true }
    private val pintaRotuloFundo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#E6003C8F") }
    private val pintaDestaque = Paint().apply { color = Color.parseColor("#66FFEB3B") }
    private val pintaDestaqueAtual = Paint().apply { color = Color.parseColor("#99FF9100") }
    private val pintaFoto = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#AA00FF") }
    private val pintaCursor = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#FF1744"); strokeWidth = dp(1.2f); style = Paint.Style.STROKE }

    // ---- resultados de busca na página atual ----
    var destaques: List<RectF> = emptyList()
        set(v) { field = v; invalidate() }
    var destaqueAtual: RectF? = null
        set(v) { field = v; invalidate() }

    // ---- estado de ferramenta ----
    private var pontoA: FloatArray? = null
    private var pontoB: FloatArray? = null
    private var tracoAtual: MutableList<Float>? = null
    private var pressaoSoma = 0f
    private var pressaoN = 0
    private var cursor: FloatArray? = null
    private var rotaFerramenta = false
    private var rotaNavegar = false
    /** O botão foi apertado neste toque: ele não cria ponto nenhum. */
    private var toqueAnulado = false
    private val medindoComFerramenta get() = ferramenta == Ferramenta.MEDIR || ferramenta == Ferramenta.CALIBRAR
    private val lupa: Magnifier? = if (Build.VERSION.SDK_INT >= 29)
        runCatching { Magnifier.Builder(this).setInitialZoom(2.5f).setSize(dp(150f).toInt(), dp(110f).toInt()).setCornerRadius(dp(16f)).build() }.getOrNull()
    else null

    private val rolador = OverScroller(ctx)
    private var interagindo = false
    /**
     * Com o indicador de FPS ou o teste ligados, redesenha a cada atualização da tela enquanto durar a interação.
     * Sem isso, o dedo parado por um instante deixa de gerar quadros e a pausa seria contada como engasgo.
     */
    var medindo = false
    private val fimInteracao = Runnable { interagindo = false; ouvinte?.aoInteragir(false) }

    private fun dp(v: Float) = v * resources.displayMetrics.density

    init {
        setBackgroundColor(Color.parseColor("#2B3038"))
        // A taxa da tela (120 Hz no movimento) é pedida pela PlantaActivity via TaxaDeQuadros.
    }

    // ================= Fonte e páginas =================

    fun definirFonte(f: FontePaginas, paginaInicial: Int = 0) {
        fonte = f
        irPara(paginaInicial.coerceIn(0, f.quantidade - 1))
    }

    fun irPara(p: Int) {
        val f = fonte ?: return
        if (p !in 0 until f.quantidade) return
        parar()
        pagina = p
        geracao.incrementAndGet()
        base = null; detalhe = null
        destaques = emptyList(); destaqueAtual = null
        ajustar()
        renderizarBase()
        ouvinte?.aoMudarPagina(p, f.quantidade)
    }

    fun ajustar() {
        val f = fonte ?: return
        if (width == 0 || height == 0) return
        val pw = f.largura(pagina); val ph = f.altura(pagina)
        escalaAjuste = min(width / pw, height / ph) * 0.97f
        matriz.setScale(escalaAjuste, escalaAjuste)
        matriz.postTranslate((width - pw * escalaAjuste) / 2f, (height - ph * escalaAjuste) / 2f)
        detalhe = null
        invalidate()
    }

    /** Volta à folha inteira com uma transição curta, para não perder a referência. */
    fun ajustarSuave() {
        val atual = Matrix(matriz)
        ajustar()
        val destino = Matrix(matriz)
        matriz.set(atual)
        animarPara(destino)
    }

    private var animacao: ValueAnimator? = null
    private fun animarPara(destino: Matrix) {
        parar()
        val de = FloatArray(9).also { matriz.getValues(it) }
        val para = FloatArray(9).also { destino.getValues(it) }
        val meio = FloatArray(9)
        animacao = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 220
            addUpdateListener {
                val t = it.animatedValue as Float
                for (i in 0 until 9) meio[i] = de[i] + (para[i] - de[i]) * t
                matriz.setValues(meio); mudou()
            }
            start()
        }
    }

    /** Interrompe inércia e transição: o dedo na tela manda. */
    private fun parar() {
        animacao?.cancel(); animacao = null
        rolador.forceFinished(true)
        removeCallbacks(animarRolagem)
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        if (fonte == null) return
        if (oldw == 0) { ajustar(); renderizarBase() } else {
            // mantém o centro visível ao girar o aparelho
            val centro = paraPagina(oldw / 2f, oldh / 2f)
            matriz.postTranslate(w / 2f - oldw / 2f, h / 2f - oldh / 2f)
            val novo = paraTela(centro[0], centro[1])
            matriz.postTranslate(w / 2f - novo[0], h / 2f - novo[1])
            escalaAjuste = min(w / fonte!!.largura(pagina), h / fonte!!.altura(pagina)) * 0.97f
            if (baseEscala < escalaAjuste * 1.5f) renderizarBase()
            agendarDetalhe()
            invalidate()
        }
    }

    private fun renderizarBase() {
        val f = fonte ?: return
        if (width == 0) return
        val g = geracao.get()
        val pw = f.largura(pagina); val ph = f.altura(pagina)
        // 2x a escala de ajuste à tela, limitado a 4096 px no lado maior (≈ 48 MB)
        val esc = min(escalaAjuste * 2f, 4096f / max(pw, ph))
        val bw = max(1, (pw * esc).roundToInt()); val bh = max(1, (ph * esc).roundToInt())
        val p = pagina
        executor.execute {
            if (g != geracao.get()) return@execute
            val bmp = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888)
            runCatching { f.renderizar(p, bmp, RectF(0f, 0f, pw, ph)) }
            val pronto = paraGpu(bmp)
            post {
                if (g == geracao.get() && p == pagina) { base = pronto; baseEscala = esc; invalidate(); agendarDetalhe() }
            }
        }
    }

    /** Bitmap de hardware: fica só na memória da GPU e evita reenvio de textura a cada quadro. */
    private fun paraGpu(b: Bitmap): Bitmap =
        runCatching { b.copy(Bitmap.Config.HARDWARE, false)?.also { b.recycle() } }.getOrNull() ?: b

    private fun agendarDetalhe() {
        removeCallbacks(detalheTarefa)
        postDelayed(detalheTarefa, 140)
    }

    private fun renderizarDetalhe() {
        val f = fonte ?: return
        if (width == 0 || base == null) return
        val esc = escala
        if (esc <= baseEscala * 1.05f) { if (detalhe != null) { detalhe = null; invalidate() }; return }
        val visivel = RectF(0f, 0f, width.toFloat(), height.toFloat())
        matriz.invert(inversa)
        inversa.mapRect(visivel)
        if (!visivel.intersect(0f, 0f, f.largura(pagina), f.altura(pagina))) return
        val dw = (visivel.width() * esc).roundToInt().coerceIn(1, width)
        val dh = (visivel.height() * esc).roundToInt().coerceIn(1, height)
        val g = geracao.incrementAndGet()
        val p = pagina
        val regiao = RectF(visivel)
        executor.execute {
            if (g != geracao.get()) return@execute
            val bmp = Bitmap.createBitmap(dw, dh, Bitmap.Config.ARGB_8888)
            val ok = runCatching { f.renderizar(p, bmp, regiao) }.isSuccess
            if (!ok) return@execute
            val pronto = paraGpu(bmp)
            post {
                if (g == geracao.get() && p == pagina) { detalhe = pronto; detalheRegiao.set(regiao); invalidate() }
            }
        }
    }

    // ================= Conversões =================

    fun paraPagina(x: Float, y: Float): FloatArray {
        matriz.invert(inversa)
        val pt = floatArrayOf(x, y); inversa.mapPoints(pt); return pt
    }

    fun paraTela(x: Float, y: Float): FloatArray { val pt = floatArrayOf(x, y); matriz.mapPoints(pt); return pt }

    /** Centraliza e aproxima um retângulo da página (ex.: resultado de busca). */
    fun mostrarRegiao(r: RectF) {
        val alvo = RectF(r); alvo.inset(-r.width() * 2f - 30f, -r.height() * 4f - 30f)
        val esc = min(width / alvo.width(), height / alvo.height()).coerceAtMost(escalaAjuste * 40f)
        matriz.setScale(esc, esc)
        matriz.postTranslate(width / 2f - alvo.centerX() * esc, height / 2f - alvo.centerY() * esc)
        invalidate(); agendarDetalhe()
    }

    // ================= Desenho =================

    override fun onDraw(c: Canvas) {
        val f = fonte ?: return
        val pw = f.largura(pagina); val ph = f.altura(pagina)
        c.save()
        c.concat(matriz)
        val s = 1f / escala
        c.drawRect(4f * s, 4f * s, pw + 4f * s, ph + 4f * s, pintaSombra)
        c.drawRect(0f, 0f, pw, ph, pintaFolha)
        base?.let { c.drawBitmap(it, null, RectF(0f, 0f, pw, ph), pintaBitmap) }
        detalhe?.let { c.drawBitmap(it, null, detalheRegiao, pintaBitmap) }
        for (r in destaques) c.drawRect(r, if (r == destaqueAtual) pintaDestaqueAtual else pintaDestaque)

        val pg = anotacoes?.paginas?.get(pagina)
        pg?.tracos?.forEach { desenharTraco(c, it.pontos, it.largura, it.cor) }
        tracoAtual?.let { desenharTraco(c, it.toFloatArray(), larguraTracoPagina(), corMarcacao) }
        c.restore()

        // medidas: linha na página, rótulo em tamanho fixo de tela
        val cal = pg?.calibracao
        pg?.medidas?.forEach { m -> desenharMedida(c, m.x1, m.y1, m.x2, m.y2, Medida.rotuloPlanta(m.comprimento, unidade, cal), pintaMedida) }
        val a = pontoA; val b = pontoB
        if (a != null && b != null) {
            val comp = Medida.distancia(a[0].toDouble(), a[1].toDouble(), b[0].toDouble(), b[1].toDouble())
            if (ferramenta == Ferramenta.CALIBRAR) desenharMedida(c, a[0], a[1], b[0], b[1], "Cota conhecida", pintaCalibrar)
            else desenharMedida(c, a[0], a[1], b[0], b[1], Medida.rotuloPlanta(comp, unidade, cal), pintaMedida)
        }
        pg?.fotos?.forEach { ft ->
            val t = paraTela(ft.x, ft.y)
            c.drawCircle(t[0], t[1], dp(13f), pintaFoto)
            c.drawText("📷", t[0] - dp(8f), t[1] + dp(6f), pintaRotulo)
        }
        cursor?.let { cp ->
            val r = dp(14f)
            c.drawLine(cp[0] - r, cp[1], cp[0] + r, cp[1], pintaCursor)
            c.drawLine(cp[0], cp[1] - r, cp[0], cp[1] + r, pintaCursor)
        }
        if (medindo && interagindo) postInvalidateOnAnimation()
    }

    private fun larguraTracoPagina(): Float {
        val pressao = if (pressaoN > 0) pressaoSoma / pressaoN else 0.5f
        return dp(1.5f + 3f * pressao) / escala
    }

    private val caminho = Path()
    private fun desenharTraco(c: Canvas, pts: FloatArray, largura: Float, cor: Int) {
        if (pts.size < 4) return
        caminho.reset()
        caminho.moveTo(pts[0], pts[1])
        var i = 2
        while (i + 1 < pts.size) { caminho.lineTo(pts[i], pts[i + 1]); i += 2 }
        pintaTraco.color = cor
        pintaTraco.strokeWidth = largura
        c.drawPath(caminho, pintaTraco)
    }

    private fun desenharMedida(c: Canvas, x1: Float, y1: Float, x2: Float, y2: Float, rotulo: String, p: Paint) {
        val a = paraTela(x1, y1); val b = paraTela(x2, y2)
        c.drawLine(a[0], a[1], b[0], b[1], p)
        pintaPonta.color = p.color
        c.drawCircle(a[0], a[1], dp(4.5f), pintaPonta)
        c.drawCircle(b[0], b[1], dp(4.5f), pintaPonta)
        val mx = (a[0] + b[0]) / 2f; val my = (a[1] + b[1]) / 2f
        val w = pintaRotulo.measureText(rotulo)
        val r = RectF(mx - w / 2 - dp(8f), my - dp(30f), mx + w / 2 + dp(8f), my - dp(6f))
        c.drawRoundRect(r, dp(6f), dp(6f), pintaRotuloFundo)
        c.drawText(rotulo, mx - w / 2, my - dp(12f), pintaRotulo)
    }

    // ================= Gestos =================

    private val pinca = Pinca()
    /** Houve dois dedos neste toque: soltar não lança a folha. */
    private var houveDois = false

    /** Dois dedos deslocam e ampliam juntos, desde o primeiro movimento. */
    private fun doisDedos(e: MotionEvent) {
        val p = pinca.passo(e) ?: return
        if (p.dedos < 2) return
        val alvo = (escala * p.fator).coerceIn(escalaAjuste * 0.5f, escalaAjuste * 80f)
        val fator = alvo / escala
        matriz.postTranslate(p.dx, p.dy)
        matriz.postScale(fator, fator, p.x, p.y)
        limitar(); mudou()
    }

    private val gestos = GestureDetector(ctx, object : GestureDetector.SimpleOnGestureListener() {
        override fun onDown(e: MotionEvent): Boolean { parar(); return true }
        override fun onScroll(e1: MotionEvent?, e2: MotionEvent, dx: Float, dy: Float): Boolean {
            if (e2.pointerCount > 1) return false
            matriz.postTranslate(-dx, -dy); limitar(); mudou(); return true
        }
        override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
            if (houveDois) return false
            parar()
            ultimoX = 0; ultimoY = 0
            rolador.fling(0, 0, vx.toInt(), vy.toInt(), -100000, 100000, -100000, 100000)
            postOnAnimation(animarRolagem); return true
        }
        /** Age ao soltar, para o segundo toque de um arrasto não disparar o zoom. */
        override fun onDoubleTapEvent(e: MotionEvent): Boolean {
            if (e.actionMasked != MotionEvent.ACTION_UP || houveDois || e.eventTime - e.downTime > 250) return false
            if (escala >= escalaAjuste * 1.8f) ajustarSuave() else {
                val fator = escalaAjuste * 3f / escala
                animarPara(Matrix(matriz).apply { postScale(fator, fator, e.x, e.y) })
            }
            return true
        }
        override fun onSingleTapConfirmed(e: MotionEvent): Boolean {
            val pg = anotacoes?.paginas?.get(pagina) ?: return false
            val toque = pg.fotos.minByOrNull { val t = paraTela(it.x, it.y); abs(t[0] - e.x) + abs(t[1] - e.y) } ?: return false
            val t = paraTela(toque.x, toque.y)
            if (abs(t[0] - e.x) < dp(28f) && abs(t[1] - e.y) < dp(28f)) { ouvinte?.aoTocarFoto(toque); return true }
            return false
        }
    }).apply { setIsLongpressEnabled(false) } // com toque longo ligado, segurar antes de arrastar travava a folha

    private var ultimoX = 0
    private var ultimoY = 0
    private val animarRolagem = object : Runnable {
        override fun run() {
            if (rolador.computeScrollOffset()) {
                matriz.postTranslate((rolador.currX - ultimoX).toFloat(), (rolador.currY - ultimoY).toFloat())
                ultimoX = rolador.currX; ultimoY = rolador.currY
                limitar(); mudou()
                postOnAnimation(this)
            }
        }
    }

    /** Não deixa a folha sumir da tela. */
    private fun limitar() {
        val f = fonte ?: return
        val r = RectF(0f, 0f, f.largura(pagina), f.altura(pagina)); matriz.mapRect(r)
        val folga = min(width, height) * 0.35f
        var dx = 0f; var dy = 0f
        if (r.right < folga) dx = folga - r.right
        if (r.left > width - folga) dx = width - folga - r.left
        if (r.bottom < folga) dy = folga - r.bottom
        if (r.top > height - folga) dy = height - folga - r.top
        if (dx != 0f || dy != 0f) matriz.postTranslate(dx, dy)
    }

    private fun mudou() {
        if (!interagindo) { interagindo = true; ouvinte?.aoInteragir(true) }
        removeCallbacks(fimInteracao)
        postDelayed(fimInteracao, 300)
        invalidate()
        agendarDetalhe()
    }

    override fun onHoverEvent(e: MotionEvent): Boolean {
        if (e.getToolType(0) == MotionEvent.TOOL_TYPE_STYLUS && ferramenta != Ferramenta.NAVEGAR) {
            cursor = if (e.actionMasked == MotionEvent.ACTION_HOVER_EXIT) null else floatArrayOf(e.x, e.y)
            invalidate()
            return true
        }
        return super.onHoverEvent(e)
    }

    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (e.actionMasked == MotionEvent.ACTION_DOWN) {
            val tipo = e.getToolType(0)
            val caneta = tipo == MotionEvent.TOOL_TYPE_STYLUS
            val apertado = caneta && e.buttonState and (MotionEvent.BUTTON_STYLUS_PRIMARY or MotionEvent.BUTTON_SECONDARY) != 0
            toqueAnulado = apertado && medindoComFerramenta
            val botaoCaneta = apertado && !medindoComFerramenta
            rotaFerramenta = ferramenta != Ferramenta.NAVEGAR && !botaoCaneta && (caneta || dedoUsaFerramenta)
            rotaNavegar = !rotaFerramenta
        }
        // segundo dedo durante uma ferramenta com o dedo: cancela e navega
        if (rotaFerramenta && e.pointerCount > 1 && e.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) {
            cancelarFerramenta(); rotaFerramenta = false; rotaNavegar = true; houveDois = true
            pinca.reiniciar()
        }
        if (rotaFerramenta) return toqueAnulado || toqueFerramenta(e)
        if (e.actionMasked == MotionEvent.ACTION_DOWN) houveDois = false
        if (e.pointerCount > 1) houveDois = true
        doisDedos(e)
        gestos.onTouchEvent(e)
        return true
    }

    /** Botão da S Pen: descarta a linha que está sendo traçada ou, sem traço em andamento, a última medida. */
    fun desfazerPeloBotao() {
        if (!medindoComFerramenta) return
        if (pontoA != null) {
            toqueAnulado = true
            cancelarFerramenta()
        } else if (ferramenta == Ferramenta.MEDIR && anotacoes?.paginas?.get(pagina)?.desfazerMedida() == true) {
            ouvinte?.aoMudarAnotacoes()
        }
    }

    private fun cancelarFerramenta() {
        pontoA = null; pontoB = null; tracoAtual = null; lupa?.dismiss(); invalidate()
    }

    private fun toqueFerramenta(e: MotionEvent): Boolean {
        val p = paraPagina(e.x, e.y)
        cursor = floatArrayOf(e.x, e.y)
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                when (ferramenta) {
                    Ferramenta.MEDIR, Ferramenta.CALIBRAR -> { pontoA = p; pontoB = p }
                    Ferramenta.MARCAR -> { tracoAtual = mutableListOf(p[0], p[1]); pressaoSoma = e.pressure; pressaoN = 1 }
                    else -> {}
                }
            }
            MotionEvent.ACTION_MOVE -> {
                when (ferramenta) {
                    Ferramenta.MEDIR, Ferramenta.CALIBRAR -> {
                        pontoB = p
                        lupa?.show(e.x, e.y, e.x, e.y - dp(110f))
                    }
                    Ferramenta.MARCAR -> {
                        // usa os pontos históricos: a S Pen entrega amostras a cada ~4 ms
                        for (h in 0 until e.historySize) {
                            val ph = paraPagina(e.getHistoricalX(h), e.getHistoricalY(h))
                            tracoAtual?.addAll(listOf(ph[0], ph[1]))
                        }
                        tracoAtual?.addAll(listOf(p[0], p[1]))
                        pressaoSoma += e.pressure; pressaoN++
                    }
                    else -> {}
                }
            }
            MotionEvent.ACTION_UP -> {
                lupa?.dismiss()
                val pg = anotacoes?.pagina(pagina)
                when (ferramenta) {
                    Ferramenta.MEDIR -> {
                        val a = pontoA
                        if (a != null && pg != null && paraTelaDist(a, p) > dp(6f)) {
                            pg.adicionar(LinhaMedida(a[0], a[1], p[0], p[1])); ouvinte?.aoMudarAnotacoes()
                        }
                    }
                    Ferramenta.CALIBRAR -> {
                        val a = pontoA
                        if (a != null && paraTelaDist(a, p) > dp(12f)) {
                            ouvinte?.aoPedirCalibracao(Medida.distancia(a[0].toDouble(), a[1].toDouble(), p[0].toDouble(), p[1].toDouble()))
                        }
                    }
                    Ferramenta.MARCAR -> tracoAtual?.let {
                        if (it.size >= 4 && pg != null) {
                            pg.adicionar(Traco(corMarcacao, larguraTracoPagina(), it.toFloatArray())); ouvinte?.aoMudarAnotacoes()
                        }
                    }
                    Ferramenta.FOTO -> ouvinte?.aoPedirFoto(p[0], p[1])
                    else -> {}
                }
                pontoA = null; pontoB = null; tracoAtual = null
                if (e.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) cursor = null
            }
            MotionEvent.ACTION_CANCEL -> cancelarFerramenta()
        }
        invalidate()
        return true
    }

    private fun paraTelaDist(a: FloatArray, b: FloatArray): Float {
        val ta = paraTela(a[0], a[1]); val tb = paraTela(b[0], b[1])
        return Math.hypot((ta[0] - tb[0]).toDouble(), (ta[1] - tb[1]).toDouble()).toFloat()
    }

    /** Resolução efetiva de desenho (para o registro de desempenho). */
    fun descricaoResolucao(): String = "${width}x${height} px (folha base ${base?.width ?: 0}x${base?.height ?: 0}, detalhe ${detalhe?.width ?: 0}x${detalhe?.height ?: 0})"

    fun encerrar() {
        geracao.incrementAndGet()
        executor.execute { runCatching { fonte?.close() } }
        executor.shutdown()
    }

    /** Executa na thread de renderização (a única que pode usar a fonte). */
    fun naThreadDeRender(bloco: (FontePaginas) -> Unit) {
        val f = fonte ?: return
        executor.execute { bloco(f) }
    }
}
