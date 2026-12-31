package app.refrigeracao.campo.simulador

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.InsetDrawable
import android.util.TypedValue
import android.widget.ImageButton
import android.widget.TextView

/** Cores, formas e icones comuns aos controles do circuito em escala. */
internal object EstiloEscala {
    const val FUNDO = 0xF20F172A.toInt()
    const val CAIXA = 0xFF111C31.toInt()
    const val BORDA = 0xFF334155.toInt()
    const val AZUL = 0xFF0284C7.toInt()
    /** A peca acesa na barra: longe do amarelo e do vermelho dos alertas. */
    const val ACESO = 0xFF38BDF8.toInt()
    const val AMARELO = 0xFFFACC15.toInt()
    const val CLARO = 0xFFCBD5E1.toInt()
    const val CRITICO = 0xFFF87171.toInt()
    const val ATENCAO = 0xFFFBBF24.toInt()
    const val CERTO = 0xFF34D399.toInt()

    fun dp(c: Context, valor: Number): Int = (valor.toFloat() * c.resources.displayMetrics.density).toInt()

    fun fundo(c: Context, cor: Int, borda: Int, raio: Int, linha: Float = 1f) = GradientDrawable().apply {
        setColor(cor)
        cornerRadius = dp(c, raio).toFloat()
        if (borda != Color.TRANSPARENT) setStroke(dp(c, linha), borda)
    }

    fun texto(c: Context, conteudo: String, tamanho: Float, cor: Int = Color.WHITE, negrito: Boolean = true) = TextView(c).apply {
        text = conteudo
        setTextColor(cor)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, tamanho)
        if (negrito) typeface = Typeface.DEFAULT_BOLD
    }

    /** Botao redondo de 48 dp de toque e 40 dp de desenho. */
    fun redondo(c: Context, icone: Icone.Forma, descricao: String, cor: Int = 0xE6111A2B.toInt(), aoTocar: () -> Unit) = ImageButton(c).apply {
        contentDescription = descricao
        background = InsetDrawable(fundo(c, cor, BORDA, 20), dp(c, 4))
        setImageDrawable(Icone(icone, dp(c, 22)))
        setPadding(0, 0, 0, 0)
        stateListAnimator = null
        setOnClickListener { aoTocar() }
    }

    private val miniaturas = HashMap<String, Bitmap?>()

    /** Miniatura da peca; nulo = o app nao tem essa imagem (peca nova, ainda sem desenho pequeno). So a thread de interface. */
    fun miniatura(c: Context, nome: String): Bitmap? = miniaturas.getOrPut(nome) {
        if (!ImagensEscala.nomeValido(nome)) null
        else try {
            c.assets.open("cenas/pecas/$nome.webp").use { BitmapFactory.decodeStream(it) }
        } catch (_: java.io.IOException) {
            null
        }
    }
}

/** Icones em traco, desenhados aqui para nao depender da letra do aparelho. */
internal class Icone(private val forma: Forma, private val lado: Int) : Drawable() {
    enum class Forma { VOLTAR, PAUSA, TOCAR, AJUSTES, OLHO, OLHO_FECHADO, CIMA, BAIXO, CIRCUITO, FECHAR }

    private val traco = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val cheio = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }

    override fun getIntrinsicWidth() = lado
    override fun getIntrinsicHeight() = lado

    /** Desenho numa grade de 24. */
    override fun draw(canvas: Canvas) {
        val k = lado / 24f
        canvas.save()
        canvas.translate(bounds.exactCenterX() - lado / 2f, bounds.exactCenterY() - lado / 2f)
        canvas.scale(k, k)
        traco.strokeWidth = 2.2f
        fun linha(vararg p: Float) = canvas.drawPath(Path().apply {
            moveTo(p[0], p[1])
            for (i in 2 until p.size step 2) lineTo(p[i], p[i + 1])
        }, traco)
        when (forma) {
            Forma.VOLTAR -> linha(14.5f, 5f, 8f, 12f, 14.5f, 19f)
            Forma.CIMA -> linha(5f, 15f, 12f, 8.5f, 19f, 15f)
            Forma.BAIXO -> linha(5f, 9f, 12f, 15.5f, 19f, 9f)
            Forma.FECHAR -> { linha(6f, 6f, 18f, 18f); linha(18f, 6f, 6f, 18f) }
            Forma.PAUSA -> {
                canvas.drawRoundRect(RectF(6f, 5f, 10f, 19f), 1f, 1f, cheio)
                canvas.drawRoundRect(RectF(14f, 5f, 18f, 19f), 1f, 1f, cheio)
            }
            Forma.TOCAR -> canvas.drawPath(Path().apply { moveTo(8f, 4.5f); lineTo(19.5f, 12f); lineTo(8f, 19.5f); close() }, cheio)
            Forma.AJUSTES -> {
                for ((y, x) in listOf(6f to 15f, 12f to 8f, 18f to 13f)) {
                    linha(3f, y, 21f, y)
                    canvas.drawCircle(x, y, 2.8f, cheio)
                }
            }
            Forma.OLHO, Forma.OLHO_FECHADO -> {
                canvas.drawPath(Path().apply { moveTo(2f, 12f); quadTo(12f, 2.5f, 22f, 12f); quadTo(12f, 21.5f, 2f, 12f); close() }, traco)
                canvas.drawCircle(12f, 12f, 2.8f, cheio)
                if (forma == Forma.OLHO_FECHADO) linha(4f, 20f, 20f, 4f)
            }
            Forma.CIRCUITO -> {
                canvas.drawRoundRect(RectF(4f, 6f, 20f, 18f), 4f, 4f, traco)
                linha(10f, 3.5f, 13f, 6f, 10f, 8.5f)
                linha(14f, 15.5f, 11f, 18f, 14f, 20.5f)
            }
        }
        canvas.restore()
    }

    override fun setAlpha(alpha: Int) { traco.alpha = alpha; cheio.alpha = alpha }
    override fun setColorFilter(filtro: ColorFilter?) { traco.colorFilter = filtro; cheio.colorFilter = filtro }
    @Deprecated("Exigido pela classe base")
    override fun getOpacity() = PixelFormat.TRANSLUCENT
}
