package app.refrigeracao.campo.relogio.temas.novos

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.comum.LocalEscalaTexto

/** As 11 páginas dos temas Samsung/Garmin. Cada uma lê o estilo do tema em LocalEstilo. */
@Composable
fun PaginaNova(p: Pagina) {
    // As referências Samsung/Garmin usam letra um pouco maior que a medida base dos componentes.
    CompositionLocalProvider(LocalEscalaTexto provides 1.08f) {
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
