package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Typeface
import android.text.TextPaint
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import app.refrigeracao.campo.simulador.EstiloEscala.dp

/**
 * Barra de baixo: as pecas na ordem do refrigerante, ligadas pela linha com a cor dele. As pecas vem da interface, entao
 * uma peca nova entra aqui sem mudar esta tela.
 */
@SuppressLint("ViewConstructor")
internal class BarraPecas(contexto: Context, private val saida: Saida) : LinearLayout(contexto) {
    interface Saida {
        fun esconder()
        fun circuito()
        fun estados(de: View)
        fun seguir()
        fun peca(id: String)
    }

    private val fila = LinearLayout(contexto)
    private val rolavel = HorizontalScrollView(contexto).apply {
        isHorizontalScrollBarEnabled = false
        isFillViewport = true
        addView(fila, ViewGroup.LayoutParams(CHEIO, CHEIO))
    }
    private val circuito = lateral("Circuito", "Circuito inteiro") { saida.circuito() }
    private val estados: View = lateral("Estados", "Estados do refrigerante") { saida.estados(it) }
    private val seguir = EstiloEscala.texto(contexto, "Seguir", 12f).apply {
        gravity = Gravity.CENTER
        maxLines = 1
        setPadding(dp(contexto, 12), dp(contexto, 4), dp(contexto, 12), dp(contexto, 4))
        isFocusable = true
        setOnClickListener { saida.seguir() }
    }
    private val esconder = EstiloEscala.redondo(contexto, Icone.Forma.BAIXO, "Esconder a barra de peças", 0xFF1E3357.toInt()) { saida.esconder() }
    /** So com a tela em pe: os botoes numa fila propria, para as pecas ficarem com a largura toda. */
    private val botoes = LinearLayout(contexto).apply { gravity = Gravity.CENTER_VERTICAL }
    private var pecas: List<PecaBarra> = emptyList()
    private var escolhida = ""

    init {
        isClickable = true  // o toque entre as pecas nao passa para o desenho
        background = EstiloEscala.fundo(contexto, EstiloEscala.FUNDO, EstiloEscala.BORDA, 16)
        setPadding(dp(contexto, 4), 0, dp(contexto, 4), 0)
        arrumar(false)
        seguindo(false)
    }

    /** Deitada: tudo numa fila. Em pe: os botoes em cima e as pecas embaixo. */
    fun arrumar(emPe: Boolean) {
        removeAllViews()
        botoes.removeAllViews()
        orientation = if (emPe) VERTICAL else HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        val alto = dp(context, if (emPe) 48 else 56)
        val dono = if (emPe) botoes else this
        fun botao(largura: Int) = LayoutParams(if (emPe) 0 else largura, alto, if (emPe) 1f else 0f).apply { leftMargin = dp(context, 4) }
        dono.addView(esconder, LayoutParams(dp(context, 48), alto))
        dono.addView(circuito, botao(JUSTO).apply { if (!emPe) leftMargin = 0 })
        if (!emPe) addView(rolavel, LayoutParams(0, CHEIO, 1f))
        dono.addView(estados, botao(JUSTO).apply { if (!emPe) leftMargin = 0 })
        dono.addView(seguir, botao(JUSTO))
        if (emPe) {
            addView(botoes, LayoutParams(CHEIO, dp(context, ALTURA_EM_PE - ALTURA)))
            addView(rolavel, LayoutParams(CHEIO, 0, 1f))
        }
    }

    fun mostrar(novas: List<PecaBarra>, comEstados: Boolean) {
        estados.visibility = if (comEstados) View.VISIBLE else View.GONE
        seguir.visibility = estados.visibility
        if (novas == pecas) return
        pecas = novas
        fila.removeAllViews()
        for (p in novas) {
            fila.addView(PecaView(context, p).apply {
                isSelected = p.id == escolhida
                setOnClickListener { saida.peca(p.id) }
            }, LayoutParams(0, CHEIO, 1f))
        }
    }

    /** O botao azul: comeca a acompanhar o refrigerante, ou para onde ele esta. */
    fun seguindo(sim: Boolean) {
        seguir.text = if (sim) "Parar" else "Seguir"
        seguir.contentDescription = if (sim) "Parar de seguir o refrigerante" else "Seguir o refrigerante"
        seguir.background = EstiloEscala.fundo(context, if (sim) EstiloEscala.CAIXA else EstiloEscala.AZUL, if (sim) EstiloEscala.ACESO else Color.TRANSPARENT, 12)
        seguir.setCompoundDrawablesWithIntrinsicBounds(null, Icone(if (sim) Icone.Forma.PAUSA else Icone.Forma.TOCAR, dp(context, 18)), null, null)
    }

    /** `inteiro`: a tela ja mostra o circuito todo. */
    fun escolher(id: String, inteiro: Boolean) {
        circuito.isSelected = inteiro
        circuito.background = EstiloEscala.fundo(context, EstiloEscala.CAIXA, if (inteiro) EstiloEscala.ACESO else EstiloEscala.BORDA, 12, if (inteiro) 1.5f else 1f)
        if (id == escolhida) return
        escolhida = id
        for (i in 0 until fila.childCount) {
            val v = fila.getChildAt(i)
            v.isSelected = pecas[i].id == id
            if (v.isSelected) rolavel.smoothScrollTo(v.left - (rolavel.width - v.width) / 2, 0)
        }
    }

    private fun lateral(nome: String, descricao: String, aoTocar: (View) -> Unit) = EstiloEscala.texto(context, nome, 12f).apply {
        contentDescription = descricao
        gravity = Gravity.CENTER
        maxLines = 1
        background = EstiloEscala.fundo(context, EstiloEscala.CAIXA, EstiloEscala.BORDA, 12)
        setPadding(dp(context, 10), dp(context, 4), dp(context, 10), dp(context, 4))
        val icone = Icone(if (nome == "Circuito") Icone.Forma.CIRCUITO else Icone.Forma.CIMA, dp(context, 18))
        setCompoundDrawablesWithIntrinsicBounds(null, icone, null, null)
        setOnClickListener { aoTocar(this) }
    }

    /** Miniatura, nome e o pedaco da linha do refrigerante que passa por tras dela. */
    @SuppressLint("ViewConstructor")
    private class PecaView(contexto: Context, private val peca: PecaBarra) : View(contexto) {
        private val imagem = EstiloEscala.miniatura(contexto, peca.imagem)
        private val pinta = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        private val letra = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Typeface.DEFAULT_BOLD }
        private val quadro = RectF()
        private val recorte = Path()
        private val origem = Rect()
        private val tamanhoLetra = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 11.5f, resources.displayMetrics)

        init {
            minimumWidth = dp(contexto, 64)
            isFocusable = true
            contentDescription = peca.nome + when (peca.alerta) {
                AlertaPeca.NENHUM -> ""
                AlertaPeca.ATENCAO -> ", atenção"
                AlertaPeca.CRITICO -> ", crítico"
            }
        }

        override fun onMeasure(larguraSpec: Int, alturaSpec: Int) =
            setMeasuredDimension(getDefaultSize(suggestedMinimumWidth, larguraSpec).coerceAtLeast(suggestedMinimumWidth), MeasureSpec.getSize(alturaSpec))

        override fun onDraw(canvas: Canvas) {
            val d = resources.displayMetrics.density
            val altura = 42 * d
            val largura = minOf(width - 14 * d, 60 * d)
            quadro.set((width - largura) / 2, 6 * d, (width + largura) / 2, 6 * d + altura)
            pinta.style = Paint.Style.FILL
            if (isSelected) {
                pinta.color = 0x5538BDF8
                canvas.drawRoundRect(1 * d, 1 * d, width - d, height - d, 10 * d, 10 * d, pinta)
            }
            pinta.color = peca.antes
            canvas.drawRect(0f, quadro.centerY() - 2.5f * d, width / 2f, quadro.centerY() + 2.5f * d, pinta)
            pinta.color = peca.depois
            canvas.drawRect(width / 2f, quadro.centerY() - 2.5f * d, width.toFloat(), quadro.centerY() + 2.5f * d, pinta)
            pinta.color = Color.BLACK
            canvas.drawRoundRect(quadro, 9 * d, 9 * d, pinta)
            imagem?.let {
                canvas.save()
                recorte.rewind()
                recorte.addRoundRect(quadro, 9 * d, 9 * d, Path.Direction.CW)
                canvas.clipPath(recorte)
                // Preenche o quadro sem deformar: corta a sobra em cima e embaixo.
                val alto = it.width * quadro.height() / quadro.width()
                val sobra = ((it.height - alto) / 2).toInt().coerceAtLeast(0)
                origem.set(0, sobra, it.width, it.height - sobra)
                canvas.drawBitmap(it, origem, quadro, pinta)
                canvas.restore()
            }
            val corAlerta = when (peca.alerta) {
                AlertaPeca.NENHUM -> 0
                AlertaPeca.ATENCAO -> EstiloEscala.ATENCAO
                AlertaPeca.CRITICO -> EstiloEscala.CRITICO
            }
            pinta.style = Paint.Style.STROKE
            pinta.strokeWidth = (if (isSelected) 2.5f else if (corAlerta != 0) 2f else 1f) * d
            pinta.color = if (isSelected) EstiloEscala.ACESO else if (corAlerta != 0) corAlerta else EstiloEscala.BORDA
            canvas.drawRoundRect(quadro, 9 * d, 9 * d, pinta)
            pinta.style = Paint.Style.FILL

            letra.textAlign = Paint.Align.CENTER
            letra.color = if (isSelected) EstiloEscala.ACESO else Color.WHITE
            letra.textSize = tamanhoLetra
            // A letra encolhe um pouco para o nome caber; daí em diante, corta.
            val cabe = width - 2 * d
            val tem = letra.measureText(peca.nome)
            if (tem > cabe) letra.textSize = tamanhoLetra * (cabe / tem).coerceAtLeast(0.72f)
            val nome = TextUtils.ellipsize(peca.nome, letra, cabe, TextUtils.TruncateAt.END).toString()
            canvas.drawText(nome, width / 2f, (quadro.bottom + height) / 2f - (letra.ascent() + letra.descent()) / 2 - d, letra)
            if (corAlerta != 0) {
                pinta.color = corAlerta
                val x = quadro.right - 2 * d
                val y = quadro.top + 3 * d
                canvas.drawCircle(x, y, 8 * d, pinta)
                letra.color = 0xFF0F172A.toInt()
                letra.textSize = 12 * d
                canvas.drawText("!", x, y - (letra.ascent() + letra.descent()) / 2, letra)
            }
        }
    }

    companion object {
        /** Altura da barra, em dp. */
        const val ALTURA = 70
        /** Com a tela em pe: mais a fila dos botoes. */
        const val ALTURA_EM_PE = 124
        private const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        private const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
