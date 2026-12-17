package app.refrigeracao.campo.relogio.dados

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Ligação pela internet (4G ou Wi-Fi do relógio): espera mais antes de "sem sinal". */
@RunWith(RobolectricTestRunner::class)
class CelularTest {
    @Before
    fun comecarDoZero() = Celular.limpar()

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

    @Test
    fun mensagemAtrasadaNaoViraAoVivo() {
        Celular.receber("""{"v":1,"t":100000}""", agora = 100_500L)
        val chegada = Celular.ultimaChegada.value
        // Chegou 30 s depois de sair do celular (atraso da internet): ignora, continua valendo a anterior.
        Celular.receber("""{"v":1,"t":101000,"manifold":{"conectado":true,"pBaixa":50.0}}""", agora = 131_000L)
        assertTrue(Celular.leituras.value!!.momento == 100000L)
        assertTrue(Celular.ultimaChegada.value == chegada)
    }

    @Test
    fun mensagemForaDeOrdemNaoSubstituiAMaisNova() {
        Celular.receber("""{"v":1,"t":200000}""", agora = 200_100L)
        Celular.receber("""{"v":1,"t":199000}""", agora = 200_200L)
        assertTrue(Celular.leituras.value!!.momento == 200000L)
    }
}
