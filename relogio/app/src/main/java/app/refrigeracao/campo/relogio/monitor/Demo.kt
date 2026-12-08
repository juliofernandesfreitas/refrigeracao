package app.refrigeracao.campo.relogio.monitor

import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import app.refrigeracao.campo.relogio.dados.Vacuometro
import kotlin.math.exp
import kotlin.math.sin

/**
 * "Link simulado 1 Hz" do protótipo: enquanto o celular não manda nada, o relógio mostra números de exemplo
 * que se mexem um pouco, para os gráficos e ponteiros poderem ser vistos. A tela sempre leva o selo DEMO.
 * Nunca é usado quando há leitura do celular.
 */
object Demo {
    fun leituras(agora: Long, inicio: Long, monitor: Monitor?): Leituras {
        val t = (agora - inicio) / 1000.0
        val base = LeiturasDemo.manifold!!
        val m = base.copy(
            pBaixa = r1(base.pBaixa!! + 1.6 * sin(t / 37.0) + 0.4 * sin(t / 5.3)),
            pAlta = r1(base.pAlta!! + 4.0 * sin(t / 53.0) + 0.8 * sin(t / 7.1)),
            tBaixa = r1(base.tBaixa!! + 0.3 * sin(t / 41.0)),
            tAlta = r1(base.tAlta!! + 0.4 * sin(t / 47.0)),
            satBaixa = r1(base.satBaixa!! + 0.25 * sin(t / 37.0)),
            satAlta = r1(base.satAlta!! + 0.5 * sin(t / 53.0)),
            superaquecimento = r1(base.superaquecimento!! + 0.3 * sin(t / 29.0)),
            subresfriamento = r1(base.subresfriamento!! + 0.3 * sin(t / 31.0)),
        )
        // Evacuação simulada (cai de ~5.000 para ~300 mícron); com a bomba isolada no teste de elevação, sobe devagar.
        val e = monitor?.elevacao
        val micron = if (e != null && e.inicial != null && e.estado == EstadoTeste.Rodando) {
            e.inicial!! + 0.6 * (e.cronometro.ms(agora) / 1000.0)
        } else {
            300 + 4700 * exp(-t / 240.0) + 6 * sin(t / 3.0)
        }
        return Leituras(agora, m, Vacuometro(true, micron.toInt().toDouble(), LeiturasDemo.vacuometro!!.bateria))
    }

    private fun r1(x: Double) = Math.round(x * 10) / 10.0
}
