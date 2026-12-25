package app.refrigeracao.campo.relogio.dados

import app.refrigeracao.campo.relogio.monitor.Ajustes
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.Nivel
import org.json.JSONObject

/** Situação de um teste que roda no celular. */
data class SituacaoCelular(
    val estado: EstadoTeste,
    val inicio: Long?,
    val decorridoMs: Long,
    val inicial: Double?,
    val atual: Double?,
    /** O celular está sem a leitura do instrumento agora. */
    val semLeitura: Boolean,
    /** Tempo total sem leitura no teste. */
    val falhaMs: Long,
    /** De onde vem a pressão do teste (celular antigo não manda). */
    val canal: Canal? = null,
) {
    companion object {
        fun ler(o: JSONObject) = SituacaoCelular(
            estado = when (val e = o.getString("estado")) {
                "pronto" -> EstadoTeste.Pronto
                "rodando" -> EstadoTeste.Rodando
                "pausado" -> EstadoTeste.Pausado
                "aprovado" -> EstadoTeste.Aprovado
                "reprovado" -> EstadoTeste.Reprovado
                "inconclusivo" -> EstadoTeste.Inconclusivo
                else -> error("estado desconhecido: $e")
            },
            inicio = if (o.isNull("inicio")) null else o.getLong("inicio"),
            decorridoMs = o.getLong("decorridoMs"),
            inicial = o.numero("inicial"),
            atual = o.numero("atual"),
            semLeitura = o.optBoolean("semLeitura", false),
            falhaMs = o.optLong("falhaMs", 0L),
            canal = when (o.optString("canal")) { "hp" -> Canal.HP; "lp" -> Canal.LP; else -> null },
        )
    }
}

/** Os ajustes dos testes e dos alertas, como vão no comando e voltam no pacote. */
data class AjustesCelular(
    val alertasAtivos: Boolean,
    val hpMax: Double, val lpMin: Double, val shMin: Double, val shMax: Double, val scMin: Double, val scMax: Double,
    val estanqLimite: Double, val estanqDuracaoMin: Int, val estanqLado: String,
    val vacuoMeta: Double, val vacuoRegressivo: Boolean, val vacuoDuracaoMin: Int,
) {
    fun json(): JSONObject = JSONObject()
        .put("alertasAtivos", alertasAtivos)
        .put("hpMax", hpMax).put("lpMin", lpMin).put("shMin", shMin).put("shMax", shMax).put("scMin", scMin).put("scMax", scMax)
        .put("estanqLimite", estanqLimite).put("estanqDuracaoMin", estanqDuracaoMin).put("estanqLado", estanqLado)
        .put("vacuoMeta", vacuoMeta).put("vacuoRegressivo", vacuoRegressivo).put("vacuoDuracaoMin", vacuoDuracaoMin)

    companion object {
        fun de(a: Ajustes) = AjustesCelular(
            a.alertasAtivos, a.limiteHpMax, a.limiteLpMin, a.limiteShMin, a.limiteShMax, a.limiteScMin, a.limiteScMax,
            a.estanqLimite, a.estanqDuracaoMin, a.estanqLado, a.vacuoMeta, a.vacuoModo == "REGRESSIVO", a.vacuoDuracaoMin,
        )

        fun ler(o: JSONObject) = AjustesCelular(
            o.getBoolean("alertasAtivos"),
            o.getDouble("hpMax"), o.getDouble("lpMin"), o.getDouble("shMin"), o.getDouble("shMax"), o.getDouble("scMin"), o.getDouble("scMax"),
            o.getDouble("estanqLimite"), o.getInt("estanqDuracaoMin"), o.getString("estanqLado"),
            o.getDouble("vacuoMeta"), o.getBoolean("vacuoRegressivo"), o.getInt("vacuoDuracaoMin"),
        )
    }
}

data class RespostaComando(val id: String, val ok: Boolean, val motivo: String?)

/** O campo "testes" do pacote: tudo o que o celular decide e o relógio só mostra (relogio/PROTOCOLO.md). */
data class TestesCelular(
    val estanqueidade: SituacaoCelular,
    val vacuo: SituacaoCelular,
    val ajustes: AjustesCelular,
    /** O mais novo primeiro. */
    val eventos: List<Evento>,
    val ultimoComando: RespostaComando?,
) {
    val algumRodando: Boolean get() = estanqueidade.estado == EstadoTeste.Rodando || vacuo.estado == EstadoTeste.Rodando

    companion object {
        /** Lança erro se faltar algo: quem chama trata como pacote sem testes. */
        fun ler(o: JSONObject): TestesCelular {
            val ev = o.getJSONArray("eventos")
            return TestesCelular(
                SituacaoCelular.ler(o.getJSONObject("estanqueidade")),
                SituacaoCelular.ler(o.getJSONObject("vacuo")),
                AjustesCelular.ler(o.getJSONObject("ajustes")),
                List(ev.length()) { i ->
                    val e = ev.getJSONObject(i)
                    Evento(
                        e.getString("chave"), Nivel.valueOf(e.getString("nivel")), e.getString("titulo"), e.getString("detalhe"),
                        e.getLong("momento"), e.texto("valor"), e.texto("limite"), e.getString("id"),
                    )
                },
                o.optJSONObject("ultimoComando")?.let { RespostaComando(it.getString("id"), it.getBoolean("ok"), it.texto("motivo")) },
            )
        }
    }
}

internal fun JSONObject.numero(chave: String): Double? =
    if (!has(chave) || isNull(chave)) null else optDouble(chave).takeUnless { it.isNaN() }

internal fun JSONObject.texto(chave: String): String? =
    if (!has(chave) || isNull(chave)) null else optString(chave).ifBlank { null }
