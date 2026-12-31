package app.refrigeracao.campo.relogio.temas.novos

import app.refrigeracao.campo.relogio.temas.comum.SemSinal
import app.refrigeracao.campo.relogio.temas.comum.AVISOS_DESLIGADOS
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.LocalEstilo
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.Sobreposta
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_01
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_03
import app.refrigeracao.campo.relogio.temas.TemaId.GARMIN_05
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_01
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_02
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_03
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_04
import app.refrigeracao.campo.relogio.temas.TemaId.SAMSUNG_05
import app.refrigeracao.campo.relogio.temas.comum.Cabecalho
import app.refrigeracao.campo.relogio.temas.comum.CartaoPressao
import app.refrigeracao.campo.relogio.temas.comum.Esp
import app.refrigeracao.campo.relogio.temas.comum.EspH
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Interruptor
import app.refrigeracao.campo.relogio.temas.comum.Marca
import app.refrigeracao.campo.relogio.temas.comum.Pilula
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.cabeNaTela
import app.refrigeracao.campo.relogio.temas.comum.TA
import app.refrigeracao.campo.relogio.temas.comum.TelaTema
import app.refrigeracao.campo.relogio.temas.comum.cartao
import app.refrigeracao.campo.relogio.temas.comum.fracaoPressao
import app.refrigeracao.campo.relogio.temas.comum.iconeDe
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.comum.valorUnidade

// ================================================================ Alertas

@Composable
fun AlertasNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val al = c.monitor.alertas
    val n = al.contagem
    TelaTema(topoCw = if (e.id == SAMSUNG_02 || e.id == SAMSUNG_03) 8f else topoPadrao) {
        when (e.id) {
            SAMSUNG_01 -> Box(contentAlignment = Alignment.BottomCenter) {
                Cabecalho("Alertas")
                if (n > 0) Box(Modifier.offset(x = 15.6f.cw, y = (-0.4f).cw).size(6.4f.cw).background(e.cor.perigo, CircleShape), contentAlignment = Alignment.Center) {
                    T("$n", 3.4f, peso = FontWeight.Bold)
                }
            }
            SAMSUNG_02 -> Cabecalho("Alertas", marca = false, iconeTitulo = Ic.Sino, tituloCw = 5.0f, larguraCw = 62f)
            SAMSUNG_03 -> Row(verticalAlignment = Alignment.CenterVertically) { Icone(Ic.Sino, 5.8f, e.cor.baixaClara); EspH(1.7f); T("Alertas", 5.5f, peso = FontWeight.Medium) }
            else -> Cabecalho("Alertas", voltar = e.id != GARMIN_01 && e.id != GARMIN_03, tituloCw = 5.3f)
        }
        if (!c.avisosLigados) T(AVISOS_DESLIGADOS, 3.6f, cor = e.cor.aviso, peso = FontWeight.Bold)
        Esp(1.0f)
        val eventos = al.eventos.take(3)
        val estavel = al.ativas.isEmpty()
        val linhas: List<Evento?> = if (eventos.size < 3 && estavel) eventos + null else eventos
        val relogio = e.id in listOf(SAMSUNG_04, GARMIN_03, GARMIN_05)
        Column(verticalArrangement = Arrangement.spacedBy((if (e.laranja) 0.8f else 1.2f).cw), horizontalAlignment = Alignment.CenterHorizontally) {
            linhas.forEachIndexed { i, ev ->
                val largura = listOf(66f, 80f, 76f)[i]
                CartaoAlerta(ev, largura, if (e.id == SAMSUNG_01 || e.id == SAMSUNG_02) 14.4f else 13.6f, relogio, primeiro = i == 0)
            }
            if (linhas.isEmpty()) T("Nenhum alerta", 4.1f, cor = e.cinzaTexto)
        }
        Esp(1.2f)
        if (al.eventos.isNotEmpty()) Box(
            Modifier.toque { al.limpar() }
                .then(if (e.id == SAMSUNG_02) Modifier.width(33.6f.cw).height(8.2f.cw).cartao() else Modifier.padding(horizontal = 3.6f.cw, vertical = 0.7f.cw)),
            contentAlignment = Alignment.Center,
        ) { T(if (e.id == SAMSUNG_02) "Limpar tudo" else "Limpar", if (e.id == SAMSUNG_02) 3.2f else 2.8f, cor = if (e.id == SAMSUNG_02) Color.White else e.cinzaTexto) }
    }
}

/** Um alerta (ou "Sistema estável" quando [ev] é nulo). */
@Composable
private fun CartaoAlerta(ev: Evento?, larguraCw: Float, alturaCw: Float, relogio: Boolean, primeiro: Boolean) {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val nivel = ev?.nivel ?: Nivel.Ok
    val cor = corNivel(nivel, e)
    val tingido = primeiro && nivel == Nivel.Perigo && e.id in listOf(SAMSUNG_01, SAMSUNG_04, SAMSUNG_05, GARMIN_01, GARMIN_03)
    val titulo = ev?.titulo ?: "Sistema estável"
    val detalhe = when {
        ev == null -> "Sem anomalias"
        ev.valor != null && ev.limite != null -> "${ev.valor} (limite: ${ev.limite})"
        ev.valor != null -> ev.valor
        else -> ev.detalhe
    }
    Row(
        Modifier.width(larguraCw.cw).height(alturaCw.cw)
            .then(if (tingido) Modifier.cartao(e.cor.perigo, forcaTom = 0.9f) else Modifier.cartao())
            .toque { c.acoes.abrir(Sobreposta.Limites) }
            .padding(start = 2.6f.cw, end = 2.2f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icone(icNivel(nivel), 7f, cor, preenchido = nivel != Nivel.Info || e.id == SAMSUNG_01, contraste = if (nivel == Nivel.Aviso) Color.Black else Color.White)
        EspH(2.2f)
        Column(Modifier.weight(1f)) {
            T(titulo, 3.9f, peso = FontWeight.Medium, alinhar = TextAlign.Start)
            T(detalhe, 3.2f, cor = Color(0xFFD5DAE2), alinhar = TextAlign.Start)
        }
        if (ev != null) Column(horizontalAlignment = Alignment.End) {
            T(quando(ev, c, relogio, prefixoHa = e.id == SAMSUNG_01), 2.9f, cor = Color(0xFFD5DAE2))
        }
        if (e.id == SAMSUNG_01 || e.id == SAMSUNG_02) { EspH(1.0f); Icone(Ic.Seta, 3.1f, Color.White, traco = 2.4f) }
    }
}

// ================================================================ Sistema

@Composable
fun SistemaNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val aj = c.monitor.ajustes
    val rolagem = rememberScrollState()
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        app.refrigeracao.campo.relogio.temas.comum.ColunaRolavel(rolagem, Modifier.padding(top = (if (e.id == SAMSUNG_02 || e.id == SAMSUNG_03) 8f else topoPadrao).cw, bottom = 26.4f.cw)) {
            when (e.id) {
                SAMSUNG_02 -> Cabecalho("Sistema", marca = false, iconeTitulo = Ic.Engrenagem, tituloCw = 5.0f, larguraCw = 62f)
                SAMSUNG_03 -> Row(verticalAlignment = Alignment.CenterVertically) { Icone(Ic.Engrenagem, 5.8f, e.cor.baixaClara); EspH(1.7f); T("Sistema", 5.5f, peso = FontWeight.Medium) }
                GARMIN_03 -> Cabecalho("Sistema", voltar = false, iconeTitulo = Ic.Engrenagem, tituloCw = 5.3f)
                else -> Cabecalho("Sistema", voltar = e.id != GARMIN_01, tituloCw = 5.3f)
            }
            Esp(1.2f)
            val h = if (e.id == SAMSUNG_05 || e.id == GARMIN_05) 11.4f else 10.6f
            val vao = if (e.id == GARMIN_01 || e.id == GARMIN_03) 0.5f else 0.9f
            val corIcone = if (e.laranja) e.cor.acento else if (e.id == SAMSUNG_04) e.cor.baixaClara else Color.White
            val larguras = listOf(72f, 84f, 86f, 86f, 84f, 78f, 78f, 78f, 78f, 78f)
            var i = 0
            @Composable fun w() = Modifier.width(larguras[(i++).coerceAtMost(larguras.lastIndex)].cw)
            Linha(w(), Ic.Floco, "Refrigerante", c.fluido, h, corIcone, sub = e.id == SAMSUNG_05 || e.id == GARMIN_05) { c.acoes.abrir(Sobreposta.Fluido) }
            Esp(vao)
            Linha(w(), Ic.Paleta, "Tema", TemaId.de(aj.tema).nome, h, corIcone, sub = e.id == SAMSUNG_05 || e.id == GARMIN_05) { c.acoes.abrir(Sobreposta.Temas) }
            Esp(vao)
            Linha(w(), Ic.Documento, "Tamanho do texto", app.refrigeracao.campo.relogio.tema.NOMES_NIVEL_TEXTO[aj.tamanhoTexto.coerceIn(0, 2)], h, corIcone, sub = e.id == SAMSUNG_05 || e.id == GARMIN_05) { aj.tamanhoTexto = (aj.tamanhoTexto + 1) % 3 }
            Esp(vao)
            Linha(w(), Ic.Manometro, "Casa decimal", null, h, corIcone, ligado = aj.casaDecimal, aoMudar = { aj.casaDecimal = it })
            Esp(vao)
            Linha(w(), Ic.Sino, "Alertas", null, h, corIcone, ligado = aj.alertasAtivos, aoMudar = { aj.alertasAtivos = it })
            Esp(vao)
            Linha(w(), Ic.Deslizadores, "Limites de alerta", null, h, corIcone) { c.acoes.abrir(Sobreposta.Limites) }
            Esp(vao)
            Linha(w(), Ic.Documento, "Registro de dados", null, h, corIcone, ligado = aj.registro, aoMudar = { aj.registro = it })
            Esp(vao)
            Linha(w(), Ic.Raio, "Economia de energia", null, h, corIcone, ligado = aj.economia, aoMudar = { aj.economia = it })
            Esp(vao)
            Linha(w(), Ic.Vacuo, "Vácuo e testes", null, h, corIcone) { c.acoes.abrir(Sobreposta.AjustesTestes) }
            Esp(vao)
            Linha(w(), Ic.Paleta, "Alto contraste", null, h, corIcone, ligado = aj.altoContraste, aoMudar = { aj.altoContraste = it })
            Esp(vao)
            Linha(w(), Ic.Info, "Sobre o app", "v" + BuildConfig.VERSION_NAME, h, corIcone, sub = e.id == SAMSUNG_05 || e.id == GARMIN_05) { c.acoes.abrirAtualizacao() }
        }
        // Esmaece embaixo, como as listas do Wear OS, para nada aparecer cortado pela borda redonda.
        Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(14f.cw).background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.9f), Color.Black))))
        if (rolagem.value > 0) Box(Modifier.align(Alignment.TopCenter).fillMaxWidth().height(16f.cw).background(Brush.verticalGradient(listOf(Color.Black, Color.Black.copy(alpha = 0.9f), Color.Transparent))))
    }
}

@Composable
private fun Linha(
    modifier: Modifier,
    ic: Ic,
    rotulo: String,
    valor: String?,
    alturaCw: Float,
    corIcone: Color,
    sub: Boolean = false,
    ligado: Boolean? = null,
    aoMudar: (Boolean) -> Unit = {},
    aoTocar: () -> Unit = {},
) {
    val e = LocalEstilo.current
    val semCartao = e.id == GARMIN_01
    Row(
        modifier.height(alturaCw.cw).cabeNaTela()
            .then(if (semCartao) Modifier.background(Color(0xFF15171A), RoundedCornerShape(1.9f.cw)) else Modifier.cartao())
            .toque { if (ligado != null) aoMudar(!ligado) else aoTocar() }
            .padding(horizontal = 3.1f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icone(ic, 5.8f, corIcone, traco = 1.8f)
        EspH(2.4f)
        if (sub && valor != null) Column(Modifier.weight(1f)) {
            T(rotulo, 4.1f, alinhar = TextAlign.Start)
            T(valor, 3.3f, cor = e.cinzaTexto, alinhar = TextAlign.Start)
        } else {
            T(rotulo, 4.1f, Modifier.weight(1f), alinhar = TextAlign.Start)
            if (valor != null) { T(valor, 3.8f, cor = Color.White); EspH(1.2f) }
        }
        if (ligado != null) Interruptor(ligado, cor = if (e.laranja) e.cor.acento else e.cor.baixa, aoMudar = aoMudar)
        else Icone(Ic.Seta, 3.1f, Color.White, traco = 2.4f)
    }
}

// ================================================================ Mostrador

@Composable
fun MostradorNovo() {
    val e = LocalEstilo.current
    val c = LocalContexto.current
    val m = c.m
    val lp = c.pressao(m?.pBaixa); val hp = c.pressao(m?.pAlta)
    Box(Modifier.fillMaxSize().background(Color.Black).toque { c.acoes.irPara(Pagina.Painel) }, contentAlignment = Alignment.TopCenter) {
        when (e.id) {
            SAMSUNG_01 -> {
                Riscos(Modifier, { k -> if (k in 38..52) Color(0xFF7FB8FF) else if (k in 8..22) Color(0xFFFF8C8C) else Color(0xCCFFFFFF) }, raioCw = 46f, maiorCw = 3.4f, menorCw = 1.4f)
                ArcoBorda(Modifier, e.cor.baixa, 130f, 100f, fracaoPressao(false, m?.pBaixa), raioCw = 47.5f, espessuraCw = 2.4f)
                ArcoBorda(Modifier, e.cor.alta, -50f, 100f, fracaoPressao(true, m?.pAlta), raioCw = 47.5f, espessuraCw = 2.4f)
                Column(Modifier.padding(top = 9f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icone(Ic.Floco, 5f, e.cor.baixaClara, traco = 2f)
                    T("Refri", 3.8f, peso = FontWeight.Medium)
                    TA(buildAnnotatedString { append("Watch "); withStyle(SpanStyle(color = e.cor.baixaClara)) { append("Pro") } }, 3.8f, peso = FontWeight.Medium)
                }
                Row(Modifier.padding(top = 40f.cw).width(70f.cw)) {
                    LadoPressao("LP", lp, e.cor.baixaClara, Modifier.weight(1f))
                    Spacer(Modifier.width(8f.cw))
                    LadoPressao("HP", hp, e.cor.altaClara, Modifier.weight(1f))
                }
                Ponteiros(Modifier.fillMaxSize(), e.cor.baixa, segundos = !c.economia)
                Column(Modifier.padding(top = 64f.cw), horizontalAlignment = Alignment.CenterHorizontally) {
                    T(c.hora, 7.6f, peso = FontWeight.Bold)
                    T(c.data, 3.2f, cor = e.cinzaTexto)
                }
            }
            SAMSUNG_02 -> {
                Riscos(Modifier, { Color(0xCCFFFFFF) }, raioCw = 48f, maiorCw = 4f, menorCw = 1.4f, espMaior = 1f)
                Column(Modifier.padding(top = 8f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.25f) {
                    Icone(Ic.Floco, 6f, e.cor.baixaClara, traco = 2f)
                    T(c.hora, 4f, peso = FontWeight.Medium)
                    Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                        CartaoPressao(false, m?.pBaixa, fracaoPressao(false, m?.pBaixa), larguraCw = 30f, alturaCw = 22f, valorCw = 6f)
                        CartaoPressao(true, m?.pAlta, fracaoPressao(true, m?.pAlta), larguraCw = 30f, alturaCw = 22f, valorCw = 6f)
                    }
                    Esp(0.4f)
                    ParLinha("EV", F.temp(m?.satBaixa), "CO", F.temp(m?.satAlta), 54f)
                    Esp(0.8f)
                    ParLinha("SH", F.k(m?.superaquecimento), "SC", F.k(m?.subresfriamento), 46f)
                } }
            }
            SAMSUNG_03 -> {
                Riscos(Modifier, { Color(0x99FFFFFF) }, raioCw = 47f, maiorCw = 2.6f, menorCw = 1.2f)
                ArcoBorda(Modifier, e.cor.baixa, 120f, 110f, fracaoPressao(false, m?.pBaixa), raioCw = 44f, espessuraCw = 2.6f)
                ArcoBorda(Modifier, e.cor.alta, -50f, 110f, fracaoPressao(true, m?.pAlta), raioCw = 44f, espessuraCw = 2.6f)
                Column(Modifier.padding(top = 10f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.2f) {
                    Icone(Ic.Floco, 5f, e.cor.baixaClara, traco = 2f)
                    T("Refri Watch Pro", 3.6f)
                    T(c.hora, 17f, peso = FontWeight.Bold, espacamentoEm = -0.02f)
                    Pilula(c.fluido, Color.White, lerp(Color.Black, e.cor.baixa, 0.4f), borda = e.cor.baixa, tamanhoCw = 3f, horizCw = 3.4f)
                    Esp(1.4f)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("LP", 3f, cor = e.cor.baixaClara); TA(valorUnidade(lp, "psi", 0.55f), 4.6f, peso = FontWeight.Medium) }
                        Box(Modifier.padding(horizontal = 2.4f.cw).width(0.3f.cw).height(8f.cw).background(Color(0x66FFFFFF)))
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("HP", 3f, cor = e.cor.altaClara); TA(valorUnidade(hp, "psi", 0.55f), 4.6f, peso = FontWeight.Medium) }
                    }
                } }
            }
            SAMSUNG_04 -> {
                Riscos(Modifier, { k -> if (k in 33..57) e.cor.baixa else if (k in 3..27) e.cor.alta else Color(0xCCFFFFFF) }, raioCw = 47.5f, maiorCw = 4.4f, menorCw = 3f, espMaior = 1f, espMenor = 0.7f, n = 120)
                Column(Modifier.padding(top = 11f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.2f) {
                    Row(verticalAlignment = Alignment.CenterVertically) { Icone(Ic.Floco, 3.6f, e.cor.baixaClara); EspH(0.8f); TA(app.refrigeracao.campo.relogio.temas.comum.marca(e.cor.baixaClara), 3.4f) }
                    T(c.hora, 16f, peso = FontWeight.Bold)
                    T(c.data, 3.4f)
                    Esp(1.4f)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("LP", 3.4f, cor = e.cor.baixaClara); T(lp, 6.4f, peso = FontWeight.Medium); T("psi", 3.2f) }
                        Box(Modifier.padding(horizontal = 3f.cw).width(0.3f.cw).height(12f.cw).background(Color(0x88FFFFFF)))
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("HP", 3.4f, cor = e.cor.altaClara); T(hp, 6.4f, peso = FontWeight.Medium); T("psi", 3.2f) }
                    }
                    Box(Modifier.size(9f.cw).background(Brush.verticalGradient(listOf(Color(0xFF16305C), Color(0xFF0A1630))), CircleShape).border(1.dp, e.cor.baixa, CircleShape), contentAlignment = Alignment.Center) {
                        Icone(Ic.Floco, 5f, e.cor.baixaClara)
                    }
                } }
            }
            SAMSUNG_05 -> {
                Riscos(Modifier, { e.cor.acento }, raioCw = 47.5f, maiorCw = 3.6f, menorCw = 1.6f, espMaior = 1.4f, espMenor = 0.7f)
                Column(Modifier.padding(top = 8f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.35f) {
                    T("Refri", 3.8f, peso = FontWeight.Medium)
                    TA(buildAnnotatedString { append("Watch "); withStyle(SpanStyle(color = e.cor.acento)) { append("Pro") } }, 3.8f, peso = FontWeight.Medium)
                    T(c.hora, 15f, peso = FontWeight.Bold)
                    T(c.data, 3.4f)
                    Esp(1f)
                    Row(horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) { MiniPressao(false, lp); MiniPressao(true, hp) }
                    Esp(1f)
                    Row(horizontalArrangement = Arrangement.spacedBy(3f.cw), verticalAlignment = Alignment.CenterVertically) {
                        MiniTemp(iconeDe("EV", e), "EV", F.temp(m?.satBaixa), e.cor.baixaClara)
                        MiniTemp(Ic.Ondas, "CO", F.temp(m?.satAlta), e.cor.acento)
                    }
                } }
            }
            GARMIN_01 -> {
                Column(Modifier.padding(top = 11f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.35f) {
                    Marca(tamanhoCw = 3.4f)
                    Esp(0.6f)
                    T(c.data.uppercase(), 3.4f, peso = FontWeight.Medium)
                    TA(buildAnnotatedString { append(c.hora.substringBefore(':') + ":"); withStyle(SpanStyle(color = e.cor.acento)) { append(c.hora.substringAfter(':')) } }, 17f, peso = FontWeight.Bold, italico = true)
                    Row(horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
                        CartaoPressao(false, m?.pBaixa, 0f, larguraCw = 24f, alturaCw = 17f, valorCw = 5f)
                        CartaoPressao(true, m?.pAlta, 0f, larguraCw = 24f, alturaCw = 17f, valorCw = 5f)
                    }
                    Icone(Ic.Abaixo, 3f, e.cor.acento, Modifier.offset(y = 0.6f.cw).graphicsRotate(), traco = 3f)
                } }
            }
            GARMIN_03 -> {
                Riscos(Modifier, { k -> if (k % 5 == 0) e.cor.acento else e.cor.acento.copy(alpha = 0.7f) }, raioCw = 45.5f, maiorCw = 4f, menorCw = 2.2f, espMaior = 1.4f, espMenor = 0.5f)
                Column(Modifier.padding(top = 11f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.3f) {
                    Marca(tamanhoCw = 3.2f)
                    T(c.hora, 16f, peso = FontWeight.Bold, italico = true)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icone(Ic.Seta, 2.4f, e.cor.baixaClara, Modifier.graphicsRotate(180f)); EspH(1.4f)
                        T(c.data.uppercase(), 3.2f, peso = FontWeight.Medium); EspH(1.4f)
                        Icone(Ic.Seta, 2.4f, e.cor.altaClara)
                    }
                    Esp(0.8f)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        PressaoMostrador(false, lp); EspH(1.4f)
                        Icone(Ic.Floco, 7f, Color.White, traco = 1.8f); EspH(1.4f)
                        PressaoMostrador(true, hp)
                    }
                    Esp(0.8f)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("EV", 2.2f, cor = e.cinzaTexto); T(F.temp(m?.satBaixa), 3f) }
                        Box(Modifier.padding(horizontal = 2.4f.cw).width(0.3f.cw).height(5f.cw).background(Color(0x88FFFFFF)))
                        Column(horizontalAlignment = Alignment.CenterHorizontally) { T("CO", 2.2f, cor = e.cinzaTexto); T(F.temp(m?.satAlta), 3f) }
                    }
                } }
            }
            else -> { // GARMIN_05
                Column(Modifier.padding(top = 10f.cw), horizontalAlignment = Alignment.CenterHorizontally) { Zoom(1.3f) {
                    Icone(Ic.Montanha, 7f, Color.White, traco = 1.5f)
                    TA(buildAnnotatedString { append("Refri Watch "); withStyle(SpanStyle(color = e.cor.acento)) { append("Pro") } }, 3.8f, peso = FontWeight.Bold, italico = true)
                    T(c.hora, 16f, peso = FontWeight.Bold, italico = true)
                    T(c.data.uppercase(), 3.4f, peso = FontWeight.Medium)
                    Esp(1f)
                    Row(horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) { MiniPressao(false, lp, comPsi = false); MiniPressao(true, hp, comPsi = false) }
                    T("psi", 2.6f, cor = e.cinzaTexto)
                    Row(horizontalArrangement = Arrangement.spacedBy(3f.cw)) {
                        T("EV ${F.temp(m?.satBaixa)}", 3.2f); T("CO ${F.temp(m?.satAlta)}", 3.2f)
                    }
                } }
                Icone(Ic.Montanha, 18f, e.cor.acento, Modifier.align(Alignment.BottomCenter).padding(bottom = 4f.cw), preenchido = true, traco = 1f)
            }
        }
        if (c.semSinal) SemSinal(Modifier.align(Alignment.BottomCenter).padding(bottom = 9f.cw))
    }
}

private fun Modifier.graphicsRotate(graus: Float = 180f): Modifier = this.rotate(graus)

@Composable
private fun LadoPressao(rotulo: String, valor: String, cor: Color, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        T(rotulo, 4.2f, cor = cor, peso = FontWeight.Medium)
        T(valor, 7f, peso = FontWeight.Bold)
        T("psi", 3.4f, cor = Color(0xFFC9CFD8))
    }
}

@Composable
private fun ParLinha(r1: String, v1: String, r2: String, v2: String, larguraCw: Float) {
    Row(Modifier.width(larguraCw.cw).height(7.4f.cw).cartao(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) { T(r1, 2.2f, cor = Color(0xFFC9CFD8)); T(v1, 3.4f, peso = FontWeight.Medium) }
        Box(Modifier.width(0.3f.cw).height(5f.cw).background(Color(0x55FFFFFF)))
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) { T(r2, 2.2f, cor = Color(0xFFC9CFD8)); T(v2, 3.4f, peso = FontWeight.Medium) }
    }
}

/** Pílula "◔ LP 34,0 psi" (Samsung 05, Garmin 05). */
@Composable
private fun MiniPressao(alta: Boolean, valor: String, comPsi: Boolean = true) {
    val e = LocalEstilo.current
    val cor = if (alta) e.cor.alta else e.cor.baixa
    Row(Modifier.height(8.4f.cw).cartao(cor, forcaTom = 1.1f, raioCw = 4.2f).padding(horizontal = 2f.cw), verticalAlignment = Alignment.CenterVertically) {
        Icone(Ic.Manometro, 4f, if (alta) e.cor.altaClara else e.cor.baixaClara, traco = 2f); EspH(1f)
        Column {
            T(if (alta) "HP" else "LP", 2.4f, alinhar = TextAlign.Start)
            if (comPsi) TA(valorUnidade(valor, "psi", 0.6f), 3.8f, peso = FontWeight.Bold) else T(valor, 3.8f, peso = FontWeight.Bold)
        }
    }
}

@Composable
private fun MiniTemp(ic: Ic, rotulo: String, valor: String, cor: Color) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Icone(ic, 3.6f, cor); EspH(0.8f)
        Column { T(rotulo, 2.2f, alinhar = TextAlign.Start); T(valor, 3f, alinhar = TextAlign.Start) }
    }
}

/** "◔ LP / 34,0 / psi" em cartão escuro arredondado (Garmin 03). */
@Composable
private fun PressaoMostrador(alta: Boolean, valor: String) {
    val e = LocalEstilo.current
    Column(Modifier.width(17f.cw).height(12f.cw).cartao(raioCw = 6f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icone(Ic.Manometro, 2.4f, if (alta) e.cor.altaClara else e.cor.baixaClara); EspH(0.4f)
            T(if (alta) "HP" else "LP", 2.4f, cor = if (alta) e.cor.altaClara else e.cor.baixaClara)
        }
        T(valor, 4.2f, peso = FontWeight.Bold)
        T("psi", 2.2f, cor = Color(0xFFC9CFD8))
    }
}

/** Aumenta a unidade de medida (1% da largura) do conteúdo central dos mostradores. */
@Composable
private fun Zoom(f: Float, conteudo: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit) {
    androidx.compose.runtime.CompositionLocalProvider(app.refrigeracao.campo.relogio.tema.LocalCw provides app.refrigeracao.campo.relogio.tema.LocalCw.current * f) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, content = conteudo)
    }
}
