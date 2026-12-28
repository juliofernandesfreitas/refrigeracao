package app.refrigeracao.campo.relogio.dados

import org.junit.Assert.assertEquals
import org.junit.Test

class FormatoTest {
    @Test fun pressao() {
        assertEquals("118,6", Formato.pressao(118.6, casa = true))
        assertEquals("250,0", Formato.pressao(250.0, casa = true))
        assertEquals("119", Formato.pressao(118.6, casa = false))
        assertEquals("--", Formato.pressao(null, casa = true))
        assertEquals("--", Formato.pressao(Double.NaN, casa = false))
    }

    @Test fun temperatura() {
        assertEquals("38,0", Formato.temperatura(38.0))
        assertEquals("-5,4", Formato.temperatura(-5.43))
        assertEquals("--", Formato.temperatura(null))
    }

    @Test fun micron() {
        assertEquals("1.250", Formato.micron(1250.0))
        assertEquals("480", Formato.micron(480.2))
        assertEquals(">25.000", Formato.micron(30000.0))
    }

    @Test fun cronometro() {
        assertEquals("00:00:00", Formato.cronometro(0))
        assertEquals("01:02:03", Formato.cronometro(3723))
    }
}
