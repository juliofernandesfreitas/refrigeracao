package app.refrigeracao.campo.relogio.temas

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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import app.refrigeracao.campo.relogio.temas.comum.cabeNaTela
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.tema.cw
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Ic
import app.refrigeracao.campo.relogio.temas.comum.Icone
import app.refrigeracao.campo.relogio.temas.comum.Interruptor
import app.refrigeracao.campo.relogio.temas.comum.T
import app.refrigeracao.campo.relogio.temas.comum.toque
import app.refrigeracao.campo.relogio.temas.visual.Assunto
import app.refrigeracao.campo.relogio.temas.visual.BotaoLista
import app.refrigeracao.campo.relogio.temas.visual.BotoesPrevia
import app.refrigeracao.campo.relogio.temas.visual.ComCara
import app.refrigeracao.campo.relogio.temas.visual.LinhaChave
import app.refrigeracao.campo.relogio.temas.visual.LinhaPasso
import app.refrigeracao.campo.relogio.temas.visual.LinhaTema
import app.refrigeracao.campo.relogio.temas.visual.LinhaValor
import app.refrigeracao.campo.relogio.temas.visual.Lista
import app.refrigeracao.campo.relogio.temas.visual.Nota

@Composable
fun TelaSobreposta(s: Sobreposta, fechar: () -> Unit) {
    when (s) {
        Sobreposta.Temas -> GerenciadorTemas(fechar)
        Sobreposta.Limites -> Limites(fechar)
        Sobreposta.AjustesTestes -> AjustesTestes(fechar)
        Sobreposta.Fluido -> Fluido(fechar)
    }
}

/** Fundo e cabeçalho das telas sobrepostas, nas cores do tema em uso. */
@Composable
private fun Folha(titulo: String, fechar: () -> Unit, conteudo: @Composable () -> Unit) {
    val e = LocalEstilo.current
    if (e.id.visual) { Lista(titulo, fechar) { conteudo() }; return }
    Box(Modifier.fillMaxSize().background(Color.Black).toque {}) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = 8f.cw, bottom = 22f.cw, start = 13f.cw, end = 13f.cw),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(1.4f.cw),
        ) {
            Row(Modifier.width(58f.cw), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(7f.cw).toque(fechar), contentAlignment = Alignment.Center) { Icone(Ic.Voltar, 3.6f, Color.White, traco = 2.4f) }
                T(titulo, 4.4f, Modifier.weight(1f), cor = Color.White, peso = FontWeight.Bold, italico = e.italico)
                Spacer(Modifier.width(7f.cw))
            }
            conteudo()
        }
    }
}

@Composable
private fun corAcento(): Color { val e = LocalEstilo.current; return if (e.id.samsung && e.id != TemaId.SAMSUNG_05) e.cor.baixa else e.cor.acento }

@Composable
private fun Botao(texto: String, modifier: Modifier = Modifier, destaque: Boolean = false, aoTocar: () -> Unit) {
    val e = LocalEstilo.current
    val a = corAcento()
    Box(
        modifier.height(8f.cw).cabeNaTela().toque(aoTocar)
            .background(if (destaque) a else e.cor.cartao, RoundedCornerShape(50))
            .border(1.dp, if (destaque) a else e.cor.borda, RoundedCornerShape(50))
            .padding(horizontal = 4f.cw),
        contentAlignment = Alignment.Center,
    ) { T(texto, 3.2f, cor = if (destaque) Color.Black else Color.White, peso = FontWeight.Bold) }
}

// ------------------------------------------------------------------ gerenciador de temas

@Composable
fun Miniatura(tema: TemaId, tamanhoCw: Float, pagina: Pagina = Pagina.Painel, modifier: Modifier = Modifier) {
    val cw = LocalCw.current
    val c = LocalContexto.current
    Box(modifier.size(tamanhoCw.cw).clip(CircleShape).background(Color.Black)) {
        CompositionLocalProvider(LocalCw provides cw * (tamanhoCw / 100f), LocalContexto provides c.miniatura(), app.refrigeracao.campo.relogio.tema.LocalNivelTexto provides 0) {
            PaginaDoTema(tema, pagina)
            AcabamentoDoTema(tema, pagina)
        }
    }
}

/**
 * Gerenciador de temas: miniaturas vivas de todos (desenhadas com os dados atuais), pré-visualização das
 * páginas, aplicar (gravado na hora) e restaurar o original. Nada que esteja rodando para.
 */
@Composable
private fun GerenciadorTemas(fechar: () -> Unit) {
    val c = LocalContexto.current
    val aj = c.monitor.ajustes
    var previa by remember { mutableStateOf<TemaId?>(null) }
    val p = previa
    if (p != null) {
        Previa(p, aplicar = { aj.tema = p.name; previa = null; fechar() }, voltar = { previa = null })
        return
    }
    val atual = TemaId.de(aj.tema)
    Folha("Temas", fechar) {
        val visual = LocalEstilo.current.id.visual
        if (visual) Nota("Toque para pré-visualizar") else T("Toque para pré-visualizar", 3.8f, cor = Color(0xFFB8C0CC))
        for (t in TemaId.entries) {
            if (visual) { LinhaTema(t.nome, t.descricao, t == atual, { previa = t }) { Miniatura(t, 20f) }; continue }
            val e = LocalEstilo.current
            Row(
                Modifier.fillMaxWidth().height(24f.cw).cabeNaTela().toque { previa = t }
                    .background(e.cor.cartao, RoundedCornerShape(4f.cw))
                    .border(if (t == atual) 1.6.dp else 1.dp, if (t == atual) corAcento() else e.cor.borda, RoundedCornerShape(4f.cw))
                    .padding(horizontal = 1.6f.cw),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Miniatura(t, 17f)
                Column(Modifier.padding(start = 2.4f.cw).weight(1f)) {
                    T(t.nome, 4.8f, cor = Color.White, peso = FontWeight.Bold, alinhar = TextAlign.Start)
                    T(t.descricao, 3.4f, cor = Color(0xFFB8C0CC), alinhar = TextAlign.Start, maxLinhas = 2)
                    if (t == atual) T("● Em uso", 3.4f, cor = corAcento(), peso = FontWeight.Medium, alinhar = TextAlign.Start)
                }
            }
        }
        val restaurar = { aj.tema = TemaId.ORIGINAL.name; fechar() }
        if (visual) BotaoLista("Restaurar original", aoTocar = restaurar) else Botao("Restaurar original", destaque = atual != TemaId.ORIGINAL, aoTocar = restaurar)
    }
}

/** Pré-visualização: as páginas do tema (deslizar), sem mexer em nada, com Aplicar e Voltar. */
@Composable
private fun Previa(tema: TemaId, aplicar: () -> Unit, voltar: () -> Unit) {
    val c = LocalContexto.current
    val paginas = rememberPagerState { tema.paginas.size }
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        CompositionLocalProvider(LocalContexto provides c.miniatura()) {
            HorizontalPager(paginas, Modifier.fillMaxSize()) { i -> PaginaDoTema(tema, tema.paginas[i]) }
            AcabamentoDoTema(tema, tema.paginas[paginas.currentPage])
        }
        ComCara(tema) { BotoesPrevia("${tema.nome}, ${tema.titulo(tema.paginas[paginas.currentPage])}", voltar, aplicar) }
    }
}

// ------------------------------------------------------------------ ajustes

@Composable
private fun Passo(rotulo: String, valor: String, menos: () -> Unit, mais: () -> Unit) {
    val e = LocalEstilo.current
    if (e.id.visual) { LinhaPasso(rotulo, valor, menos, mais); return }
    Row(
        Modifier.fillMaxWidth().height(10f.cw).cabeNaTela().background(e.cor.cartao, RoundedCornerShape(3f.cw)).border(1.dp, e.cor.borda, RoundedCornerShape(3f.cw)).padding(horizontal = 1.4f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f).padding(start = 1f.cw)) {
            T(rotulo, 2.5f, cor = Color(0xFFC2C9D3), alinhar = TextAlign.Start)
            T(valor, 3.8f, cor = Color.White, peso = FontWeight.Bold, alinhar = TextAlign.Start)
        }
        Box(Modifier.size(7.4f.cw).toque(menos).background(Color(0xFF2A2E35), CircleShape), contentAlignment = Alignment.Center) { Icone(Ic.Menos, 3.4f, Color.White) }
        Spacer(Modifier.width(1.4f.cw))
        Box(Modifier.size(7.4f.cw).toque(mais).background(corAcento(), CircleShape), contentAlignment = Alignment.Center) { Icone(Ic.Mais, 3.4f, Color.Black) }
    }
}

@Composable
private fun Chave(rotulo: String, ligado: Boolean, aoMudar: (Boolean) -> Unit) {
    val e = LocalEstilo.current
    if (e.id.visual) { LinhaChave(rotulo, ligado, aoMudar); return }
    Row(
        Modifier.fillMaxWidth().height(9f.cw).cabeNaTela().background(e.cor.cartao, RoundedCornerShape(3f.cw)).border(1.dp, e.cor.borda, RoundedCornerShape(3f.cw)).padding(horizontal = 2.4f.cw),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        T(rotulo, 3f, Modifier.weight(1f), cor = Color.White, alinhar = TextAlign.Start)
        Interruptor(ligado, cor = corAcento(), aoMudar = aoMudar)
    }
}

@Composable
private fun Secao(t: String) = if (LocalEstilo.current.id.visual) Assunto(t) else T(t.uppercase(), 2.4f, Modifier.fillMaxWidth().padding(top = 1.4f.cw), cor = corAcento(), peso = FontWeight.Bold, espacamentoEm = 0.1f, alinhar = TextAlign.Start)

/** Limites dos alarmes (informativos: não substituem as proteções da máquina). */
@Composable
private fun Limites(fechar: () -> Unit) {
    val a = LocalContexto.current.monitor.ajustes
    Folha("Limites de alerta", fechar) {
        Chave("Alertas ativos", a.alertasAtivos) { a.alertasAtivos = it }
        val v = LocalEstilo.current.id.visual
        Passo(if (v) "Alta, máxima" else "HP máxima", "${F.um(a.limiteHpMax)} psi", { a.limiteHpMax = (a.limiteHpMax - 5).coerceAtLeast(5.0) }, { a.limiteHpMax += 5 })
        Passo(if (v) "Baixa, mínima" else "LP mínima", "${F.um(a.limiteLpMin)} psi", { a.limiteLpMin = (a.limiteLpMin - 5).coerceAtLeast(0.0) }, { a.limiteLpMin += 5 })
        Passo(if (v) "Superaq., mínimo" else "SH mínimo", "${F.um(a.limiteShMin)} K", { a.limiteShMin = (a.limiteShMin - 0.5).coerceAtLeast(0.0) }, { a.limiteShMin = (a.limiteShMin + 0.5).coerceAtMost(a.limiteShMax) })
        Passo(if (v) "Superaq., máximo" else "SH máximo", "${F.um(a.limiteShMax)} K", { a.limiteShMax = (a.limiteShMax - 0.5).coerceAtLeast(a.limiteShMin) }, { a.limiteShMax += 0.5 })
        Passo(if (v) "Sub-resfr., mínimo" else "SC mínimo", "${F.um(a.limiteScMin)} K", { a.limiteScMin = (a.limiteScMin - 0.5).coerceAtLeast(0.0) }, { a.limiteScMin = (a.limiteScMin + 0.5).coerceAtMost(a.limiteScMax) })
        Passo(if (v) "Sub-resfr., máximo" else "SC máximo", "${F.um(a.limiteScMax)} K", { a.limiteScMax = (a.limiteScMax - 0.5).coerceAtLeast(a.limiteScMin) }, { a.limiteScMax += 0.5 })
        val aviso = "Alarmes informativos. Não substituem as proteções da máquina."
        if (LocalEstilo.current.id.visual) Nota(aviso) else T(aviso, 2.4f, cor = Color(0xFFB8C0CC), maxLinhas = 3)
    }
}

/** Vácuo (meta, duração, modo) e estanqueidade. */
@Composable
private fun AjustesTestes(fechar: () -> Unit) {
    val a = LocalContexto.current.monitor.ajustes
    Folha("Vácuo e testes", fechar) {
        Secao("Vacuômetro")
        Passo("Meta", "${a.vacuoMeta.toInt()} mícron", { a.vacuoMeta = (a.vacuoMeta - 50).coerceAtLeast(50.0) }, { a.vacuoMeta = (a.vacuoMeta + 50).coerceAtMost(5000.0) })
        Passo("Duração", "${a.vacuoDuracaoMin} min", { a.vacuoDuracaoMin = (a.vacuoDuracaoMin - 5).coerceAtLeast(5) }, { a.vacuoDuracaoMin = (a.vacuoDuracaoMin + 5).coerceAtMost(240) })
        Chave("Contagem regressiva", a.vacuoModo == "REGRESSIVO") { a.vacuoModo = if (it) "REGRESSIVO" else "CRONO" }
        Secao("Estanqueidade")
        Passo("Duração do ensaio", "${a.estanqDuracaoMin} min", { a.estanqDuracaoMin = (a.estanqDuracaoMin - 5).coerceAtLeast(5) }, { a.estanqDuracaoMin = (a.estanqDuracaoMin + 5).coerceAtMost(1440) })
        Passo("Queda máxima", "${F.um(a.estanqLimite)} psi", { a.estanqLimite = (a.estanqLimite - 1).coerceAtLeast(1.0) }, { a.estanqLimite += 1 })
        Chave("Medir no lado de alta", a.estanqLado == "HP") { a.estanqLado = if (it) "HP" else "LP" }
    }
}

/** O fluido vem do celular (é com ele que EV, CO, SH e SC são calculados). */
@Composable
private fun Fluido(fechar: () -> Unit) {
    val c = LocalContexto.current
    if (LocalEstilo.current.id.visual) {
        Lista("Fluido", fechar) {
            LinhaValor("Em uso", c.fluido)
            Nota("As temperaturas de evaporação e condensação, o superaquecimento e o sub-resfriamento chegam do celular, calculados com este fluido. Para trocar, mude no app do celular.")
        }
        return
    }
    Folha("Fluido", fechar) {
        Spacer(Modifier.height(4f.cw))
        T(c.fluido, 12f, cor = corAcento(), peso = FontWeight.Bold)
        T("Definido no celular", 3.2f, cor = Color.White)
        T("EV, CO, SH e SC chegam calculados pelo celular com este fluido. Para trocar, mude o fluido no app do celular.", 2.6f, cor = Color(0xFFB8C0CC), maxLinhas = 5, alturaLinha = 1.3f)
    }
}
