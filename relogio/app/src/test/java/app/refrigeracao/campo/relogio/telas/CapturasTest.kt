package app.refrigeracao.campo.relogio.telas

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import app.refrigeracao.campo.relogio.tema.PontosPagina
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Fotos das telas no tamanho do Galaxy Watch 7 de 44 mm (480×480 px, 240 dp).
 * Saem em app/build/capturas/ e a montagem do GitHub guarda como artefato.
 */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
class CapturasTest {

    private fun foto(nome: String, pagina: Int, conteudo: @Composable () -> Unit) =
        captureRoboImage("build/capturas/$nome.png") {
            TemaRelogio {
                Box(Modifier.fillMaxSize()) {
                    conteudo()
                    PontosPagina(2, pagina)
                }
            }
        }

    @Test fun manifoldDemo() = foto("manifold-demo", 0) {
        TelaManifold(LeiturasDemo, "02:00", ligado = false, demo = true, agora = 0L)
    }

    @Test fun manifoldLigado() = foto("manifold-ligado", 0) {
        TelaManifold(LeiturasDemo, "14:32", ligado = true, demo = false, agora = 0L)
    }

    @Test fun manifoldSemSinal() = foto("manifold-sem-sinal", 0) {
        TelaManifold(LeiturasDemo, "14:32", ligado = false, demo = false, agora = 0L)
    }

    @Test fun sistema() = foto("sistema", 1) {
        TelaSistema("14:32", ligado = true, demo = false) {}
    }
}
