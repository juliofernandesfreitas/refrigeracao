package app.refrigeracao.campo.relogio.monitor

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.dados.Leituras

/** Grandezas que o relógio guarda para os gráficos e as estatísticas. */
enum class Canal { LP, HP, EV, CO, TLOW, THIGH, SH, SC, MICRON }

fun Leituras.valor(c: Canal): Double? = when (c) {
    Canal.LP -> manifold?.pBaixa
    Canal.HP -> manifold?.pAlta
    Canal.EV -> manifold?.satBaixa
    Canal.CO -> manifold?.satAlta
    Canal.TLOW -> manifold?.tBaixa
    Canal.THIGH -> manifold?.tAlta
    Canal.SH -> manifold?.superaquecimento
    Canal.SC -> manifold?.subresfriamento
    Canal.MICRON -> vacuometro?.micron
}?.takeUnless { it.isNaN() }

/** Mínimo, média e máximo de um canal. */
data class Estatistica(val min: Double, val media: Double, val max: Double, val amostras: Int)

/** Pedaço do histórico pronto para desenhar: instantes (ms) e valores (NaN onde faltou leitura). */
class Serie(val tempos: LongArray, val valores: FloatArray) {
    val vazia: Boolean get() = valores.none { !it.isNaN() }
    fun ultimo(): Float? = valores.lastOrNull { !it.isNaN() }
}

/**
 * Histórico circular das leituras recebidas (1 por segundo, 30 min). Só guarda o que chegou de verdade:
 * nada é interpolado. [versao] muda a cada amostra para os gráficos se redesenharem.
 */
class Historico(val capacidade: Int = 1800) {
    private val tempos = LongArray(capacidade)
    private val dados = Array(Canal.entries.size) { FloatArray(capacidade) { Float.NaN } }
    private var inicio = 0
    var tamanho = 0
        private set
    var versao by mutableIntStateOf(0)
        private set

    fun adicionar(l: Leituras, agora: Long) {
        // Nunca volta no tempo (o relógio do sistema pode ser acertado): descarta o que vier antes.
        if (tamanho > 0 && agora <= tempos[indice(tamanho - 1)]) return
        val i = if (tamanho < capacidade) indice(tamanho).also { tamanho++ } else inicio.also { inicio = (inicio + 1) % capacidade }
        tempos[i] = agora
        for (c in Canal.entries) dados[c.ordinal][i] = l.valor(c)?.toFloat() ?: Float.NaN
        versao++
    }

    fun limpar() { inicio = 0; tamanho = 0; versao++ }

    private fun indice(k: Int) = (inicio + k) % capacidade

    /** Amostras com instante em [desde, ate]. */
    fun serie(c: Canal, desde: Long, ate: Long = Long.MAX_VALUE): Serie {
        val t = ArrayList<Long>(); val v = ArrayList<Float>()
        for (k in 0 until tamanho) {
            val i = indice(k)
            if (tempos[i] in desde..ate) { t.add(tempos[i]); v.add(dados[c.ordinal][i]) }
        }
        return Serie(t.toLongArray(), v.toFloatArray())
    }

    /** Último valor do canal com instante ≤ [ate] (ou o mais recente). */
    fun valorEm(c: Canal, ate: Long): Double? {
        for (k in tamanho - 1 downTo 0) {
            val i = indice(k)
            if (tempos[i] <= ate) {
                val x = dados[c.ordinal][i]
                if (!x.isNaN()) return x.toDouble()
            }
        }
        return null
    }

    fun estatistica(c: Canal, desde: Long): Estatistica? {
        var n = 0; var soma = 0.0; var mn = Double.MAX_VALUE; var mx = -Double.MAX_VALUE
        for (k in 0 until tamanho) {
            val i = indice(k)
            if (tempos[i] < desde) continue
            val x = dados[c.ordinal][i]
            if (x.isNaN()) continue
            n++; soma += x; if (x < mn) mn = x.toDouble(); if (x > mx) mx = x.toDouble()
        }
        return if (n == 0) null else Estatistica(mn, soma / n, mx, n)
    }
}
