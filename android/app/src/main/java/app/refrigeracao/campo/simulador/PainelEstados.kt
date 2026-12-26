package app.refrigeracao.campo.simulador

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView

/** Legenda do ponto mostrado: o estado, por que muda e quanto e liquido ou vapor. So a thread de interface. */
internal class PainelEstados(activity: Activity, botoes: List<View>, private val curto: Boolean = false) : LinearLayout(activity) {
    private val titulo = texto(16f, Color.WHITE, true)
    private val explicacao = texto(13f, 0xFFE2E8F0.toInt()).apply {
        minLines = 2
        maxLines = 4
    }
    private val liquido = View(activity)
    private val vapor = View(activity)
    private val parcela = if (curto) texto(16f, Color.WHITE, true) else texto(12f, 0xFFCBD5E1.toInt())
    private var trecho: TrechoEstado? = null
    private var porcento = -1

    init {
        orientation = VERTICAL
        isClickable = true  // o toque na legenda nao passa para o desenho
        setPadding(dp(14), dp(2), dp(6), dp(8))
        background = GradientDrawable().apply {
            setColor(0xF2101826.toInt())
            cornerRadius = dp(14).toFloat()
            setStroke(dp(1), 0x6638BDF8)
        }
        addView(LinearLayout(activity).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(titulo, LayoutParams(0, JUSTO, 1f))
            for (b in botoes) addView(b)
        }, LayoutParams(CHEIO, JUSTO))
        if (!curto) addView(explicacao, LayoutParams(CHEIO, JUSTO).apply { rightMargin = dp(8) })
        addView(LinearLayout(activity).apply {
            addView(liquido, LayoutParams(0, CHEIO, 1f))
            addView(vapor, LayoutParams(0, CHEIO, 1f))
        }, LayoutParams(CHEIO, dp(8)).apply { setMargins(0, dp(6), dp(8), dp(4)) })
        addView(parcela, LayoutParams(CHEIO, JUSTO).apply { rightMargin = dp(8) })
    }

    fun mostrar(novo: TrechoEstado, porcentoLiquido: Int) {
        if (novo != trecho) {
            trecho = novo
            porcento = -1  // o lado de pressao tambem vai no texto da parcela
            titulo.text = novo.titulo
            explicacao.text = novo.texto
            liquido.setBackgroundColor(if (novo.alta) 0xFFE61A1A.toInt() else 0xFF2161FA.toInt())
            vapor.setBackgroundColor(if (novo.alta) 0xFFFF8C33.toInt() else 0xFF66EDFF.toInt())
        }
        if (porcentoLiquido == porcento) return
        porcento = porcentoLiquido
        liquido.layoutParams = LayoutParams(0, CHEIO, porcento.toFloat())
        vapor.layoutParams = LayoutParams(0, CHEIO, 100f - porcento)
        val partes = "Líquido $porcento% · Vapor ${100 - porcento}% em massa"
        parcela.text = if (curto) "$partes · ${if (novo.alta) "alta" else "baixa"} pressão"
                       else "$partes, do modelo do app. Ondas, bolhas, gotas e setas de calor são ilustrativas."
    }

    private fun texto(tamanho: Float, cor: Int, negrito: Boolean = false) = TextView(context).apply {
        setTextColor(cor)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, tamanho)
        if (negrito) setTypeface(typeface, Typeface.BOLD)
    }

    private fun dp(valor: Int) = (valor * resources.displayMetrics.density).toInt()

    private companion object {
        const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
