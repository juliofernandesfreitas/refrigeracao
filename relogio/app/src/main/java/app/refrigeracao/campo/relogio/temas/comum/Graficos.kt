package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import app.refrigeracao.campo.relogio.monitor.Serie
import app.refrigeracao.campo.relogio.tema.LocalCw
import androidx.compose.ui.platform.LocalDensity

/** Uma linha do gráfico: só as amostras recebidas, ligadas em ordem (sem curva inventada entre elas). */
class Linha(
    val serie: Serie,
    val cor: Color,
    val preencher: Boolean = false,
    val espessuraCw: Float = 0.6f,
    val ponto: Boolean = true,
    val corPonto: Color = Color.White,
)

data class EixoY(val min: Float, val max: Float, val marcas: List<Float>, val unidade: String? = null, val unidadeEmCima: Boolean = true)

/** Eixo Y que acompanha os dados, com marcas "redondas" (passo 1, 2, 5 × 10ⁿ). */
fun eixoAuto(series: List<Serie>, minimoFaixa: Float, marcas: Int = 5, unidade: String? = null, emCima: Boolean = true, fixoMin: Float? = null): EixoY {
    var mn = Float.MAX_VALUE; var mx = -Float.MAX_VALUE
    for (s in series) for (v in s.valores) if (!v.isNaN()) { if (v < mn) mn = v; if (v > mx) mx = v }
    if (mn == Float.MAX_VALUE) { mn = 0f; mx = minimoFaixa }
    val meio = (mn + mx) / 2f
    var faixa = (mx - mn).coerceAtLeast(minimoFaixa) * 1.12f
    val lo = meio - faixa / 2f; val hi = meio + faixa / 2f
    if (marcas <= 2) {
        // Só as pontas: a faixa real dos dados, com folga, arredondada ao inteiro.
        var a = if (faixa > 10f) Math.floor(lo.toDouble()).toFloat() else lo
        if (fixoMin != null && a < fixoMin) a = fixoMin
        val b = if (faixa > 10f) Math.ceil(hi.toDouble()).toFloat() else hi
        return EixoY(a, b, listOf(a, b), unidade, emCima)
    }
    // Passo "redondo" (1, 2, 2,5, 5 × 10ⁿ) que cubra a faixa inteira com o número de marcas pedido.
    val bruto = faixa / (marcas - 1)
    var pot = Math.pow(10.0, Math.floor(Math.log10(bruto.toDouble()))).toFloat()
    val nobres = listOf(1f, 2f, 2.5f, 5f)
    var i = nobres.indexOfFirst { it * pot >= bruto }.let { if (it < 0) { pot *= 10f; 0 } else it }
    var passo: Float; var inicio: Float
    while (true) {
        passo = nobres[i] * pot
        inicio = Math.floor((lo / passo).toDouble()).toFloat() * passo
        if (fixoMin != null && inicio < fixoMin) inicio = fixoMin
        if (inicio + passo * (marcas - 1) >= hi) break
        i++; if (i == nobres.size) { i = 0; pot *= 10f }
    }
    faixa = passo * (marcas - 1)
    return EixoY(inicio, inicio + faixa, List(marcas) { inicio + it * passo }, unidade, emCima)
}

@Composable
fun Grafico(
    linhas: List<Linha>,
    y: EixoY,
    xRotulos: List<String>,
    janelaMs: Long,
    agora: Long,
    modifier: Modifier = Modifier,
    corRotulo: Color = Color(0xFFD5DCE6),
    grade: Color = Color(0x26FFFFFF),
    gradeVertical: Boolean = true,
    brilho: Float = 0.5f,
    moldura: Color? = null,
    fundo: Brush? = null,
    rotuloCw: Float = 2.35f,
    margemEsquerdaCw: Float = 6.2f,
    margemBaixoCw: Float = 3.6f,
    tracejada: Boolean = false,
    fonte: FontFamily = FontFamily.Default,
    formatoY: (Float) -> String = { v -> if (v == v.toInt().toFloat()) v.toInt().toString() else String.format("%.1f", v) },
) {
    val medidor = rememberTextMeasurer()
    val cw = with(LocalDensity.current) { LocalCw.current.toPx() }
    val estiloTexto = TextStyle(color = corRotulo, fontSize = with(LocalDensity.current) { (rotuloCw * cw).toSp() }, fontFamily = fonte, fontWeight = FontWeight.Medium)
    Canvas(modifier) {
        val esq = margemEsquerdaCw * cw
        val baixo = margemBaixoCw * cw
        val topo = if (y.unidade != null && y.unidadeEmCima) rotuloCw * cw * 1.25f else rotuloCw * cw * 0.55f
        val area = Size(size.width - esq - cw * 0.6f, size.height - baixo - topo)
        val origem = Offset(esq, topo)
        fun py(v: Float) = origem.y + area.height * (1f - ((v - y.min) / (y.max - y.min)).coerceIn(-0.02f, 1.02f))
        fun px(t: Long) = origem.x + area.width * ((t - (agora - janelaMs)).toFloat() / janelaMs).coerceIn(0f, 1f)

        if (fundo != null) drawRect(fundo, origem, area)
        // Grade
        for (m in y.marcas) drawLine(grade, Offset(origem.x, py(m)), Offset(origem.x + area.width, py(m)), 1f)
        if (gradeVertical) for (k in 1 until (xRotulos.size.coerceAtLeast(2) - 1)) {
            val x = origem.x + area.width * k / (xRotulos.size - 1)
            drawLine(grade, Offset(x, origem.y), Offset(x, origem.y + area.height), 1f)
        }
        if (moldura != null) drawRect(moldura, origem, area, style = Stroke(1.2f))
        else {
            drawLine(grade.copy(alpha = (grade.alpha * 2.2f).coerceAtMost(1f)), Offset(origem.x, origem.y), Offset(origem.x, origem.y + area.height), 1.2f)
            drawLine(grade.copy(alpha = (grade.alpha * 2.2f).coerceAtMost(1f)), Offset(origem.x, origem.y + area.height), Offset(origem.x + area.width, origem.y + area.height), 1.2f)
        }
        // Rótulos
        for (m in y.marcas) rotulo(medidor, formatoY(m), estiloTexto, Offset(origem.x - cw * 0.8f, py(m)), alinhar = 1f)
        if (y.unidade != null) {
            if (y.unidadeEmCima) rotulo(medidor, y.unidade, estiloTexto, Offset(origem.x - cw * 0.8f, topo - rotuloCw * cw * 0.75f), alinhar = 1f)
            else rotulo(medidor, y.unidade, estiloTexto, Offset(origem.x - cw * 0.8f, origem.y + area.height + rotuloCw * cw * 0.95f), alinhar = 1f)
        }
        xRotulos.forEachIndexed { k, r ->
            val x = origem.x + area.width * k / (xRotulos.size - 1).coerceAtLeast(1)
            val al = when (k) { 0 -> 0.35f; xRotulos.lastIndex -> 0.75f; else -> 0.5f }
            rotulo(medidor, r, estiloTexto, Offset(x, origem.y + area.height + rotuloCw * cw * 0.95f), alinhar = al)
        }
        // Linhas
        for (l in linhas) desenharLinha(l, ::px, ::py, origem.y + area.height, origem.y, cw, brilho, tracejada)
    }
}

private fun DrawScope.rotulo(m: TextMeasurer, texto: String, estilo: TextStyle, ancora: Offset, alinhar: Float) {
    val r = m.measure(texto, estilo)
    drawText(r, topLeft = Offset(ancora.x - r.size.width * alinhar, ancora.y - r.size.height / 2f))
}

private fun DrawScope.desenharLinha(l: Linha, px: (Long) -> Float, py: (Float) -> Float, base: Float, topo: Float, cw: Float, brilho: Float, tracejada: Boolean) {
    val s = l.serie
    if (s.vazia) return
    // No máximo ~1 amostra por 2 px: pula amostras (nunca cria valores intermediários).
    val passo = (s.valores.size / (size.width / 2f)).toInt().coerceAtLeast(1)
    val caminho = Path(); val area = Path()
    var aberto = false; var ultimoT = 0L; var primeiroX = 0f; var ultimoX = 0f; var ultimoY = 0f
    var i = 0
    while (i < s.valores.size) {
        val v = s.valores[i]; val t = s.tempos[i]
        val quebra = v.isNaN() || (aberto && t - ultimoT > 5_000L * passo)
        if (v.isNaN()) { if (aberto) { area.lineTo(ultimoX, base); area.lineTo(primeiroX, base); area.close() }; aberto = false; i += passo; continue }
        val x = px(t); val yv = py(v)
        if (!aberto || quebra) {
            if (aberto) { area.lineTo(ultimoX, base); area.lineTo(primeiroX, base); area.close() }
            caminho.moveTo(x, yv); area.moveTo(x, base); area.lineTo(x, yv); primeiroX = x; aberto = true
        } else { caminho.lineTo(x, yv); area.lineTo(x, yv) }
        ultimoT = t; ultimoX = x; ultimoY = yv
        i += passo
    }
    // Garante o último ponto real (o marcador da leitura atual).
    val ul = s.valores.indexOfLast { !it.isNaN() }
    if (ul >= 0 && (ul % passo) != 0) { val x = px(s.tempos[ul]); val yv = py(s.valores[ul]); caminho.lineTo(x, yv); area.lineTo(x, yv); ultimoX = x; ultimoY = yv }
    if (aberto) { area.lineTo(ultimoX, base); area.lineTo(primeiroX, base); area.close() }

    if (l.preencher) drawPath(area, Brush.verticalGradient(listOf(l.cor.copy(alpha = 0.42f), l.cor.copy(alpha = 0.04f)), startY = topo, endY = base))
    val w = l.espessuraCw * cw
    if (brilho > 0f) drawPath(caminho, l.cor.copy(alpha = 0.22f * brilho), style = Stroke(w * 3.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
    drawPath(caminho, l.cor, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round, pathEffect = if (tracejada) PathEffect.dashPathEffect(floatArrayOf(w * 2, w * 2)) else null))
    if (l.ponto && ul >= 0) {
        drawCircle(l.cor.copy(alpha = 0.35f * brilho), w * 2.6f, Offset(ultimoX, ultimoY))
        drawCircle(l.cor, w * 1.6f, Offset(ultimoX, ultimoY))
        drawCircle(l.corPonto, w * 0.8f, Offset(ultimoX, ultimoY))
    }
}

/** Rótulos do eixo X de uma janela em minutos: "-10 min, -8, …, Agora". */
fun rotulosMinutos(min: Int, partes: Int, agora: String = "Agora", sufixo: String = " min", sufixoTodos: Boolean = false): List<String> =
    List(partes + 1) { k ->
        val v = min - k * min / partes
        when {
            k == partes -> agora
            k == 0 || sufixoTodos -> "-$v$sufixo"
            else -> "-$v"
        }
    }
