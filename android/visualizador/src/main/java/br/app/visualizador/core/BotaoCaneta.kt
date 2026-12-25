package br.app.visualizador.core

/**
 * Transforma o estado do botão da S Pen em apertos: um aperto vale uma vez, mesmo que o botão fique segurado
 * ou que o estado oscile quando a caneta passa de pairar para encostar.
 */
class BotaoCaneta(private val intervaloMs: Long = 300) {
    private var apertado = false
    private var ultimo: Long? = null

    /** True só no momento em que o botão é apertado. */
    fun ler(agora: Boolean, tempoMs: Long): Boolean {
        val novo = agora && !apertado
        apertado = agora
        if (!novo) return false
        val anterior = ultimo
        ultimo = tempoMs
        return anterior == null || tempoMs - anterior >= intervaloMs
    }
}
