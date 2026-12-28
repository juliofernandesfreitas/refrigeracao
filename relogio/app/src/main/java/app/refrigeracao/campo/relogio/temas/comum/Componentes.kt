package app.refrigeracao.campo.relogio.temas.comum

import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.Cabeca
import app.refrigeracao.campo.relogio.temas.Chip
import app.refrigeracao.campo.relogio.temas.Enfeite
import app.refrigeracao.campo.relogio.temas.Estilo
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.Pressao
import app.refrigeracao.campo.relogio.temas.TemaId

// ---------------------------------------------------------------- toque

/** Toque com microanimação (afunda um pouco) e sem efeito nas miniaturas. */
@Composable
fun Modifier.toque(aoTocar: () -> Unit): Modifier {
    if (LocalContexto.current.miniatura) return this
    val fonte = remember { MutableInteractionSource() }
    val apertado by fonte.collectIsPressedAsState()
    val escala by animateFloatAsState(if (apertado) 0.93f else 1f, label = "toque")
    return this.scale(escala).clickable(fonte, null, role = Role.Button, onClick = aoTocar)
}

// ---------------------------------------------------------------- cartões

/**
 * Fundo de cartão em "vidro": degradê vertical, borda fina e brilho neon conforme o tema.
 * [tom] tinge o cartão (azul da baixa, vermelho da alta); [cheio] pinta com a cor saturada (Samsung 04).
 */
fun Modifier.cartao(
    e: Estilo,
    tom: Color? = null,
    raio: Dp? = null,
    cheio: Boolean = false,
    forcaTom: Float = 1f,
    borda: Color? = null,
    neon: Float = e.neon,
    raioCw: Float = e.raio,
    cw: Dp,
): Modifier {
    val r = raio ?: (cw * raioCw)
    val forma = RoundedCornerShape(r)
    val fundo: Brush = when {
        tom != null && cheio -> Brush.verticalGradient(listOf(lerp(tom, Color.White, 0.08f), lerp(tom, Color.Black, 0.45f)))
        tom != null -> Brush.verticalGradient(listOf(lerp(e.cor.cartaoFundo, tom, 0.42f * forcaTom), lerp(e.cor.cartaoFundo, tom, 0.16f * forcaTom)))
        else -> Brush.verticalGradient(listOf(e.cor.cartao, e.cor.cartaoFundo))
    }
    val corBorda = borda ?: when {
        tom != null && cheio -> lerp(tom, Color.White, 0.35f)
        tom != null -> tom.copy(alpha = 0.55f * forcaTom.coerceAtMost(1f) + 0.1f)
        else -> e.cor.borda
    }
    val brilho = (tom ?: borda)?.takeIf { neon > 0f }
    return this
        .drawBehind {
            if (brilho != null) {
                val rp = r.toPx()
                for (k in 1..3) {
                    val g = k * 1.6f.dp.toPx()
                    drawRoundRect(
                        brilho.copy(alpha = 0.10f * neon / k),
                        topLeft = Offset(-g, -g), size = Size(size.width + 2 * g, size.height + 2 * g),
                        cornerRadius = CornerRadius(rp + g), style = Stroke(1.8f.dp.toPx()),
                    )
                }
            }
        }
        .background(fundo, forma)
        .border(if (cheio) 1.4.dp else 1.dp, corBorda, forma)
}

@Composable
fun Modifier.cartao(tom: Color? = null, cheio: Boolean = false, forcaTom: Float = 1f, borda: Color? = null, raioCw: Float? = null, neon: Float? = null): Modifier {
    val e = LocalEstilo.current
    return cartao(e, tom, null, cheio, forcaTom, borda, neon ?: e.neon, raioCw ?: e.raio, 1f.cw)
}

/** Pílula pequena ("psi", "R-22 ▾"). */
@Composable
fun Pilula(texto: String, cor: Color, fundo: Color, modifier: Modifier = Modifier, tamanhoCw: Float = 2.7f, borda: Color? = null, peso: FontWeight = FontWeight.Medium, horizCw: Float = 2.4f) {
    Box(
        modifier
            .background(fundo, RoundedCornerShape(50))
            .then(if (borda != null) Modifier.border(1.dp, borda, RoundedCornerShape(50)) else Modifier)
            .padding(horizontal = horizCw.cw, vertical = 0.25f.cw),
        contentAlignment = Alignment.Center,
    ) { T(texto, tamanhoCw, cor = cor, peso = peso) }
}

/** Seletor de fluido "R-22 ▾": mostra o fluido que o celular usa; toque abre a explicação. */
@Composable
fun ChipFluido(modifier: Modifier = Modifier, tamanhoCw: Float = 3.4f) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val borda = if (e.id.garmin || e.id == TemaId.SAMSUNG_05) e.cor.acento else e.cor.baixa
    Row(
        modifier
            .toque { c.acoes.abrir(app.refrigeracao.campo.relogio.temas.Sobreposta.Fluido) }
            .background(Brush.verticalGradient(listOf(lerp(Color.Black, borda, 0.22f), lerp(Color.Black, borda, 0.10f))), RoundedCornerShape(50))
            .border(1.dp, borda.copy(alpha = 0.85f), RoundedCornerShape(50))
            .padding(horizontal = 2.2f.cw, vertical = 0.35f.cw),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(0.9f.cw),
    ) {
        T(c.fluido, tamanhoCw, cor = Color.White, peso = FontWeight.Medium)
        Icone(Ic.Abaixo, tamanhoCw * 0.75f, Color.White, traco = 2.6f)
    }
}

// ---------------------------------------------------------------- cabeçalho

/** "Refri Watch Pro" com o ícone de cada tema. */
@Composable
fun Marca(modifier: Modifier = Modifier, tamanhoCw: Float = 3.5f) {
    val e = LocalEstilo.current
    when (e.cabeca) {
        Cabeca.Montanha -> Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
            Icone(Ic.Montanha, 4.4f, Color.White, traco = 1.5f)
            TA(marca(e.cor.acento, italicoPro = true), tamanhoCw * 1.08f, cor = Color.White, peso = FontWeight.Bold, italico = true)
        }
        else -> Row(modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1f.cw)) {
            when (e.cabeca) {
                Cabeca.LogoQuadrado -> Box(
                    Modifier.size((tamanhoCw * 1.35f).cw)
                        .background(Brush.verticalGradient(listOf(Color(0xFF3FA2FF), Color(0xFF1560E0))), RoundedCornerShape(22)),
                    contentAlignment = Alignment.Center,
                ) { Icone(Ic.Floco, tamanhoCw * 0.95f, Color.White, traco = 2.2f) }
                Cabeca.Floco -> Icone(Ic.Floco, tamanhoCw * 1.15f, e.cor.baixaClara, traco = 2.2f)
                else -> Icone(Ic.Floco, tamanhoCw * 1.15f, Color(0xFF7FC4FF), traco = 2.2f)
            }
            val corPro = when (e.id) {
                TemaId.SAMSUNG_01, TemaId.SAMSUNG_03, TemaId.SAMSUNG_04 -> Color.White
                TemaId.SAMSUNG_02 -> Color(0xFF4FB0FF)
                else -> e.cor.acento
            }
            TA(marca(corPro, italicoPro = e.id.garmin), tamanhoCw, cor = Color.White, peso = FontWeight.Medium, italico = e.id == TemaId.GARMIN_03)
        }
    }
}

/**
 * Cabeçalho das páginas: marca, título e (opcional) voltar "<" à esquerda e um elemento à direita.
 * Os enfeites (chevrons, chamas) vêm do tema.
 */
@Composable
fun Cabecalho(
    titulo: String,
    voltar: Boolean = true,
    marca: Boolean = true,
    tituloCw: Float = 5.4f,
    larguraCw: Float = 62f,
    direita: (@Composable () -> Unit)? = null,
    abaixo: (@Composable () -> Unit)? = null,
    iconeTitulo: Ic? = null,
) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        if (marca) Marca()
        Box(Modifier.width(larguraCw.cw).padding(top = (if (marca) 0.4f else 0f).cw), contentAlignment = Alignment.Center) {
            if (voltar) Box(Modifier.align(Alignment.CenterStart).size(8f.cw).toque { c.acoes.irPara(Pagina.Painel) }, contentAlignment = Alignment.Center) {
                Icone(Ic.Voltar, 4.4f, Color.White, traco = 2.4f)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.2f.cw)) {
                when (e.enfeite) {
                    Enfeite.Chevrons -> Chevrons(true)
                    Enfeite.Chamas -> Chama(true)
                    else -> {}
                }
                if (iconeTitulo != null) Icone(iconeTitulo, tituloCw * 1.05f, if (e.id.garmin || e.id == TemaId.SAMSUNG_05) e.cor.acento else e.cor.baixaClara, preenchido = iconeTitulo == Ic.Sino)
                T(
                    if (e.maiusculas) titulo.uppercase() else titulo, tituloCw,
                    cor = Color.White, peso = FontWeight.Bold, italico = e.italico,
                )
                when (e.enfeite) {
                    Enfeite.Chevrons -> Chevrons(false)
                    Enfeite.Chamas -> Chama(false)
                    else -> {}
                }
            }
            if (direita != null) Box(Modifier.align(Alignment.CenterEnd)) { direita() }
        }
        abaixo?.invoke()
    }
}

/** ">>>" e "<<<" laranja do Garmin 03. */
@Composable
fun Chevrons(esquerda: Boolean) {
    val cor = LocalEstilo.current.cor.acento
    androidx.compose.foundation.Canvas(Modifier.width(6.4f.cw).height(2.6f.cw)) {
        val h = size.height
        for (k in 0 until 3) {
            val x0 = k * size.width / 3.2f
            val a = if (k == 0) 0.45f else if (k == 1) 0.75f else 1f
            val p = androidx.compose.ui.graphics.Path().apply {
                if (!esquerda) {
                    moveTo(x0, 0f); lineTo(x0 + h * 0.45f, 0f); lineTo(x0 + h * 0.95f, h / 2f); lineTo(x0 + h * 0.45f, h); lineTo(x0, h); lineTo(x0 + h * 0.5f, h / 2f); close()
                } else {
                    val xr = size.width - x0
                    moveTo(xr, 0f); lineTo(xr - h * 0.45f, 0f); lineTo(xr - h * 0.95f, h / 2f); lineTo(xr - h * 0.45f, h); lineTo(xr, h); lineTo(xr - h * 0.5f, h / 2f); close()
                }
            }
            drawPath(p, cor.copy(alpha = if (esquerda) a else 1.45f - a))
        }
    }
}

/** Traço curvo laranja ao lado do título (Garmin 05). */
@Composable
fun Chama(esquerda: Boolean) {
    val cor = LocalEstilo.current.cor.acento
    androidx.compose.foundation.Canvas(Modifier.width(4.4f.cw).height(3f.cw)) {
        val w = size.width; val h = size.height
        val p = androidx.compose.ui.graphics.Path().apply {
            if (esquerda) { moveTo(w * 0.1f, h * 0.95f); cubicTo(w * 0.35f, h * 0.2f, w * 0.65f, h * 0.9f, w * 0.95f, h * 0.15f) }
            else { moveTo(w * 0.05f, h * 0.15f); cubicTo(w * 0.35f, h * 0.9f, w * 0.65f, h * 0.2f, w * 0.9f, h * 0.95f) }
        }
        drawPath(p, cor, style = Stroke(0.55f.dp.toPx() * 2.2f, cap = androidx.compose.ui.graphics.StrokeCap.Round))
        drawPath(p, cor.copy(alpha = 0.35f), style = Stroke(0.55f.dp.toPx() * 5f, cap = androidx.compose.ui.graphics.StrokeCap.Round))
    }
}

// ---------------------------------------------------------------- casca da página

/** Casca das páginas Samsung/Garmin: fundo preto absoluto (AMOLED), coluna centralizada. */
@Composable
fun TelaTema(topoCw: Float = 3.6f, modifier: Modifier = Modifier, conteudo: @Composable ColumnScope.() -> Unit) {
    val c = LocalContexto.current
    Box(modifier.fillMaxSize().background(Color.Black)) {
        // Com texto Grande ou Máximo a página aumenta e rola na vertical (ver ColunaRolavel).
        ColunaRolavel(androidx.compose.foundation.rememberScrollState(), Modifier.padding(top = topoCw.cw, bottom = 12f.cw), conteudo)
        if (c.semSinal) SemSinal(Modifier.align(Alignment.Center))
    }
}

/** Na página de alertas: sem a permissão, o relógio não vibra com a tela apagada. */
const val AVISOS_DESLIGADOS = "Notificações desligadas"

/** Aviso quando o celular parou de mandar dados (os números ficam "--"). */
@Composable
fun SemSinal(modifier: Modifier = Modifier) {
    val e = LocalEstilo.current
    Box(
        modifier.background(Color.Black.copy(alpha = 0.82f), RoundedCornerShape(50)).border(1.dp, e.cor.aviso, RoundedCornerShape(50))
            .padding(horizontal = 3f.cw, vertical = 1f.cw),
    ) { T(LocalContexto.current.textoSemSinal, 3.2f, cor = e.cor.aviso, peso = FontWeight.Bold) }
}

/** Recado sobre o comando mandado ao celular; some sozinho. Vale para todos os temas. */
@Composable
fun AvisoComando(modifier: Modifier = Modifier) {
    val texto = LocalContexto.current.monitor.aviso ?: return
    val ambar = Color(0xFFFFC043)
    Box(
        modifier.widthIn(max = 66f.cw).background(Color.Black.copy(alpha = 0.92f), RoundedCornerShape(3.5f.cw)).border(1.5.dp, ambar, RoundedCornerShape(3.5f.cw))
            .padding(horizontal = 3.5f.cw, vertical = 1.6f.cw),
    ) { T(texto, 4.4f, cor = ambar, peso = FontWeight.Bold, maxLinhas = 2) }
}

@Composable fun Esp(cw: Float) = Spacer(Modifier.height(cw.cw))
@Composable fun RowScope.EspH(cw: Float) = Spacer(Modifier.width(cw.cw))

// ---------------------------------------------------------------- pressão LP/HP

/** Valor LP/HP no estilo do tema (cartão com arco, arco livre, cartão cheio…). */
@Composable
fun CartaoPressao(
    alta: Boolean,
    valor: Double?,
    fracao: Float,
    modifier: Modifier = Modifier,
    larguraCw: Float = 33f,
    alturaCw: Float = 23f,
    variante: Pressao = LocalEstilo.current.pressao,
    valorCw: Float = 6.3f,
) {
    val e = LocalEstilo.current
    val cor = if (alta) e.cor.alta else e.cor.baixa
    val clara = if (alta) e.cor.altaClara else e.cor.baixaClara
    val nome = if (alta) "HP" else "LP"
    val texto = LocalContexto.current.pressao(valor)
    /** Tudo dentro do cartão cresce com a altura dele (a referência é 23% da largura da tela). */
    val k = alturaCw / 23f
    val pilulaPsi = @Composable {
        Pilula("psi", Color.White, lerp(Color.Black, cor, 0.38f), tamanhoCw = 2.6f * k, horizCw = 2.2f * k)
    }
    when (variante) {
        Pressao.ArcoLivre -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw), contentAlignment = Alignment.TopCenter) {
            // requiredSize: o arco é quadrado e passa da altura do cartão (a parte de baixo do círculo fica vazia).
            Arco(fracao, lerp(cor, Color.Black, 0.15f), clara, e.cor.trilho, Modifier.wrapContentHeight(Alignment.Top, unbounded = true).requiredSize(larguraCw.cw), inicio = 150f, varredura = 240f, espessuraCw = 3f * k, brilho = e.neon + 0.2f)
            Column(Modifier.padding(top = (larguraCw * 0.17f).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy((0.6f * k).cw)) {
                    if (e.id != TemaId.SAMSUNG_03) Icone(Ic.Manometro, 3f * k, clara, traco = 2.2f)
                    T(nome, 4f * k, cor = clara, peso = FontWeight.Medium)
                }
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                if (e.id.garmin) T("psi", 3f * k, cor = Color(0xFFDDDDDD)) else pilulaPsi()
            }
        }
        Pressao.CartaoArco -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(cor), contentAlignment = Alignment.TopCenter) {
            Arco(fracao, lerp(cor, Color.Black, 0.1f), clara, Color(0x33FFFFFF), Modifier.padding(top = (1.2f * k).cw).size((larguraCw * 0.86f).cw), inicio = 165f, varredura = 210f, espessuraCw = 2.4f * k, brilho = 0.5f)
            Column(Modifier.padding(top = (3.2f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(nome, 4.3f * k, cor = clara, peso = FontWeight.Medium)
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                pilulaPsi()
            }
        }
        Pressao.CartaoCheio -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(cor, cheio = true, neon = 0.9f), contentAlignment = Alignment.TopCenter) {
            Icone(Ic.Manometro, 7f * k, Color.White.copy(alpha = 0.92f), Modifier.align(Alignment.TopStart).offset((1.8f * k).cw, (2.2f * k).cw), traco = 2f)
            Column(Modifier.padding(top = (2.2f * k).cw, start = (7f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(nome, 3.8f * k, cor = Color.White, peso = FontWeight.Medium)
            }
            Column(Modifier.padding(top = (7f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                Pilula("psi", Color.White, lerp(cor, Color.Black, 0.5f), tamanhoCw = 2.6f * k, horizCw = 2.2f * k)
            }
        }
        Pressao.CartaoIconeTopo -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(cor, forcaTom = 1.2f), contentAlignment = Alignment.TopCenter) {
            Column(Modifier.padding(top = (1.6f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy((0.7f * k).cw)) {
                    Icone(Ic.Manometro, 3.4f * k, clara, traco = 2.2f)
                    T(nome, 3.8f * k, cor = Color.White, peso = FontWeight.Medium)
                }
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                pilulaPsi()
            }
        }
        Pressao.CartaoIconeCanto -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(cor, forcaTom = 1.1f), contentAlignment = Alignment.TopCenter) {
            Icone(Ic.Manometro, 4.6f * k, clara, Modifier.align(Alignment.TopStart).offset((2.2f * k).cw, (1.8f * k).cw), traco = 2.1f)
            Column(Modifier.padding(top = (1.6f * k).cw, start = (4f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(nome, 3.8f * k, cor = Color.White, peso = FontWeight.Medium)
            }
            Column(Modifier.padding(top = (6.6f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                pilulaPsi()
            }
        }
        Pressao.CartaoArcoCanto -> Box(modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(cor, forcaTom = 1.1f), contentAlignment = Alignment.TopCenter) {
            Arco(fracao.coerceAtLeast(0.35f), clara, clara, Color.Transparent, Modifier.align(Alignment.TopStart).offset((-1.4f).cw, (0.6f * k).cw).size((14f * k).cw), inicio = 180f, varredura = 75f, espessuraCw = 1.6f * k, brilho = 0.3f)
            Column(Modifier.padding(top = (1.6f * k).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                T(nome, 3.9f * k, cor = Color.White, peso = FontWeight.Medium)
                T(texto, valorCw, cor = Color.White, peso = FontWeight.Bold)
                T("psi", 2.8f * k, cor = Color(0xFFDDDDDD))
            }
        }
    }
}

/** Escalas das pressões (as mesmas dos manômetros das referências: LP 0–500 psi, HP 0–800 psi). */
fun fracaoPressao(alta: Boolean, v: Double?): Float = Escala.linear(0.0, if (alta) 800.0 else 500.0).fracao(v)

// ---------------------------------------------------------------- temperaturas

/** Ícone de cada grandeza em cada tema (como nas referências). */
fun iconeDe(canal: String, e: Estilo): Ic = when (canal) {
    "EV" -> if (e.id == TemaId.SAMSUNG_04 || e.id == TemaId.SAMSUNG_05 || e.id == TemaId.GARMIN_03) Ic.Floco else Ic.Termometro
    "CO" -> if (e.id == TemaId.GARMIN_03) Ic.Ondas else Ic.Termometro
    "TLOW" -> if (e.id == TemaId.GARMIN_05) Ic.Termometro else Ic.Ventoinha
    "THIGH" -> if (e.id == TemaId.GARMIN_05) Ic.Termometro else Ic.Ventoinha
    "SH" -> if (e.id == TemaId.SAMSUNG_01 || e.id == TemaId.SAMSUNG_02) Ic.Floco else Ic.Ondas
    "SC" -> if (e.id == TemaId.GARMIN_01 || e.id == TemaId.SAMSUNG_02) Ic.Vento else Ic.Floco
    else -> Ic.Termometro
}

/** Um valor de temperatura em cartão (EV, CO, TLOW, THIGH, SH, SC). */
@Composable
fun ChipTemp(
    rotulo: String,
    valor: String,
    alta: Boolean,
    modifier: Modifier = Modifier,
    variante: Chip = LocalEstilo.current.chip,
    tingido: Boolean = false,
    valorCw: Float = 3.9f,
    icone: Ic? = null,
    /** Ícone, rótulo e margens crescem com o cartão (1 = cartão de 8,6% de altura). */
    k: Float = 1f,
) {
    val e = LocalEstilo.current
    val corIcone = if (alta) e.cor.altaClara else e.cor.baixaClara
    val ic = icone ?: iconeDe(rotulo, e)
    val fundo = if (tingido) Modifier.cartao(if (alta) e.cor.alta else e.cor.baixa, forcaTom = 0.75f) else Modifier.cartao()
    when (variante) {
        Chip.IconeRotuloValor -> Row(
            modifier.then(fundo).padding(horizontal = (2f * k).cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icone(ic, 4.2f * k, corIcone, traco = 2f)
            EspH(1.8f * k)
            Column {
                T(rotulo, 2.25f * k, cor = Color(0xFFD8DEE8), alinhar = TextAlign.Start)
                T(valor, valorCw, cor = Color.White, peso = FontWeight.Medium, alinhar = TextAlign.Start)
            }
        }
        Chip.TextoLinha -> Row(
            modifier.then(fundo).padding(horizontal = (2.4f * k).cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            T(rotulo, 2.7f * k, cor = Color(0xFFD8DEE8))
            Spacer(Modifier.weight(1f))
            T(valor, valorCw, cor = Color.White, peso = FontWeight.Medium)
        }
        Chip.RotuloAoLado -> Row(
            modifier.then(fundo).padding(horizontal = (1.8f * k).cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icone(ic, 3.6f * k, corIcone, traco = 2f)
            EspH(1f * k)
            T(rotulo, 2.2f * k, cor = Color(0xFFD8DEE8), modifier = Modifier.offset(y = (-0.8f).cw))
            Spacer(Modifier.weight(1f))
            T(valor, valorCw, cor = Color.White, peso = FontWeight.Medium)
        }
    }
}

/** As seis temperaturas em três linhas de dois cartões (Painel, Temperaturas, Tile). */
@Composable
fun GradeTemps(
    larguras: List<Float> = listOf(31f, 31f, 28f),
    alturaCw: Float = 8.6f,
    vaoCw: Float = 1.4f,
    tingido: Boolean = false,
    valorCw: Float = 3.9f,
    variante: Chip = LocalEstilo.current.chip,
    vaoLinhaCw: Float = 1.2f,
) {
    val c = LocalContexto.current
    val m = c.m
    val linhas = listOf(
        Triple("EV", F.temp(m?.satBaixa), "CO" to F.temp(m?.satAlta)),
        Triple("TLOW", F.temp(m?.tBaixa), "THIGH" to F.temp(m?.tAlta)),
        Triple("SH", F.k(m?.superaquecimento), "SC" to F.k(m?.subresfriamento)),
    )
    Column(verticalArrangement = Arrangement.spacedBy(vaoLinhaCw.cw), horizontalAlignment = Alignment.CenterHorizontally) {
        linhas.forEachIndexed { i, (r1, v1, par) ->
            Row(horizontalArrangement = Arrangement.spacedBy(vaoCw.cw)) {
                val w = larguras.getOrElse(i) { larguras.last() }
                ChipTemp(r1, v1, false, Modifier.width(w.cw).height(alturaCw.cw), variante, tingido, valorCw, k = alturaCw / 8.6f)
                ChipTemp(par.first, par.second, true, Modifier.width(w.cw).height(alturaCw.cw), variante, tingido, valorCw, k = alturaCw / 8.6f)
            }
        }
    }
}

// ---------------------------------------------------------------- botões e controles

@Composable
fun BotaoCirculo(ic: Ic, fundo: Brush, corIcone: Color, tamanhoCw: Float, modifier: Modifier = Modifier, borda: Color? = null, aoTocar: () -> Unit) {
    Box(
        modifier.size(tamanhoCw.cw).toque(aoTocar).background(fundo, CircleShape)
            .then(if (borda != null) Modifier.border(1.dp, borda, CircleShape) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Icone(ic, tamanhoCw * 0.46f, corIcone) }
}

fun azulBotao(e: Estilo) = Brush.verticalGradient(listOf(lerp(e.cor.baixa, Color.White, 0.15f), lerp(e.cor.baixa, Color.Black, 0.25f)))
val cinzaBotao = Brush.verticalGradient(listOf(Color(0xFF3A3F47), Color(0xFF202328)))
fun laranjaBotao(e: Estilo) = Brush.verticalGradient(listOf(lerp(e.cor.acento, Color.White, 0.1f), lerp(e.cor.acento, Color.Black, 0.2f)))

/**
 * Barra do cronômetro com pausar/retomar e parar (zerar). [rodando]/[alternar]/[zerar] vêm do teste ou
 * do monitoramento que a barra controla. [variante] segue a referência do tema.
 */
@Composable
fun BarraCrono(
    tempo: String,
    rodando: Boolean,
    alternar: () -> Unit,
    zerar: () -> Unit,
    modifier: Modifier = Modifier,
    legenda: String? = null,
    corLegenda: Color? = null,
    variante: app.refrigeracao.campo.relogio.temas.Rodape = LocalEstilo.current.painelRodape,
    larguraCw: Float = 46f,
    tempoCw: Float = 4.4f,
    mostrarParar: Boolean = true,
    /** Altura da barra; botões e margens acompanham. */
    alturaCw: Float = 8.2f,
) {
    val e = LocalEstilo.current
    val icPausa = if (rodando) Ic.Pausa else Ic.Play
    val k = alturaCw / 8.2f
    when (variante) {
        app.refrigeracao.campo.relogio.temas.Rodape.Pontos, app.refrigeracao.campo.relogio.temas.Rodape.BarraCrono -> Row(
            modifier.width(larguraCw.cw).height((alturaCw * (if (legenda != null) 1.17f else 1f)).cw)
                .background(Brush.verticalGradient(listOf(Color(0xFF1A2742), Color(0xFF0C1322))), RoundedCornerShape(50))
                .border(1.dp, e.cor.borda, RoundedCornerShape(50)).padding(horizontal = (1f * k).cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BotaoCirculo(icPausa, azulBotao(e), Color.White, 6.6f * k, aoTocar = alternar)
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                T(tempo, tempoCw, cor = Color.White, peso = FontWeight.Medium)
                if (legenda != null) T(legenda, 2.3f * k, cor = corLegenda ?: Color(0xFFC9D2E0))
            }
            if (mostrarParar) BotaoCirculo(Ic.Parar, cinzaBotao, Color.White, 6.6f * k, aoTocar = zerar) else EspH(6.6f * k)
        }
        app.refrigeracao.campo.relogio.temas.Rodape.PilulaLaranja -> Row(
            modifier.width(larguraCw.cw).height((alturaCw * 0.93f).cw)
                .background(Brush.verticalGradient(listOf(Color(0xFF1C1712), Color(0xFF0C0A08))), RoundedCornerShape(50))
                .border(1.4.dp, e.cor.acento, RoundedCornerShape(50)).padding(start = (2.4f * k).cw, end = (0.7f * k).cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.toque(zerar)) { Icone(Ic.Cronometro, 4.2f * k, Color.White, traco = 2f) }
            EspH(1.4f * k)
            T(tempo, tempoCw, cor = Color.White, peso = FontWeight.Medium, modifier = Modifier.weight(1f), alinhar = TextAlign.Start)
            BotaoCirculo(icPausa, laranjaBotao(e), Color.White, 6.2f * k, aoTocar = alternar)
        }
        app.refrigeracao.campo.relogio.temas.Rodape.ContornoLaranja -> Row(
            modifier.width(larguraCw.cw).height((alturaCw * 0.88f).cw).toque(alternar)
                .background(Color(0xFF0E0B08), RoundedCornerShape(50))
                .border(1.4.dp, e.cor.acento, RoundedCornerShape(50)),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
        ) {
            Icone(if (rodando) Ic.Cronometro else Ic.Play, 4f * k, e.cor.acento, traco = 2.1f)
            EspH(1.4f * k)
            T(tempo, tempoCw, cor = Color.White, peso = FontWeight.Medium)
        }
    }
}

/** Interruptor liga/desliga no estilo do tema. */
@Composable
fun Interruptor(ligado: Boolean, modifier: Modifier = Modifier, cor: Color = LocalEstilo.current.cor.acento, aoMudar: (Boolean) -> Unit) {
    val pos by animateFloatAsState(if (ligado) 1f else 0f, label = "interruptor")
    Box(
        modifier.width(9.6f.cw).height(5.4f.cw).toque { aoMudar(!ligado) }
            .background(lerp(Color(0xFF3A3D44), cor, pos), RoundedCornerShape(50)).padding(0.6f.cw),
    ) {
        Box(Modifier.offset(x = (4.2f * pos).cw).size(4.2f.cw).background(Color.White, CircleShape))
    }
}

/** Linha de configuração (Sistema): ícone, rótulo (e subtítulo), valor, interruptor ou seta. */
@Composable
fun LinhaConfig(
    ic: Ic,
    rotulo: String,
    modifier: Modifier = Modifier,
    valor: String? = null,
    sub: String? = null,
    interruptor: Boolean? = null,
    seta: Boolean = interruptor == null,
    corIcone: Color = Color.White,
    corValor: Color = Color.White,
    alturaCw: Float = 8.2f,
    rotuloCw: Float = 3.1f,
    aoMudar: (Boolean) -> Unit = {},
    aoTocar: () -> Unit = {},
) {
    Row(
        modifier.height(alturaCw.cw).cartao().toque { if (interruptor != null) aoMudar(!interruptor) else aoTocar() }.padding(horizontal = 2.6f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icone(ic, 4.4f, corIcone, traco = 1.8f)
        EspH(2.2f)
        Column(Modifier.weight(1f)) {
            T(rotulo, rotuloCw, cor = Color.White, alinhar = TextAlign.Start)
            if (sub != null) T(sub, rotuloCw * 0.82f, cor = Color(0xFFC2C8D2), alinhar = TextAlign.Start)
        }
        if (valor != null) { T(valor, rotuloCw * 0.95f, cor = corValor); EspH(1f) }
        if (interruptor != null) Interruptor(interruptor, aoMudar = aoMudar)
        else if (seta) Icone(Ic.Seta, 2.8f, Color.White, traco = 2.4f)
    }
}

/** Caixa redonda que segura o conteúdo no centro (útil para camadas). */
@Composable
fun Centro(modifier: Modifier = Modifier, conteudo: @Composable BoxScope.() -> Unit) =
    Box(modifier, contentAlignment = Alignment.Center, content = conteudo)
