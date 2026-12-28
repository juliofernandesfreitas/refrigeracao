package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.Sobreposta
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.comum.AVISOS_DESLIGADOS
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Grafico
import app.refrigeracao.campo.relogio.temas.comum.Linha
import app.refrigeracao.campo.relogio.temas.comum.Selo
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate
import app.refrigeracao.campo.relogio.temas.comum.cabeNaTela
import app.refrigeracao.campo.relogio.temas.comum.eixoAuto
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.novos.quando

/* Páginas de lista dos temas novos: medidas, alertas e ajustes. A mesma ordem nos quatro; mudam letra e cor. */

/** Texto corrido, tamanho na grade de 480. */
@Composable
private fun L(
    texto: String, tam: Float, modifier: Modifier = Modifier, cor: Color = LocalCara.current.tinta,
    peso: FontWeight = LocalCara.current.medio, alinhar: TextAlign = TextAlign.Start, linhas: Int = 1,
) = T(texto, tam * 100f / GRADE, modifier, cor, peso, alinhar = alinhar, fonte = LocalCara.current.fonte, maxLinhas = linhas)

/** Título e linhas que rolam. Com [fechar], a primeira linha volta. */
@Composable
fun Lista(titulo: String, fechar: (() -> Unit)? = null, conteudo: @Composable ColumnScope.() -> Unit) {
    val cara = LocalCara.current
    Box(Modifier.fillMaxSize().background(cara.fundo)) {
        if (cara.clara) FundoManometro()
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val altura = maxHeight
            Column(
                Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).heightIn(min = altura).padding(top = 34.u, bottom = 84.u),
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.u),
            ) {
                if (fechar == null) L(titulo, 34f, Modifier.padding(bottom = 6.u).cabeNaTela(), peso = cara.forte, alinhar = TextAlign.Center)
                else Column(Modifier.width(300.u).toque(fechar), horizontalAlignment = Alignment.CenterHorizontally) {
                    L("Voltar", 26f, cor = cara.apagado)
                    L(titulo, 34f, Modifier.padding(bottom = 6.u).cabeNaTela(), peso = cara.forte, alinhar = TextAlign.Center)
                }
                conteudo()
            }
        }
    }
}

@Composable
private fun Faixa(aoTocar: (() -> Unit)? = null, cor: Color = LocalCara.current.linha, conteudo: @Composable androidx.compose.foundation.layout.RowScope.() -> Unit) {
    val cara = LocalCara.current
    val base = Modifier.width(424.u).cabeNaTela()
    Row(
        (if (aoTocar != null) base.toque(aoTocar) else base).background(cor, RoundedCornerShape(cara.canto.u))
            .heightIn(min = (if (aoTocar != null) 78 else 66).u).padding(horizontal = 26.u, vertical = 10.u),
        verticalAlignment = Alignment.CenterVertically, content = conteudo,
    )
}

@Composable
fun LinhaValor(nome: String, valor: String, corValor: Color = LocalCara.current.tinta, aoTocar: (() -> Unit)? = null) = Faixa(aoTocar) {
    L(nome, 32f)
    Spacer(Modifier.weight(1f))
    L(valor, 34f, cor = corValor, peso = LocalCara.current.forte)
}

@Composable
fun LinhaChave(nome: String, ligado: Boolean, aoMudar: (Boolean) -> Unit) = Faixa({ aoMudar(!ligado) }) {
    val cara = LocalCara.current
    L(nome, 32f)
    Spacer(Modifier.weight(1f))
    Box(Modifier.size(72.u, 42.u).background(if (ligado) cara.ok else cara.pontinho, RoundedCornerShape(50))) {
        Box(Modifier.offset((if (ligado) 34 else 4).u, 4.u).size(34.u).background(Color.White, CircleShape))
    }
}

/** Valor com menos e mais, em botões do tamanho do dedo. */
@Composable
fun LinhaPasso(nome: String, valor: String, menos: () -> Unit, mais: () -> Unit) = Faixa {
    val cara = LocalCara.current
    @Composable fun redondo(sinal: String, acao: () -> Unit) =
        Box(Modifier.size(76.u).toque(acao).background(cara.servico, CircleShape), contentAlignment = Alignment.Center) {
            L(sinal, 48f, cor = if (cara.clara) Color.White else Color.Black, peso = cara.forte)
        }
    redondo("−", menos)
    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
        L(nome, 27f, cor = cara.apagado)
        L(valor, 36f, peso = cara.forte)
    }
    redondo("+", mais)
}

/** Rodapé da prévia de um tema: o nome e os dois botões, sobre um fundo preto que tapa o pé da página. */
@Composable
fun BotoesPrevia(nome: String, voltar: () -> Unit, aplicar: () -> Unit) {
    Desenho { drawRect(Color.Black, Offset(0f, 344f), Size(GRADE, GRADE - 344f)) }
    Txt(nome, 240f, 374f, 25f, Color.White, max = 330f)
    Botao("Voltar", 170f, 416f, 128f, 60f, Color(0xFF2A3540), Color.White, 28f, voltar)
    Botao("Aplicar", 310f, 416f, 128f, 60f, Color(0xFFFFD21F), Color.Black, 28f, aplicar)
}

/** Um tema na lista de escolha, com a miniatura viva. */
@Composable
fun LinhaTema(nome: String, descricao: String, emUso: Boolean, aoTocar: () -> Unit, miniatura: @Composable () -> Unit) = Faixa(aoTocar) {
    val cara = LocalCara.current
    miniatura()
    Column(Modifier.weight(1f).padding(start = 20.u)) {
        L(nome, 34f, peso = cara.forte)
        L(descricao, 25f, cor = cara.apagado, linhas = 2)
        if (emUso) L("Em uso", 25f, cor = cara.okLetra, peso = cara.forte)
    }
}

@Composable
fun Assunto(texto: String) = L(texto, 28f, Modifier.padding(top = 12.u).cabeNaTela(), cor = LocalCara.current.apagado)

@Composable
fun Nota(texto: String) = L(texto, 25f, Modifier.width(360.u).padding(vertical = 6.u).cabeNaTela(), cor = LocalCara.current.apagado, alinhar = TextAlign.Center, linhas = 9)

@Composable
fun BotaoLista(texto: String, principal: Boolean = false, aoTocar: () -> Unit) {
    val cara = LocalCara.current
    Box(
        Modifier.width(300.u).cabeNaTela().toque(aoTocar).background(if (principal) cara.servico else cara.linha, RoundedCornerShape(if (cara.canto == 0f) 0.u else 50.u))
            .padding(vertical = 18.u),
        contentAlignment = Alignment.Center,
    ) { L(texto, 32f, cor = if (!principal) cara.tinta else if (cara.clara) Color.White else Color.Black, peso = cara.forte) }
}

// ---------------------------------------------------------------- medidas

private const val MEIA_HORA = 30 * 60_000L

@Composable
fun PaginaMedidas() {
    val c = LocalContexto.current
    val cara = LocalCara.current
    val m = c.m; val mon = c.monitor
    mon.historico.versao
    Lista("Medidas") {
        val series = listOf(Canal.LP to cara.baixaLetra, Canal.HP to cara.altaLetra).map { (k, cor) -> mon.historico.serie(k, c.agora - MEIA_HORA, c.agora) to cor }
        Grafico(
            series.map { (s, cor) -> Linha(s, cor, preencher = false, espessuraCw = 1f, corPonto = cor) },
            eixoAuto(series.map { it.first }, 40f, 3, null, fixoMin = 0f), listOf("30 min", "agora"), MEIA_HORA, c.agora, Modifier.size(370.u, 176.u),
            corRotulo = cara.apagado, grade = cara.pontinho.copy(alpha = 0.5f), gradeVertical = false, brilho = 0f,
            rotuloCw = 4.6f, margemEsquerdaCw = 9f, margemBaixoCw = 6.4f, fonte = cara.fonte,
        )
        LinhaValor("Gás na sucção", F.um(m?.tBaixa) + " °C", cara.baixaLetra)
        LinhaValor("Evapora", F.um(m?.satBaixa) + " °C", cara.baixaLetra)
        LinhaValor("Condensa", F.um(m?.satAlta) + " °C", cara.altaLetra)
        LinhaValor("Linha de líquido", F.um(m?.tAlta) + " °C", cara.altaLetra)
        Assunto("Acompanhamento")
        LinhaValor(if (mon.cronometro.rodando) "Pausar" else "Começar", tempoCurto(mon.cronometro.segundos(c.agora))) { mon.cronometro.alternar(System.currentTimeMillis()) }
        Extremos("Baixa", Canal.LP, cara.baixaLetra); Extremos("Alta", Canal.HP, cara.altaLetra)
        BotaoLista("Zerar") { mon.zerarMonitoramento(System.currentTimeMillis()) }
        Assunto("Testes")
        LinhaValor("Vácuo em 30 s", mon.vacuo.tendencia(c.agora)?.let { F.sinal(it).substringBefore(',').replace('-', '−') + " µ" } ?: "--")
        LinhaValor("Início do teste", c.pressao(mon.estanqueidade.p0) + " psi")
        Assunto("Aparelhos")
        LinhaValor("Manifold", m?.bateria?.let { "$it%" } ?: "--")
        LinhaValor("Vacuômetro", c.leituras.vacuometro?.bateria?.takeUnless { c.semSinal }?.let { "$it%" } ?: "--")
        LinhaValor("Relógio", c.bateriaRelogio?.let { "$it%" } ?: "--")
        LinhaValor("Celular", c.textoConexao, if (c.semSinal) cara.aviso else cara.okLetra)
    }
}

/** Mínimo, média e máximo desde que o acompanhamento foi zerado. */
@Composable
private fun Extremos(nome: String, canal: Canal, cor: Color) {
    val e = LocalContexto.current.monitor.estatistica(canal)
    val cara = LocalCara.current
    Faixa {
        L(nome, 30f, Modifier.weight(1.1f), cor = cor, peso = cara.forte)
        listOf("mín" to e?.min, "méd" to e?.media, "máx" to e?.max).forEach { (n, x) ->
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                L(n, 23f, cor = cara.apagado); L(LocalContexto.current.pressao(x), 32f, peso = cara.forte)
            }
        }
    }
}

// ---------------------------------------------------------------- alertas

@Composable
fun PaginaAlertas() {
    val c = LocalContexto.current
    val cara = LocalCara.current
    val al = c.monitor.alertas
    Lista("Alertas") {
        if (!c.avisosLigados) L(AVISOS_DESLIGADOS, 28f, Modifier.cabeNaTela(), cor = cara.aviso, peso = cara.forte)
        if (al.eventos.isEmpty()) {
            Spacer(Modifier.size(40.u))
            L("Nenhum alerta", 40f, cor = cara.okLetra, peso = cara.forte)
            Nota("Quando algo passar do limite, aparece aqui e o relógio vibra.")
        }
        al.eventos.take(10).forEach { ev ->
            Faixa {
                Box(Modifier.size(18.u).background(cara.nivel(ev.nivel), CircleShape))
                Column(Modifier.weight(1f).padding(start = 18.u)) {
                    L(ev.titulo, 30f, peso = cara.forte, linhas = 2)
                    L(ev.valor?.let { v -> ev.limite?.let { "$v, limite ${it.substringAfter(": ")}" } ?: v } ?: ev.detalhe, 26f, linhas = 2)
                    L(quando(ev, c, relogio = false), 24f, cor = cara.apagado)
                }
            }
        }
        if (al.eventos.isNotEmpty()) BotaoLista("Limpar") { al.limpar() }
        BotaoLista("Limites") { c.acoes.abrir(Sobreposta.Limites) }
    }
}

// ---------------------------------------------------------------- ajustes

@Composable
fun PaginaAjustes() {
    val c = LocalContexto.current
    val aj = c.monitor.ajustes
    Lista("Ajustes") {
        LinhaValor("Tema", TemaId.de(aj.tema).nome) { c.acoes.abrir(Sobreposta.Temas) }
        LinhaValor("Fluido", c.fluido) { c.acoes.abrir(Sobreposta.Fluido) }
        LinhaChave("Casa decimal", aj.casaDecimal) { aj.casaDecimal = it }
        LinhaValor("Limites", "Mudar") { c.acoes.abrir(Sobreposta.Limites) }
        LinhaValor("Testes", "Mudar") { c.acoes.abrir(Sobreposta.AjustesTestes) }
        LinhaChave("Alertas", aj.alertasAtivos) { aj.alertasAtivos = it }
        LinhaChave("Economia", aj.economia) { aj.economia = it }
        LinhaChave("Gráfico", aj.registro) { aj.registro = it }
        LinhaValor("Versão", BuildConfig.VERSION_NAME) { c.acoes.abrirAtualizacao() }
    }
}

// ---------------------------------------------------------------- alicate

/** Mínimo e máximo lado a lado, ou a frase que explica por que não tem número. */
@Composable
fun MinMax(v: VisorAlicate, y: Float, tam: Float, x1: Float, x2: Float, cor: Color) {
    val cara = LocalCara.current
    if (v.mensagem != null) Txt(v.mensagem, 240f, y, tam * 0.9f, cara.aviso, max = 340f)
    else if (v.min != null && v.max != null) {
        Txt("mín ${v.min}", x1, y, tam, cara.tinta, cara.medio, max = x2 - x1 - 14f)
        Txt("máx ${v.max}", x2, y, tam, cor, cara.medio, max = x2 - x1 - 14f)
    }
}

@Composable
fun Selos(v: VisorAlicate, y: Float, tam: Float) {
    val cara = LocalCara.current
    Txt(v.selos.joinToString("  ") { it.texto }, 240f, y, tam, if (v.selos.all { it == Selo.Auto }) cara.apagado else cara.aviso, max = 260f)
}
