package app.refrigeracao.campo.simulador

import android.app.Activity
import android.graphics.Color
import android.graphics.RectF
import android.graphics.drawable.InsetDrawable
import android.text.SpannableString
import android.text.Spanned
import android.text.TextUtils
import android.text.style.ForegroundColorSpan
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ScrollView
import java.util.Locale

/**
 * Controles do circuito em escala, por cima do desenho: em cima, sair, o cenario, a pausa, esconder tudo e os ajustes;
 * embaixo, a barra de pecas, que se esconde e volta pela setinha. So a thread de interface.
 */
internal class ControlesEscala(
    private val activity: Activity,
    private var tela: TelaEscala,
    private var emPe: Boolean,
    private val saida: Saida
) {
    interface Saida {
        fun sair()
        fun escolher(menu: String, opcao: String)
        fun circuitoInteiro()
        /** Peca tocada na barra. */
        fun irParaPeca(id: String)
        fun medidas(ligadas: Boolean)
        fun pausar(pausada: Boolean)
        fun mecanismo(voltas: Float, gas: Boolean, oleo: Boolean)
        /** Regulador dos pressostatos de alta; nulo = a cena nao os tem, e o compressor anda. */
        fun pressao(r: RegulagemPressao?)
        /** Grossura dos tubos no desenho: 1 = em escala. */
        fun tubos(grossura: Float)
        /** Leva a camera a `mm` da saida do compressor e, com `seguir`, acompanha o fluido dali em diante. */
        fun mostrarEstado(mm: Float, seguir: Boolean)
        /** Onde esta o ponto mostrado, em mm; negativo = nenhum. */
        fun pontoMostrado(): Float
        /** O que a camera mostra, em mm do desenho; falso = a tela ainda nao tem medidas. */
        fun areaVisivel(mapa: MapaEscala, area: RectF): Boolean
        /** Leva o meio da tela a um lugar do desenho, em mm. */
        fun irPara(mapa: MapaEscala, x: Float, y: Float)
        /** Tira o ponto marcado, sem mover a camera. */
        fun soltarPonto()
        /** Os ajustes vao abrir: o cartao, no mesmo lugar, sai. */
        fun ajustesAbertos()
        /** Mudou [embaixo] ou [aDireita]. */
        fun areaMudou()
    }

    private val preferencias = activity.getSharedPreferences("simulador", Activity.MODE_PRIVATE)
    private val cenario = EstiloEscala.texto(activity, "", 13f).apply {
        gravity = Gravity.CENTER_VERTICAL
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
        minHeight = dp(48)
        isFocusable = true
        setOnClickListener { alternarCenario() }
    }
    private val pausa: ImageButton = EstiloEscala.redondo(activity, Icone.Forma.PAUSA, "Pausar") { definirPausa(!pausada) }
    private val olho = EstiloEscala.redondo(activity, Icone.Forma.OLHO, "Esconder os botões") { esconderTudo(true) }
    private val mostrarTudo = EstiloEscala.redondo(activity, Icone.Forma.OLHO_FECHADO, "Mostrar os botões") { esconderTudo(false) }
    private val ajustes = EstiloEscala.redondo(activity, Icone.Forma.AJUSTES, "Ajustes") { alternarAjustes() }
    private val aEsquerda = linha()
    private val emCimaADireita = linha()
    private val barra = BarraPecas(activity, object : BarraPecas.Saida {
        override fun esconder() = abrirBarra(false)
        override fun circuito() = saida.circuitoInteiro()
        override fun estados(de: View) = alternarEstados(de)
        override fun seguir() = alternarSeguir()
        override fun peca(id: String) = saida.irParaPeca(id)
    })
    private val subirBarra = EstiloEscala.redondo(activity, Icone.Forma.CIMA, "Mostrar a barra de peças", EstiloEscala.AZUL) { abrirBarra(true) }
    private val voltarInteiro = EstiloEscala.texto(activity, "Circuito inteiro", 13f).apply {
        gravity = Gravity.CENTER
        minHeight = dp(48)
        pilula(this, EstiloEscala.BORDA)
        isFocusable = true
        setOnClickListener { saida.circuitoInteiro() }
    }
    private val canto = linha()
    /** Aviso de compressor parado; o toque baixa a pressao ate religar. */
    private val parado = EstiloEscala.texto(activity, "", 13f, EstiloEscala.CRITICO).apply {
        gravity = Gravity.CENTER
        minHeight = dp(48)
        maxLines = 1
        pilula(this, EstiloEscala.CRITICO)
        isFocusable = true
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        setOnClickListener {
            regulagem?.religar()
            mudouPressao()
        }
    }
    private var regulagem = tela.regulador?.let { RegulagemPressao(it) }
    private val reguladores = ArrayList<ReguladorView>()
    private var barraAberta = preferencias.getBoolean(BARRA_ABERTA, true)
    private var painel: PainelAjustes? = null
    private var ajuda: View? = null
    private var lista: View? = null
    private var ancora: View? = null
    private var legenda: PainelEstados? = null
    private var alturaLegenda = 0
    private var seguindo = false
    /** A faixa mostra o ponto que a pessoa tocou no tubo, e nao uma etapa dos estados. */
    private var pontual = false
    private var escondido = false
    private var mapa: MapaCircuito? = null
    private val visivel = RectF()
    private val lerMapa = Runnable { acompanharMapa() }
    private var parteEscolhida = ""
    private var deLonge = true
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
        aEsquerda.addView(EstiloEscala.redondo(activity, Icone.Forma.VOLTAR, "Sair") { saida.sair() }, lado())
        aEsquerda.addView(cenario)
        for (b in listOf(pausa, olho, ajustes)) emCimaADireita.addView(b, lado())
        canto.addView(subirBarra, lado())
        canto.addView(voltarInteiro)
        raiz.addView(aEsquerda, lugar(Gravity.TOP or Gravity.LEFT))
        raiz.addView(emCimaADireita, lugar(Gravity.TOP or Gravity.RIGHT))
        raiz.addView(mostrarTudo, lugar(Gravity.TOP or Gravity.RIGHT).apply { width = dp(48); height = dp(48) })
        raiz.addView(parado, lugar(Gravity.TOP or Gravity.CENTER_HORIZONTAL))
        raiz.addView(canto, lugar(Gravity.BOTTOM or Gravity.LEFT))
        raiz.addView(barra, FrameLayout.LayoutParams(CHEIO, dp(alturaDaBarra), Gravity.BOTTOM).apply { setMargins(dp(6), 0, dp(6), dp(4)) })
        arrumarTela()
        mostrarTela()
        arrumar()
        if (!preferencias.getBoolean(VIU_GESTOS, false)) alternarAjuda()
    }

    /** Aplica ao motor, ja aberto, a velocidade e a pausa com que a tela comeca. */
    fun iniciar() {
        aplicar()
        saida.pressao(regulagem)
        definirPausa(pausada)
    }

    fun atualizar(nova: TelaEscala) {
        if (nova == tela) return
        val outro = nova.regulador != tela.regulador
        tela = nova
        fecharLista()
        if (outro) {
            // Mudou para um tamanho sem os pressostatos (ou voltou): a regulagem recomeca e o compressor anda.
            fecharAjustes()
            reguladores.clear()
            regulagem = nova.regulador?.let { RegulagemPressao(it) }
            mudouPressao()
        }
        mostrarTela()
        if (nova.estados == null) fecharEstados()
    }

    /** A tela girou: `nova` ja traz o caminho do arranjo desta posicao. As escolhas e a regulagem continuam. */
    fun girar(nova: TelaEscala, agoraEmPe: Boolean) {
        fecharLista()
        fecharAjustes()
        fecharEstados()
        mapa?.let { raiz.removeView(it) }
        mapa = null
        emPe = agoraEmPe
        arrumarTela()
        atualizar(nova)
        arrumar()
    }

    /** O que tem lugar diferente em pe e deitado. */
    private fun arrumarTela() {
        barra.arrumar(emPe)
        (barra.layoutParams as FrameLayout.LayoutParams).height = dp(alturaDaBarra)
        // Em pe, o aviso desce uma linha: em cima so cabem o cenario e os botoes.
        (parado.layoutParams as FrameLayout.LayoutParams).topMargin = dp(if (emPe) 52 else 2)
        cenario.maxWidth = if (emPe) activity.resources.displayMetrics.run { minOf(widthPixels, heightPixels) } - dp(4 * 48 + 32) else Int.MAX_VALUE
        raiz.requestLayout()
    }

    private val alturaDaBarra get() = if (emPe) BarraPecas.ALTURA_EM_PE else BarraPecas.ALTURA

    /** A peca escolhida acende na barra; `perto` = a camera saiu do circuito inteiro. */
    fun escolhida(parte: String, perto: Boolean) {
        deLonge = parte.isEmpty() && !perto
        parteEscolhida = parte
        barra.escolher(parte, deLonge)
        arrumar()
    }

    /** Regulador para o cartao desta peca; nulo = ela nao e um pressostato de alta. */
    fun regulador(parte: String): ReguladorView? {
        val r = regulagem ?: return null
        if (parte != r.limites.parteKp5 && parte != r.limites.parteAcb) return null
        return novoRegulador(r, parte)
    }

    private fun novoRegulador(r: RegulagemPressao, parte: String): ReguladorView {
        reguladores.removeAll { !it.isAttachedToWindow }
        return ReguladorView(activity, r, parte, ::mudouPressao).also { reguladores.add(it) }
    }

    private fun mudouPressao() {
        saida.pressao(regulagem)
        for (v in reguladores) v.atualizar()
        mostrarParado()
    }

    /** Com os ajustes abertos, quem avisa e o proprio regulador. */
    private fun mostrarParado() {
        val r = regulagem
        val sim = r != null && r.parado && !escondido && painel == null
        val aviso = if (sim) "Compressor parado: ${r!!.quemAbriu()} · Religar" else ""
        if (sim && parado.text.toString() != aviso) parado.text = aviso
        mostrar(parado, sim)
    }

    /** O que os controles cobrem embaixo, em pixels: o desenho se ajeita acima. */
    val embaixo get() = (if (comBarra) dp(alturaDaBarra + 4) else if (painel != null && emPe) alturaDoPainel() else 0) + alturaLegenda

    /** O que os ajustes cobrem a direita. */
    val aDireita get() = if (painel == null || emPe) 0 else larguraDoPainel()

    private val comBarra get() = barraAberta && !escondido && painel == null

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

    fun fecharAjustes(): Boolean {
        val aberto = painel ?: return false
        raiz.removeView(aberto)
        painel = null
        arrumar()
        saida.areaMudou()
        return true
    }

    /** Volta os botoes, se estavam escondidos. */
    fun mostrarBotoes(): Boolean {
        if (!escondido) return false
        esconderTudo(false)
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
        barra.seguindo(false)
        abrirFaixa(true).mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        acompanharPonto()
        return true
    }

    /** Diz quem aparece. Tudo escondido: so o olho, para voltar. */
    private fun arrumar() {
        val aberto = painel != null
        mostrar(aEsquerda, !escondido)
        mostrar(emCimaADireita, !escondido && (!aberto || emPe))
        mostrar(mostrarTudo, escondido)
        mostrar(barra, comBarra)
        mostrar(canto, !barraAberta && !escondido && !aberto)
        mostrar(voltarInteiro, !deLonge)
        legenda?.layoutParams = lugarDaFaixa()
        mostrarParado()
        arrumarMapa()
    }

    /** O mapa so aparece de perto: no circuito inteiro ele nao diz nada. */
    private fun arrumarMapa() {
        val dados = tela.mapa
        val sim = dados != null && !deLonge && !escondido && ajuda == null
        if (!sim) {
            raiz.removeCallbacks(lerMapa)
            mapa?.let { raiz.removeView(it) }
            mapa = null
            return
        }
        if (mapa != null) return
        mapa = MapaCircuito(activity, dados!!) { x, y -> tela.mapa?.let { saida.irPara(it, x, y) } }.also {
            // Por baixo das listas e do cartao, que abrem depois.
            raiz.addView(it, 0, FrameLayout.LayoutParams(dp(if (emPe) LARGURA_MAPA_EM_PE else LARGURA_MAPA), JUSTO, Gravity.TOP or Gravity.LEFT)
                .apply { setMargins(dp(10), dp(if (emPe) 104 else 54), 0, 0) })
        }
        acompanharMapa()
    }

    /** A camera anda sozinha (aproximar, seguir, inercia): enquanto o mapa esta aberto, ele pergunta onde ela esta. */
    private fun acompanharMapa() {
        val v = mapa ?: return
        val dados = tela.mapa ?: return
        if (saida.areaVisivel(dados, visivel)) v.mostrar(visivel, saida.pontoMostrado())
        raiz.removeCallbacks(lerMapa)
        raiz.postDelayed(lerMapa, LER_MAPA_MS)
    }

    private fun esconderTudo(sim: Boolean) {
        fecharLista()
        escondido = sim
        arrumar()
        saida.areaMudou()
    }

    private fun abrirBarra(sim: Boolean) {
        fecharLista()
        barraAberta = sim
        preferencias.edit().putBoolean(BARRA_ABERTA, sim).apply()
        arrumar()
        if (sim) {
            barra.translationY = dp(alturaDaBarra).toFloat()
            barra.animate().translationY(0f).setDuration(160).start()
        }
        saida.areaMudou()
    }

    private fun alternarAjustes() {
        if (fecharAjustes()) return
        fecharLista()
        saida.ajustesAbertos()
        val novo = PainelAjustes(activity, larguraDoPainel(), estadoDosAjustes(), regulagem?.let { novoRegulador(it, "") }, object : PainelAjustes.Saida {
            override fun fechar() { fecharAjustes() }
            override fun padrao() = voltarAoPadrao()
            override fun gestos() = alternarAjuda()
            override fun escolher(menu: String, opcao: String) {
                if (tela.menus.firstOrNull { it.id == menu }?.valor != opcao) saida.escolher(menu, opcao)
            }
            override fun grossura(valor: Float) = mudarGrossura(valor)
            override fun velocidade(curso: Float) {
                // Perto de uma velocidade com nome, para nela.
                val pronta = tela.velocidades.firstOrNull { kotlin.math.abs(cursoDe(it.voltas) - curso) < IMA }
                velocidade = pronta?.voltas ?: TelaEscala.voltas(curso, tela.minima, tela.maxima)
                aplicar()
            }
            override fun gas(sim: Boolean) { gas = sim; aplicar() }
            override fun oleo(sim: Boolean) { oleo = sim; aplicar() }
            override fun medidas(sim: Boolean) { medidas = sim; saida.medidas(sim); mostrarAjustes() }
        })
        painel = novo
        // Em pe, os ajustes sobem de baixo e o desenho continua a vista em cima.
        raiz.addView(novo, if (emPe) FrameLayout.LayoutParams(CHEIO, alturaDoPainel(), Gravity.BOTTOM) else FrameLayout.LayoutParams(larguraDoPainel(), CHEIO, Gravity.RIGHT))
        arrumar()
        saida.areaMudou()
    }

    private fun alturaDoPainel() = raiz.height * 55 / 100
    private fun larguraDoPainel() = if (emPe) raiz.width else minOf(dp(390), raiz.width * 46 / 100).coerceAtLeast(dp(280))

    private fun voltarAoPadrao() {
        gas = true
        oleo = true
        velocidade = tela.velocidade
        if (medidas) { medidas = false; saida.medidas(false) }
        regulagem?.let {
            it.padrao()
            mudouPressao()
        }
        mudarGrossura(1f)
        aplicar()
        // A primeira opcao de cada menu e a de fabrica. O cenario, que nao fica nos ajustes, continua.
        for (m in tela.menus.drop(1)) m.opcoes.firstOrNull()?.let { if (it.id != m.valor) saida.escolher(m.id, it.id) }
    }

    private fun mudarGrossura(valor: Float) {
        grossura = valor
        saida.tubos(valor)
        mostrarAjustes()
    }

    private fun cursoDe(voltas: Float) = TelaEscala.curso(voltas, tela.minima, tela.maxima)

    private fun estadoDosAjustes(): Ajustes {
        val casas = if (velocidade < 1f) "%.2f" else "%.1f"
        val nome = tela.velocidades.firstOrNull { kotlin.math.abs(it.voltas - velocidade) < 0.01f }?.nome
        val voltas = String.format(Locale("pt", "BR"), "$casas voltas/s", velocidade)
        return Ajustes(tela.menus.drop(1), grossura, cursoDe(velocidade), if (nome == null) voltas else "$nome · $voltas", gas, oleo, medidas)
    }

    private fun mostrarAjustes() { painel?.mostrar(estadoDosAjustes()) }

    private fun mostrarTela() {
        val menu = tela.menus.firstOrNull()
        mostrar(cenario, menu != null)
        if (menu != null) {
            val nome = menu.opcoes.firstOrNull { it.id == menu.valor }?.nome ?: menu.valor
            val pior = tela.pecas.maxOfOrNull { it.alerta } ?: AlertaPeca.NENHUM
            val cor = when (pior) {
                AlertaPeca.NENHUM -> EstiloEscala.CERTO
                AlertaPeca.ATENCAO -> EstiloEscala.ATENCAO
                AlertaPeca.CRITICO -> EstiloEscala.CRITICO
            }
            cenario.text = SpannableString("●  $nome  ▾").apply {
                setSpan(ForegroundColorSpan(cor), 0, 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
            cenario.contentDescription = "${menu.rotulo}: $nome"
            pilula(cenario, if (pior == AlertaPeca.NENHUM) EstiloEscala.BORDA else cor)
        }
        barra.mostrar(tela.pecas, tela.estados != null)
        tela.mapa?.let { mapa?.trocar(it) }
        arrumarMapa()
        mostrarAjustes()
    }

    private fun alternarCenario() {
        val menu = tela.menus.firstOrNull() ?: return
        alternarLista(cenario, menu.opcoes, menu.valor) { saida.escolher(menu.id, it) }
    }

    /** A faixa fica acima da barra; sem ela, desce ate a borda. */
    private fun lugarDaFaixa() = FrameLayout.LayoutParams(
        minOf(dp(640), (raiz.width - aDireita - dp(if (barraAberta || emPe) 16 else 128)).coerceAtLeast(dp(280))), JUSTO,
        Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
    ).apply { setMargins(0, dp(50), aDireita, when {
        comBarra -> dp(alturaDaBarra + 8)
        !emPe || escondido -> dp(6)
        painel != null -> alturaDoPainel() + dp(4)
        else -> dp(58)  // acima da setinha e de "Circuito inteiro"
    }) }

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
        val nova = PainelEstados(activity, botoes, doPonto)
        legenda = nova
        raiz.addView(nova, lugarDaFaixa())
        nova.post {
            if (legenda !== nova) return@post
            alturaLegenda = nova.height
            saida.areaMudou()
        }
        return nova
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

    /** Comeca na peca escolhida (de onde o refrigerante sai dela), no ponto marcado ou no compressor. */
    private fun alternarSeguir() {
        fecharLista()
        if (seguindo) return mostrarEstado(saida.pontoMostrado().coerceAtLeast(0f), false)
        if (pausada) definirPausa(false)
        val daPeca = tela.pecas.firstOrNull { it.id == parteEscolhida }?.saida ?: -1f
        mostrarEstado(if (daPeca >= 0f) daPeca else saida.pontoMostrado().coerceAtLeast(0f), true)
    }

    /** Deslize ou setas da legenda: etapa seguinte (1) ou anterior (-1). */
    fun etapaVizinha(sentido: Int) {
        val e = tela.estados ?: return
        mostrarEstado(e.vizinha(saida.pontoMostrado().coerceAtLeast(0f), sentido).em, false)
    }

    private fun mostrarEstado(mm: Float, seguir: Boolean) {
        val e = tela.estados ?: return
        seguindo = seguir
        barra.seguindo(seguir)
        abrirFaixa(false).mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        saida.mostrarEstado(mm, seguir)
        acompanharPonto()
    }

    /** O motor diz onde o ponto esta; sem ponto (um toque ou o deslize encerrou), a legenda sai. */
    private fun atualizarLegenda() {
        val aberta = legenda ?: return
        val e = tela.estados
        val mm = saida.pontoMostrado()
        if (e == null || mm < 0f) return fecharEstados()
        aberta.mostrar(e.trechoEm(mm), e.liquidoEm(mm))
        raiz.postDelayed(lerPonto, LER_PONTO_MS)
    }

    fun fecharEstados() {
        val aberta = legenda ?: return
        raiz.removeCallbacks(lerPonto)
        raiz.removeView(aberta)
        legenda = null
        alturaLegenda = 0
        seguindo = false
        barra.seguindo(false)
        saida.areaMudou()
    }

    private fun botaoDaLegenda(simbolo: String, descricao: String, aoTocar: () -> Unit) = EstiloEscala.texto(activity, simbolo, 20f).apply {
        contentDescription = descricao
        gravity = Gravity.CENTER
        minWidth = dp(48)
        minHeight = dp(48)
        isFocusable = true
        setOnClickListener { aoTocar() }
    }

    /** O que cada gesto faz. Abre sozinha na primeira vez; depois, pelos ajustes. Um toque nela fecha. */
    private fun alternarAjuda() {
        ajuda?.let {
            raiz.removeView(it)
            ajuda = null
            preferencias.edit().putBoolean(VIU_GESTOS, true).apply()
            return
        }
        fecharLista()
        val aberta = ScrollView(activity).apply {
            background = EstiloEscala.fundo(activity, 0xFA0F172A.toInt(), EstiloEscala.BORDA, 18)
            addView(EstiloEscala.texto(activity, GESTOS, 15f, Color.WHITE, false).apply {
                setLineSpacing(dp(5).toFloat(), 1f)
                setPadding(dp(20), dp(14), dp(20), dp(14))
                setOnClickListener { alternarAjuda() }
            })
        }
        raiz.addView(aberta, FrameLayout.LayoutParams(JUSTO, JUSTO, Gravity.CENTER).apply { setMargins(dp(16), dp(12), dp(16), dp(12)) })
        ajuda = aberta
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
            coluna.addView(EstiloEscala.texto(activity, opcao.nome, 14f).apply {
                gravity = Gravity.CENTER_VERTICAL
                minHeight = dp(48)
                setPadding(dp(14), 0, dp(14), 0)
                background = EstiloEscala.fundo(activity, if (opcao.id == valor) EstiloEscala.AZUL else Color.TRANSPARENT, Color.TRANSPARENT, 10)
                isSelected = opcao.id == valor
                isFocusable = true
                setOnClickListener {
                    fecharLista()
                    if (opcao.id != valor) aoEscolher(opcao.id)
                }
            }, LinearLayout.LayoutParams(CHEIO, JUSTO))
        }
        val aberta = ScrollView(activity).apply {
            background = EstiloEscala.fundo(activity, 0xFF0F172A.toInt(), EstiloEscala.BORDA, 14)
            isClickable = true
            addView(coluna)
        }
        val ponto = IntArray(2)
        val origem = IntArray(2)
        de.getLocationInWindow(ponto)
        raiz.getLocationInWindow(origem)
        val largura = dp(250)
        val x = (ponto[0] - origem[0]).coerceIn(dp(6), maxOf(dp(6), raiz.width - largura - dp(6)))
        val y = ponto[1] - origem[1]
        // Botao da metade de baixo: a lista abre para cima.
        val paraCima = y > raiz.height / 2
        raiz.addView(aberta, FrameLayout.LayoutParams(largura, JUSTO, Gravity.LEFT or if (paraCima) Gravity.BOTTOM else Gravity.TOP).apply {
            if (paraCima) setMargins(x, dp(8), 0, raiz.height - y + dp(6)) else setMargins(x, y + de.height, 0, dp(8))
        })
        aberta.requestFocus()
        de.isActivated = true
        lista = aberta
        ancora = de
    }

    private fun definirPausa(nova: Boolean) {
        pausada = nova
        pausa.setImageDrawable(Icone(if (nova) Icone.Forma.TOCAR else Icone.Forma.PAUSA, dp(22)))
        pausa.contentDescription = if (nova) "Continuar" else "Pausar"
        pausa.background = EstiloEscala.redondo(activity, Icone.Forma.PAUSA, "", if (nova) EstiloEscala.AZUL else 0xE6111A2B.toInt()) {}.background
        saida.pausar(nova)
    }

    private fun aplicar() {
        saida.mecanismo(velocidade, gas, oleo)
        mostrarAjustes()
    }

    private fun mostrar(v: View, sim: Boolean) {
        v.visibility = if (sim) View.VISIBLE else View.GONE
    }

    private fun linha() = LinearLayout(activity).apply { gravity = Gravity.CENTER_VERTICAL }
    private fun lado() = LinearLayout.LayoutParams(dp(48), dp(48))
    private fun lugar(onde: Int) = FrameLayout.LayoutParams(JUSTO, JUSTO, onde).apply { setMargins(dp(6), dp(2), dp(6), dp(4)) }

    /** O desenho do botao e mais baixo que a area de toque (48 dp). */
    private fun pilula(v: View, borda: Int) {
        v.background = InsetDrawable(EstiloEscala.fundo(activity, 0xE6111A2B.toInt(), borda, 20), dp(3), dp(4), dp(3), dp(4))
        v.setPadding(dp(18), 0, dp(18), 0)  // depois do fundo, que traz a folga dele
    }

    private fun dp(valor: Int) = EstiloEscala.dp(activity, valor)

    private companion object {
        const val SEGUIR = "seguir"
        const val LER_PONTO_MS = 150L
        const val LER_MAPA_MS = 80L
        const val LARGURA_MAPA = 150
        const val LARGURA_MAPA_EM_PE = 96
        /** Distancia, no curso da barra (0 a 1), em que uma velocidade com nome puxa o dedo. */
        const val IMA = 0.02f
        const val BARRA_ABERTA = "barraDePecas"
        /** Nome novo: os gestos mudaram, entao a ajuda aparece mais uma vez. */
        const val VIU_GESTOS = "viuGestosDaBarra"
        const val GESTOS = "Toque na peça: aproxima e mostra as informações\n" +
            "Dois toques na peça: aproxima; de novo, amplia mais\n" +
            "Dois toques no fundo: circuito inteiro\n" +
            "Toque no tubo: líquido e vapor naquele ponto\n" +
            "Deslize para o lado: próxima peça ou anterior\n" +
            "Deslize para baixo: circuito inteiro\n" +
            "Dois dedos: zoom livre. Um dedo devagar: arrasta\n" +
            "Setinhas embaixo: escondem e mostram a barra de peças\n" +
            "Mapa pequeno: toque para ir a outro lugar\n\n" +
            "Toque aqui para fechar"
        const val CHEIO = ViewGroup.LayoutParams.MATCH_PARENT
        const val JUSTO = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
