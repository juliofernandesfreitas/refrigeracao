package app.refrigeracao.campo.relogio.temas.novos

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.Estilo
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.comum.EixoY
import app.refrigeracao.campo.relogio.temas.comum.EspH
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Grafico
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Linha
import app.refrigeracao.campo.relogio.temas.comum.Manometro
import app.refrigeracao.campo.relogio.temas.comum.Pilula
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.TA
import app.refrigeracao.campo.relogio.temas.comum.animar
import app.refrigeracao.campo.relogio.temas.comum.cartao
import app.refrigeracao.campo.relogio.temas.comum.eixoAuto
import app.refrigeracao.campo.relogio.temas.comum.fracaoPressao
import app.refrigeracao.campo.relogio.temas.comum.rotulosMinutos
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.comum.valorUnidade
import java.util.Calendar
import java.util.Locale
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

// Peças usadas pelas páginas dos oito temas Samsung/Garmin.

val Estilo.laranja: Boolean get() = id.garmin || id == TemaId.SAMSUNG_05
val Estilo.cinzaTexto: Color get() = Color(0xFFC9CFD8)

/** Cores das linhas de temperatura nos gráficos. */
fun corCanal(c: Canal, e: Estilo): Color = when (c) {
    Canal.LP, Canal.EV -> e.cor.baixa
    Canal.TLOW -> Color(0xFF22D3EE)
    Canal.HP, Canal.CO -> e.cor.alta
    Canal.THIGH -> Color(0xFFFF8A3D)
    Canal.SH -> Color(0xFF9BE15D)
    else -> Color.White
}

// ---------------------------------------------------------------- gráficos

/**
 * Gráfico de linhas de canais do histórico nos últimos [minutos]. Só desenha amostras recebidas.
 * [legenda] põe a legenda à direita ("— HP", "— LP").
 */
@Composable
fun GraficoCanais(
    canais: List<Canal>,
    minutos: Int,
    modifier: Modifier,
    unidade: String? = null,
    marcas: Int = 5,
    minimoFaixa: Float = 20f,
    fixoMin: Float? = null,
    preencher: Boolean = true,
    partesX: Int = 5,
    legenda: List<Pair<String, Color>>? = null,
    rotulosX: List<String>? = null,
    rotuloCw: Float = 2.2f,
    margemEsquerdaCw: Float = 5.4f,
    espessuraCw: Float = 0.5f,
    grade: Color = Color(0x26FFFFFF),
    gradeVertical: Boolean = true,
    moldura: Color? = null,
    ate: Long? = null,
) {
    val c = LocalContexto.current
    val e = LocalEstilo.current
    c.monitor.historico.versao
    val fim = ate ?: c.agora
    val janela = minutos * 60_000L
    val series = canais.map { it to c.monitor.historico.serie(it, fim - janela, fim) }
    val y = eixoAuto(series.map { it.second }, minimoFaixa, marcas, unidade, fixoMin = fixoMin)
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Grafico(
            series.mapIndexed { i, (canal, s) ->
                val cor = corCanal(canal, e)
                Linha(s, cor, preencher = preencher && i < 2, espessuraCw = espessuraCw, corPonto = cor)
            },
            y, rotulosX ?: rotulosMinutos(minutos, partesX, sufixo = if (minutos >= 30) " min" else "m", sufixoTodos = e.id != TemaId.SAMSUNG_01 && e.id != TemaId.SAMSUNG_03 && minutos < 30),
            janela, fim, Modifier.weight(1f).fillMaxSize(),
            grade = grade, gradeVertical = gradeVertical, brilho = e.neon + 0.25f, rotuloCw = rotuloCw,
            margemEsquerdaCw = margemEsquerdaCw, moldura = moldura,
        )
        if (legenda != null) Column(Modifier.padding(start = 1f.cw), verticalArrangement = Arrangement.spacedBy(0.8f.cw)) {
            legenda.forEach { (n, cor) ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.width(3f.cw).height(0.9f.cw).background(cor, RoundedCornerShape(50)))
                    EspH(0.9f)
                    T(n, 2.7f, cor = Color.White)
                }
            }
        }
    }
}

/** Tabela MIN/AVG/MAX de LP e HP desde que o monitoramento foi zerado (toque no gráfico do Manifold). */
@Composable
fun TabelaEstatistica(modifier: Modifier) {
    val c = LocalContexto.current
    val e = LocalEstilo.current
    c.monitor.historico.versao
    val lp = c.monitor.estatistica(Canal.LP)
    val hp = c.monitor.estatistica(Canal.HP)
    Column(modifier.cartao().padding(horizontal = 2f.cw, vertical = 0.8f.cw), verticalArrangement = Arrangement.SpaceEvenly) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            T("psi", 2.3f, Modifier.weight(0.8f), cor = e.cinzaTexto, alinhar = TextAlign.Start)
            listOf("MIN", "AVG", "MAX").forEach { T(it, 2.4f, Modifier.weight(1f), cor = e.cinzaTexto, peso = FontWeight.Medium) }
        }
        listOf(Triple("LP", lp, e.cor.baixaClara), Triple("HP", hp, e.cor.altaClara)).forEach { (n, s, cor) ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                T(n, 2.8f, Modifier.weight(0.8f), cor = cor, peso = FontWeight.Bold, alinhar = TextAlign.Start)
                listOf(s?.min, s?.media, s?.max).forEach { T(F.um(it), 3.1f, Modifier.weight(1f), cor = Color.White, peso = FontWeight.Medium) }
            }
        }
    }
}

// ---------------------------------------------------------------- manômetros de pressão

private val marcasLp = listOf(0f to "0", 0.2f to "100", 0.4f to "200", 0.6f to "300", 0.8f to "400", 1f to "500")
private val marcasHp = listOf(0f to "0", 0.2f to "160", 0.4f to "320", 0.6f to "480", 0.8f to "640", 1f to "800")

/** Manômetro LP (0–500 psi) ou HP (0–800 psi) com escala numerada e o valor no centro. */
@Composable
fun DialPressao(alta: Boolean, tamanhoCw: Float, modifier: Modifier = Modifier, ponteiro: Boolean = false, valorCw: Float = 6f, psiPilula: Boolean = true) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val v = if (alta) c.m?.pAlta else c.m?.pBaixa
    val cor = if (alta) e.cor.alta else e.cor.baixa
    val clara = if (alta) e.cor.altaClara else e.cor.baixaClara
    val k = tamanhoCw / 33f
    Box(modifier.size(tamanhoCw.cw), contentAlignment = Alignment.Center) {
        Manometro(
            fracaoPressao(alta, v), lerp(cor, Color.Black, 0.1f), clara, e.cor.trilho,
            if (alta) marcasHp else marcasLp, Modifier.fillMaxSize(),
            inicio = 150f, varredura = 240f, espessuraCw = 2.1f * k, rotuloCw = 2f * k, rotuloRaio = 0.64f, menores = 3,
            ponteiro = if (ponteiro) Color.White else null, brilho = e.neon + 0.3f,
        )
        Column(Modifier.padding(top = (tamanhoCw * 0.18f).cw), horizontalAlignment = Alignment.CenterHorizontally) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icone(Ic.Manometro, 2.8f * k, clara, traco = 2.2f)
                EspH(0.5f * k)
                T(if (alta) "HP" else "LP", 3.1f * k, cor = clara, peso = FontWeight.Medium)
            }
            T(F.um(v), valorCw, cor = Color.White, peso = FontWeight.Bold)
            if (psiPilula) Pilula("psi", Color.White, lerp(Color.Black, cor, 0.45f), tamanhoCw = 2.5f * k, horizCw = 2.2f * k)
            else T("psi", 2.8f * k, cor = e.cinzaTexto)
        }
    }
}

// ---------------------------------------------------------------- linhas e cartões pequenos

/** Linha de lista "🌡 EV (Evaporação) ........ -11,6°C" (Temperaturas). */
@Composable
fun LinhaTemp(ic: Ic, sigla: String, nome: String, valor: String, alta: Boolean, modifier: Modifier, comCartao: Boolean, siglaCor: Color? = null) {
    val e = LocalEstilo.current
    Row(
        modifier.then(if (comCartao) Modifier.cartao() else Modifier).padding(horizontal = 3f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icone(ic, 4.6f, if (alta) e.cor.altaClara else e.cor.baixaClara, traco = 2f)
        EspH(1.6f)
        T(sigla, 3.4f, cor = siglaCor ?: Color.White, peso = FontWeight.Medium)
        T(" ($nome)", 2.9f, cor = e.cinzaTexto)
        Spacer(Modifier.weight(1f))
        T(valor, 4f, cor = Color.White, peso = FontWeight.Medium)
    }
}

/** Caixinha com rótulo em cima e valor embaixo ("Pressão Atual / 193,0 psi"). */
@Composable
fun CaixaValor(
    rotulo: String,
    valor: String,
    modifier: Modifier,
    unidade: String? = null,
    tom: Color? = null,
    corValor: Color = Color.White,
    valorCw: Float = 3.8f,
    rotuloCw: Float = 2.3f,
    icone: Ic? = null,
    corIcone: Color = Color.White,
    comCartao: Boolean = true,
    cheio: Boolean = false,
    sub: String? = null,
) {
    val e = LocalEstilo.current
    Row(
        modifier.then(if (comCartao) Modifier.cartao(tom, cheio = cheio, forcaTom = 0.9f) else Modifier).padding(horizontal = 1.6f.cw),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
    ) {
        if (icone != null) { Icone(icone, valorCw * 1.05f, corIcone, traco = 2f); EspH(1.2f) }
        Column(horizontalAlignment = if (icone != null) Alignment.Start else Alignment.CenterHorizontally) {
            T(rotulo, rotuloCw, cor = if (cheio) Color.White else e.cinzaTexto)
            if (unidade != null) TA(valorUnidade(valor, unidade, 0.66f), valorCw, cor = corValor, peso = FontWeight.Medium)
            else T(valor, valorCw, cor = corValor, peso = FontWeight.Medium)
            if (sub != null) T(sub, rotuloCw, cor = e.cinzaTexto)
        }
    }
}

/** Selo de estado de teste ("✓ Estável", "! Queda de pressão"). */
@Composable
fun SeloEstado(texto: String, nivel: Nivel, modifier: Modifier = Modifier, sub: String? = null, tamanhoCw: Float = 3.2f, caixa: Boolean = false) {
    val e = LocalEstilo.current
    val cor = corNivel(nivel, e)
    Row(
        modifier.then(if (caixa) Modifier.background(lerp(Color.Black, cor, 0.16f), RoundedCornerShape(50)).border(1.dp, cor.copy(alpha = 0.7f), RoundedCornerShape(50)).padding(horizontal = 3f.cw, vertical = 0.6f.cw) else Modifier),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icone(icNivel(nivel), tamanhoCw * 1.25f, cor, preenchido = true)
        EspH(1.2f)
        Column {
            T(texto, tamanhoCw, cor = if (caixa) Color.White else cor, peso = FontWeight.Medium, alinhar = TextAlign.Start)
            if (sub != null) T(sub, tamanhoCw * 0.78f, cor = Color.White, alinhar = TextAlign.Start)
        }
    }
}

fun corNivel(n: Nivel, e: Estilo): Color = when (n) {
    Nivel.Perigo -> e.cor.perigo
    Nivel.Aviso -> e.cor.aviso
    Nivel.Info -> e.cor.baixaClara
    Nivel.Ok -> e.cor.ok
}

fun icNivel(n: Nivel): Ic = when (n) {
    Nivel.Perigo, Nivel.Aviso -> Ic.Alerta
    Nivel.Info -> Ic.Info
    Nivel.Ok -> Ic.Check
}

// ---------------------------------------------------------------- testes: textos comuns

/** Situação do teste de estanqueidade, como as referências escrevem. */
fun situacaoEstanq(c: Contexto): Pair<String, Nivel> {
    val t = c.monitor.estanqueidade
    if (t.semLeitura) return "Sem leitura" to Nivel.Aviso
    return when (t.estado) {
        EstadoTeste.Pronto -> "Pronto" to Nivel.Info
        EstadoTeste.Aprovado -> "Aprovado" to Nivel.Ok
        EstadoTeste.Reprovado -> "Reprovado" to Nivel.Perigo
        EstadoTeste.Inconclusivo -> "Faltou leitura" to Nivel.Aviso
        EstadoTeste.Pausado -> "Pausado" to Nivel.Aviso
        EstadoTeste.Rodando -> if (t.queda()) "Queda de pressão" to Nivel.Perigo else "Estável" to Nivel.Ok
    }
}

/** "ΔP: 0,3 psi (0,2%)". */
fun deltaTexto(c: Contexto): String {
    val t = c.monitor.estanqueidade
    val d = t.delta() ?: return "ΔP: --"
    val p = t.p0 ?: return "ΔP: --"
    val pct = if (p > 0) abs(d) / p * 100.0 else 0.0
    return "ΔP: ${F.sinal(d)} psi (${String.format(Locale.forLanguageTag("pt-BR"), "%.1f", pct)}%)"
}

/** Situação do vácuo ("Em evacuação", "Meta atingida", "Concluído", "Parado"). */
fun situacaoVacuo(c: Contexto): String {
    val v = c.monitor.vacuo
    return when {
        v.semLeitura -> "Sem leitura"
        v.estado == EstadoTeste.Inconclusivo -> "Faltou leitura"
        v.estado == EstadoTeste.Reprovado -> "Acima da meta"
        v.concluido -> "Concluído"
        v.cronometro.rodando && v.metaAtingida() -> "Meta atingida"
        v.cronometro.rodando -> "Em evacuação"
        v.cronometro.iniciado -> "Pausado"
        else -> "Parado"
    }
}

fun nivelVacuo(c: Contexto): Nivel {
    val v = c.monitor.vacuo
    return when {
        v.semLeitura || v.estado == EstadoTeste.Inconclusivo || v.estado == EstadoTeste.Reprovado -> Nivel.Aviso
        v.concluido || v.metaAtingida() -> Nivel.Ok
        else -> Nivel.Info
    }
}

/** Botão do teste de elevação: isola a bomba e começa; depois pausa/retoma. */
fun alternarElevacao(c: Contexto) {
    val el = c.monitor.elevacao
    if (!el.isolada) el.isolada = true
    el.alternar(c.agora)
}

fun zerarElevacao(c: Contexto) {
    val el = c.monitor.elevacao
    el.zerar()
    // Com teste no celular, a bomba volta a "ligada" quando ele confirmar.
    if (el.estado == EstadoTeste.Pronto) el.isolada = false
}

/** Situação do teste de elevação. */
fun situacaoElevacao(c: Contexto): Pair<String, Nivel> {
    val el = c.monitor.elevacao
    return when {
        !el.isolada -> "Bomba ligada" to Nivel.Info
        el.semLeitura -> "Sem leitura" to Nivel.Aviso
        el.estado == EstadoTeste.Inconclusivo -> "Faltou leitura" to Nivel.Aviso
        el.estado == EstadoTeste.Pronto -> "Bomba isolada" to Nivel.Info
        el.estado == EstadoTeste.Aprovado -> "Vácuo estável" to Nivel.Ok
        el.estado == EstadoTeste.Reprovado -> "Perda de vácuo" to Nivel.Perigo
        el.estado == EstadoTeste.Pausado -> "Pausado" to Nivel.Aviso
        (el.delta() ?: 0.0) > el.limite * 0.6 -> "Subindo" to Nivel.Aviso
        else -> "Teste em andamento" to Nivel.Ok
    }
}

/** "Há 2 min" / "Agora" / "10:24", conforme o tema. */
fun quando(ev: Evento, c: Contexto, relogio: Boolean, prefixoHa: Boolean = true): String {
    if (relogio) {
        val k = Calendar.getInstance().apply { timeInMillis = ev.momento }
        return String.format(Locale.ROOT, "%02d:%02d", k.get(Calendar.HOUR_OF_DAY), k.get(Calendar.MINUTE))
    }
    val min = ((c.agora - ev.momento) / 60_000L).coerceAtLeast(0L)
    return when {
        min < 1 -> "Agora"
        prefixoHa -> "Há $min min"
        else -> "$min min"
    }
}

// ---------------------------------------------------------------- relógio analógico e anéis

/** Ponteiros de horas e minutos (e segundos fino), desenhados a cada minuto. */
@Composable
fun Ponteiros(modifier: Modifier, corSegundos: Color, segundos: Boolean) {
    val c = LocalContexto.current
    val h = c.horas; val m = c.minutos; val s = c.segundos
    Canvas(modifier) {
        val r = size.minDimension / 2f
        fun ponta(graus: Float, comp: Float) = Offset(center.x + cos(graus * PI.toFloat() / 180f) * comp, center.y + sin(graus * PI.toFloat() / 180f) * comp)
        val gH = (h % 12 + m / 60f) * 30f - 90f
        val gM = (m + s / 60f) * 6f - 90f
        drawLine(Color(0x66000000), center, ponta(gH, r * 0.5f), r * 0.075f, StrokeCap.Round)
        drawLine(Color.White, center, ponta(gH, r * 0.5f), r * 0.06f, StrokeCap.Round)
        drawLine(Color.White, center, ponta(gM, r * 0.78f), r * 0.045f, StrokeCap.Round)
        if (segundos) {
            val gS = s * 6f - 90f
            drawLine(corSegundos, ponta(gS + 180f, r * 0.12f), ponta(gS, r * 0.86f), r * 0.014f, StrokeCap.Round)
        }
        drawCircle(corSegundos, r * 0.05f, center)
        drawCircle(Color.Black, r * 0.022f, center)
    }
}

/** Risquinhos do mostrador (60), os de hora mais grossos; [cor] pode variar pela posição. */
@Composable
fun Riscos(modifier: Modifier, cor: (Int) -> Color, raioCw: Float = 48.5f, maiorCw: Float = 4f, menorCw: Float = 1.6f, espMaior: Float = 0.8f, espMenor: Float = 0.3f, n: Int = 60) {
    Canvas(modifier.fillMaxSize()) {
        val u = size.minDimension / 100f
        for (k in 0 until n) {
            val maior = k % (n / 12) == 0
            val a = (k * 360f / n - 90f) * PI.toFloat() / 180f
            val l = (if (maior) maiorCw else menorCw) * u
            val r = raioCw * u
            drawLine(
                cor(k), Offset(center.x + cos(a) * (r - l), center.y + sin(a) * (r - l)), Offset(center.x + cos(a) * r, center.y + sin(a) * r),
                (if (maior) espMaior else espMenor) * u, StrokeCap.Butt,
            )
        }
    }
}

/** Arco fino colorido da borda do mostrador (azul à esquerda, vermelho à direita). */
@Composable
fun ArcoBorda(modifier: Modifier, cor: Color, inicio: Float, varredura: Float, fracao: Float, raioCw: Float = 46f, espessuraCw: Float = 2.2f) {
    val f = animar(fracao, "borda")
    Canvas(modifier.fillMaxSize()) {
        val u = size.minDimension / 100f
        val r = raioCw * u
        val tl = Offset(center.x - r, center.y - r)
        val s = androidx.compose.ui.geometry.Size(2 * r, 2 * r)
        drawArc(Color(0xFF22262E), inicio, varredura, false, tl, s, style = androidx.compose.ui.graphics.drawscope.Stroke(espessuraCw * u, cap = StrokeCap.Round))
        drawArc(cor.copy(alpha = 0.25f), inicio, varredura * f, false, tl, s, style = androidx.compose.ui.graphics.drawscope.Stroke(espessuraCw * u * 2f, cap = StrokeCap.Round))
        drawArc(Brush.sweepGradient(listOf(lerp(cor, Color.White, 0.25f), cor, lerp(cor, Color.White, 0.25f)), center), inicio, varredura * f, false, tl, s, style = androidx.compose.ui.graphics.drawscope.Stroke(espessuraCw * u, cap = StrokeCap.Round))
    }
}

// ---------------------------------------------------------------- botões redondos simples

@Composable
fun BotaoIcone(ic: Ic, fundo: Brush, tamanhoCw: Float, modifier: Modifier = Modifier, corIcone: Color = Color.White, borda: Color? = null, aoTocar: () -> Unit) {
    Box(
        modifier.size(tamanhoCw.cw).toque(aoTocar).background(fundo, CircleShape)
            .then(if (borda != null) Modifier.border(1.dp, borda, CircleShape) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Icone(ic, tamanhoCw * 0.44f, corIcone) }
}

/** Botão em pílula (pausar/parar do Samsung 03 e Garmin 01). */
@Composable
fun BotaoPilula(ic: Ic, fundo: Brush, larguraCw: Float, alturaCw: Float, modifier: Modifier = Modifier, borda: Color? = null, corIcone: Color = Color.White, aoTocar: () -> Unit) {
    Box(
        modifier.width(larguraCw.cw).height(alturaCw.cw).toque(aoTocar).background(fundo, RoundedCornerShape(50))
            .then(if (borda != null) Modifier.border(1.dp, borda, RoundedCornerShape(50)) else Modifier),
        contentAlignment = Alignment.Center,
    ) { Icone(ic, alturaCw * 0.5f, corIcone) }
}

/** Eixo Y fixo (gráfico do teste de estanqueidade). */
fun eixoFixo(min: Float, max: Float, n: Int, unidade: String? = null) = EixoY(min, max, List(n) { min + (max - min) * it / (n - 1) }, unidade)
