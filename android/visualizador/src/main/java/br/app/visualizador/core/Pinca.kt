package br.app.visualizador.core

import kotlin.math.hypot

/**
 * Movimento de um ou mais dedos entre dois eventos de toque: deslocamento do centro e variação da abertura.
 * Sem limiar nem gesto travado: deslocar e ampliar acontecem juntos.
 */
class Pinca {
    /** [dx], [dy] do centro dos dedos, [fator] de ampliação e o centro atual ([x], [y]). */
    class Passo(val dx: Float, val dy: Float, val fator: Float, val x: Float, val y: Float, val dedos: Int)

    private var ids = IntArray(0)
    private var x = 0f
    private var y = 0f
    private var abertura = 0f

    fun reiniciar() { ids = IntArray(0) }

    /** Devolve null quando entra ou sai um dedo: é só a nova referência, para a vista não pular. */
    fun mover(novosIds: IntArray, xs: FloatArray, ys: FloatArray): Passo? {
        val n = novosIds.size
        if (n == 0) { reiniciar(); return null }
        var cx = 0f; var cy = 0f
        for (i in 0 until n) { cx += xs[i]; cy += ys[i] }
        cx /= n; cy /= n
        var media = 0f
        for (i in 0 until n) media += hypot(xs[i] - cx, ys[i] - cy)
        media /= n
        val mesmos = ids.contentEquals(novosIds)
        val passo = if (!mesmos) null else {
            val fator = if (n > 1 && abertura > MINIMA && media > MINIMA) media / abertura else 1f
            Passo(cx - x, cy - y, fator, cx, cy, n)
        }
        ids = novosIds; x = cx; y = cy; abertura = media
        return passo
    }

    private companion object { const val MINIMA = 8f }
}
