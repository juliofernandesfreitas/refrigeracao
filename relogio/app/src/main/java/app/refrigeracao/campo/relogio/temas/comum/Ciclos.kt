package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.lerp
import app.refrigeracao.campo.relogio.temas.LocalEstilo

/** Desenhos do ciclo frigorífico do Manifold 02 (um por referência). */
enum class FormaCiclo { Quadrado, Redondo, Tubos, Horizontal, Retangulo, Caixas, Colorido, Blocos }

@Composable
fun Ciclo(forma: FormaCiclo, modifier: Modifier = Modifier, neon: Float = LocalEstilo.current.neon) {
    val e = LocalEstilo.current
    val azul = e.cor.baixaClara
    val vermelho = e.cor.alta
    val laranja = e.cor.acento
    Canvas(modifier) {
        val w = size.width; val h = size.height
        val t = w * 0.012f // espessura base
        val d = Desenho(this, t, neon)
        when (forma) {
            FormaCiclo.Quadrado -> {
                d.tubo(listOf(Offset(w * .42f, h * .12f), Offset(w * .22f, h * .12f), Offset(w * .22f, h * .32f)), azul, seta = true)
                d.tubo(listOf(Offset(w * .22f, h * .68f), Offset(w * .22f, h * .88f), Offset(w * .43f, h * .88f)), azul, seta = true)
                d.tubo(listOf(Offset(w * .58f, h * .12f), Offset(w * .78f, h * .12f), Offset(w * .78f, h * .32f)), vermelho, seta = true)
                d.tubo(listOf(Offset(w * .78f, h * .68f), Offset(w * .78f, h * .88f), Offset(w * .57f, h * .88f)), vermelho, seta = true)
                d.serpentinaVertical(Rect(w * .13f, h * .32f, w * .31f, h * .68f), azul)
                d.serpentinaVertical(Rect(w * .69f, h * .32f, w * .87f, h * .68f), vermelho)
                d.compressor(Offset(w * .5f, h * .12f), w * .17f, azul)
                d.valvula(Offset(w * .5f, h * .88f), w * .07f, azul)
                d.ventilador(Offset(w * .5f, h * .5f), w * .07f, azul)
            }
            FormaCiclo.Redondo -> {
                d.arco(Rect(w * .2f, h * .1f, w * .5f, h * .5f), 180f, 90f, azul)
                d.arco(Rect(w * .2f, h * .5f, w * .5f, h * .9f), 90f, 90f, azul)
                d.arco(Rect(w * .5f, h * .1f, w * .8f, h * .5f), 270f, 90f, vermelho)
                d.arco(Rect(w * .5f, h * .5f, w * .8f, h * .9f), 0f, 90f, vermelho)
                d.serpentinaVertical(Rect(w * .11f, h * .33f, w * .29f, h * .67f), azul)
                d.serpentinaVertical(Rect(w * .71f, h * .33f, w * .89f, h * .67f), vermelho)
                d.compressor(Offset(w * .5f, h * .12f), w * .16f, azul)
                d.valvula(Offset(w * .5f, h * .88f), w * .065f, azul)
                d.pontaSeta(Offset(w * .37f, h * .1f), 0f, azul); d.pontaSeta(Offset(w * .63f, h * .9f), 180f, vermelho)
            }
            FormaCiclo.Tubos -> {
                d.tubo(listOf(Offset(w * .42f, h * .4f), Offset(w * .2f, h * .4f), Offset(w * .2f, h * .08f), Offset(w * .44f, h * .08f)), azul, largo = true)
                d.tubo(listOf(Offset(w * .2f, h * .4f), Offset(w * .2f, h * .82f), Offset(w * .45f, h * .82f)), azul, largo = true)
                d.tubo(listOf(Offset(w * .58f, h * .4f), Offset(w * .8f, h * .4f), Offset(w * .8f, h * .08f), Offset(w * .56f, h * .08f)), vermelho, largo = true)
                d.tubo(listOf(Offset(w * .8f, h * .4f), Offset(w * .8f, h * .82f), Offset(w * .55f, h * .82f)), vermelho, largo = true)
                d.compressor(Offset(w * .5f, h * .42f), w * .2f, azul)
                d.valvula(Offset(w * .5f, h * .82f), w * .06f, azul)
            }
            FormaCiclo.Horizontal -> {
                d.serpentinaHorizontal(Rect(w * .02f, h * .28f, w * .26f, h * .72f), azul)
                d.compressor(Offset(w * .5f, h * .5f), w * .24f, azul)
                d.caixaVentilador(Rect(w * .76f, h * .26f, w * .98f, h * .74f), vermelho)
                d.tubo(listOf(Offset(w * .2f, h * .14f), Offset(w * .3f, h * .14f), Offset(w * .4f, h * .14f)), azul, seta = true)
                d.tubo(listOf(Offset(w * .6f, h * .14f), Offset(w * .7f, h * .14f), Offset(w * .8f, h * .14f)), vermelho, seta = true)
                d.tubo(listOf(Offset(w * .8f, h * .86f), Offset(w * .7f, h * .86f), Offset(w * .6f, h * .86f)), vermelho, seta = true)
                d.tubo(listOf(Offset(w * .4f, h * .86f), Offset(w * .3f, h * .86f), Offset(w * .2f, h * .86f)), azul, seta = true)
            }
            FormaCiclo.Retangulo -> {
                d.tubo(listOf(Offset(w * .42f, h * .14f), Offset(w * .06f, h * .14f), Offset(w * .06f, h * .62f)), azul)
                d.tubo(listOf(Offset(w * .12f, h * .82f), Offset(w * .12f, h * .9f), Offset(w * .45f, h * .9f)), azul)
                d.tubo(listOf(Offset(w * .58f, h * .14f), Offset(w * .94f, h * .14f), Offset(w * .94f, h * .62f)), vermelho)
                d.tubo(listOf(Offset(w * .88f, h * .82f), Offset(w * .88f, h * .9f), Offset(w * .55f, h * .9f)), vermelho)
                d.serpentinaCaixa(Rect(w * .0f, h * .6f, w * .2f, h * .84f), azul)
                d.serpentinaCaixa(Rect(w * .8f, h * .6f, w * 1f, h * .84f), vermelho)
                d.compressor(Offset(w * .5f, h * .12f), w * .14f, azul)
                d.valvula(Offset(w * .5f, h * .9f), w * .05f, laranja.copy(red = 1f, green = 0.72f, blue = 0.2f))
            }
            FormaCiclo.Caixas -> {
                d.caixaSerpentina(Rect(w * .02f, h * .3f, w * .22f, h * .72f), azul)
                d.compressor(Offset(w * .5f, h * .52f), w * .22f, azul)
                d.caixaVentilador(Rect(w * .78f, h * .3f, w * .98f, h * .72f), vermelho)
                d.arco(Rect(w * .12f, h * .02f, w * .48f, h * .5f), 200f, 110f, azul, seta = true)
                d.arco(Rect(w * .52f, h * .5f, w * .88f, h * .98f), 20f, 110f, laranja, seta = true)
                d.tubo(listOf(Offset(w * .42f, h * .14f), Offset(w * .58f, h * .14f)), Color.White, seta = true)
                d.pontaSeta(Offset(w * .42f, h * .14f), 180f, Color.White)
            }
            FormaCiclo.Colorido -> {
                val cano = Color(0xFFFFA02E)
                d.tubo(listOf(Offset(w * .26f, h * .32f), Offset(w * .26f, h * .2f), Offset(w * .4f, h * .2f), Offset(w * .4f, h * .42f)), cano)
                d.tubo(listOf(Offset(w * .6f, h * .42f), Offset(w * .74f, h * .42f), Offset(w * .74f, h * .32f)), cano)
                d.tubo(listOf(Offset(w * .03f, h * .55f), Offset(w * .03f, h * .92f), Offset(w * .97f, h * .92f), Offset(w * .97f, h * .7f)), cano)
                d.serpentinaCheia(Rect(w * .04f, h * .32f, w * .3f, h * .82f), e.cor.baixa)
                d.serpentinaCheia(Rect(w * .7f, h * .32f, w * .96f, h * .82f), e.cor.alta)
                d.compressorCinza(Offset(w * .5f, h * .52f), w * .2f)
                d.tubo(listOf(Offset(w * .97f, h * .6f), Offset(w * .97f, h * .78f)), vermelho, seta = true)
            }
            FormaCiclo.Blocos -> {
                d.caixaSerpentina(Rect(w * .04f, h * .12f, w * .3f, h * .8f), azul, cheia = true)
                d.caixaSerpentina(Rect(w * .7f, h * .12f, w * .96f, h * .8f), vermelho, cheia = true)
                d.compressor(Offset(w * .5f, h * .46f), w * .2f, azul)
                d.tubo(listOf(Offset(w * .31f, h * .46f), Offset(w * .39f, h * .46f)), azul, seta = true)
                d.tubo(listOf(Offset(w * .61f, h * .46f), Offset(w * .69f, h * .46f)), vermelho, seta = true)
                d.pontaSeta(Offset(w * .31f, h * .46f), 180f, azul)
            }
        }
    }
}

/** Primitivas do desenho do ciclo, com brilho neon (traço largo transparente + traço fino). */
private class Desenho(val s: DrawScope, val t: Float, val neon: Float) {
    fun traco(p: Path, cor: Color, w: Float = t) = with(s) {
        if (neon > 0) drawPath(p, cor.copy(alpha = 0.25f * neon), style = Stroke(w * 3.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawPath(p, cor, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }

    fun tubo(pts: List<Offset>, cor: Color, seta: Boolean = false, largo: Boolean = false) {
        val p = Path().apply { moveTo(pts[0].x, pts[0].y); for (q in pts.drop(1)) lineTo(q.x, q.y) }
        if (largo) {
            with(s) {
                drawPath(p, cor.copy(alpha = 0.35f), style = Stroke(t * 4.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                drawPath(p, lerp(cor, Color.White, 0.25f), style = Stroke(t * 2.2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
        } else traco(p, cor, t * 1.3f)
        if (seta && pts.size >= 2) {
            val a = pts[pts.size - 2]; val b = pts.last()
            val m = Offset((a.x + b.x) / 2f, (a.y + b.y) / 2f)
            pontaSeta(m, Math.toDegrees(kotlin.math.atan2((b.y - a.y).toDouble(), (b.x - a.x).toDouble())).toFloat(), cor)
        }
    }

    fun arco(r: Rect, inicio: Float, varredura: Float, cor: Color, seta: Boolean = false) = with(s) {
        if (neon > 0) drawArc(cor.copy(alpha = 0.25f * neon), inicio, varredura, false, r.topLeft, r.size, style = Stroke(t * 4f, cap = StrokeCap.Round))
        drawArc(cor, inicio, varredura, false, r.topLeft, r.size, style = Stroke(t * 1.4f, cap = StrokeCap.Round))
        if (seta) {
            val a = Math.toRadians((inicio + varredura).toDouble())
            val c = r.center
            val p = Offset(c.x + (r.width / 2f) * kotlin.math.cos(a).toFloat(), c.y + (r.height / 2f) * kotlin.math.sin(a).toFloat())
            pontaSeta(p, inicio + varredura + 90f, cor)
        }
    }

    fun pontaSeta(p: Offset, graus: Float, cor: Color) = with(s) {
        val a = Math.toRadians(graus.toDouble())
        val l = t * 3.2f
        val dx = kotlin.math.cos(a).toFloat(); val dy = kotlin.math.sin(a).toFloat()
        val q = Path().apply {
            moveTo(p.x + dx * l * 0.6f, p.y + dy * l * 0.6f)
            lineTo(p.x - dx * l * 0.5f - dy * l * 0.6f, p.y - dy * l * 0.5f + dx * l * 0.6f)
            lineTo(p.x - dx * l * 0.5f + dy * l * 0.6f, p.y - dy * l * 0.5f - dx * l * 0.6f)
            close()
        }
        drawPath(q, cor)
    }

    fun serpentinaVertical(r: Rect, cor: Color) {
        val n = 5
        for (k in 0 until n) {
            val y = r.top + r.height * (k + 0.5f) / n
            val p = Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r.left, y - r.height / n * 0.32f, r.right, y + r.height / n * 0.32f, CornerRadius(r.height / n * 0.32f))) }
            traco(p, cor, t * 1.1f)
        }
    }

    fun serpentinaHorizontal(r: Rect, cor: Color) {
        val n = 4
        for (k in 0 until n) {
            val y = r.top + r.height * (k + 0.5f) / n
            val p = Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r.left + r.width * 0.25f, y - r.height / n * 0.3f, r.right, y + r.height / n * 0.3f, CornerRadius(r.height / n * 0.3f))) }
            traco(p, cor, t * 1.1f)
        }
        traco(Path().apply { addOval(Rect(r.left, r.top + r.height * 0.2f, r.left + r.width * 0.3f, r.bottom - r.height * 0.2f)) }, cor, t)
    }

    fun serpentinaCaixa(r: Rect, cor: Color) = with(s) {
        drawRoundRect(cor.copy(alpha = 0.18f), r.topLeft, r.size, CornerRadius(r.height * 0.2f))
        traco(Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r, CornerRadius(r.height * 0.2f))) }, cor, t * 1.2f)
        for (k in 0 until 2) {
            val y = r.top + r.height * (0.32f + k * 0.36f)
            traco(Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r.left + r.width * 0.15f, y - r.height * 0.1f, r.right - r.width * 0.15f, y + r.height * 0.1f, CornerRadius(r.height * 0.1f))) }, cor, t)
        }
    }

    fun caixaSerpentina(r: Rect, cor: Color, cheia: Boolean = false) = with(s) {
        drawRoundRect(cor.copy(alpha = if (cheia) 0.3f else 0.12f), r.topLeft, r.size, CornerRadius(r.width * 0.18f))
        traco(Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r, CornerRadius(r.width * 0.18f))) }, cor, t * 1.2f)
        val p = Path()
        val n = 4
        val x0 = r.left + r.width * 0.2f; val x1 = r.right - r.width * 0.2f
        p.moveTo(x0, r.top + r.height * 0.18f)
        for (k in 0 until n) {
            val y = r.top + r.height * (0.18f + 0.64f * k / (n - 1).toFloat())
            val ya = r.top + r.height * (0.18f + 0.64f * (k + 1) / (n - 1).toFloat())
            if (k % 2 == 0) { p.lineTo(x1, y); if (k < n - 1) p.quadraticTo(x1 + r.width * 0.14f, (y + ya) / 2f, x1, ya) }
            else { p.lineTo(x0, y); if (k < n - 1) p.quadraticTo(x0 - r.width * 0.14f, (y + ya) / 2f, x0, ya) }
        }
        traco(p, lerp(cor, Color.White, 0.35f), t * 1.1f)
    }

    fun serpentinaCheia(r: Rect, cor: Color) = with(s) {
        drawRoundRect(Brush.verticalGradient(listOf(lerp(cor, Color.White, 0.15f), lerp(cor, Color.Black, 0.3f)), r.top, r.bottom), r.topLeft, r.size, CornerRadius(r.width * 0.1f))
        val p = Path()
        val n = 6
        for (k in 0 until n) {
            val y = r.top + r.height * (0.12f + 0.76f * k / (n - 1))
            p.moveTo(r.left + r.width * 0.12f, y); p.lineTo(r.right - r.width * 0.12f, y)
        }
        drawPath(p, Color.White.copy(alpha = 0.65f), style = Stroke(t * 0.9f, cap = StrokeCap.Round))
    }

    fun caixaVentilador(r: Rect, cor: Color) = with(s) {
        drawRoundRect(cor.copy(alpha = 0.14f), r.topLeft, r.size, CornerRadius(r.width * 0.18f))
        traco(Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r, CornerRadius(r.width * 0.18f))) }, cor, t * 1.2f)
        ventilador(r.center, r.width * 0.3f, cor)
    }

    fun ventilador(c: Offset, raio: Float, cor: Color) = with(s) {
        if (neon > 0) drawCircle(cor.copy(alpha = 0.2f * neon), raio * 1.15f, c)
        drawCircle(cor, raio, c, style = Stroke(t))
        translate(c.x - raio * 0.8f, c.y - raio * 0.8f) {
            val tam = raio * 1.6f
            translateIcone(tam) { desenharIcone(Ic.Ventoinha, cor, contraste = Color.Black) }
        }
    }

    private fun DrawScope.translateIcone(tam: Float, bloco: DrawScope.() -> Unit) {
        val escala = tam / size.minDimension
        drawContext.transform.scale(escala, escala, Offset.Zero)
        bloco()
        drawContext.transform.scale(1f / escala, 1f / escala, Offset.Zero)
    }

    fun valvula(c: Offset, r: Float, cor: Color) = with(s) {
        val p = Path().apply {
            moveTo(c.x - r, c.y - r * 0.7f); lineTo(c.x + r, c.y + r * 0.7f); lineTo(c.x + r, c.y - r * 0.7f); lineTo(c.x - r, c.y + r * 0.7f); close()
        }
        drawPath(p, Color.Black)
        traco(p, cor, t * 1.1f)
    }

    fun compressor(c: Offset, w: Float, cor: Color) = with(s) {
        val h = w * 0.78f
        val r = Rect(c.x - w / 2f, c.y - h / 2f, c.x + w / 2f, c.y + h / 2f)
        drawRoundRect(Brush.verticalGradient(listOf(lerp(cor, Color.Black, 0.35f), lerp(cor, Color.Black, 0.75f)), r.top, r.bottom), r.topLeft, r.size, CornerRadius(w * 0.28f))
        traco(Path().apply { addRoundRect(androidx.compose.ui.geometry.RoundRect(r, CornerRadius(w * 0.28f))) }, lerp(cor, Color.White, 0.3f), t * 1.1f)
        drawLine(lerp(cor, Color.White, 0.3f), Offset(r.left + w * 0.1f, r.top + h * 0.3f), Offset(r.right - w * 0.1f, r.top + h * 0.3f), t * 0.8f)
        drawLine(lerp(cor, Color.White, 0.3f), Offset(r.left + w * 0.2f, r.bottom), Offset(r.left + w * 0.12f, r.bottom + h * 0.16f), t)
        drawLine(lerp(cor, Color.White, 0.3f), Offset(r.right - w * 0.2f, r.bottom), Offset(r.right - w * 0.12f, r.bottom + h * 0.16f), t)
        translate(c.x - w * 0.17f, c.y - h * 0.08f) {
            translateIcone(w * 0.34f) { desenharIcone(Ic.Floco, Color.White, traco = 2.4f) }
        }
    }

    fun compressorCinza(c: Offset, w: Float) = with(s) {
        val h = w * 0.85f
        val r = Rect(c.x - w / 2f, c.y - h / 2f, c.x + w / 2f, c.y + h / 2f)
        drawRoundRect(Brush.verticalGradient(listOf(Color(0xFFE4E7EB), Color(0xFF6E737A)), r.top, r.bottom), r.topLeft, r.size, CornerRadius(w * 0.3f))
        drawLine(Color(0xFF3A3D42), Offset(r.left, r.top + h * 0.35f), Offset(r.right, r.top + h * 0.35f), t * 0.8f)
        drawLine(Color(0xFFB0B4BA), Offset(r.left + w * 0.2f, r.bottom), Offset(r.left + w * 0.12f, r.bottom + h * 0.16f), t * 1.4f)
        drawLine(Color(0xFFB0B4BA), Offset(r.right - w * 0.2f, r.bottom), Offset(r.right - w * 0.12f, r.bottom + h * 0.16f), t * 1.4f)
    }

    @Suppress("unused") val tamanho: Size get() = s.size
}
