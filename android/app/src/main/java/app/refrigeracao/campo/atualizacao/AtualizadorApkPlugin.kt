package app.refrigeracao.campo.atualizacao

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import androidx.activity.result.ActivityResult
import androidx.annotation.Keep
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.IOException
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
        call.resolve(JSObject().put("apk", InstaladorApk(context).versaoInstalada()).put("nativo", nativo))
    }

    /** `numero`: o N do APK 0.1.N. Responde quando o Android recebe o arquivo; o fim chega pelo evento "instalacao". */
    @PluginMethod
    fun atualizar(call: PluginCall) {
        if ((call.getInt("numero") ?: 0) <= 0) {
            call.reject("numero_invalido")
            return
        }
        if (podeInstalar()) {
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
        if (podeInstalar()) comecar(call) else call.reject("sem_permissao")
    }

    /** Antes do Android 8 nao ha permissao por app: o proprio instalador avisa se fontes externas estao fechadas. */
    private fun podeInstalar() =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()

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
                    InstaladorApk(context).atualizar(numero, sha) { baixado, total ->
                        notifyListeners("progresso", JSObject().put("baixado", baixado).put("total", total))
                    }
                    call.resolve()
                } catch (e: InstaladorApk.Recusa) {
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

    private companion object {
        const val TAG = "AtualizadorApk"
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
