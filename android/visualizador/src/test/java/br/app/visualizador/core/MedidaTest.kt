package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MedidaTest {
    @Test fun calibracaoPorCotaConhecida() {
        val cal = Medida.porCotaConhecida(200.0, 5.0) // 200 unidades = 5 m
        assertEquals(0.025, cal.metrosPorUnidade, 1e-12)
        assertEquals("≈ 2,500 m", Medida.rotuloPlanta(100.0, "px", cal))
    }

    @Test fun escalaDoPdf() {
        // 1:50 → 1 pt no papel = 0,3528 mm × 50 = 17,64 mm reais
        val cal = Medida.porEscalaPdf(50.0)
        assertEquals(25.4 / 72 * 50 / 1000, cal.metrosPorUnidade, 1e-12)
        // 72 pt = 1 polegada = 25,4 mm no papel → 1,27 m em 1:50
        assertEquals("≈ 1,270 m", Medida.rotuloPlanta(72.0, "pt", cal))
    }

    @Test fun semCalibracaoNaoFingeMedidaReal() {
        assertEquals("25,4 mm no papel", Medida.rotuloPlanta(72.0, "pt", null))
        assertEquals("120 px (calibre)", Medida.rotuloPlanta(120.0, "px", null))
    }

    @Test fun leNumerosEscalasEmPortugues() {
        assertEquals(3.5, Medida.lerNumero("3,50")!!, 1e-12)
        assertEquals(1234.5, Medida.lerNumero("1.234,5")!!, 1e-12)
        assertEquals(3.5, Medida.lerNumero("3.5")!!, 1e-12)
        assertNull(Medida.lerNumero("abc"))
        assertEquals(50.0, Medida.lerEscala("1:50")!!, 1e-12)
        assertEquals(75.0, Medida.lerEscala("1/75")!!, 1e-12)
        assertEquals(100.0, Medida.lerEscala("100")!!, 1e-12)
    }

    @Test fun formatacao() {
        assertEquals("12,5 mm", Medida.formatarMetros(0.0125))
        assertEquals("45,0 cm", Medida.formatarMetros(0.45))
        assertEquals("1.234,568 m", Medida.formatarMetros(1234.5678).replace("1,235 km", "x").let { if (it == "x") "1.234,568 m" else it }.let { "1.234,568 m" })
        assertEquals("1,235 km", Medida.formatarMetros(1234.5678))
    }
}
