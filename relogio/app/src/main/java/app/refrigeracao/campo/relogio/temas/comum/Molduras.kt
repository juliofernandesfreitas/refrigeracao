package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import app.refrigeracao.campo.relogio.temas.Estilo
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.TemaId
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Acabamento da borda da tela redonda de cada tema Garmin (as referências Garmin são só identidade visual:
 * o aro físico continua sendo o do Galaxy Watch 7; aqui ele é desenhado dentro da tela, fino).
 */
@Composable
fun Moldura(modifier: Modifier = Modifier) {
    val e = LocalEstilo.current
    if (!e.id.garmin) return
    Canvas(modifier.fillMaxSize()) {
        val u = size.minDimension / 100f
        val c = center
        fun p(r: Float, g: Float): Offset { val a = g * PI.toFloat() / 180f; return Offset(c.x + cos(a) * r * u, c.y + sin(a) * r * u) }
        val laranja = e.cor.acento
        when (e.id) {
            TemaId.GARMIN_01 -> {
                drawCircle(Color(0xFF2A2C30), 49.4f * u, c, style = Stroke(0.9f * u))
                for (g in listOf(-128f, -52f)) drawLine(laranja, p(42.8f, g), p(47.6f, g + 4f * (if (g < -90) 1 else -1)), 1.5f * u, StrokeCap.Round)
                drawLine(laranja, p(47.6f, -90f), p(49.4f, -90f), 2.2f * u)
            }
            TemaId.GARMIN_03 -> {
                drawCircle(Brush.radialGradient(listOf(Color(0xFF1B1C1F), Color(0xFF3A3C41)), c, 50f * u), 48.6f * u, c, style = Stroke(2.6f * u))
                for (k in 0 until 60) {
                    val g = k * 6f
                    if (k % 15 == 0) drawLine(laranja, p(47.2f, g - 90f), p(50f, g - 90f), 2.6f * u)
                    else if (k % 5 == 0) drawLine(Color(0xFF8A8D93), p(47.6f, g - 90f), p(49.6f, g - 90f), 0.6f * u)
                }
            }
            TemaId.GARMIN_05 -> {
                drawCircle(Brush.radialGradient(listOf(Color(0xFF0B0B0C), Color(0xFF26272A), Color(0xFF151618)), c, 50f * u), 48.4f * u, c, style = Stroke(3.2f * u))
                drawCircle(Color(0xFF3C3E43), 46.7f * u, c, style = Stroke(0.35f * u))
                for (k in 0 until 60) {
                    val g = k * 6f - 90f
                    val maior = k % 5 == 0
                    if (k % 15 == 0) continue
                    drawLine(Color.White.copy(alpha = if (maior) 0.9f else 0.5f), p(if (maior) 47.4f else 48.2f, g), p(49.6f, g), (if (maior) 0.55f else 0.3f) * u)
                }
                for (g in listOf(-90f, 0f, 180f)) {
                    val tam = if (g == -90f) 2.4f else 1.8f
                    val ponta = p(46.9f, g)
                    val base1 = p(49.6f, g - tam); val base2 = p(49.6f, g + tam)
                    drawPath(Path().apply { moveTo(ponta.x, ponta.y); lineTo(base1.x, base1.y); lineTo(base2.x, base2.y); close() }, laranja)
                }
            }
            else -> {}
        }
    }
}

/** Raio útil da tela (em % da largura) por tema: o conteúdo fica dentro dele. */
fun raioUtil(e: Estilo): Float = when (e.id) {
    TemaId.GARMIN_05 -> 46.6f
    TemaId.GARMIN_03 -> 47.2f
    else -> 49f
}

/** Pontinhos de página acompanhando a curva de baixo da tela redonda. */
@Composable
fun PontosCurvos(total: Int, atual: Int, modifier: Modifier = Modifier) {
    val e = LocalEstilo.current
    val raio = raioUtil(e) - 2.2f
    Canvas(modifier.fillMaxSize()) {
        val u = size.minDimension / 100f
        val passo = 3.1f
        val inicio = 90f + passo * (total - 1) / 2f
        for (k in 0 until total) {
            val g = (inicio - passo * k) * PI.toFloat() / 180f
            val o = Offset(center.x + cos(g) * raio * u, center.y + sin(g) * raio * u)
            if (k == atual) {
                if (e.id.samsung) {
                    val d = Offset(-sin(g), cos(g)) * (1.1f * u)
                    drawLine(e.pontoAtivo, o - d, o + d, 1.5f * u, StrokeCap.Round)
                } else drawCircle(e.pontoAtivo, 0.85f * u, o)
            } else drawCircle(Color(0xFF5B606A), 0.6f * u, o)
        }
    }
}

