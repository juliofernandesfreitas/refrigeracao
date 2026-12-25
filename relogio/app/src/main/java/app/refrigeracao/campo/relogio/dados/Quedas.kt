package app.refrigeracao.campo.relogio.dados

import app.refrigeracao.campo.relogio.monitor.Armazem
import org.json.JSONArray
import org.json.JSONObject

/**
 * Anota cada queda de sinal entre o celular e o relógio, para descobrir a causa. A queda é percebida quando o sinal
 * volta; fica guardada até o celular confirmar que recebeu. Só conta com instrumento ligado ou teste rodando na última
 * notícia: sem isso o celular manda mais devagar, ou o técnico simplesmente fechou o app.
 */
class Quedas(private val armazem: Armazem) {
    private var ultima = 0L
    private var interessa = false
    private var internet = false
    private var gravadaEm = 0L
    /** Depois de o app ser reaberto, a última hora gravada pode estar atrasada. */
    private var folga = GRAVAR_MS
    private var pendentes = JSONArray()
    private var mandouEm = 0L

    init {
        armazem.ler(CHAVE_ULTIMA)?.split('|')?.takeIf { it.size == 3 }?.let {
            ultima = it[0].toLongOrNull() ?: 0L; interessa = it[1] == "1"; internet = it[2] == "1"
        }
        armazem.ler(CHAVE_PENDENTES)?.let { pendentes = runCatching { JSONArray(it) }.getOrDefault(JSONArray()) }
    }

    fun chegou(l: Leituras, agora: Long) {
        val vao = agora - ultima
        val limite = (if (internet) Celular.SEM_SINAL_INTERNET_MS else Celular.SEM_SINAL_MS) + folga
        val antes = pendentes.length()
        var lista = (0 until antes).map { pendentes.getJSONObject(it) }
        if (ultima > 0L && interessa && vao > limite && vao <= DESLIGADO_MS) {
            lista = lista + JSONObject().put("id", "r-$ultima").put("caminho", if (internet) "internet" else "bluetooth").put("inicio", ultima).put("fim", agora)
        }
        if (l.quedasRecebidas.isNotEmpty()) lista = lista.filter { it.getString("id") !in l.quedasRecebidas }
        if (lista.size != antes) {
            pendentes = JSONArray(lista.takeLast(GUARDA))
            armazem.gravar(CHAVE_PENDENTES, pendentes.toString())
        }
        folga = 0L
        ultima = agora
        internet = l.internet
        val conta = l.manifold?.conectado == true || l.vacuometro?.conectado == true || l.alicate?.conectado == true || l.testes?.algumRodando == true
        // Gravar a cada segundo gastaria bateria à toa.
        if (conta != interessa || (conta && agora - gravadaEm !in 0 until GRAVAR_MS)) {
            gravadaEm = agora
            armazem.gravar(CHAVE_ULTIMA, "$agora|${if (conta) 1 else 0}|${if (internet) 1 else 0}")
        }
        interessa = conta
    }

    /** O que falta o celular confirmar (repete a cada 10 s), ou null. */
    fun paraMandar(agora: Long): String? {
        if (pendentes.length() == 0 || (mandouEm > 0L && agora - mandouEm in 0 until REPETIR_MS)) return null
        mandouEm = agora
        return JSONObject().put("quedas", pendentes).toString()
    }

    private companion object {
        const val CHAVE_ULTIMA = "quedas.ultima"
        const val CHAVE_PENDENTES = "quedas.pendentes"
        const val GRAVAR_MS = 10_000L
        const val REPETIR_MS = 10_000L
        /** Mais que isto é aparelho desligado ou app fechado, não queda. */
        const val DESLIGADO_MS = 2 * 3_600_000L
        const val GUARDA = 50
    }
}
