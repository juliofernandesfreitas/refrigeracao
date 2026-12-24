package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Test

class EstatisticaQuadrosTest {
    @Test fun resumoA120Hz() {
        val e = EstatisticaQuadros()
        repeat(95) { e.adicionar(8_333_333) }
        repeat(4) { e.adicionar(16_666_667) }
        e.adicionar(50_000_000)
        val r = e.resumo()
        assertEquals(100, r.quadros)
        assertEquals(8.33, r.p50Ms, 0.01)
        assertEquals(8.33, r.p95Ms, 0.01)
        assertEquals(16.67, r.p99Ms, 0.01)
        assertEquals(5, r.acimaDoAlvo)
        assertEquals(1, r.engasgos)
        assertEquals(100 / (95 * 8.333333e-3 + 4 * 16.666667e-3 + 0.05), r.fpsMedio, 0.01)
    }

    @Test fun ignoraPausas() {
        val e = EstatisticaQuadros()
        e.adicionar(2_000_000_000); e.adicionar(0)
        assertEquals(0, e.resumo().quadros)
    }
}
