package app.refrigeracao.campo.relogio.monitor

import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import app.refrigeracao.campo.relogio.dados.Vacuometro
import java.util.Locale
import kotlin.math.exp
import kotlin.math.sin

/**
 * "Link simulado 1 Hz" do protótipo: enquanto o celular não manda nada, o relógio mostra números de exemplo
 * que se mexem um pouco, para os gráficos e ponteiros poderem ser vistos. A tela sempre leva o selo DEMO.
 * Nunca é usado quando há leitura do celular.
 */
object Demo {
    fun leituras(agora: Long, inicio: Long): Leituras {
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
        // Evacuação simulada: cai de ~5.000 para ~300 mícron.
        val micron = 300 + 4700 * exp(-t / 240.0) + 6 * sin(t / 3.0)
        val corrente = Math.round((12.6 + 0.5 * sin(t / 19.0) + 0.1 * sin(t / 3.7)) * 100) / 100.0
        val alicate = LeiturasDemo.alicate!!.copy(valor = corrente, texto = String.format(Locale.forLanguageTag("pt-BR"), "%.2f", corrente))
        return Leituras(agora, m, Vacuometro(true, micron.toInt().toDouble(), LeiturasDemo.vacuometro!!.bateria), alicate)
    }

    private fun r1(x: Double) = Math.round(x * 10) / 10.0
}
