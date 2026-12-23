package br.app.visualizador.desempenho

import android.app.Activity
import android.os.Build
import android.os.PowerManager
import android.os.SystemClock
import android.util.Log
import br.app.visualizador.App
import br.app.visualizador.core.EstatisticaQuadros
import br.app.visualizador.core.Medida
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Mede o desempenho durante a interação (zoom, deslocamento, rotação).
 * Grava cada teste em Android/data/app.refrigeracao.campo/files/desempenho/desempenho.csv e no logcat (tag VPerf),
 * identificando se foi no EMULADOR ou no APARELHO FÍSICO. Cada engasgo (quadro acima de 33 ms) também sai no
 * logcat com o momento do teste em que aconteceu. A taxa pedida e a taxa real da tela entram no resultado,
 * para separar "o app não acompanhou" de "o sistema deixou a tela em 60 Hz".
 */
class MonitorDesempenho(private val act: Activity, private val tela: String, private val taxa: TaxaDeQuadros? = null) {
    companion object {
        const val TAG = "VPerf"
        val inicioApp = SystemClock.elapsedRealtime()
    }

    /** Intervalo entre quadros apresentados (define FPS e p95). */
    val intervalos = EstatisticaQuadros()
    /** Tempo de trabalho de cada quadro (CPU/GPU do app, sem esperar o vsync). */
    val trabalho = EstatisticaQuadros()
    /** Janela deslizante para o indicador ao vivo. */
    private val janela = ArrayDeque<Long>()

    var testando = false
        private set
    private var inicioTeste = 0L
    var arquivo = ""
    /** Engasgos do teste em andamento (para o indicador ao vivo). */
    var engasgosNoTeste = 0
        private set
    private var taxaRealMin = 0f
    private var taxaRealMax = 0f
    private var taxaPedidaMax = 0f
    private var ultimaAmostraTaxa = 0L
    var resolucao = ""
    var detalhe = ""

    fun iniciarTeste() {
        intervalos.limpar(); trabalho.limpar()
        engasgosNoTeste = 0
        taxaRealMin = 0f; taxaRealMax = 0f; taxaPedidaMax = 0f; ultimaAmostraTaxa = 0L
        testando = true
        inicioTeste = SystemClock.elapsedRealtime()
        Log.i(TAG, "inicio tela=$tela arquivo=$arquivo res=$resolucao $detalhe")
    }

    /** Registra um quadro produzido durante interação. */
    fun quadro(intervaloNs: Long, trabalhoNs: Long) {
        if (intervaloNs in 1..250_000_000L) {
            janela.addLast(intervaloNs)
            while (janela.size > 60) janela.removeFirst()
            if (testando) {
                intervalos.adicionar(intervaloNs)
                if (trabalhoNs > 0) trabalho.adicionar(trabalhoNs)
                if (intervaloNs > intervalos.limiteEngasgoNs) {
                    engasgosNoTeste++
                    Log.w(TAG, "engasgo tela=$tela %.1f ms aos %.1f s de interacao".format(Locale.US, intervaloNs / 1e6, segundosDeTeste))
                }
                amostrarTaxa()
            }
        }
    }

    fun fpsAoVivo(): Double {
        if (janela.isEmpty()) return 0.0
        return janela.size / (janela.sum() / 1e9)
    }

    fun limparAoVivo() = janela.clear()

    /** Taxa real da tela durante o teste, lida a cada 250 ms. */
    private fun amostrarTaxa() {
        val agora = SystemClock.elapsedRealtime()
        if (agora - ultimaAmostraTaxa < 250) return
        ultimaAmostraTaxa = agora
        val real = act.display?.refreshRate ?: return
        taxaRealMin = if (taxaRealMin == 0f) real else minOf(taxaRealMin, real)
        taxaRealMax = maxOf(taxaRealMax, real)
        taxa?.let { taxaPedidaMax = maxOf(taxaPedidaMax, it.pedida) }
    }

    /** Texto do indicador ao vivo: FPS, taxa real da tela e, durante o teste, tempo e engasgos. */
    fun textoAoVivo(): String = buildString {
        append("%.0f FPS".format(Locale.US, fpsAoVivo()))
        val real = act.display?.refreshRate ?: 0f
        append(" · tela %.0f Hz".format(Locale.US, real))
        if (taxa != null && taxa.emMovimento) append(" (pedido %.0f)".format(Locale.US, taxa.pedida))
        if (testando) append(" · teste %.0f s · %d engasgos".format(Locale.US, segundosDeTeste, engasgosNoTeste))
    }

    val segundosDeTeste: Double get() = intervalos.duracaoS

    private fun termico(): Pair<String, String> {
        val pm = act.getSystemService(PowerManager::class.java) ?: return "?" to "?"
        val status = when (pm.currentThermalStatus) {
            PowerManager.THERMAL_STATUS_NONE -> "normal"
            PowerManager.THERMAL_STATUS_LIGHT -> "leve"
            PowerManager.THERMAL_STATUS_MODERATE -> "moderado"
            PowerManager.THERMAL_STATUS_SEVERE -> "severo"
            PowerManager.THERMAL_STATUS_CRITICAL -> "critico"
            else -> "emergencia"
        }
        val folga = pm.getThermalHeadroom(0).let { if (it.isNaN()) "?" else "%.2f".format(Locale.US, it) }
        return status to folga
    }

    /** Encerra o teste, grava o CSV e devolve o texto do resultado. */
    fun concluirTeste(): String {
        testando = false
        val r = intervalos.resumo()
        val t = trabalho.resumo()
        val ambiente = if (App.ehEmulador()) "EMULADOR" else "APARELHO FISICO"
        val (term, folga) = termico()
        val minutos = (SystemClock.elapsedRealtime() - inicioApp) / 60000.0
        val hz = act.display?.refreshRate ?: 0f
        val dataHora = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(Date())
        val n = { v: Double, c: Int -> Medida.numero(v, c) }

        val linhaCsv = listOf(dataHora, ambiente, App.descricaoAparelho(), tela, arquivo, resolucao, "%.0f".format(Locale.US, hz),
            "%.0f".format(Locale.US, taxaPedidaMax), "%.0f".format(Locale.US, taxaRealMin), "%.0f".format(Locale.US, taxaRealMax),
            detalhe, r.quadros, "%.1f".format(Locale.US, r.duracaoS), "%.1f".format(Locale.US, r.fpsMedio),
            "%.2f".format(Locale.US, r.p50Ms), "%.2f".format(Locale.US, r.p95Ms), "%.2f".format(Locale.US, r.p99Ms),
            "%.1f".format(Locale.US, r.pctAcimaDoAlvo), r.engasgos, "%.2f".format(Locale.US, t.p95Ms),
            term, folga, "%.1f".format(Locale.US, minutos))
            .joinToString(";") { it.toString().replace(";", ",") }
        val dir = File(act.getExternalFilesDir(null), "desempenho").apply { mkdirs() }
        val csv = File(dir, "desempenho.csv")
        if (!csv.exists()) csv.writeText("data_hora;ambiente;aparelho;tela;arquivo;resolucao_efetiva;taxa_tela_hz;" +
            "taxa_pedida_hz;taxa_real_min_hz;taxa_real_max_hz;config;" +
            "quadros;duracao_s;fps_medio;p50_ms;p95_ms;p99_ms;pct_quadros_acima_8_3ms;engasgos_33ms;trabalho_p95_ms;" +
            "termico;folga_termica;minutos_de_uso\n")
        csv.appendText(linhaCsv + "\n")
        Log.i(TAG, "resultado $linhaCsv")

        return buildString {
            append("Ambiente: ").append(ambiente).append('\n')
            append("Arquivo: ").append(arquivo).append('\n')
            append("Resolução efetiva: ").append(resolucao).append(" · tela a ").append(n(hz.toDouble(), 0)).append(" Hz\n")
            append("Taxa pedida no movimento: ").append(n(taxaPedidaMax.toDouble(), 0)).append(" Hz · real durante o teste: ")
                .append(n(taxaRealMin.toDouble(), 0)).append(" a ").append(n(taxaRealMax.toDouble(), 0)).append(" Hz\n")
            if (taxaRealMax in 1f..100f) append("A tela não passou de ").append(n(taxaRealMax.toDouble(), 0))
                .append(" Hz: confira Configurações › Tela › Suavidade de movimento (Adaptável) e a economia de energia.\n")
            if (detalhe.isNotEmpty()) append("Configuração: ").append(detalhe).append('\n')
            append("Quadros: ").append(r.quadros).append(" em ").append(n(r.duracaoS, 1)).append(" s de interação\n")
            append("FPS médio: ").append(n(r.fpsMedio, 1)).append('\n')
            append("Tempo de quadro p95: ").append(n(r.p95Ms, 2)).append(" ms (meta 8,33 ms)\n")
            append("Quadros acima de 8,3 ms: ").append(n(r.pctAcimaDoAlvo, 1)).append("%\n")
            append("Engasgos perceptíveis (>33 ms): ").append(r.engasgos).append('\n')
            append("Trabalho do app por quadro p95: ").append(n(t.p95Ms, 2)).append(" ms\n")
            append("Térmico: ").append(term).append(" (folga ").append(folga).append(") · ").append(n(minutos, 1)).append(" min de uso\n\n")
            append("Salvo em ").append(csv.path)
        }
    }
}
