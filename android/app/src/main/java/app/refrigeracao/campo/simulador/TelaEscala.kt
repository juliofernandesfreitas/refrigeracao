package app.refrigeracao.campo.simulador

import kotlin.math.ln
import kotlin.math.pow
import org.json.JSONArray
import org.json.JSONObject

/** Uma escolha da tela em escala (cenario, compressor). Quem decide o que muda e a interface. */
data class OpcaoMenu(
    val id: String, val nome: String,
    /** Miniatura em assets/cenas/pecas; vazio = so o nome. */
    val imagem: String = "",
    /** Em que fracao do tamanho a miniatura aparece. */
    val escala: Float = 1f
)
data class MenuEscala(val id: String, val rotulo: String, val valor: String, val opcoes: List<OpcaoMenu>)

enum class AlertaPeca { NENHUM, ATENCAO, CRITICO }

/** Peca da barra de baixo, na ordem do refrigerante. As cores sao as dele antes e depois da peca. */
data class PecaBarra(val id: String, val nome: String, val imagem: String, val antes: Int, val depois: Int, val alerta: AlertaPeca,
    /** Onde o refrigerante sai dela, em mm desde o compressor; negativo = a interface nao mandou. */
    val saida: Float = -1f)

/** Velocidade pronta da animacao, em voltas por segundo. */
data class Velocidade(val nome: String, val voltas: Float)

/** O que muda quando o circuito e rearranjado para a tela em pe: o caminho tem outro comprimento. */
data class CaminhoEmPe(val estados: EstadosEscala?, val pecas: List<PecaBarra>, val mapa: MapaEscala)

/** O circuito em escala: as imagens da cena e os controles por cima dela. */
data class TelaEscala(
    val atlas: String,
    val menus: List<MenuEscala>,
    val velocidades: List<Velocidade>,
    val velocidade: Float,
    val minima: Float,
    val maxima: Float,
    /** Peca com mecanismo em movimento; vazio = nenhuma. */
    val parteAnimada: String,
    val pausada: Boolean,
    /** Mudancas de estado do refrigerante; nulo = a interface nao mandou. */
    val estados: EstadosEscala? = null,
    val pecas: List<PecaBarra> = emptyList(),
    val mapa: MapaEscala? = null,
    /** Regulador dos pressostatos de alta; nulo = a cena nao os tem. */
    val regulador: ReguladorEscala? = null,
    /** Nulo = so ha o arranjo deitado, e a tela fica deitada. */
    val emPe: CaminhoEmPe? = null
) {
    /** Os controles com o caminho do arranjo que esta na tela. */
    fun paraTela(emPeAgora: Boolean): TelaEscala =
        if (!emPeAgora || emPe == null) this else copy(estados = emPe.estados, pecas = emPe.pecas, mapa = emPe.mapa)

    companion object {
        private const val MAX_TEXTO = 60
        private const val MAX_MENUS = 8
        private const val MAX_OPCOES = 24
        private const val MAX_PECAS = 16

        /** `null` = pedido invalido. */
        fun ler(json: JSONObject): TelaEscala? {
            val atlas = json.optString("atlas")
            val minima = json.optDouble("minSpeed", 0.0).toFloat()
            val maxima = json.optDouble("maxSpeed", 0.0).toFloat()
            val velocidade = json.optDouble("speed", 0.0).toFloat()
            if (!ImagensEscala.nomeValido(atlas) || !(minima > 0f && maxima > minima)) return null
            if (!(velocidade in minima..maxima)) return null
            val menus = lista(json.optJSONArray("menus"), MAX_MENUS) { m ->
                MenuEscala(
                    texto(m, "id"), texto(m, "label"), texto(m, "value"),
                    lista(m.optJSONArray("options"), MAX_OPCOES) {
                        OpcaoMenu(texto(it, "id"), texto(it, "name"), texto(it, "image"),
                            it.optDouble("scale", 1.0).toFloat().coerceIn(0.2f, 1f))
                    } ?: return null
                )
            } ?: return null
            val velocidades = lista(json.optJSONArray("speeds"), MAX_OPCOES) {
                Velocidade(texto(it, "name"), it.optDouble("speed", 0.0).toFloat())
            } ?: return null
            if (velocidades.any { !(it.voltas in minima..maxima) }) return null
            val pecas = pecas(json) ?: return null
            val emPe = json.optJSONObject("portrait")?.let { r ->
                CaminhoEmPe(EstadosEscala.ler(r.optJSONObject("states")), pecas(r) ?: return null, MapaEscala.ler(r.optJSONObject("map")) ?: return null)
            }
            return TelaEscala(atlas, menus, velocidades, velocidade, minima, maxima,
                texto(json, "animatedPart"), json.optBoolean("paused", false),
                EstadosEscala.ler(json.optJSONObject("states")), pecas, MapaEscala.ler(json.optJSONObject("map")),
                ReguladorEscala.ler(json.optJSONObject("regulator")), emPe)
        }

        private fun pecas(json: JSONObject): List<PecaBarra>? = lista(json.optJSONArray("parts"), MAX_PECAS) {
                PecaBarra(texto(it, "id"), texto(it, "name"), texto(it, "image"), cor(it, "from"), cor(it, "to"),
                    when (it.optString("alert")) {
                        "critical" -> AlertaPeca.CRITICO
                        "warning" -> AlertaPeca.ATENCAO
                        else -> AlertaPeca.NENHUM
                    }, it.optDouble("at", -1.0).toFloat())
            }

        private fun cor(json: JSONObject, chave: String) = corHex(json.optString(chave)) ?: 0xFF94A3B8.toInt()

        /** `#rrggbb` opaco; nulo = nao e uma cor. */
        fun corHex(texto: String): Int? =
            if (HEX.matches(texto)) texto.substring(1).toInt(16) or (0xFF shl 24) else null

        private val HEX = Regex("#[0-9a-fA-F]{6}")

        private fun texto(json: JSONObject, chave: String) = json.optString(chave).take(MAX_TEXTO)

        private inline fun <T> lista(json: JSONArray?, limite: Int, ler: (JSONObject) -> T): List<T>? {
            if (json == null) return emptyList()
            if (json.length() > limite) return null
            return List(json.length()) { ler(json.optJSONObject(it) ?: return null) }
        }

        /** A regua anda em proporcao: o mesmo passo do dedo multiplica a velocidade pelo mesmo tanto. */
        fun voltas(curso: Float, minima: Float, maxima: Float): Float =
            (minima * (maxima / minima).pow(curso.coerceIn(0f, 1f))).coerceIn(minima, maxima)

        fun curso(voltas: Float, minima: Float, maxima: Float): Float =
            (ln(voltas / minima) / ln(maxima / minima)).coerceIn(0f, 1f)
    }
}
