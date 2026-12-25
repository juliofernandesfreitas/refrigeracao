package app.refrigeracao.campo.relogio.temas.original

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.tema.BotaoHud
import app.refrigeracao.campo.relogio.tema.CodigoCanal
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.Divisoria
import app.refrigeracao.campo.relogio.tema.Espaco
import app.refrigeracao.campo.relogio.tema.LuzLigacao
import app.refrigeracao.campo.relogio.tema.MolduraHud
import app.refrigeracao.campo.relogio.tema.Mono
import app.refrigeracao.campo.relogio.tema.Numero
import app.refrigeracao.campo.relogio.tema.Rotulo
import app.refrigeracao.campo.relogio.tema.SeloDemo
import app.refrigeracao.campo.relogio.tema.TamanhoBotao
import app.refrigeracao.campo.relogio.tema.TelaHud
import app.refrigeracao.campo.relogio.tema.Texto
import app.refrigeracao.campo.relogio.tema.Tom
import app.refrigeracao.campo.relogio.tema.TracoVertical
import app.refrigeracao.campo.relogio.tema.Unidade
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.Sobreposta
import app.refrigeracao.campo.relogio.temas.comum.AnelMarcas
import app.refrigeracao.campo.relogio.temas.comum.EixoY
import app.refrigeracao.campo.relogio.temas.comum.Escala
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Grafico
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Linha
import app.refrigeracao.campo.relogio.temas.comum.animar
import app.refrigeracao.campo.relogio.temas.comum.desenharPonteiro
import app.refrigeracao.campo.relogio.temas.comum.eixoAuto
import app.refrigeracao.campo.relogio.temas.comum.toque
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * Tema Original "HUD Ciano" (protótipo Refri Watch Pro): as 11 páginas com os componentes HUD que o app já tinha
 * (moldura, cabeçalho com DEMO/hora/luz, botões de filete, números em JetBrains Mono).
 */
@Composable
fun PaginaOriginal(p: Pagina) {
    when (p) {
        Pagina.Painel -> Painel()
        Pagina.Manifold -> Manifold()
        Pagina.Manifold02 -> Manifold02()
        Pagina.Temperaturas -> Temperaturas()
        Pagina.Estanqueidade -> Estanqueidade()
        Pagina.Vacuometro -> Vacuometro()
        Pagina.Elevacao -> Elevacao()
        Pagina.Alertas -> Alertas()
        Pagina.Sistema -> Sistema()
        Pagina.Tile -> Tile()
        Pagina.Mostrador -> Mostrador()
    }
}

@Composable
private fun Tela(titulo: String, detalhe: String?, corpo: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    val c = LocalContexto.current
    TelaHud(titulo, c.hora, c.ligado, c.demo, detalhe, semSinal = c.semSinal, textoSemSinal = c.textoSemSinal, corpo = corpo)
}

private val Contexto.nomeManifold: String get() = (m?.nome ?: "Hulter HT5EF").replace("Hulter ", "Hulter · ").uppercase()

// ------------------------------------------------------------ 1. Painel geral

@Composable
private fun Painel() {
    val c = LocalContexto.current
    Tela("Painel geral", "HT5EF / Testo 552") {
        Caixa(Brush.verticalGradient(listOf(Cores.baixa, Cores.alta)), Modifier.width(66f.cw)) {
            Rotulo(c.nomeManifold, Modifier.align(Alignment.Start))
            Row(Modifier.fillMaxWidth().padding(top = 1.2f.cw), horizontalArrangement = Arrangement.SpaceEvenly) {
                ValorPainel("LP", Formato.pressao(c.m?.pBaixa), Cores.baixa)
                ValorPainel("HP", Formato.pressao(c.m?.pAlta), Cores.alta)
            }
            Row(Modifier.fillMaxWidth().padding(top = 1.2f.cw)) {
                Rotulo("Manifold digital", Modifier.weight(1f), cor = Cores.texto.copy(alpha = 0.8f))
                Rotulo("BAT ${c.m?.bateria?.let { "$it%" } ?: "--"}", cor = Cores.texto.copy(alpha = 0.8f))
            }
        }
        Espaco(1.6f)
        Caixa(Brush.verticalGradient(listOf(Cores.vacuo, Cores.vacuo)), Modifier.width(60f.cw)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Rotulo("Testo · 552", cor = Cores.texto.copy(alpha = 0.85f))
                    Rotulo("Microns", Modifier.padding(top = 0.8f.cw), cor = Cores.texto.copy(alpha = 0.85f))
                }
                Numero(F.micron(c.micron), 8.6f, Cores.vacuo)
                Spacer(Modifier.width(1.4f.cw))
                Texto(c.leituras.vacuometro?.bateria?.let { "$it%" } ?: "--", 2.5f, cor = Cores.texto, fonte = Mono)
            }
        }
        Espaco(2f)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.2f.cw)) {
            LuzLigacao(c.ligado || c.demo, 1.3f)
            Texto(if (c.demo) "LINK SIMULADO 1 Hz" else if (c.pelaInternet) "CELULAR · INTERNET" else if (c.ligado) "CELULAR · RECEBENDO" else "SEM SINAL", 2.5f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.12f)
        }
    }
}

@Composable
private fun ValorPainel(codigo: String, valor: String, cor: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        CodigoCanal(codigo, cor)
        Row(verticalAlignment = Alignment.Bottom) {
            Numero(valor, 10f, cor)
            Unidade("psi", Modifier.padding(start = 0.6f.cw, bottom = 0.8f.cw))
        }
    }
}

/** Caixa HUD: contorno fino e filete colorido à esquerda. */
@Composable
private fun Caixa(filete: Brush, modifier: Modifier = Modifier, conteudo: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    Row(modifier.height(IntrinsicSize.Min).border(1.dp, Cores.trilho).background(Cores.cartao)) {
        Box(Modifier.width(2.dp).fillMaxHeight().background(filete))
        Column(Modifier.padding(horizontal = 2f.cw, vertical = 1.5f.cw), content = conteudo)
    }
}


// ------------------------------------------------------------ 2. Manifold

@Composable
private fun Manifold() {
    val c = LocalContexto.current
    val mon = c.monitor
    val detalhe = listOfNotNull(c.m?.nome, "psi").joinToString(" · ")
    Tela("Manifold", detalhe) {
        Row(Modifier.width(66f.cw), verticalAlignment = Alignment.CenterVertically) {
            Celula("LP · baixa", Formato.pressao(c.m?.pBaixa), Cores.baixa, Modifier.weight(1f))
            Column(Modifier.width(4f.cw).height(12f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                TracoVertical(Modifier.weight(1f))
                Texto("Δ", 2.2f, Modifier.padding(vertical = 0.6f.cw), cor = Cores.textoApagado, fonte = Mono)
                TracoVertical(Modifier.weight(1f))
            }
            Celula("HP · alta", Formato.pressao(c.m?.pAlta), Cores.alta, Modifier.weight(1f))
        }
        GraficoPressoes(c, Modifier.width(66f.cw).height(17f.cw))
        Espaco(0.6f)
        Column(Modifier.width(58f.cw)) {
            Divisoria()
            Row(Modifier.padding(vertical = 0.6f.cw), verticalAlignment = Alignment.CenterVertically) {
                Rotulo("Monitoramento", Modifier.weight(1f))
                Numero(Formato.cronometro(mon.cronometro.segundos(c.agora)), 5.1f, Cores.texto, espacamentoEm = -0.05f)
            }
        }
        BotoesTeste(
            rodando = mon.cronometro.rodando, iniciado = mon.cronometro.iniciado,
            alternar = { mon.cronometro.alternar(System.currentTimeMillis()) },
            zerar = { mon.zerarMonitoramento(System.currentTimeMillis()) },
        )
    }
}

@Composable
private fun Celula(codigo: String, valor: String, cor: Color, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        CodigoCanal(codigo, cor)
        Numero(valor, 12.5f, cor, Modifier.padding(top = 0.4f.cw))
    }
}

/** Gráfico LP/HP dos últimos 60 s com o "LIVE" do protótipo. */
@Composable
private fun GraficoPressoes(c: Contexto, modifier: Modifier) {
    c.monitor.historico.versao // redesenha a cada amostra
    val janela = 60_000L
    val lp = c.monitor.historico.serie(Canal.LP, c.agora - janela)
    val hp = c.monitor.historico.serie(Canal.HP, c.agora - janela)
    val y = eixoAuto(listOf(lp, hp), 40f, 2)
    Box(modifier) {
        Grafico(
            listOf(Linha(hp, Cores.alta, preencher = true, espessuraCw = 0.45f, corPonto = Cores.alta), Linha(lp, Cores.baixa, espessuraCw = 0.45f, corPonto = Cores.baixa)),
            EixoY(y.min, y.max, emptyList()), listOf("${y.min.toInt()} psi", "-60 s", "AGORA"), janela, c.agora,
            Modifier.fillMaxSize(), corRotulo = Cores.texto, grade = Color(0x1794A9B0), gradeVertical = false, brilho = 0.2f,
            margemEsquerdaCw = 0.5f, margemBaixoCw = 3.4f, rotuloCw = 2.1f, fonte = Mono,
        )
        Texto("${y.max.toInt()}", 2.1f, Modifier.align(Alignment.TopStart).padding(start = 0.6f.cw), cor = Cores.texto, fonte = Mono)
        Row(Modifier.align(Alignment.TopEnd).padding(end = 0.6f.cw), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(0.6f.cw)) {
            Box(Modifier.size(0.9f.cw).background(Cores.baixa, RoundedCornerShape(50)))
            Texto("LP", 2f, cor = Cores.texto, fonte = Mono)
            Box(Modifier.size(0.9f.cw).background(Cores.alta, RoundedCornerShape(50)))
            Texto("HP · LIVE", 2f, cor = Cores.texto, fonte = Mono)
        }
    }
}

/** Iniciar/Pausar/Retomar e Zerar, como no protótipo. */
@Composable
private fun BotoesTeste(rodando: Boolean, iniciado: Boolean, alternar: () -> Unit, zerar: () -> Unit, rotuloIniciar: String = "Iniciar") {
    Row(Modifier.padding(top = 0.6f.cw), horizontalArrangement = Arrangement.spacedBy(1.6f.cw), verticalAlignment = Alignment.CenterVertically) {
        BotaoHud(
            when { rodando -> "Pausar"; iniciado -> "Retomar"; else -> rotuloIniciar }, alternar,
            Modifier.width(22f.cw), tom = if (rodando) Tom.Alerta else Tom.Vacuo,
            simbolo = if (rodando) "❚❚" else "▶", tamanho = TamanhoBotao.Pequeno,
        )
        BotaoHud("Zerar", zerar, simbolo = "↺", tamanho = TamanhoBotao.Pequeno)
    }
}

// ------------------------------------------------------------ 3. Manifold 02

@Composable
private fun Manifold02() {
    val c = LocalContexto.current
    val mon = c.monitor
    Tela("Manifold 02", "Análise avançada") {
        LinhaFluido("Refrigerante", c)
        Row(Modifier.width(66f.cw).padding(top = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
            Texto("01", 2.1f, cor = Cores.baixa, fonte = Mono)
            Texto(" PRESSÃO E ESTATÍSTICA", 2.1f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.08f)
            Box(Modifier.weight(1f).padding(start = 1f.cw).height(1.dp).background(Cores.trilho))
        }
        Row(Modifier.width(66f.cw).height(29f.cw)) {
            LadoManometro("LP", "LOW SIDE", c.m?.pBaixa, 500.0, Cores.baixa, Modifier.weight(1f))
            TracoVertical()
            LadoManometro("HP", "HIGH SIDE", c.m?.pAlta, 800.0, Cores.alta, Modifier.weight(1f))
        }
        Divisoria(Modifier.width(60f.cw))
        val tipo = mon.estatisticaMostrada % 3
        val lp = mon.estatistica(Canal.LP); val hp = mon.estatistica(Canal.HP)
        fun v(e: app.refrigeracao.campo.relogio.monitor.Estatistica?) = when (tipo) { 0 -> e?.min; 1 -> e?.media; else -> e?.max }
        Row(Modifier.width(54f.cw).padding(top = 0.6f.cw).toque { mon.estatisticaMostrada++ }, verticalAlignment = Alignment.CenterVertically) {
            Numero(F.um(v(lp)), 3.6f, Cores.texto, Modifier.weight(1f))
            Texto(listOf("MIN", "AVG", "MAX")[tipo], 2.2f, cor = Cores.textoApagado, fonte = Mono, espacamentoEm = 0.12f)
            Numero(F.um(v(hp)), 3.6f, Cores.texto, Modifier.weight(1f))
        }
    }
}

@Composable
private fun LinhaFluido(rotulo: String, c: Contexto) {
    Row(
        Modifier.width(58f.cw).border(1.dp, Cores.trilho).background(Cores.cartao).toque { c.acoes.abrir(Sobreposta.Fluido) }
            .padding(horizontal = 2.4f.cw, vertical = 1f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Texto(rotulo.uppercase(), 2.4f, Modifier.weight(1f), cor = Cores.texto, fonte = Mono, espacamentoEm = 0.1f, alinhar = TextAlign.Start)
        Texto((c.m?.fluido ?: "--") + "  ↻", 3f, cor = Cores.baixa, fonte = Mono)
    }
}

@Composable
private fun LadoManometro(codigo: String, lado: String, valor: Double?, max: Double, cor: Color, modifier: Modifier) {
    val f = animar(Escala.linear(0.0, max).fracao(valor))
    Column(modifier.padding(horizontal = 1f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Texto(codigo, 3.2f, cor = cor, fonte = Mono, peso = FontWeight.Medium)
            Spacer(Modifier.weight(1f))
            Texto(lado, 1.8f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.06f)
        }
        Box(Modifier.size(19f.cw), contentAlignment = Alignment.Center) {
            Canvas(Modifier.fillMaxSize()) {
                val u = size.minDimension / 100f
                val r = size.minDimension / 2f
                for (k in 0..40) {
                    val p = k / 40f
                    val a = (135f + 270f * p) * PI.toFloat() / 180f
                    val maior = k % 10 == 0
                    val l = if (maior) 11f * u else 7f * u
                    drawLine(
                        if (p <= f) cor else Cores.trilho.copy(alpha = 0.6f),
                        androidx.compose.ui.geometry.Offset(center.x + cos(a) * (r - l), center.y + sin(a) * (r - l)),
                        androidx.compose.ui.geometry.Offset(center.x + cos(a) * r, center.y + sin(a) * r),
                        (if (maior) 2.6f else 1.6f) * u, StrokeCap.Butt,
                    )
                }
                desenharPonteiro(center, 135f + 270f * f, r * 0.55f, cor, 1.2f * u * 2.4f)
            }
            Texto("0", 1.7f, Modifier.align(Alignment.BottomStart), cor = Cores.textoApagado, fonte = Mono)
            Texto("${max.toInt()}", 1.7f, Modifier.align(Alignment.BottomEnd), cor = Cores.textoApagado, fonte = Mono)
        }
        Numero(F.um(valor), 5.6f, cor)
        Unidade("psi")
    }
}

// ------------------------------------------------------------ 4. Temperaturas

@Composable
private fun Temperaturas() {
    val c = LocalContexto.current
    val m = c.m
    Tela("Temperaturas", "Ciclo térmico · ${m?.fluido ?: "--"}") {
        Column(Modifier.width(68f.cw)) {
            LinhaTemp("EV", F.um(m?.satBaixa), "°C", "Evaporação", "CO", F.um(m?.satAlta), "°C", "Condensação", Cores.baixa, Cores.alta)
            Divisoria()
            LinhaTemp("TLOW", F.um(m?.tBaixa), "°C", "Sonda baixa", "THIGH", F.um(m?.tAlta), "°C", "Sonda alta", Cores.baixa, Cores.alta)
            Divisoria()
            LinhaTemp("SH", F.um(m?.superaquecimento), "K", "Superaquecimento", "SC", F.um(m?.subresfriamento), "K", "Sub-resfriamento", Cores.texto, Cores.texto)
        }
        Espaco(1.4f)
        LinhaFluido("Fluido", c)
    }
}

@Composable
private fun LinhaTemp(r1: String, v1: String, u1: String, d1: String, r2: String, v2: String, u2: String, d2: String, c1: Color, c2: Color) {
    Row(Modifier.fillMaxWidth().height(15f.cw), verticalAlignment = Alignment.CenterVertically) {
        CelulaTemp(r1, v1, u1, d1, c1, Modifier.weight(1f))
        TracoVertical()
        CelulaTemp(r2, v2, u2, d2, c2, Modifier.weight(1f))
    }
}

@Composable
private fun CelulaTemp(rotulo: String, valor: String, unidade: String, descricao: String, cor: Color, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Texto(rotulo, 2.6f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.08f)
        Row(verticalAlignment = Alignment.Bottom) {
            Numero(valor, 7f, cor)
            Texto(unidade, 2.4f, Modifier.padding(start = 0.3f.cw, bottom = 0.6f.cw), cor = Cores.texto, fonte = Mono)
        }
        Texto(descricao.uppercase(), 1.75f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.06f)
    }
}

// ------------------------------------------------------------ 5. Estanqueidade

@Composable
private fun Estanqueidade() {
    val c = LocalContexto.current
    val t = c.monitor.estanqueidade
    val d = t.delta()
    val cor = when { t.queda() -> Cores.alta; d == null -> Cores.alta; else -> Cores.vacuo }
    Tela("Estanqueidade", "Lado de ${if (t.canal == Canal.LP) "baixa" else "alta"} · ΔP") {
        Box(Modifier.size(30f.cw).toque { c.acoes.abrir(Sobreposta.AjustesTestes) }, contentAlignment = Alignment.Center) {
            AnelMarcas(60, if (d == null) 0f else (kotlin.math.abs(d) / t.limite).toFloat().coerceIn(0f, 1f), cor, Cores.trilho.copy(alpha = 0.7f), Modifier.fillMaxSize(), comprimentoCw = 1.6f, maiorCada = 5)
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Texto("VARIAÇÃO", 2.3f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.1f)
                Numero(if (d == null) "– –" else F.sinal(d), 7.4f, cor, Modifier.padding(vertical = 1f.cw))
                Texto("psi", 2.4f, cor = Cores.texto, fonte = Mono)
            }
        }
        Espaco(1.4f)
        Texto("P0 ${t.p0?.let { F.um(it) } ?: "—"}  |  LIMITE ${F.inteiro(t.limite)} psi", 2.3f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.06f)
        Column(Modifier.width(60f.cw).padding(top = 0.6f.cw)) {
            Divisoria()
            Row(Modifier.padding(vertical = 0.5f.cw), verticalAlignment = Alignment.CenterVertically) {
                RotuloTeste(t.estado, t.semLeitura, "Tempo de ensaio", Modifier.weight(1f))
                Numero(Formato.cronometro(t.cronometro.segundos(c.agora)), 5f, Cores.texto, espacamentoEm = -0.05f)
            }
        }
        BotoesTeste(t.estado == EstadoTeste.Rodando, t.estado == EstadoTeste.Pausado, { t.alternar(System.currentTimeMillis()) }, { t.zerar() })
    }
}

/** Nome do tempo ou situação do teste; o que falta leitura vai em âmbar. */
@Composable
private fun RotuloTeste(e: EstadoTeste, semLeitura: Boolean, tempo: String, modifier: Modifier) = when {
    semLeitura -> Rotulo("Sem leitura", modifier, cor = Cores.alerta)
    e == EstadoTeste.Pronto -> Rotulo(tempo, modifier)
    e == EstadoTeste.Inconclusivo -> Rotulo(rotuloEstado(e), modifier, cor = Cores.alerta)
    else -> Rotulo(rotuloEstado(e), modifier)
}

private fun rotuloEstado(e: EstadoTeste) = when (e) {
    EstadoTeste.Pronto -> "Pronto"
    EstadoTeste.Rodando -> "Em ensaio"
    EstadoTeste.Pausado -> "Pausado"
    EstadoTeste.Aprovado -> "Aprovado"
    EstadoTeste.Reprovado -> "Reprovado"
    EstadoTeste.Inconclusivo -> "Faltou leitura"
}

// ------------------------------------------------------------ 6. Vacuômetro

@Composable
private fun Vacuometro() {
    val c = LocalContexto.current
    val v = c.monitor.vacuo
    val micron = c.micron
    // Anel: cheio = vácuo na meta. Escala de 5.000 até a meta (quanto menor o mícron, mais aceso).
    val fr = Escala(5000.0 to 0f, v.meta to 1f).fracao(micron)
    Tela("Testo 552", "Vacuômetro digital") {
        Box(Modifier.size(28f.cw), contentAlignment = Alignment.Center) {
            AnelMarcas(48, fr, Cores.vacuo, Cores.trilho.copy(alpha = 0.7f), Modifier.fillMaxSize(), comprimentoCw = 2f, espessuraCw = 0.45f, maiorCada = 12)
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Numero(F.micron(micron), 10f, Cores.vacuo)
                Texto("MICRONS", 2.1f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.12f)
                Row(Modifier.padding(top = 1f.cw).toque { c.acoes.abrir(Sobreposta.AjustesTestes) }, verticalAlignment = Alignment.CenterVertically) {
                    Texto("META ", 2.1f, cor = Cores.texto, fonte = Mono)
                    Texto("${v.meta.toInt()}" + if (v.metaAtingida()) " ✓" else "", 2.1f, cor = Cores.vacuo, fonte = Mono)
                }
            }
        }
        val tend = v.tendencia(c.agora)
        Texto("${tend?.let { F.inteiro(it) } ?: "--"} TENDÊNCIA 30 s", 2.2f, Modifier.padding(top = 0.6f.cw), cor = Cores.texto, fonte = Mono, espacamentoEm = 0.06f)
        c.monitor.historico.versao
        val serie = c.monitor.historico.serie(Canal.MICRON, c.agora - 300_000L)
        // Os números do eixo ficam fora do gráfico, à esquerda: a caixa mais larga (centralizada) inclui eles na medida.
        Box(Modifier.width(76f.cw), contentAlignment = Alignment.Center) {
            Grafico(
                listOf(Linha(serie, Cores.vacuo, espessuraCw = 0.45f, ponto = false)), eixoAuto(listOf(serie), 50f, 2), emptyList(), 300_000L, c.agora,
                Modifier.width(62f.cw).height(5.5f.cw), grade = Color.Transparent, gradeVertical = false, brilho = 0.3f, margemEsquerdaCw = 0f, margemBaixoCw = 0f, moldura = Cores.trilho,
            )
        }
        Row(Modifier.padding(top = 0.8f.cw), horizontalArrangement = Arrangement.spacedBy(1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
            BotaoHud("Crono", { v.mudarModo(false) }, ativo = !v.regressivo, tamanho = TamanhoBotao.Mini)
            BotaoHud("Regressivo", { v.mudarModo(true) }, ativo = v.regressivo, tamanho = TamanhoBotao.Mini)
            Box(Modifier.size(5.8f.cw).border(1.dp, Cores.trilho).toque { c.acoes.abrir(Sobreposta.AjustesTestes) }, contentAlignment = Alignment.Center) {
                Icone(Ic.Engrenagem, 3f, Cores.textoApagado, traco = 1.4f)
            }
        }
        when {
            v.estado == EstadoTeste.Inconclusivo -> Rotulo("Faltou leitura", cor = Cores.alerta)
            v.semLeitura -> Rotulo("Sem leitura", cor = Cores.alerta)
        }
        Numero(Formato.cronometro(v.tempoMostrado(c.agora)), 4.6f, if (v.estado == EstadoTeste.Aprovado) Cores.vacuo else Cores.texto, Modifier.padding(top = 0.4f.cw), espacamentoEm = -0.05f)
        BotoesTeste(v.cronometro.rodando, v.estado == EstadoTeste.Pausado, { v.alternar(System.currentTimeMillis()) }, { v.zerar() })
    }
}

// ------------------------------------------------------------ 7. Elevação (vácuo com a bomba isolada)

@Composable
private fun Elevacao() {
    val c = LocalContexto.current
    val e = c.monitor.elevacao
    val d = e.delta()
    val cor = if (e.estado == EstadoTeste.Reprovado) Cores.alta else Cores.vacuo
    Tela("Elevação", "Isolamento · Testo 552") {
        BotaoHud(
            "Isolar bomba · ${if (e.isolada) "SIM" else "NÃO"}", { if (e.estado != EstadoTeste.Rodando) e.isolada = !e.isolada },
            tom = if (e.isolada) Tom.Vacuo else Tom.Alerta, simbolo = "◎", tamanho = TamanhoBotao.Pequeno,
        )
        Espaco(1.2f)
        Box(Modifier.size(26f.cw).toque { c.acoes.abrir(Sobreposta.AjustesTestes) }, contentAlignment = Alignment.Center) {
            AnelMarcas(60, ((d ?: 0.0) / e.limite).toFloat().coerceIn(0f, 1f), cor, Cores.trilho.copy(alpha = 0.7f), Modifier.fillMaxSize(), comprimentoCw = 1.6f, maiorCada = 5)
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Texto("Δ MICRONS", 2.2f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.1f)
                Numero(if (d == null) "– –" else F.sinal(d).substringBefore(","), 7.4f, cor, Modifier.padding(vertical = 1f.cw))
                Texto("elevação", 2.4f, cor = Cores.texto, fonte = Mono)
            }
        }
        Espaco(1f)
        Texto("INÍCIO ${e.inicial?.toInt() ?: "—"}  |  LIMITE ${e.limite.toInt()}", 2.3f, cor = Cores.texto, fonte = Mono, espacamentoEm = 0.06f)
        Column(Modifier.width(60f.cw).padding(top = 0.4f.cw)) {
            Divisoria()
            Row(Modifier.padding(vertical = 0.5f.cw), verticalAlignment = Alignment.CenterVertically) {
                RotuloTeste(if (e.estado == EstadoTeste.Rodando) EstadoTeste.Pronto else e.estado, e.semLeitura, "Tempo isolado", Modifier.weight(1f))
                Numero(Formato.cronometro(e.cronometro.segundos(c.agora)), 5f, Cores.texto, espacamentoEm = -0.05f)
            }
        }
        BotoesTeste(e.estado == EstadoTeste.Rodando, e.estado == EstadoTeste.Pausado, { e.alternar(System.currentTimeMillis()) }, { e.zerar() })
    }
}

// ------------------------------------------------------------ 8. Alertas

@Composable
private fun Alertas() {
    val c = LocalContexto.current
    val a = c.monitor.alertas
    val n = a.contagem
    Tela("Alertas", "Central de eventos") {
        Box(Modifier.size(20f.cw), contentAlignment = Alignment.Center) {
            AnelMarcas(40, if (n == 0) 0.3f else 1f, Cores.alerta, Cores.trilho.copy(alpha = 0.7f), Modifier.fillMaxSize(), comprimentoCw = 1.4f, inicio = -90f)
            Numero(String.format("%02d", n), 8f, Cores.alerta)
        }
        Espaco(1.6f)
        val ultimo = a.eventos.firstOrNull()
        if (ultimo == null) {
            Texto("Nenhum alerta", 4f, cor = Cores.texto, peso = FontWeight.Medium)
            Texto("SISTEMA SEM EVENTOS", 2.3f, Modifier.padding(top = 0.6f.cw), cor = Cores.texto, fonte = Mono, espacamentoEm = 0.12f)
            Espaco(1.6f)
            Texto("Alarmes informativos.\nNão substituem proteções da máquina.", 2.45f, cor = Cores.texto.copy(alpha = 0.8f), maxLinhas = 2, alturaLinha = 1.3f)
        } else {
            Texto(ultimo.titulo, 3.8f, cor = if (ultimo.nivel == app.refrigeracao.campo.relogio.monitor.Nivel.Ok) Cores.vacuo else Cores.alerta, peso = FontWeight.Medium)
            Texto(ultimo.detalhe, 2.6f, Modifier.padding(top = 0.4f.cw), cor = Cores.texto, fonte = Mono)
            Texto(haQuanto(c.agora, ultimo.momento).uppercase(), 2.2f, Modifier.padding(top = 0.4f.cw), cor = Cores.textoApagado, fonte = Mono, espacamentoEm = 0.1f)
            a.eventos.getOrNull(1)?.let { Texto("+ ${a.eventos.size - 1}: ${it.titulo}", 2.3f, Modifier.padding(top = 0.8f.cw), cor = Cores.textoApagado) }
        }
        Espaco(1.6f)
        Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
            BotaoHud("Limites", { c.acoes.abrir(Sobreposta.Limites) }, tamanho = TamanhoBotao.Pequeno)
            BotaoHud("Limpar", { a.limpar() }, tamanho = TamanhoBotao.Pequeno)
        }
    }
}

fun haQuanto(agora: Long, momento: Long): String {
    val min = ((agora - momento) / 60_000L).coerceAtLeast(0L)
    return when { min < 1 -> "Agora"; min < 60 -> "Há $min min"; else -> "Há ${min / 60} h" }
}

// ------------------------------------------------------------ 9. Sistema

@Composable
private fun Sistema() {
    val c = LocalContexto.current
    val aj = c.monitor.ajustes
    val atualizacao by Atualizador.estado.collectAsState()
    Box(Modifier.fillMaxSize().background(Cores.tela)) {
        MolduraHud()
        app.refrigeracao.campo.relogio.temas.comum.ColunaRolavel(rememberScrollState(), Modifier.padding(top = 7.5f.cw, start = 12f.cw, end = 12f.cw, bottom = 14f.cw)) {
            app.refrigeracao.campo.relogio.tema.Cabecalho("Sistema", c.hora, c.ligado, c.demo, "Configurações e status")
            Espaco(1.4f)
            Divisoria()
            LinhaSistema(Ic.Sincronizar, "Conexão", c.textoConexao, if (c.ligado) Cores.vacuo else Cores.alerta, Cores.vacuo)
            LinhaSistema(Ic.Raio, "Energia", if (aj.economia) "Economia" else "Normal", if (aj.economia) Cores.alerta else Cores.vacuo, Cores.vacuo) { aj.economia = !aj.economia }
            Row(Modifier.fillMaxWidth().padding(vertical = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                Icone(Ic.Relogio, 3.6f, Cores.vacuo, traco = 1.6f)
                Texto("Bateria", 3f, Modifier.padding(start = 2f.cw).weight(1f), cor = Cores.texto, alinhar = TextAlign.Start)
                val b = c.bateriaRelogio
                Row(horizontalArrangement = Arrangement.spacedBy(0.4f.cw)) {
                    repeat(7) { k -> Box(Modifier.width(1.4f.cw).height(3f.cw).background(if (b != null && k < (b * 7 + 50) / 100) Cores.vacuo else Cores.trilho)) }
                }
                Texto(b?.let { "  $it%" } ?: "  --", 2.5f, cor = Cores.texto, fonte = Mono)
            }
            Divisoria()
            Row(Modifier.fillMaxWidth().padding(top = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                Icone(Ic.Relogio, 3.6f, Cores.textoApagado, traco = 1.6f)
                Texto("Tamanho do relógio", 2.8f, Modifier.padding(start = 2f.cw), cor = Cores.texto)
            }
            Row(Modifier.padding(top = 0.8f.cw, start = 5f.cw), horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                BotaoHud("40 mm", {}, ativo = !c.tela44, tamanho = TamanhoBotao.Mini, modifier = Modifier.width(18f.cw))
                BotaoHud("44 mm", {}, ativo = c.tela44, tamanho = TamanhoBotao.Mini, modifier = Modifier.width(18f.cw))
            }
            Espaco(1.2f)
            Divisoria()
            Row(Modifier.fillMaxWidth().padding(top = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                Icone(Ic.Paleta, 3.6f, Cores.alta, traco = 1.6f)
                Texto("Tema", 2.8f, Modifier.padding(start = 2f.cw), cor = Cores.texto)
            }
            Row(Modifier.padding(top = 0.8f.cw, start = 5f.cw), horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                BotaoHud("Temas ▸", { c.acoes.abrir(Sobreposta.Temas) }, ativo = !aj.altoContraste, tamanho = TamanhoBotao.Mini)
                BotaoHud("Alto contraste", { aj.altoContraste = !aj.altoContraste }, ativo = aj.altoContraste, tamanho = TamanhoBotao.Mini)
            }
            Espaco(1.2f)
            Divisoria()
            Row(Modifier.fillMaxWidth().padding(top = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                Icone(Ic.Documento, 3.6f, Cores.baixa, traco = 1.6f)
                Texto("Tamanho do texto", 2.8f, Modifier.padding(start = 2f.cw), cor = Cores.texto)
            }
            Row(Modifier.padding(top = 0.8f.cw), horizontalArrangement = Arrangement.spacedBy(1.4f.cw)) {
                app.refrigeracao.campo.relogio.tema.NOMES_NIVEL_TEXTO.forEachIndexed { i, nome ->
                    BotaoHud(nome, { aj.tamanhoTexto = i }, ativo = aj.tamanhoTexto == i, tamanho = TamanhoBotao.Mini)
                }
            }
            Espaco(1.6f)
            Divisoria()
            LinhaSistema(Ic.Sino, "Limites de alerta", if (aj.alertasAtivos) "Ativos" else "Desligados", if (aj.alertasAtivos) Cores.vacuo else Cores.textoApagado, Cores.alerta) { c.acoes.abrir(Sobreposta.Limites) }
            LinhaSistema(Ic.Cronometro, "Vácuo e testes", "Ajustar", Cores.baixa, Cores.baixa) { c.acoes.abrir(Sobreposta.AjustesTestes) }
            LinhaSistema(Ic.Documento, "Registro de dados", if (aj.registro) "Ligado" else "Desligado", if (aj.registro) Cores.vacuo else Cores.textoApagado, Cores.textoApagado) { aj.registro = !aj.registro }
            Espaco(1.6f)
            when (val at = atualizacao) {
                is Atualizador.Estado.Pronta -> BotaoHud("Atualizar p/ ${at.versaoNome}", c.acoes.abrirAtualizacao, tom = Tom.Vacuo, tamanho = TamanhoBotao.Pequeno, simbolo = "↓")
                Atualizador.Estado.Recebendo -> Texto("Recebendo atualização…", 2.6f, cor = Cores.baixa)
                Atualizador.Estado.Instalando -> Texto("Instalando…", 2.6f, cor = Cores.baixa)
                is Atualizador.Estado.Erro -> BotaoHud("Atualização falhou", c.acoes.abrirAtualizacao, tom = Tom.Alerta, tamanho = TamanhoBotao.Pequeno)
                Atualizador.Estado.Nenhuma -> BotaoHud("Atualização", c.acoes.abrirAtualizacao, tamanho = TamanhoBotao.Pequeno)
            }
            Texto("Versão ${BuildConfig.VERSION_NAME}", 2.3f, Modifier.padding(top = 1f.cw), cor = Cores.textoApagado, fonte = Mono)
        }
        // Esmaece embaixo (como as listas do Wear OS): nada aparece cortado pela borda redonda.
        Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(19f.cw).background(androidx.compose.ui.graphics.Brush.verticalGradient(0f to Color.Transparent, 0.4f to Cores.tela.copy(alpha = 0.94f), 1f to Cores.tela)))
    }
}

@Composable
private fun LinhaSistema(ic: Ic, rotulo: String, valor: String, corValor: Color, corIcone: Color, aoTocar: (() -> Unit)? = null) {
    Column {
        Row(
            Modifier.fillMaxWidth().then(if (aoTocar != null) Modifier.toque(aoTocar) else Modifier).padding(vertical = 1.3f.cw),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icone(ic, 3.6f, corIcone, traco = 1.6f)
            Texto(rotulo, 3f, Modifier.padding(start = 2f.cw).weight(1f), cor = Cores.texto, alinhar = TextAlign.Start)
            Texto(valor, 2.8f, cor = corValor, peso = FontWeight.Medium)
        }
        Divisoria()
    }
}

// ------------------------------------------------------------ 10. Tile

@Composable
private fun Tile() {
    val c = LocalContexto.current
    Box(Modifier.fillMaxSize().background(Cores.tela)) {
        Column(Modifier.fillMaxSize().padding(top = 9f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
            Row(Modifier.height(4.2f.cw), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) {
                if (c.demo) SeloDemo()
                Texto(c.hora, 3.1f, fonte = Mono, espacamentoEm = 0.03f)
                LuzLigacao(c.ligado)
            }
            Texto("REFRI WATCH PRO", 3.6f, Modifier.padding(top = 4f.cw), cor = Cores.texto, peso = FontWeight.Medium, espacamentoEm = 0.1f)
            Divisoria(Modifier.width(78f.cw).padding(top = 3f.cw))
            Row(Modifier.width(80f.cw).height(25f.cw), verticalAlignment = Alignment.CenterVertically) {
                ColunaTile("LP", Formato.pressao(c.m?.pBaixa), "psi", Cores.baixa, Modifier.weight(1f))
                TracoVertical(Modifier.padding(vertical = 3f.cw))
                ColunaTile("HP", Formato.pressao(c.m?.pAlta), "psi", Cores.alta, Modifier.weight(1f))
                TracoVertical(Modifier.padding(vertical = 3f.cw))
                ColunaTile("VAC", F.micron(c.micron), "µm", Cores.vacuo, Modifier.weight(1f))
            }
            Divisoria(Modifier.width(78f.cw))
            Bateria(c.bateriaRelogio, Modifier.padding(top = 5f.cw))
        }
    }
}

@Composable
private fun ColunaTile(codigo: String, valor: String, unidade: String, cor: Color, modifier: Modifier, valorCw: Float = 9f) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Texto(codigo, 3f, cor = cor, peso = FontWeight.Medium)
        Numero(valor, valorCw, cor, Modifier.padding(vertical = 0.8f.cw))
        Texto(unidade, 3f, cor = Cores.textoApagado)
    }
}

@Composable
private fun Bateria(nivel: Int?, modifier: Modifier = Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) {
        Box(Modifier.width(7.6f.cw).height(3.8f.cw).border(1.5.dp, Cores.vacuo, RoundedCornerShape(2.dp)).padding(0.5f.cw)) {
            Box(Modifier.fillMaxHeight().width((6.4f * (nivel ?: 0) / 100f).cw).background(Cores.vacuo))
        }
        Texto(nivel?.let { "$it%" } ?: "--", 3f, cor = Cores.texto)
    }
}

// ------------------------------------------------------------ 11. Mostrador

@Composable
private fun Mostrador() {
    val c = LocalContexto.current
    Box(Modifier.fillMaxSize().background(Cores.tela)) {
        Canvas(Modifier.fillMaxSize()) {
            val u = size.minDimension / 100f
            for (k in 0 until 60) {
                val a = (k * 6f - 90f) * PI.toFloat() / 180f
                val maior = k % 5 == 0
                val r1 = if (maior) 41.5f else 44f
                drawLine(
                    Color.White.copy(alpha = if (maior) 0.95f else 0.55f),
                    androidx.compose.ui.geometry.Offset(center.x + cos(a) * r1 * u, center.y + sin(a) * r1 * u),
                    androidx.compose.ui.geometry.Offset(center.x + cos(a) * 46.5f * u, center.y + sin(a) * 46.5f * u),
                    (if (maior) 0.9f else 0.4f) * u,
                )
            }
        }
        Column(Modifier.fillMaxSize().padding(top = 16f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
            Texto("REFRI WATCH PRO", 3.1f, cor = Cores.texto, peso = FontWeight.Medium, espacamentoEm = 0.06f)
            Texto(c.hora, 17f, cor = Cores.texto, peso = FontWeight.Medium, espacamentoEm = -0.02f)
            Row(Modifier.width(62f.cw).height(18f.cw), verticalAlignment = Alignment.CenterVertically) {
                ColunaTile("LP", Formato.pressao(c.m?.pBaixa), "psi", Cores.baixa, Modifier.weight(1f), 6.4f)
                TracoVertical(Modifier.padding(vertical = 2f.cw))
                ColunaTile("HP", Formato.pressao(c.m?.pAlta), "psi", Cores.alta, Modifier.weight(1f), 6.4f)
                TracoVertical(Modifier.padding(vertical = 2f.cw))
                ColunaTile("VAC", F.micron(c.micron), "µm", Cores.vacuo, Modifier.weight(1f), 6.4f)
            }
            Bateria(c.bateriaRelogio, Modifier.padding(top = 3f.cw))
        }
    }
}
