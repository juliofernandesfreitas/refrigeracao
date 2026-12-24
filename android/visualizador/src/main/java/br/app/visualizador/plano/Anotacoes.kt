package br.app.visualizador.plano

import br.app.visualizador.core.Medida
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

class Traco(val cor: Int, val largura: Float, val pontos: FloatArray)
class LinhaMedida(val x1: Float, val y1: Float, val x2: Float, val y2: Float) {
    val comprimento: Double get() = Medida.distancia(x1.toDouble(), y1.toDouble(), x2.toDouble(), y2.toDouble())
}
class FotoPonto(val x: Float, val y: Float, val arquivo: String, val criadaEm: Long)

class PaginaAnotada {
    val tracos = mutableListOf<Traco>()
    val medidas = mutableListOf<LinhaMedida>()
    val fotos = mutableListOf<FotoPonto>()
    var calibracao: Medida.Calibracao? = null
    /** Ordem de criação, para "Desfazer". */
    val historico = mutableListOf<Any>()

    fun adicionar(item: Any) {
        when (item) {
            is Traco -> tracos += item
            is LinhaMedida -> medidas += item
            is FotoPonto -> fotos += item
        }
        historico += item
    }

    fun desfazer(): Any? {
        val ultimo = historico.removeLastOrNull() ?: return null
        tracos.remove(ultimo); medidas.remove(ultimo); fotos.remove(ultimo)
        return ultimo
    }

    /** Tira a última linha de medida, sem mexer em marcações e fotos. */
    fun desfazerMedida(): Boolean {
        val ultima = medidas.removeLastOrNull() ?: return false
        historico.remove(ultima)
        return true
    }

    val vazia get() = tracos.isEmpty() && medidas.isEmpty() && fotos.isEmpty() && calibracao == null
}

/** Anotações de um arquivo (marcações, medidas, fotos e calibração), por folha. Salvas em JSON dentro do projeto. */
class Anotacoes(private val arquivo: File) {
    val paginas = mutableMapOf<Int, PaginaAnotada>()

    fun pagina(i: Int) = paginas.getOrPut(i) { PaginaAnotada() }

    fun carregar() {
        if (!arquivo.isFile) return
        runCatching {
            val raiz = JSONObject(arquivo.readText())
            val ps = raiz.getJSONObject("paginas")
            for (k in ps.keys()) {
                val o = ps.getJSONObject(k)
                val p = pagina(k.toInt())
                o.optJSONObject("calibracao")?.let {
                    p.calibracao = Medida.Calibracao(it.getDouble("metrosPorUnidade"),
                        Medida.Metodo.valueOf(it.getString("metodo")), it.optString("descricao"))
                }
                // a ordem salva é a ordem do histórico
                val itens = o.optJSONArray("itens") ?: JSONArray()
                for (j in 0 until itens.length()) {
                    val it = itens.getJSONObject(j)
                    when (it.getString("tipo")) {
                        "traco" -> {
                            val arr = it.getJSONArray("pontos")
                            p.adicionar(Traco(it.getInt("cor"), it.getDouble("largura").toFloat(),
                                FloatArray(arr.length()) { n -> arr.getDouble(n).toFloat() }))
                        }
                        "medida" -> p.adicionar(LinhaMedida(it.getDouble("x1").toFloat(), it.getDouble("y1").toFloat(),
                            it.getDouble("x2").toFloat(), it.getDouble("y2").toFloat()))
                        "foto" -> p.adicionar(FotoPonto(it.getDouble("x").toFloat(), it.getDouble("y").toFloat(),
                            it.getString("arquivo"), it.optLong("criadaEm")))
                    }
                }
            }
        }
    }

    fun salvar() {
        val ps = JSONObject()
        for ((i, p) in paginas) {
            if (p.vazia) continue
            val itens = JSONArray()
            for (item in p.historico) itens.put(when (item) {
                is Traco -> JSONObject().put("tipo", "traco").put("cor", item.cor).put("largura", item.largura.toDouble())
                    .put("pontos", JSONArray().apply { item.pontos.forEach { put(it.toDouble()) } })
                is LinhaMedida -> JSONObject().put("tipo", "medida").put("x1", item.x1.toDouble()).put("y1", item.y1.toDouble())
                    .put("x2", item.x2.toDouble()).put("y2", item.y2.toDouble())
                is FotoPonto -> JSONObject().put("tipo", "foto").put("x", item.x.toDouble()).put("y", item.y.toDouble())
                    .put("arquivo", item.arquivo).put("criadaEm", item.criadaEm)
                else -> continue
            })
            val o = JSONObject().put("itens", itens)
            p.calibracao?.let { o.put("calibracao", JSONObject().put("metrosPorUnidade", it.metrosPorUnidade)
                .put("metodo", it.metodo.name).put("descricao", it.descricao)) }
            ps.put(i.toString(), o)
        }
        arquivo.parentFile?.mkdirs()
        val tmp = File(arquivo.path + ".tmp")
        tmp.writeText(JSONObject().put("versao", 1).put("paginas", ps).toString())
        if (!tmp.renameTo(arquivo)) { arquivo.writeText(tmp.readText()); tmp.delete() }
    }
}
