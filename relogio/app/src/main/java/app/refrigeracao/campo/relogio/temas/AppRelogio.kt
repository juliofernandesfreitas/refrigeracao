package app.refrigeracao.campo.relogio.temas

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import app.refrigeracao.campo.relogio.tema.PontosPagina
import app.refrigeracao.campo.relogio.temas.comum.AvisoComando
import app.refrigeracao.campo.relogio.temas.comum.Moldura
import app.refrigeracao.campo.relogio.temas.comum.PontosCurvos
import app.refrigeracao.campo.relogio.temas.garmin.PaginaGarmin
import app.refrigeracao.campo.relogio.temas.leitura.PaginaLeitura
import app.refrigeracao.campo.relogio.temas.original.PaginaOriginal
import app.refrigeracao.campo.relogio.temas.samsung.PaginaSamsung
import app.refrigeracao.campo.relogio.temas.visual.AlarmeNaTela
import app.refrigeracao.campo.relogio.temas.visual.AlarmeVisual
import app.refrigeracao.campo.relogio.temas.visual.ComCara
import app.refrigeracao.campo.relogio.temas.visual.PaginaVisual
import app.refrigeracao.campo.relogio.temas.visual.PontinhosVisual
import kotlinx.coroutines.launch

/** Uma página de um tema, com o estilo do tema (sem moldura nem pontinhos). */
@Composable
fun PaginaDoTema(tema: TemaId, p: Pagina) {
    CompositionLocalProvider(LocalEstilo provides Estilos.de(tema)) {
        when {
            tema == TemaId.ORIGINAL -> PaginaOriginal(p)
            tema == TemaId.LEITURA -> PaginaLeitura(p)
            tema.visual -> PaginaVisual(tema, p)
            tema.samsung -> PaginaSamsung(p)
            else -> PaginaGarmin(p)
        }
    }
}

/** Moldura e pontinhos de página de um tema (por cima das páginas). No alicate a borda é o arco da escala. */
@Composable
fun AcabamentoDoTema(tema: TemaId, pagina: Pagina) {
    val total = tema.paginas.size
    val atual = tema.paginas.indexOf(pagina)
    CompositionLocalProvider(LocalEstilo provides Estilos.de(tema)) {
        Box(Modifier.fillMaxSize()) {
            if (tema.visual) PontinhosVisual(tema, pagina)
            else if (tema == TemaId.ORIGINAL) PontosPagina(total, atual)
            else if (tema == TemaId.LEITURA) PontosCurvos(total, atual)
            else { if (pagina != Pagina.Alicate) Moldura(); PontosCurvos(total, atual) }
        }
    }
}

/**
 * Raiz das telas: as páginas do tema escolhido no pager (deslizar ou girar o aro) e as telas sobrepostas
 * (gerenciador de temas, limites, ajustes). Trocar de tema só troca o desenho: a página atual, o monitor,
 * cronômetros e testes continuam.
 */
@Composable
fun AppRelogio(contexto: (Acoes) -> Contexto, paginaInicial: Pagina = Pagina.Painel, abrirAtualizacao: () -> Unit = {}) {
    var pagina by rememberSaveable { mutableStateOf(paginaInicial) }
    var irPara by remember { mutableStateOf<(Pagina) -> Unit>({}) }
    val alarme = remember { AlarmeNaTela() }
    val escopo = rememberCoroutineScope()
    var sobreposta by rememberSaveable { mutableStateOf<Sobreposta?>(null) }
    val acoes = remember {
        Acoes(
            irPara = { p -> irPara(p) },
            abrir = { s -> sobreposta = s },
            abrirAtualizacao = abrirAtualizacao,
        )
    }
    val c = contexto(acoes)
    val tema = TemaId.de(c.monitor.ajustes.tema)
    // Cada família de temas tem a sua lista de páginas: ao trocar, continua na página que mostra a mesma coisa.
    val lista = tema.paginas
    val paginas = key(tema.visual) { rememberPagerState(lista.indexOf(tema.equivalente(pagina))) { lista.size } }
    LaunchedEffect(paginas) {
        irPara = { p -> escopo.launch { paginas.animateScrollToPage(lista.indexOf(tema.equivalente(p))) } }
        snapshotFlow { paginas.currentPage }.collect { pagina = lista[it] }
    }
    val foco = remember { FocusRequester() }
    var giro by remember { mutableFloatStateOf(0f) }

    // Primeira abertura depois da atualização: mostra a lista dos temas uma vez.
    LaunchedEffect(Unit) {
        val aj = c.monitor.ajustes
        if (!aj.temasApresentados) { aj.temasApresentados = true; sobreposta = Sobreposta.Temas }
    }

    CompositionLocalProvider(
        LocalContexto provides c,
        LocalEstilo provides Estilos.de(tema),
        app.refrigeracao.campo.relogio.tema.LocalNivelTexto provides c.monitor.ajustes.tamanhoTexto.coerceIn(0, 2),
    ) {
        Box(
            Modifier.fillMaxSize()
                .onRotaryScrollEvent { e ->
                    // Aro giratório (touch bezel do Galaxy Watch): um "clique" de aro troca de página.
                    giro += e.verticalScrollPixels
                    if (kotlin.math.abs(giro) > 48f && sobreposta == null) {
                        val alvo = (paginas.currentPage + if (giro > 0) 1 else -1).coerceIn(0, lista.lastIndex)
                        escopo.launch { paginas.animateScrollToPage(alvo) }
                        giro = 0f
                    }
                    true
                }
                .focusRequester(foco).focusable(),
        ) {
            HorizontalPager(paginas, Modifier.fillMaxSize(), beyondViewportPageCount = 0, key = { it }) { i ->
                PaginaDoTema(tema, lista[i])
            }
            AcabamentoDoTema(tema, lista[paginas.currentPage])
            AvisoComando(Modifier.align(Alignment.Center))
            sobreposta?.let { s ->
                BackHandler { sobreposta = null }
                if (tema.visual) ComCara(tema) { TelaSobreposta(s) { sobreposta = null } } else TelaSobreposta(s) { sobreposta = null }
            }
            // Pressão de alta acima do limite: nos temas visuais o aviso toma a tela, com qualquer página aberta.
            val ativas = c.monitor.alertas.ativas
            SideEffect { alarme.conferir(ativas, c.agora) }
            if (tema.visual && c.m?.pAlta != null && alarme.mostrar(ativas, c.monitor.estanqueidade.cronometro.rodando)) {
                BackHandler { alarme.fechar(c.agora) }
                AlarmeVisual(tema) { alarme.fechar(c.agora) }
            }
        }
    }
    LaunchedEffect(Unit) { runCatching { foco.requestFocus() } }
}
