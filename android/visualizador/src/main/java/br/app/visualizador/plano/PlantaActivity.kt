package br.app.visualizador.plano

import android.content.Intent
import android.content.res.Configuration
import android.graphics.RectF
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.FrameMetrics
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.widget.Button
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import br.app.visualizador.core.Formatos
import br.app.visualizador.core.Medida
import br.app.visualizador.dados.Projeto
import br.app.visualizador.desempenho.MonitorDesempenho
import br.app.visualizador.ui.BaseActivity
import br.app.visualizador.ui.Cores
import br.app.visualizador.ui.FotoVinculada
import br.app.visualizador.ui.Navegacao
import br.app.visualizador.ui.alerta
import br.app.visualizador.ui.botaoFerramenta
import br.app.visualizador.ui.coluna
import br.app.visualizador.ui.dp
import br.app.visualizador.ui.fundoArredondado
import br.app.visualizador.ui.linha
import br.app.visualizador.ui.lp
import br.app.visualizador.ui.marcar
import br.app.visualizador.ui.perguntarTexto
import br.app.visualizador.ui.texto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

/** Pranchas (PDF) e imagens: folhas, zoom nítido, busca, medição calibrada, marcações com a S Pen e fotos. */
class PlantaActivity : BaseActivity(), PlantaView.Ouvinte {
    private lateinit var projeto: Projeto
    private lateinit var caminho: String
    private lateinit var planta: PlantaView
    private lateinit var anot: Anotacoes
    private lateinit var monitor: MonitorDesempenho

    private lateinit var raiz: FrameLayout
    private lateinit var barraTopo: LinearLayout
    private lateinit var barraFerr: ViewGroup
    private lateinit var tituloPagina: TextView
    private lateinit var dica: TextView
    private lateinit var hud: TextView
    private lateinit var botaoMostrar: Button
    private val botoesFerramenta = mutableMapOf<PlantaView.Ferramenta, Button>()
    private var botaoDedo: Button? = null
    private var botaoTeste: Button? = null
    private var barrasVisiveis = true

    private var resultados: List<Pair<Int, RectF>> = emptyList()
    private var resultadoAtual = -1
    private lateinit var fotos: FotoVinculada
    private val principal = Handler(Looper.getMainLooper())
    private var ultimoVsync = 0L
    private var interagindo = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val p = repo.obter(intent.getStringExtra(Navegacao.EXTRA_PROJETO) ?: "")
        caminho = intent.getStringExtra(Navegacao.EXTRA_CAMINHO) ?: ""
        if (p == null || caminho.isEmpty()) { finish(); return }
        projeto = p
        val arquivo = File(p.arquivosDir, caminho)
        anot = Anotacoes(File(p.anotacoesDir, caminho.replace('/', '_') + ".json")).apply { carregar() }
        monitor = MonitorDesempenho(this, "2D", taxa).also { it.arquivo = caminho }
        fotos = FotoVinculada(this, p.anotacoesDir)

        planta = PlantaView(this).also { it.ouvinte = this; it.anotacoes = anot }
        taxa.acompanhar(planta)
        raiz = FrameLayout(this)
        raiz.addView(planta, FrameLayout.LayoutParams(-1, -1))
        montarBarras()
        setContentView(raiz)
        telaCheia(true)

        escopo.launch {
            try {
                val fonte = withContext(Dispatchers.IO) {
                    if (Formatos.extensao(arquivo.name) == "pdf" || Formatos.detectar(arquivo.name, cab(arquivo)) == Formatos.PDF) FontePdf(arquivo)
                    else FonteImagem(arquivo)
                }
                planta.definirFonte(fonte, savedInstanceState?.getInt("pagina") ?: 0)
                atualizarDica()
            } catch (e: Exception) {
                alerta("Não foi possível abrir", "${arquivo.name}: ${e.message ?: e.javaClass.simpleName}")
            }
        }
        registrarMetricas()
    }

    private fun cab(f: File) = f.inputStream().use { val b = ByteArray(8); b.copyOf(maxOf(0, it.read(b))) }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (::planta.isInitialized) outState.putInt("pagina", planta.pagina)
    }

    override fun onDestroy() {
        if (::planta.isInitialized) planta.encerrar()
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        // retrato ↔ paisagem sem recriar a tela: só reposiciona a barra de ferramentas
        raiz.removeView(barraTopo); raiz.removeView(barraFerr); raiz.removeView(dica); raiz.removeView(hud); raiz.removeView(botaoMostrar)
        montarBarras()
        aoMudarPagina(planta.pagina, planta.totalPaginas)
        atualizarDica()
    }

    // ================= Interface =================

    private fun paisagem() = resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

    private fun montarBarras() {
        barraTopo = linha().apply {
            background = fundoArredondado(Cores.BARRA, dp(14).toFloat())
            setPadding(dp(4), dp(2), dp(12), dp(2))
            addView(botaoFerramenta("‹") { finish() })
            addView(texto(File(caminho).name, 15f, negrito = true).apply { maxLines = 1; maxWidth = dp(if (paisagem()) 380 else 220) })
            tituloPagina = texto("", 15f, Cores.DESTAQUE, negrito = true).apply { setPadding(dp(12), 0, 0, 0) }
            addView(tituloPagina)
        }
        raiz.addView(barraTopo, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.START).apply { setMargins(dp(10), dp(10), 0, 0) })

        val itens = mutableListOf<View>()
        itens += botaoFerramenta("◀ Folha") { planta.irPara(planta.pagina - 1) }
        itens += botaoFerramenta("Folha ▶") { planta.irPara(planta.pagina + 1) }
        itens += botaoFerramenta("Ir para") { irParaFolha() }
        itens += botaoFerramenta("Buscar") { buscar() }
        for (f in PlantaView.Ferramenta.values()) {
            val b = botaoFerramenta(f.rotulo) { escolher(f) }
            botoesFerramenta[f] = b; itens += b
        }
        itens += botaoFerramenta("Desfazer") { anot.pagina(planta.pagina).desfazer(); aoMudarAnotacoes() }
        itens += botaoFerramenta("Ajustar") { planta.ajustarSuave() }
        botaoDedo = botaoFerramenta(rotuloDedo()) { planta.dedoUsaFerramenta = !planta.dedoUsaFerramenta; botaoDedo?.text = rotuloDedo(); atualizarDica() }
        itens += botaoDedo!!
        itens += botaoFerramenta("FPS") {
            hud.visibility = if (hud.visibility == View.VISIBLE) View.GONE else View.VISIBLE
            planta.medindo = hud.visibility == View.VISIBLE || monitor.testando
        }
        botaoTeste = botaoFerramenta("Teste 120 Hz") { alternarTeste() }
        itens += botaoTeste!!
        itens += botaoFerramenta("Ocultar ▾") { mostrarBarras(false) }

        if (paisagem()) {
            // paisagem: coluna à direita, longe do centro da folha
            val col = coluna().apply { setPadding(dp(4), dp(4), dp(4), dp(4)) }
            itens.forEach { col.addView(it, lp()) }
            barraFerr = ScrollView(this).apply {
                background = fundoArredondado(Cores.BARRA, dp(14).toFloat()); addView(col); isVerticalScrollBarEnabled = false
            }
            raiz.addView(barraFerr, FrameLayout.LayoutParams(dp(130), -1, Gravity.END).apply { setMargins(0, dp(10), dp(10), dp(10)) })
        } else {
            val lin = linha().apply { setPadding(dp(4), dp(2), dp(4), dp(2)) }
            itens.forEach { lin.addView(it) }
            barraFerr = HorizontalScrollView(this).apply {
                background = fundoArredondado(Cores.BARRA, dp(14).toFloat()); addView(lin); isHorizontalScrollBarEnabled = false
            }
            raiz.addView(barraFerr, FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM).apply { setMargins(dp(10), 0, dp(10), dp(14)) })
        }

        dica = texto("", 14f).apply {
            background = fundoArredondado(Cores.BARRA, dp(10).toFloat()); setPadding(dp(12), dp(6), dp(12), dp(6)); visibility = View.GONE
        }
        raiz.addView(dica, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { setMargins(dp(10), dp(70), dp(10), 0) })
        hud = texto("", 13f, Cores.OK, negrito = true).apply {
            background = fundoArredondado(Cores.BARRA, dp(8).toFloat()); setPadding(dp(8), dp(4), dp(8), dp(4)); visibility = View.GONE
        }
        raiz.addView(hud, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.END).apply { setMargins(0, dp(12), dp(if (paisagem()) 150 else 12), 0) })
        botaoMostrar = botaoFerramenta("☰") { mostrarBarras(true) }.apply {
            background = fundoArredondado(Cores.BARRA, dp(24).toFloat()); visibility = View.GONE
        }
        raiz.addView(botaoMostrar, FrameLayout.LayoutParams(dp(56), dp(56), Gravity.BOTTOM or Gravity.END).apply { setMargins(0, 0, dp(16), dp(16)) })
        marcarFerramenta()
        mostrarBarras(barrasVisiveis)
    }

    private fun rotuloDedo() = if (planta.dedoUsaFerramenta) "Dedo: ferramenta" else "Dedo: navegar"

    override fun aoBotaoCaneta() {
        if (::planta.isInitialized) planta.desfazerPeloBotao()
    }

    /** Voltar desfaz o que está aberto antes de sair da folha. */
    override fun fecharAlgo(): Boolean {
        when {
            !barrasVisiveis -> mostrarBarras(true)
            planta.ferramenta != PlantaView.Ferramenta.NAVEGAR -> escolher(planta.ferramenta)
            else -> return false
        }
        return true
    }

    private fun atualizarVoltar() =
        interceptarVoltar(!barrasVisiveis || planta.ferramenta != PlantaView.Ferramenta.NAVEGAR)

    private fun mostrarBarras(v: Boolean) {
        barrasVisiveis = v
        atualizarVoltar()
        barraTopo.visibility = if (v) View.VISIBLE else View.GONE
        barraFerr.visibility = if (v) View.VISIBLE else View.GONE
        botaoMostrar.visibility = if (v) View.GONE else View.VISIBLE
    }

    private fun escolher(f: PlantaView.Ferramenta) {
        planta.ferramenta = if (planta.ferramenta == f) PlantaView.Ferramenta.NAVEGAR else f
        marcarFerramenta(); atualizarDica()
    }

    private fun marcarFerramenta() {
        for ((f, b) in botoesFerramenta) b.marcar(f == planta.ferramenta && f != PlantaView.Ferramenta.NAVEGAR)
        atualizarVoltar()
    }

    private fun atualizarDica() {
        val quem = if (planta.dedoUsaFerramenta) "a S Pen ou o dedo" else "a S Pen"
        val cal = anot.paginas[planta.pagina]?.calibracao
        val texto = when (planta.ferramenta) {
            PlantaView.Ferramenta.NAVEGAR -> null
            PlantaView.Ferramenta.MEDIR -> "Medir com $quem; o botão da S Pen desfaz a última. " + (cal?.let { "Aproximado: ${it.descricao}." }
                ?: if (planta.unidade == "pt") "Sem calibração: mostra mm no papel. Use Calibrar para medidas reais." else "Calibre antes de medir.")
            PlantaView.Ferramenta.CALIBRAR -> "Trace com $quem sobre uma cota conhecida."
            PlantaView.Ferramenta.MARCAR -> "Marque com $quem. A pressão define a espessura."
            PlantaView.Ferramenta.FOTO -> "Toque com $quem no ponto onde a foto foi tirada."
        }
        dica.text = texto ?: ""
        dica.visibility = if (texto == null) View.GONE else View.VISIBLE
    }

    private fun irParaFolha() {
        perguntarTexto("Ir para a folha", "1 a ${planta.totalPaginas}") { t ->
            Medida.lerNumero(t)?.toInt()?.let { planta.irPara(it - 1) }
        }
    }

    // ================= Ouvinte da planta =================

    override fun aoMudarPagina(pagina: Int, total: Int) {
        tituloPagina.text = if (total > 1) "Folha ${pagina + 1}/$total" else ""
        planta.destaques = resultados.filter { it.first == pagina }.map { it.second }
        planta.destaqueAtual = resultados.getOrNull(resultadoAtual)?.takeIf { it.first == pagina }?.second
        atualizarDica()
    }

    override fun aoPedirCalibracao(comprimento: Double) {
        val pdf = planta.unidade == "pt"
        val msg = "Informe o valor real da linha traçada, em metros (ex.: 3,50)." +
            if (pdf) "\nOu informe a escala impressa da folha, como 1:50." else ""
        perguntarTexto("Calibrar escala desta folha", if (pdf) "3,50 ou 1:50" else "3,50", msg, numerico = true) { t ->
            val cal = when {
                pdf && (t.contains(':') || t.contains('/')) -> Medida.lerEscala(t)?.let { Medida.porEscalaPdf(it) }
                else -> Medida.lerNumero(t)?.takeIf { it > 0 }?.let { Medida.porCotaConhecida(comprimento, it) }
            }
            if (cal == null) { alerta("Calibração", "Valor não reconhecido: \"$t\""); return@perguntarTexto }
            anot.pagina(planta.pagina).calibracao = cal
            aoMudarAnotacoes()
            planta.ferramenta = PlantaView.Ferramenta.MEDIR; marcarFerramenta(); atualizarDica()
        }
    }

    override fun aoPedirFoto(x: Float, y: Float) {
        val pagina = planta.pagina
        fotos.pedir { nome ->
            anot.pagina(pagina).adicionar(FotoPonto(x, y, nome, System.currentTimeMillis()))
            aoMudarAnotacoes()
        }
    }

    @Deprecated("API de Activity do framework")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        fotos.resultado(requestCode, resultCode, data)
    }

    override fun aoTocarFoto(foto: FotoPonto) {
        fotos.mostrar(foto.arquivo) {
            anot.pagina(planta.pagina).let { it.fotos.remove(foto); it.historico.remove(foto) }
            aoMudarAnotacoes()
        }
    }

    override fun aoMudarAnotacoes() {
        planta.invalidate()
        escopo.launch(Dispatchers.IO) { runCatching { anot.salvar() } }
    }

    override fun aoInteragir(ativo: Boolean) {
        interagindo = ativo
        taxa.movimento(ativo) // 120 Hz enquanto arrasta e amplia; a taxa escolhida no Refrigeração em repouso
        if (!ativo) { ultimoVsync = 0; monitor.limparAoVivo() }
    }

    // ================= Busca =================

    private fun buscar() {
        planta.naThreadDeRender { f ->
            runOnUiThread {
                if (!f.buscaDisponivel) {
                    alerta("Buscar", if (planta.unidade == "px") "Imagens não têm texto pesquisável."
                    else "A pesquisa de texto do Android exige Android 15 ou mais novo.")
                    return@runOnUiThread
                }
                perguntarTexto("Buscar texto nas folhas", "ex.: QD-01, Ø 50, cota") { termo ->
                    if (termo.isBlank()) return@perguntarTexto
                    dica.text = "Buscando \"$termo\"…"; dica.visibility = View.VISIBLE
                    planta.naThreadDeRender { fonte ->
                        val achados = mutableListOf<Pair<Int, RectF>>()
                        for (i in 0 until fonte.quantidade) fonte.buscar(i, termo).forEach { achados += i to it }
                        runOnUiThread { mostrarResultados(termo, achados) }
                    }
                }
            }
        }
    }

    private fun mostrarResultados(termo: String, achados: List<Pair<Int, RectF>>) {
        resultados = achados
        resultadoAtual = -1
        if (achados.isEmpty()) {
            dica.text = "Nenhum resultado para \"$termo\""; planta.destaques = emptyList(); return
        }
        irParaResultado(0, termo)
    }

    private fun irParaResultado(i: Int, termo: String) {
        if (resultados.isEmpty()) return
        resultadoAtual = (i + resultados.size) % resultados.size
        val (pg, r) = resultados[resultadoAtual]
        if (pg != planta.pagina) planta.irPara(pg) else aoMudarPagina(pg, planta.totalPaginas)
        planta.post { planta.mostrarRegiao(r) }
        dica.text = "\"$termo\": ${resultadoAtual + 1} de ${resultados.size} · toque aqui para o próximo"
        dica.visibility = View.VISIBLE
        dica.setOnClickListener { irParaResultado(resultadoAtual + 1, termo) }
    }

    // ================= Desempenho =================

    /** Mede cada quadro realmente desenhado pela interface (FrameMetrics do Android). */
    private fun registrarMetricas() {
        window.addOnFrameMetricsAvailableListener(Window.OnFrameMetricsAvailableListener { _, m, perdidos ->
            // relatórios perdidos pelo Android não são quadros atrasados: recomeça a contagem do intervalo
            if (perdidos > 0) ultimoVsync = 0L
            val vsync = m.getMetric(FrameMetrics.INTENDED_VSYNC_TIMESTAMP)
            val total = m.getMetric(FrameMetrics.TOTAL_DURATION)
            if (interagindo && ultimoVsync != 0L) monitor.quadro(vsync - ultimoVsync, total)
            ultimoVsync = if (interagindo) vsync else 0L
            principal.post { atualizarHud() }
        }, principal)
    }

    private var ultimoHud = 0L
    private fun atualizarHud() {
        val agora = System.nanoTime()
        if (hud.visibility == View.VISIBLE && agora - ultimoHud >= 250_000_000L) {
            ultimoHud = agora
            hud.text = monitor.textoAoVivo()
        }
        if (monitor.testando && monitor.segundosDeTeste >= 20.0) alternarTeste()
    }

    private fun alternarTeste() {
        if (!monitor.testando) {
            monitor.resolucao = planta.descricaoResolucao()
            monitor.detalhe = if (emulador) "emulador" else "aparelho"
            monitor.iniciarTeste()
            botaoTeste?.marcar(true)
            hud.visibility = View.VISIBLE
            planta.medindo = true
            alerta("Teste de desempenho", "Durante 20 s de interação, faça zoom e arraste a folha continuamente.\n" +
                "O teste termina sozinho. Repita depois de alguns minutos de uso para ver o aquecimento.")
        } else {
            monitor.resolucao = planta.descricaoResolucao()
            val r = monitor.concluirTeste()
            botaoTeste?.marcar(false)
            alerta("Resultado do teste (2D)", r)
        }
    }
}
