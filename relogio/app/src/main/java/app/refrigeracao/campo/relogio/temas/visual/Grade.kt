package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.layout.FirstBaseline
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.tema.cwSp
import app.refrigeracao.campo.relogio.temas.comum.toque
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/*
 * Os temas novos são desenhados numa grade de 480 × 480, a tela do Watch de 44 mm, e crescem ou encolhem com a
 * tela. Ângulos como no relógio: 0 em cima, no sentido horário.
 */
const val GRADE = 480f
const val MEIO = 240f

/** Medida da grade em Dp. */
val Number.u: Dp
    @Composable get() = LocalCw.current * (toFloat() * 100f / GRADE)

/** Desenho na grade, preenchendo a tela. */
@Composable
fun Desenho(desenhar: DrawScope.() -> Unit) {
    Canvas(Modifier.fillMaxSize()) { scale(size.width / GRADE, Offset.Zero) { desenhar() } }
}

/**
 * Texto com a linha de base em [y]. [ancora]: 0 = começa em [x], 0,5 = centralizado, 1 = termina em [x].
 * Mais largo que [max], encolhe até caber. [relogio]: algarismos da mesma largura, para o tempo não tremer.
 */
@Composable
fun Txt(
    texto: String, x: Float, y: Float, tam: Float, cor: Color = LocalCara.current.tinta,
    peso: FontWeight = LocalCara.current.forte, ancora: Float = 0.5f, max: Float = 400f,
    unidade: String = "", tamUnidade: Float = tam, corUnidade: Color = cor, relogio: Boolean = false,
) {
    val cara = LocalCara.current
    val u = LocalCw.current * (100f / GRADE)
    Layout({
        BasicText(
            buildAnnotatedString {
                append(texto)
                if (unidade.isNotEmpty()) withStyle(SpanStyle(fontSize = (tamUnidade * 100f / GRADE).cwSp, color = corUnidade)) { append(" $unidade") }
            },
            maxLines = 1, softWrap = false,
            style = TextStyle(color = cor, fontFamily = cara.fonte, fontWeight = peso, fontSize = (tam * 100f / GRADE).cwSp, fontFeatureSettings = if (relogio && cara.larguraFixa) "tnum" else null),
        )
    }) { medidas, _ ->
        val p = medidas[0].measure(Constraints())
        val base = p[FirstBaseline]
        val q = (max * u.toPx() / p.width.coerceAtLeast(1)).coerceAtMost(1f)
        layout(0, 0) {
            p.placeWithLayer((x * u.toPx() - p.width * ancora).toInt(), (y * u.toPx()).toInt() - base) {
                scaleX = q; scaleY = q
                transformOrigin = TransformOrigin(ancora, if (p.height == 0) 0f else base.toFloat() / p.height)
            }
        }
    }
}

/** Área de toque por cima do desenho. */
@Composable
fun Toque(x: Float, y: Float, w: Float, h: Float, aoTocar: () -> Unit) {
    Box(Modifier.offset(x.u, y.u).size(w.u, h.u).toque(aoTocar))
}

/** Botão de texto com o centro em [cx], [cy]. A área de toque passa 10 da borda em cima e embaixo. */
@Composable
fun Botao(texto: String, cx: Float, cy: Float, w: Float, h: Float, fundo: Color, tinta: Color, tam: Float, aoTocar: () -> Unit) {
    Box(Modifier.offset((cx - w / 2).u, (cy - h / 2).u).size(w.u, h.u).background(fundo, RoundedCornerShape(50)))
    Txt(texto, cx, cy + tam * 0.35f, tam, tinta, max = w - 24f)
    Toque(cx - w / 2, cy - h / 2 - 10, w, h + 20, aoTocar)
}

fun ponto(r: Float, graus: Float): Offset {
    val a = graus * PI.toFloat() / 180f
    return Offset(MEIO + r * sin(a), MEIO - r * cos(a))
}

/** Arco de [de] a [ate], em qualquer sentido. */
fun DrawScope.arco(r: Float, de: Float, ate: Float, espessura: Float, cor: Brush, redondo: Boolean = true) {
    val a = minOf(de, ate); val b = maxOf(de, ate)
    drawArc(cor, a - 90f, b - a, false, Offset(MEIO - r, MEIO - r), Size(2 * r, 2 * r), style = Stroke(espessura, cap = if (redondo) StrokeCap.Round else StrokeCap.Butt))
}

fun DrawScope.arco(r: Float, de: Float, ate: Float, espessura: Float, cor: Color, redondo: Boolean = true) =
    arco(r, de, ate, espessura, SolidColor(cor), redondo)

fun DrawScope.risco(graus: Float, r1: Float, r2: Float, espessura: Float, cor: Color, redondo: Boolean = false) =
    drawLine(cor, ponto(r1, graus), ponto(r2, graus), espessura, if (redondo) StrokeCap.Round else StrokeCap.Butt)

/** Pausa ou play com o centro em [cx], [cy]. */
fun DrawScope.pausaOuPlay(rodando: Boolean, cx: Float, cy: Float, altura: Float, cor: Color) {
    val h = altura / 2
    if (rodando) {
        val w = altura * 0.3f
        drawRoundRect(cor, Offset(cx - w * 1.4f, cy - h), Size(w, altura), CornerRadius(w * 0.25f))
        drawRoundRect(cor, Offset(cx + w * 0.4f, cy - h), Size(w, altura), CornerRadius(w * 0.25f))
    } else drawPath(Path().apply { moveTo(cx - h * 0.75f, cy - h); lineTo(cx + h, cy); lineTo(cx - h * 0.75f, cy + h); close() }, cor)
}

/** Pontinhos das páginas, na curva de baixo. */
fun DrawScope.pontinhos(total: Int, atual: Int, r: Float, aceso: Color, apagado: Color) {
    for (k in 0 until total) {
        val o = ponto(r, 180f - (k - (total - 1) / 2f) * 4.4f * 226f / r)
        drawCircle(if (k == atual) aceso else apagado, if (k == atual) 4.2f else 2.8f, o)
    }
}
