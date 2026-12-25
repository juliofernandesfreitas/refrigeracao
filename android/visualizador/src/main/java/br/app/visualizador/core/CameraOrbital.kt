package br.app.visualizador.core

import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan

/**
 * Câmera do 3D: gira em torno de um centro, desloca acompanhando o dedo e aproxima em direção ao ponto tocado.
 * Medidas de tela em pixels, com a origem no canto superior esquerdo.
 */
class CameraOrbital(private val fovVertical: Double) {
    val centro = doubleArrayOf(0.0, 0.0, -4.0)
    var distancia = 5.0
        private set
    var azimute = 0.0
        private set
    var elevacao = 0.0
        private set

    fun posicao(): DoubleArray = doubleArrayOf(
        centro[0] + distancia * cos(elevacao) * sin(azimute),
        centro[1] + distancia * sin(elevacao),
        centro[2] + distancia * cos(elevacao) * cos(azimute),
    )

    /** Atravessar o menor lado da tela gira [VOLTA] radianos. O modelo acompanha o dedo. */
    fun girar(dx: Float, dy: Float, largura: Int, altura: Int) {
        val s = VOLTA / min(largura, altura).coerceAtLeast(1)
        azimute -= dx * s
        elevacao = (elevacao + dy * s).coerceIn(-LIMITE, LIMITE)
    }

    /** O que está na distância do centro acompanha o dedo pixel a pixel. */
    fun deslocar(dx: Float, dy: Float, altura: Int) {
        val p = porPixel(altura)
        somar(centro, direita(), -dx * p)
        somar(centro, cima(), dy * p)
    }

    /** [fator] maior que 1 aproxima. O ponto sob (x, y) fica parado na tela. */
    fun aproximar(fator: Float, x: Float, y: Float, largura: Int, altura: Int) {
        if (fator <= 0f) return
        val nova = (distancia / fator).coerceIn(MINIMA, MAXIMA)
        val k = nova / distancia
        val p = porPixel(altura)
        val ponto = centro.copyOf()
        somar(ponto, direita(), (x - largura / 2f) * p)
        somar(ponto, cima(), (altura / 2f - y) * p)
        for (i in 0 until 3) centro[i] = ponto[i] + (centro[i] - ponto[i]) * k
        distancia = nova
    }

    /** Volta à vista de frente com o modelo inteiro na tela, em retrato ou paisagem. */
    fun enquadrar(minimo: DoubleArray, maximo: DoubleArray, largura: Int, altura: Int) {
        for (i in 0 until 3) centro[i] = (minimo[i] + maximo[i]) / 2
        azimute = 0.0; elevacao = 0.0
        val raio = sqrt((0 until 3).sumOf { val d = maximo[it] - minimo[it]; d * d }) / 2
        val aspecto = largura.toDouble() / altura.coerceAtLeast(1)
        val meio = min(fovVertical / 2, atan(tan(fovVertical / 2) * aspecto))
        distancia = (raio / sin(meio)).coerceIn(MINIMA, MAXIMA)
    }

    /** Passa a girar em torno de [ponto] sem mudar a direção do olhar. */
    fun centralizar(ponto: DoubleArray) {
        val olho = posicao()
        val d = DoubleArray(3) { olho[it] - ponto[it] }
        val r = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2])
        if (r < 1e-6) return
        for (i in 0 until 3) centro[i] = ponto[i]
        distancia = r.coerceIn(MINIMA, MAXIMA)
        elevacao = asin((d[1] / r).coerceIn(-1.0, 1.0)).coerceIn(-LIMITE, LIMITE)
        azimute = kotlin.math.atan2(d[0], d[2])
    }

    private fun porPixel(altura: Int) = 2 * distancia * tan(fovVertical / 2) / altura.coerceAtLeast(1)
    private fun direita() = doubleArrayOf(cos(azimute), 0.0, -sin(azimute))
    private fun cima() = doubleArrayOf(-sin(elevacao) * sin(azimute), cos(elevacao), -sin(elevacao) * cos(azimute))
    private fun somar(alvo: DoubleArray, v: DoubleArray, k: Double) { for (i in 0 until 3) alvo[i] += v[i] * k }

    companion object {
        const val VOLTA = PI * 1.2
        const val LIMITE = PI / 2 - 0.02
        const val MINIMA = 0.12
        const val MAXIMA = 60.0
    }
}
