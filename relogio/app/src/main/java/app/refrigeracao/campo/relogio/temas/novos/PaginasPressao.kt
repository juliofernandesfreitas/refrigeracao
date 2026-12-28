package app.refrigeracao.campo.relogio.temas.novos

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.Chip
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.Pressao
import app.refrigeracao.campo.relogio.temas.Rodape
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_01
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_03
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_05
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_01
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_02
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_03
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_04
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_05
import app.refrigeracao.campo.relogio.temas.comum.BarraCrono
import app.refrigeracao.campo.relogio.temas.comum.Cabecalho
import app.refrigeracao.campo.relogio.temas.comum.CartaoPressao
import app.refrigeracao.campo.relogio.temas.comum.ChipFluido
import app.refrigeracao.campo.relogio.temas.comum.ChipTemp
import app.refrigeracao.campo.relogio.temas.comum.Ciclo
import app.refrigeracao.campo.relogio.temas.comum.Esp
import app.refrigeracao.campo.relogio.temas.comum.EspH
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.FormaCiclo
import app.refrigeracao.campo.relogio.temas.comum.GradeTemps
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Marca
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.TA
import app.refrigeracao.campo.relogio.temas.comum.TelaTema
import app.refrigeracao.campo.relogio.temas.comum.cartao
import app.refrigeracao.campo.relogio.temas.comum.fracaoPressao
import app.refrigeracao.campo.relogio.temas.comum.iconeDe
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.comum.valorUnidade

/** Topo de todas as páginas Samsung/Garmin (o Garmin 03 tem a montanha acima da marca). */
val topoPadrao: Float = 3.4f

// ================================================================ Painel

@Composable
fun PainelNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val mon = c.monitor
    val comCrono = e.painelRodape != Rodape.Pontos
    TelaTema(topoCw = if (e.id == SAMSUNG_03) 5f else topoPadrao) {
        if (e.id == SAMSUNG_03) Marca(tamanhoCw = 3.9f) else Cabecalho("Painel", voltar = false)
        Esp(if (e.id == SAMSUNG_03) 2f else 0.6f)
        // LP e HP
        val arco = e.pressao == Pressao.ArcoLivre
        val larg = if (arco) (if (comCrono) 38f else 40f) else 35.5f
        val alt = when { arco -> larg * 0.76f; comCrono -> 24f; else -> 27f }
        Row(Modifier.toque { c.acoes.irPara(Pagina.Manifold) }, horizontalArrangement = Arrangement.spacedBy((if (arco) 4f else 2f).cw)) {
            CartaoPressao(false, c.m?.pBaixa, fracaoPressao(false, c.m?.pBaixa), larguraCw = larg, alturaCw = alt, valorCw = if (arco) 8.6f else 8f)
            CartaoPressao(true, c.m?.pAlta, fracaoPressao(true, c.m?.pAlta), larguraCw = larg, alturaCw = alt, valorCw = if (arco) 8.6f else 8f)
        }
        Esp(if (arco) 0f else 1.2f)
        // Temperaturas
        Box(Modifier.toque { c.acoes.irPara(Pagina.Temperaturas) }) {
            when {
                e.id == SAMSUNG_03 -> GradeTemps(listOf(43f, 42f, 37f), 9f, 1.6f, valorCw = 5f, vaoLinhaCw = 1f)
                comCrono -> GradeTemps(listOf(43f, 42f, 36f), 10f, 1.6f, valorCw = 5f, vaoLinhaCw = 1.1f)
                else -> GradeTemps(listOf(44f, 43f, 35f), 11.6f, 1.6f, valorCw = 5.4f, vaoLinhaCw = 1.2f)
            }
        }
        if (comCrono) {
            Esp(1.4f)
            val crono = mon.cronometro
            BarraCrono(
                F.crono(crono.segundos(c.agora)), crono.rodando, { crono.alternar(c.agora) }, { mon.zerarMonitoramento(c.agora) },
                larguraCw = when (e.painelRodape) { Rodape.BarraCrono -> 50f; Rodape.PilulaLaranja -> 46f; else -> 40f },
                tempoCw = 5f, alturaCw = 9.4f,
            )
        }
    }
}

// ================================================================ Manifold

@Composable
fun ManifoldNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val mon = c.monitor
    var estat by rememberSaveable { mutableStateOf(false) }
    val chipAoLado = e.id == SAMSUNG_01 || e.id == SAMSUNG_05
    val dial = e.id in listOf(SAMSUNG_02, SAMSUNG_05, GARMIN_01, GARMIN_03, GARMIN_05)
    val crono = mon.cronometro
    val tempo = F.crono(crono.segundos(c.agora))
    val comBarra = e.id in listOf(SAMSUNG_01, SAMSUNG_03, SAMSUNG_05, GARMIN_01, GARMIN_05)
    TelaTema(topoCw = topoPadrao) {
        Cabecalho(
            "Manifold",
            larguraCw = if (chipAoLado) 58f else 62f,
            direita = if (chipAoLado) ({ ChipFluido(tamanhoCw = 3f) }) else if (e.id == SAMSUNG_02) ({ Icone(Ic.Pontos, 4.4f, Color.White) }) else null,
            abaixo = if (!chipAoLado) ({ ChipFluido(Modifier.padding(top = 0.3f.cw), tamanhoCw = 3.1f) }) else null,
        )
        Esp(0.6f)
        if (dial) {
            Box(Modifier.width(80f.cw), contentAlignment = Alignment.TopCenter) {
                Row(horizontalArrangement = Arrangement.spacedBy((if (e.id == SAMSUNG_02) 4f else 1f).cw)) {
                    DialPressao(false, 39f, valorCw = 7.4f)
                    DialPressao(true, 39f, valorCw = 7.4f)
                }
                if (e.id == SAMSUNG_02) Box(Modifier.padding(top = 18f.cw)) { Icone(Ic.Cubo, 8f, e.cor.baixaClara, traco = 1.6f) }
            }
        } else {
            val alt = if (comBarra) 22f else 25f
            Row(Modifier.toque { c.acoes.irPara(Pagina.Manifold02) }, horizontalArrangement = Arrangement.spacedBy((if (e.pressao == Pressao.ArcoLivre) 6f else 2f).cw)) {
                CartaoPressao(false, c.m?.pBaixa, fracaoPressao(false, c.m?.pBaixa), larguraCw = 36f, alturaCw = alt, valorCw = 7.8f)
                CartaoPressao(true, c.m?.pAlta, fracaoPressao(true, c.m?.pAlta), larguraCw = 36f, alturaCw = alt, valorCw = 7.8f)
            }
            Esp(0.6f)
        }
        // Legenda e cronômetro do Samsung 02 acima do gráfico.
        if (e.id == SAMSUNG_02) Row(Modifier.width(72f.cw).offset(y = (-4f).cw), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(2f.cw).background(e.cor.baixa, RoundedCornerShape(50))); EspH(0.8f); T("LP", 3f)
            EspH(2f)
            Box(Modifier.size(2f.cw).background(e.cor.alta, RoundedCornerShape(50))); EspH(0.8f); T("HP", 3f)
            Spacer(Modifier.weight(1f))
            Row(
                Modifier.toque { crono.alternar(c.agora) }.border(1.dp, e.cor.baixaClara, RoundedCornerShape(50)).padding(horizontal = 2f.cw, vertical = 0.5f.cw),
                verticalAlignment = Alignment.CenterVertically,
            ) { Icone(Ic.Cronometro, 3.6f, Color.White); EspH(1f); T(tempo, 4f, peso = FontWeight.Medium) }
        }
        // Gráfico LP/HP (toque: MIN/AVG/MAX)
        val legenda = if (e.id in listOf(SAMSUNG_05, GARMIN_03, GARMIN_05)) listOf("HP" to e.cor.alta, "LP" to e.cor.baixa) else null
        val (lg, al) = when {
            e.id == SAMSUNG_02 -> 68f to 20f
            dial && comBarra -> 78f to 20f
            dial -> 78f to 24f
            comBarra -> 78f to 27f
            else -> 76f to 31f
        }
        Box(Modifier.width(lg.cw).height(al.cw).offset(y = (if (e.id == SAMSUNG_02) -3.4f else if (dial) -2.6f else 0f).cw).toque { estat = !estat }) {
            if (estat) TabelaEstatistica(Modifier.fillMaxSize())
            else GraficoCanais(
                listOf(Canal.HP, Canal.LP), if (e.id == SAMSUNG_02) 30 else 10, Modifier.fillMaxSize(),
                unidade = "psi", marcas = 5, minimoFaixa = 100f, fixoMin = 0f, legenda = legenda,
                partesX = if (e.id == SAMSUNG_02) 3 else 5, rotuloCw = 3.3f, margemEsquerdaCw = 8.4f,
            )
        }
        // Cronômetro de monitoramento
        Box(Modifier.offset(y = (if (dial) -2f else 0f).cw)) {
            when (e.id) {
                SAMSUNG_01, SAMSUNG_03 -> BarraCrono(tempo, crono.rodando, { crono.alternar(c.agora) }, { mon.zerarMonitoramento(c.agora) }, legenda = if (e.id == SAMSUNG_01) (if (crono.rodando) "Monitorando" else "Pausado") else null, variante = Rodape.BarraCrono, larguraCw = 54f, tempoCw = 5.2f, alturaCw = 9.6f)
                SAMSUNG_05, GARMIN_01 -> BarraCrono(tempo, crono.rodando, { crono.alternar(c.agora) }, { mon.zerarMonitoramento(c.agora) }, variante = Rodape.PilulaLaranja, larguraCw = 46f, tempoCw = 4.9f, alturaCw = 9.4f)
                GARMIN_05 -> BarraCrono(tempo, crono.rodando, { crono.alternar(c.agora) }, { mon.zerarMonitoramento(c.agora) }, variante = Rodape.ContornoLaranja, larguraCw = 38f, tempoCw = 4.9f, alturaCw = 9.4f)
                else -> {}
            }
        }
    }
}

// ================================================================ Manifold 02 (ciclo)

@Composable
fun Manifold02Novo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val m = c.m
    val chipAoLado = e.id == SAMSUNG_01
    val ev = F.temp(m?.satBaixa); val co = F.temp(m?.satAlta)
    val tl = F.temp(m?.tBaixa); val th = F.temp(m?.tAlta)
    val sh = F.k(m?.superaquecimento); val sc = F.k(m?.subresfriamento)
    TelaTema(topoCw = if (e.id == SAMSUNG_03) 6f else topoPadrao) {
        if (e.id == SAMSUNG_03) {
            T("MANIFOLD", 6f, peso = FontWeight.Bold); Esp(0.4f); ChipFluido(tamanhoCw = 3.4f)
        } else Cabecalho(
            "Manifold 02",
            tituloCw = if (chipAoLado) 4.8f else 5.4f,
            larguraCw = if (chipAoLado) 58f else 62f,
            direita = if (chipAoLado) ({ ChipFluido(tamanhoCw = 3f) }) else null,
            abaixo = if (!chipAoLado) ({ ChipFluido(Modifier.padding(top = 0.3f.cw), tamanhoCw = 3.1f) }) else null,
        )
        Esp(0.6f)
        when (e.id) {
            SAMSUNG_01 -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.4f.cw)) {
                        CaixaCiclo("EV", ev, false, 20f, alturaCw = 14f); CaixaCiclo("SH", sh, false, 20f, alturaCw = 14f)
                    }
                    Ciclo(FormaCiclo.Quadrado, Modifier.width(44f.cw).height(46f.cw))
                    Column(verticalArrangement = Arrangement.spacedBy(2.4f.cw)) {
                        CaixaCiclo("CO", co, true, 20f, alturaCw = 14f); CaixaCiclo("SC", sc, true, 20f, alturaCw = 14f)
                    }
                }
                Esp(1f)
                Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) { CaixaCiclo("TLOW", tl, false, 30f, alturaCw = 13f); CaixaCiclo("THIGH", th, true, 30f, alturaCw = 13f) }
            }
            SAMSUNG_02 -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    TextoCiclo("EV", ev, Modifier.width(20f.cw), valorCw = 5f)
                    Ciclo(FormaCiclo.Redondo, Modifier.width(44f.cw).height(34f.cw))
                    TextoCiclo("CO", co, Modifier.width(20f.cw), valorCw = 5f)
                }
                Esp(0.6f)
                Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                    ChipTemp("LP", c.pressao(m?.pBaixa) + " psi", false, Modifier.width(38f.cw).height(10.4f.cw), Chip.IconeRotuloValor, valorCw = 4.8f, icone = Ic.Termometro, k = 1.2f)
                    ChipTemp("HP", c.pressao(m?.pAlta) + " psi", true, Modifier.width(38f.cw).height(10.4f.cw), Chip.IconeRotuloValor, valorCw = 4.8f, icone = Ic.Termometro, k = 1.2f)
                }
                Esp(1.2f)
                Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                    ChipTemp("SH", sh, false, Modifier.width(32f.cw).height(10.4f.cw), Chip.IconeRotuloValor, valorCw = 4.8f, icone = Ic.Manometro, k = 1.2f)
                    ChipTemp("SC", sc, false, Modifier.width(32f.cw).height(10.4f.cw), Chip.IconeRotuloValor, valorCw = 4.8f, icone = Ic.Vento, k = 1.2f)
                }
            }
            SAMSUNG_03 -> {
                Box(Modifier.width(86f.cw).height(34f.cw)) {
                    Ciclo(FormaCiclo.Tubos, Modifier.fillMaxSize())
                    CaixaCiclo("EV", ev, false, 21f, Modifier.align(Alignment.CenterStart).offset(x = 3f.cw, y = (-5f).cw))
                    CaixaCiclo("CO", co, true, 21f, Modifier.align(Alignment.CenterEnd).offset(x = (-3f).cw, y = (-5f).cw))
                }
                Esp(0.8f)
                Grade2x2(listOf("TLOW" to tl, "THIGH" to th, "SH" to sh, "SC" to sc), listOf(38f, 34f), 11f, valorCw = 5.2f)
            }
            SAMSUNG_04 -> {
                Ciclo(FormaCiclo.Horizontal, Modifier.width(76f.cw).height(21f.cw))
                Esp(0.8f)
                GradeTemps(listOf(42f, 41f, 36f), 10f, 1.6f, valorCw = 4.9f, vaoLinhaCw = 1f)
            }
            SAMSUNG_05 -> {
                Box(Modifier.width(84f.cw).height(34f.cw)) {
                    Ciclo(FormaCiclo.Retangulo, Modifier.fillMaxSize())
                    TextoCiclo("EV", ev, Modifier.align(Alignment.TopStart).padding(start = 13f.cw, top = 11f.cw), alinhar = Alignment.Start, valorCw = 4.6f)
                    TextoCiclo("CO", co, Modifier.align(Alignment.TopEnd).padding(end = 13f.cw, top = 11f.cw), alinhar = Alignment.End, valorCw = 4.6f)
                }
                Esp(0.8f)
                Grade2x2(listOf("TLOW" to tl, "THIGH" to th, "SH" to sh, "SC" to sc), listOf(38f, 33f), 10.4f, icones = true, valorCw = 4.8f)
            }
            GARMIN_01 -> {
                Ciclo(FormaCiclo.Caixas, Modifier.width(72f.cw).height(25f.cw))
                Esp(0.8f)
                GradeTemps(listOf(42f, 41f, 35f), 9.8f, 1.6f, valorCw = 4.8f, vaoLinhaCw = 0.9f)
            }
            GARMIN_03 -> {
                Box(Modifier.width(82f.cw).height(40f.cw)) {
                    Ciclo(FormaCiclo.Colorido, Modifier.align(Alignment.BottomCenter).width(82f.cw).height(31f.cw))
                    PilulaPressao(false, Modifier.align(Alignment.TopStart).padding(start = 10f.cw))
                    PilulaPressao(true, Modifier.align(Alignment.TopEnd).padding(end = 10f.cw))
                }
                Row(Modifier.width(66f.cw)) {
                    TextoCiclo("EV", ev, Modifier.weight(1f), valorCw = 4.6f); TextoCiclo("CO", co, Modifier.weight(1f), valorCw = 4.6f)
                }
                Esp(0.8f)
                Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) { CaixaCiclo("SH", sh, false, 25f, alturaCw = 11f); CaixaCiclo("SC", sc, true, 25f, alturaCw = 11f) }
            }
            else -> { // GARMIN_05
                Ciclo(FormaCiclo.Blocos, Modifier.width(76f.cw).height(22f.cw))
                Row(Modifier.width(72f.cw), verticalAlignment = Alignment.Top) {
                    TextoCiclo("EV", ev, Modifier.weight(1f), alinhar = Alignment.Start, valorCw = 4.4f)
                    T("COMP", 3f, cor = Color.White)
                    TextoCiclo("CO", co, Modifier.weight(1f), alinhar = Alignment.End, valorCw = 4.4f)
                }
                Esp(1.2f)
                Grade2x2(listOf("TLOW" to tl, "THIGH" to th, "SH" to sh, "SC" to sc), listOf(38f, 32f), 9.6f, icones = true, cartoes = false, valorCw = 4.8f)
            }
        }
    }
}

/** Caixa "EV / -11,6°C" ao lado do ciclo. */
@Composable
private fun CaixaCiclo(rotulo: String, valor: String, alta: Boolean, larguraCw: Float = 19f, modifier: Modifier = Modifier, alturaCw: Float = 13f) {
    val e = LocalEstilo.current
    val tom = if (e.id == SAMSUNG_03 || e.id == SAMSUNG_01 && (rotulo == "CO" || rotulo == "SC")) (if (alta) e.cor.alta else e.cor.baixa) else null
    Column(
        modifier.width(larguraCw.cw).height(alturaCw.cw).cartao(tom, forcaTom = 0.7f).padding(horizontal = 2f.cw),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = if (larguraCw > 22f) Alignment.Start else Alignment.CenterHorizontally,
    ) {
        T(rotulo, 3.2f, cor = if (tom != null && e.id == SAMSUNG_01) e.cor.altaClara else Color(0xFFD8DEE8))
        T(valor, if (larguraCw < 22f) 4.2f else 4.8f, cor = Color.White, peso = FontWeight.Medium)
    }
}

/** "EV" em cima e o valor embaixo, sem cartão. */
@Composable
private fun TextoCiclo(rotulo: String, valor: String, modifier: Modifier = Modifier, alinhar: Alignment.Horizontal = Alignment.CenterHorizontally, valorCw: Float = 4.6f) {
    Column(modifier, horizontalAlignment = alinhar) {
        T(rotulo, valorCw * 0.72f, cor = Color(0xFFD8DEE8))
        T(valor, valorCw, cor = Color.White, peso = FontWeight.Medium)
    }
}

/** Pílula "LP 34,0 psi" (Garmin 03). */
@Composable
private fun PilulaPressao(alta: Boolean, modifier: Modifier) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val cor = if (alta) e.cor.alta else e.cor.baixa
    Column(modifier.width(22f.cw).height(11f.cw).cartao(cor, forcaTom = 0.9f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icone(Ic.Manometro, 2.8f, if (alta) e.cor.altaClara else e.cor.baixaClara); EspH(0.5f)
            T(if (alta) "HP" else "LP", 3f, cor = if (alta) e.cor.altaClara else e.cor.baixaClara)
        }
        TA(valorUnidade(c.pressao(if (alta) c.m?.pAlta else c.m?.pBaixa), "psi", 0.62f), 4.6f, cor = Color.White, peso = FontWeight.Bold)
    }
}

/** TLOW/THIGH/SH/SC em 2×2 (larguras por linha). */
@Composable
private fun Grade2x2(itens: List<Pair<String, String>>, larguras: List<Float>, alturaCw: Float, icones: Boolean = false, cartoes: Boolean = true, valorCw: Float = 4.8f) {
    val e = LocalEstilo.current
    Column(verticalArrangement = Arrangement.spacedBy(1.2f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
        itens.chunked(2).forEachIndexed { linha, par ->
            Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                par.forEachIndexed { i, (r, v) ->
                    val alta = i == 1
                    Row(
                        Modifier.width(larguras[linha].cw).height(alturaCw.cw).then(if (cartoes) Modifier.cartao() else Modifier).padding(horizontal = 2.4f.cw),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = if (icones) Arrangement.Start else Arrangement.Center,
                    ) {
                        if (icones) { Icone(iconeDe(r, e), valorCw * 1.05f, if (alta) e.cor.altaClara else e.cor.baixaClara, traco = 2f); EspH(1.8f) }
                        Column(horizontalAlignment = if (icones) Alignment.Start else Alignment.CenterHorizontally) {
                            T(r, valorCw * 0.6f, cor = Color(0xFFD8DEE8))
                            T(v, valorCw, cor = Color.White, peso = FontWeight.Medium)
                        }
                    }
                }
            }
        }
    }
}

// ================================================================ Temperaturas

@Composable
fun TemperaturasNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val m = c.m
    val lista = e.id == SAMSUNG_02 || e.id == SAMSUNG_03 || e.id == GARMIN_01
    TelaTema(topoCw = when (e.id) { SAMSUNG_02, SAMSUNG_03 -> 8f; else -> topoPadrao }) {
        when (e.id) {
            SAMSUNG_02 -> Cabecalho("Temperaturas", marca = false, tituloCw = 5f, larguraCw = 62f)
            SAMSUNG_03 -> T("Temperaturas", 5.8f, peso = FontWeight.Medium)
            else -> Cabecalho("Temperaturas", voltar = e.id != GARMIN_03)
        }
        val canais = when (e.id) {
            SAMSUNG_04, SAMSUNG_05 -> listOf(Canal.CO, Canal.THIGH, Canal.TLOW, Canal.EV)
            GARMIN_05 -> listOf(Canal.CO, Canal.THIGH, Canal.SH, Canal.EV)
            GARMIN_03 -> listOf(Canal.CO, Canal.THIGH, Canal.EV)
            else -> listOf(Canal.CO, Canal.EV)
        }
        val legenda = when (e.id) {
            SAMSUNG_04, SAMSUNG_05 -> listOf("CO", "THIGH", "TLOW", "EV").zip(canais.map { corCanal(it, e) })
            GARMIN_05 -> listOf("CO", "TH", "SH", "EV").zip(canais.map { corCanal(it, e) })
            else -> null
        }
        if (e.id == SAMSUNG_02) Row(Modifier.width(66f.cw), horizontalArrangement = Arrangement.End, verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(2.2f.cw).background(e.cor.baixa, RoundedCornerShape(50))); EspH(0.8f); T("EV", 3.2f)
            EspH(2.2f)
            Box(Modifier.size(2.2f.cw).background(e.cor.alta, RoundedCornerShape(50))); EspH(0.8f); T("CO", 3.2f)
        }
        val al = when { e.id == SAMSUNG_02 -> 22f; lista -> 26f; else -> 28f }
        GraficoCanais(
            canais, if (e.id == SAMSUNG_02) 30 else 10, Modifier.width(76f.cw).height(al.cw).toque { c.acoes.irPara(Pagina.Manifold02) },
            unidade = if (e.id == SAMSUNG_02 || e.id == GARMIN_03) null else "°C", marcas = if (al >= 26f) 7 else 5, minimoFaixa = 40f,
            legenda = legenda, partesX = if (e.id == SAMSUNG_02) 3 else 5, rotuloCw = 3.1f, margemEsquerdaCw = 7.4f, preencher = false,
        )
        Esp(1f)
        if (lista) {
            val card = e.id != GARMIN_01
            val h = 8.6f
            val corSigla = e.id == SAMSUNG_02
            Column(verticalArrangement = Arrangement.spacedBy((if (card) 1f else 0.4f).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                LinhaTemp(Ic.Termometro, "EV", "Evaporação", F.temp(m?.satBaixa), false, Modifier.width(80f.cw).height(h.cw), card, if (corSigla) e.cor.baixaClara else null)
                LinhaTemp(Ic.Termometro, "CO", "Condensação", F.temp(m?.satAlta), true, Modifier.width(76f.cw).height(h.cw), card, if (corSigla) e.cor.altaClara else null)
                LinhaTemp(if (corSigla) Ic.Termometro else Ic.Ventoinha, "TLOW", "Sucção", F.temp(m?.tBaixa), false, Modifier.width(70f.cw).height(h.cw), card, if (corSigla) e.cor.baixaClara else null)
                LinhaTemp(if (corSigla) Ic.Termometro else Ic.Ventoinha, "THIGH", "Descarga", F.temp(m?.tAlta), true, Modifier.width(60f.cw).height(h.cw), card, if (corSigla) e.cor.altaClara else null)
            }
            if (e.id == GARMIN_01) Icone(Ic.Abaixo, 3.6f, e.cor.acento, traco = 3f)
        } else when (e.id) {
            SAMSUNG_04 -> GradeTemps(listOf(43f, 42f, 36f), 10f, 1.6f, tingido = true, valorCw = 4.9f, vaoLinhaCw = 1f)
            GARMIN_05 -> GradeTemps(listOf(43f, 42f, 36f), 9.6f, 1.6f, valorCw = 4.6f, vaoLinhaCw = 1f, variante = Chip.RotuloAoLado)
            else -> GradeTemps(listOf(43f, 42f, 36f), 10f, 1.6f, valorCw = 4.9f, vaoLinhaCw = 1f)
        }
    }
}

// ================================================================ Tile

@Composable
fun TileNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val m = c.m
    TelaTema(topoCw = when (e.id) { SAMSUNG_02, SAMSUNG_03 -> 8f; else -> topoPadrao }) {
        when (e.id) {
            SAMSUNG_02 -> Cabecalho("Tile", marca = false, tituloCw = 5.4f, larguraCw = 62f)
            SAMSUNG_03 -> T("Tile", 5.8f, peso = FontWeight.Medium)
            else -> Cabecalho("Tile", voltar = e.id == SAMSUNG_05)
        }
        Esp(2f)
        Row(Modifier.toque { c.acoes.irPara(Pagina.Manifold) }, horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
            PressaoTile(false, m?.pBaixa)
            PressaoTile(true, m?.pAlta)
        }
        Esp(1.4f)
        val linhas = when (e.id) {
            SAMSUNG_01 -> listOf("EV" to "CO", "SH" to "SC")
            else -> listOf("EV" to "CO", "TLOW" to "THIGH", "SH" to "SC")
        }
        val valores = mapOf(
            "EV" to F.temp(m?.satBaixa), "CO" to F.temp(m?.satAlta), "TLOW" to F.temp(m?.tBaixa),
            "THIGH" to F.temp(m?.tAlta), "SH" to F.k(m?.superaquecimento), "SC" to F.k(m?.subresfriamento),
        )
        val h = if (linhas.size == 2) 16f else 12.8f
        val larguras = if (linhas.size == 2) listOf(44f, 39f) else listOf(44f, 43f, 35f)
        Column(Modifier.toque { c.acoes.irPara(Pagina.Temperaturas) }, verticalArrangement = Arrangement.spacedBy(1.2f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
            linhas.forEachIndexed { i, (a, b) ->
                val w = larguras[i]
                Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                    if (e.id == SAMSUNG_03) {
                        CaixaValor(a, valores.getValue(a), Modifier.width(w.cw).height(h.cw), valorCw = 5.2f, rotuloCw = 3.2f)
                        CaixaValor(b, valores.getValue(b), Modifier.width(w.cw).height(h.cw), valorCw = 5.2f, rotuloCw = 3.2f)
                    } else {
                        ChipTemp(a, valores.getValue(a), false, Modifier.width(w.cw).height(h.cw), Chip.IconeRotuloValor, valorCw = 5.2f, k = h / 8.6f)
                        ChipTemp(b, valores.getValue(b), true, Modifier.width(w.cw).height(h.cw), Chip.IconeRotuloValor, valorCw = 5.2f, k = h / 8.6f)
                    }
                }
            }
        }
    }
}

/** Cartão compacto de pressão do Tile: ícone + LP em cima, "34,0 psi" embaixo. */
@Composable
private fun PressaoTile(alta: Boolean, v: Double?) {
    val e = LocalEstilo.current
    val cor = if (alta) e.cor.alta else e.cor.baixa
    val clara = if (alta) e.cor.altaClara else e.cor.baixaClara
    val cheio = e.id == SAMSUNG_04 || e.id == SAMSUNG_01 || e.id == SAMSUNG_05
    Row(
        Modifier.width(36f.cw).height(16.4f.cw).cartao(cor, cheio = cheio, forcaTom = 1.2f).padding(horizontal = 2.4f.cw),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = if (e.id == SAMSUNG_03) Arrangement.Center else Arrangement.Start,
    ) {
        if (e.id != SAMSUNG_03) { Icone(Ic.Manometro, 5.8f, if (cheio) Color.White else clara, traco = 2.1f); EspH(1.2f) }
        Column(horizontalAlignment = if (e.id == SAMSUNG_03) Alignment.CenterHorizontally else Alignment.Start) {
            T(if (alta) "HP" else "LP", 3.4f, cor = if (cheio) Color.White else clara, alinhar = TextAlign.Start)
            TA(valorUnidade(LocalContexto.current.pressao(v), "psi", 0.6f), 5.9f, cor = Color.White, peso = FontWeight.Bold)
        }
    }
}
