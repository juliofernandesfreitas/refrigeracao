package app.refrigeracao.campo.simulador

import android.annotation.SuppressLint
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Switch
import android.widget.TextView
import app.refrigeracao.campo.simulador.EstiloEscala.dp

/** O que os ajustes mostram. As escolhas da interface (compressor, tamanhos...) vem prontas dela, na ordem dela. */
internal data class Ajustes(
    val menus: List<MenuEscala>,
    val grossura: Float,
    val curso: Float,
    val velocidade: String,
    val gas: Boolean,
    val oleo: Boolean,
    val medidas: Boolean
)

/** Painel da direita: cada opcao mostra o que faz. So a thread de interface. */
@SuppressLint("ViewConstructor")
internal class PainelAjustes(contexto: Context, largura: Int, private var estado: Ajustes, private val regulador: View?, private val saida: Saida) : LinearLayout(contexto) {
    interface Saida {
        fun fechar()
        fun padrao()
        fun gestos()
        fun escolher(menu: String, opcao: String)
        fun grossura(valor: Float)
        /** 0 a 1. */
        fun velocidade(curso: Float)
        fun gas(sim: Boolean)
        fun oleo(sim: Boolean)
        fun medidas(sim: Boolean)
    }

    private val escolhas = coluna()
    private val regua = SeekBar(contexto).apply {
        max = PASSOS
        contentDescription = "Velocidade do compressor"
        progressTintList = ColorStateList.valueOf(0xFF38BDF8.toInt())
        progressBackgroundTintList = ColorStateList.valueOf(0xFF64748B.toInt())
        thumbTintList = ColorStateList.valueOf(Color.WHITE)
        setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(barra: SeekBar?, progresso: Int, doUsuario: Boolean) {
                if (doUsuario) saida.velocidade(progresso / PASSOS.toFloat())
            }
            override fun onStartTrackingTouch(barra: SeekBar?) = Unit
            override fun onStopTrackingTouch(barra: SeekBar?) = Unit
        })
    }
    private val nomeVelocidade = EstiloEscala.texto(contexto, "", 13f, EstiloEscala.AMARELO)
    private val chaves = listOf(
        chave("Refrigerante") { saida.gas(it) }, chave("Óleo") { saida.oleo(it) }, chave("Medidas") { saida.medidas(it) })

    init {
        orientation = VERTICAL
        isClickable = true
        background = EstiloEscala.fundo(contexto, 0xFA0F1A30.toInt(), EstiloEscala.BORDA, 18)
        setPadding(dp(contexto, 12), dp(contexto, 2), dp(contexto, 12), 0)
        val padrao = botao("Voltar ao padrão") { saida.padrao() }
        // Tela pequena ou letra grande: o botao desce, para o titulo caber.
        val cabe = largura / resources.displayMetrics.scaledDensity >= 330
        addView(LinearLayout(contexto).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(EstiloEscala.texto(contexto, "Ajustes", 17f).apply { maxLines = 1 }, LayoutParams(0, JUSTO, 1f))
            if (cabe) addView(padrao)
            addView(EstiloEscala.redondo(contexto, Icone.Forma.FECHAR, "Fechar os ajustes") { saida.fechar() }, LayoutParams(dp(contexto, 48), dp(contexto, 48)))
        }, LayoutParams(CHEIO, JUSTO))
        val tudo = coluna()
        val rodape = LinearLayout(contexto).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            addView(botao("Ver os gestos") { saida.gestos() })
            if (!cabe) addView(padrao)
        }
        tudo.addView(escolhas, LayoutParams(CHEIO, JUSTO))
        tudo.addView(caixa("Velocidade", nomeVelocidade, regua, dp(contexto, 40)))
        regulador?.let {
            tudo.addView(caixa("Pressostatos", EstiloEscala.texto(contexto, "KP5 e ACB", 13f, EstiloEscala.AMARELO), it.apply {
                setPadding(dp(contexto, 4), 0, dp(contexto, 4), 0)
            }))
        }
        tudo.addView(coluna().apply {
            background = EstiloEscala.fundo(contexto, EstiloEscala.CAIXA, EstiloEscala.BORDA, 12)
            setPadding(dp(contexto, 12), 0, dp(contexto, 12), 0)
            for (c in chaves) addView(c, LayoutParams(CHEIO, dp(contexto, 48)))
        }, LayoutParams(CHEIO, JUSTO))
        tudo.addView(rodape, LayoutParams(CHEIO, JUSTO))
        addView(ScrollView(contexto).apply { addView(tudo) }, LayoutParams(CHEIO, 0, 1f))
        montar()
    }

    fun mostrar(novo: Ajustes) {
        val refazer = novo.menus != estado.menus || novo.grossura != estado.grossura
        estado = novo
        if (refazer) montar() else preencher()
    }

    private fun montar() {
        escolhas.removeAllViews()
        for (menu in estado.menus) {
            val nome = menu.opcoes.firstOrNull { it.id == menu.valor }?.nome ?: ""
            val fila = opcoes(menu.opcoes.map { o ->
                val figura = if (o.imagem.isEmpty()) null else Figura.Foto(o.imagem, o.escala)
                Opcao(o.nome, "${menu.rotulo}: ${o.nome}", o.id == menu.valor, figura) { saida.escolher(menu.id, o.id) }
            })
            escolhas.addView(caixa(menu.rotulo, EstiloEscala.texto(context, nome, 13f, EstiloEscala.AMARELO), fila))
        }
        val atual = GROSSURAS.firstOrNull { it.second == estado.grossura }?.first ?: ""
        escolhas.addView(caixa("Grossura dos tubos", EstiloEscala.texto(context, if (estado.grossura == 1f) "em escala" else atual, 13f, EstiloEscala.AMARELO),
            opcoes(GROSSURAS.map { (nome, k) -> Opcao(nome, "Grossura dos tubos: $nome", k == estado.grossura, Figura.Tubo(k)) { saida.grossura(k) } })))
        preencher()
    }

    private fun preencher() {
        nomeVelocidade.text = estado.velocidade
        val progresso = (estado.curso * PASSOS).toInt()
        if (!regua.isPressed && regua.progress != progresso) regua.progress = progresso
        for ((c, sim) in chaves.zip(listOf(estado.gas, estado.oleo, estado.medidas))) if (c.isChecked != sim) c.isChecked = sim
    }

    private class Opcao(val nome: String, val descricao: String, val atual: Boolean, val figura: Figura?, val aoTocar: () -> Unit)

    private fun opcoes(lista: List<Opcao>) = coluna().apply {
        // Nome comprido e sem figura ("Acumulador e separador"): duas por fila, para caber inteiro.
        val porFila = if (lista.any { it.nome.length > NOME_CURTO }) 2 else POR_FILA
        for (grupo in lista.chunked(porFila)) {
            addView(LinearLayout(context).apply {
                for (o in grupo) addView(OpcaoView(context, o), LayoutParams(0, dp(context, if (o.figura == null) 48 else 60), 1f).apply {
                    setMargins(dp(context, 3), 0, dp(context, 3), 0)
                })
            }, LayoutParams(CHEIO, JUSTO).apply { topMargin = dp(context, 6) })
        }
    }

    private fun caixa(titulo: String, valor: TextView, conteudo: View, altura: Int = JUSTO) = coluna().apply {
        background = EstiloEscala.fundo(context, EstiloEscala.CAIXA, EstiloEscala.BORDA, 12)
        setPadding(dp(context, 8), dp(context, 7), dp(context, 8), dp(context, 8))
        addView(LinearLayout(context).apply {
            setPadding(dp(context, 4), 0, dp(context, 4), 0)
            addView(EstiloEscala.texto(context, titulo, 13f, EstiloEscala.CLARO), LayoutParams(0, JUSTO, 1f))
            addView(valor)
        }, LayoutParams(CHEIO, JUSTO))
        addView(conteudo, LayoutParams(CHEIO, altura))
        layoutParams = LayoutParams(CHEIO, JUSTO).apply { bottomMargin = dp(context, 7) }
    }

    @SuppressLint("UseSwitchCompatOrMaterialCode")
    private fun chave(nome: String, aoMudar: (Boolean) -> Unit) = Switch(context).apply {
        text = nome
        setTextColor(Color.WHITE)
        textSize = 13f
        setPadding(0, 0, dp(context, 8), 0)
        val estados = arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf())
        thumbTintList = ColorStateList(estados, intArrayOf(Color.WHITE, 0xFFCBD5E1.toInt()))
        trackTintList = ColorStateList(estados, intArrayOf(0xFF22C55E.toInt(), 0xFF64748B.toInt()))
        setOnClickListener { aoMudar(isChecked) }
    }

    private fun botao(nome: String, aoTocar: () -> Unit) = EstiloEscala.texto(context, nome, 13f, 0xFF7DD3FC.toInt()).apply {
        maxLines = 1
        gravity = Gravity.CENTER
        minHeight = dp(context, 48)
        setPadding(dp(context, 10), 0, dp(context, 10), 0)
        isFocusable = true
        setOnClickListener { aoTocar() }
    }

    private fun coluna() = LinearLayout(context).apply { orientation = VERTICAL }

    private sealed interface Figura {
        class Foto(val nome: String, val escala: Float) : Figura
        class Tubo(val grossura: Float) : Figura
    }

    @SuppressLint("ViewConstructor")
    private class OpcaoView(contexto: Context, private val o: Opcao) : LinearLayout(contexto) {
        private val pinta = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        private val foto = (o.figura as? Figura.Foto)?.let { EstiloEscala.miniatura(contexto, it.nome) }
        private val alvo = RectF()
        private val origem = Rect()

        init {
            setWillNotDraw(false)
            isFocusable = true
            isSelected = o.atual
            contentDescription = o.descricao
            background = EstiloEscala.fundo(contexto, 0xFF0A1222.toInt(), if (o.atual) EstiloEscala.AMARELO else EstiloEscala.BORDA, 10, if (o.atual) 2f else 1f)
            gravity = if (o.figura == null) Gravity.CENTER else Gravity.CENTER_HORIZONTAL or Gravity.BOTTOM
            addView(EstiloEscala.texto(contexto, o.nome, 12f, if (o.atual) EstiloEscala.AMARELO else Color.WHITE).apply {
                maxLines = 1
                setPadding(0, 0, 0, if (o.figura == null) 0 else dp(contexto, 3))
            })
            setOnClickListener { o.aoTocar() }
        }

        override fun onDraw(canvas: Canvas) {
            super.onDraw(canvas)
            val d = resources.displayMetrics.density
            val meio = width / 2f
            val y = 22 * d
            when (val f = o.figura) {
                is Figura.Foto -> foto?.let {
                    val alto = 34 * d * f.escala
                    val largo = minOf(alto * it.width / it.height * (if (f.nome == "evaporador") 1.35f else 1f), width - 12 * d)
                    alvo.set(meio - largo / 2, y - alto / 2, meio + largo / 2, y + alto / 2)
                    origem.set(0, 0, it.width, it.height)
                    if (f.nome == "evaporador") origem.set(0, it.height / 6, it.width, it.height - it.height / 6)
                    canvas.drawBitmap(it, origem, alvo, pinta)
                }
                is Figura.Tubo -> {
                    val metade = 4.2f * d * f.grossura
                    alvo.set(meio - 24 * d, y - metade, meio + 24 * d, y + metade)
                    pinta.color = 0xFFB87333.toInt()
                    canvas.drawRoundRect(alvo, 3 * d, 3 * d, pinta)
                    alvo.inset(0f, metade * 0.26f)
                    pinta.color = 0xFFE22B2B.toInt()
                    canvas.drawRect(alvo, pinta)
                    alvo.set(alvo.left, alvo.top + metade * 0.18f, alvo.right, alvo.top + metade * 0.5f)
                    pinta.color = 0x66FFFFFF
                    canvas.drawRect(alvo, pinta)
                }
                null -> Unit
            }
        }
    }

    companion object {
        val GROSSURAS = listOf("1×" to 1f, "1,5×" to 1.5f, "2×" to 2f, "2,4×" to 2.4f)
        private const val POR_FILA = 4
        private const val NOME_CURTO = 10
        private const val PASSOS = 500
        private const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        private const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
