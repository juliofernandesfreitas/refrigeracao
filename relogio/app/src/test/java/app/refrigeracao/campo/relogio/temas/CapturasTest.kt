package app.refrigeracao.campo.relogio.temas

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.dados.AjustesCelular
import app.refrigeracao.campo.relogio.dados.Alicate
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
 * Fotos das telas de todos os temas no Galaxy Watch 7 de 44 mm (480×480 px, 240 dp), com o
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
        val base = if (t == TemaId.ORIGINAL || t.visual) Cenario.original else Cenario.novos
        val mon = Cenario.monitor(base, t)
        val c = Contexto(mon, mon.ultima!!, Cenario.agora, ligado = true, demo = false, bateriaRelogio = 78, tela44 = tela44)
        t.paginas.forEachIndexed { i, p ->
            captureRoboImage("$pasta/${t.name.lowercase()}/${"%02d".format(i + 1)}-${p.name.lowercase()}.png") {
                TemaRelogio {
                    CompositionLocalProvider(LocalContexto provides c, app.refrigeracao.campo.relogio.tema.LocalNivelTexto provides nivel) {
                        Box(Modifier.fillMaxSize()) {
                            PaginaDoTema(t, p)
                            AcabamentoDoTema(t, p)
                        }
                    }
                }
            }
        }
    }

    @Test fun original() = tema(TemaId.ORIGINAL)
    @Test fun leitura() = tema(TemaId.LEITURA)
    @Test fun aro() = tema(TemaId.ARO)
    @Test fun cheia() = tema(TemaId.CHEIA)
    @Test fun ciclo() = tema(TemaId.CICLO)
    @Test fun manometro() = tema(TemaId.MANOMETRO)
    @Test fun samsung01() = tema(TemaId.SAMSUNG_01)
    @Test fun samsung02() = tema(TemaId.SAMSUNG_02)
    @Test fun samsung03() = tema(TemaId.SAMSUNG_03)
    @Test fun samsung04() = tema(TemaId.SAMSUNG_04)
    @Test fun samsung05() = tema(TemaId.SAMSUNG_05)
    @Test fun garmin01() = tema(TemaId.GARMIN_01)
    @Test fun garmin03() = tema(TemaId.GARMIN_03)
    @Test fun garmin05() = tema(TemaId.GARMIN_05)
}

/** As mesmas telas no Galaxy Watch 7 de 40 mm (432×432 px, 216 dp). */
@Config(sdk = [35], qualifiers = "w216dp-h216dp-round-xhdpi")
class Capturas40mmTest : CapturasTest() {
    override val pasta = "build/capturas-40mm"
    override val tela44 = false
}

/** As telas em 44 mm com o texto no tamanho Máximo (Sistema → Tamanho do texto). */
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
        val mon = Cenario.monitor(if (t == TemaId.ORIGINAL || t.visual) Cenario.original else Cenario.novos, t)
        val ultima = mon.ultima!!
        mon.receberDoCelular(ultima, agora) // sai da demonstração
        fun sit(ms: Long, a: Double, b: Double) = SituacaoCelular(estado, agora - ms, ms, a, b, false, 94_000L)
        mon.receberDoCelular(
            ultima.copy(testes = TestesCelular(sit(900_000, 193.4, 193.0), sit(1_800_000, 900.0, 500.0), AjustesCelular.de(mon.ajustes), emptyList(), null)),
            agora,
        )
        return mon
    }

    private fun foto(nome: String, t: TemaId, mon: Monitor, ligado: Boolean, p: Pagina) {
        mon.semSinal = !ligado
        val c = Contexto(mon, mon.ultima!!, agora, ligado = ligado, demo = false, bateriaRelogio = 78, avisosLigados = false)
        captureRoboImage("build/capturas-celular/${t.name.lowercase()}-$nome.png") {
            TemaRelogio {
                CompositionLocalProvider(LocalContexto provides c, LocalEstilo provides Estilos.de(t)) {
                    Box(Modifier.fillMaxSize()) { PaginaDoTema(t, p); AcabamentoDoTema(t, p); AvisoComando(Modifier.align(Alignment.Center)) }
                }
            }
        }
    }

    private fun tema(t: TemaId) {
        val falta = monitor(t, EstadoTeste.Inconclusivo)
        listOf(Pagina.Estanqueidade, Pagina.Vacuometro).forEach { foto("falta-${it.name.lowercase()}", t, falta, true, it) }
        listOf(Pagina.Estanqueidade, Pagina.Painel, Pagina.Tile, Pagina.Mostrador).filter { it in t.paginas }.forEach { foto("semsinal-${it.name.lowercase()}", t, monitor(t, EstadoTeste.Rodando), false, it) }
        foto("avisos-desligados", t, falta, true, Pagina.Alertas)
        val mudo = monitor(t, EstadoTeste.Pronto).apply { envia = EnviaComando { } }
        mudo.estanqueidade.alternar(agora); mudo.tique(agora + 8_000)
        foto("semresposta", t, mudo, true, Pagina.Estanqueidade)
    }

    @Test fun original() = tema(TemaId.ORIGINAL)
    @Test fun leitura() = tema(TemaId.LEITURA)
    @Test fun aro() = tema(TemaId.ARO)
    @Test fun cheia() = tema(TemaId.CHEIA)
    @Test fun ciclo() = tema(TemaId.CICLO)
    @Test fun manometro() = tema(TemaId.MANOMETRO)
    @Test fun samsung01() = tema(TemaId.SAMSUNG_01)
    @Test fun garmin01() = tema(TemaId.GARMIN_01)
    @Test fun outros() = TemaId.entries.filterNot { it.visual }.forEach { t -> foto("semsinal-mostrador", t, monitor(t, EstadoTeste.Rodando), false, Pagina.Mostrador); foto("falta-vacuometro", t, monitor(t, EstadoTeste.Inconclusivo), true, Pagina.Vacuometro); foto("falta-estanqueidade", t, monitor(t, EstadoTeste.Inconclusivo), true, Pagina.Estanqueidade) }
}

/** Página do alicate: as cinco medições e os casos especiais, em todos os tipos de desenho, em 40 mm (a tela mais apertada). */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w216dp-h216dp-round-xhdpi")
class CapturasAlicateTest {
    private val aac = Cenario.alicate
    private val casos = mapOf(
        "1-aac" to aac,
        "2-adc" to Alicate(true, "adc", "Corrente contínua", "-108,52", -108.52, "A", 2, 200.0, -128.1, 9.4, auto = true),
        "3-vac" to Alicate(true, "vac", "Tensão alternada", "221,4", 221.4, "V", 1, 1000.0, 218.6, 224.0, auto = true),
        "4-vdc" to Alicate(true, "vdc", "Tensão contínua", "24,310", 24.31, "V", 3, 200.0, 24.02, 24.6, auto = true),
        "5-ohm" to Alicate(true, "ohm", "Resistência", "12,60", 12.6, "kΩ", 2, 200.0, 12.4, 12.9, auto = true),
        "6-hold" to aac.copy(avisos = setOf("HOLD", "REL", "BATERIA")),
        "7-ol" to Alicate(true, "ohm", "Resistência", "OL", null, "MΩ", 2, 20.0),
        "8-borne" to aac.copy(avisos = setOf("BORNE")),
        "c-max" to aac.copy(avisos = setOf("MAX", "BATERIA")),
        "9-cap" to Alicate(true, "cap", "Capacitância", "35,20", 35.2, "µF", 2, 200.0, 35.1, 35.3),
        "a-desligado" to null,
    )

    private fun foto(nome: String, t: TemaId, a: Alicate?, ligado: Boolean = true, internet: Boolean = false) {
        val mon = Cenario.monitor(Cenario.novos, t)
        val c = Contexto(mon, mon.ultima!!.copy(alicate = a, internet = internet, momento = Cenario.agora - 3_000), Cenario.agora, ligado = ligado, demo = false, bateriaRelogio = 78, tela44 = false, idade = 3_000)
        captureRoboImage("build/capturas-alicate/${t.name.lowercase()}-$nome.png") {
            TemaRelogio {
                CompositionLocalProvider(LocalContexto provides c) {
                    Box(Modifier.fillMaxSize()) { PaginaDoTema(t, Pagina.Alicate); AcabamentoDoTema(t, Pagina.Alicate) }
                }
            }
        }
    }

    private fun tema(t: TemaId) { casos.forEach { (nome, a) -> foto(nome, t, a) }; foto("b-semsinal", t, aac, ligado = false); foto("d-internet", t, aac, internet = true) }

    @Test fun original() = tema(TemaId.ORIGINAL)
    @Test fun leitura() = tema(TemaId.LEITURA)
    @Test fun aro() = tema(TemaId.ARO)
    @Test fun cheia() = tema(TemaId.CHEIA)
    @Test fun ciclo() = tema(TemaId.CICLO)
    @Test fun manometro() = tema(TemaId.MANOMETRO)
    @Test fun samsung01() = tema(TemaId.SAMSUNG_01)
    @Test fun garmin01() = tema(TemaId.GARMIN_01)
}
