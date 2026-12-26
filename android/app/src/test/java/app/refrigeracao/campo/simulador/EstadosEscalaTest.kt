package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Test

class EstadosEscalaTest {
    private val estados = EstadosEscala(
        40f, listOf(0, 0, 50, 100),
        listOf(TrechoEstado(0f, 80f, "Vapor", "", true), TrechoEstado(80f, 160f, "Líquido", "", true)),
        listOf(EtapaEstado("Vapor quente", 40f), EtapaEstado("Condensando", 90f), EtapaEstado("Líquido", 130f))
    )

    @Test
    fun achaOEstadoDoPonto() {
        assertEquals("Vapor", estados.trechoEm(0f).titulo)
        assertEquals("Líquido", estados.trechoEm(80f).titulo)
        assertEquals("Líquido", estados.trechoEm(9999f).titulo)
        assertEquals(50, estados.liquidoEm(85f))
        assertEquals(100, estados.liquidoEm(9999f))
    }

    @Test
    fun passaDeEtapaEmEtapaNosDoisSentidos() {
        assertEquals("Condensando", estados.vizinha(40f, 1).nome)
        assertEquals("Vapor quente", estados.vizinha(130f, 1).nome)
        assertEquals("Condensando", estados.vizinha(130f, -1).nome)
        assertEquals("Líquido", estados.vizinha(40f, -1).nome)
        assertEquals("Condensando", estados.vizinha(100f, -1).nome)  // no meio, seguindo o gas
    }
}
