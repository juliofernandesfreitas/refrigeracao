package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.tan

class CameraOrbitalTest {
    private val fov = PI / 4
    private val minimo = doubleArrayOf(-1.0, -1.0, -5.0)
    private val maximo = doubleArrayOf(1.0, 1.0, -3.0)

    private fun enquadrada() = CameraOrbital(fov).apply { enquadrar(minimo, maximo, 1000, 2000) }

    /** Posição na tela de um ponto visto de frente (azimute e elevação zero). */
    private fun naTela(c: CameraOrbital, p: DoubleArray): Pair<Double, Double> {
        val f = 1000.0 / tan(fov / 2) // metade da altura de 2000 px
        val prof = c.posicao()[2] - p[2]
        return 500 + (p[0] - c.centro[0]) / prof * f to 1000 - (p[1] - c.centro[1]) / prof * f
    }

    @Test fun enquadrarPoeOModeloInteiroNaTelaEmRetrato() {
        val c = enquadrada()
        for (x in listOf(-1.0, 1.0)) for (y in listOf(-1.0, 1.0)) for (z in listOf(-5.0, -3.0)) {
            val (tx, ty) = naTela(c, doubleArrayOf(x, y, z))
            assertTrue(tx in 0.0..1000.0 && ty in 0.0..2000.0)
        }
    }

    @Test fun deslocarAcompanhaODedo() {
        val c = enquadrada()
        val p = c.centro.copyOf()
        c.deslocar(120f, -80f, 2000)
        val (x, y) = naTela(c, p)
        assertEquals(620.0, x, 1e-6)
        assertEquals(920.0, y, 1e-6)
    }

    @Test fun aproximarMantemOPontoSobOsDedos() {
        val c = enquadrada()
        val p = c.centro.copyOf().also { it[0] += 0.4; it[1] += 0.3 }
        val (x, y) = naTela(c, p)
        c.aproximar(2.5f, x.toFloat(), y.toFloat(), 1000, 2000)
        val (nx, ny) = naTela(c, p)
        assertEquals(x, nx, 0.01)
        assertEquals(y, ny, 0.01)
    }

    @Test fun centralizarNaoMoveACamera() {
        val c = enquadrada()
        c.girar(200f, 100f, 1000, 2000)
        val antes = c.posicao()
        c.centralizar(doubleArrayOf(0.5, 0.2, -3.5))
        val depois = c.posicao()
        for (i in 0 until 3) assertEquals(antes[i], depois[i], 1e-9)
    }

    @Test fun pincaNaoPulaQuandoEntraOutroDedo() {
        val p = Pinca()
        assertNull(p.mover(intArrayOf(0), floatArrayOf(100f), floatArrayOf(100f)))
        assertNull(p.mover(intArrayOf(0, 1), floatArrayOf(100f, 300f), floatArrayOf(100f, 100f)))
        // dois dedos juntos, sem abrir: só desloca
        val arrasto = p.mover(intArrayOf(0, 1), floatArrayOf(103f, 303f), floatArrayOf(105f, 105f))!!
        assertEquals(3f, arrasto.dx, 1e-4f)
        assertEquals(5f, arrasto.dy, 1e-4f)
        assertEquals(1f, arrasto.fator, 1e-4f)
        val abre = p.mover(intArrayOf(0, 1), floatArrayOf(3f, 403f), floatArrayOf(105f, 105f))!!
        assertEquals(2f, abre.fator, 1e-4f)
        assertNull(p.mover(intArrayOf(1), floatArrayOf(403f), floatArrayOf(105f)))
    }
}
