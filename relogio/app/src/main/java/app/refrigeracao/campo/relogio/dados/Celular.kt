package app.refrigeracao.campo.relogio.dados

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONObject

/** Estado vindo do celular, compartilhado entre o serviço que recebe e as telas. */
object Celular {
    /** Depois disso sem mensagem, a luz fica âmbar e os números ficam apagados. */
    const val SEM_SINAL_MS = 5_000L

    private val _leituras = MutableStateFlow<Leituras?>(null)
    val leituras: StateFlow<Leituras?> = _leituras.asStateFlow()

    /** Hora (relógio do relógio) da última mensagem recebida. */
    private val _ultimaChegada = MutableStateFlow(0L)
    val ultimaChegada: StateFlow<Long> = _ultimaChegada.asStateFlow()

    fun receber(json: String, agora: Long = System.currentTimeMillis()) {
        val l = runCatching { interpretar(json) }.getOrNull() ?: return
        _leituras.value = l
        _ultimaChegada.value = agora
    }

    fun ligado(agora: Long): Boolean = agora - _ultimaChegada.value < SEM_SINAL_MS

    fun interpretar(json: String): Leituras {
        val o = JSONObject(json)
        return Leituras(
            momento = o.optLong("t", 0L),
            manifold = o.optJSONObject("manifold")?.let { m ->
                Manifold(
                    conectado = m.optBoolean("conectado", false),
                    nome = m.texto("nome"),
                    fluido = m.texto("fluido"),
                    pBaixa = m.numero("pBaixa"),
                    pAlta = m.numero("pAlta"),
                    tBaixa = m.numero("tBaixa"),
                    tAlta = m.numero("tAlta"),
                    satBaixa = m.numero("satBaixa"),
                    satAlta = m.numero("satAlta"),
                    superaquecimento = m.numero("sa"),
                    subresfriamento = m.numero("sr"),
                    bateria = m.numero("bateria")?.toInt(),
                )
            },
            vacuometro = o.optJSONObject("vacuometro")?.let { v ->
                Vacuometro(
                    conectado = v.optBoolean("conectado", false),
                    micron = v.numero("micron"),
                    bateria = v.numero("bateria")?.toInt(),
                )
            },
        )
    }

    private fun JSONObject.numero(chave: String): Double? =
        if (!has(chave) || isNull(chave)) null else optDouble(chave).takeUnless { it.isNaN() }

    private fun JSONObject.texto(chave: String): String? =
        if (!has(chave) || isNull(chave)) null else optString(chave).ifBlank { null }
}
