package app.refrigeracao.campo.relogio.temas.leitura

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.tema.LocalNivelTexto
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.Sobreposta
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.comum.Esp
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Interruptor
import app.refrigeracao.campo.relogio.temas.comum.LocalEscalaTexto
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.TA
import app.refrigeracao.campo.relogio.temas.comum.cabeNaTela
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.comum.valorUnidade
import app.refrigeracao.campo.relogio.temas.novos.alternarElevacao
import app.refrigeracao.campo.relogio.temas.novos.quando
import app.refrigeracao.campo.relogio.temas.novos.situacaoElevacao
import app.refrigeracao.campo.relogio.temas.novos.situacaoEstanq
import app.refrigeracao.campo.relogio.temas.novos.situacaoVacuo
import app.refrigeracao.campo.relogio.temas.novos.zerarElevacao

/*
 * Tema "Leitura Fácil": feito para ler de relance no pulso, com luva e sol. Cada tela mostra no máximo dois
 * números grandes (cerca de 3× a letra dos outros temas) e o que importa logo abaixo; o resto fica rolando a
 * tela para baixo. Fundo preto, cores fortes: azul = baixa (LP), vermelho = alta (HP), verde = vácuo/ok.
 * Os números são sempre a leitura real ("--" sem dado), como nos outros temas.
 */

private val Azul = Color(0xFF59B4FF)
private val Vermelho = Color(0xFFFF6257)
private val Verde = Color(0xFF45E08F)
private val Ambar = Color(0xFFFFC43D)
private val Rotulo = Color(0xFFD3DAE3)
private val Apagado = Color(0xFF9AA4B2)
private val Cartao = Color(0xFF181C23)
private val BordaCartao = Color(0xFF323946)

/** Tamanhos (em % da largura da tela). */
private const val TITULO = 6.4f
private const val ROTULO = 5.8f
private const val NUMERO = 17f
private const val NUMERO_UNICO = 21f
private const val DETALHE = 5.6f

@Composable
fun PaginaLeitura(p: Pagina) {
    // A letra deste tema já é grande: o "Tamanho do texto" do Sistema não aumenta mais (só os outros temas).
    CompositionLocalProvider(LocalNivelTexto provides 0, LocalEscalaTexto provides 1f) {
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
            Pagina.Tile -> Resumo()
            Pagina.Mostrador -> Mostrador()
        }
    }
}

// ---------------------------------------------------------------- peças

/**
 * Casca: fundo preto, título curto e o conteúdo centralizado na tela. O que não cabe rola para baixo; cada
 * linha encolhe e apaga ao chegar na borda redonda (nada fica cortado).
 */
@Composable
private fun Tela(titulo: String, conteudo: @Composable ColumnScope.() -> Unit) {
    val c = LocalContexto.current
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val altura = maxHeight
            Column(
                Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).heightIn(min = altura)
                    .padding(top = 9f.cw, bottom = 14f.cw),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                T(titulo, TITULO, Modifier.cabeNaTela(), cor = Rotulo, peso = FontWeight.SemiBold)
                Esp(1.6f)
                conteudo()
            }
        }
        if (c.semSinal) Box(
            Modifier.align(Alignment.BottomCenter).padding(bottom = 12f.cw)
                .background(Color.Black, RoundedCornerShape(50)).border(1.5.dp, Ambar, RoundedCornerShape(50))
                .padding(horizontal = 3f.cw, vertical = 1.2f.cw),
        ) { T("Sem sinal do celular", 5f, cor = Ambar, peso = FontWeight.Bold) }
    }
}

/** Um número grande com o nome em cima (na cor do lado) e, se houver, uma linha pequena embaixo. */
@Composable
private fun Grande(
    rotulo: String,
    valor: String,
    unidade: String,
    cor: Color,
    tamanho: Float = NUMERO,
    embaixo: String? = null,
    corValor: Color = Color.White,
    aoTocar: (() -> Unit)? = null,
) {
    Column(
        (if (aoTocar != null) Modifier.toque(aoTocar) else Modifier).cabeNaTela(),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        T(rotulo, ROTULO, cor = cor, peso = FontWeight.Bold)
        TA(valorUnidade(valor, unidade, 0.36f, Rotulo), tamanho, cor = corValor, peso = FontWeight.Bold, alturaLinha = 1.08f)
        if (embaixo != null) T(embaixo, DETALHE, cor = Rotulo)
    }
}

/** Linha de detalhe (aparece rolando a tela): nome à esquerda, valor à direita. */
@Composable
private fun Detalhe(rotulo: String, valor: String, corValor: Color = Color.White) {
    Row(
        Modifier.width(80f.cw).height(11f.cw).cabeNaTela().background(Cartao, RoundedCornerShape(3f.cw)).padding(horizontal = 3.4f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        T(rotulo, DETALHE, cor = Rotulo)
        Spacer(Modifier.weight(1f))
        T(valor, DETALHE + 0.4f, cor = corValor, peso = FontWeight.Bold)
    }
    Esp(1.4f)
}

/** Situação do teste em letras grandes e coloridas. */
@Composable
private fun Situacao(texto: String, nivel: Nivel) {
    T(texto, 6.2f, Modifier.cabeNaTela(), cor = corNivel(nivel), peso = FontWeight.Bold)
}

private fun corNivel(n: Nivel): Color = when (n) {
    Nivel.Perigo -> Vermelho
    Nivel.Aviso -> Ambar
    Nivel.Ok -> Verde
    Nivel.Info -> Azul
}

/** Botões redondos grandes (área de toque de ~15% da tela). */
@Composable
private fun BotoesTeste(rodando: Boolean, alternar: () -> Unit, zerar: () -> Unit) {
    Row(Modifier.cabeNaTela(), horizontalArrangement = Arrangement.spacedBy(6f.cw)) {
        Botao(if (rodando) Ic.Pausa else Ic.Play, if (rodando) Ambar else Verde, alternar)
        Botao(Ic.Reiniciar, Apagado, zerar)
    }
}

@Composable
private fun Botao(ic: Ic, cor: Color, aoTocar: () -> Unit) {
    Box(
        Modifier.size(15f.cw).toque(aoTocar).background(cor.copy(alpha = 0.22f), CircleShape).border(2.dp, cor, CircleShape),
        contentAlignment = Alignment.Center,
    ) { Icone(ic, 7f, cor, traco = 2.4f) }
}

/** Botão de texto largo (listas e ações). */
@Composable
private fun BotaoTexto(texto: String, cor: Color = Azul, aoTocar: () -> Unit) {
    Box(
        Modifier.width(62f.cw).height(12f.cw).cabeNaTela().toque(aoTocar)
            .background(cor.copy(alpha = 0.2f), RoundedCornerShape(50)).border(1.5.dp, cor, RoundedCornerShape(50)),
        contentAlignment = Alignment.Center,
    ) { T(texto, 5.8f, cor = Color.White, peso = FontWeight.Bold) }
    Esp(1.4f)
}

@Composable
private fun Dica(texto: String) {
    Esp(2.4f)
    T("▾ $texto", 4.6f, Modifier.cabeNaTela(), cor = Apagado)
    Esp(2.4f)
}

// ---------------------------------------------------------------- 1. Painel: LP e HP

@Composable
private fun Painel() {
    val c = LocalContexto.current
    Tela("Pressões") {
        Grande("LP · baixa", F.um(c.m?.pBaixa), "psi", Azul, aoTocar = { c.acoes.irPara(Pagina.Manifold) })
        Esp(1.2f)
        Grande("HP · alta", F.um(c.m?.pAlta), "psi", Vermelho, aoTocar = { c.acoes.irPara(Pagina.Manifold) })
        Dica("mais abaixo")
        Detalhe("Vácuo", F.micron(c.micron) + " µ", Verde)
        Detalhe("Fluido", c.fluido)
        Detalhe("Superaquec.", F.k(c.m?.superaquecimento))
        Detalhe("Subresfr.", F.k(c.m?.subresfriamento))
    }
}

// ---------------------------------------------------------------- 2. Manifold: pressão e saturação

@Composable
private fun Manifold() {
    val c = LocalContexto.current
    val m = c.m
    Tela("Manifold ${c.fluido}") {
        Grande("LP · baixa", F.um(m?.pBaixa), "psi", Azul, tamanho = 15f, embaixo = "Evap. ${F.temp(m?.satBaixa)}")
        Esp(0.6f)
        Grande("HP · alta", F.um(m?.pAlta), "psi", Vermelho, tamanho = 15f, embaixo = "Cond. ${F.temp(m?.satAlta)}")
        Dica("mais abaixo")
        Detalhe("Bateria manifold", m?.bateria?.let { "$it%" } ?: "--")
        Detalhe("Conexão", if (c.ligado) "Conectado" else if (c.demo) "Demonstração" else "Sem sinal", if (c.ligado) Verde else Ambar)
    }
}

// ---------------------------------------------------------------- 3. Manifold 02: SH e SC

@Composable
private fun Manifold02() {
    val c = LocalContexto.current
    val m = c.m
    Tela("Ciclo ${c.fluido}") {
        Grande("Superaquecimento", F.um(m?.superaquecimento), "K", Azul)
        Esp(1.2f)
        Grande("Subresfriamento", F.um(m?.subresfriamento), "K", Vermelho)
        Dica("mais abaixo")
        Detalhe("Evaporação", F.temp(m?.satBaixa), Azul)
        Detalhe("Condensação", F.temp(m?.satAlta), Vermelho)
    }
}

// ---------------------------------------------------------------- 4. Temperaturas: sucção e descarga

@Composable
private fun Temperaturas() {
    val c = LocalContexto.current
    val m = c.m
    Tela("Temperaturas") {
        Grande("Sucção (TLOW)", F.um(m?.tBaixa), "°C", Azul)
        Esp(1.2f)
        Grande("Descarga (THIGH)", F.um(m?.tAlta), "°C", Vermelho)
        Dica("mais abaixo")
        Detalhe("Evaporação", F.temp(m?.satBaixa), Azul)
        Detalhe("Condensação", F.temp(m?.satAlta), Vermelho)
    }
}

// ---------------------------------------------------------------- 5. Estanqueidade

@Composable
private fun Estanqueidade() {
    val c = LocalContexto.current
    val t = c.monitor.estanqueidade
    val (sit, nivel) = situacaoEstanq(c)
    val rodando = t.cronometro.rodando
    val corLado = if (t.canal.name == "LP") Azul else Vermelho
    Tela("Estanqueidade") {
        Situacao(sit, nivel)
        Grande("Variação", F.sinal(t.delta()), "psi", corLado, corValor = corNivel(nivel).takeIf { t.estado != EstadoTeste.Pronto } ?: Color.White)
        T(F.crono(t.restanteMs(c.agora) / 1000L), 9f, Modifier.cabeNaTela(), peso = FontWeight.Bold)
        Esp(1.2f)
        BotoesTeste(rodando, { t.alternar(c.agora); Unit }, { t.zerar() })
        Dica("detalhes")
        Detalhe("Pressão inicial", F.um(t.p0) + " psi")
        Detalhe("Pressão atual", F.um(t.atual()) + " psi")
        Detalhe("Limite de queda", F.um(t.limite) + " psi")
        Detalhe("Lado", if (t.canal.name == "LP") "LP (baixa)" else "HP (alta)", corLado)
        BotaoTexto("Ajustar teste") { c.acoes.abrir(Sobreposta.AjustesTestes) }
    }
}

// ---------------------------------------------------------------- 6. Vacuômetro

@Composable
private fun Vacuometro() {
    val c = LocalContexto.current
    val v = c.monitor.vacuo
    val meta = v.metaAtingida()
    Tela("Vácuo") {
        Grande("Mícrons", F.micron(v.micron()), "µ", Verde, tamanho = NUMERO_UNICO, corValor = if (meta) Verde else Color.White)
        Situacao(situacaoVacuo(c), if (meta || v.concluido) Nivel.Ok else Nivel.Info)
        T(F.crono(v.tempoMostrado(c.agora) / 1000L), 9f, Modifier.cabeNaTela(), peso = FontWeight.Bold)
        Esp(1.2f)
        BotoesTeste(v.cronometro.rodando, { v.alternar(System.currentTimeMillis()) }, { v.zerar() })
        Dica("detalhes")
        Detalhe("Meta", "≤ ${F.milhar(v.meta.toLong())} µ", Verde)
        Detalhe("Tendência 30 s", v.tendencia(c.agora)?.let { F.inteiro(it) + " µ" } ?: "--")
        Detalhe("Modo", if (v.regressivo) "Regressivo" else "Cronômetro")
        BotaoTexto(if (v.regressivo) "Usar cronômetro" else "Usar regressivo") { v.mudarModo(!v.regressivo) }
    }
}

// ---------------------------------------------------------------- 7. Elevação (vácuo com a bomba isolada)

@Composable
private fun Elevacao() {
    val c = LocalContexto.current
    val el = c.monitor.elevacao
    val (sit, nivel) = situacaoElevacao(c)
    Tela("Elevação") {
        Situacao(sit, nivel)
        Grande("Subida do vácuo", el.delta()?.let { F.sinal(it).substringBefore(',') } ?: "--", "µ", Verde)
        T(F.crono(el.cronometro.segundos(c.agora)), 9f, Modifier.cabeNaTela(), peso = FontWeight.Bold)
        Esp(1.2f)
        BotoesTeste(el.cronometro.rodando, { alternarElevacao(c) }, { zerarElevacao(c) })
        Dica("detalhes")
        Detalhe("Taxa", el.taxa(c.agora)?.let { F.sinal(it) + " µ/min" } ?: "--")
        Detalhe("Inicial", F.inteiro(el.inicial) + " µ")
        Detalhe("Atual", F.inteiro(el.atual()) + " µ")
        Detalhe("Limite", F.milhar(el.limite.toLong()) + " µ")
        Detalhe("Bomba", if (el.isolada) "Isolada" else "Ligada", if (el.isolada) Verde else Ambar)
    }
}

// ---------------------------------------------------------------- 8. Alertas

@Composable
private fun Alertas() {
    val c = LocalContexto.current
    val al = c.monitor.alertas
    val eventos = al.eventos
    Tela(if (al.contagem > 0) "Alertas (${al.contagem})" else "Alertas") {
        if (eventos.isEmpty()) {
            Icone(Ic.Check, 14f, Verde, traco = 2.6f)
            Esp(1.6f)
            T("Nenhum alerta", 7f, Modifier.cabeNaTela(), peso = FontWeight.Bold)
        } else {
            eventos.take(10).forEach { ev ->
                Column(
                    Modifier.width(82f.cw).cabeNaTela().background(Cartao, RoundedCornerShape(3.4f.cw))
                        .border(1.5.dp, corNivel(ev.nivel), RoundedCornerShape(3.4f.cw)).padding(horizontal = 3.4f.cw, vertical = 2f.cw),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    T(ev.titulo, 6.4f, cor = corNivel(ev.nivel), peso = FontWeight.Bold)
                    T(ev.detalhe, 5f, cor = Rotulo, maxLinhas = 2)
                    T(quando(ev, c, relogio = false), 4.8f, cor = Apagado)
                }
                Esp(1.6f)
            }
            BotaoTexto("Limpar alertas", Vermelho) { al.limpar() }
        }
        Esp(1f)
        BotaoTexto("Limites de alerta") { c.acoes.abrir(Sobreposta.Limites) }
    }
}

// ---------------------------------------------------------------- 9. Sistema

@Composable
private fun Sistema() {
    val c = LocalContexto.current
    val aj = c.monitor.ajustes
    Tela("Sistema") {
        LinhaSistema("Tema", TemaId.de(aj.tema).nome) { c.acoes.abrir(Sobreposta.Temas) }
        LinhaSistema("Fluido", c.fluido) { c.acoes.abrir(Sobreposta.Fluido) }
        LinhaChave("Alertas", aj.alertasAtivos) { aj.alertasAtivos = it }
        LinhaSistema("Limites", "Ajustar") { c.acoes.abrir(Sobreposta.Limites) }
        LinhaSistema("Testes", "Ajustar") { c.acoes.abrir(Sobreposta.AjustesTestes) }
        LinhaChave("Economia", aj.economia) { aj.economia = it }
        LinhaChave("Registro", aj.registro) { aj.registro = it }
        LinhaSistema("Versão", BuildConfig.VERSION_NAME) { c.acoes.abrirAtualizacao() }
    }
}

@Composable
private fun LinhaSistema(rotulo: String, valor: String, aoTocar: () -> Unit) {
    Row(
        Modifier.width(80f.cw).height(13f.cw).cabeNaTela().toque(aoTocar)
            .background(Cartao, RoundedCornerShape(3.4f.cw)).border(1.dp, BordaCartao, RoundedCornerShape(3.4f.cw)).padding(horizontal = 3.6f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        T(rotulo, 6f, peso = FontWeight.SemiBold)
        Spacer(Modifier.weight(1f))
        T("$valor ›", 5.4f, cor = Azul, peso = FontWeight.Bold)
    }
    Esp(1.6f)
}

@Composable
private fun LinhaChave(rotulo: String, ligado: Boolean, aoMudar: (Boolean) -> Unit) {
    Row(
        Modifier.width(80f.cw).height(13f.cw).cabeNaTela().toque { aoMudar(!ligado) }
            .background(Cartao, RoundedCornerShape(3.4f.cw)).border(1.dp, BordaCartao, RoundedCornerShape(3.4f.cw)).padding(horizontal = 3.6f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        T(rotulo, 6f, peso = FontWeight.SemiBold)
        Spacer(Modifier.weight(1f))
        T(if (ligado) "Lig." else "Desl.", 5f, cor = if (ligado) Verde else Apagado, peso = FontWeight.Bold)
        Spacer(Modifier.width(1.6f.cw))
        Interruptor(ligado, cor = Verde, aoMudar = aoMudar)
    }
    Esp(1.6f)
}

// ---------------------------------------------------------------- 10. Resumo (página "Tile")

@Composable
private fun Resumo() {
    val c = LocalContexto.current
    val m = c.m
    Tela("Resumo") {
        Row(Modifier.cabeNaTela(), horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
            Celula("LP", F.um(m?.pBaixa), Azul)
            Celula("HP", F.um(m?.pAlta), Vermelho)
        }
        Esp(2f)
        Row(Modifier.cabeNaTela(), horizontalArrangement = Arrangement.spacedBy(2f.cw)) {
            Celula("Vácuo µ", F.micron(c.micron), Verde)
            Celula("SH K", F.um(m?.superaquecimento), Ambar)
        }
    }
}

@Composable
private fun Celula(rotulo: String, valor: String, cor: Color) {
    Column(
        Modifier.width(36f.cw).background(Cartao, RoundedCornerShape(3.4f.cw)).border(1.5.dp, cor.copy(alpha = 0.7f), RoundedCornerShape(3.4f.cw))
            .padding(vertical = 1.6f.cw),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        T(rotulo, 5.2f, cor = cor, peso = FontWeight.Bold)
        T(valor, 9.6f, peso = FontWeight.Bold)
    }
}

// ---------------------------------------------------------------- 11. Mostrador

@Composable
private fun Mostrador() {
    val c = LocalContexto.current
    val m = c.m
    Box(Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            T(c.data, 6f, cor = Rotulo)
            T(c.hora, 25f, peso = FontWeight.Bold, alturaLinha = 1.05f)
            Esp(1f)
            Row(horizontalArrangement = Arrangement.spacedBy(5f.cw), verticalAlignment = Alignment.CenterVertically) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    T("LP", 5.2f, cor = Azul, peso = FontWeight.Bold)
                    T(F.inteiro(m?.pBaixa), 9f, peso = FontWeight.Bold)
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    T("HP", 5.2f, cor = Vermelho, peso = FontWeight.Bold)
                    T(F.inteiro(m?.pAlta), 9f, peso = FontWeight.Bold)
                }
            }
            Esp(1f)
            T(c.bateriaRelogio?.let { "Relógio $it%" } ?: "", 4.8f, cor = Apagado)
        }
    }
}
