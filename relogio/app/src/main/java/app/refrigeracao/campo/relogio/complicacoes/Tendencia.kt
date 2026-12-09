package app.refrigeracao.campo.relogio.complicacoes

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.graphics.Typeface
import app.refrigeracao.campo.relogio.dados.Leituras
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min

/**
 * Os últimos 10 minutos das leituras (um ponto a cada 5 s), guardados mesmo com o app fechado,
 * para o gráfico do mostrador. Pressões: alta na faixa de cima, baixa na de baixo, cada uma na
 * própria escala. Só vacuômetro ligado: a curva do vácuo em escala logarítmica.
 */
object Tendencia {
    const val JANELA_MS = 10 * 60_000L
    const val PASSO_MS = 5_000L

    data class Ponto(val t: Long, val baixa: Float, val alta: Float, val micron: Float)

    private val pontos = ArrayDeque<Ponto>()

    /** Guarda a leitura se já passou [PASSO_MS] desde o último ponto. */
    @Synchronized
    fun anotar(l: Leituras?, agora: Long): Boolean {
        if (l == null) return false
        if (pontos.isNotEmpty() && agora - pontos.last().t < PASSO_MS) return false
        if (pontos.isNotEmpty() && agora < pontos.last().t) pontos.clear() // relógio do sistema voltou
        val m = l.manifold?.takeIf { it.conectado }
        val v = l.vacuometro?.takeIf { it.conectado }
        pontos.addLast(Ponto(agora, m?.pBaixa.f(), m?.pAlta.f(), v?.micron.f()))
        while (pontos.isNotEmpty() && agora - pontos.first().t > JANELA_MS) pontos.removeFirst()
        return true
    }

    @Synchronized
    fun pontos(): List<Ponto> = pontos.toList()

    @Synchronized
    fun zerar() = pontos.clear()

    private fun Double?.f(): Float = this?.toFloat() ?: Float.NaN

    enum class Modo { PRESSOES, VACUO, VAZIO }

    fun modo(p: List<Ponto>): Modo = when {
        p.any { !it.baixa.isNaN() || !it.alta.isNaN() } -> Modo.PRESSOES
        p.any { !it.micron.isNaN() } -> Modo.VACUO
        else -> Modo.VAZIO
    }

    /**
     * Posições verticais (0 = topo, 1 = base) de uma série dentro da faixa [topo]..[base],
     * na escala dos próprios valores, com folga mínima de [folga] para o ruído não virar serra.
     */
    fun escala(valores: List<Float>, topo: Float, base: Float, folga: Float): List<Float> {
        val bons = valores.filter { !it.isNaN() }
        if (bons.isEmpty()) return valores.map { Float.NaN }
        var lo = bons.min(); var hi = bons.max()
        if (hi - lo < folga) { val meio = (hi + lo) / 2; lo = meio - folga / 2; hi = meio + folga / 2 }
        return valores.map { if (it.isNaN()) Float.NaN else base - (it - lo) / (hi - lo) * (base - topo) }
    }

    // Cores do tema HUD Ciano (iguais às do mostrador).
    private const val BAIXA = 0xFF00D0FC.toInt()
    private const val ALTA = 0xFFFF7062.toInt()
    private const val VACUO = 0xFF46DA89.toInt()
    private const val TEXTO = 0xFFECF3F5.toInt()
    private const val APAGADO = 0xFF88989E.toInt()
    private const val LINHA = 0x3894A9B0

    /** Tamanho da imagem (o dobro do quadro de 300×96 do mostrador) e a área do gráfico dentro dela. */
    const val LARGURA = 600
    const val ALTURA = 192
    private const val ESQ = 52f
    private const val TOPO = 12f
    private const val DIR = 576f
    private const val BASE = 160f

    /**
     * Desenha o gráfico como na tela Manifold do protótipo: eixos finos, grade pontilhada, linhas com
     * brilho leve, área em degradê, ponto aceso no último valor e as legendas (máximo, mínimo, −10 min, AGORA).
     * Fundo transparente.
     */
    fun desenhar(p: List<Ponto>, agora: Long, fonte: Typeface? = null): Bitmap {
        val bmp = Bitmap.createBitmap(LARGURA, ALTURA, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val w = DIR - ESQ; val h = BASE - TOPO
        val eixo = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = LINHA; strokeWidth = 2f; style = Paint.Style.STROKE }
        c.drawLine(ESQ, TOPO, ESQ, BASE, eixo)
        c.drawLine(ESQ, BASE, DIR, BASE, eixo)
        val grade = Paint(eixo).apply { pathEffect = DashPathEffect(floatArrayOf(4f, 8f), 0f); alpha = 0x28 }
        for (i in 1..3) { val y = TOPO + h * i / 4f; c.drawLine(ESQ, y, DIR, y, grade) }
        for (i in 1..4) { val x = ESQ + w * i / 5f; c.drawLine(x, TOPO, x, BASE, grade) }

        val legenda = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = APAGADO; textSize = 17f; typeface = fonte ?: Typeface.MONOSPACE
        }
        legenda.textAlign = Paint.Align.CENTER
        c.drawText("−10 min", ESQ + w / 2, BASE + 24f, legenda)
        legenda.textAlign = Paint.Align.RIGHT
        c.drawText("AGORA", DIR, BASE + 24f, legenda)

        val inicio = agora - JANELA_MS
        val xs = p.map { ESQ + ((it.t - inicio).toFloat() / JANELA_MS * w).coerceIn(0f, w) }
        val faixa = { a: Float, b: Float -> TOPO + h * a to TOPO + h * b }
        var maximo: String? = null; var minimo: String? = null
        when (modo(p)) {
            Modo.PRESSOES -> {
                val (t1, b1) = faixa(0.08f, 0.45f); val (t2, b2) = faixa(0.55f, 0.92f)
                curva(c, xs, escala(p.map { it.alta }, t1, b1, 10f), ALTA, BASE)
                curva(c, xs, escala(p.map { it.baixa }, t2, b2, 6f), BAIXA, BASE)
                maximo = p.map { it.alta }.filter { !it.isNaN() }.maxOrNull()?.let { Math.round(it).toString() }
                minimo = p.map { it.baixa }.filter { !it.isNaN() }.minOrNull()?.let { Math.round(it).toString() }
            }
            Modo.VACUO -> {
                val logs = p.map { if (it.micron.isNaN()) Float.NaN else log10(max(it.micron, 1f)) }
                val (t1, b1) = faixa(0.08f, 0.92f)
                curva(c, xs, escala(logs, t1, b1, 0.3f), VACUO, BASE)
                val bons = p.map { it.micron }.filter { !it.isNaN() }
                maximo = bons.maxOrNull()?.let { milhar(it) }
                minimo = bons.minOrNull()?.let { milhar(it) }
            }
            Modo.VAZIO -> {
                legenda.textAlign = Paint.Align.CENTER
                c.drawText("sem leituras", ESQ + w / 2, TOPO + h / 2 + 6f, legenda)
            }
        }
        legenda.textAlign = Paint.Align.RIGHT
        maximo?.let { c.drawText(it, ESQ - 8f, TOPO + 12f, legenda) }
        minimo?.let { c.drawText(it, ESQ - 8f, BASE, legenda) }
        return bmp
    }

    private fun milhar(x: Float): String = String.format(java.util.Locale.forLanguageTag("pt-BR"), "%,d", Math.round(x))

    /** Linha com brilho leve, área em degradê até [chao] e ponto aceso (com borda clara) no último valor. */
    private fun curva(c: Canvas, xs: List<Float>, ys: List<Float>, cor: Int, chao: Float) {
        val linha = Path(); val area = Path()
        var aberta = false; var x0 = 0f; var ultimoX = Float.NaN; var ultimoY = Float.NaN
        var topo = chao
        fun fecharArea() { if (aberta) { area.lineTo(ultimoX, chao); area.lineTo(x0, chao); area.close() } }
        for (i in xs.indices) {
            val y = ys[i]
            if (y.isNaN()) { fecharArea(); aberta = false; continue }
            val x = xs[i]
            if (!aberta) { linha.moveTo(x, y); area.moveTo(x, chao); area.lineTo(x, y); x0 = x; aberta = true }
            else { linha.lineTo(x, y); area.lineTo(x, y) }
            ultimoX = x; ultimoY = y; topo = min(topo, y)
        }
        fecharArea()
        if (ultimoX.isNaN()) return
        val rgb = cor and 0x00FFFFFF
        c.drawPath(area, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            shader = LinearGradient(0f, topo, 0f, chao, rgb or 0x30000000, rgb, Shader.TileMode.CLAMP)
        })
        val traco = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
        }
        c.drawPath(linha, traco.apply { color = rgb or 0x38000000; strokeWidth = 10f })
        c.drawPath(linha, traco.apply { color = cor; strokeWidth = 4f })
        val ponto = Paint(Paint.ANTI_ALIAS_FLAG)
        c.drawCircle(ultimoX, ultimoY, 13f, ponto.apply { style = Paint.Style.FILL; color = rgb or 0x40000000 })
        c.drawCircle(ultimoX, ultimoY, 7f, ponto.apply { color = cor })
        c.drawCircle(ultimoX, ultimoY, 7f, ponto.apply { style = Paint.Style.STROKE; strokeWidth = 2.8f; color = TEXTO })
    }

    /** Curvas de exemplo para o editor do mostrador. */
    fun exemplo(agora: Long): List<Ponto> = (0..120).map { i ->
        val t = agora - JANELA_MS + i * PASSO_MS
        val s = kotlin.math.sin(i / 9.0).toFloat()
        Ponto(t, 118f + 4 * s + i * 0.02f, 330f + 9 * kotlin.math.sin(i / 13.0).toFloat() + i * 0.05f, Float.NaN)
    }
}
