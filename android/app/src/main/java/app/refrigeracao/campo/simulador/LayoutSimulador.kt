package app.refrigeracao.campo.simulador

/** Margens da tela ocupadas, em px: o motor enquadra o circuito fora delas. */
data class Reserva(val esquerda: Int, val topo: Int, val direita: Int, val baixo: Int)

/** Cartao de uma peca: tamanho, canto da tela e as margens que ele respeita (a area livre). */
data class QuadroCartao(
    val largura: Int,
    val alturaMaxima: Int,
    val emCima: Boolean,
    val aEsquerda: Boolean,
    val margens: Reserva
)

/**
 * Disposicao da tela nativa. Em pe: titulo (e medidas) em cima, botoes embaixo. Deitada: titulo numa coluna a
 * esquerda e botoes numa coluna a direita, para o circuito ficar com a altura toda.
 */
object LayoutSimulador {

    private const val PARTE_DO_CARTAO = 45
    private const val PARTE_EM_ESCALA = 35

    fun deitado(largura: Int, altura: Int): Boolean = largura * 5 > altura * 6

    /** Coluna de cada lado na tela deitada: a sobra de um circuito quadrado, entre os limites. */
    fun larguraLateral(largura: Int, altura: Int, minima: Int, maxima: Int): Int =
        ((largura - altura) / 2).coerceIn(minima, maxima)

    /** O cartao fica do lado oposto ao toque, para nao cobrir a peca tocada: em cima ou embaixo, ou nas laterais. */
    fun cartao(largura: Int, altura: Int, area: Reserva, toqueX: Float, toqueY: Float): QuadroCartao {
        val livreLargura = largura - area.esquerda - area.direita
        val livreAltura = altura - area.topo - area.baixo
        return if (deitado(largura, altura)) {
            QuadroCartao(livreLargura * PARTE_DO_CARTAO / 100, livreAltura, true, toqueX > largura / 2f, area)
        } else {
            QuadroCartao(livreLargura, livreAltura * PARTE_DO_CARTAO / 100, toqueY > altura / 2f, true, area)
        }
    }

    /** O circuito em escala segue a mesma regra do motor para escolher entre a cena em pe e a deitada. */
    fun emPe(largura: Int, altura: Int): Boolean = altura >= largura

    /**
     * No circuito em escala o cartao fica abaixo dos controles de cima (`topo`) e acima da barra de pecas (`base`): a direita
     * na tela deitada; em pe, embaixo e na largura toda, com o desenho em cima dele.
     */
    fun cartaoEmEscala(largura: Int, altura: Int, sistema: Reserva, topo: Int, base: Int = 0): QuadroCartao = if (emPe(largura, altura)) QuadroCartao(
        largura - sistema.esquerda - sistema.direita,
        (altura - sistema.topo - sistema.baixo - topo - base) * PARTE_DO_CARTAO / 100, false, true,
        Reserva(sistema.esquerda, sistema.topo + topo, sistema.direita, sistema.baixo + base)
    ) else QuadroCartao(
        (largura - sistema.esquerda - sistema.direita) * PARTE_EM_ESCALA / 100,
        altura - sistema.topo - sistema.baixo - topo - base, true, false,
        Reserva(sistema.esquerda, sistema.topo + topo, sistema.direita, sistema.baixo + base)
    )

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
