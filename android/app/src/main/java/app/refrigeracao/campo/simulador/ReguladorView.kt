package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.SeekBar
import app.refrigeracao.campo.simulador.EstiloEscala.dp
import kotlin.math.roundToInt

/** Regulador de pressao no cartao de um pressostato ou, com `parte` vazia, nos ajustes. So a thread de interface. */
@SuppressLint("ViewConstructor")
internal class ReguladorView(contexto: Context, private val r: RegulagemPressao, private val parte: String, private val aoMudar: () -> Unit) :
    LinearLayout(contexto) {
    private val estado = EstiloEscala.texto(contexto, "", 13f)
    private val reguas = ArrayList<Regua>()

    init {
        orientation = VERTICAL
        val l = r.limites
        addView(estado, LayoutParams(CHEIO, JUSTO).apply { topMargin = dp(contexto, 6) })
        reguas += Regua("Pressão de alta", l.minima, l.maxima, 0.5f, { r.pressao }) { r.mudar(pressao = it) }
        if (parte == l.parteKp5) {
            reguas += Regua("Desarme do KP5", l.desarmeMinimo, l.desarmeMaximo, 0.5f, { r.desarme }) { r.mudar(desarme = it) }
            reguas += Regua("Diferencial do KP5", l.diferencialMinimo, l.diferencialMaximo, 0.1f, { r.diferencial }) { r.mudar(diferencial = it) }
        }
        for (g in reguas) addView(g, LayoutParams(CHEIO, JUSTO))
        atualizar()
    }

    fun atualizar() {
        val l = r.limites
        fun bar(v: Float) = RegulagemPressao.bar(v)
        val kp5 = parte == l.parteKp5
        val aberto = if (kp5) r.kp5Aberto else if (parte == l.parteAcb) r.acbAberto else r.parado
        estado.text = when {
            parte.isEmpty() -> if (aberto) "Compressor parado: ${r.quemAbriu()}" else "Pressostatos fechados: compressor ligado"
            aberto -> "Contato aberto: compressor parado. Religa em ${bar(if (kp5) r.rearme else l.rearmeAcb)}"
            r.parado -> "Contato fechado, mas o compressor está parado: ${r.quemAbriu()}"
            else -> "Contato fechado: compressor ligado. Desarma em ${bar(if (kp5) r.desarme else l.desarmeAcb)}"
        }
        estado.setTextColor(if (r.parado) EstiloEscala.CRITICO else EstiloEscala.CERTO)
        for (g in reguas) g.atualizar()
    }

    private inner class Regua(
        nome: String, private val de: Float, ate: Float, private val passo: Float, private val ler: () -> Float, mudar: (Float) -> Unit
    ) : LinearLayout(context) {
        private val valor = EstiloEscala.texto(context, "", 13f, EstiloEscala.AMARELO)
        private val barra = SeekBar(context).apply {
            max = ((ate - de) / passo).roundToInt()
            contentDescription = nome
            progressTintList = ColorStateList.valueOf(EstiloEscala.ACESO)
            progressBackgroundTintList = ColorStateList.valueOf(0xFF64748B.toInt())
            thumbTintList = ColorStateList.valueOf(Color.WHITE)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(barra: SeekBar?, progresso: Int, doUsuario: Boolean) {
                    if (!doUsuario) return
                    mudar(de + progresso * passo)
                    aoMudar()
                }
                override fun onStartTrackingTouch(barra: SeekBar?) = Unit
                override fun onStopTrackingTouch(barra: SeekBar?) = Unit
            })
        }

        init {
            orientation = VERTICAL
            setPadding(0, dp(context, 4), 0, 0)
            addView(LinearLayout(context).apply {
                addView(EstiloEscala.texto(context, nome, 13f, EstiloEscala.CLARO), LayoutParams(0, JUSTO, 1f))
                addView(valor)
            }, LayoutParams(CHEIO, JUSTO))
            addView(barra, LayoutParams(CHEIO, dp(context, 40)))
        }

        fun atualizar() {
            valor.text = RegulagemPressao.bar(ler())
            val progresso = ((ler() - de) / passo).roundToInt()
            if (barra.progress != progresso) barra.progress = progresso
        }
    }

    private companion object {
        const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
