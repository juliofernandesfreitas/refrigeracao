package app.refrigeracao.campo.relogio.dados

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Ligação pela internet (4G ou Wi-Fi do relógio): espera mais antes de "sem sinal". */
@RunWith(RobolectricTestRunner::class)
class CelularTest {
    @Test
    fun bluetoothFicaSemSinalDepoisDe5s() {
        Celular.receber("""{"v":1,"t":1}""", agora = 1_000L)
        assertFalse(Celular.leituras.value!!.internet)
        assertTrue(Celular.ligado(5_000L))
        assertFalse(Celular.ligado(6_500L))
    }

    @Test
    fun internetEspera15s() {
        Celular.receber("""{"v":1,"t":1,"internet":true}""", agora = 1_000L)
        assertTrue(Celular.leituras.value!!.internet)
        assertTrue(Celular.ligado(12_000L))
        assertFalse(Celular.ligado(16_500L))
    }
}
