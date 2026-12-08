package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.findRootCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import app.refrigeracao.campo.relogio.tema.cw
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/**
 * Encolhe (e apaga) um item de lista centralizado conforme ele se aproxima da borda de cima ou de
 * baixo da tela redonda, como a ScalingLazyColumn do Wear OS: nada aparece cortado pelo círculo,
 * nem com a lista rolada. Usa só a posição vertical, então não reage ao arrasto lateral do pager.
 */
fun Modifier.cabeNaTela(margemCw: Float = 1.6f): Modifier = composed {
    var escala by remember { mutableFloatStateOf(1f) }
    val margem = with(LocalDensity.current) { margemCw.cw.toPx() }
    this
        .onGloballyPositioned { co ->
            val raiz = co.findRootCoordinates().size
            val r = min(raiz.width, raiz.height) / 2f - margem
            val cy = raiz.height / 2f
            val y = co.positionInRoot().y
            val h = co.size.height
            val w = co.size.width
            if (w <= 0) return@onGloballyPositioned
            val dy = max(abs(y - cy), abs(y + h - cy))
            val meia = if (dy >= r) 0f else sqrt(r * r - dy * dy)
            escala = (meia / (w / 2f)).coerceIn(0.5f, 1f)
        }
        .graphicsLayer {
            scaleX = escala
            scaleY = escala
            alpha = ((escala - 0.5f) / 0.35f).coerceIn(0f, 1f)
        }
}
