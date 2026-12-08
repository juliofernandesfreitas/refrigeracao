package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.tema.LocalNivelTexto
import app.refrigeracao.campo.relogio.tema.zoomDoNivel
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
    if (LocalNivelTexto.current > 0) return@composed this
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

/**
 * Coluna das páginas nos tamanhos de texto Grande e Máximo: mede as linhas numa tela virtual maior
 * ([zoom] × a largura), empilha uma embaixo da outra (a página rola) e encolhe cada linha só o necessário
 * para caber no círculo na altura em que ela está, como a ScalingLazyColumn do Wear OS. A linha no meio da
 * tela fica no tamanho cheio. Com [alturaMin] o conteúdo fica centralizado quando cabe.
 */
@Composable
fun ColunaRedonda(
    rolagem: ScrollState,
    zoom: Float,
    modifier: Modifier = Modifier,
    alturaMin: Dp = 0.dp,
    margemCw: Float = 1.6f,
    conteudo: @Composable ColumnScope.() -> Unit,
) {
    var origem by remember { mutableFloatStateOf(0f) }
    var raiz by remember { mutableStateOf(IntSize.Zero) }
    val margem = with(LocalDensity.current) { margemCw.cw.toPx() }
    Column(modifier) {
        val escopo = this
        Layout(
            content = { escopo.conteudo() },
            modifier = Modifier.fillMaxWidth().heightIn(min = alturaMin).onGloballyPositioned { co ->
                raiz = co.findRootCoordinates().size
                origem = co.positionInRoot().y + rolagem.value
            },
        ) { medidas, c ->
            val larguraVirtual = (c.maxWidth * zoom).toInt()
            // Largura do que a linha desenha: um bloco que ocupa a largura toda pode ter o conteúdo bem mais estreito.
            val conteudoL = medidas.map { m -> runCatching { m.maxIntrinsicWidth(Constraints.Infinity) }.getOrNull() }
            val pecas = medidas.map { it.measure(Constraints(maxWidth = larguraVirtual)) }
            val total = pecas.sumOf { it.height }
            val altura = maxOf(total, c.minHeight)
            layout(c.maxWidth, altura) {
                var y = (altura - total) / 2
                pecas.forEachIndexed { k, p ->
                    val topo = y
                    val cheia = p.width >= larguraVirtual * 0.97f
                    val intr = conteudoL[k]?.takeIf { cheia && it > 0 }?.coerceAtMost(p.width)
                    p.placeWithLayer((c.maxWidth - p.width) / 2, topo) {
                        if (raiz.height == 0 || p.width == 0) return@placeWithLayer
                        val r = min(raiz.width, raiz.height) / 2f - margem
                        val cy = raiz.height / 2f
                        val normal = 1f / zoom
                        val mh = p.height / 2f
                        val dAgora = abs(origem - rolagem.value + topo + mh - cy)
                        val dNormal = abs(origem + (topo + mh) * normal - cy)
                        // Quanto o retângulo da linha cabe agora e quanto cabia no desenho Normal (no lugar dela, sem rolar).
                        // Onde o retângulo é maior que o desenho (cabeçalho perto da borda, bloco da largura toda), a linha
                        // pode passar do círculo o mesmo tanto que já passava no desenho Normal.
                        val folga = (cabeNoCirculo(p.width / 2f, mh, dNormal, r) / normal).coerceIn(0.3f, 1f)
                        val agora = cabeNoCirculo(p.width / 2f, mh, dAgora, r)
                        val q = when {
                            // Cabeçalho e rodapé (perto da borda no desenho Normal) ficam no tamanho Normal.
                            dNormal > 0.6f * r -> min(agora / folga, normal)
                            // Bloco da largura toda: o conteúdo também tem de caber (sem saber a largura dele, fica no Normal).
                            cheia -> min(agora / folga, intr?.let { cabeNoCirculo(it / 2f, mh, dAgora, r) } ?: normal)
                            else -> agora
                        }
                        // Na borda pode ficar até 20% menor que o Normal; se nem assim cabe, vai apagando (é só rolar).
                        val s = q.coerceIn(0.8f * normal, 1f)
                        scaleX = s
                        scaleY = s
                        alpha = ((q - 0.6f * normal) / (0.2f * normal)).coerceIn(0f, 1f)
                    }
                    y += p.height
                }
            }
        }
    }
}

/**
 * Corpo rolável de uma página: no tamanho Normal é uma coluna comum; em Grande e Máximo aumenta tudo
 * ([zoomDoNivel]) e usa a [ColunaRedonda]. O [modifier] (margens) é medido antes do aumento.
 */
@Composable
fun ColunaRolavel(
    rolagem: ScrollState,
    modifier: Modifier = Modifier,
    conteudo: @Composable ColumnScope.() -> Unit,
) {
    val nivel = LocalNivelTexto.current
    if (nivel == 0) {
        Column(Modifier.fillMaxSize().verticalScroll(rolagem).then(modifier), horizontalAlignment = Alignment.CenterHorizontally, content = conteudo)
    } else {
        val zoom = zoomDoNivel(nivel)
        val folga = 30f.cw
        CompositionLocalProvider(LocalCw provides LocalCw.current * zoom) {
            Box(Modifier.fillMaxSize().verticalScroll(rolagem)) {
                ColunaRedonda(rolagem, zoom, Modifier.fillMaxWidth().then(modifier).padding(bottom = folga), margemCw = 3f / zoom, conteudo = conteudo)
            }
        }
    }
}

/** Maior escala em que um retângulo (meias medidas [mw] × [mh]) com o centro a [d] do centro cabe num círculo de raio [r]. */
private fun cabeNoCirculo(mw: Float, mh: Float, d: Float, r: Float): Float {
    val cc = d * d - r * r
    if (cc >= 0f) return 0f
    val a = mw * mw + mh * mh
    val b = 2f * d * mh
    return (-b + sqrt(b * b - 4f * a * cc)) / (2f * a)
}
