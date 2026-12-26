package app.refrigeracao.campo.simulador

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.InsetDrawable
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.RelativeLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import java.util.Locale

/**
 * Controles do circuito em escala, por cima do desenho: escolhas em cima, o que vale para a peca embaixo. Os mesmos
 * da tela cheia em Canvas 2D (SimuladorTelaCheia.tsx). So a thread de interface.
 */
internal class ControlesEscala(
    private val activity: Activity,
    private var tela: TelaEscala,
    private val saida: Saida
) {
    interface Saida {
        fun sair()
        fun escolher(menu: String, opcao: String)
        fun circuitoInteiro()
        fun sobreAPeca()
        fun medidas(ligadas: Boolean)
        fun pausar(pausada: Boolean)
        fun mecanismo(voltas: Float, gas: Boolean, oleo: Boolean)
        /** Grossura dos tubos no desenho: 1 = em escala. */
        fun tubos(grossura: Float)
        /** Leva a camera a `mm` da saida do compressor e, com `seguir`, acompanha o fluido dali em diante. */
        fun mostrarEstado(mm: Float, seguir: Boolean)
        /** Onde esta o ponto mostrado, em mm; negativo = nenhum. */
        fun pontoMostrado(): Float
        /** Tira o ponto marcado, sem mover a camera. */
        fun soltarPonto()
        /** A legenda dos estados abriu, mudou de altura ou fechou (0). */
        fun legendaMudou(altura: Int)
    }

    private val menus = linha()
    private val inteiro = botao("Circuito inteiro") { saida.circuitoInteiro() }
    private val sobre = botao("Sobre a peça") { saida.sobreAPeca() }
    private val pausa = botao("Pausar") { definirPausa(!pausada) }
    private val velocidades = botao("") { alternarLista(this, tela.velocidades.map { OpcaoMenu(it.nome, it.nome) }, nomeDaVelocidade()) { nome ->
        tela.velocidades.firstOrNull { it.nome == nome }?.let { mudarVelocidade(it.voltas) }
        definirPausa(false)
    } }
    private val estados = botao("Estados") { alternarEstados(this) }
    private val tubos = botao("Tubos: 1×") { alternarLista(this, GROSSURAS.map { (nome, k) -> OpcaoMenu(k.toString(), nome) }, grossura.toString()) { escolhido ->
        grossura = escolhido.toFloat()
        aplicarGrossura()
        saida.tubos(grossura)
    } }
    private val refrigerante = botao("Refrigerante") { gas = !gas; aplicar() }
    private val lubrificante = botao("Óleo") { oleo = !oleo; aplicar() }
    private val rotulo = texto("")
    private val regua = SeekBar(activity).apply {
        max = PASSOS
        contentDescription = "Velocidade do compressor"
        setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar?, progresso: Int, doUsuario: Boolean) {
                if (doUsuario) mudarVelocidade(TelaEscala.voltas(progresso / PASSOS.toFloat(), tela.minima, tela.maxima))
            }
            override fun onStartTrackingTouch(bar: SeekBar?) = Unit
            override fun onStopTrackingTouch(bar: SeekBar?) = Unit
        })
    }
    private val topo = RelativeLayout(activity)
    private val base = linha()
    /** Tela curta (dp, deitada): o valor de um menu dispensa o nome quando se explica sozinho. */
    private val compacta = activity.resources.displayMetrics.let { maxOf(it.widthPixels, it.heightPixels) / it.density } < 940f
    private val preferencias = activity.getSharedPreferences("simulador", Activity.MODE_PRIVATE)
    private var ajuda: View? = null
    private var lista: View? = null
    private var ancora: View? = null
    private var legenda: PainelEstados? = null
    private var seguindo = false
    /** A faixa mostra o ponto que a pessoa tocou no tubo, e nao uma etapa dos estados. */
    private var pontual = false
    private var escondido = false
    private val abrirMenu = botao("▼ Menu") { esconderMenu(false) }.apply { contentDescription = "Mostrar o menu" }
    private var grossura = 1f
    private val lerPonto = Runnable { atualizarLegenda() }
    private var gas = true
    private var oleo = true
    private var medidas = false
    private var velocidade = tela.velocidade
    var pausada = tela.pausada
        private set

    /** Ocupa a area livre da tela; os toques fora dos botoes passam para o desenho. */
    val raiz = FrameLayout(activity)

    init {
        val escolhas = linha().apply {
            addView(menus)
            addView(estados)
            addView(tubos)
            addView(velocidades)
            addView(pausa)
        }
        val daTela = linha().apply {
            id = View.generateViewId()
            addView(botao("Medidas") {
                medidas = !medidas
                text = if (medidas) "Ocultar medidas" else "Medidas"
                saida.medidas(medidas)
            })
            addView(botao("Gestos") { alternarAjuda() })
            addView(botao("Sair") { saida.sair() })
            addView(botao("▲ Esconder") { esconderMenu(true) }.apply { contentDescription = "Esconder o menu" })
        }
        // Letra grande ou tela pequena: as escolhas rolam para o lado, e "Sair" continua a vista.
        val rolavel = HorizontalScrollView(activity).apply {
            isHorizontalScrollBarEnabled = false
            addView(escolhas)
        }
        topo.addView(daTela, RelativeLayout.LayoutParams(JUSTO, JUSTO).apply { addRule(RelativeLayout.ALIGN_PARENT_RIGHT) })
        topo.addView(rolavel, RelativeLayout.LayoutParams(JUSTO, JUSTO).apply {
            addRule(RelativeLayout.ALIGN_PARENT_LEFT)
            addRule(RelativeLayout.LEFT_OF, daTela.id)
        })
        base.addView(inteiro)
        base.addView(sobre)
        base.addView(refrigerante)
        base.addView(lubrificante)
        base.addView(View(activity), LinearLayout.LayoutParams(0, 1, 1f))
        base.addView(rotulo)
        base.addView(regua, LinearLayout.LayoutParams(0, dp(48), 1.5f))
        raiz.addView(topo, FrameLayout.LayoutParams(CHEIO, JUSTO, Gravity.TOP).apply { setMargins(dp(8), dp(2), dp(8), 0) })
        raiz.addView(base, FrameLayout.LayoutParams(CHEIO, JUSTO, Gravity.BOTTOM).apply { setMargins(dp(8), 0, dp(8), dp(2)) })
        abrirMenu.visibility = View.GONE
        raiz.addView(abrirMenu, FrameLayout.LayoutParams(JUSTO, JUSTO, Gravity.TOP or Gravity.RIGHT).apply { setMargins(0, dp(2), dp(8), 0) })
        montarMenus()
        aplicarGrossura()
        escolhida("", false, false)
        if (!preferencias.getBoolean(VIU_GESTOS, false)) alternarAjuda()
    }

    /** Aplica ao motor, ja aberto, a velocidade e a pausa com que a tela comeca. */
    fun iniciar() {
        aplicar()
        definirPausa(pausada)
    }

    fun atualizar(nova: TelaEscala) {
        if (nova == tela) return
        tela = nova
        fecharLista()
        montarMenus()
        if (nova.estados == null) fecharEstados()
    }

    /** O que aparece embaixo depende da peca, do cartao e de a camera estar perto. */
    fun escolhida(parte: String, comCartao: Boolean, perto: Boolean) {
        val animada = parte.isNotEmpty() && parte == tela.parteAnimada
        mostrar(inteiro, parte.isNotEmpty() || perto)
        mostrar(sobre, parte.isNotEmpty() && !comCartao)
        mostrar(estados, tela.estados != null)
        for (v in listOf(refrigerante, lubrificante, rotulo, regua)) mostrar(v, animada && !comCartao)
        mostrar(velocidades, !animada || comCartao)
    }

    /** `true` = havia uma lista (ou a ajuda dos gestos) aberta. */
    fun fecharLista(): Boolean {
        if (ajuda != null) {
            alternarAjuda()
            return true
        }
        val aberta = lista ?: return false
        raiz.removeView(aberta)
        ancora?.isActivated = false
        lista = null
        ancora = null
        return true
    }

    /** Os estados estao abertos: o deslize passa de etapa. */
    val comEstados get() = legenda != null && !pontual

    /** Ha uma faixa embaixo (estados ou ponto tocado). */
    val comFaixa get() = legenda != null

    /** Faixa do ponto tocado no tubo; `false` = o toque nao marcou nenhum ponto. */
    fun mostrarPonto(): Boolean {
        val e = tela.estados ?: return false
        val mm = saida.pontoMostrado()
        if (mm < 0f) return false
        seguindo = false
        abrirFaixa(true).mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        acompanharPonto()
        return true
    }

    private fun esconderMenu(sim: Boolean) {
        fecharLista()
        escondido = sim
        mostrar(topo, !sim)
        mostrar(base, !sim)
        mostrar(abrirMenu, sim)
        legenda?.let { it.layoutParams = lugarDaFaixa() }
    }

    /** Sem o menu, a faixa desce ate a borda. */
    private fun lugarDaFaixa() = FrameLayout.LayoutParams(
        minOf(dp(640), (raiz.width - dp(16)).coerceAtLeast(dp(280))), JUSTO, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
    ).apply { setMargins(0, dp(50), 0, if (escondido) dp(6) else dp(52)) }

    private fun abrirFaixa(doPonto: Boolean): PainelEstados {
        legenda?.let {
            if (pontual == doPonto) return it
            raiz.removeView(it)
            legenda = null
        }
        pontual = doPonto
        val botoes = if (doPonto) listOf(botaoDaLegenda("×", "Fechar") { saida.soltarPonto(); fecharEstados() }) else listOf(
            botaoDaLegenda("‹", "Etapa anterior") { etapaVizinha(-1) },
            botaoDaLegenda("›", "Próxima etapa") { etapaVizinha(1) },
            botaoDaLegenda("×", "Fechar os estados") { saida.circuitoInteiro() }
        )
        val painel = PainelEstados(activity, botoes, doPonto)
        legenda = painel
        raiz.addView(painel, lugarDaFaixa())
        painel.post { if (legenda === painel) saida.legendaMudou(painel.height) }
        return painel
    }

    private fun acompanharPonto() {
        raiz.removeCallbacks(lerPonto)
        raiz.postDelayed(lerPonto, LER_PONTO_MS)
    }

    private fun alternarEstados(de: View) {
        val e = tela.estados ?: return
        val opcoes = listOf(OpcaoMenu(SEGUIR, "Seguir o refrigerante")) + e.etapas.mapIndexed { i, etapa -> OpcaoMenu(i.toString(), etapa.nome) }
        alternarLista(de, opcoes, if (seguindo) SEGUIR else "") { id ->
            val ponto = if (legenda == null) 0f else saida.pontoMostrado().coerceAtLeast(0f)
            if (id == SEGUIR) mostrarEstado(ponto, true) else mostrarEstado(e.etapas[id.toInt()].em, false)
        }
    }

    /** Deslize ou setas da legenda: etapa seguinte (1) ou anterior (-1). */
    fun etapaVizinha(sentido: Int) {
        val e = tela.estados ?: return
        mostrarEstado(e.vizinha(saida.pontoMostrado().coerceAtLeast(0f), sentido).em, false)
    }

    private fun mostrarEstado(mm: Float, seguir: Boolean) {
        val e = tela.estados ?: return
        seguindo = seguir
        abrirFaixa(false).mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        saida.mostrarEstado(mm, seguir)
        acompanharPonto()
    }

    /** O motor diz onde o ponto esta; sem ponto (um toque ou o deslize encerrou), a legenda sai. */
    private fun atualizarLegenda() {
        val painel = legenda ?: return
        val e = tela.estados
        val mm = saida.pontoMostrado()
        if (e == null || mm < 0f) return fecharEstados()
        painel.mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        raiz.postDelayed(lerPonto, LER_PONTO_MS)
    }

    fun fecharEstados() {
        val painel = legenda ?: return
        raiz.removeCallbacks(lerPonto)
        raiz.removeView(painel)
        legenda = null
        seguindo = false
        saida.legendaMudou(0)
    }

    private fun botaoDaLegenda(simbolo: String, descricao: String, aoTocar: () -> Unit) = botao(simbolo) { aoTocar() }.apply {
        contentDescription = descricao
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
        minWidth = dp(48)
        minimumWidth = dp(48)
        setPadding(0, 0, 0, 0)
    }

    private fun aplicarGrossura() {
        val nome = GROSSURAS.firstOrNull { it.second == grossura }?.first ?: ""
        tubos.text = "Tubos: ${nome.substringBefore(' ')}"
        tubos.contentDescription = "Grossura dos tubos no desenho: $nome"
    }

    /** O que cada gesto faz. Abre sozinha na primeira vez; depois, pelo botao. Um toque nela fecha. */
    private fun alternarAjuda() {
        ajuda?.let {
            raiz.removeView(it)
            ajuda = null
            preferencias.edit().putBoolean(VIU_GESTOS, true).apply()
            return
        }
        fecharLista()
        val painel = ScrollView(activity).apply {
            background = fundo(0xF50F172A.toInt(), BORDA, 18)
            addView(texto(GESTOS).apply {
                typeface = Typeface.DEFAULT
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
                setLineSpacing(dp(5).toFloat(), 1f)
                setPadding(dp(20), dp(14), dp(20), dp(14))
                setOnClickListener { alternarAjuda() }
            })
        }
        raiz.addView(painel, FrameLayout.LayoutParams(JUSTO, JUSTO, Gravity.CENTER).apply { setMargins(dp(16), dp(52), dp(16), dp(52)) })
        ajuda = painel
    }

    private fun montarMenus() {
        menus.removeAllViews()
        for (menu in tela.menus) {
            val nome = menu.opcoes.firstOrNull { it.id == menu.valor }?.nome ?: menu.valor
            menus.addView(botao(if (compacta && nome.length > NOME_CURTO) nome else "${menu.rotulo}: $nome") {
                alternarLista(this, menu.opcoes, menu.valor) { saida.escolher(menu.id, it) }
            }.apply { contentDescription = "${menu.rotulo}: $nome" })
        }
    }

    private fun alternarLista(de: View, opcoes: List<OpcaoMenu>, valor: String, aoEscolher: (String) -> Unit) {
        val mesma = ancora === de
        fecharLista()
        if (mesma) return
        val coluna = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(5), dp(5), dp(5), dp(5))
        }
        for (opcao in opcoes) {
            coluna.addView(botao(opcao.nome) {
                fecharLista()
                if (opcao.id != valor) aoEscolher(opcao.id)
            }.apply {
                gravity = Gravity.CENTER_VERTICAL or Gravity.START
                background = fundo(if (opcao.id == valor) AZUL else Color.TRANSPARENT, Color.TRANSPARENT, 10)
                isSelected = opcao.id == valor
            }, LinearLayout.LayoutParams(CHEIO, JUSTO))
        }
        val painel = ScrollView(activity).apply {
            background = fundo(0xFF0F172A.toInt(), BORDA, 14)
            isClickable = true
            addView(coluna)
        }
        val lugar = IntArray(2)
        val origem = IntArray(2)
        de.getLocationInWindow(lugar)
        raiz.getLocationInWindow(origem)
        raiz.addView(painel, FrameLayout.LayoutParams(dp(230), JUSTO, Gravity.TOP or Gravity.LEFT).apply {
            setMargins(lugar[0] - origem[0], lugar[1] - origem[1] + de.height, 0, dp(8))
        })
        painel.requestFocus()
        de.isActivated = true
        lista = painel
        ancora = de
    }

    private fun definirPausa(nova: Boolean) {
        pausada = nova
        pausa.text = if (nova) "Continuar" else "Pausar"
        saida.pausar(nova)
    }

    private fun mudarVelocidade(voltas: Float) {
        velocidade = voltas
        aplicar()
    }

    private fun nomeDaVelocidade() =
        tela.velocidades.firstOrNull { kotlin.math.abs(it.voltas - velocidade) < 0.01f }?.nome ?: "Ajustada"

    private fun aplicar() {
        velocidades.text = "Velocidade: ${nomeDaVelocidade()}"
        val casas = if (velocidade < 1f) "%.2f" else "%.1f"
        rotulo.text = String.format(Locale("pt", "BR"), "$casas voltas/s", velocidade)
        regua.progress = (TelaEscala.curso(velocidade, tela.minima, tela.maxima) * PASSOS).toInt()
        ligado(refrigerante, gas, 0xFF67E8F9.toInt())
        ligado(lubrificante, oleo, 0xFFE9B800.toInt())
        saida.mecanismo(velocidade, gas, oleo)
    }

    private fun ligado(botao: Button, sim: Boolean, cor: Int) {
        botao.background = pilula(if (sim) cor else BORDA)
        botao.alpha = if (sim) 1f else 0.6f
        botao.isSelected = sim
        // Diz em voz alta o que a cor da borda mostra.
        botao.contentDescription = "${botao.text}, ${if (sim) "ligado" else "desligado"}"
    }

    private fun mostrar(v: View, sim: Boolean) {
        v.visibility = if (sim) View.VISIBLE else View.GONE
    }

    /** A barra de baixo termina onde o cartao comeca. */
    fun reservarADireita(largura: Int) {
        val margens = base.layoutParams as FrameLayout.LayoutParams
        val direita = dp(8) + largura
        if (margens.rightMargin == direita) return
        margens.rightMargin = direita
        base.layoutParams = margens
    }

    private fun linha() = LinearLayout(activity).apply { gravity = Gravity.CENTER_VERTICAL }

    private fun texto(conteudo: String) = TextView(activity).apply {
        text = conteudo
        setTextColor(Color.WHITE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        setPadding(dp(8), 0, 0, 0)
        setShadowLayer(4f, 0f, 1f, Color.BLACK)
    }

    private fun botao(texto: String, aoTocar: Button.() -> Unit) = Button(activity).apply {
        text = texto
        isAllCaps = false
        maxLines = 1
        setTextColor(Color.WHITE)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f)
        minWidth = 0
        minimumWidth = 0
        minHeight = dp(48)
        minimumHeight = dp(48)
        stateListAnimator = null
        background = pilula(BORDA)
        setPadding(dp(16), 0, dp(16), 0)
        setOnClickListener { aoTocar() }
    }

    /** O desenho do botao e mais baixo que a area de toque (48 dp). */
    private fun pilula(borda: Int) = InsetDrawable(fundo(0xE6111A2B.toInt(), borda, 20), dp(3), dp(6), dp(3), dp(6))

    private fun fundo(cor: Int, borda: Int, raio: Int) = GradientDrawable().apply {
        setColor(cor)
        cornerRadius = dp(raio).toFloat()
        if (borda != Color.TRANSPARENT) setStroke(dp(1), borda)
    }

    private fun dp(valor: Int) = (valor * activity.resources.displayMetrics.density).toInt()

    private companion object {
        const val PASSOS = 500
        const val SEGUIR = "seguir"
        const val LER_PONTO_MS = 150L
        val GROSSURAS = listOf("1× (em escala)" to 1f, "1,5×" to 1.5f, "2×" to 2f, "2,4×" to 2.4f)
        const val VIU_GESTOS = "viuGestos"
        const val GESTOS = "Deslize para o lado: próxima peça ou anterior\n" +
            "Deslize para baixo: circuito inteiro\n" +
            "Toque na peça: aproxima e mostra as informações\n" +
            "Toque no tubo: líquido e vapor naquele ponto\n" +
            "Dois toques: aproxima; de perto, volta ao inteiro\n" +
            "Dois dedos: zoom livre. Um dedo devagar: arrasta\n" +
            "Em Estados, o deslize passa de etapa em etapa\n\n" +
            "Toque aqui para fechar"
        const val NOME_CURTO = 8
        const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
        val BORDA = 0xFF334155.toInt()
        val AZUL = 0xFF1F6FD6.toInt()
    }
}
