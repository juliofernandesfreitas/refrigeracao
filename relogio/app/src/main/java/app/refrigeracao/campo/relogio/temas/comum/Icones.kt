package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import app.refrigeracao.campo.relogio.tema.cw
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Ícones dos temas, desenhados em vetor (quadro 24×24): nítidos em qualquer tamanho e sem imagens no APK. */
enum class Ic {
    Floco, Termometro, Ventoinha, Ondas, Manometro, Sino, Engrenagem, Info, Alerta, Check, Montanha, Escudo,
    Cronometro, Pausa, Parar, Play, PlayPausa, Voltar, Seta, Abaixo, Bluetooth, Documento, Sincronizar, Deslizadores,
    Cubo, Garrafa, Balanca, Raio, Relogio, Paleta, SetaBaixo, Vento, Gota, Reiniciar, Mais, Menos, Pontos, Wifi, Vacuo,
}

@Composable
fun Icone(
    ic: Ic,
    tamanhoCw: Float,
    cor: Color,
    modifier: Modifier = Modifier,
    preenchido: Boolean = false,
    contraste: Color = Color.Black,
    traco: Float = 1.9f,
) {
    Canvas(modifier.size(tamanhoCw.cw)) { desenharIcone(ic, cor, preenchido, contraste, traco) }
}

fun DrawScope.desenharIcone(ic: Ic, cor: Color, preenchido: Boolean = false, contraste: Color = Color.Black, traco: Float = 1.9f) {
    val u = size.minDimension / 24f
    val s = Stroke(traco * u, cap = StrokeCap.Round, join = StrokeJoin.Round)
    fun o(x: Float, y: Float) = Offset(x * u, y * u)
    fun linha(x1: Float, y1: Float, x2: Float, y2: Float, c: Color = cor, w: Float = traco) =
        drawLine(c, o(x1, y1), o(x2, y2), w * u, StrokeCap.Round)
    fun caminho(vararg p: Float, fechar: Boolean = false): Path = Path().apply {
        moveTo(p[0] * u, p[1] * u)
        var i = 2
        while (i < p.size) { lineTo(p[i] * u, p[i + 1] * u); i += 2 }
        if (fechar) close()
    }
    fun polar(r: Float, graus: Float): Offset {
        val a = graus * PI.toFloat() / 180f
        return o(12f + r * cos(a), 12f + r * sin(a))
    }

    when (ic) {
        Ic.Floco -> for (k in 0 until 6) {
            val a = k * 60f - 90f
            drawLine(cor, o(12f, 12f), polar(10f, a), traco * u, StrokeCap.Round)
            for ((r, l) in listOf(4.2f to 2.3f, 7.2f to 2.8f)) {
                val base = polar(r, a)
                for (d in listOf(-48f, 48f)) {
                    val b = (a + d) * PI.toFloat() / 180f
                    drawLine(cor, base, base + Offset(cos(b) * l * u, sin(b) * l * u), traco * 0.85f * u, StrokeCap.Round)
                }
            }
        }
        Ic.Termometro -> {
            drawRoundRect(cor, o(9.6f, 2.2f), Size(4.8f * u, 13.5f * u), CornerRadius(2.4f * u), style = s)
            drawCircle(cor, 4.3f * u, o(12f, 18.2f))
            linha(12f, 7.5f, 12f, 16f, w = traco * 1.3f)
        }
        Ic.Ventoinha -> {
            for (k in 0 until 3) rotate(k * 120f, o(12f, 12f)) {
                val p = Path().apply {
                    moveTo(12f * u, 12f * u)
                    cubicTo(9.4f * u, 9f * u, 9.6f * u, 3.4f * u, 13.6f * u, 2.6f * u)
                    cubicTo(17.4f * u, 2.4f * u, 17.2f * u, 8.2f * u, 12f * u, 12f * u)
                    close()
                }
                drawPath(p, cor)
            }
            drawCircle(contraste, 1.8f * u, o(12f, 12f))
            drawCircle(cor, 1.1f * u, o(12f, 12f))
        }
        Ic.Ondas -> for (x in listOf(6.5f, 12f, 17.5f)) {
            val p = Path().apply {
                moveTo(x * u, 3f * u)
                cubicTo((x + 3) * u, 6.5f * u, (x - 3) * u, 8.5f * u, x * u, 12f * u)
                cubicTo((x + 3) * u, 15.5f * u, (x - 3) * u, 17.5f * u, x * u, 21f * u)
            }
            drawPath(p, cor, style = s)
        }
        Ic.Manometro -> {
            drawArc(cor, 150f, 240f, false, o(2.5f, 3.5f), Size(19f * u, 19f * u), style = s)
            for (k in 0..4) {
                val a = 150f + k * 60f
                drawLine(cor, polar(7.2f, a) + Offset(0f, 1f * u), polar(9.4f, a) + Offset(0f, 1f * u), traco * 0.8f * u, StrokeCap.Round)
            }
            drawLine(cor, o(12f, 13f), o(16.6f, 7.6f), traco * 1.1f * u, StrokeCap.Round)
            drawCircle(cor, 1.8f * u, o(12f, 13f))
        }
        Ic.Sino -> {
            val p = Path().apply {
                moveTo(5f * u, 17.5f * u); lineTo(19f * u, 17.5f * u)
                moveTo(6.6f * u, 17.5f * u); lineTo(6.6f * u, 11f * u)
                cubicTo(6.6f * u, 4f * u, 17.4f * u, 4f * u, 17.4f * u, 11f * u)
                lineTo(17.4f * u, 17.5f * u)
            }
            if (preenchido) drawPath(Path().apply {
                moveTo(5f * u, 17.5f * u); lineTo(6.6f * u, 15.6f * u); lineTo(6.6f * u, 11f * u)
                cubicTo(6.6f * u, 4f * u, 17.4f * u, 4f * u, 17.4f * u, 11f * u); lineTo(17.4f * u, 15.6f * u); lineTo(19f * u, 17.5f * u); close()
            }, cor)
            drawPath(p, cor, style = s)
            drawCircle(cor, 1.6f * u, o(12f, 20.2f))
            linha(12f, 3.2f, 12f, 4.4f)
        }
        Ic.Engrenagem -> {
            for (k in 0 until 8) drawLine(cor, polar(6.5f, k * 45f), polar(10f, k * 45f), 3.6f * u, StrokeCap.Butt)
            drawCircle(cor, 7.2f * u, o(12f, 12f), style = Stroke(traco * 1.2f * u))
            if (preenchido) drawCircle(cor, 6.4f * u, o(12f, 12f))
            drawCircle(if (preenchido) contraste else cor, 2.8f * u, o(12f, 12f), style = Stroke(traco * u))
        }
        Ic.Info -> {
            if (preenchido) drawCircle(cor, 10.5f * u, o(12f, 12f)) else drawCircle(cor, 9.8f * u, o(12f, 12f), style = s)
            val c = if (preenchido) contraste else cor
            drawCircle(c, 1.5f * u, o(12f, 7.4f))
            linha(12f, 11f, 12f, 17.2f, c, traco * 1.2f)
        }
        Ic.Alerta -> {
            val tri = caminho(12f, 2.8f, 22.4f, 20.6f, 1.6f, 20.6f, fechar = true)
            if (preenchido) drawPath(tri, cor) else drawPath(tri, cor, style = s)
            val c = if (preenchido) contraste else cor
            linha(12f, 9f, 12f, 14.4f, c, traco * 1.2f)
            drawCircle(c, 1.4f * u, o(12f, 17.4f))
        }
        Ic.Check -> {
            if (preenchido) drawCircle(cor, 10.5f * u, o(12f, 12f)) else drawCircle(cor, 9.8f * u, o(12f, 12f), style = s)
            drawPath(caminho(7f, 12.4f, 10.6f, 16f, 17.2f, 8.6f), if (preenchido) contraste else cor, style = Stroke(traco * 1.25f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        Ic.Montanha -> {
            drawPath(caminho(1.5f, 19.5f, 8.6f, 7f, 12.2f, 12.6f, 15.6f, 5.5f, 22.5f, 19.5f), cor, style = s)
            drawPath(caminho(6.4f, 10.8f, 8.6f, 12.6f, 10.6f, 10.2f), cor, style = Stroke(traco * 0.8f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
            drawPath(caminho(13.6f, 9.2f, 15.6f, 10.8f, 17.6f, 8.8f), cor, style = Stroke(traco * 0.8f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        Ic.Escudo -> {
            val p = Path().apply {
                moveTo(12f * u, 2f * u); lineTo(20f * u, 5f * u); lineTo(20f * u, 11f * u)
                cubicTo(20f * u, 16f * u, 16.5f * u, 19.5f * u, 12f * u, 21.8f * u)
                cubicTo(7.5f * u, 19.5f * u, 4f * u, 16f * u, 4f * u, 11f * u); lineTo(4f * u, 5f * u); close()
            }
            if (preenchido) drawPath(p, cor) else drawPath(p, cor, style = s)
            drawPath(caminho(8.4f, 11.6f, 11f, 14.2f, 15.8f, 9f), if (preenchido) contraste else cor, style = Stroke(traco * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        Ic.Cronometro -> {
            drawCircle(cor, 8.2f * u, o(12f, 13.6f), style = s)
            linha(10f, 2.4f, 14f, 2.4f); linha(12f, 2.4f, 12f, 5.2f)
            linha(12f, 13.6f, 12f, 9f); linha(12f, 13.6f, 15f, 15.2f)
            linha(18.6f, 6.4f, 20f, 5f)
        }
        Ic.Pausa -> {
            drawRoundRect(cor, o(6.5f, 5f), Size(4f * u, 14f * u), CornerRadius(1f * u))
            drawRoundRect(cor, o(13.5f, 5f), Size(4f * u, 14f * u), CornerRadius(1f * u))
        }
        Ic.Parar -> drawRoundRect(cor, o(6f, 6f), Size(12f * u, 12f * u), CornerRadius(2f * u))
        Ic.Play -> drawPath(caminho(7.5f, 4.5f, 19.5f, 12f, 7.5f, 19.5f, fechar = true), cor, style = Fill)
        Ic.PlayPausa -> {
            drawPath(caminho(4f, 5.5f, 13f, 12f, 4f, 18.5f, fechar = true), cor, style = Fill)
            drawRoundRect(cor, o(14.5f, 5.5f), Size(2.6f * u, 13f * u), CornerRadius(0.8f * u))
            drawRoundRect(cor, o(18.6f, 5.5f), Size(2.6f * u, 13f * u), CornerRadius(0.8f * u))
        }
        Ic.Voltar -> drawPath(caminho(15f, 4f, 7f, 12f, 15f, 20f), cor, style = s)
        Ic.Seta -> drawPath(caminho(9f, 4f, 17f, 12f, 9f, 20f), cor, style = s)
        Ic.Abaixo -> drawPath(caminho(5f, 8.5f, 12f, 15.5f, 19f, 8.5f), cor, style = s)
        Ic.Bluetooth -> drawPath(caminho(6.5f, 7.5f, 17f, 16.2f, 12f, 20.5f, 12f, 3.5f, 17f, 7.8f, 6.5f, 16.5f), cor, style = s)
        Ic.Documento -> {
            drawRoundRect(cor, o(5f, 2.5f), Size(14f * u, 19f * u), CornerRadius(2f * u), style = s)
            for (y in listOf(8f, 12f, 16f)) linha(8.5f, y, if (y == 16f) 13f else 15.5f, y)
        }
        Ic.Sincronizar -> {
            drawArc(cor, 200f, 130f, false, o(4.5f, 4.5f), Size(15f * u, 15f * u), style = s)
            drawArc(cor, 20f, 130f, false, o(4.5f, 4.5f), Size(15f * u, 15f * u), style = s)
            drawPath(caminho(15.5f, 2.6f, 18.6f, 5.8f, 15f, 7.4f), cor, style = s)
            drawPath(caminho(8.5f, 21.4f, 5.4f, 18.2f, 9f, 16.6f), cor, style = s)
        }
        Ic.Deslizadores -> for ((y, x) in listOf(6.5f to 9f, 12f to 15.5f, 17.5f to 8f)) {
            linha(3.5f, y, 20.5f, y)
            drawCircle(contraste, 2.6f * u, o(x, y)); drawCircle(cor, 2.4f * u, o(x, y), style = Stroke(traco * u))
        }
        Ic.Cubo -> {
            drawPath(caminho(12f, 2.5f, 20.5f, 7.2f, 20.5f, 16.8f, 12f, 21.5f, 3.5f, 16.8f, 3.5f, 7.2f, fechar = true), cor, style = s)
            drawPath(caminho(3.5f, 7.2f, 12f, 12f, 20.5f, 7.2f), cor, style = s)
            linha(12f, 12f, 12f, 21.5f)
        }
        Ic.Garrafa -> {
            drawRoundRect(cor, o(6.5f, 7.5f), Size(11f * u, 14f * u), CornerRadius(3f * u), style = s)
            drawRect(cor, o(9.8f, 3.8f), Size(4.4f * u, 3.6f * u), style = s)
            linha(8f, 2.6f, 16f, 2.6f)
            drawRoundRect(cor, o(9f, 12f), Size(6f * u, 5f * u), CornerRadius(1f * u), style = Stroke(traco * 0.7f * u))
        }
        Ic.Balanca -> {
            linha(12f, 3f, 12f, 20.5f); linha(7.5f, 20.5f, 16.5f, 20.5f); linha(4f, 6.5f, 20f, 6.5f)
            for (x in listOf(5f, 19f)) {
                drawPath(caminho(x, 6.5f, x - 3f, 13f, x + 3f, 13f, x, 6.5f), cor, style = Stroke(traco * 0.8f * u))
                drawArc(cor, 0f, 180f, true, o(x - 3.2f, 10.8f), Size(6.4f * u, 4.4f * u))
            }
        }
        Ic.Raio -> drawPath(caminho(13.5f, 2f, 5f, 13.6f, 11f, 13.6f, 10f, 22f, 19f, 10f, 13f, 10f, fechar = true), cor)
        Ic.Relogio -> {
            drawCircle(cor, 6.4f * u, o(12f, 12f), style = s)
            drawRoundRect(cor, o(8.5f, 1.8f), Size(7f * u, 4f * u), CornerRadius(1f * u), style = s)
            drawRoundRect(cor, o(8.5f, 18.2f), Size(7f * u, 4f * u), CornerRadius(1f * u), style = s)
            linha(12f, 12f, 12f, 9.2f); linha(12f, 12f, 14f, 13f)
        }
        Ic.Paleta -> {
            drawCircle(cor, 9.6f * u, o(12f, 12f), style = s)
            for ((x, y) in listOf(8f to 9f, 12f to 6.8f, 16f to 9f, 16.6f to 13.6f)) drawCircle(cor, 1.6f * u, o(x, y))
            drawCircle(cor, 2.2f * u, o(9.4f, 15.6f), style = Stroke(traco * 0.8f * u))
        }
        Ic.SetaBaixo -> {
            linha(12f, 3f, 12f, 19.5f, w = traco * 1.4f)
            drawPath(caminho(5.5f, 13f, 12f, 20f, 18.5f, 13f), cor, style = Stroke(traco * 1.4f * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        Ic.Vento -> {
            val p = Path().apply {
                moveTo(2.5f * u, 8f * u); lineTo(15f * u, 8f * u); cubicTo(19.5f * u, 8f * u, 19.5f * u, 2.8f * u, 15.6f * u, 3.6f * u)
                moveTo(2.5f * u, 12.5f * u); lineTo(19f * u, 12.5f * u)
                moveTo(2.5f * u, 17f * u); lineTo(14f * u, 17f * u); cubicTo(18.5f * u, 17f * u, 18.5f * u, 22.2f * u, 14.6f * u, 21.4f * u)
            }
            drawPath(p, cor, style = s)
        }
        Ic.Gota -> {
            val p = Path().apply {
                moveTo(12f * u, 2.5f * u)
                cubicTo(16f * u, 8f * u, 19f * u, 11.5f * u, 19f * u, 15f * u)
                cubicTo(19f * u, 19f * u, 15.8f * u, 21.5f * u, 12f * u, 21.5f * u)
                cubicTo(8.2f * u, 21.5f * u, 5f * u, 19f * u, 5f * u, 15f * u)
                cubicTo(5f * u, 11.5f * u, 8f * u, 8f * u, 12f * u, 2.5f * u); close()
            }
            if (preenchido) drawPath(p, cor) else drawPath(p, cor, style = s)
        }
        Ic.Reiniciar -> {
            drawArc(cor, -60f, 290f, false, o(4f, 4f), Size(16f * u, 16f * u), style = s)
            drawPath(caminho(15.6f, 2.8f, 16.8f, 6.6f, 13f, 7.4f), cor, style = s)
        }
        Ic.Mais -> { linha(5f, 12f, 19f, 12f, w = traco * 1.3f); linha(12f, 5f, 12f, 19f, w = traco * 1.3f) }
        Ic.Menos -> linha(5f, 12f, 19f, 12f, w = traco * 1.3f)
        Ic.Pontos -> for (y in listOf(5f, 12f, 19f)) drawCircle(cor, 1.8f * u, o(12f, y))
        Ic.Wifi -> {
            for (r in listOf(4f, 8f, 12f)) drawArc(cor, 225f, 90f, false, o(12f - r, 19f - r), Size(2 * r * u, 2 * r * u), style = s)
            drawCircle(cor, 1.5f * u, o(12f, 19f))
        }
        Ic.Vacuo -> { // bomba de vácuo (motor com conexão)
            drawRoundRect(cor, o(3f, 8f), Size(13f * u, 10f * u), CornerRadius(2.5f * u), style = s)
            drawRect(cor, o(16f, 10.5f), Size(4.5f * u, 5f * u), style = s)
            linha(6f, 8f, 6f, 5.5f); linha(6f, 5.5f, 11f, 5.5f); linha(11f, 5.5f, 11f, 8f)
            linha(6.5f, 11f, 6.5f, 15f); linha(9.5f, 11f, 9.5f, 15f); linha(12.5f, 11f, 12.5f, 15f)
        }
    }
}
