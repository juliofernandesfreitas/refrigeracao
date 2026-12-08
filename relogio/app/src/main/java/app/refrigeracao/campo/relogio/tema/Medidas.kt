package app.refrigeracao.campo.relogio.tema

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp

/**
 * O protótipo mede tudo em "cqw" (1% da largura da tela redonda). Aqui é igual:
 * [LocalCw] guarda quanto vale 1% da largura, e tudo se ajusta sozinho ao Watch de 40 ou 44 mm.
 */
val LocalCw = staticCompositionLocalOf { 2.dp }

/** Tamanho em % da largura da tela, como Dp. */
val Number.cw: Dp
    @Composable @ReadOnlyComposable
    get() = LocalCw.current * this.toFloat()

/** Tamanho de letra em % da largura da tela (não cresce com a letra grande do sistema, para não cortar). */
val Number.cwSp: TextUnit
    @Composable @ReadOnlyComposable
    get() {
        val n = this.toFloat()
        return with(LocalDensity.current) { (LocalCw.current * n).toSp() }
    }

/** Tamanho do texto escolhido em Sistema: 0 Normal, 1 Grande, 2 Máximo. */
val LocalNivelTexto = staticCompositionLocalOf { 0 }

val NOMES_NIVEL_TEXTO = listOf("Normal", "Grande", "Máximo")

/**
 * Quanto a página aumenta em cada nível: tudo cresce junto (letras, cartões, medidores), a página
 * rola na vertical e cada linha encolhe só o necessário para caber no círculo (ver ColunaRedonda).
 */
fun zoomDoNivel(nivel: Int): Float = when (nivel) { 1 -> 1.2f; 2 -> 1.4f; else -> 1f }

/** Raiz do tema: mede a tela e fornece a unidade. */
@Composable
fun TemaRelogio(conteudo: @Composable () -> Unit) {
    BoxWithConstraints(Modifier.fillMaxSize()) {
        CompositionLocalProvider(LocalCw provides maxWidth / 100f) {
            conteudo()
        }
    }
}
