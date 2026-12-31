package app.refrigeracao.campo.relogio.temas.comum

import app.refrigeracao.campo.relogio.dados.Alicate
import java.util.Locale
import kotlin.math.abs
import kotlin.math.max

/** O que a página do alicate mostra, já decidido (igual em todos os temas; cada tema só desenha). */
data class VisorAlicate(
    val situacao: SituacaoVisor,
    val funcao: String,
    val texto: String,
    val unidade: String,
    val grandeza: Grandeza,
    val onda: Onda,
    /** Quanto do arco acende, de 0 a 1; null sem leitura ou sem escala. */
    val fracao: Float? = null,
    /** Onde fica a marca do máximo no arco. */
    val fracaoMax: Float? = null,
    /** Fundo de escala, para quem escreve os números em volta. */
    val escala: Double? = null,
    val min: String? = null,
    val max: String? = null,
    /** Frase no lugar do mínimo e do máximo. */
    val mensagem: String? = null,
    val selos: List<Selo> = emptyList(),
    /** "Pela internet · há 3 s", quando não vem pelo Bluetooth. */
    val origem: String? = null,
) {
    /** O visor segura um valor (HOLD, máximo, mínimo, pico): não é a leitura de agora. */
    val guardado: Boolean get() = selos.any { it.guardado }
}

enum class SituacaoVisor { Lendo, AcimaDaEscala, Parado }

/** Dá a cor: corrente, tensão e resistência têm cada uma a sua. */
enum class Grandeza { Corrente, Tensao, Resistencia, Outra }

/** Desenho ao lado do nome: onda = alternada, traços = contínua, zigue-zague = resistência. */
enum class Onda { Alternada, Continua, Resistencia, Nenhuma }

enum class Selo(val texto: String, val guardado: Boolean = false) {
    Hold("HOLD", true), Max("MÁX", true), Min("MÍN", true), Inrush("INRUSH", true), Rel("REL"), Bateria("BATERIA"), Demo("DEMO"), Auto("AUTO")
}

/** Leitura mais velha que isto não aparece: ninguém pode achar que o circuito está como o número diz. */
private const val IDADE_MAXIMA_MS = 8_000L

private val grandezas = mapOf(
    "adc" to (Grandeza.Corrente to Onda.Continua), "aac" to (Grandeza.Corrente to Onda.Alternada),
    "vdc" to (Grandeza.Tensao to Onda.Continua), "mvdc" to (Grandeza.Tensao to Onda.Continua),
    "vac" to (Grandeza.Tensao to Onda.Alternada), "mvac" to (Grandeza.Tensao to Onda.Alternada),
    "ohm" to (Grandeza.Resistencia to Onda.Resistencia), "continuidade" to (Grandeza.Resistencia to Onda.Resistencia),
    "hz" to (Grandeza.Outra to Onda.Alternada),
)

/**
 * [semSinal]: o aviso a mostrar quando o celular parou de mandar dados; null com sinal.
 * [caminho]: há quanto tempo o celular mandou; [internet]: veio pela internet (mostra a idade).
 */
fun visorAlicate(a: Alicate?, semSinal: String?, demo: Boolean, caminho: Long = 0L, internet: Boolean = false): VisorAlicate {
    val (grandeza, onda) = grandezas[a?.posicao] ?: (Grandeza.Outra to Onda.Nenhuma)
    val base = VisorAlicate(SituacaoVisor.Parado, a?.funcao ?: "Alicate", "--", a?.unidade.orEmpty(), grandeza, onda)
    if (semSinal != null) return base.copy(mensagem = semSinal)
    if (a == null) return base.copy(mensagem = "Sem alicate no celular")
    if (!a.conectado) return base.copy(mensagem = "Alicate desconectado")
    if (a.texto == null) return base.copy(mensagem = "Sem leitura do alicate")
    val idade = caminho.coerceAtLeast(0L) + a.idadeMs
    if (idade > IDADE_MAXIMA_MS) return base.copy(mensagem = "Leitura atrasada")
    val origem = (idade / 1000).takeIf { internet }?.let { "Pela internet · " + if (it == 0L) "agora" else "há $it s" }

    val selos = listOfNotNull(
        Selo.Demo.takeIf { demo }, Selo.Hold.takeIf { "HOLD" in a.avisos }, Selo.Max.takeIf { "MAX" in a.avisos },
        Selo.Min.takeIf { "MIN" in a.avisos }, Selo.Inrush.takeIf { "INRUSH" in a.avisos }, Selo.Rel.takeIf { "REL" in a.avisos }, Selo.Bateria.takeIf { "BATERIA" in a.avisos },
    ).ifEmpty { listOfNotNull(Selo.Auto.takeIf { a.auto }) }
    val borne = "Ponta no borne errado".takeIf { "BORNE" in a.avisos }
    if (a.valor == null) {
        val acima = a.texto == "OL"
        return base.copy(
            situacao = if (acima) SituacaoVisor.AcimaDaEscala else SituacaoVisor.Lendo, texto = a.texto, escala = a.escala?.takeIf { it > 0 },
            mensagem = borne ?: "Acima da escala".takeIf { acima }, selos = selos, origem = origem,
        )
    }
    fun parte(x: Double): Float? = a.escala?.takeIf { it > 0 }?.let { (abs(x) / it).toFloat() }
    fun numero(x: Double) = String.format(Locale.forLanguageTag("pt-BR"), "%.${a.casas}f", x)
    return base.copy(
        situacao = SituacaoVisor.Lendo, texto = a.texto, escala = a.escala?.takeIf { it > 0 },
        fracao = parte(a.valor)?.coerceAtMost(1f),
        // Máximo guardado numa faixa maior não cabe na escala de agora: fica só o número.
        fracaoMax = if (a.min == null || a.max == null) null else parte(max(abs(a.min), abs(a.max)))?.takeIf { it <= 1f },
        min = a.min?.let(::numero), max = a.max?.let(::numero),
        mensagem = borne, selos = selos, origem = origem,
    )
}
