package br.app.visualizador.core

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest

/** Manifesto do conteúdo salvo para a obra: caminho, tamanho e SHA-256 de cada arquivo. */
object Manifesto {
    data class Item(val caminho: String, val tamanho: Long, val sha256: String)

    data class Verificacao(val ok: Boolean, val faltando: List<String>, val divergentes: List<String>, val conferidos: Int) {
        val resumo: String get() = when {
            ok -> "$conferidos arquivo(s) conferido(s)"
            else -> buildString {
                if (faltando.isNotEmpty()) append("Faltando: ${faltando.joinToString()}. ")
                if (divergentes.isNotEmpty()) append("Alterados ou corrompidos: ${divergentes.joinToString()}.")
            }.trim()
        }
    }

    fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { inp ->
            val buf = ByteArray(1 shl 20)
            while (true) {
                val n = inp.read(buf)
                if (n < 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { "%02x".format(it) }
    }

    fun listarArquivos(raiz: File): List<File> =
        raiz.walkTopDown().filter { it.isFile }.sortedBy { it.path }.toList()

    fun relativo(raiz: File, f: File): String = raiz.toPath().relativize(f.toPath()).toString().replace('\\', '/')

    fun gerar(raiz: File, progresso: (Int, Int) -> Unit = { _, _ -> }): List<Item> {
        val arquivos = listarArquivos(raiz)
        return arquivos.mapIndexed { i, f ->
            progresso(i + 1, arquivos.size)
            Item(relativo(raiz, f), f.length(), sha256(f))
        }
    }

    fun paraJson(itens: List<Item>): String {
        val arr = JSONArray()
        for (it in itens) arr.put(JSONObject().put("caminho", it.caminho).put("tamanho", it.tamanho).put("sha256", it.sha256))
        return JSONObject().put("versao", 1).put("itens", arr).toString(2)
    }

    fun deJson(json: String): List<Item> {
        val arr = JSONObject(json).getJSONArray("itens")
        return (0 until arr.length()).map {
            val o = arr.getJSONObject(it)
            Item(o.getString("caminho"), o.getLong("tamanho"), o.getString("sha256"))
        }
    }

    /** [completo] = relê todo o conteúdo e confere o SHA-256; senão confere só presença e tamanho. */
    fun verificar(raiz: File, itens: List<Item>, completo: Boolean): Verificacao {
        val faltando = mutableListOf<String>()
        val divergentes = mutableListOf<String>()
        for (it in itens) {
            val f = File(raiz, it.caminho)
            when {
                !f.isFile -> faltando += it.caminho
                f.length() != it.tamanho -> divergentes += it.caminho
                completo && sha256(f) != it.sha256 -> divergentes += it.caminho
            }
        }
        return Verificacao(faltando.isEmpty() && divergentes.isEmpty() && itens.isNotEmpty(), faltando, divergentes, itens.size)
    }
}
