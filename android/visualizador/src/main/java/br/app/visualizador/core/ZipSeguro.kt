package br.app.visualizador.core

import java.io.File
import java.io.IOException
import java.nio.charset.Charset
import java.util.zip.ZipEntry
import java.util.zip.ZipFile

/**
 * Extração de ZIP com proteção contra caminhos maliciosos (zip slip), ZIPs-bomba
 * e nomes com acentos gravados no padrão antigo do Windows (CP850/CP437).
 */
object ZipSeguro {
    class Resultado(val arquivos: List<String>, val ignorados: List<String>, val charset: String)

    class ZipGrandeDemais(val necessario: Long) : IOException("Conteúdo descompactado ocupa $necessario bytes")

    private val IGNORAR = listOf("__MACOSX/", ".DS_Store", "Thumbs.db", "desktop.ini")

    private fun candidatos(): List<Charset> = listOf("UTF-8", "IBM850", "IBM437", "ISO-8859-1")
        .mapNotNull { runCatching { Charset.forName(it) }.getOrNull() }

    /** Abre o ZIP com o primeiro charset que decodifica todos os nomes. */
    fun abrir(zip: File): Pair<ZipFile, Charset> {
        var ultimo: Exception? = null
        for (cs in candidatos()) {
            val zf = try { ZipFile(zip, cs) } catch (e: Exception) { ultimo = e; continue }
            try {
                val e = zf.entries()
                while (e.hasMoreElements()) e.nextElement().name
                return zf to cs
            } catch (e: IllegalArgumentException) {
                ultimo = e
                zf.close()
            }
        }
        throw IOException("Não foi possível ler os nomes do ZIP", ultimo)
    }

    private fun ignorar(nome: String) = IGNORAR.any { nome.startsWith(it) || nome.endsWith("/$it") || nome == it }

    /** Soma dos tamanhos descompactados declarados (para conferir espaço antes de extrair). */
    fun tamanhoDescompactado(zip: File): Long {
        val (zf, _) = abrir(zip)
        zf.use {
            var total = 0L
            for (e in it.entries()) if (!e.isDirectory && !ignorar(e.name)) total += maxOf(e.size, 0L)
            return total
        }
    }

    /**
     * Extrai para [destino]. [limiteBytes] protege contra ZIP-bomba e falta de espaço:
     * a extração para se o volume real passar do limite.
     */
    fun extrair(zip: File, destino: File, limiteBytes: Long): Resultado {
        val raiz = destino.canonicalFile
        raiz.mkdirs()
        val (zf, cs) = abrir(zip)
        val extraidos = mutableListOf<String>()
        val ignorados = mutableListOf<String>()
        var total = 0L
        zf.use {
            for (e: ZipEntry in it.entries()) {
                val nome = e.name.replace('\\', '/')
                if (ignorar(nome)) { ignorados += nome; continue }
                val alvo = File(raiz, nome).canonicalFile
                if (!alvo.path.startsWith(raiz.path + File.separator)) { ignorados += nome; continue }
                if (e.isDirectory) { alvo.mkdirs(); continue }
                alvo.parentFile?.mkdirs()
                it.getInputStream(e).use { inp ->
                    alvo.outputStream().use { out ->
                        val buf = ByteArray(256 * 1024)
                        while (true) {
                            val n = inp.read(buf)
                            if (n < 0) break
                            total += n
                            if (total > limiteBytes) throw ZipGrandeDemais(total)
                            out.write(buf, 0, n)
                        }
                    }
                }
                extraidos += raiz.toPath().relativize(alvo.toPath()).toString().replace('\\', '/')
            }
        }
        return Resultado(extraidos, ignorados, cs.name())
    }
}
