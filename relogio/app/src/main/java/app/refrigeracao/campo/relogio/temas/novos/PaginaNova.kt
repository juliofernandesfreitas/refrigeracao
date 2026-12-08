package app.refrigeracao.campo.relogio.temas.novos

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import app.refrigeracao.campo.relogio.tema.LocalCw
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.comum.LocalEscalaTexto

/** As 11 páginas dos temas Samsung/Garmin. Cada uma lê o estilo do tema em LocalEstilo. */
@Composable
fun PaginaNova(p: Pagina) {
    // As páginas de teste, alertas e sistema das referências ocupam a tela até embaixo: aumenta a
    // unidade de medida (1% da largura) dessas páginas em vez de redesenhar cada medida.
    val zoom = when (p) {
        Pagina.Estanqueidade -> 1.1f
        Pagina.Elevacao -> 1.22f
        Pagina.Alertas -> 1.12f
        Pagina.Sistema -> 1.1f
        else -> 1f
    }
    // As referências Samsung/Garmin usam letra um pouco maior que a medida base dos componentes.
    CompositionLocalProvider(LocalEscalaTexto provides 1.08f, LocalCw provides LocalCw.current * zoom) {
        when (p) {
            Pagina.Painel -> PainelNovo()
            Pagina.Manifold -> ManifoldNovo()
            Pagina.Manifold02 -> Manifold02Novo()
            Pagina.Temperaturas -> TemperaturasNovo()
            Pagina.Estanqueidade -> EstanqueidadeNovo()
            Pagina.Vacuometro -> VacuometroNovo()
            Pagina.Elevacao -> ElevacaoNovo()
            Pagina.Alertas -> AlertasNovo()
            Pagina.Sistema -> SistemaNovo()
            Pagina.Tile -> TileNovo()
            Pagina.Mostrador -> MostradorNovo()
        }
    }
}
