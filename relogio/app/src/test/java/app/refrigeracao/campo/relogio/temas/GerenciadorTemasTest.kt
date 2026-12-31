package app.refrigeracao.campo.relogio.temas

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.monitor.Ajustes
import app.refrigeracao.campo.relogio.monitor.ArmazemMemoria
import org.junit.Assert.assertFalse
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.click
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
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
                    paginaInicial = Pagina.Sistema,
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

    /** Do tema antigo para um dos visuais e de volta: a lista de páginas muda, a página continua a mesma. */
    @Test
    fun trocaParaTemaVisual() {
        val mon = Cenario.monitor(Cenario.original, TemaId.SAMSUNG_01)
        regra.setContent {
            TemaRelogio {
                AppRelogio(
                    contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) },
                    paginaInicial = Pagina.Sistema,
                )
            }
        }
        regra.onNodeWithText("Tema").performClick()
        regra.waitForIdle()
        regra.onNodeWithText(TemaId.ARO.nome).performScrollTo().performClick()
        regra.waitForIdle()
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/06-previa-aro.png")
        regra.onNodeWithText("Aplicar").performClick()
        regra.waitForIdle()
        assertEquals(TemaId.ARO.name, mon.ajustes.tema)
        regra.onNodeWithText("Ajustes").assertExists()
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/07-aro-ajustes.png")

        // A lista de temas também abre no desenho novo, e volta para um antigo.
        regra.onNodeWithText("Tema").performClick()
        regra.waitForIdle()
        regra.onNodeWithText("Toque para pré-visualizar").assertExists()
        regra.onRoot().captureRoboImage("build/capturas/gerenciador/08-lista-aro.png")
        regra.onNodeWithText(TemaId.LEITURA.nome).performScrollTo().performClick()
        regra.waitForIdle()
        regra.onNodeWithText("Aplicar").performClick()
        regra.waitForIdle()
        assertEquals(TemaId.LEITURA.name, mon.ajustes.tema)
        regra.onNodeWithText("Sistema").assertExists()
    }

    /** Pressão de alta acima do limite toma a tela; Fechar tira o aviso e ele não volta enquanto a pressão não baixar. */
    @Test
    fun alarmeDeAltaNaTelaInteira() {
        val mon = Cenario.monitor(Cenario.original, TemaId.ARO)
        mon.estanqueidade.zerar()
        regra.setContent {
            TemaRelogio { AppRelogio(contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) }) }
        }
        regra.onNodeWithText("Alta acima do limite").assertDoesNotExist()
        val alta = mon.ultima!!.let { it.copy(manifold = it.manifold!!.copy(pAlta = 462.0)) }
        regra.runOnIdle { mon.registrar(alta, Cenario.agora) }
        regra.onNodeWithText("Alta acima do limite").assertExists()
        regra.onAllNodesWithText("462,0").onFirst().assertExists()
        regra.runOnIdle { mon.ajustes.casaDecimal = false }
        regra.onAllNodesWithText("462").onFirst().assertExists()
        regra.onRoot().performTouchInput { click(androidx.compose.ui.geometry.Offset(width * 0.5f, height * 381f / 480f)) }
        regra.waitForIdle()
        regra.onNodeWithText("Alta acima do limite").assertDoesNotExist()
        regra.runOnIdle { mon.registrar(alta, Cenario.agora) }
        regra.onNodeWithText("Alta acima do limite").assertDoesNotExist()
    }

    /** A casa decimal da pressão vem ligada, e a escolha fica guardada no relógio. */
    @Test
    fun casaDecimalFicaGuardada() {
        val armazem = ArmazemMemoria()
        assertTrue(Ajustes(armazem).casaDecimal)
        Ajustes(armazem).casaDecimal = false
        assertFalse(Ajustes(armazem).casaDecimal)
    }

    /** Os quatro desenhos da página de ajustes têm a chave. */
    @Test
    fun casaDecimalNosAjustesDeTodosOsTemas() {
        val mon = Cenario.monitor(Cenario.original, TemaId.ARO)
        var tema by mutableStateOf(TemaId.ORIGINAL)
        regra.setContent {
            TemaRelogio {
                val c = Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78)
                CompositionLocalProvider(LocalContexto provides c, LocalEstilo provides Estilos.de(tema)) { key(tema) { PaginaDoTema(tema, Pagina.Sistema) } }
            }
        }
        for (t in listOf(TemaId.ORIGINAL, TemaId.ARO, TemaId.SAMSUNG_01, TemaId.LEITURA)) {
            regra.runOnIdle { tema = t }
            regra.onNodeWithText("Casa decimal", useUnmergedTree = true).assertExists()
        }
    }

    @Test
    fun tamanhoDoTextoNoSistema() {
        val mon = Cenario.monitor(Cenario.novos, TemaId.SAMSUNG_01)
        regra.setContent {
            TemaRelogio {
                AppRelogio(
                    contexto = { a -> Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, acoes = a) },
                    paginaInicial = Pagina.Sistema,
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
