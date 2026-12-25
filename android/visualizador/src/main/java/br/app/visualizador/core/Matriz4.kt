package br.app.visualizador.core

/** Matrizes 4x4 em ordem de coluna (mesma convenção do Filament/OpenGL). */
object Matriz4 {
    fun multiplicar(a: DoubleArray, b: DoubleArray): DoubleArray {
        val r = DoubleArray(16)
        for (c in 0 until 4) for (l in 0 until 4) {
            var s = 0.0
            for (k in 0 until 4) s += a[k * 4 + l] * b[c * 4 + k]
            r[c * 4 + l] = s
        }
        return r
    }

    fun transformar(m: DoubleArray, x: Double, y: Double, z: Double, w: Double = 1.0): DoubleArray =
        doubleArrayOf(
            m[0] * x + m[4] * y + m[8] * z + m[12] * w,
            m[1] * x + m[5] * y + m[9] * z + m[13] * w,
            m[2] * x + m[6] * y + m[10] * z + m[14] * w,
            m[3] * x + m[7] * y + m[11] * z + m[15] * w,
        )

    fun deFloat(f: FloatArray): DoubleArray = DoubleArray(16) { f[it].toDouble() }

    /** Inversa geral (Gauss-Jordan). Retorna null se a matriz for singular. */
    fun inverter(m: DoubleArray): DoubleArray? {
        // copia para linhas-colunas [l][c]
        val a = Array(4) { l -> DoubleArray(8) { c -> if (c < 4) m[c * 4 + l] else if (c - 4 == l) 1.0 else 0.0 } }
        for (col in 0 until 4) {
            var piv = col
            for (l in col + 1 until 4) if (Math.abs(a[l][col]) > Math.abs(a[piv][col])) piv = l
            if (Math.abs(a[piv][col]) < 1e-14) return null
            val t = a[col]; a[col] = a[piv]; a[piv] = t
            val d = a[col][col]
            for (c in 0 until 8) a[col][c] /= d
            for (l in 0 until 4) if (l != col) {
                val f = a[l][col]
                if (f != 0.0) for (c in 0 until 8) a[l][c] -= f * a[col][c]
            }
        }
        return DoubleArray(16) { i -> val c = i / 4; val l = i % 4; a[l][c + 4] }
    }

    /** Projeta um ponto do mundo para pixels da tela (origem no canto superior esquerdo). Null se atrás da câmera. */
    fun projetar(pv: DoubleArray, p: DoubleArray, largura: Int, altura: Int): FloatArray? {
        val c = transformar(pv, p[0], p[1], p[2])
        if (c[3] <= 1e-9) return null
        val nx = c[0] / c[3]; val ny = c[1] / c[3]
        return floatArrayOf(((nx + 1) / 2 * largura).toFloat(), ((1 - ny) / 2 * altura).toFloat())
    }

    /**
     * Converte um ponto de tela + profundidade do pick em coordenada do mundo.
     * Testa as duas convenções de profundidade (direta e invertida) e fica com a que cai
     * dentro da caixa do modelo, para não depender de detalhes do motor gráfico.
     */
    fun desprojetar(invPV: DoubleArray, x: Float, yTopo: Float, largura: Int, altura: Int, profundidade: Float,
                    caixaMin: DoubleArray, caixaMax: DoubleArray): DoubleArray? {
        val nx = 2.0 * x / largura - 1.0
        val ny = 1.0 - 2.0 * yTopo / altura
        val candidatos = listOf(1.0 - 2.0 * profundidade, 2.0 * profundidade - 1.0, profundidade.toDouble())
            .map { z -> transformar(invPV, nx, ny, z).let { v -> if (Math.abs(v[3]) < 1e-12) null else doubleArrayOf(v[0] / v[3], v[1] / v[3], v[2] / v[3]) } }
            .filterNotNull()
        if (candidatos.isEmpty()) return null
        val centro = DoubleArray(3) { (caixaMin[it] + caixaMax[it]) / 2 }
        val diag = Medida.distancia3(caixaMin, caixaMax).coerceAtLeast(1e-9)
        fun foraDaCaixa(p: DoubleArray): Double {
            var d = 0.0
            for (i in 0 until 3) {
                val folga = diag * 0.02
                if (p[i] < caixaMin[i] - folga) d += caixaMin[i] - folga - p[i]
                if (p[i] > caixaMax[i] + folga) d += p[i] - caixaMax[i] - folga
            }
            return d
        }
        return candidatos.minWithOrNull(compareBy<DoubleArray> { foraDaCaixa(it) }.thenBy { Medida.distancia3(it, centro) })
    }
}
