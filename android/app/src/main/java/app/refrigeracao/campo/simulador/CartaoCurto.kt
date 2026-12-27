package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import app.refrigeracao.campo.simulador.EstiloEscala.dp

/** Cartao curto da peca: o alerta, como o refrigerante entra e sai, e uma frase. O resto fica em "Ver detalhes". */
@SuppressLint("ViewConstructor")
internal class CartaoCurto(
    contexto: Context, dados: CartaoPeca, resumo: ResumoCartao, private val alturaMaxima: Int, extra: View?,
    aoFechar: () -> Unit, aoVerDetalhes: () -> Unit
) : LinearLayout(contexto) {
    init {
        orientation = VERTICAL
        isClickable = true
        val corDoAlerta = if (dados.critico) EstiloEscala.CRITICO else EstiloEscala.ATENCAO
        background = EstiloEscala.fundo(contexto, 0xF2101826.toInt(), if (dados.alerta.isEmpty()) 0x6638BDF8 else corDoAlerta, 14)
        setPadding(dp(contexto, 14), dp(contexto, 4), dp(contexto, 6), dp(contexto, 4))
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        addView(LinearLayout(contexto).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(EstiloEscala.texto(contexto, dados.titulo, 17f), LayoutParams(0, JUSTO, 1f))
            addView(EstiloEscala.redondo(contexto, Icone.Forma.FECHAR, "Fechar cartão") { aoFechar() }, LayoutParams(dp(contexto, 48), dp(contexto, 48)))
        }, LayoutParams(CHEIO, JUSTO))
        val corpo = LinearLayout(contexto).apply {
            orientation = VERTICAL
            setPadding(0, 0, dp(contexto, 8), 0)
            if (dados.alerta.isNotEmpty()) addView(EstiloEscala.texto(contexto, dados.alerta, 13f, corDoAlerta).apply {
                setPadding(0, 0, 0, dp(contexto, 6))
            })
            extra?.let { addView(it, LayoutParams(CHEIO, JUSTO)) }
            resumo.antes?.let { addView(fluido("Entra", it)) }
            resumo.depois?.let { addView(fluido("Sai", it)) }
            if (resumo.texto.isNotEmpty()) addView(EstiloEscala.texto(contexto, resumo.texto, 14f, 0xFFE2E8F0.toInt(), false).apply {
                setPadding(0, dp(contexto, 6), 0, 0)
            })
        }
        addView(ScrollView(contexto).apply { addView(corpo) }, LayoutParams(CHEIO, JUSTO, 1f))
        addView(EstiloEscala.texto(contexto, "Ver detalhes", 14f, 0xFF7DD3FC.toInt()).apply {
            gravity = Gravity.CENTER_VERTICAL
            minHeight = dp(contexto, 48)
            isFocusable = true
            setOnClickListener { aoVerDetalhes() }
        }, LayoutParams(CHEIO, JUSTO))
    }

    private fun fluido(rotulo: String, f: FluidoCartao) = LinearLayout(context).apply {
        gravity = Gravity.CENTER_VERTICAL
        addView(EstiloEscala.texto(context, rotulo, 13f, EstiloEscala.CLARO, false), LayoutParams(dp(context, 44), JUSTO))
        addView(View(context).apply { background = EstiloEscala.fundo(context, f.cor, Color.WHITE, 7) },
            LayoutParams(dp(context, 14), dp(context, 14)).apply { rightMargin = dp(context, 8) })
        addView(EstiloEscala.texto(context, f.nome, 14f), LayoutParams(0, JUSTO, 1f))
        setPadding(0, dp(context, 2), 0, dp(context, 2))
    }

    override fun onMeasure(largura: Int, altura: Int) {
        val limite = minOf(alturaMaxima, MeasureSpec.getSize(altura).takeIf { MeasureSpec.getMode(altura) != MeasureSpec.UNSPECIFIED } ?: alturaMaxima)
        super.onMeasure(largura, MeasureSpec.makeMeasureSpec(maxOf(limite, 0), MeasureSpec.AT_MOST))
    }

    private companion object {
        const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
