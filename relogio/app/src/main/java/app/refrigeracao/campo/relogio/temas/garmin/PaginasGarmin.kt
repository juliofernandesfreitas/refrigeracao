package app.refrigeracao.campo.relogio.temas.garmin

import androidx.compose.runtime.Composable
import app.refrigeracao.campo.relogio.temas.Pagina
import app.refrigeracao.campo.relogio.temas.novos.PaginaNova

/**
 * Temas Garmin 01, 03 e 05: só a identidade visual (grafite e laranja, itálicos, chevrons, aro taquimétrico).
 * O aparelho continua sendo o Galaxy Watch 7: nada de botões físicos ou marca Garmin desenhados.
 */
@Composable
fun PaginaGarmin(p: Pagina) = PaginaNova(p)
