package app.refrigeracao.campo.simulador

import kotlin.math.abs
import kotlin.math.hypot

/**
 * Gestos da tela nativa, sem classes do Android (testados no computador): um dedo arrasta; dois ou mais arrastam
 * e ampliam ao mesmo tempo, em torno do ponto entre eles; soltar em movimento lanca; um toque escolhe a peca e
 * dois ampliam; um deslize rapido e reto passa de peca ou volta ([Saida.deslizar]). A escolha aparece na hora ([Saida.tocar]); o cartao so depois da janela do duplo toque
 * ([Saida.confirmarToque]), para o primeiro toque de um duplo nao abrir nada.
 *
 * Sempre que um dedo entra ou sai, a referencia recomeca e nada se move: e isso que evita saltos. Nada aqui
 * aloca durante o gesto. A inercia e as animacoes ficam no motor, que as desenha quadro a quadro.
 */
class GestosCircuito(private val limites: Limites, private val saida: Saida) {

    /** Distancias em px e tempos em ms, ja na densidade da tela. */
    class Limites(
        val folgaToque: Float,
        val folgaDuplo: Float,
        val tempoToqueMs: Long,
        val velocidadeMinima: Float,
        val velocidadeMaxima: Float,
        /** Abaixo desta distancia media dos dedos ao centro, nao ha zoom: o tremor viraria salto. */
        val envergaduraMinima: Float,
        /** Menor percurso de um deslize que troca de peca. */
        val deslizeMinimo: Float
    )

    interface Saida {
        fun parar()
        fun transformar(dx: Float, dy: Float, fator: Float, x: Float, y: Float)
        fun lancar(vx: Float, vy: Float)
        /** Deslize rapido de um dedo: 1 = para a esquerda (proxima), -1 = para a direita, 0 = para baixo (volta). */
        fun deslizar(passo: Int, vx: Float, vy: Float)
        fun duploToque(x: Float, y: Float)
        fun tocar(x: Float, y: Float)
        fun confirmarToque()
    }

    private var dedos = 0
    private var arrastando = false
    private var centroX = 0f
    private var centroY = 0f
    private var envergadura = 0f

    private var toquePossivel = false
    private var inicioT = 0L
    private var inicioX = 0f
    private var inicioY = 0f
    private var haToqueAnterior = false
    private var pendente = false
    private var toqueT = 0L
    private var toqueX = 0f
    private var toqueY = 0f
    private var ultimoMultiploT = SEM_TEMPO

    // Ultimas posicoes do dedo, para a velocidade ao soltar.
    private val amostraT = LongArray(AMOSTRAS)
    private val amostraX = FloatArray(AMOSTRAS)
    private val amostraY = FloatArray(AMOSTRAS)
    private var total = 0

    fun baixar(x: Float, y: Float, t: Long) {
        saida.parar()
        dedos = 1
        arrastando = false
        centroX = x
        centroY = y
        toquePossivel = true
        inicioT = t
        inicioX = x
        inicioY = y
        ultimoMultiploT = SEM_TEMPO
        total = 0
    }

    /** Um dedo entrou ou saiu: `x` e `y` tem os `n` que continuam na tela. */
    fun mudarDedos(x: FloatArray, y: FloatArray, n: Int, t: Long) {
        if (dedos == 0 || n <= 0) return
        ultimoMultiploT = t
        toquePossivel = false
        arrastando = n >= 2  // com um dedo so, a folga vale de novo: quem levanta a mao treme
        total = 0
        recomecar(x, y, n)
    }

    fun mover(x: FloatArray, y: FloatArray, n: Int, t: Long) {
        if (dedos == 0 || n <= 0) return
        if (n != dedos) {
            mudarDedos(x, y, n, t)
            return
        }
        var cx = 0f
        var cy = 0f
        for (i in 0 until n) {
            cx += x[i]
            cy += y[i]
        }
        cx /= n
        cy /= n
        if (n == 1) {
            if (!arrastando) {
                if (hypot(cx - centroX, cy - centroY) <= limites.folgaToque) return
                arrastando = true
                toquePossivel = false
                centroX = cx  // comeca daqui: entregar a folga de uma vez seria um salto
                centroY = cy
                amostrar(cx, cy, t)
                return
            }
            amostrar(cx, cy, t)
        }
        val atual = mediaAoCentro(x, y, n, cx, cy)
        val fator = if (n >= 2 && envergadura >= limites.envergaduraMinima && atual >= limites.envergaduraMinima) {
            atual / envergadura
        } else {
            1f
        }
        val dx = cx - centroX
        val dy = cy - centroY
        centroX = cx
        centroY = cy
        envergadura = atual
        if (dx != 0f || dy != 0f || fator != 1f) saida.transformar(dx, dy, fator, cx, cy)
    }

    /** O ultimo dedo saiu. */
    fun soltar(x: Float, y: Float, t: Long) {
        if (dedos == 0) return
        if (toquePossivel && t - inicioT <= limites.tempoToqueMs && hypot(x - inicioX, y - inicioY) <= limites.folgaToque) {
            val duplo = haToqueAnterior && inicioT - toqueT <= limites.tempoToqueMs &&
                hypot(inicioX - toqueX, inicioY - toqueY) <= limites.folgaDuplo
            haToqueAnterior = !duplo
            toqueT = t
            toqueX = inicioX
            toqueY = inicioY
            if (duplo) {
                pendente = false
                saida.duploToque(x, y)
            } else {
                confirmar()  // o anterior nao era metade de um duplo
                pendente = true
                saida.tocar(x, y)
            }
        } else {
            haToqueAnterior = false
            if (arrastando && dedos == 1) lancarSeEmMovimento(x, y, t)
            confirmar()
        }
        dedos = 0
    }

    /** Passou a janela do duplo toque. Com um dedo na tela, e o fim desse gesto que decide. */
    fun vencerToque() {
        if (dedos == 0) confirmar()
    }

    private fun confirmar() {
        if (!pendente) return
        pendente = false
        saida.confirmarToque()
    }

    /** O sistema tomou o gesto (ou rejeitou a palma): nada e lancado. */
    fun cancelar() {
        dedos = 0
        arrastando = false
        haToqueAnterior = false
        total = 0
        confirmar()
    }

    private fun recomecar(x: FloatArray, y: FloatArray, n: Int) {
        var cx = 0f
        var cy = 0f
        for (i in 0 until n) {
            cx += x[i]
            cy += y[i]
        }
        dedos = n
        centroX = cx / n
        centroY = cy / n
        envergadura = mediaAoCentro(x, y, n, centroX, centroY)
    }

    private fun mediaAoCentro(x: FloatArray, y: FloatArray, n: Int, cx: Float, cy: Float): Float {
        var soma = 0f
        for (i in 0 until n) soma += hypot(x[i] - cx, y[i] - cy)
        return soma / n
    }

    private fun amostrar(x: Float, y: Float, t: Long) {
        val i = total % AMOSTRAS
        amostraT[i] = t
        amostraX[i] = x
        amostraY[i] = y
        total++
    }

    /** O passo de um deslize, ou `null`: rapido, reto e so com um dedo do comeco ao fim. */
    private fun passoDoDeslize(dx: Float, dy: Float, ms: Long): Int? {
        if (ultimoMultiploT != SEM_TEMPO || ms > DESLIZE_MS) return null
        val ax = abs(dx)
        val ay = abs(dy)
        return when {
            ax >= limites.deslizeMinimo && ax >= ay * RETIDAO -> if (dx < 0f) 1 else -1
            dy >= limites.deslizeMinimo && ay >= ax * RETIDAO -> 0
            else -> null
        }
    }

    private fun lancarSeEmMovimento(x: Float, y: Float, t: Long) {
        if (total < 2 || (ultimoMultiploT != SEM_TEMPO && t - ultimoMultiploT < SOSSEGO_APOS_PINCA_MS)) return
        val ultima = (total - 1) % AMOSTRAS
        if (t - amostraT[ultima] > PARADO_MS) return
        var primeira = ultima
        for (k in 2..minOf(total, AMOSTRAS)) {
            val i = (total - k) % AMOSTRAS
            if (amostraT[ultima] - amostraT[i] > JANELA_MS) break
            primeira = i
        }
        val dt = (amostraT[ultima] - amostraT[primeira]) / 1000f
        if (dt < 0.008f) return
        val vx = (amostraX[ultima] - amostraX[primeira]) / dt
        val vy = (amostraY[ultima] - amostraY[primeira]) / dt
        val modulo = hypot(vx, vy)
        if (modulo < limites.velocidadeMinima) return
        val corte = minOf(modulo, limites.velocidadeMaxima) / modulo
        val passo = passoDoDeslize(x - inicioX, y - inicioY, t - inicioT)
        if (passo == null) saida.lancar(vx * corte, vy * corte) else saida.deslizar(passo, vx * corte, vy * corte)
    }

    private companion object {
        const val AMOSTRAS = 24
        const val JANELA_MS = 100L
        const val PARADO_MS = 40L
        const val DESLIZE_MS = 450L
        const val RETIDAO = 1.6f
        const val SOSSEGO_APOS_PINCA_MS = 120L
        const val SEM_TEMPO = Long.MIN_VALUE
    }
}
