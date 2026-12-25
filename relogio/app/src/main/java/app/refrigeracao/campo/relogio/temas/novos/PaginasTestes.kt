package app.refrigeracao.campo.relogio.temas.novos

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.Rodape
import app.refrigeracao.campo.relogio.temas.Sobreposta
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_01
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_03
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_05
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_01
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_02
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_03
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_04
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_05
import app.refrigeracao.campo.relogio.temas.comum.Arco
import app.refrigeracao.campo.relogio.temas.comum.BarraCrono
import app.refrigeracao.campo.relogio.temas.comum.Cabecalho
import app.refrigeracao.campo.relogio.temas.comum.Escala
import app.refrigeracao.campo.relogio.temas.comum.Esp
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
import app.refrigeracao.campo.relogio.temas.comum.TelaTema
import app.refrigeracao.campo.relogio.temas.comum.azulBotao
import app.refrigeracao.campo.relogio.temas.comum.cartao
import app.refrigeracao.campo.relogio.temas.comum.cinzaBotao
import app.refrigeracao.campo.relogio.temas.comum.eixoAuto
import app.refrigeracao.campo.relogio.temas.comum.laranjaBotao
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.comum.valorUnidade

// ================================================================ Estanqueidade

@Composable
fun EstanqueidadeNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val t = c.monitor.estanqueidade
    val rodando = t.cronometro.rodando
    val falta = t.semLeitura || t.estado == EstadoTeste.Inconclusivo
    val corSit = if (falta) e.cor.aviso else Color.White
    val restante = F.crono(t.restanteMs(c.agora) / 1000L)
    val decorrido = F.crono(t.cronometro.segundos(c.agora))
    val atual = t.atual()
    val (sit, nivel) = situacaoEstanq(c)
    val lado = if (t.canal.name == "LP") "LP" else "HP"
    val alternar = { t.alternar(c.agora); Unit }
    val zerar = { t.zerar() }
    TelaTema(topoCw = if (e.id == SAMSUNG_02 || e.id == SAMSUNG_03) 8f else topoPadrao) {
        when (e.id) {
            SAMSUNG_02 -> Cabecalho("Estanqueidade", marca = false, tituloCw = 4.8f, larguraCw = 62f)
            SAMSUNG_03 -> T("Estanqueidade", 5.5f, peso = FontWeight.Medium)
            else -> Cabecalho("Estanqueidade", voltar = e.id != GARMIN_01 && e.id != GARMIN_03, tituloCw = 5.3f)
        }
        if (falta && e.id == SAMSUNG_04) T(sit, 3.8f, cor = e.cor.aviso, peso = FontWeight.Bold)
        Esp(0.7f)
        when (e.id) {
            SAMSUNG_01 -> {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(1.7f.cw)) {
                    Row(Modifier.height(8.9f.cw).cartao().padding(horizontal = 2.4f.cw), verticalAlignment = Alignment.CenterVertically) {
                        Icone(Ic.Manometro, 5.5f, e.cor.baixaClara); EspH(1.4f)
                        Column {
                            T("Pressão de Teste", 2.4f, cor = e.cinzaTexto)
                            TA(valorUnidade(F.um(t.p0 ?: atual), "psi", 0.62f), 4.7f, peso = FontWeight.Bold)
                        }
                    }
                    Pilula(if (rodando && !t.semLeitura) "Em Teste" else sit, Color.White, lerp(Color.Black, if (falta) e.cor.aviso else e.cor.baixa, 0.55f), borda = if (falta) e.cor.aviso else e.cor.baixaClara, tamanhoCw = 3.5f, horizCw = 2.4f, modifier = Modifier.toque(alternar))
                }
                T(restante, 11.5f, Modifier.toque(alternar), peso = FontWeight.Bold)
                GraficoTeste(Modifier.width(76.2f.cw).height(20.4f.cw), 5)
                Esp(1.0f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Variação", "±" + F.um(t.delta()?.let { kotlin.math.abs(it) }), Modifier.width(31.2f.cw).height(10.8f.cw), unidade = "psi", valorCw = 4.7f, icone = Ic.Ondas, corIcone = e.cor.baixaClara)
                    CaixaValor("Estabilidade", (t.estabilidade()?.let { F.um(it) } ?: "--") + "%", Modifier.width(31.2f.cw).height(10.8f.cw), valorCw = 4.7f, icone = Ic.Escudo, corIcone = e.cor.baixaClara)
                }
            }
            SAMSUNG_02 -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Manometro, 9.6f, e.cor.baixaClara, traco = 1.8f); EspH(2.4f)
                    Column {
                        T("Teste de Vazamento", 3.1f)
                        T(restante, 8.4f, peso = FontWeight.Bold)
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.0f.cw)) {
                    BotaoIcone(if (rodando) Ic.Pausa else Ic.Play, azulBotao(e), 10.1f, aoTocar = alternar)
                    BotaoIcone(Ic.Parar, cinzaBotao, 10.1f, aoTocar = zerar)
                }
                Esp(0.7f)
                Row(Modifier.width(65.0f.cw)) {
                    T("Pressão (psi)", 3.1f)
                    androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
                    T(F.um(atual) + " psi", 2.6f)
                }
                GraficoTeste(Modifier.width(69.4f.cw).height(16.8f.cw), 5)
                Esp(0.7f)
                SeloEstado(sit, nivel, sub = deltaTexto(c), tamanhoCw = 3.6f)
            }
            SAMSUNG_03 -> {
                Row(verticalAlignment = Alignment.CenterVertically) { Icone(Ic.Escudo, 5.0f, e.cor.baixaClara); EspH(1.4f); T("Teste de Vazamento", 3.6f) }
                T(restante, 10.8f, Modifier.toque(alternar), peso = FontWeight.Medium)
                Esp(0.5f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.7f.cw)) {
                    CaixaValor("Pressão Atual", F.um(atual), Modifier.width(33.6f.cw).height(11.5f.cw), unidade = "psi", valorCw = 5.0f)
                    CaixaValor("Variação", F.sinal(t.delta()), Modifier.width(33.6f.cw).height(11.5f.cw), unidade = "psi", valorCw = 5.0f)
                }
                Esp(1.2f)
                SeloEstado(sit, nivel, tamanhoCw = 4.3f)
                Esp(1.2f)
                Row(horizontalArrangement = Arrangement.spacedBy(2.9f.cw)) {
                    BotaoPilula(if (rodando) Ic.Pausa else Ic.Play, azulBotao(e), 20.4f, 9.6f, aoTocar = alternar)
                    BotaoPilula(Ic.Parar, cinzaBotao, 18.0f, 9.6f, aoTocar = zerar)
                }
            }
            SAMSUNG_04 -> {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Manometro, 18.0f, e.cor.baixaClara, traco = 1.4f)
                    EspH(2.4f)
                    Column {
                        T("Pressão Atual", 3.1f)
                        TA(valorUnidade(F.um(atual), "psi", 0.62f), 6.0f, peso = FontWeight.Medium)
                        T("Variação (${t.duracaoMs / 60_000L} min)", 3.1f)
                        val d = t.delta()
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icone(if ((d ?: 0.0) < 0) Ic.SetaBaixo else Ic.Mais, 3.6f, e.cor.ok)
                            TA(valorUnidade(F.sinal(d), "psi", 0.62f), 5.5f, cor = e.cor.ok, peso = FontWeight.Medium)
                        }
                    }
                }
                GraficoTeste(Modifier.width(73.9f.cw).height(21.6f.cw), 5)
                Esp(0.7f)
                BarraCrono(restante, rodando, alternar, zerar, variante = Rodape.BarraCrono, larguraCw = 50.4f, tempoCw = 5.5f, mostrarParar = false)
            }
            SAMSUNG_05 -> {
                Row(Modifier.width(69.4f.cw).height(11.0f.cw).cartao(borda = e.cor.acento).padding(horizontal = 2.4f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Manometro, 5.5f, e.cor.acento); EspH(1.4f)
                    Column(Modifier.weight(1f)) {
                        T("Pressão de Teste", 2.9f)
                        TA(valorUnidade(F.um(t.p0 ?: atual), "psi", 0.62f), 4.7f, peso = FontWeight.Bold)
                    }
                    Box(Modifier.width(0.4f.cw).height(7.2f.cw).background(Color(0x55FFFFFF)))
                    Column(Modifier.padding(start = 2.9f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                        T("Meta", 2.9f)
                        T("${t.duracaoMs / 60_000L} min", 4.7f, peso = FontWeight.Bold, modifier = Modifier.toque { c.acoes.abrir(Sobreposta.AjustesTestes) })
                    }
                }
                Esp(0.5f)
                GraficoTeste(Modifier.width(73.9f.cw).height(19.2f.cw), 5)
                Esp(0.7f)
                Box(Modifier.width(57.6f.cw).height(10.8f.cw).background(lerp(Color.Black, corNivel(nivel, e), 0.14f), RoundedCornerShape(2.9f.cw)).border(1.dp, corNivel(nivel, e), RoundedCornerShape(2.9f.cw)), contentAlignment = Alignment.Center) {
                    SeloEstado(sit, nivel, sub = deltaTexto(c), tamanhoCw = 3.5f)
                }
                Esp(0.7f)
                BarraCrono(decorrido, rodando, alternar, zerar, variante = Rodape.PilulaLaranja, larguraCw = 45.6f, tempoCw = 4.8f)
            }
            GARMIN_01 -> {
                Row(verticalAlignment = Alignment.CenterVertically) { Icone(Ic.Escudo, 4.8f, e.cor.acento); EspH(1.4f); T("Teste de Estanqueidade", 3.6f) }
                T(restante, 10.3f, peso = FontWeight.Bold)
                Row(horizontalArrangement = Arrangement.spacedBy(2.4f.cw)) {
                    BotaoPilula(if (rodando) Ic.Pausa else Ic.Play, laranjaBotao(e), 19.2f, 7.9f, aoTocar = alternar)
                    BotaoPilula(Ic.Parar, cinzaBotao, 19.2f, 7.9f, borda = Color(0xFF888888), aoTocar = zerar)
                }
                Esp(1.2f)
                Box(Modifier.width(67.2f.cw).height(0.4f.cw).background(Color(0x44FFFFFF)))
                Esp(0.7f)
                Row(Modifier.width(65.0f.cw)) {
                    CaixaValor("Pressão Inicial", F.um(t.p0), Modifier.weight(1f), unidade = "psi", valorCw = 4.3f, comCartao = false)
                    CaixaValor("Pressão Atual", F.um(atual), Modifier.weight(1f), unidade = "psi", valorCw = 4.3f, comCartao = false)
                }
                Esp(0.5f)
                T("Variação", 3.1f, cor = e.cinzaTexto)
                T(deltaTexto(c).removePrefix("ΔP: "), 3.9f, peso = FontWeight.Medium)
                Esp(0.7f)
                Box(Modifier.width(36.0f.cw).height(7.7f.cw).background(lerp(Color.Black, corNivel(nivel, e), 0.35f), RoundedCornerShape(50)).border(1.dp, corNivel(nivel, e), RoundedCornerShape(50)), contentAlignment = Alignment.Center) {
                    SeloEstado(sit, nivel, tamanhoCw = 3.7f)
                }
            }
            GARMIN_03 -> {
                Row(Modifier.toque(alternar), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Cronometro, 8.4f, e.cor.acento, traco = 2.2f); EspH(1.9f)
                    Column {
                        T(restante, 8.4f, peso = FontWeight.Bold, italico = true)
                        T(if (rodando && !t.semLeitura) "Teste em andamento" else sit, 2.4f, cor = corSit)
                    }
                }
                Esp(0.7f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Pressão Inicial", F.um(t.p0), Modifier.width(33.6f.cw).height(10.1f.cw), unidade = "psi", valorCw = 4.3f)
                    CaixaValor("Pressão Atual", F.um(atual), Modifier.width(33.6f.cw).height(10.1f.cw), unidade = "psi", valorCw = 4.3f)
                }
                Esp(0.7f)
                Row(
                    Modifier.background(lerp(Color.Black, corNivel(nivel, e), 0.15f), RoundedCornerShape(50)).border(1.dp, corNivel(nivel, e), RoundedCornerShape(50)).padding(horizontal = 2.4f.cw, vertical = 0.4f.cw),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icone(icNivel(nivel), 3.6f, corNivel(nivel, e)); EspH(1.0f)
                    T("Variação ", 3.0f, cor = corNivel(nivel, e))
                    TA(valorUnidade(F.sinal(t.delta()), "psi", 0.62f), 3.4f, peso = FontWeight.Bold)
                }
                GraficoTeste(Modifier.width(67.2f.cw).height(18.0f.cw), 5, minutosX = true)
            }
            else -> { // GARMIN_05
                Row(Modifier.width(65.0f.cw).height(10.8f.cw).cartao().padding(horizontal = 2.4f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Manometro, 5.5f, e.cor.acento); EspH(1.2f)
                    Column(Modifier.weight(1f)) {
                        T("Pressão de Teste", 2.8f)
                        TA(valorUnidade(F.um(t.p0 ?: atual), "psi", 0.62f), 4.3f, peso = FontWeight.Medium)
                    }
                    Box(Modifier.width(0.4f.cw).height(7.2f.cw).background(Color(0x55FFFFFF)))
                    Column(Modifier.padding(start = 2.4f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                        T("Variação", 2.8f)
                        TA(valorUnidade(F.sinal(t.delta()), "psi", 0.62f), 3.6f, cor = e.cor.ok, peso = FontWeight.Bold)
                    }
                }
                Esp(0.7f)
                GraficoTeste(Modifier.width(69.4f.cw).height(18.0f.cw), 5, corLinha = e.cor.acento)
                Esp(1.2f)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        T(if (rodando && !t.semLeitura) "Teste em andamento" else sit, 2.6f, cor = corSit)
                        T(decorrido, 7.7f, peso = FontWeight.Bold)
                    }
                    EspH(2.9f)
                    BotaoIcone(if (rodando) Ic.Pausa else Ic.Play, androidx.compose.ui.graphics.SolidColor(Color.Black), 9.6f, borda = e.cor.acento, corIcone = e.cor.acento, aoTocar = alternar)
                }
            }
        }
    }
}

/**
 * Pressão do lado testado desde o início do ensaio (eixo X = tempo do teste). Antes de iniciar, mostra os
 * últimos minutos do histórico.
 */
@Composable
private fun GraficoTeste(modifier: Modifier, marcas: Int, minutosX: Boolean = false, corLinha: Color? = null) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val t = c.monitor.estanqueidade
    c.monitor.historico.versao
    val emTeste = t.estado != EstadoTeste.Pronto
    val dur = t.duracaoMs
    val inicio = if (emTeste) c.agora - t.cronometro.ms(c.agora) else c.agora - dur
    val serie = c.monitor.historico.serie(t.canal, inicio, inicio + dur)
    val y = eixoAuto(listOf(serie), 20f, marcas, "psi")
    val min = (dur / 60_000L).toInt()
    val rot = if (minutosX) List(4) { k -> "${k * min / 3}m" } else listOf("-${min} min", "-${min * 2 / 3} min", "-${min / 3} min", "Agora")
    Grafico(
        listOf(Linha(serie, corLinha ?: if (t.canal.name == "LP") e.cor.baixaClara else e.cor.alta, preencher = true, espessuraCw = 0.5f, corPonto = Color.White)),
        y, rot, dur, inicio + dur, modifier, brilho = e.neon + 0.3f, rotuloCw = 3f, margemEsquerdaCw = 7.4f,
        moldura = if (e.id == SAMSUNG_01) Color(0x33FFFFFF) else null,
    )
}

// ================================================================ Vacuômetro

@Composable
fun VacuometroNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val v = c.monitor.vacuo
    val micron = v.micron()
    val tempo = F.crono(v.tempoMostrado(c.agora))
    val rodando = v.cronometro.rodando
    val falta = v.semLeitura || v.estado == EstadoTeste.Inconclusivo
    val corSit = if (falta) e.cor.aviso else Color.White
    val alternar = { v.alternar(c.agora) }
    val zerar = { v.zerar() }
    val ajustes = { c.acoes.abrir(Sobreposta.AjustesTestes) }
    val meta = "Meta: ≤ ${F.milhar(v.meta.toLong())} microns"
    TelaTema(topoCw = if (e.id == SAMSUNG_02 || e.id == SAMSUNG_03) 8f else topoPadrao) {
        when (e.id) {
            SAMSUNG_02 -> Cabecalho("Vacuômetro", marca = false, voltar = true, tituloCw = 5.0f, larguraCw = 62f)
            SAMSUNG_03 -> T("Vacuômetro", 5.5f, peso = FontWeight.Medium)
            else -> Cabecalho("Vacuômetro", voltar = e.id != GARMIN_01 && e.id != GARMIN_03, tituloCw = 5.3f)
        }
        // Estes temas não têm lugar para a situação: ela aparece só quando falta leitura.
        if (falta && e.id !in listOf(SAMSUNG_01, SAMSUNG_03, GARMIN_01)) T(situacaoVacuo(c), 3.8f, cor = e.cor.aviso, peso = FontWeight.Bold)
        val tamanho = when (e.id) { SAMSUNG_01 -> 72f; SAMSUNG_03 -> 66f; SAMSUNG_02 -> 66f; SAMSUNG_04 -> 68f; GARMIN_01 -> 66f; else -> 64f }
        // Arcos de 220° (Samsung 01/03) deixam mais vão embaixo do que os mostradores de 270°.
        val corte = if (e.id == SAMSUNG_01 || e.id == SAMSUNG_03) 0.8f else 0.87f
        val kv = tamanho / 58f
        Box(Modifier.width(tamanho.cw).height((tamanho * corte).cw), contentAlignment = Alignment.TopCenter) {
        Box(Modifier.wrapContentHeight(Alignment.Top, unbounded = true).requiredSize(tamanho.cw).toque(ajustes), contentAlignment = Alignment.Center) {
            when (e.id) {
                SAMSUNG_01 -> Arco(Escala.marcas(5000.0, 2000.0, 1000.0, 500.0, 200.0, 100.0).fracao(micron), e.cor.baixa, e.cor.baixaClara, Color(0xFF1B2A44), Modifier.fillMaxSize(), inicio = 160f, varredura = 220f, espessuraCw = 5f, brilho = 0.7f, pontaRedonda = false)
                SAMSUNG_03 -> Arco(Escala(1000.0 to 0f, 0.0 to 1f).fracao(micron), e.cor.baixa, Color(0xFF8FD3FF), Color(0xFF2A2E37), Modifier.fillMaxSize(), inicio = 160f, varredura = 220f, espessuraCw = 4.4f, brilho = 0.5f)
                SAMSUNG_02 -> Manometro(Escala.linear(0.0, 3000.0).fracao(micron), e.cor.baixa, e.cor.baixaClara, Color(0xFF1E2D48), listOf(0f to "0", 1f / 6 to "500", 2f / 6 to "1.000", 3f / 6 to "1.500", 4f / 6 to "2.000", 5f / 6 to "2.500", 1f to "3.000"), Modifier.fillMaxSize(), espessuraCw = 2.6f, rotuloCw = 2.8f, rotuloRaio = 0.72f, menores = 4, brilho = 0.6f)
                SAMSUNG_04 -> Manometro(Escala.marcas(5000.0, 2000.0, 1000.0, 500.0, 200.0, 100.0, 50.0).fracao(micron), e.cor.baixa, e.cor.baixaClara, Color(0xFF14284A), listOf(0f to "5.000", 1f / 6 to "2.000", 2f / 6 to "1.000", 3f / 6 to "500", 4f / 6 to "200", 5f / 6 to "100", 1f to "50"), Modifier.fillMaxSize(), espessuraCw = 3.2f, rotuloCw = 2.6f, rotuloRaio = 0.7f, menores = 3, brilho = 0.9f)
                SAMSUNG_05 -> Manometro(Escala.marcas(0.0, 250.0, 1000.0, 1500.0, 2000.0).fracao(micron), e.cor.baixa, e.cor.baixaClara, Color(0xFF2A2D33), listOf(0f to "0", 0.25f to "250", 0.5f to "1.000", 0.75f to "1.500", 1f to "2.000"), Modifier.fillMaxSize(), espessuraCw = 2.4f, rotuloCw = 2.8f, rotuloRaio = 0.7f, menores = 4)
                GARMIN_01 -> Manometro(Escala.marcas(0.0, 500.0, 1500.0, 2000.0, 3000.0, 4000.0, 5000.0, 6000.0).fracao(micron), e.cor.acento, e.cor.acento, Color.Transparent, listOf(0f to "0", 1f / 7 to "500", 2f / 7 to "1500", 3f / 7 to "2000", 4f / 7 to "3000", 5f / 7 to "4000", 6f / 7 to "5000", 1f to "6000"), Modifier.fillMaxSize(), espessuraCw = 0.6f, rotuloCw = 2.6f, rotuloRaio = 0.72f, menores = 4, ponteiro = e.cor.acento, preencher = false, corMarcas = Color.White, ponteiroInicio = 0.55f)
                GARMIN_03 -> Manometro(Escala.marcas(0.0, 500.0, 1000.0, 2000.0, 5000.0, 10000.0).fracao(micron), e.cor.acento, Color(0xFFFFB36B), Color(0xFF3A3D44), listOf(0f to "0", 0.2f to "500", 0.4f to "1.000", 0.6f to "2.000", 0.8f to "5.000", 1f to "10.000"), Modifier.fillMaxSize(), espessuraCw = 3.6f, rotuloCw = 2.6f, rotuloRaio = 0.68f, menores = 3, brilho = 0.5f)
                else -> Manometro(Escala.linear(0.0, 1500.0).fracao(micron), e.cor.acento, Color(0xFFFFB36B), Color(0xFF3A3D44), listOf(0f to "0", 1f / 6 to "250", 2f / 6 to "500", 3f / 6 to "750", 4f / 6 to "1.000", 5f / 6 to "1.250", 1f to "1.500"), Modifier.fillMaxSize(), espessuraCw = 1.6f, rotuloCw = 2.6f, rotuloRaio = 0.7f, menores = 4, ponteiro = Color.White, brilho = 0.4f, ponteiroInicio = 0.55f)
            }
            Column(Modifier.padding(top = (tamanho * 0.08f).cw), horizontalAlignment = Alignment.CenterHorizontally) {
                when (e.id) {
                    SAMSUNG_01 -> { Icone(Ic.Vacuo, 6.0f * kv, Color.White, traco = 1.6f); T("Vácuo", 4.1f * kv) }
                    SAMSUNG_02 -> Icone(Ic.Manometro, 5.5f * kv, e.cor.baixaClara)
                    GARMIN_03 -> Icone(Ic.Vacuo, 5.5f * kv, e.cor.acento)
                    SAMSUNG_04, SAMSUNG_05, GARMIN_05 -> T("Vácuo", 3.8f * kv)
                    else -> {}
                }
                T(F.inteiro(micron), (if (e.id == SAMSUNG_03) 10f else 8.6f) * kv, peso = FontWeight.Bold, italico = e.italico)
                when (e.id) {
                    SAMSUNG_05 -> Pilula("microns", e.cor.acento, Color.Transparent, tamanhoCw = 3.6f * kv, horizCw = 0f)
                    SAMSUNG_02, SAMSUNG_03, GARMIN_01, GARMIN_03 -> T("micron", 4.1f * kv, cor = e.cinzaTexto)
                    else -> T("microns", 4.1f * kv, cor = e.cinzaTexto)
                }
                if (e.id in listOf(SAMSUNG_05, GARMIN_03, GARMIN_05)) T(meta, 2.9f, Modifier.padding(top = 0.7f.cw))
            }
            // rótulos das pontas no Samsung 01/03
            if (e.id == SAMSUNG_01 || e.id == SAMSUNG_03) Row(Modifier.align(Alignment.BottomCenter).width((tamanho - 4f).cw).padding(bottom = (tamanho * 0.17f).cw)) {
                T(if (e.id == SAMSUNG_01) "5.000" else "1.000", 2.4f)
                androidx.compose.foundation.layout.Spacer(Modifier.weight(1f))
                T(if (e.id == SAMSUNG_01) "100" else "0", 2.4f)
            }
        }
        }
        Box(Modifier.padding(top = 0.0f.cw)) {
            when (e.id) {
                SAMSUNG_01 -> BarraCrono(tempo, rodando, alternar, zerar, legenda = situacaoVacuo(c).replace("Em evacuação", "Evacuação"), corLegenda = if (falta) e.cor.aviso else null, variante = Rodape.BarraCrono, larguraCw = 52.8f, tempoCw = 4.8f)
                SAMSUNG_02 -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(Modifier.border(1.dp, e.cor.baixaClara, RoundedCornerShape(50)).padding(horizontal = 2.9f.cw, vertical = 0.5f.cw), verticalAlignment = Alignment.CenterVertically) {
                        Icone(Ic.Cronometro, 3.8f, Color.White); EspH(1.2f); T(tempo, 4.6f, peso = FontWeight.Medium)
                    }
                    Esp(1.2f)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.8f.cw)) {
                        BotaoIcone(if (rodando) Ic.Pausa else Ic.Play, azulBotao(e), 9.6f, aoTocar = alternar)
                        BotaoIcone(Ic.Parar, cinzaBotao, 9.6f, aoTocar = zerar)
                    }
                }
                SAMSUNG_03 -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.BarraCrono, larguraCw = 52.8f, tempoCw = 5.0f)
                    T(situacaoVacuo(c), 3.4f, Modifier.padding(top = 0.7f.cw), cor = corSit)
                }
                SAMSUNG_04 -> BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.BarraCrono, larguraCw = 48.0f, tempoCw = 5.3f, mostrarParar = false)
                SAMSUNG_05 -> BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.PilulaLaranja, larguraCw = 45.6f, tempoCw = 4.8f)
                GARMIN_01 -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(
                        Modifier.width(50.4f.cw).height(8.4f.cw).background(Color(0xFF111111), RoundedCornerShape(50)).border(1.dp, Color(0xFF555555), RoundedCornerShape(50)).padding(horizontal = 0.7f.cw),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        BotaoIcone(Ic.Pausa, cinzaBotao, 6.7f, aoTocar = alternar)
                        T(tempo, 4.6f, Modifier.weight(1f), peso = FontWeight.Medium)
                        BotaoIcone(if (rodando) Ic.Pausa else Ic.Play, laranjaBotao(e), 6.7f, aoTocar = alternar)
                        EspH(0.7f)
                        BotaoIcone(Ic.Parar, androidx.compose.ui.graphics.SolidColor(Color(0xFF2B2D31)), 6.7f, aoTocar = zerar)
                    }
                    Esp(0.7f)
                    Row(Modifier.border(1.dp, e.cor.acento, RoundedCornerShape(50)).padding(horizontal = 2.4f.cw, vertical = 0.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                        Icone(Ic.Vacuo, 3.1f, e.cor.acento); EspH(0.7f); T(situacaoVacuo(c), 3.0f, cor = corSit)
                    }
                }
                GARMIN_03 -> BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.ContornoLaranja, larguraCw = 40.8f, tempoCw = 5.3f)
                else -> Row(verticalAlignment = Alignment.CenterVertically) {
                    BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.ContornoLaranja, larguraCw = 36.0f, tempoCw = 4.8f)
                    EspH(1.7f)
                    BotaoIcone(if (rodando) Ic.Pausa else Ic.Play, androidx.compose.ui.graphics.SolidColor(Color.Black), 8.4f, borda = e.cor.acento, corIcone = e.cor.acento, aoTocar = alternar)
                }
            }
        }
    }
}

// ================================================================ Elevação (teste de subida do vácuo com a bomba isolada)

@Composable
fun ElevacaoNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val el = c.monitor.elevacao
    val d = el.delta()
    val taxa = el.taxa(c.agora)
    val sit = situacaoElevacao(c).first
    val tempo = F.crono(el.cronometro.segundos(c.agora))
    val rodando = el.cronometro.rodando
    val falta = el.semLeitura || el.estado == EstadoTeste.Inconclusivo
    val corSit = if (falta) e.cor.aviso else Color.White
    val alternar = { alternarElevacao(c) }
    val zerar = { zerarElevacao(c) }
    val deltaTxt = if (d == null) "--" else F.sinal(d).substringBefore(',')
    val pct = if (d != null && (el.inicial ?: 0.0) > 0) " (${F.sinal(d / el.inicial!! * 100.0)}%)" else ""
    val taxaTxt = if (taxa == null) "--" else F.sinal(taxa)
    val limite = "${F.milhar(el.limite.toLong())} µ"
    val inicial = F.inteiro(el.inicial)
    val atual = F.inteiro(el.atual())
    TelaTema(topoCw = if (e.id == SAMSUNG_02 || e.id == SAMSUNG_03) 8f else topoPadrao) {
        when (e.id) {
            SAMSUNG_02 -> Cabecalho("Elevação", marca = false, tituloCw = 5.0f, larguraCw = 62f)
            SAMSUNG_03 -> T("Elevação", 5.5f, peso = FontWeight.Medium)
            else -> Cabecalho("Elevação", voltar = e.id != GARMIN_01 && e.id != GARMIN_03, tituloCw = 5.3f)
        }
        if (falta && e.id in listOf(SAMSUNG_03, GARMIN_01, GARMIN_05)) T(sit, 3.8f, cor = e.cor.aviso, peso = FontWeight.Bold)
        Esp(0.7f)
        when (e.id) {
            SAMSUNG_01 -> {
                Row(Modifier.width(52.8f.cw).height(12.0f.cw).cartao().toque(alternar).padding(horizontal = 2.9f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Montanha, 10.8f, Color.White, traco = 1.4f); EspH(2.4f)
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        T("Elevação", 3.1f, cor = e.cinzaTexto)
                        TA(valorUnidade(deltaTxt, "µ", 0.7f), 6.5f, peso = FontWeight.Bold)
                    }
                }
                Esp(1.2f)
                Column(Modifier.width(73.9f.cw).cartao().padding(1.9f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(Modifier.padding(horizontal = 1.2f.cw), verticalAlignment = Alignment.CenterVertically) {
                        T("Teste com bomba isolada", 3.6f, Modifier.weight(1f), alinhar = androidx.compose.ui.text.style.TextAlign.Start)
                        Box(Modifier.toque { c.acoes.abrir(Sobreposta.AjustesTestes) }) { Icone(Ic.Info, 4.1f, Color.White) }
                    }
                    Esp(1.2f)
                    Row(horizontalArrangement = Arrangement.spacedBy(1.2f.cw)) {
                        CaixaValor("Inicial", inicial, Modifier.width(36.0f.cw).height(14.4f.cw), unidade = "µ", valorCw = 5.3f, icone = Ic.Vacuo, corIcone = e.cor.baixaClara, sub = "isolado", tom = e.cor.baixa)
                        CaixaValor("Atual", atual, Modifier.width(36.0f.cw).height(14.4f.cw), unidade = "µ", valorCw = 5.3f, icone = Ic.Termometro, corIcone = e.cor.altaClara, sub = taxaTxt + " µ/min", tom = e.cor.alta)
                    }
                }
                Esp(1.0f)
                BarraCrono(tempo, rodando, alternar, zerar, legenda = sit, corLegenda = if (falta) e.cor.aviso else null, variante = Rodape.BarraCrono, larguraCw = 48.0f, tempoCw = 4.6f)
            }
            SAMSUNG_02 -> {
                Icone(Ic.Montanha, 10.8f, Color.White, traco = 1.5f)
                T("Elevação do vácuo", 3.8f)
                Esp(0.7f)
                Box(Modifier.width(48.0f.cw).height(10.3f.cw).cartao().toque(alternar), contentAlignment = Alignment.Center) {
                    TA(valorUnidade(deltaTxt, "µ", 0.7f), 7.2f, peso = FontWeight.Bold)
                }
                Esp(1.2f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.7f.cw)) {
                    CaixaValor("Taxa", taxaTxt, Modifier.width(36.0f.cw).height(10.8f.cw), unidade = "µ/min", valorCw = 4.6f, icone = Ic.Manometro, corIcone = e.cor.baixaClara)
                    CaixaValor("Inicial", inicial, Modifier.width(36.0f.cw).height(10.8f.cw), unidade = "µ", valorCw = 4.6f, icone = Ic.SetaBaixo, corIcone = e.cor.alta)
                }
                Esp(1.2f)
                Row(Modifier.width(55.2f.cw).height(11.5f.cw).cartao(e.cor.baixa, forcaTom = 0.8f).toque(alternar), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                    Icone(if (rodando) Ic.Pausa else Ic.Play, 4.3f, e.cor.baixaClara); EspH(1.7f)
                    Column(horizontalAlignment = Alignment.CenterHorizontally) { T(sit, 3.2f, cor = corSit); T(tempo, 5.0f, peso = FontWeight.Bold) }
                }
            }
            SAMSUNG_03 -> {
                Row(Modifier.toque(alternar), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Montanha, 8.9f, e.cor.baixaClara, traco = 1.5f); EspH(1.9f)
                    TA(valorUnidade(deltaTxt, "µ", 0.6f), 10.8f, peso = FontWeight.Medium)
                }
                T("Elevação do vácuo", 3.8f)
                T("Taxa $taxaTxt µ/min", 3.8f)
                Esp(1.7f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Inicial", inicial, Modifier.width(28.8f.cw).height(12.5f.cw), unidade = "µ", tom = e.cor.baixa, valorCw = 5.0f)
                    CaixaValor("Atual", atual, Modifier.width(28.8f.cw).height(12.5f.cw), unidade = "µ", tom = e.cor.alta, valorCw = 5.0f)
                }
                Esp(1.4f)
                BarraCrono(tempo, rodando, alternar, zerar, variante = Rodape.BarraCrono, larguraCw = 48.0f, tempoCw = 4.6f)
            }
            SAMSUNG_04 -> {
                Icone(Ic.Montanha, 9.6f, e.cor.baixaClara, traco = 1.6f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Elevação", deltaTxt, Modifier.width(36.0f.cw).height(12.5f.cw).toque(alternar), unidade = "µ", tom = e.cor.baixa, cheio = true, valorCw = 5.8f)
                    CaixaValor("Taxa", taxaTxt, Modifier.width(36.0f.cw).height(12.5f.cw), unidade = "µ/min", tom = e.cor.alta, cheio = true, valorCw = 5.8f)
                }
                Esp(1.2f)
                Column(Modifier.width(69.4f.cw).cartao().padding(horizontal = 2.9f.cw, vertical = 1.2f.cw), verticalArrangement = Arrangement.spacedBy(1.0f.cw)) {
                    LinhaInfo(Ic.Floco, "Vácuo inicial (isolado)", "$inicial µ", e.cor.baixaClara)
                    LinhaInfo(Ic.Ventoinha, "Vácuo atual", "$atual µ", e.cor.altaClara)
                    LinhaInfo(Ic.Balanca, "Limite de subida", limite, Color.White)
                }
                Esp(0.7f)
                Row(Modifier.toque(alternar), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Info, 3.8f, Color.White); EspH(1.2f); T("$sit · $tempo", 3.4f, cor = corSit)
                }
            }
            SAMSUNG_05 -> {
                Row(Modifier.width(71.7f.cw).height(12.0f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Montanha, 7.7f, e.cor.acento, traco = 1.6f); EspH(1.4f)
                    Column(Modifier.weight(1f)) { T("Elevação", 3.0f); TA(valorUnidade(deltaTxt, "µ", 0.62f), 5.5f, peso = FontWeight.Bold) }
                    Box(Modifier.width(0.4f.cw).height(9.6f.cw).background(Color(0x55FFFFFF)))
                    Column(Modifier.padding(start = 2.4f.cw)) { T("Taxa de subida", 3.0f); T("$taxaTxt µ/min", 4.8f, peso = FontWeight.Bold) }
                }
                Esp(1.2f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Inicial", inicial, Modifier.width(33.6f.cw).height(12.0f.cw), unidade = "µ", tom = e.cor.baixa, valorCw = 5.3f, icone = Ic.Termometro, corIcone = e.cor.baixaClara)
                    CaixaValor("Atual", atual, Modifier.width(33.6f.cw).height(12.0f.cw), unidade = "µ", tom = e.cor.alta, valorCw = 5.3f, icone = Ic.Termometro, corIcone = e.cor.altaClara)
                }
                Esp(1.4f)
                Row(Modifier.border(1.dp, e.cor.acento, RoundedCornerShape(2.4f.cw)).padding(horizontal = 3.1f.cw, vertical = 1.0f.cw).toque(alternar), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Info, 3.8f, e.cor.acento); EspH(1.4f); T("$sit | $tempo", 3.6f, cor = corSit)
                }
            }
            GARMIN_01 -> {
                Icone(Ic.Montanha, 10.8f, Color.White, traco = 1.5f)
                T("Elevação", 3.6f)
                TA(valorUnidade(deltaTxt, "µ", 0.7f), 8.4f, Modifier.toque(alternar), peso = FontWeight.Bold)
                Box(Modifier.width(65.0f.cw).height(0.4f.cw).background(Color(0x44FFFFFF)))
                Esp(0.7f)
                T("Taxa de subida", 3.6f)
                T("$taxaTxt µ/min$pct", 5.3f, cor = e.cor.acento, peso = FontWeight.Bold)
                Esp(0.7f)
                Row(Modifier.width(56.0f.cw)) {
                    CaixaValor("Inicial", inicial, Modifier.weight(1f), unidade = "µ", comCartao = false, valorCw = 4.6f)
                    CaixaValor("Atual", atual, Modifier.weight(1f), unidade = "µ", comCartao = false, valorCw = 4.6f)
                }
                Esp(0.5f)
                Row(Modifier.toque(alternar), verticalAlignment = Alignment.CenterVertically) { Icone(if (rodando) Ic.Pausa else Ic.Play, 3.6f, e.cor.acento); EspH(1.2f); T(tempo, 3.8f) }
            }
            GARMIN_03 -> {
                Icone(Ic.Montanha, 9.6f, Color.White, traco = 1.6f)
                T("Elevação (isolado)", 3.6f)
                TA(valorUnidade(deltaTxt, "µ", 0.7f), 8.4f, Modifier.toque(alternar), peso = FontWeight.Bold, italico = true)
                Esp(0.7f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.9f.cw)) {
                    CaixaValor("Taxa de subida", "$taxaTxt µ/min", Modifier.width(34.8f.cw).height(10.8f.cw), valorCw = 4.6f)
                    CaixaValor("Limite", limite, Modifier.width(31.2f.cw).height(10.8f.cw), valorCw = 4.6f)
                }
                Esp(1.2f)
                Row(Modifier.toque(alternar), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Info, 4.3f, e.cor.acento); EspH(1.4f)
                    Column { T("$sit · $tempo", 3.5f, cor = corSit, alinhar = androidx.compose.ui.text.style.TextAlign.Start); T("Bomba isolada do sistema.", 3.5f, alinhar = androidx.compose.ui.text.style.TextAlign.Start) }
                }
            }
            else -> { // GARMIN_05
                Row(Modifier.width(62.7f.cw).height(10.8f.cw).cartao().toque(alternar).padding(horizontal = 2.4f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Montanha, 7.7f, e.cor.acento, traco = 1.6f); EspH(1.9f)
                    Column { T("Elevação", 2.9f); TA(valorUnidade(deltaTxt, "µ", 0.62f), 5.5f, peso = FontWeight.Bold) }
                }
                Esp(1.0f)
                Row(Modifier.width(62.7f.cw).height(10.8f.cw).cartao().padding(horizontal = 2.4f.cw), verticalAlignment = Alignment.CenterVertically) {
                    Icone(Ic.Engrenagem, 7.2f, e.cor.acento, traco = 1.8f); EspH(1.9f)
                    Column { T("Taxa de subida", 2.9f); T("$taxaTxt µ/min$pct", 4.6f, peso = FontWeight.Bold) }
                }
                Esp(0.7f)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.width(9.6f.cw).height(0.4f.cw).background(e.cor.acento)); EspH(1.2f)
                    T("Teste de elevação · $tempo", 3.0f); EspH(1.2f)
                    Box(Modifier.width(9.6f.cw).height(0.4f.cw).background(e.cor.acento))
                }
                Esp(0.7f)
                Row(horizontalArrangement = Arrangement.spacedBy(1.7f.cw)) {
                    CaixaValor("Inicial", inicial, Modifier.width(31.2f.cw).height(10.8f.cw), unidade = "µ", tom = e.cor.baixa, valorCw = 4.8f)
                    CaixaValor("Atual", atual, Modifier.width(31.2f.cw).height(10.8f.cw), unidade = "µ", tom = e.cor.alta, valorCw = 4.8f)
                }
            }
        }
    }
}

@Composable
private fun LinhaInfo(ic: Ic, rotulo: String, valor: String, cor: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icone(ic, 3.8f, cor); EspH(1.7f)
        T(rotulo, 3.1f, Modifier.weight(1f), alinhar = androidx.compose.ui.text.style.TextAlign.Start)
        T(valor, 3.5f, peso = FontWeight.Medium)
    }
}

