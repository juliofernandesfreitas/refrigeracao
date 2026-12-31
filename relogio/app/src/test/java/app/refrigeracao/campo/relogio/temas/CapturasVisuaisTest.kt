package app.refrigeracao.campo.relogio.temas

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.test.ext.junit.runners.AndroidJUnit4
import app.refrigeracao.campo.relogio.dados.AjustesCelular
import app.refrigeracao.campo.relogio.dados.Alicate
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.SituacaoCelular
import app.refrigeracao.campo.relogio.dados.TestesCelular
import app.refrigeracao.campo.relogio.dados.Vacuometro
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Monitor
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import app.refrigeracao.campo.relogio.temas.visual.AlarmeVisual
import app.refrigeracao.campo.relogio.temas.visual.ComCara
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Aro, Cor cheia, Ciclo e Manômetro fora do caso comum: alarme, vácuo a caminho, testes parados, números compridos, sem dado. */
@RunWith(AndroidJUnit4::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w240dp-h240dp-round-xhdpi")
open class CapturasVisuaisTest {
    open val pasta = "build/capturas-visuais"
    private val agora = Cenario.agora

    private fun foto(nome: String, t: TemaId, mon: Monitor, l: Leituras = mon.ultima!!, ligado: Boolean = true, demo: Boolean = false, tela: @Composable () -> Unit) {
        mon.semSinal = !ligado
        val c = Contexto(mon, l, agora, ligado = ligado, demo = demo, bateriaRelogio = 78)
        captureRoboImage("$pasta/${t.name.lowercase()}-$nome.png") {
            TemaRelogio { CompositionLocalProvider(LocalContexto provides c, LocalEstilo provides Estilos.de(t)) { Box(Modifier.fillMaxSize()) { tela() } } }
        }
    }

    private fun pagina(nome: String, t: TemaId, mon: Monitor, p: Pagina, l: Leituras = mon.ultima!!, ligado: Boolean = true) =
        foto(nome, t, mon, l, ligado) { PaginaDoTema(t, p); AcabamentoDoTema(t, p) }

    /** Estado dos testes como o celular manda. */
    private fun noCelular(t: TemaId, estado: EstadoTeste, atual: Double, micron: Double): Monitor {
        val mon = Cenario.monitor(Cenario.original, t)
        val l = mon.ultima!!.copy(vacuometro = Vacuometro(true, micron, 76))
        mon.receberDoCelular(l, agora)
        fun sit(ms: Long, a: Double, b: Double) = SituacaoCelular(estado, agora - ms, ms, a, b, false, 0L)
        mon.receberDoCelular(l.copy(testes = TestesCelular(sit(420_000, 344.4, atual), sit(725_000, 4000.0, micron), AjustesCelular.de(mon.ajustes), emptyList(), null)), agora)
        return mon
    }

    private fun tema(t: TemaId) {
        val mon = Cenario.monitor(Cenario.original, t)
        val base = mon.ultima!!
        val m = base.manifold!!
        foto("a-alarme", t, mon, base.copy(manifold = m.copy(pAlta = 462.0))) { AlarmeVisual(t) {} }
        pagina("b-vacuo-680", t, noCelular(t, EstadoTeste.Rodando, 344.0, 680.0), Pagina.Vacuometro)
        pagina("c-vacuo-pausado", t, noCelular(t, EstadoTeste.Pausado, 344.0, 12_500.0), Pagina.Vacuometro)
        pagina("d-estanq-pronta", t, noCelular(t, EstadoTeste.Pronto, 344.0, 680.0), Pagina.Estanqueidade)
        pagina("e-estanq-reprovada", t, noCelular(t, EstadoTeste.Reprovado, 331.8, 680.0), Pagina.Estanqueidade)
        pagina("f-estanq-sem-leitura", t, noCelular(t, EstadoTeste.Inconclusivo, 344.0, 680.0), Pagina.Estanqueidade)
        val dificil = m.copy(fluido = "R407C", pBaixa = -12.3, pAlta = 1032.0, satBaixa = -38.4, satAlta = 62.5, superaquecimento = 19.4, subresfriamento = -1.2, tBaixa = -19.0, tAlta = 63.7)
        pagina("g-numeros-compridos", t, mon, Pagina.Painel, base.copy(manifold = dificil))
        pagina("h-fora-da-faixa", t, mon, Pagina.Manifold02, base.copy(manifold = dificil))
        pagina("i-sem-aparelho", t, mon, Pagina.Painel, base.copy(manifold = null))
        pagina("j-sem-aparelho-faixas", t, mon, Pagina.Manifold02, base.copy(manifold = null))
        pagina("k-sem-sinal", t, mon, Pagina.Painel, ligado = false)
        pagina("l-sem-sinal-vacuo", t, noCelular(t, EstadoTeste.Rodando, 344.0, 680.0), Pagina.Vacuometro, ligado = false)
        pagina("m-alicate-tensao", t, mon, Pagina.Alicate, base.copy(alicate = Alicate(true, "adc", "Corrente contínua", "-108,52", -108.52, "A", 2, 200.0, -128.1, 9.4, avisos = setOf("HOLD", "BATERIA")), internet = true))
        pagina("n-alicate-ol", t, mon, Pagina.Alicate, base.copy(alicate = Alicate(true, "ohm", "Resistência", "OL", null, "MΩ", 2, 20.0)))
        pagina("o-alicate-desligado", t, mon, Pagina.Alicate, base.copy(alicate = null))
        mon.ajustes.economia = true
        pagina("p-economia", t, mon, Pagina.Painel)
        mon.ajustes.economia = false
        mon.ajustes.tema = t.name
        foto("q-limites", t, mon) { ComCara(t) { TelaSobreposta(Sobreposta.Limites) {} } }
        foto("r-temas", t, mon) { ComCara(t) { TelaSobreposta(Sobreposta.Temas) {} } }
        foto("s-fluido", t, mon) { ComCara(t) { TelaSobreposta(Sobreposta.Fluido) {} } }
        mon.alertas.limpar()
        foto("u-demo", t, mon, demo = true) { PaginaDoTema(t, Pagina.Painel); AcabamentoDoTema(t, Pagina.Painel) }
        pagina("t-sem-alertas", t, mon, Pagina.Alertas)
    }

    @Test fun aro() = tema(TemaId.ARO)
    @Test fun cheia() = tema(TemaId.CHEIA)
    @Test fun ciclo() = tema(TemaId.CICLO)
    @Test fun manometro() = tema(TemaId.MANOMETRO)
}

/** As mesmas, no relógio de 40 mm. */
@Config(sdk = [35], qualifiers = "w216dp-h216dp-round-xhdpi")
class CapturasVisuais40mmTest : CapturasVisuaisTest() { override val pasta = "build/capturas-visuais-40mm" }
