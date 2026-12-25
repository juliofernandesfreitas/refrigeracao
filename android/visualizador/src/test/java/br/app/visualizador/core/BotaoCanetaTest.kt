package br.app.visualizador.core

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BotaoCanetaTest {
    @Test fun segurarValeUmaVezSo() {
        val b = BotaoCaneta()
        assertTrue(b.ler(true, 1000))
        assertFalse(b.ler(true, 1400))
        assertFalse(b.ler(false, 1500))
        assertTrue(b.ler(true, 2000))
    }

    @Test fun oscilacaoAoEncostarNaoDesfazDoisPontos() {
        val b = BotaoCaneta()
        assertTrue(b.ler(true, 1000))
        assertFalse(b.ler(false, 1010))
        assertFalse(b.ler(true, 1020))
    }
}
