package app.refrigeracao.campo.simulador

import org.json.JSONArray
import org.json.JSONObject

/** Um pedaco do caminho com o mesmo estado, em milimetros desde a saida do compressor. */
data class TrechoEstado(val de: Float, val ate: Float, val titulo: String, val texto: String, val alta: Boolean)
data class EtapaEstado(val nome: String, val em: Float)

/** Mudancas de estado do refrigerante ao longo do caminho. Textos e parcelas vem prontos da interface (BCCT). */
data class EstadosEscala(
    val passo: Float,
    /** Liquido em massa (%), a cada `passo` mm. */
    val liquido: List<Int>,
    val trechos: List<TrechoEstado>,
    val etapas: List<EtapaEstado>
) {
    fun trechoEm(mm: Float): TrechoEstado = trechos.lastOrNull { it.de <= mm } ?: trechos.first()

    fun liquidoEm(mm: Float): Int = liquido[(mm / passo).toInt().coerceIn(0, liquido.size - 1)]

    /** Etapa seguinte (1) ou anterior (-1) a partir de um ponto do caminho; depois da ultima vem a primeira. */
    fun vizinha(mm: Float, sentido: Int): EtapaEstado =
        if (sentido > 0) etapas.firstOrNull { it.em > mm + FOLGA } ?: etapas.first()
        else etapas.lastOrNull { it.em < mm - FOLGA } ?: etapas.last()

    companion object {
        private const val FOLGA = 1f
        private const val MAX_TEXTO = 300
        private const val MAX_ITENS = 2000

        /** `null` = sem estados, ou dados que nao servem: a tela abre sem o botao. */
        fun ler(json: JSONObject?): EstadosEscala? {
            if (json == null) return null
            val passo = json.optDouble("step", 0.0).toFloat()
            val liquido = json.optJSONArray("liquid") ?: return null
            if (!(passo > 0f) || liquido.length() !in 1..MAX_ITENS) return null
            val trechos = itens(json.optJSONArray("spans")).map {
                TrechoEstado(mm(it, "from"), mm(it, "to"), texto(it, "title"), texto(it, "text"), it.optBoolean("high"))
            }
            val etapas = itens(json.optJSONArray("stages")).map { EtapaEstado(texto(it, "name"), mm(it, "at")) }
            val lugares = trechos.flatMap { listOf(it.de, it.ate) } + etapas.map { it.em }
            if (trechos.isEmpty() || etapas.isEmpty() || lugares.any { !(it >= 0f) || it.isInfinite() }) return null
            return EstadosEscala(passo, List(liquido.length()) { liquido.optInt(it).coerceIn(0, 100) }, trechos, etapas)
        }

        private fun mm(json: JSONObject, chave: String) = json.optDouble(chave, -1.0).toFloat()
        private fun texto(json: JSONObject, chave: String) = json.optString(chave).take(MAX_TEXTO)
        private fun itens(json: JSONArray?): List<JSONObject> =
            if (json == null || json.length() > MAX_ITENS) emptyList() else List(json.length()) { json.optJSONObject(it) ?: JSONObject() }
    }
}
