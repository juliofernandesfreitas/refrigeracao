package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.em
import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.tema.cwSp
import java.util.Locale

/**
 * Texto dos temas Samsung e Garmin. A fonte é a do sistema: no Galaxy Watch é a fonte Samsung, a mesma
 * das referências. Algarismos de largura fixa ("tnum") para os números não pularem quando mudam.
 */
@Composable
fun T(
    texto: String,
    tamanhoCw: Float,
    modifier: Modifier = Modifier,
    cor: Color = Color.White,
    peso: FontWeight = FontWeight.Normal,
    italico: Boolean = false,
    alinhar: TextAlign = TextAlign.Center,
    espacamentoEm: Float = 0f,
    brilho: Color? = null,
    fonte: FontFamily = FontFamily.Default,
    maxLinhas: Int = 1,
    alturaLinha: Float? = null,
) = TA(AnnotatedString(texto), tamanhoCw, modifier, cor, peso, italico, alinhar, espacamentoEm, brilho, fonte, maxLinhas, alturaLinha)

@Composable
fun TA(
    texto: AnnotatedString,
    tamanhoCw: Float,
    modifier: Modifier = Modifier,
    cor: Color = Color.White,
    peso: FontWeight = FontWeight.Normal,
    italico: Boolean = false,
    alinhar: TextAlign = TextAlign.Center,
    espacamentoEm: Float = 0f,
    brilho: Color? = null,
    fonte: FontFamily = FontFamily.Default,
    maxLinhas: Int = 1,
    alturaLinha: Float? = null,
) {
    val base = tamanhoCw * LocalEscalaTexto.current
    BasicText(
        text = texto,
        modifier = modifier,
        style = TextStyle(
            color = cor,
            fontFamily = fonte,
            fontWeight = peso,
            fontStyle = if (italico) FontStyle.Italic else FontStyle.Normal,
            fontSize = base.cwSp,
            letterSpacing = espacamentoEm.em,
            textAlign = alinhar,
            fontFeatureSettings = "tnum",
            lineHeight = alturaLinha?.em ?: TextStyle.Default.lineHeight,
            shadow = brilho?.let { Shadow(it, Offset.Zero, 14f) },
        ),
        maxLines = maxLinhas,
        softWrap = maxLinhas > 1,
        overflow = TextOverflow.Ellipsis,
    )
}

/** Multiplica o tamanho do texto de uma árvore de telas (os temas Samsung/Garmin usam letra maior). */
val LocalEscalaTexto = androidx.compose.runtime.staticCompositionLocalOf { 1f }

/** "34,0 psi" com a unidade menor. */
fun valorUnidade(valor: String, unidade: String, escala: Float = 0.62f, corUnidade: Color? = null): AnnotatedString = buildAnnotatedString {
    append(valor)
    if (unidade.isNotEmpty()) {
        withStyle(SpanStyle(fontSize = escala.em, fontWeight = FontWeight.Normal, color = corUnidade ?: Color.Unspecified)) {
            append(if (unidade.startsWith("°")) unidade else " $unidade")
        }
    }
}

/** "Refri Watch Pro" com o "Pro" na cor do acento. */
fun marca(corPro: Color, italicoPro: Boolean = false): AnnotatedString = buildAnnotatedString {
    append("Refri Watch ")
    withStyle(SpanStyle(color = corPro, fontStyle = if (italicoPro) FontStyle.Italic else FontStyle.Normal)) { append("Pro") }
}

/** Formatação dos temas novos (vírgula decimal como no app do celular; "--" quando falta). */
object F {
    private val br = Locale.forLanguageTag("pt-BR")
    fun um(x: Double?): String = if (x == null || x.isNaN()) "--" else String.format(br, "%.1f", x)
    fun sinal(x: Double?): String = if (x == null || x.isNaN()) "--" else (if (x > 0) "+" else "") + um(x)
    fun inteiro(x: Double?): String = if (x == null || x.isNaN()) "--" else Math.round(x).toString()
    fun temp(x: Double?): String = um(x) + "°C"
    fun k(x: Double?): String = um(x) + " K"
    fun micron(x: Double?): String = Formato.micron(x)
    fun crono(s: Long): String = Formato.cronometro(s)
    fun milhar(x: Number): String = String.format(br, "%,d", x.toLong())
}
