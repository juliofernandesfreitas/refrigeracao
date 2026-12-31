package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import app.refrigeracao.campo.relogio.tema.LocalNivelTexto
import app.refrigeracao.campo.relogio.temas.LocalContexto
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.TemaId
import app.refrigeracao.campo.relogio.temas.comum.LocalEscalaTexto
import app.refrigeracao.campo.relogio.temas.comum.visorAlicate
import app.refrigeracao.campo.relogio.temas.paginas

/** Letra e cores do tema para tudo o que estiver dentro. A letra já é grande: o "Tamanho do texto" não muda nada aqui. */
@Composable
fun ComCara(tema: TemaId, conteudo: @Composable () -> Unit) = CompositionLocalProvider(
    LocalCara provides Caras.de(tema, LocalContexto.current.monitor.ajustes.economia),
    LocalNivelTexto provides 0, LocalEscalaTexto provides 1f, content = conteudo,
)

/** Páginas dos temas Aro, Cor cheia, Ciclo e Manômetro. */
@Composable
fun PaginaVisual(tema: TemaId, p: Pagina) = ComCara(tema) {
    val c = LocalContexto.current
    Box(Modifier.fillMaxSize().background(LocalCara.current.fundo)) {
        when (p) {
            Pagina.Manifold, Pagina.Temperaturas -> PaginaMedidas()
            Pagina.Alertas -> PaginaAlertas()
            Pagina.Sistema -> PaginaAjustes()
            Pagina.Manifold02 -> {
                when (tema) { TemaId.CHEIA -> CheiaFaixas(c); TemaId.CICLO -> CicloFaixas(c); TemaId.MANOMETRO -> ManometroFaixas(c); else -> AroFaixas(c) }
                Toque(40f, 80f, 400f, 340f) { c.acoes.irPara(Pagina.Manifold) }
            }
            Pagina.Vacuometro, Pagina.Estanqueidade -> {
                val v = if (p == Pagina.Vacuometro) visorVacuo(c) else visorEstanq(c)
                when (tema) { TemaId.CHEIA -> CheiaTeste(c, v); TemaId.CICLO -> CicloTeste(c, v); TemaId.MANOMETRO -> ManometroTeste(c, v); else -> AroTeste(c, v) }
            }
            Pagina.Alicate -> {
                val v = visorAlicate(c.leituras.alicate, c.textoSemSinal.takeIf { c.semSinal }, c.demo, c.idade, c.pelaInternet)
                when (tema) { TemaId.CHEIA -> CheiaAlicate(c, v); TemaId.CICLO -> CicloAlicate(v); TemaId.MANOMETRO -> ManometroAlicate(v); else -> AroAlicate(v) }
            }
            Pagina.Painel, Pagina.Tile, Pagina.Mostrador -> {
                when (tema) { TemaId.CHEIA -> CheiaPainel(c); TemaId.CICLO -> CicloPainel(c); TemaId.MANOMETRO -> ManometroPainel(c); else -> AroPainel(c) }
                Toque(40f, 80f, 400f, 340f) { c.acoes.irPara(Pagina.Manifold) }
            }
        }
        // No alicate o aviso já está no lugar do mínimo e do máximo; nas listas, na linha "Celular".
        if (c.semSinal && p != Pagina.Alicate) when {
            p == Pagina.Manifold || p == Pagina.Temperaturas || p == Pagina.Alertas || p == Pagina.Sistema -> {}
            p == Pagina.Vacuometro || p == Pagina.Estanqueidade -> SemSinalVisual(c.textoSemSinal, 306f, 52f)
            // Em cima de números que já estão vazios.
            tema == TemaId.CICLO -> SemSinalVisual(c.textoSemSinal, if (p == Pagina.Manifold02) 240f else 250f, 68f)
            tema == TemaId.MANOMETRO -> SemSinalVisual(c.textoSemSinal, 316f, 64f)
            tema == TemaId.CHEIA -> SemSinalVisual(c.textoSemSinal, 392f, 100f)
            else -> SemSinalVisual(c.textoSemSinal, 356f, 76f)
        }
    }
}

@Composable
private fun SemSinalVisual(texto: String, cy: Float, h: Float) {
    val cara = LocalCara.current
    val ambar = Color(0xFFFFB03A); val preto = Color(0xFF1A1300)
    // Na Cor cheia o bloco já pode ser amarelo: aí o aviso é preto com letra âmbar.
    if (cara.canto == 0f) Botao(texto, 240f, cy, 350f, h, preto, ambar, 34f) {} else Botao(texto, 240f, cy, 350f, h, ambar, preto, if (cara.larguraFixa) 30f else 28f) {}
}

/** Alarme de alta por cima de tudo, até tocar em Fechar. */
@Composable
fun AlarmeVisual(tema: TemaId, fechar: () -> Unit) = ComCara(tema) {
    val c = LocalContexto.current
    Box(Modifier.fillMaxSize().background(Color.Black)) {
        // Por baixo dos botões: o arrasto e o toque não chegam às páginas.
        Toque(0f, 0f, GRADE, GRADE) {}
        when (tema) { TemaId.CHEIA -> CheiaAlarme(c, fechar); TemaId.CICLO -> CicloAlarme(c, fechar); TemaId.MANOMETRO -> ManometroAlarme(c, fechar); else -> AroAlarme(c, fechar) }
    }
}

@Composable
fun PontinhosVisual(tema: TemaId, pagina: Pagina) = ComCara(tema) {
    val cara = LocalCara.current
    val paginas = tema.paginas
    Desenho { pontinhos(paginas.size, paginas.indexOf(pagina), cara.raioPontinhos, cara.tinta, cara.pontinho) }
}
