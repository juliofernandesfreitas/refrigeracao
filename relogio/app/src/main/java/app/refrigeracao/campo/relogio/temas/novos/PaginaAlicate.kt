package app.refrigeracao.campo.relogio.temas.novos

import android.graphics.Typeface
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.Grotesk
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.tema.Mono
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.tema.cwSp
import app.refrigeracao.campo.relogio.temas.Estilo
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.comum.Grandeza
import app.refrigeracao.campo.relogio.temas.comum.LocalEscalaTexto
import app.refrigeracao.campo.relogio.temas.comum.Onda
import app.refrigeracao.campo.relogio.temas.comum.Selo
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate
import app.refrigeracao.campo.relogio.temas.comum.animar
import app.refrigeracao.campo.relogio.temas.comum.gradienteArco
import app.refrigeracao.campo.relogio.temas.comum.visorAlicate
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/*
 * Página do alicate, igual em todos os temas na organização (o desenho aprovado está em docs/relogio-alicate.md):
 * arco da escala na borda, nome da medição com o símbolo, o número grande e mínimo/máximo embaixo.
 * A letra já é grande: o "Tamanho do texto" não muda esta página.
 */

private val Ambar = Color(0xFFFFC43D)
private val Vermelho = Color(0xFFFF5A4F)
private val Cinza = Color(0xFF8A94A3)

/** Cor da medição e a cor de onde o degradê começa (Samsung). */
private fun cores(g: Grandeza): Pair<Color, Color> = when (g) {
    Grandeza.Corrente -> Color(0xFFD8F34A) to Color(0xFF63D66E)
    Grandeza.Tensao -> Color(0xFFB78CFF) to Color(0xFF5B7BFF)
    Grandeza.Resistencia -> Color(0xFFFF7AC8) to Color(0xFFB44DFF)
    Grandeza.Outra -> Color(0xFF6FE3FF) to Color(0xFF2F9BFF)
}

private enum class TipoArco { Fino, Cheio, Degrade, Segmentos }
private enum class Quadro { Nenhum, Pilula, Placa }

/** Como cada família de tema desenha a página. Medidas em % da largura. */
private class Traje(
    val arco: TipoArco, val espessura: Float, val trilho: Color,
    val fonte: FontFamily, val fonteNumero: FontFamily, val pesoNumero: FontWeight, val italicoNumero: Boolean, val tamanhoNumero: Float,
    val pesoRotulo: FontWeight, val tamanhoRotulo: Float, val maiusculas: Boolean, val rotuloColorido: Boolean,
    val tamanhoUnidade: Float, val tamanhoMinMax: Float, val quadro: Quadro, val cartao: Color, val borda: Color,
)

private val condensada = FontFamily(Typeface.create("sans-serif-condensed", Typeface.BOLD))
private val condensadaItalica = FontFamily(Typeface.create("sans-serif-condensed", Typeface.BOLD_ITALIC))

private fun trajeDe(e: Estilo): Traje = when {
    e.id == TemaId.ORIGINAL -> Traje(
        TipoArco.Fino, 1.4f, Color(0xFF1C2629), Mono, Grotesk, FontWeight.Light, false, 25.9f,
        FontWeight.Normal, 4.9f, true, false, 9f, 6f, Quadro.Nenhum, Color.Black, Color.Black,
    )
    e.id == TemaId.LEITURA -> Traje(
        TipoArco.Cheio, 3.7f, Color(0xFF22262C), FontFamily.Default, FontFamily.Default, FontWeight.Bold, false, 25.9f,
        FontWeight.Bold, 5.9f, false, true, 9.3f, 6.4f, Quadro.Nenhum, Color.Black, Color.Black,
    )
    e.id.samsung -> Traje(
        TipoArco.Degrade, 3f, e.cor.cartao, FontFamily.Default, FontFamily.Default, FontWeight.SemiBold, false, 25.9f,
        FontWeight.Medium, 5.3f, false, false, 9f, 5.6f, Quadro.Pilula, e.cor.cartao, e.cor.borda,
    )
    else -> Traje(
        TipoArco.Segmentos, 3.2f, Color(0xFF2B2D31), condensada, condensadaItalica, FontWeight.Bold, true, 29f,
        FontWeight.Bold, 5.7f, true, false, 10f, 5.7f, Quadro.Placa, e.cor.cartao, e.cor.borda,
    )
}

@Composable
fun PaginaAlicate() {
    val c = LocalContexto.current
    val t = trajeDe(LocalEstilo.current)
    val v = visorAlicate(c.leituras.alicate, c.textoSemSinal.takeIf { c.semSinal }, c.demo, (c.agora - c.leituras.momento).takeIf { c.pelaInternet })
    val parado = v.situacao == SituacaoVisor.Parado
    val acima = v.situacao == SituacaoVisor.AcimaDaEscala
    val cor = if (parado) Cinza else cores(v.grandeza).first
    CompositionLocalProvider(LocalEscalaTexto provides 1f) {
        Box(Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
            ArcoEscala(v, t)
            if (v.origem != null) T(v.origem, 3.9f, Modifier.offset(y = (-32f).cw), cor = Color(0xFFB4BECB), peso = t.pesoRotulo, fonte = t.fonte)
            // Nome da medição com o símbolo.
            Row(
                Modifier.offset(y = (if (t.quadro == Quadro.Nenhum) -21f else -23f).cw),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2f.cw),
            ) {
                if (v.onda != Onda.Nenhuma) Simbolo(v.onda, cor)
                T(
                    if (t.maiusculas) v.funcao.uppercase() else v.funcao, t.tamanhoRotulo,
                    cor = if (t.rotuloColorido) cor else Color.White, peso = t.pesoRotulo, fonte = t.fonte,
                )
            }
            NumeroGrande(v, t, corNumero = when { parado -> Cinza; acima -> Vermelho; else -> Color.White }, corUnidade = cor, Modifier.offset(y = (-3.5f).cw))
            // Mínimo e máximo, ou a frase que explica o que está acontecendo.
            Box(Modifier.offset(y = (if (t.quadro == Quadro.Nenhum) 15.5f else 17.6f).cw)) {
                if (v.mensagem != null) T(
                    v.mensagem, 5.3f, Modifier.width(74f.cw), cor = if (parado) Ambar else Vermelho,
                    peso = t.pesoRotulo, fonte = t.fonte, maxLinhas = 2,
                )
                else if (v.min != null && v.max != null) Row(horizontalArrangement = Arrangement.spacedBy((if (t.quadro == Quadro.Nenhum) 5f else 2.4f).cw)) {
                    // Com número comprido ("-128,10") a letra dos dois diminui, para caberem lado a lado.
                    val q = (6.4f / maxOf(v.min.length, v.max.length)).coerceIn(0.7f, 1f)
                    Extremo("mín", v.min, t, q)
                    Extremo("máx", v.max, t, q)
                }
            }
            Row(Modifier.offset(y = 34f.cw), horizontalArrangement = Arrangement.spacedBy(1.4f.cw)) { v.selos.forEach { Etiqueta(it, t) } }
        }
    }
}

/** O número e a unidade na mesma linha de base; encolhe só o que precisa para não encostar no arco. */
@Composable
private fun NumeroGrande(v: VisorAlicate, t: Traje, corNumero: Color, corUnidade: Color, modifier: Modifier) {
    val medidor = rememberTextMeasurer()
    @Composable fun largura(texto: String, tam: Float, fonte: FontFamily, peso: FontWeight, italico: Boolean) = with(LocalDensity.current) {
        medidor.measure(texto, TextStyle(fontSize = tam.cwSp, fontFamily = fonte, fontWeight = peso, fontStyle = if (italico) FontStyle.Italic else FontStyle.Normal, letterSpacing = (-0.02f).em, fontFeatureSettings = "tnum")).size.width / 1f.cw.toPx()
    }
    val unidade = v.unidade.takeIf { v.situacao != SituacaoVisor.AcimaDaEscala }.orEmpty()
    val total = largura(v.texto, t.tamanhoNumero, t.fonteNumero, t.pesoNumero, t.italicoNumero) +
        (if (unidade.isEmpty()) 0f else 2f + largura(unidade, t.tamanhoUnidade, t.fonte, t.pesoRotulo, false))
    val q = (77f / total).coerceAtMost(1f)
    Row(modifier) {
        T(v.texto, t.tamanhoNumero * q, Modifier.alignByBaseline(), cor = corNumero, peso = t.pesoNumero, italico = t.italicoNumero, espacamentoEm = -0.02f, fonte = t.fonteNumero)
        if (unidade.isNotEmpty()) T(unidade, t.tamanhoUnidade * q, Modifier.alignByBaseline().padding(start = 2f.cw), cor = corUnidade, peso = t.pesoRotulo, fonte = t.fonte)
    }
}

@Composable
private fun Extremo(nome: String, valor: String, t: Traje, q: Float) {
    val forma = RoundedCornerShape((if (t.quadro == Quadro.Pilula) 5f else 1.6f).cw)
    val caixa = if (t.quadro == Quadro.Nenhum) Modifier
        else Modifier.background(t.cartao, forma).border(1.dp, t.borda, forma).padding(horizontal = 3f.cw, vertical = 2f.cw)
    Row(caixa, horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) {
        T(if (t.maiusculas) nome.uppercase() else nome, t.tamanhoMinMax * 0.78f * q, Modifier.alignByBaseline(), cor = Color(0xFFB4BECB), peso = t.pesoRotulo, fonte = t.fonte)
        T(valor, t.tamanhoMinMax * q, Modifier.alignByBaseline(), peso = t.pesoRotulo, fonte = t.fonte)
    }
}

@Composable
private fun Etiqueta(s: Selo, t: Traje) {
    if (s == Selo.Auto) { T(s.texto, 4.4f, Modifier.padding(vertical = 1f.cw), cor = Color(0xFFB4BECB), peso = t.pesoRotulo, fonte = t.fonte); return }
    val forma = RoundedCornerShape((if (t.quadro == Quadro.Placa) 1.2f else 4f).cw)
    Box(Modifier.background(Ambar, forma).padding(horizontal = 2.6f.cw, vertical = 1.1f.cw)) {
        T(s.texto, 4.4f, cor = Color(0xFF1A1300), peso = if (t.pesoRotulo == FontWeight.Normal) FontWeight.Medium else t.pesoRotulo, fonte = t.fonte)
    }
}

@Composable
private fun Simbolo(onda: Onda, cor: Color) {
    Canvas(Modifier.width(6f.cw).height(4f.cw)) {
        val w = size.width; val h = size.height
        val traco = Stroke(h * 0.17f, cap = StrokeCap.Round, join = StrokeJoin.Round)
        when (onda) {
            Onda.Alternada -> drawPath(Path().apply {
                moveTo(w * 0.05f, h * 0.55f)
                cubicTo(w * 0.2f, -h * 0.25f, w * 0.4f, -h * 0.05f, w * 0.5f, h * 0.5f)
                cubicTo(w * 0.6f, h * 1.05f, w * 0.8f, h * 1.25f, w * 0.95f, h * 0.45f)
            }, cor, style = traco)
            Onda.Continua -> {
                drawLine(cor, Offset(w * 0.05f, h * 0.32f), Offset(w * 0.95f, h * 0.32f), traco.width, StrokeCap.Round)
                for (k in 0..2) drawLine(cor, Offset(w * (0.05f + 0.35f * k), h * 0.72f), Offset(w * (0.25f + 0.35f * k), h * 0.72f), traco.width, StrokeCap.Round)
            }
            Onda.Resistencia -> drawPath(Path().apply {
                moveTo(0f, h * 0.5f); lineTo(w * 0.2f, h * 0.5f); lineTo(w * 0.33f, h * 0.08f); lineTo(w * 0.5f, h * 0.92f)
                lineTo(w * 0.67f, h * 0.08f); lineTo(w * 0.8f, h * 0.5f); lineTo(w, h * 0.5f)
            }, cor, style = traco)
            Onda.Nenhuma -> {}
        }
    }
}

// ---------------------------------------------------------------- arco da escala

private const val INICIO = 135f
private const val VARREDURA = 270f
private const val RAIO = 48.4f
private const val SEGMENTOS = 45

/** Trilho, faixa apagada até o máximo com a marca branca, e o arco aceso até a leitura. */
@Composable
private fun ArcoEscala(v: VisorAlicate, t: Traje) {
    val acima = v.situacao == SituacaoVisor.AcimaDaEscala
    val (cor, corInicio) = when {
        acima -> Vermelho to Color(0xFFC81E3A)
        v.guardado -> Ambar to Color(0xFFFF8A1F)
        else -> cores(v.grandeza)
    }
    val f = animar(if (acima) 1f else v.fracao ?: 0f, "alicate")
    val fMax = v.fracaoMax
    val cw = with(LocalDensity.current) { LocalCw.current.toPx() }
    val riscos = if (t.arco == TipoArco.Fino) Cores.textoApagado else null
    Canvas(Modifier.fillMaxSize()) {
        val w = t.espessura * cw
        val r = RAIO * cw - w / 2f
        if (t.arco == TipoArco.Segmentos) segmentos(r, w, f, fMax ?: 0f, cor, t.trilho)
        else {
            arco(SolidColor(t.trilho), 0f, 1f, r, w, StrokeCap.Round)
            if (fMax != null && fMax > f) arco(SolidColor(cor.copy(alpha = 0.5f)), f, fMax, r, w, StrokeCap.Butt)
            val pincel = if (t.arco == TipoArco.Degrade) gradienteArco(corInicio, cor, INICIO, VARREDURA, center) else SolidColor(cor)
            if (f > 0.002f) arco(pincel, 0f, f, r, w, StrokeCap.Round)
        }
        if (riscos != null) for (k in 0..20) {
            val maior = k % 5 == 0
            risco(k / 20f, 45.4f * cw, (if (maior) 3f else 1.5f) * cw, 0.35f * cw, if (maior) riscos else riscos.copy(alpha = 0.6f))
        }
        if (fMax != null) risco(fMax, r - w / 2f + 0.4f * cw, 3.6f * cw, 0.8f * cw, Color.White)
    }
}

private fun DrawScope.arco(pincel: Brush, de: Float, ate: Float, r: Float, w: Float, ponta: StrokeCap) =
    drawArc(pincel, INICIO + VARREDURA * de, VARREDURA * (ate - de), false, Offset(center.x - r, center.y - r), Size(2 * r, 2 * r), style = Stroke(w, cap = ponta))

private fun DrawScope.segmentos(r: Float, w: Float, f: Float, fMax: Float, cor: Color, trilho: Color) {
    for (k in 0 until SEGMENTOS) {
        val meio = (k + 0.5f) / SEGMENTOS
        val tinta = if (meio <= f) cor else if (meio <= fMax) cor.copy(alpha = 0.45f) else trilho
        arco(SolidColor(tinta), (k + 0.17f) / SEGMENTOS, (k + 0.83f) / SEGMENTOS, r, w, StrokeCap.Butt)
    }
}

/** Risco da borda para dentro, na posição [p] (0 a 1) da escala. */
private fun DrawScope.risco(p: Float, r: Float, comprimento: Float, espessura: Float, cor: Color) {
    val a = (INICIO + VARREDURA * p) * PI.toFloat() / 180f
    drawLine(cor, Offset(center.x + cos(a) * r, center.y + sin(a) * r), Offset(center.x + cos(a) * (r - comprimento), center.y + sin(a) * (r - comprimento)), espessura, StrokeCap.Round)
}
