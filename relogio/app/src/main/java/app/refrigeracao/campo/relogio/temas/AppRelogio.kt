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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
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
import kotlinx.coroutines.launch

/** Uma página de um tema, com o estilo do tema (sem moldura nem pontinhos). */
@Composable
fun PaginaDoTema(tema: TemaId, p: Pagina) {
    CompositionLocalProvider(LocalEstilo provides Estilos.de(tema)) {
        when {
            tema == TemaId.ORIGINAL -> PaginaOriginal(p)
            tema == TemaId.LEITURA -> PaginaLeitura(p)
            tema.samsung -> PaginaSamsung(p)
            else -> PaginaGarmin(p)
        }
    }
}

/** Moldura e pontinhos de página de um tema (por cima das páginas). No alicate a borda é o arco da escala. */
@Composable
fun AcabamentoDoTema(tema: TemaId, pagina: Int) {
    CompositionLocalProvider(LocalEstilo provides Estilos.de(tema)) {
        Box(Modifier.fillMaxSize()) {
            if (tema == TemaId.ORIGINAL) PontosPagina(Pagina.entries.size, pagina)
            else if (tema == TemaId.LEITURA) PontosCurvos(Pagina.entries.size, pagina)
            else { if (Pagina.entries[pagina] != Pagina.Alicate) Moldura(); PontosCurvos(Pagina.entries.size, pagina) }
        }
    }
}

/**
 * Raiz das telas: 11 páginas no pager (deslizar ou girar o aro), no tema escolhido, e as telas sobrepostas
 * (gerenciador de temas, limites, ajustes). Trocar de tema só troca o desenho: a página atual, o monitor,
 * cronômetros e testes continuam.
 */
@Composable
fun AppRelogio(contexto: (Acoes) -> Contexto, paginaInicial: Int = 0, abrirAtualizacao: () -> Unit = {}) {
    val paginas = rememberPagerState(paginaInicial) { Pagina.entries.size }
    val escopo = rememberCoroutineScope()
    var sobreposta by rememberSaveable { mutableStateOf<Sobreposta?>(null) }
    val acoes = remember {
        Acoes(
            irPara = { p -> escopo.launch { paginas.animateScrollToPage(p.ordinal) } },
            abrir = { s -> sobreposta = s },
            abrirAtualizacao = abrirAtualizacao,
        )
    }
    val c = contexto(acoes)
    val tema = TemaId.de(c.monitor.ajustes.tema)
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
                        val alvo = (paginas.currentPage + if (giro > 0) 1 else -1).coerceIn(0, Pagina.entries.lastIndex)
                        escopo.launch { paginas.animateScrollToPage(alvo) }
                        giro = 0f
                    }
                    true
                }
                .focusRequester(foco).focusable(),
        ) {
            HorizontalPager(paginas, Modifier.fillMaxSize(), beyondViewportPageCount = 0, key = { it }) { i ->
                PaginaDoTema(tema, Pagina.entries[i])
            }
            AcabamentoDoTema(tema, paginas.currentPage)
            AvisoComando(Modifier.align(Alignment.Center))
            sobreposta?.let { s ->
                BackHandler { sobreposta = null }
                TelaSobreposta(s) { sobreposta = null }
            }
        }
    }
    LaunchedEffect(Unit) { runCatching { foco.requestFocus() } }
}
