package app.refrigeracao.campo.atualizacao

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import androidx.activity.result.ActivityResult
import androidx.annotation.Keep
import androidx.core.content.pm.PackageInfoCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

/** Regras do atualizador que nao dependem do Android. */
object RegrasApk {
    private const val BASE = "https://github.com/juliofernandesfreitas/refrigeracao/releases/download"
    private val SHA256 = Regex("[0-9a-f]{64}")

    /** O endereco sai do numero: a parte web nunca manda um endereco, entao nao da para apontar outro arquivo. */
    fun endereco(numero: Int): String = "$BASE/apk-$numero/Refrigeracao-0.1.$numero.apk"

    fun sha256Valido(s: String?): String? = s?.lowercase()?.takeIf { SHA256.matches(it) }

    /** Por que o arquivo baixado nao serve; nulo = serve. A assinatura quem confere e o proprio Android. */
    fun recusa(pacote: String?, codigo: Long, esperado: Int, meuPacote: String, meuCodigo: Long): String? = when {
        pacote == null -> "arquivo_invalido"
        pacote != meuPacote -> "outro_app"
        codigo != esperado.toLong() -> "outra_versao"
        codigo <= meuCodigo -> "ja_instalado"
        else -> null
    }

    fun motivoDaFalha(status: Int): String = when (status) {
        PackageInstaller.STATUS_FAILURE_ABORTED -> "cancelado"
        PackageInstaller.STATUS_FAILURE_BLOCKED -> "bloqueado"
        PackageInstaller.STATUS_FAILURE_CONFLICT -> "conflito"
        PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> "incompativel"
        PackageInstaller.STATUS_FAILURE_INVALID -> "arquivo_invalido"
        PackageInstaller.STATUS_FAILURE_STORAGE -> "sem_espaco"
        else -> "instalador_falhou"
    }
}

/**
 * Atualizacao do APK pelo proprio app: baixa o APK oficial publicado no GitHub, confere e entrega ao instalador do
 * Android. So comeca com o toque da pessoa. O Android recusa um APK com outra assinatura.
 */
@Keep
@CapacitorPlugin(name = "AtualizadorApk")
class AtualizadorApkPlugin : Plugin() {
    private val fila = Executors.newSingleThreadExecutor { r -> Thread(r, "AtualizadorApk").apply { isDaemon = true } }
    private val ocupado = AtomicBoolean(false)

    override fun load() {
        RespostaInstalador.ouvinte = ::aoResponder
    }

    override fun handleOnDestroy() {
        RespostaInstalador.ouvinte = null
        fila.shutdown()
        super.handleOnDestroy()
    }

    /** O APK instalado e a impressao da parte nativa dele (gravada na montagem em versao.json). */
    @PluginMethod
    fun info(call: PluginCall) {
        val nativo = try {
            context.assets.open("public/versao.json").bufferedReader().use { JSONObject(it.readText()).optString("nativo") }
        } catch (e: Exception) {
            ""
        }
        call.resolve(JSObject().put("apk", meuPacote().let(PackageInfoCompat::getLongVersionCode)).put("nativo", nativo))
    }

    /** `numero`: o N do APK 0.1.N. Responde quando o Android recebe o arquivo; o fim chega pelo evento "instalacao". */
    @PluginMethod
    fun atualizar(call: PluginCall) {
        if ((call.getInt("numero") ?: 0) <= 0) {
            call.reject("numero_invalido")
            return
        }
        if (context.packageManager.canRequestPackageInstalls()) {
            comecar(call)
            return
        }
        try {
            startActivityForResult(
                call, Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}")), "aoVoltarDaPermissao"
            )
        } catch (e: Exception) {
            Log.w(TAG, "Tela da permissao indisponivel", e)
            call.reject("sem_permissao")
        }
    }

    @ActivityCallback
    private fun aoVoltarDaPermissao(call: PluginCall?, @Suppress("UNUSED_PARAMETER") resultado: ActivityResult) {
        if (call == null) return
        if (context.packageManager.canRequestPackageInstalls()) comecar(call) else call.reject("sem_permissao")
    }

    private fun comecar(call: PluginCall) {
        val numero = call.getInt("numero") ?: 0
        val sha = RegrasApk.sha256Valido(call.getString("sha256"))
        if (!ocupado.compareAndSet(false, true)) {
            call.reject("em_andamento")
            return
        }
        try {
            fila.execute {
                try {
                    val arquivo = baixar(numero, sha)
                    conferir(arquivo, numero)
                    instalar(arquivo)
                    call.resolve()
                } catch (e: Recusa) {
                    ocupado.set(false)
                    call.reject(e.motivo)
                } catch (e: IOException) {
                    Log.w(TAG, "Falha ao baixar ou gravar o APK", e)
                    ocupado.set(false)
                    call.reject(if (context.cacheDir.usableSpace < ESPACO_MINIMO) "sem_espaco" else "sem_internet")
                } catch (t: Throwable) {
                    Log.e(TAG, "Falha ao instalar o APK", t)
                    ocupado.set(false)
                    call.reject("instalador_falhou")
                }
            }
        } catch (t: Throwable) {
            ocupado.set(false)
            call.reject("instalador_falhou")
        }
    }

    private class Recusa(val motivo: String) : Exception(motivo)

    private fun baixar(numero: Int, sha: String?): File {
        val pasta = File(context.cacheDir, "apk").apply { mkdirs() }
        val destino = File(pasta, "$numero.apk")
        pasta.listFiles()?.filter { it != destino }?.forEach { it.delete() }
        // Ja baixado e conferido antes (a pessoa cancelou a confirmacao): nao gasta internet de novo.
        if (sha != null && destino.exists() && resumo(destino) == sha) return destino

        val conexao = URL(RegrasApk.endereco(numero)).openConnection() as HttpURLConnection
        conexao.connectTimeout = ESPERA_MS
        conexao.readTimeout = ESPERA_MS
        val digest = MessageDigest.getInstance("SHA-256")
        try {
            if (conexao.responseCode != HttpURLConnection.HTTP_OK) throw Recusa("nao_publicado")
            val total = conexao.contentLengthLong
            var lido = 0L
            var avisado = 0L
            conexao.inputStream.use { entrada ->
                destino.outputStream().use { saida ->
                    val bloco = ByteArray(BLOCO)
                    while (true) {
                        val n = entrada.read(bloco)
                        if (n < 0) break
                        saida.write(bloco, 0, n)
                        digest.update(bloco, 0, n)
                        lido += n
                        if (lido - avisado >= AVISO_BYTES) {
                            avisado = lido
                            notifyListeners("progresso", JSObject().put("baixado", lido).put("total", total))
                        }
                    }
                }
            }
            if (total > 0 && lido != total) throw IOException("download incompleto: $lido de $total")
        } finally {
            conexao.disconnect()
        }
        if (sha != null && hex(digest.digest()) != sha) {
            destino.delete()
            throw Recusa("arquivo_invalido")
        }
        return destino
    }

    @Suppress("DEPRECATION")
    private fun conferir(arquivo: File, numero: Int) {
        val info: PackageInfo? = context.packageManager.getPackageArchiveInfo(arquivo.absolutePath, 0)
        val motivo = RegrasApk.recusa(
            info?.packageName, info?.let(PackageInfoCompat::getLongVersionCode) ?: 0L, numero,
            context.packageName, PackageInfoCompat.getLongVersionCode(meuPacote())
        ) ?: return
        arquivo.delete()
        throw Recusa(motivo)
    }

    private fun instalar(arquivo: File) {
        val instalador = context.packageManager.packageInstaller
        instalador.mySessions.forEach { s -> runCatching { instalador.abandonSession(s.sessionId) } }  // restos de tentativas
        val pedido = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName)
            setSize(arquivo.length())
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            }
        }
        val id = instalador.createSession(pedido)
        instalador.openSession(id).use { sessao ->
            try {
                sessao.openWrite("app", 0, arquivo.length()).use { saida ->
                    arquivo.inputStream().use { it.copyTo(saida, BLOCO) }
                    sessao.fsync(saida)
                }
                // O instalador preenche a resposta no Intent: precisa ser mutavel; o destino e explicito.
                val mutavel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
                val resposta = PendingIntent.getBroadcast(
                    context, id, Intent(context, RespostaInstalador::class.java), PendingIntent.FLAG_UPDATE_CURRENT or mutavel
                )
                sessao.commit(resposta.intentSender)
            } catch (t: Throwable) {
                sessao.abandon()
                throw t
            }
        }
    }

    private fun aoResponder(intent: Intent) {
        val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            @Suppress("DEPRECATION")
            val confirmar = intent.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
            try {
                activity.startActivity(confirmar!!)
                notifyListeners("instalacao", JSObject().put("fase", "confirmar"))
                return
            } catch (t: Throwable) {
                Log.e(TAG, "Confirmacao do Android indisponivel", t)
            }
        }
        ocupado.set(false)
        // Com sucesso o Android encerra o app para trocar; o aviso so chega se ele continuar vivo.
        val ok = status == PackageInstaller.STATUS_SUCCESS
        Log.i(TAG, "Resposta do instalador: $status ${intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)}")
        notifyListeners("instalacao", JSObject().put("fase", if (ok) "pronta" else "falhou")
            .put("motivo", if (ok) "" else RegrasApk.motivoDaFalha(status)))
    }

    @Suppress("DEPRECATION")
    private fun meuPacote(): PackageInfo = context.packageManager.getPackageInfo(context.packageName, 0)

    private fun resumo(f: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { e ->
            val bloco = ByteArray(BLOCO)
            while (true) {
                val n = e.read(bloco)
                if (n < 0) break
                digest.update(bloco, 0, n)
            }
        }
        return hex(digest.digest())
    }

    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }

    private companion object {
        const val TAG = "AtualizadorApk"
        const val ESPERA_MS = 20_000
        const val BLOCO = 64 * 1024
        const val AVISO_BYTES = 1024 * 1024L
        const val ESPACO_MINIMO = 20L * 1024 * 1024
    }
}

/** Recebe a resposta do instalador (declarado no manifesto, fechado a outros apps). */
class RespostaInstalador : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        ouvinte?.invoke(intent)
    }

    companion object {
        @Volatile
        var ouvinte: ((Intent) -> Unit)? = null
    }
}
