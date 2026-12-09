package app.refrigeracao.campo.relogio.complicacoes

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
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
    private const val GRADE = 0x3394A9B0

    /** Desenha o gráfico (fundo transparente) para a complicação de imagem. */
    fun desenhar(p: List<Ponto>, agora: Long, largura: Int = 540, altura: Int = 148): Bitmap {
        val bmp = Bitmap.createBitmap(largura, altura, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val w = largura.toFloat(); val h = altura.toFloat()
        val grade = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = GRADE; strokeWidth = 2f; style = Paint.Style.STROKE
            pathEffect = DashPathEffect(floatArrayOf(4f, 8f), 0f)
        }
        for (i in 0..2) { val y = h * (0.1f + 0.4f * i); c.drawLine(0f, y, w, y, grade) }
        for (i in 1..4) { val x = w * i / 5f; c.drawLine(x, 0f, x, h, grade) }

        val inicio = agora - JANELA_MS
        val xs = p.map { ((it.t - inicio).toFloat() / JANELA_MS * w).coerceIn(0f, w) }
        when (modo(p)) {
            Modo.PRESSOES -> {
                curva(c, xs, escala(p.map { it.alta }, h * 0.08f, h * 0.46f, 10f), ALTA, h * 0.5f)
                curva(c, xs, escala(p.map { it.baixa }, h * 0.56f, h * 0.94f, 6f), BAIXA, h)
            }
            Modo.VACUO -> {
                val logs = p.map { if (it.micron.isNaN()) Float.NaN else log10(max(it.micron, 1f)) }
                curva(c, xs, escala(logs, h * 0.08f, h * 0.94f, 0.3f), VACUO, h)
            }
            Modo.VAZIO -> Unit
        }
        return bmp
    }

    /** Linha com brilho, área preenchida em degradê até [chao] e ponto aceso no último valor. */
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
        val transparente = cor and 0x00FFFFFF
        c.drawPath(area, Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.FILL
            shader = LinearGradient(0f, topo, 0f, chao, (cor and 0x00FFFFFF) or 0x55000000, transparente, Shader.TileMode.CLAMP)
        })
        val traco = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
        }
        c.drawPath(linha, traco.apply { color = (cor and 0x00FFFFFF) or 0x40000000; strokeWidth = 12f })
        c.drawPath(linha, traco.apply { color = cor; strokeWidth = 4f })
        val ponto = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
        c.drawCircle(ultimoX, ultimoY, 14f, ponto.apply { color = (cor and 0x00FFFFFF) or 0x40000000 })
        c.drawCircle(ultimoX, ultimoY, 7f, ponto.apply { color = cor })
    }

    /** Curvas de exemplo para o editor do mostrador. */
    fun exemplo(agora: Long): List<Ponto> = (0..120).map { i ->
        val t = agora - JANELA_MS + i * PASSO_MS
        val s = kotlin.math.sin(i / 9.0).toFloat()
        Ponto(t, 118f + 4 * s + i * 0.02f, 330f + 9 * kotlin.math.sin(i / 13.0).toFloat() + i * 0.05f, Float.NaN)
    }
}
