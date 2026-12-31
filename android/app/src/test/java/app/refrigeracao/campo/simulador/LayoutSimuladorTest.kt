package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LayoutSimuladorTest {
    @Test
    fun cartaoEmEscalaFicaADireitaDentroDaAreaLivre() {
        val sistema = Reserva(90, 0, 40, 20)
        val c = LayoutSimulador.cartaoEmEscala(3120, 1440, sistema, 150)
        assertFalse(c.aEsquerda)
        assertTrue(c.largura in 1000..1100)  // perto de um terco: a peca fica no meio do resto
        assertEquals(1440 - 20 - 150, c.alturaMaxima)
        assertEquals(Reserva(90, 150, 40, 20), c.margens)
        // Com a barra de pecas, o cartao termina acima dela.
        val comBarra = LayoutSimulador.cartaoEmEscala(3120, 1440, sistema, 150, 260)
        assertEquals(1440 - 20 - 150 - 260, comBarra.alturaMaxima)
        assertEquals(280, comBarra.margens.baixo)
    }


    @Test
    fun retratoReservaTituloEmCimaEBotoesEmbaixo() {
        val r = LayoutSimulador.reserva(
            largura = 1440, altura = 3120, sistema = Reserva(0, 100, 0, 60),
            tituloDireita = 1300, tituloBaixo = 300, botoesEsquerda = 200, botoesTopo = 2880, folga = 20
        )
        assertEquals(Reserva(0, 320, 0, 260), r)
    }

    @Test
    fun deitadoReservaAsLateraisEDeixaAAlturaParaOCircuito() {
        val r = LayoutSimulador.reserva(
            largura = 3120, altura = 1440, sistema = Reserva(0, 100, 0, 60),
            tituloDireita = 850, tituloBaixo = 500, botoesEsquerda = 2700, botoesTopo = 500, folga = 20
        )
        assertEquals(Reserva(870, 100, 870, 60), r)  // simetrico: circuito no meio da tela
    }

    @Test
    fun deitadoEstreitoNaoApertaOCircuitoParaCentralizar() {
        val r = LayoutSimulador.reserva(
            largura = 2000, altura = 1440, sistema = Reserva(0, 100, 0, 60),
            tituloDireita = 500, tituloBaixo = 500, botoesEsquerda = 1800, botoesTopo = 500, folga = 20
        )
        assertEquals(Reserva(520, 100, 220, 60), r)
    }

    @Test
    fun soETratadaComoDeitadaATelaBemMaisLargaQueAlta() {
        assertTrue(LayoutSimulador.deitado(3120, 1440))
        assertFalse(LayoutSimulador.deitado(1440, 3120))
        assertFalse(LayoutSimulador.deitado(2200, 2000))
    }

    @Test
    fun colunaLateralUsaASobraDaTelaDentroDosLimites() {
        assertEquals(840, LayoutSimulador.larguraLateral(3120, 1440, 490, 980))
        assertEquals(490, LayoutSimulador.larguraLateral(2000, 1440, 490, 980))
        assertEquals(980, LayoutSimulador.larguraLateral(5000, 1000, 490, 980))
    }

    @Test
    fun emPeOCartaoFicaDoLadoOpostoAoToque() {
        val area = Reserva(0, 300, 0, 400)
        val embaixo = LayoutSimulador.cartao(1440, 3120, area, 700f, 800f)
        assertEquals(false, embaixo.emCima)  // tocou em cima: cartao embaixo
        assertEquals(1440, embaixo.largura)
        assertEquals((3120 - 300 - 400) * 45 / 100, embaixo.alturaMaxima)
        assertEquals(area, embaixo.margens)  // entre o titulo e os botoes
        assertTrue(LayoutSimulador.cartao(1440, 3120, area, 700f, 2400f).emCima)
    }

    @Test
    fun deitadoOCartaoFicaNumLado() {
        val area = Reserva(500, 100, 500, 60)
        val esquerda = LayoutSimulador.cartao(3120, 1440, area, 2400f, 700f)
        assertTrue(esquerda.aEsquerda)
        assertEquals((3120 - 1000) * 45 / 100, esquerda.largura)
        assertEquals(1440 - 160, esquerda.alturaMaxima)
        assertFalse(LayoutSimulador.cartao(3120, 1440, area, 700f, 700f).aEsquerda)
    }

    @Test
    fun emPeOCartaoEmEscalaFicaEmbaixoNaLarguraToda() {
        val sistema = Reserva(0, 100, 0, 40)
        val c = LayoutSimulador.cartaoEmEscala(1440, 3120, sistema, 175, 450)
        assertFalse(c.emCima)
        assertEquals(1440, c.largura)
        assertEquals((3120 - 140 - 175 - 450) * 45 / 100, c.alturaMaxima)
        assertEquals(Reserva(0, 275, 0, 490), c.margens)  // entre os botoes de cima e a barra
        assertTrue(LayoutSimulador.emPe(1440, 3120))
        assertFalse(LayoutSimulador.emPe(3120, 1440))
    }
}
