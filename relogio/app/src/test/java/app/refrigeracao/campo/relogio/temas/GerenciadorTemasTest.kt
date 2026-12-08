package app.refrigeracao.campo.relogio.temas

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * O gerenciador de temas de ponta a ponta no app real (AppRelogio): abrir pela página Sistema,
 * pré-visualizar, aplicar (gravado nos ajustes) e restaurar o original, sem parar cronômetro nem testes.
 */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
class GerenciadorTemasTest {

    @get:Rule val regra = createComposeRule()

    @Test
    fun aplicarEPreservarEstado() {
        val mon = Cenario.monitor(Cenario.novos, TemaId.SAMSUNG_01)
        val crono = mon.cronometro.segundos(Cenario.agora)
        val estanq = mon.estanqueidade.cronometro.rodando
        regra.setContent {
            TemaRelogio {
                AppRelogio(
                    contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) },
                    paginaInicial = Pagina.Sistema.ordinal,
                )
            }
        }
        // Sistema → Tema: abre o gerenciador.
        regra.onNodeWithText("Tema").performClick()
        regra.waitForIdle()
        regra.onNodeWithText("Toque para pré-visualizar").assertExists()
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/01-lista.png")

        // Toca no Garmin 03: pré-visualização, ainda sem aplicar.
        regra.onAllNodesWithText(TemaId.GARMIN_03.nome)[0].performScrollTo().performClick()
        regra.waitForIdle()
        assertEquals(TemaId.SAMSUNG_01.name, mon.ajustes.tema)
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/02-previa.png")

        // Aplicar: grava o tema; cronômetro e teste continuam como estavam.
        regra.onNodeWithText("Aplicar").performClick()
        regra.waitForIdle()
        assertEquals(TemaId.GARMIN_03.name, mon.ajustes.tema)
        assertEquals(crono, mon.cronometro.segundos(Cenario.agora))
        assertTrue(mon.cronometro.rodando)
        assertEquals(estanq, mon.estanqueidade.cronometro.rodando)
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/03-aplicado.png")

        // Restaurar original.
        regra.onNodeWithText("Tema").performClick()
        regra.waitForIdle()
        regra.onNodeWithText("Restaurar original").performScrollTo().performClick()
        regra.waitForIdle()
        assertEquals(TemaId.ORIGINAL.name, mon.ajustes.tema)
        assertTrue(mon.cronometro.rodando)
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/04-original.png")
    }

    @Test
    fun listaAbreNaPrimeiraVez() {
        val mon = Cenario.monitor(Cenario.novos, TemaId.ORIGINAL)
        mon.ajustes.temasApresentados = false
        regra.setContent {
            TemaRelogio {
                AppRelogio(contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) })
            }
        }
        regra.waitForIdle()
        regra.onNodeWithText("Toque para pré-visualizar").assertExists()
        assertTrue(mon.ajustes.temasApresentados)
    }

    @Test
    fun tamanhoDoTextoNoSistema() {
        val mon = Cenario.monitor(Cenario.novos, TemaId.SAMSUNG_01)
        regra.setContent {
            TemaRelogio {
                AppRelogio(
                    contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) },
                    paginaInicial = Pagina.Sistema.ordinal,
                )
            }
        }
        regra.onNodeWithText("Tamanho do texto").performClick()
        regra.waitForIdle()
        assertEquals(1, mon.ajustes.tamanhoTexto)
        regra.onNodeWithText("Grande").assertExists()
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/05-sistema-grande.png")
    }
}
