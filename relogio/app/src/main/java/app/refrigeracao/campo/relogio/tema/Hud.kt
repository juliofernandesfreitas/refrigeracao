package app.refrigeracao.campo.relogio.tema

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Moldura HUD da tela redonda: três anéis, 48 marcas (uma forte a cada 4) e colchetes.
 * Desenhada num quadro de 100×100 como no protótipo.
 */
@Composable
fun MolduraHud(modifier: Modifier = Modifier, opacidade: Float = 0.72f) {
    Canvas(modifier.fillMaxSize().alpha(opacidade)) {
        val u = size.minDimension / 100f
        val c = Offset(size.width / 2f, size.height / 2f)
        val fino = 1f
        fun p(x: Float, y: Float) = Offset(c.x + (x - 50f) * u, c.y + (y - 50f) * u)

        drawCircle(Cores.trilho, radius = 48.2f * u, center = c, style = Stroke(1.4f))
        drawCircle(Cores.trilho, radius = 44.8f * u, center = c, style = Stroke(fino))
        drawCircle(
            Cores.trilho.copy(alpha = Cores.trilho.alpha * 0.65f), radius = 41.8f * u, center = c,
            style = Stroke(fino, pathEffect = PathEffect.dashPathEffect(floatArrayOf(0.35f * u, 2.1f * u))),
        )
        val forte = Cores.acento.copy(alpha = 0.30f)
        for (i in 0 until 48) {
            val a = i * 7.5f * PI.toFloat() / 180f
            val maior = i % 4 == 0
            val r1 = if (maior) 44.9f else 45.8f
            drawLine(
                if (maior) forte else Cores.trilho,
                p(50f + cos(a) * r1, 50f + sin(a) * r1),
                p(50f + cos(a) * 47f, 50f + sin(a) * 47f),
                strokeWidth = if (maior) 1.6f else fino,
            )
        }
        for ((x1, x2) in listOf(12f to 19f, 81f to 88f)) for (y in listOf(34f, 66f)) {
            drawLine(Cores.trilho, p(x1, y), p(x2, y), strokeWidth = fino)
        }
        val colchete = Cores.acento.copy(alpha = 0.75f)
        drawLine(colchete, p(46f, 5.5f), p(54f, 5.5f), strokeWidth = 1.6f)
        drawLine(colchete, p(46f, 94.5f), p(54f, 94.5f), strokeWidth = 1.6f)
    }
}

/** Selo "DEMO": aparece enquanto o relógio mostra números de exemplo (sem dados do celular). */
@Composable
fun SeloDemo() {
    Box(
        Modifier
            .border(1.dp, Cores.alerta.copy(alpha = 0.46f), RoundedCornerShape(1.dp))
            .background(Cores.alerta.copy(alpha = 0.05f))
            .padding(horizontal = 1.4f.cw, vertical = 0.35f.cw),
    ) {
        Texto("DEMO", 2.25f, cor = Cores.alerta, fonte = Mono, espacamentoEm = 0.15f)
    }
}

/** Bolinha de ligação com o celular: verde ligado, âmbar sem sinal. */
@Composable
fun LuzLigacao(ligado: Boolean, tamanhoCw: Float = 1.4f) {
    val cor = if (ligado) Cores.vacuo else Cores.alerta
    Box(
        Modifier
            .size(tamanhoCw.cw)
            .drawBehind {
                if (ligado) drawCircle(cor.copy(alpha = 0.35f), radius = size.minDimension)
            }
            .background(cor, CircleShape),
    )
}

/** Cabeçalho de cada tela: hora, luz de ligação, título entre linhas e detalhe opcional. */
@Composable
fun Cabecalho(titulo: String, hora: String, ligado: Boolean, demo: Boolean, detalhe: String? = null) {
    Column(Modifier.width(72f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(
            Modifier.height(4.2f.cw),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(1.6f.cw),
        ) {
            if (demo) SeloDemo()
            Texto(hora, 3.1f, fonte = Mono, espacamentoEm = 0.03f)
            LuzLigacao(ligado)
        }
        Row(
            Modifier.fillMaxWidth().padding(top = 1.2f.cw),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(1.6f.cw),
        ) {
            Box(Modifier.weight(1f).height(1.dp).background(Brush.horizontalGradient(listOf(Color.Transparent, Cores.trilho))))
            Texto(titulo, 3.25f, peso = FontWeight.Medium, espacamentoEm = 0.18f, maiusculas = true)
            Box(Modifier.weight(1f).height(1.dp).background(Brush.horizontalGradient(listOf(Cores.trilho, Color.Transparent))))
        }
        if (detalhe != null) {
            Texto(
                detalhe, 2.15f, Modifier.padding(top = 0.8f.cw),
                cor = Cores.textoApagado, fonte = Mono, espacamentoEm = 0.15f, maiusculas = true,
            )
        }
    }
}

/**
 * Casca de uma tela: fundo preto, moldura HUD, área segura do círculo, cabeçalho e corpo centralizado.
 */
@Composable
fun TelaHud(
    titulo: String,
    hora: String,
    ligado: Boolean,
    demo: Boolean,
    detalhe: String? = null,
    semSinal: Boolean = false,
    textoSemSinal: String = "Sem sinal do celular",
    corpo: @Composable ColumnScope.() -> Unit,
) {
    Box(Modifier.fillMaxSize().background(Cores.tela)) {
        MolduraHud()
        if (LocalNivelTexto.current > 0) {
            // Texto Grande ou Máximo: tudo aumenta e a tela rola; cada linha encolhe só o que precisa na borda.
            app.refrigeracao.campo.relogio.temas.comum.ColunaRolavel(
                androidx.compose.foundation.rememberScrollState(),
                Modifier.padding(top = 7.5f.cw, start = 10f.cw, end = 10f.cw, bottom = 8f.cw),
            ) {
                Cabecalho(titulo, hora, ligado, demo, detalhe)
                if (semSinal) FaixaSemSinal(textoSemSinal)
                corpo()
            }
            return@Box
        }
        Column(
            Modifier.fillMaxSize().padding(top = 7.5f.cw, start = 10f.cw, end = 10f.cw, bottom = 8f.cw),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Cabecalho(titulo, hora, ligado, demo, detalhe)
            if (semSinal) FaixaSemSinal(textoSemSinal)
            // Com letra maior o corpo pode não caber: rola (e continua centralizado quando cabe).
            androidx.compose.foundation.layout.BoxWithConstraints(Modifier.fillMaxWidth().weight(1f).alpha(if (semSinal) 0.4f else 1f)) {
                val altura = maxHeight
                Column(
                    Modifier.fillMaxWidth().verticalScroll(androidx.compose.foundation.rememberScrollState()).heightIn(min = altura),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                    content = corpo,
                )
            }
        }
    }
}

/** Faixa âmbar quando o celular parou de mandar dados (os números ficam apagados). */
@Composable
fun FaixaSemSinal(texto: String = "Sem sinal do celular") {
    Box(
        Modifier
            .padding(top = 0.8f.cw)
            .background(Cores.alerta, RoundedCornerShape(1.dp))
            .padding(horizontal = 1.8f.cw, vertical = 0.45f.cw),
    ) {
        Texto(texto.uppercase(), 2.3f, cor = Cores.tela, fonte = Mono, espacamentoEm = 0.05f)
    }
}

enum class TamanhoBotao(val alturaCw: Float, val ladoCw: Float, val letraCw: Float) {
    Normal(7.4f, 3.2f, 3f),
    Pequeno(6.5f, 2.5f, 2.75f),
    Mini(5.8f, 2f, 2.5f),
}

/**
 * Botão do HUD: cantos quase retos, filete colorido à esquerda, fundo de vidro escuro.
 * Afunda um pouco ao tocar.
 */
@Composable
fun BotaoHud(
    texto: String,
    aoTocar: () -> Unit,
    modifier: Modifier = Modifier,
    tom: Tom = Tom.Neutro,
    ativo: Boolean = false,
    tamanho: TamanhoBotao = TamanhoBotao.Normal,
    simbolo: String? = null,
) {
    val toque = remember { MutableInteractionSource() }
    val apertado by toque.collectIsPressedAsState()
    val escala by animateFloatAsState(if (apertado) 0.95f else 1f, label = "botao")

    val corDestaque: Color? = when {
        ativo -> Cores.acento
        tom == Tom.Vacuo || tom == Tom.Alerta -> tom.cor
        else -> null
    }
    val corTexto = when {
        corDestaque != null -> corDestaque
        tom == Tom.Baixa || tom == Tom.Alta -> tom.cor
        else -> Cores.texto
    }
    val borda = corDestaque?.copy(alpha = 0.5f) ?: Cores.trilho
    val fundo: Brush = if (corDestaque != null) {
        val f = if (ativo) 0.12f else if (tom == Tom.Vacuo) 0.11f else 0.10f
        Brush.verticalGradient(listOf(corDestaque.sobre(Cores.tela, f), corDestaque.sobre(Cores.tela, f)))
    } else {
        Brush.verticalGradient(listOf(Cores.vidro, Cores.grafite))
    }
    val filete = corDestaque ?: Cores.trilho
    val forma = RoundedCornerShape(2.dp)

    Box(
        modifier
            .scale(escala)
            .heightIn(min = tamanho.alturaCw.cw)
            .border(1.dp, if (ativo) Cores.acento else borda, forma)
            .background(fundo, forma)
            .drawBehind { drawRect(filete, size = size.copy(width = 2.dp.toPx())) }
            .clickable(interactionSource = toque, indication = null, role = Role.Button, onClick = aoTocar)
            .padding(horizontal = tamanho.ladoCw.cw),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.2f.cw)) {
            if (simbolo != null) Texto(simbolo, 2.7f, cor = corTexto, fonte = Mono)
            Texto(texto, tamanho.letraCw, cor = corTexto, peso = FontWeight.Medium, espacamentoEm = 0.02f)
        }
    }
}

/** Pontinhos de página, embaixo da tela (o atual fica mais alto e claro). */
@Composable
fun BoxScope.PontosPagina(total: Int, atual: Int) {
    Row(
        Modifier.align(Alignment.BottomCenter).padding(bottom = 3.8f.cw),
        horizontalArrangement = Arrangement.spacedBy(0.85f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        repeat(total) { i ->
            val ligado = i == atual
            Box(
                Modifier
                    .width(1.2f.cw)
                    .height(if (ligado) 1f.cw else 0.55f.cw)
                    .background(if (ligado) Cores.texto else Cores.trilho),
            )
        }
    }
}

/** Linha fina divisória. */
@Composable
fun Divisoria(modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().height(1.dp).background(Cores.trilho))
}

/** Traço vertical fino (eixo entre baixa e alta). */
@Composable
fun TracoVertical(modifier: Modifier = Modifier) {
    Box(modifier.width(1.dp).fillMaxHeight().background(Cores.trilho))
}

@Composable
fun Espaco(alturaCw: Float) = Spacer(Modifier.height(alturaCw.cw))
