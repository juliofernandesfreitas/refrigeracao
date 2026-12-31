package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RegulagemPressaoTest {
    private val limites = ReguladorEscala(0f, 35f, 14f, "pressostato_alta", 24f, 8f, 32f, 4f, 1.8f, 6f, "pressostato_acb", 26.5f, 18f)

    private fun em(vararg pressoes: Float) = RegulagemPressao(limites).apply { for (p in pressoes) mudar(pressao = p) }

    @Test
    fun abreNoDesarmeESoFechaNoRearme() {
        assertFalse(em(23.5f).parado)
        assertTrue(em(24f).kp5Aberto)
        assertFalse(em(24f).acbAberto)
        assertTrue("entre os dois pontos fica como estava", em(24f, 20.5f).kp5Aberto)
        assertFalse(em(24f, 20f).kp5Aberto)
        assertFalse("subindo, entre os dois pontos continua fechado", em(20.5f).kp5Aberto)
    }

    @Test
    fun oAcbTemPontosFixos() {
        val r = RegulagemPressao(limites)
        r.mudar(pressao = 26f, desarme = 32f)
        assertFalse(r.parado)
        r.mudar(pressao = 26.5f)
        assertTrue(r.acbAberto && !r.kp5Aberto)
        assertEquals("o ACB abriu", r.quemAbriu())
        r.mudar(pressao = 18.5f)
        assertTrue(r.parado)
        r.mudar(pressao = 18f)
        assertFalse(r.parado)
    }

    @Test
    fun qualquerUmParaOCompressor() {
        val r = em(30f)
        assertEquals("o KP5 e o ACB abriram", r.quemAbriu())
        r.mudar(pressao = 19f)  // o KP5 ja fechou (20 bar); o ACB ainda nao (18 bar)
        assertTrue(r.parado && !r.kp5Aberto)
    }

    @Test
    fun mexerNaRegulagemTambemDecide() {
        val r = RegulagemPressao(limites)
        r.mudar(desarme = 14f)
        assertTrue(r.kp5Aberto)
        r.mudar(desarme = 32f, diferencial = 6f)
        assertEquals(26f, r.rearme, 1e-4f)
        assertFalse(r.kp5Aberto)
    }

    @Test
    fun religarSempreReligaENaoSaiDosLimites() {
        for (desarme in listOf(8f, 14f, 24f, 32f)) for (diferencial in listOf(1.8f, 4f, 6f)) {
            val r = RegulagemPressao(limites)
            r.mudar(pressao = 35f, desarme = desarme, diferencial = diferencial)
            assertTrue(r.parado)
            r.religar()
            assertFalse("desarme $desarme, diferencial $diferencial", r.parado)
            assertTrue(r.pressao in 0f..35f)
        }
        val r = em(99f)
        assertEquals(35f, r.pressao, 0f)
        r.padrao()
        assertEquals(14f, r.pressao, 0f)
        assertEquals(24f, r.desarme, 0f)
        assertFalse(r.parado)
    }

    @Test
    fun recusaLimitesSemSentido() {
        assertTrue(limites.valido())
        assertFalse(limites.copy(desarme = Float.NaN).valido())
        assertFalse(limites.copy(desarme = 40f).valido())
        assertFalse(limites.copy(rearmeAcb = 30f).valido())
        assertFalse(limites.copy(diferencialMaximo = 9f).valido())
        assertFalse(limites.copy(parteAcb = "").valido())
    }
}
