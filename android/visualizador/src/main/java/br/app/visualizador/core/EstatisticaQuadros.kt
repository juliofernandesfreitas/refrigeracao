package br.app.visualizador.core

import kotlin.math.ceil

/**
 * Estatística de tempo de quadro. Recebe a duração de cada quadro (em nanossegundos) e
 * resume FPS médio, percentil 95 e engasgos.
 */
class EstatisticaQuadros(private val periodoAlvoNs: Long = 8_333_333L) {
    private val duracoes = ArrayList<Long>(4096)
    private var tempoTotalNs = 0L

    data class Resumo(
        val quadros: Int,
        val duracaoS: Double,
        val fpsMedio: Double,
        val p50Ms: Double,
        val p95Ms: Double,
        val p99Ms: Double,
        val acimaDoAlvo: Int,
        val engasgos: Int,
    ) {
        val pctAcimaDoAlvo: Double get() = if (quadros == 0) 0.0 else 100.0 * acimaDoAlvo / quadros
    }

    /** Engasgo perceptível: quadro que demorou mais de 33 ms (4 atualizações perdidas a 120 Hz). */
    val limiteEngasgoNs = 33_333_333L

    fun adicionar(duracaoNs: Long) {
        if (duracaoNs <= 0 || duracaoNs > 1_000_000_000L) return // ignora pausas longas (fora de interação)
        duracoes += duracaoNs
        tempoTotalNs += duracaoNs
    }

    fun limpar() { duracoes.clear(); tempoTotalNs = 0 }

    val quantidade: Int get() = duracoes.size

    /** Soma das durações em segundos, sem ordenar (barato o bastante para o indicador ao vivo). */
    val duracaoS: Double get() = tempoTotalNs / 1e9

    fun resumo(): Resumo {
        if (duracoes.isEmpty()) return Resumo(0, 0.0, 0.0, 0.0, 0.0, 0.0, 0, 0)
        val ord = duracoes.sorted()
        fun pct(p: Double): Double = ord[(ceil(p * ord.size).toInt() - 1).coerceIn(0, ord.size - 1)] / 1e6
        // tolerância de 20% sobre o período alvo para não contar variação normal de vsync
        val limiteAlvo = (periodoAlvoNs * 1.2).toLong()
        return Resumo(
            quadros = ord.size,
            duracaoS = tempoTotalNs / 1e9,
            fpsMedio = ord.size / (tempoTotalNs / 1e9),
            p50Ms = pct(0.50),
            p95Ms = pct(0.95),
            p99Ms = pct(0.99),
            acimaDoAlvo = ord.count { it > limiteAlvo },
            engasgos = ord.count { it > limiteEngasgoNs },
        )
    }
}
