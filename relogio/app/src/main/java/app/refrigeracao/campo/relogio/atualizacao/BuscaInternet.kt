package app.refrigeracao.campo.relogio.atualizacao

import android.content.Context
import app.refrigeracao.campo.relogio.BuildConfig
import org.json.JSONArray
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Terceira via de atualização: o relógio procura sozinho, pela internet dele (4G ou Wi-Fi), a versão nova
 * publicada no GitHub (tag "relogio-N", N = versionCode) e baixa sem precisar do celular perto.
 * Depois segue igual à via do Bluetooth: confere pacote, versão e assinatura e pergunta "Atualizar?".
 */
object BuscaInternet {
    private const val ENDERECO = "https://api.github.com/repos/juliofernandesfreitas/refrigeracao/releases?per_page=30"
    /** Procura no máximo a cada 6 horas (cada consulta é pequena; o download só acontece se houver versão nova). */
    private const val INTERVALO_MS = 6 * 60 * 60 * 1000L
    private const val PREFS = "busca_internet"

    data class Versao(val codigo: Long, val url: String)

    @Volatile private var procurando = false

    /** Procura em segundo plano. [forcar] ignora o intervalo (botão "Procurar"). */
    fun procurar(ctx: Context, forcar: Boolean = false) {
        val app = ctx.applicationContext
        val prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val agora = System.currentTimeMillis()
        if (procurando) return
        if (!forcar && agora - prefs.getLong("ultima", 0L) < INTERVALO_MS) return
        if (Atualizador.estado.value is Atualizador.Estado.Recebendo || Atualizador.estado.value is Atualizador.Estado.Instalando) return
        procurando = true
        Thread {
            try {
                val nova = escolher(ler(ENDERECO), BuildConfig.VERSION_CODE.toLong())
                prefs.edit().putLong("ultima", agora).apply()
                if (nova == null) {
                    if (forcar) Atualizador.conferir(app)
                    return@Thread
                }
                // Já baixada antes e esperando o toque? Não baixa de novo.
                val pronta = Atualizador.estado.value as? Atualizador.Estado.Pronta
                if (pronta != null && pronta.versaoCodigo >= nova.codigo) return@Thread
                Atualizador.baixando()
                val tmp = Atualizador.arquivoTemporario(app)
                baixar(nova.url, tmp)
                Atualizador.arquivoChegou(app, tmp)
            } catch (e: Exception) {
                if (forcar) Atualizador.marcarErro("Sem internet no relógio para procurar a versão nova.")
                else if (Atualizador.estado.value is Atualizador.Estado.Recebendo) Atualizador.marcarErro("O download caiu. Tento de novo mais tarde.")
            } finally {
                procurando = false
            }
        }.start()
    }

    /** A versão publicada mais nova que a instalada (só versões finais, com APK). */
    fun escolher(json: String, instalada: Long): Versao? {
        val lista = JSONArray(json)
        var melhor: Versao? = null
        for (i in 0 until lista.length()) {
            val r = lista.getJSONObject(i)
            if (r.optBoolean("prerelease") || r.optBoolean("draft")) continue
            val codigo = Regex("^relogio-(\\d+)$").find(r.optString("tag_name"))?.groupValues?.get(1)?.toLongOrNull() ?: continue
            if (codigo <= instalada || (melhor != null && codigo <= melhor.codigo)) continue
            val assets = r.optJSONArray("assets") ?: continue
            for (j in 0 until assets.length()) {
                val a = assets.getJSONObject(j)
                val nome = a.optString("name")
                // O mostrador vem na mesma Release, em outro APK: não é o app.
                if (nome.endsWith(".apk") && !nome.contains("Mostrador", ignoreCase = true)) {
                    melhor = Versao(codigo, a.optString("browser_download_url")); break
                }
            }
        }
        return melhor
    }

    private fun abrir(url: String): HttpURLConnection =
        (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 20_000
            readTimeout = 60_000
            instanceFollowRedirects = true
            setRequestProperty("User-Agent", "Refrigeracao-Relogio")
        }

    private fun ler(url: String): String {
        val c = abrir(url)
        c.setRequestProperty("Accept", "application/vnd.github+json")
        try {
            if (c.responseCode != 200) throw Exception("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally { c.disconnect() }
    }

    private fun baixar(url: String, destino: File) {
        destino.delete()
        val c = abrir(url)
        try {
            if (c.responseCode != 200) throw Exception("HTTP ${c.responseCode}")
            c.inputStream.use { entrada -> destino.outputStream().use { entrada.copyTo(it, 64 * 1024) } }
        } catch (e: Exception) {
            destino.delete()
            throw e
        } finally { c.disconnect() }
    }
}
