package br.app.visualizador.core

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Leitura mínima do glTF para descobrir arquivos externos (.bin, texturas) antes de abrir o modelo. */
object Gltf {
    data class Referencia(val uri: String, val tipo: String)

    class GlbInvalido(msg: String) : Exception(msg)

    /** Extrai o bloco JSON de um GLB (glTF 2.0 binário). */
    fun jsonDoGlb(arquivo: File): String {
        RandomAccessFile(arquivo, "r").use { raf ->
            if (raf.length() < 20) throw GlbInvalido("Arquivo GLB muito pequeno")
            val cab = ByteArray(20)
            raf.readFully(cab)
            val bb = ByteBuffer.wrap(cab).order(ByteOrder.LITTLE_ENDIAN)
            val magic = bb.int
            if (magic != 0x46546C67) throw GlbInvalido("Assinatura glTF ausente")
            val versao = bb.int
            if (versao != 2) throw GlbInvalido("GLB versão $versao (só a versão 2 é suportada)")
            val total = bb.int.toLong() and 0xFFFFFFFFL
            if (total > raf.length()) throw GlbInvalido("GLB incompleto: esperado $total bytes, há ${raf.length()}")
            val tamJson = bb.int.toLong() and 0xFFFFFFFFL
            val tipo = bb.int
            if (tipo != 0x4E4F534A) throw GlbInvalido("Primeiro bloco do GLB não é JSON")
            if (tamJson > 256L * 1024 * 1024 || 20 + tamJson > raf.length()) throw GlbInvalido("Bloco JSON inválido")
            val json = ByteArray(tamJson.toInt())
            raf.readFully(json)
            return String(json, Charsets.UTF_8)
        }
    }

    /** URIs externas usadas em buffers e imagens. Ignora dados embutidos (data:). */
    fun referenciasExternas(json: String): List<Referencia> {
        val raiz = JSONObject(json)
        val refs = mutableListOf<Referencia>()
        fun coletar(chave: String, tipo: String) {
            val arr = raiz.optJSONArray(chave) ?: return
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val uri = o.optString("uri", "")
                if (uri.isEmpty() || uri.startsWith("data:", ignoreCase = true)) continue
                refs += Referencia(decodificarUri(uri), tipo)
            }
        }
        coletar("buffers", "geometria")
        coletar("images", "textura")
        return refs.distinctBy { it.uri }
    }

    /** Referências do arquivo de modelo (GLB ou glTF). */
    fun referenciasDoArquivo(arquivo: File): List<Referencia> {
        val json = if (Formatos.extensao(arquivo.name) == "glb") jsonDoGlb(arquivo) else arquivo.readText(Charsets.UTF_8)
        return referenciasExternas(json)
    }

    /**
     * Resolve a URI relativa à pasta do modelo, sem permitir sair da raiz do projeto.
     * Retorna null quando a URI aponta para fora (ex.: "../../etc") ou é absoluta/remota.
     */
    fun resolver(raizProjeto: File, arquivoModelo: File, uri: String): File? {
        if (uri.contains("://") || uri.startsWith("/")) return null
        val alvo = File(arquivoModelo.parentFile, uri).canonicalFile
        val raiz = raizProjeto.canonicalFile
        return if (alvo.path == raiz.path || alvo.path.startsWith(raiz.path + File.separator)) alvo else null
    }

    /** Decodificação de percent-encoding de URI (não trata '+' como espaço, ao contrário do URLDecoder). */
    fun decodificarUri(s: String): String {
        if (!s.contains('%')) return s
        val out = ByteArrayOutputStream()
        var i = 0
        while (i < s.length) {
            val c = s[i]
            if (c == '%' && i + 2 < s.length) {
                val hex = s.substring(i + 1, i + 3)
                val v = hex.toIntOrNull(16)
                if (v != null) { out.write(v); i += 3; continue }
            }
            out.write(c.toString().toByteArray(Charsets.UTF_8))
            i++
        }
        return String(out.toByteArray(), Charsets.UTF_8)
    }
}
