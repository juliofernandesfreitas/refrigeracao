package app.refrigeracao.campo.relogio.temas

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.dados.AjustesCelular
import app.refrigeracao.campo.relogio.dados.SituacaoCelular
import app.refrigeracao.campo.relogio.dados.TestesCelular
import app.refrigeracao.campo.relogio.monitor.EnviaComando
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Monitor
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import app.refrigeracao.campo.relogio.temas.comum.AvisoComando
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

/** Estados que só existem com os testes no celular: faltou leitura, sem resposta e sem sinal com o teste andando. */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
class CapturasCelularTest {
    private val agora = Cenario.agora

    private fun monitor(t: TemaId, estado: EstadoTeste): Monitor {
        val mon = Cenario.monitor(if (t == TemaId.ORIGINAL) Cenario.original else Cenario.novos, t)
        val ultima = mon.ultima!!
        mon.receberDoCelular(ultima, agora) // sai da demonstração
        fun sit(ms: Long, a: Double, b: Double) = SituacaoCelular(estado, agora - ms, ms, a, b, false, 94_000L)
        mon.receberDoCelular(
            ultima.copy(testes = TestesCelular(sit(900_000, 193.4, 193.0), sit(1_800_000, 900.0, 500.0), sit(600_000, 365.0, 500.0), AjustesCelular.de(mon.ajustes), emptyList(), null)),
            agora,
        )
        return mon
    }

    private fun foto(nome: String, t: TemaId, mon: Monitor, ligado: Boolean, p: Pagina) {
        val c = Contexto(mon, mon.ultima!!, agora, ligado = ligado, demo = false, bateriaRelogio = 78)
        captureRoboImage("build/capturas-celular/${t.name.lowercase()}-$nome.png") {
            TemaRelogio {
                CompositionLocalProvider(LocalContexto provides c, LocalEstilo provides Estilos.de(t)) {
                    Box(Modifier.fillMaxSize()) { PaginaDoTema(t, p); AcabamentoDoTema(t, p.ordinal); AvisoComando(Modifier.align(Alignment.Center)) }
                }
            }
        }
    }

    private fun tema(t: TemaId) {
        val falta = monitor(t, EstadoTeste.Inconclusivo)
        listOf(Pagina.Estanqueidade, Pagina.Vacuometro, Pagina.Elevacao).forEach { foto("falta-${it.name.lowercase()}", t, falta, true, it) }
        foto("semsinal", t, monitor(t, EstadoTeste.Rodando), false, Pagina.Estanqueidade)
        val mudo = monitor(t, EstadoTeste.Pronto).apply { envia = EnviaComando { } }
        mudo.estanqueidade.alternar(agora); mudo.tique(agora + 8_000)
        foto("semresposta", t, mudo, true, Pagina.Estanqueidade)
    }

    @Test fun original() = tema(TemaId.ORIGINAL)
    @Test fun leitura() = tema(TemaId.LEITURA)
    @Test fun samsung01() = tema(TemaId.SAMSUNG_01)
    @Test fun garmin01() = tema(TemaId.GARMIN_01)
    @Test fun outros() = TemaId.entries.forEach { t -> foto("falta-vacuometro", t, monitor(t, EstadoTeste.Inconclusivo), true, Pagina.Vacuometro); foto("falta-elevacao", t, monitor(t, EstadoTeste.Inconclusivo), true, Pagina.Elevacao); foto("falta-estanqueidade", t, monitor(t, EstadoTeste.Inconclusivo), true, Pagina.Estanqueidade) }
}
