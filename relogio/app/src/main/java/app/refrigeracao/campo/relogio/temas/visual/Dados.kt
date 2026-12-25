package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.temas.comum.F
import java.util.Locale
import kotlin.math.abs
import kotlin.math.log10

/*
 * O que os temas Aro, Cor cheia, Ciclo e Manômetro mostram, já decidido e sem desenho (testado em DadosTest).
 */

/** Pressão grande: com uma casa abaixo de 100 e inteira daí para cima, para o número caber bem grande. */
fun textoPressao(v: Double?): String = when {
    v == null || v.isNaN() -> "--"
    abs(v) < 99.95 -> F.um(v)
    else -> F.inteiro(v)
}

/** Fundo de escala: o menor degrau onde a pressão cabe. */
fun fundoDeEscala(v: Double?, degraus: List<Double>): Double =
    degraus.firstOrNull { v == null || v.isNaN() || v <= it } ?: degraus.last()

val DEGRAUS_BAIXA = listOf(250.0, 500.0, 1000.0)
val DEGRAUS_ALTA = listOf(600.0, 1000.0, 2000.0)
/** O manômetro tem uma escala só para os dois ponteiros. */
val DEGRAUS_JUNTOS = listOf(500.0, 1000.0, 2000.0)

fun parte(v: Double?, max: Double): Float = if (v == null || v.isNaN() || max <= 0) 0f else (v / max).toFloat().coerceIn(0f, 1f)

enum class Faixa { SemLeitura, Baixo, Na, Alto }

fun faixa(v: Double?, min: Double, max: Double): Faixa = when {
    v == null || v.isNaN() -> Faixa.SemLeitura
    v < min -> Faixa.Baixo
    v > max -> Faixa.Alto
    else -> Faixa.Na
}

/** Uma frase para os dois: "Na faixa", "Superaq. alto", "Os dois fora da faixa". */
fun fraseFaixas(superaq: Faixa, subresfr: Faixa): String {
    fun fora(f: Faixa) = f == Faixa.Baixo || f == Faixa.Alto
    fun nome(f: Faixa) = if (f == Faixa.Baixo) "baixo" else "alto"
    return when {
        fora(superaq) && fora(subresfr) -> "Os dois fora da faixa"
        fora(superaq) -> "Superaq. ${nome(superaq)}"
        fora(subresfr) -> "Sub-resfr. ${nome(subresfr)}"
        superaq == Faixa.Na && subresfr == Faixa.Na -> "Na faixa"
        else -> ""
    }
}

/** "12:05"; com uma hora ou mais, "1:02:05". */
fun tempoCurto(s: Long): String {
    val t = s.coerceAtLeast(0L)
    return if (t < 3600) String.format(Locale.ROOT, "%02d:%02d", t / 60, t % 60)
    else String.format(Locale.ROOT, "%d:%02d:%02d", t / 3600, t / 60 % 60, t % 60)
}

/** Posição no arco do vácuo: 0 em 10.000 mícrons e 1 em 100 (cada degrau de dez vale metade do arco). */
fun parteVacuo(micron: Double?): Float =
    if (micron == null || micron.isNaN()) 0f else (1.0 - log10(micron.coerceIn(100.0, 10_000.0) / 100.0) / 2.0).toFloat()

/**
 * Alarme de pressão de alta que toma a tela inteira até o técnico fechar. Só a alta, que é perigo: com o manifold
 * solto a baixa fica em 0 psi e abriria o aviso à toa. Os outros limites mudam a cor do número e vão para a lista.
 */
class AlarmeNaTela {
    private var fechadoEm by mutableStateOf<Long?>(null)

    /** Com nitrogênio no teste de estanqueidade a pressão passa do limite de propósito. */
    fun mostrar(ativas: List<String>, emEstanqueidade: Boolean): Boolean = CHAVE in ativas && fechadoEm == null && !emEstanqueidade

    fun fechar(agora: Long) { fechadoEm = agora }

    /** Volta a avisar quando a pressão normalizou e já passou um minuto (perto do limite não fica piscando). */
    fun conferir(ativas: List<String>, agora: Long) {
        val em = fechadoEm ?: return
        if (CHAVE !in ativas && agora - em >= 60_000L) fechadoEm = null
    }

    private companion object { const val CHAVE = "hpMax" }
}

/** "450" ou "452,5". */
fun textoLimite(x: Double): String = if (x == Math.floor(x)) F.milhar(x) else F.um(x)

/**
 * Temperaturas da escala verde do manômetro: (°C, psi). Só fluidos de ponto de ebulição único ou quase (evapora e
 * condensa na mesma temperatura); nos outros uma escala só enganaria. Tirado de src/data/saturacao.json do celular.
 */
private val saturacao: Map<String, List<Double>> = mapOf(
    // de -40 a 70 °C, de 10 em 10
    "R22" to listOf(0.6, 9.1, 20.9, 36.8, 57.5, 84.1, 117.3, 158.2, 207.7, 267.1, 337.4, 420.0),
    "R410A" to listOf(10.7, 24.4, 43.3, 68.5, 101.2, 142.9, 194.9, 258.9, 336.6, 430.1, 542.0, 675.3),
    "R32" to listOf(11.0, 25.0, 44.2, 69.8, 103.2, 145.8, 199.2, 264.9, 344.8, 440.9, 555.8, 692.6),
    "R134a" to listOf(-7.3, -2.4, 4.6, 14.4, 27.8, 45.4, 68.2, 97.0, 132.7, 176.5, 229.2, 292.3),
    "R1234yf" to listOf(-5.7, -0.2, 7.2, 17.5, 31.1, 48.8, 71.1, 99.0, 133.0, 174.2, 223.4, 281.8),
    "R404A" to listOf(4.6, 15.0, 29.3, 48.4, 73.1, 104.4, 143.5, 191.5, 249.6, 319.3, 402.7, 502.4),
    "R507A" to listOf(5.4, 16.2, 30.9, 50.5, 75.8, 108.0, 147.9, 197.0, 256.4, 327.6, 412.8, 514.1),
    "R290" to listOf(1.4, 9.6, 20.8, 35.4, 54.1, 77.6, 106.6, 141.8, 183.9, 233.8, 292.3, 360.5),
)

/** Marcas da escala de temperatura até [max] psi, sem encostar uma na outra; vazia para fluido fora da tabela. */
fun marcasSaturacao(fluido: String?, max: Double): List<Pair<Int, Double>> {
    val tabela = saturacao[fluido] ?: return emptyList()
    val saida = ArrayList<Pair<Int, Double>>()
    var ultima = Double.MAX_VALUE
    // Do mais quente para o mais frio: lá em cima as marcas são folgadas, embaixo elas se apertam.
    for (i in tabela.indices.reversed()) {
        val p = tabela[i]
        if (p < 0.12 * max || p > 0.9 * max || ultima - p < 0.06 * max) continue
        saida.add(0, (-40 + 10 * i) to p); ultima = p
    }
    return saida
}

/** Número da escala do alicate: "4", "0,4". */
fun textoEscala(x: Double): String = if (Math.abs(x - Math.round(x)) < 0.01) Math.round(x).toString() else F.um(x)
