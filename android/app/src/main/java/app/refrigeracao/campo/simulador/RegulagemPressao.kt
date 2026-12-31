package app.refrigeracao.campo.simulador

import java.util.Locale
import org.json.JSONObject

/** Regulador de pressao dos pressostatos de alta, como a interface mandou (pressostatos.ts). Pressoes em bar. */
data class ReguladorEscala(
    val minima: Float, val maxima: Float, val inicio: Float,
    /** KP5: desarme e diferencial regulaveis. */
    val parteKp5: String, val desarme: Float, val desarmeMinimo: Float, val desarmeMaximo: Float,
    val diferencial: Float, val diferencialMinimo: Float, val diferencialMaximo: Float,
    /** ACB: pontos fixos de fabrica. */
    val parteAcb: String, val desarmeAcb: Float, val rearmeAcb: Float
) {
    companion object {
        /** `null` = ausente ou invalido: a tela fica sem regulador. */
        fun ler(json: JSONObject?): ReguladorEscala? {
            val kp5 = json?.optJSONObject("main") ?: return null
            val acb = json.optJSONObject("compact") ?: return null
            fun n(j: JSONObject, chave: String) = j.optDouble(chave, Double.NaN).toFloat()
            return ReguladorEscala(
                n(json, "min"), n(json, "max"), n(json, "start"),
                kp5.optString("part"), n(kp5, "cutOut"), n(kp5, "minCutOut"), n(kp5, "maxCutOut"),
                n(kp5, "differential"), n(kp5, "minDifferential"), n(kp5, "maxDifferential"),
                acb.optString("part"), n(acb, "cutOut"), n(acb, "cutIn")
            ).takeIf { it.valido() }
        }
    }

    /** Nas comparacoes, um numero que faltou (NaN) da falso. */
    fun valido() = maxima > minima && inicio in minima..maxima && desarmeMaximo > desarmeMinimo && desarme in desarmeMinimo..desarmeMaximo &&
        diferencialMinimo > 0f && diferencialMaximo > diferencialMinimo && diferencial in diferencialMinimo..diferencialMaximo &&
        desarmeMinimo - diferencialMaximo >= minima && rearmeAcb >= minima && desarmeAcb > rearmeAcb &&
        parteKp5.isNotEmpty() && parteAcb.isNotEmpty()
}

/**
 * Estado dos dois contatos, com memoria: abre no desarme, so fecha no rearme e, entre os dois, fica como estava. Os dois
 * estao em serie com o compressor. Sem Android, para poder ser testado.
 */
class RegulagemPressao(val limites: ReguladorEscala) {
    var pressao = limites.inicio
        private set
    var desarme = limites.desarme
        private set
    var diferencial = limites.diferencial
        private set
    var kp5Aberto = false
        private set
    var acbAberto = false
        private set

    val rearme get() = desarme - diferencial
    val parado get() = kp5Aberto || acbAberto

    fun mudar(pressao: Float = this.pressao, desarme: Float = this.desarme, diferencial: Float = this.diferencial) {
        this.pressao = pressao.coerceIn(limites.minima, limites.maxima)
        this.desarme = desarme.coerceIn(limites.desarmeMinimo, limites.desarmeMaximo)
        this.diferencial = diferencial.coerceIn(limites.diferencialMinimo, limites.diferencialMaximo)
        kp5Aberto = abre(kp5Aberto, this.desarme, rearme)
        acbAberto = abre(acbAberto, limites.desarmeAcb, limites.rearmeAcb)
    }

    /** Baixa a pressao ate os dois contatos fecharem. */
    fun religar() = mudar(pressao = minOf(limites.inicio, rearme, limites.rearmeAcb))

    fun padrao() {
        mudar(limites.inicio, limites.desarme, limites.diferencial)
        religar()
    }

    private fun abre(aberto: Boolean, desarme: Float, rearme: Float) = when {
        pressao >= desarme -> true
        pressao <= rearme -> false
        else -> aberto
    }

    /** Quem abriu, para o aviso; vazio = ninguem. */
    fun quemAbriu() = when {
        kp5Aberto && acbAberto -> "o KP5 e o ACB abriram"
        kp5Aberto -> "o KP5 abriu"
        acbAberto -> "o ACB abriu"
        else -> ""
    }

    companion object {
        fun bar(valor: Float) = String.format(Locale("pt", "BR"), "%.1f bar", valor)
    }
}
