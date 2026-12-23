package br.app.visualizador.core

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class Matriz4Test {
    private fun perspectiva(fovGraus: Double, aspecto: Double, perto: Double, longe: Double): DoubleArray {
        val f = 1 / Math.tan(Math.toRadians(fovGraus) / 2)
        return doubleArrayOf(f / aspecto, 0.0, 0.0, 0.0, 0.0, f, 0.0, 0.0,
            0.0, 0.0, (longe + perto) / (perto - longe), -1.0, 0.0, 0.0, 2 * longe * perto / (perto - longe), 0.0)
    }

    @Test fun inversaVezesMatrizEhIdentidade() {
        val m = Matriz4.multiplicar(perspectiva(45.0, 2.0, 0.1, 100.0),
            doubleArrayOf(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.3, -0.2, -4.0, 1.0))
        val i = Matriz4.multiplicar(Matriz4.inverter(m)!!, m)
        for (k in 0 until 16) assertEquals(if (k % 5 == 0) 1.0 else 0.0, i[k], 1e-9)
    }

    @Test fun projetaEDesprojetaNasDuasConvencoesDeProfundidade() {
        val pv = Matriz4.multiplicar(perspectiva(45.0, 1440.0 / 3120.0, 0.05, 50.0),
            doubleArrayOf(1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, -4.0, 1.0))
        val p = doubleArrayOf(0.2, -0.3, 0.1)
        val tela = Matriz4.projetar(pv, p, 1440, 3120)!!
        val clip = Matriz4.transformar(pv, p[0], p[1], p[2])
        val zNdc = clip[2] / clip[3]
        val inv = Matriz4.inverter(pv)!!
        val caixaMin = doubleArrayOf(-1.0, -1.0, -1.0); val caixaMax = doubleArrayOf(1.0, 1.0, 1.0)
        // profundidade convencional [0,1] e invertida (reversed-Z)
        for (prof in listOf(((zNdc + 1) / 2).toFloat(), ((1 - zNdc) / 2).toFloat())) {
            val w = Matriz4.desprojetar(inv, tela[0], tela[1], 1440, 3120, prof, caixaMin, caixaMax)!!
            assertArrayEquals(p, w, 2e-3)
        }
    }
}
