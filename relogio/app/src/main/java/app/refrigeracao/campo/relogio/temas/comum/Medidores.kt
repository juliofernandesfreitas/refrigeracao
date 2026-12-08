package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.temas.LocalContexto
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Converte um valor em posição (0..1) por trechos entre marcas: serve para escala linear,
 * invertida (5.000 → 100 mícron) ou "quase logarítmica" do vácuo, como nas referências.
 */
class Escala(private val pares: List<Pair<Double, Float>>) {
    constructor(vararg p: Pair<Double, Float>) : this(p.toList())

    fun fracao(v: Double?): Float {
        if (v == null || v.isNaN()) return 0f
        val ord = pares.sortedBy { it.first }
        if (v <= ord.first().first) return ord.first().second
        if (v >= ord.last().first) return ord.last().second
        for (k in 1 until ord.size) {
            val (v0, f0) = ord[k - 1]; val (v1, f1) = ord[k]
            if (v <= v1) return f0 + ((v - v0) / (v1 - v0)).toFloat() * (f1 - f0)
        }
        return ord.last().second
    }

    companion object {
        fun linear(min: Double, max: Double) = Escala(min to 0f, max to 1f)
        /** Marcas igualmente espaçadas na ordem dada (a primeira fica em 0). */
        fun marcas(vararg v: Double) = Escala(v.mapIndexed { i, x -> x to i.toFloat() / (v.size - 1) })
    }
}

/**
 * Move o ponteiro/arco até o novo valor. O número mostrado na tela é sempre a leitura real;
 * só o desenho anda suave. Em economia de energia (e nas miniaturas) pula direto.
 */
@Composable
fun animar(alvo: Float, rotulo: String = "medidor"): Float {
    val economia = LocalContexto.current.economia
    val v by animateFloatAsState(alvo.coerceIn(0f, 1f), if (economia) snap() else tween(650), label = rotulo)
    return v
}

fun gradienteArco(c1: Color, c2: Color, inicio: Float, varredura: Float, centro: Offset): Brush {
    val i = ((inicio % 360f) + 360f) % 360f
    val f = (i + varredura) % 360f
    // Paradas em ordem de ângulo (0 = leste, sentido horário), com a cor certa no começo e no fim do arco.
    val p = if (i + varredura <= 360f) {
        listOf(0f to c1, i / 360f to c1, (i + varredura) / 360f to c2, 1f to c2)
    } else {
        val meio = lerp(c1, c2, (360f - i) / varredura)
        listOf(0f to meio, f / 360f to c2, i / 360f to c1, 1f to meio)
    }
    return Brush.sweepGradient(*p.toTypedArray(), center = centro)
}

/**
 * Arco de valor (LP/HP, vácuo): trilho apagado, arco cheio até o valor com degradê e brilho opcional.
 */
@Composable
fun Arco(
    fracao: Float,
    cor: Color,
    corFim: Color,
    trilho: Color,
    modifier: Modifier = Modifier,
    inicio: Float = 160f,
    varredura: Float = 220f,
    espessuraCw: Float = 2.6f,
    brilho: Float = 0.4f,
    pontaRedonda: Boolean = true,
    corTrilhoFim: Color? = null,
) {
    val f = animar(fracao)
    val cw = with(LocalDensity.current) { LocalCw.current.toPx() }
    Canvas(modifier) {
        val w = espessuraCw * cw
        val d = size.minDimension - w - (if (brilho > 0) w * 0.8f else 0f)
        val tl = Offset((size.width - d) / 2f, (size.height - d) / 2f)
        val cap = if (pontaRedonda) StrokeCap.Round else StrokeCap.Butt
        val trilhoPincel = if (corTrilhoFim != null) gradienteArco(trilho, corTrilhoFim, inicio, varredura, center) else Brush.linearGradient(listOf(trilho, trilho))
        drawArc(trilhoPincel, inicio, varredura, false, tl, Size(d, d), style = Stroke(w, cap = cap))
        if (f > 0.002f) {
            val pincel = gradienteArco(cor, corFim, inicio, varredura, center)
            if (brilho > 0f) drawArc(cor.copy(alpha = 0.22f * brilho), inicio, varredura * f, false, tl, Size(d, d), style = Stroke(w * 2.1f, cap = cap))
            drawArc(pincel, inicio, varredura * f, false, tl, Size(d, d), style = Stroke(w, cap = cap))
        }
    }
}

/**
 * Manômetro com escala numerada: trilho, arco cheio até o valor, marcas maiores e menores, números e
 * ponteiro opcional. As marcas são (posição 0..1, texto).
 */
@Composable
fun Manometro(
    fracao: Float,
    cor: Color,
    corFim: Color,
    trilho: Color,
    marcas: List<Pair<Float, String>>,
    modifier: Modifier = Modifier,
    inicio: Float = 150f,
    varredura: Float = 240f,
    espessuraCw: Float = 2.2f,
    corRotulo: Color = Color(0xFFE6EAF0),
    rotuloCw: Float = 2.3f,
    rotuloRaio: Float = 0.70f,
    menores: Int = 4,
    corMarcas: Color = Color(0xCCFFFFFF),
    ponteiro: Color? = null,
    preencher: Boolean = true,
    brilho: Float = 0.4f,
    marcasPorFora: Boolean = false,
    pesoRotulo: FontWeight = FontWeight.Medium,
    /** Onde o ponteiro começa (fração do raio): > 0 deixa o centro livre para o valor. */
    ponteiroInicio: Float = 0f,
) {
    val f = animar(fracao)
    val cw = with(LocalDensity.current) { LocalCw.current.toPx() }
    val medidor = rememberTextMeasurer()
    val estilo = TextStyle(color = corRotulo, fontSize = with(LocalDensity.current) { (rotuloCw * cw).toSp() }, fontWeight = pesoRotulo, fontFeatureSettings = "tnum")
    Canvas(modifier) {
        val w = espessuraCw * cw
        val r = size.minDimension / 2f - w / 2f - (if (marcasPorFora) 2.4f * cw else 0f)
        val c = center
        val tl = Offset(c.x - r, c.y - r)
        drawArc(trilho, inicio, varredura, false, tl, Size(2 * r, 2 * r), style = Stroke(w, cap = StrokeCap.Butt))
        if (preencher && f > 0.002f) {
            if (brilho > 0f) drawArc(cor.copy(alpha = 0.22f * brilho), inicio, varredura * f, false, tl, Size(2 * r, 2 * r), style = Stroke(w * 2f))
            drawArc(gradienteArco(cor, corFim, inicio, varredura, c), inicio, varredura * f, false, tl, Size(2 * r, 2 * r), style = Stroke(w, cap = StrokeCap.Butt))
        }
        // Marcas
        val total = (marcas.size - 1) * (menores + 1)
        val rMarca = if (marcasPorFora) r + w * 0.5f + 0.6f * cw else r - w * 0.5f - 0.5f * cw
        for (k in 0..total) {
            val maior = k % (menores + 1) == 0
            val a = (inicio + varredura * k / total) * PI.toFloat() / 180f
            val l = (if (maior) 2.0f else 1.1f) * cw
            val dir = if (marcasPorFora) 1f else -1f
            drawLine(
                if (maior) corMarcas else corMarcas.copy(alpha = corMarcas.alpha * 0.55f),
                Offset(c.x + cos(a) * rMarca, c.y + sin(a) * rMarca),
                Offset(c.x + cos(a) * (rMarca + dir * l), c.y + sin(a) * (rMarca + dir * l)),
                (if (maior) 0.45f else 0.3f) * cw,
            )
        }
        for ((pos, texto) in marcas) {
            if (texto.isEmpty()) continue
            val a = (inicio + varredura * pos) * PI.toFloat() / 180f
            val rr = size.minDimension / 2f * rotuloRaio
            val m = medidor.measure(texto, estilo)
            drawText(m, topLeft = Offset(c.x + cos(a) * rr - m.size.width / 2f, c.y + sin(a) * rr - m.size.height / 2f))
        }
        if (ponteiro != null) desenharPonteiro(c, inicio + varredura * f, r * 0.92f, ponteiro, cw, ponteiroInicio)
    }
}

fun DrawScope.desenharPonteiro(c: Offset, graus: Float, comprimento: Float, cor: Color, cw: Float, inicio: Float = 0f) {
    val a = graus * PI.toFloat() / 180f
    val ponta = Offset(c.x + cos(a) * comprimento, c.y + sin(a) * comprimento)
    val cauda = if (inicio > 0f) Offset(c.x + cos(a) * comprimento * inicio, c.y + sin(a) * comprimento * inicio)
        else Offset(c.x - cos(a) * comprimento * 0.12f, c.y - sin(a) * comprimento * 0.12f)
    drawLine(cor.copy(alpha = 0.3f), cauda, ponta, 1.6f * cw, StrokeCap.Round)
    drawLine(cor, cauda, ponta, 0.85f * cw, StrokeCap.Round)
    if (inicio > 0f) return
    drawCircle(cor, 1.5f * cw, c)
    drawCircle(Color.Black, 0.6f * cw, c)
}

/** Anel de marcas do tema original (HUD): risquinhos, os "acesos" na cor do canal. */
@Composable
fun AnelMarcas(
    n: Int,
    acesas: Float,
    cor: Color,
    apagada: Color,
    modifier: Modifier = Modifier,
    comprimentoCw: Float = 1.6f,
    espessuraCw: Float = 0.32f,
    inicio: Float = -90f,
    varredura: Float = 360f,
    maiorCada: Int = 0,
) {
    val cw = with(LocalDensity.current) { LocalCw.current.toPx() }
    val f = animar(acesas, "anel")
    Canvas(modifier) {
        val r = size.minDimension / 2f
        for (k in 0 until n) {
            val p = k.toFloat() / (if (varredura >= 360f) n else (n - 1)).toFloat()
            val a = (inicio + varredura * p) * PI.toFloat() / 180f
            val maior = maiorCada > 0 && k % maiorCada == 0
            val l = comprimentoCw * cw * (if (maior) 1.5f else 1f)
            val acesa = p <= f && f > 0f
            drawLine(
                if (acesa) cor else apagada,
                Offset(center.x + cos(a) * (r - l), center.y + sin(a) * (r - l)),
                Offset(center.x + cos(a) * r, center.y + sin(a) * r),
                espessuraCw * cw * (if (maior) 1.4f else 1f),
            )
        }
    }
}
