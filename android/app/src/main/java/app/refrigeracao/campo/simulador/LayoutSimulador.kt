package app.refrigeracao.campo.simulador

/** Margens da tela ocupadas, em px: o motor enquadra o circuito fora delas. */
data class Reserva(val esquerda: Int, val topo: Int, val direita: Int, val baixo: Int)

/**
 * Disposicao da tela nativa. Em pe: titulo (e medidas) em cima, botoes embaixo. Deitada: titulo numa coluna a
 * esquerda e botoes numa coluna a direita, para o circuito ficar com a altura toda.
 */
object LayoutSimulador {

    fun deitado(largura: Int, altura: Int): Boolean = largura * 5 > altura * 6

    /** Coluna de cada lado na tela deitada: a sobra de um circuito quadrado, entre os limites. */
    fun larguraLateral(largura: Int, altura: Int, minima: Int, maxima: Int): Int =
        ((largura - altura) / 2).coerceIn(minima, maxima)

    fun reserva(
        largura: Int,
        altura: Int,
        sistema: Reserva,
        tituloDireita: Int,
        tituloBaixo: Int,
        botoesEsquerda: Int,
        botoesTopo: Int,
        folga: Int
    ): Reserva {
        if (!deitado(largura, altura)) {
            return Reserva(sistema.esquerda, tituloBaixo + folga, sistema.direita, altura - botoesTopo + folga)
        }
        val esquerda = tituloDireita + folga
        val direita = largura - botoesEsquerda + folga
        // Margens iguais deixam o circuito no meio da tela, se isso nao o obrigar a encolher.
        val igual = maxOf(esquerda, direita)
        val cabe = largura - 2 * igual >= altura - sistema.topo - sistema.baixo
        return Reserva(if (cabe) igual else esquerda, sistema.topo, if (cabe) igual else direita, sistema.baixo)
    }
}
