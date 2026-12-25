package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LayoutSimuladorTest {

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
}
