package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.MotionEvent
import android.view.View
import app.refrigeracao.campo.simulador.EstiloEscala.dp
import org.json.JSONArray
import org.json.JSONObject

/** O circuito em miniatura, em milimetros do desenho: o caminho do refrigerante, com a cor dele, e as pecas grandes. */
class MapaEscala internal constructor(
    val largura: Float, val altura: Float, private val passo: Float,
    val x: FloatArray, val y: FloatArray, val cores: IntArray,
    /** esquerda, topo, largura e altura de cada peca. */
    val caixas: List<FloatArray>
) {
    /** Ponto do caminho a `mm` da saida do compressor. */
    fun indice(mm: Float): Int = (mm / passo + 0.5f).toInt().coerceIn(0, x.size - 1)

    companion object {
        private const val MAX_PONTOS = 1000
        private const val MAX_CAIXAS = 16

        /** `null` = sem mapa, ou dados que nao servem: a tela abre sem ele. */
        fun ler(json: JSONObject?): MapaEscala? {
            if (json == null) return null
            val largura = json.optDouble("width", 0.0).toFloat()
            val altura = json.optDouble("height", 0.0).toFloat()
            val passo = json.optDouble("step", 0.0).toFloat()
            val pontos = numeros(json.optJSONArray("points"), MAX_PONTOS * 2) ?: return null
            val indices = json.optJSONArray("colors") ?: return null
            val paleta = json.optJSONArray("palette") ?: return null
            if (!(largura > 0f && altura > 0f && passo > 0f) || pontos.size < 4 || pontos.size != indices.length() * 2) return null
            val cores = List(paleta.length()) { TelaEscala.corHex(paleta.optString(it)) ?: return null }
            val n = indices.length()
            val porPonto = IntArray(n) { cores.getOrNull(indices.optInt(it, -1)) ?: return null }
            val lista = json.optJSONArray("boxes") ?: JSONArray()
            if (lista.length() > MAX_CAIXAS) return null
            val caixas = List(lista.length()) { i -> numeros(lista.optJSONArray(i), 4)?.takeIf { it.size == 4 } ?: return null }
            return MapaEscala(largura, altura, passo, FloatArray(n) { pontos[it * 2] }, FloatArray(n) { pontos[it * 2 + 1] }, porPonto, caixas)
        }

        private fun numeros(json: JSONArray?, limite: Int): FloatArray? {
            if (json == null || json.length() > limite) return null
            val saida = FloatArray(json.length()) { json.optDouble(it, Double.NaN).toFloat() }
            return if (saida.all { it.isFinite() }) saida else null
        }
    }
}

/** Mostra onde a camera esta e onde o refrigerante passa. Tocar ou arrastar nele leva a camera para la. */
@SuppressLint("ViewConstructor")
internal class MapaCircuito(contexto: Context, private var mapa: MapaEscala, private val aoIr: (Float, Float) -> Unit) : View(contexto) {
    private val pinta = Paint(Paint.ANTI_ALIAS_FLAG)
    private val visivel = RectF()
    private var ponto = -1f
    private val margem = dp(contexto, 7).toFloat()

    init {
        background = EstiloEscala.fundo(contexto, 0xE60B1220.toInt(), EstiloEscala.BORDA, 10)
        contentDescription = "Mapa do circuito. Toque para ir a um lugar."
    }

    fun trocar(novo: MapaEscala) {
        mapa = novo
        requestLayout()
        invalidate()
    }

    /** `area`: o que a camera mostra, em mm; `mm`: ponto marcado no caminho, negativo = nenhum. */
    fun mostrar(area: RectF, mm: Float) {
        if (area == visivel && mm == ponto) return
        visivel.set(area)
        ponto = mm
        invalidate()
    }

    private fun escala() = minOf((width - 2 * margem) / mapa.largura, (height - 2 * margem) / mapa.altura)

    override fun onMeasure(larguraSpec: Int, alturaSpec: Int) {
        val largura = MeasureSpec.getSize(larguraSpec)
        setMeasuredDimension(largura, ((largura - 2 * margem) * mapa.altura / mapa.largura + 2 * margem).toInt())
    }

    override fun onDraw(canvas: Canvas) {
        val k = escala()
        val d = resources.displayMetrics.density
        canvas.save()
        canvas.translate(margem, margem)
        pinta.style = Paint.Style.FILL
        pinta.color = 0xFF26354F.toInt()
        for (c in mapa.caixas) canvas.drawRoundRect(c[0] * k, c[1] * k, (c[0] + c[2]) * k, (c[1] + c[3]) * k, 2 * d, 2 * d, pinta)
        pinta.style = Paint.Style.STROKE
        pinta.strokeWidth = 1.6f * d
        pinta.strokeCap = Paint.Cap.ROUND
        for (i in 1 until mapa.x.size) {
            pinta.color = mapa.cores[i]
            canvas.drawLine(mapa.x[i - 1] * k, mapa.y[i - 1] * k, mapa.x[i] * k, mapa.y[i] * k, pinta)
        }
        if (!visivel.isEmpty) {
            val r = RectF(visivel.left.coerceIn(0f, mapa.largura) * k, visivel.top.coerceIn(0f, mapa.altura) * k,
                visivel.right.coerceIn(0f, mapa.largura) * k, visivel.bottom.coerceIn(0f, mapa.altura) * k)
            pinta.color = Color.WHITE
            pinta.strokeWidth = 1.5f * d
            canvas.drawRoundRect(r, 2 * d, 2 * d, pinta)
        }
        if (ponto >= 0f) {
            val i = mapa.indice(ponto)
            pinta.style = Paint.Style.FILL
            pinta.color = Color.WHITE
            canvas.drawCircle(mapa.x[i] * k, mapa.y[i] * k, 4.5f * d, pinta)
            pinta.color = mapa.cores[i]
            canvas.drawCircle(mapa.x[i] * k, mapa.y[i] * k, 3f * d, pinta)
        }
        canvas.restore()
    }

    @SuppressLint("ClickableViewAccessibility")  // com leitor de tela, a barra de pecas leva a cada lugar
    override fun onTouchEvent(evento: MotionEvent): Boolean {
        if (evento.actionMasked == MotionEvent.ACTION_DOWN) parent?.requestDisallowInterceptTouchEvent(true)
        if (evento.actionMasked == MotionEvent.ACTION_DOWN || evento.actionMasked == MotionEvent.ACTION_MOVE) {
            val k = escala()
            aoIr(((evento.x - margem) / k).coerceIn(0f, mapa.largura), ((evento.y - margem) / k).coerceIn(0f, mapa.altura))
        }
        return true
    }
}
