package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GestosCircuitoTest {

    private class Registro : GestosCircuito.Saida {
        val chamadas = mutableListOf<String>()
        val transformacoes = mutableListOf<FloatArray>()
        val lancamentos = mutableListOf<FloatArray>()
        val duplos = mutableListOf<FloatArray>()
        override fun parar() {
            chamadas += "parar"
        }
        override fun transformar(dx: Float, dy: Float, fator: Float, x: Float, y: Float) {
            transformacoes += floatArrayOf(dx, dy, fator, x, y)
        }
        override fun lancar(vx: Float, vy: Float) {
            lancamentos += floatArrayOf(vx, vy)
        }
        val deslizes = mutableListOf<Int>()
        val velocidadesDoDeslize = mutableListOf<FloatArray>()
        override fun deslizar(passo: Int, vx: Float, vy: Float) {
            deslizes += passo
            velocidadesDoDeslize += floatArrayOf(vx, vy)
        }
        override fun duploToque(x: Float, y: Float) {
            duplos += floatArrayOf(x, y)
        }
        /** Ordem das escolhas: "tocar x,y" e "confirmar". */
        val escolhas = mutableListOf<String>()
        override fun tocar(x: Float, y: Float) {
            escolhas += "tocar ${x.toInt()},${y.toInt()}"
        }
        override fun confirmarToque() {
            escolhas += "confirmar"
        }
    }

    private val registro = Registro()
    private val gestos = GestosCircuito(
        GestosCircuito.Limites(
            folgaToque = 10f, folgaDuplo = 50f, tempoToqueMs = 300L,
            velocidadeMinima = 50f, velocidadeMaxima = 8000f, envergaduraMinima = 20f,
            deslizeMinimo = 48f
        ),
        registro
    )

    /** Cada par e um dedo. */
    private fun mover(t: Long, vararg xy: Float) = gestos.mover(xs(xy), ys(xy), xy.size / 2, t)
    private fun dedos(t: Long, vararg xy: Float) = gestos.mudarDedos(xs(xy), ys(xy), xy.size / 2, t)
    private fun xs(xy: FloatArray) = FloatArray(xy.size / 2) { xy[2 * it] }
    private fun ys(xy: FloatArray) = FloatArray(xy.size / 2) { xy[2 * it + 1] }

    private fun igual(esperado: FloatArray, real: FloatArray) {
        assertEquals(esperado.size, real.size)
        for (i in esperado.indices) assertEquals("posicao $i", esperado[i], real[i], 0.01f)
    }

    @Test
    fun umDedoArrastaDepoisDaFolgaSemSaltar() {
        gestos.baixar(100f, 100f, 0)
        mover(10, 105f, 100f)
        assertTrue(registro.transformacoes.isEmpty())
        mover(20, 130f, 100f)  // passou a folga: comeca daqui, sem entregar os 30 px de uma vez
        assertTrue(registro.transformacoes.isEmpty())
        mover(30, 140f, 104f)
        igual(floatArrayOf(10f, 4f, 1f, 140f, 104f), registro.transformacoes.single())
    }

    @Test
    fun doisDedosMovemEAmpliamJuntosNoFocoEntreEles() {
        gestos.baixar(100f, 100f, 0)
        dedos(5, 100f, 100f, 300f, 100f)
        mover(10, 90f, 120f, 330f, 120f)
        igual(floatArrayOf(10f, 20f, 1.2f, 210f, 120f), registro.transformacoes.single())
    }

    @Test
    fun entrarESairDoSegundoDedoNaoSalta() {
        gestos.baixar(100f, 100f, 0)
        mover(10, 120f, 100f)
        mover(20, 130f, 100f)
        assertEquals(1, registro.transformacoes.size)
        dedos(30, 130f, 100f, 800f, 900f)  // segundo dedo longe: nada se move
        assertEquals(1, registro.transformacoes.size)
        mover(40, 132f, 102f, 802f, 902f)
        igual(floatArrayOf(2f, 2f, 1f, 467f, 502f), registro.transformacoes.last())
        dedos(50, 802f, 902f)  // o primeiro saiu
        assertEquals(2, registro.transformacoes.size)
        mover(60, 805f, 902f)  // tremida de quem esta levantando a mao: dentro da folga
        assertEquals(2, registro.transformacoes.size)
        mover(70, 830f, 902f)
        mover(80, 835f, 902f)
        igual(floatArrayOf(5f, 0f, 1f, 835f, 902f), registro.transformacoes.last())
    }

    @Test
    fun tresDedosENenhumSaltoAoTrocar() {
        gestos.baixar(100f, 100f, 0)
        dedos(5, 100f, 100f, 300f, 100f)
        dedos(6, 100f, 100f, 300f, 100f, 200f, 400f)
        assertTrue(registro.transformacoes.isEmpty())
        mover(10, 110f, 100f, 310f, 100f, 210f, 400f)
        igual(floatArrayOf(10f, 0f, 1f, 210f, 200f), registro.transformacoes.single())
        dedos(20, 310f, 100f, 210f, 400f)
        assertEquals(1, registro.transformacoes.size)
    }

    @Test
    fun dedosMuitoJuntosNaoDaoZoomSaltado() {
        gestos.baixar(100f, 100f, 0)
        dedos(5, 100f, 100f, 110f, 100f)  // envergadura de 5 px
        mover(10, 100f, 100f, 130f, 100f)
        igual(floatArrayOf(10f, 0f, 1f, 115f, 100f), registro.transformacoes.single())
    }

    private fun arrasto(inicio: Long): Long {
        gestos.baixar(100f, 100f, inicio)
        var t = inicio
        for (i in 1..8) {
            t = inicio + i * 10L
            mover(t, 100f + i * 20f, 100f)
        }
        return t
    }

    @Test
    fun soltarEmMovimentoLancaNaVelocidadeDoDedo() {
        val t = arrasto(0)
        gestos.soltar(260f, 100f, t + 5)
        // Rapido e reto: chega como deslize, com a velocidade para o motor lancar se nao houver para onde navegar.
        igual(floatArrayOf(2000f, 0f), registro.velocidadesDoDeslize.single())
        assertTrue(registro.lancamentos.isEmpty())
    }

    @Test
    fun arrastoLongoSoLancaNaVelocidadeDoDedo() {
        gestos.baixar(100f, 100f, 0)
        for (i in 1..60) mover(i * 10L, 100f + i * 10f, 100f)
        gestos.soltar(700f, 100f, 605)
        igual(floatArrayOf(1000f, 0f), registro.lancamentos.single())
        assertTrue(registro.deslizes.isEmpty())
    }

    @Test
    fun pararAntesDeSoltarNaoLanca() {
        val t = arrasto(0)
        gestos.soltar(260f, 100f, t + 100)
        assertTrue(registro.lancamentos.isEmpty())
        assertTrue(registro.deslizes.isEmpty())
    }

    @Test
    fun cancelarNaoLancaNemDeixaRestos() {
        arrasto(0)
        gestos.cancelar()
        gestos.soltar(260f, 100f, 90)
        mover(100, 500f, 500f)
        assertTrue(registro.lancamentos.isEmpty())
        assertTrue(registro.deslizes.isEmpty())
        assertTrue(registro.duplos.isEmpty())
        assertEquals(7, registro.transformacoes.size)  // so o que o arrasto ja tinha feito
    }

    @Test
    fun logoDepoisDaPincaNaoLanca() {
        gestos.baixar(100f, 100f, 0)
        dedos(5, 100f, 100f, 300f, 100f)
        mover(10, 80f, 100f, 320f, 100f)
        dedos(20, 80f, 100f)
        mover(30, 40f, 100f)
        mover(40, 0f, 100f)
        gestos.soltar(0f, 100f, 45)
        assertTrue(registro.lancamentos.isEmpty())
        assertTrue(registro.deslizes.isEmpty())
    }

    @Test
    fun duploToqueNoMesmoLugarAmplia() {
        gestos.baixar(100f, 100f, 0)
        gestos.soltar(101f, 100f, 60)
        gestos.baixar(110f, 105f, 200)
        gestos.soltar(110f, 105f, 260)
        igual(floatArrayOf(110f, 105f), registro.duplos.single())
        gestos.baixar(110f, 105f, 350)  // o terceiro toque nao emenda outro duplo
        gestos.soltar(110f, 105f, 400)
        assertEquals(1, registro.duplos.size)
    }

    @Test
    fun toquesLongeLentosOuDeDoisDedosNaoSaoDuplo() {
        gestos.baixar(100f, 100f, 0)
        gestos.soltar(100f, 100f, 50)
        gestos.baixar(400f, 100f, 150)  // longe
        gestos.soltar(400f, 100f, 200)
        gestos.baixar(400f, 100f, 900)  // tarde
        gestos.soltar(400f, 100f, 950)
        gestos.baixar(400f, 100f, 1000)
        dedos(1010, 400f, 100f, 600f, 100f)
        dedos(1020, 400f, 100f)
        gestos.soltar(400f, 100f, 1030)
        assertTrue(registro.duplos.isEmpty())
    }

    private fun toque(x: Float, y: Float, t: Long) {
        gestos.baixar(x, y, t)
        gestos.soltar(x, y, t + 50)
    }

    @Test
    fun umToqueEscolheNaHoraEConfirmaDepoisDaJanela() {
        toque(100f, 100f, 0)
        assertEquals(listOf("tocar 100,100"), registro.escolhas)
        gestos.vencerToque()
        gestos.vencerToque()  // um aviso atrasado nao confirma de novo
        assertEquals(listOf("tocar 100,100", "confirmar"), registro.escolhas)
    }

    @Test
    fun oDuploToqueNaoConfirmaOPrimeiro() {
        toque(100f, 100f, 0)
        toque(105f, 100f, 200)
        gestos.vencerToque()
        assertEquals(listOf("tocar 100,100"), registro.escolhas)
        assertEquals(1, registro.duplos.size)
    }

    @Test
    fun comODedoDeVoltaATelaAConfirmacaoEsperaOGestoAcabar() {
        toque(100f, 100f, 0)
        gestos.baixar(100f, 100f, 200)
        gestos.vencerToque()  // pode ser o segundo toque de um duplo
        assertEquals(listOf("tocar 100,100"), registro.escolhas)
        mover(220, 160f, 100f)
        mover(240, 220f, 100f)
        gestos.soltar(220f, 100f, 260)  // era um arrasto: confirma o toque anterior
        gestos.vencerToque()
        assertEquals(listOf("tocar 100,100", "confirmar"), registro.escolhas)
    }

    @Test
    fun outroToqueLongeConfirmaOAnteriorAntesDeEscolher() {
        toque(100f, 100f, 0)
        toque(500f, 500f, 150)
        gestos.vencerToque()
        assertEquals(listOf("tocar 100,100", "confirmar", "tocar 500,500", "confirmar"), registro.escolhas)
    }

    @Test
    fun arrastarPincarESegurarNaoEscolhemNada() {
        gestos.baixar(100f, 100f, 0)
        mover(10, 150f, 100f)
        gestos.soltar(150f, 100f, 40)
        gestos.baixar(100f, 100f, 500)
        dedos(505, 100f, 100f, 300f, 100f)
        dedos(520, 100f, 100f)
        gestos.soltar(100f, 100f, 530)
        gestos.baixar(100f, 100f, 1000)
        gestos.soltar(100f, 100f, 1700)
        gestos.vencerToque()
        assertTrue(registro.escolhas.isEmpty())
    }

    @Test
    fun gestoTomadoPeloSistemaNaoPerdeOToqueJaFeito() {
        toque(100f, 100f, 0)
        gestos.baixar(100f, 100f, 100)
        gestos.cancelar()
        gestos.vencerToque()
        assertEquals(listOf("tocar 100,100", "confirmar"), registro.escolhas)
    }

    private fun traco(dx: Float, dy: Float, duracao: Long) {
        gestos.baixar(400f, 300f, 0)
        for (i in 1..10) mover(duracao * i / 10, 400f + dx * i / 10, 300f + dy * i / 10)
        gestos.soltar(400f + dx, 300f + dy, duracao)
    }

    @Test
    fun deslizeRapidoERetoNavega() {
        traco(-160f, 10f, 150)
        traco(160f, 10f, 150)
        traco(5f, 160f, 150)
        assertEquals(listOf(1, -1, 0), registro.deslizes)
        assertTrue(registro.lancamentos.isEmpty())
    }

    @Test
    fun diagonalDevagarCurtoOuParaCimaSoLanca() {
        traco(-160f, 140f, 150)
        traco(-160f, 0f, 900)
        traco(-40f, 0f, 100)
        traco(0f, -160f, 150)
        assertTrue(registro.deslizes.isEmpty())
        assertEquals(4, registro.lancamentos.size)
    }

    @Test
    fun depoisDaPincaODeslizeNaoNavega() {
        gestos.baixar(100f, 100f, 0)
        dedos(5, 100f, 100f, 300f, 100f)
        dedos(20, 100f, 100f)
        for (i in 1..10) mover(20L + i * 20, 100f - i * 20, 100f)
        gestos.soltar(-100f, 100f, 220)
        assertTrue(registro.deslizes.isEmpty())
    }

    @Test
    fun todoToqueNovoParaOMovimento() {
        gestos.baixar(1f, 1f, 0)
        assertEquals(listOf("parar"), registro.chamadas)
    }
}
