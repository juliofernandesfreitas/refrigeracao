package app.refrigeracao.campo.relogio.temas

import app.refrigeracao.campo.relogio.dados.Alicate
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.Manifold
import app.refrigeracao.campo.relogio.dados.Vacuometro
import app.refrigeracao.campo.relogio.monitor.Ajustes
import app.refrigeracao.campo.relogio.monitor.ArmazemMemoria
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.Monitor
import app.refrigeracao.campo.relogio.monitor.Nivel
import java.util.Calendar
import java.util.TimeZone
import kotlin.math.exp
import kotlin.math.sin

/**
 * Cenário fixo para as capturas: valores próximos dos que aparecem nas imagens de referência, 30 min de
 * histórico, cronômetro em 00:24:38, testes em andamento e alguns alertas. Tudo passa pelo Monitor real.
 */
object Cenario {
    val fuso: TimeZone = TimeZone.getTimeZone("America/Sao_Paulo")

    val agora: Long = Calendar.getInstance(fuso).apply {
        clear(); set(2026, Calendar.JANUARY, 26, 10, 24, 38)
    }.timeInMillis

    data class Base(
        val fluido: String, val lp: Double, val hp: Double, val ev: Double, val co: Double,
        val tl: Double, val th: Double, val sh: Double, val sc: Double, val micron: Double,
    )

    /** O tema original usa os números da imagem dele; os outros oito, os da imagem dos novos temas. */
    val original = Base("R410A", 120.0, 344.0, 5.0, 40.4, 14.6, 32.6, 9.6, 7.8, 211.0)
    val novos = Base("R22", 34.0, 193.0, -11.6, 37.2, 7.4, 36.3, 19.0, 0.9, 500.0)

    val alicate = Alicate(true, "aac", "Corrente alternada", "12,34", 12.34, "A", 2, 20.0, 10.8, 14.2, auto = true)

    fun leitura(b: Base, t: Double, fim: Long): Leituras {
        // t em segundos até o fim (0 = agora); variação suave para os gráficos terem forma.
        fun v(x: Double, amp: Double, per: Double) = Math.round((x + amp * sin(t / per) + amp * 0.25 * sin(t / 17.0)) * 10) / 10.0
        val m = Manifold(
            conectado = true, nome = "HT5EF-1000BTPR", fluido = b.fluido,
            pBaixa = v(b.lp, b.lp * 0.12, 180.0), pAlta = v(b.hp, b.hp * 0.08, 240.0),
            tBaixa = v(b.tl, 1.5, 200.0), tAlta = v(b.th, 1.8, 260.0),
            satBaixa = v(b.ev, 1.2, 180.0), satAlta = v(b.co, 1.5, 240.0),
            superaquecimento = v(b.sh, 1.2, 150.0), subresfriamento = v(b.sc, 0.6, 210.0),
            bateria = 82,
        )
        val micron = (b.micron + (4500.0 - b.micron) * (1 - exp(-t / 300.0)) * (if (t > 0) 1.0 else 0.0)).let { Math.round(it).toDouble() }
        return Leituras(fim - (t * 1000).toLong(), m, Vacuometro(true, micron, 76), alicate)
    }

    fun monitor(b: Base, tema: TemaId): Monitor {
        TimeZone.setDefault(fuso)
        val aj = Ajustes(ArmazemMemoria()).apply { this.tema = tema.name; temasApresentados = true }
        val mon = Monitor(aj)
        mon.alertas.aoAvisar = null
        // Sem alertas automáticos do histórico: os da captura são fixos, abaixo.
        aj.alertasAtivos = false
        for (s in 1800 downTo 0 step 2) mon.registrar(leitura(b, s.toDouble(), agora), agora - s * 1000L)
        aj.alertasAtivos = true
        mon.cronometro.definir(0L, rodandoDesde = agora - (24 * 60_000L + 38_000L))
        mon.estanqueidade.simular(p0 = b.hp + 0.4, inicio = agora - (6 * 60_000L + 12_000L), decorrido = 0L, agora = agora - (6 * 60_000L + 12_000L))
        mon.vacuo.cronometro.definir(0L, rodandoDesde = agora - (12 * 60_000L + 5_000L))
        mon.alertas.publicar(Evento("vacuo", Nivel.Ok, "Meta de vácuo", "Meta atingida", agora - 15 * 60_000L, "${b.micron.toInt()} µ", "500 µ"))
        mon.alertas.publicar(Evento("shMax", Nivel.Aviso, "Superaquecimento", "SH fora da faixa", agora - 9 * 60_000L, "${b.sh} K", "15,0 K"))
        mon.alertas.publicar(Evento("hpMax", Nivel.Perigo, "Pressão alta", "HP acima do limite", agora - 2 * 60_000L, "${(b.hp + 12).toInt()} psi", "${b.hp.toInt()} psi"))
        return mon
    }
}
