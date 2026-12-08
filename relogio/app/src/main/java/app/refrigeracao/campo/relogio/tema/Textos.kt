package app.refrigeracao.campo.relogio.tema

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.em

/** Texto simples do relógio, já com a fonte e a cor do tema. */
@Composable
fun Texto(
    texto: String,
    tamanhoCw: Float,
    modifier: Modifier = Modifier,
    cor: Color = Cores.texto,
    fonte: FontFamily = Grotesk,
    peso: FontWeight = FontWeight.Normal,
    espacamentoEm: Float = 0f,
    alturaLinha: Float? = null,
    alinhar: TextAlign = TextAlign.Center,
    maiusculas: Boolean = false,
    maxLinhas: Int = 1,
) {
    val tamanho = tamanhoCw.cwSp
    BasicText(
        text = if (maiusculas) texto.uppercase() else texto,
        modifier = modifier,
        style = TextStyle(
            color = cor,
            fontFamily = fonte,
            fontWeight = peso,
            fontSize = tamanho,
            letterSpacing = espacamentoEm.em,
            lineHeight = if (alturaLinha != null) (alturaLinha).em else TextStyle.Default.lineHeight,
            textAlign = alinhar,
        ),
        maxLines = maxLinhas,
        overflow = if (maxLinhas > 1) TextOverflow.Ellipsis else TextOverflow.Clip,
        softWrap = maxLinhas > 1,
    )
}

/** Rótulo pequeno em maiúsculas (".wlabel" do protótipo). */
@Composable
fun Rotulo(texto: String, modifier: Modifier = Modifier, cor: Color = Cores.textoApagado) =
    Texto(texto, 2.45f, modifier, cor = cor, peso = FontWeight.Medium, espacamentoEm = 0.16f, maiusculas = true)

/** Unidade ao lado do número (psi, µ, °C). */
@Composable
fun Unidade(texto: String, modifier: Modifier = Modifier) =
    Texto(texto, 2.55f, modifier, cor = Cores.textoApagado, espacamentoEm = 0.08f)

/** Código do canal ("LP · BAIXA"). */
@Composable
fun CodigoCanal(texto: String, cor: Color, modifier: Modifier = Modifier) =
    Texto(texto, 2.65f, modifier, cor = cor, fonte = Mono, espacamentoEm = 0.13f, maiusculas = true)

/** Número de leitura, em fonte de largura fixa para não "pular" quando muda. */
@Composable
fun Numero(
    texto: String,
    tamanhoCw: Float,
    cor: Color,
    modifier: Modifier = Modifier,
    espacamentoEm: Float = -0.08f,
    peso: FontWeight = FontWeight.Normal,
) = Texto(texto, tamanhoCw, modifier, cor = cor, fonte = Mono, peso = peso, espacamentoEm = espacamentoEm, alturaLinha = 0.95f)
