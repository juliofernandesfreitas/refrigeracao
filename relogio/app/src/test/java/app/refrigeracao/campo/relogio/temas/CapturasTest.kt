package app.refrigeracao.campo.relogio.temas

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Fotos das 99 telas (9 temas × 11 páginas) no Galaxy Watch 7 de 44 mm (480×480 px, 240 dp), com o
 * cenário fixo de [Cenario]. Saem em app/build/capturas/<tema>/<nn-pagina>.png.
 */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
open class CapturasTest {

    open val pasta = "build/capturas"
    open val tela44 = true
    /** Tamanho do texto (0 Normal, 1 Grande, 2 Máximo). */
    open val nivel = 0

    protected fun tema(t: TemaId) {
        val base = if (t == TemaId.ORIGINAL) Cenario.original else Cenario.novos
        val mon = Cenario.monitor(base, t)
        val c = Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, tela44 = tela44)
        Pagina.entries.forEach { p ->
            captureRoboImage("$pasta/${t.name.lowercase()}/${"%02d".format(p.ordinal + 1)}-${p.name.lowercase()}.png") {
                TemaRelogio {
                    CompositionLocalProvider(LocalContexto provides c, app.refrigeracao.campo.relogio.tema.LocalNivelTexto provides nivel) {
                        Box(Modifier.fillMaxSize()) {
                            PaginaDoTema(t, p)
                            AcabamentoDoTema(t, p.ordinal)
                        }
                    }
                }
            }
        }
    }

    @Test fun original() = tema(TemaId.ORIGINAL)
    @Test fun leitura() = tema(TemaId.LEITURA)
    @Test fun samsung01() = tema(TemaId.SAMSUNG_01)
    @Test fun samsung02() = tema(TemaId.SAMSUNG_02)
    @Test fun samsung03() = tema(TemaId.SAMSUNG_03)
    @Test fun samsung04() = tema(TemaId.SAMSUNG_04)
    @Test fun samsung05() = tema(TemaId.SAMSUNG_05)
    @Test fun garmin01() = tema(TemaId.GARMIN_01)
    @Test fun garmin03() = tema(TemaId.GARMIN_03)
    @Test fun garmin05() = tema(TemaId.GARMIN_05)
}

/** As mesmas 99 telas no Galaxy Watch 7 de 40 mm (432×432 px, 216 dp). */
@Config(sdk = [35], qualifiers = "w216dp-h216dp-round-xhdpi")
class Capturas40mmTest : CapturasTest() {
    override val pasta = "build/capturas-40mm"
    override val tela44 = false
}

/** As 99 telas em 44 mm com o texto no tamanho Máximo (Sistema → Tamanho do texto). */
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
class CapturasMaximoTest : CapturasTest() {
    override val pasta = "build/capturas-maximo"
    override val nivel = 2
}
