package app.refrigeracao.campo.relogio.atualizacao

import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings

/** Instala o APK recebido usando o instalador do próprio Android (sem Play Store). */
object Instalador {

    /** Comando para liberar a instalação pelo PC, quando o relógio não tem a tela dessa permissão. */
    const val COMANDO_LIBERAR = "adb shell appops set app.refrigeracao.campo REQUEST_INSTALL_PACKAGES allow"

    /** O relógio já deixa este app instalar atualizações? */
    fun liberado(ctx: Context): Boolean = ctx.packageManager.canRequestPackageInstalls()

    /** Tenta abrir a tela do sistema "instalar apps desconhecidos". Devolve false se o relógio não tiver essa tela. */
    fun abrirLiberacao(ctx: Context): Boolean = try {
        ctx.startActivity(
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${ctx.packageName}"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        true
    } catch (_: ActivityNotFoundException) {
        false
    }

    fun instalar(ctx: Context) {
        val arq = Atualizador.arquivoPronto(ctx)
        if (!arq.exists()) {
            Atualizador.marcarErro("O arquivo da atualização sumiu. O celular manda de novo.")
            return
        }
        Atualizador.marcarInstalando()
        try {
            val instalador = ctx.packageManager.packageInstaller
            val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
                setAppPackageName(ctx.packageName)
                setSize(arq.length())
                if (Build.VERSION.SDK_INT >= 31) {
                    // Quando o próprio app se atualiza, o Android pode dispensar a confirmação.
                    setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
                }
            }
            val id = instalador.createSession(params)
            instalador.openSession(id).use { sessao ->
                sessao.openWrite("relogio.apk", 0, arq.length()).use { saida ->
                    arq.inputStream().use { it.copyTo(saida) }
                    sessao.fsync(saida)
                }
                val retorno = PendingIntent.getBroadcast(
                    ctx, id, Intent(ctx, ResultadoInstalacao::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE,
                )
                sessao.commit(retorno.intentSender)
            }
        } catch (e: Exception) {
            Atualizador.marcarErro("Não deu para instalar: ${e.message}")
        }
    }
}

/** Resposta do instalador do Android: pede confirmação, deu certo ou falhou. */
class ResultadoInstalacao : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        when (val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val confirmar: Intent? = if (Build.VERSION.SDK_INT >= 33) {
                    intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
                } else {
                    intent.getParcelableExtra(Intent.EXTRA_INTENT)
                }
                if (confirmar != null) {
                    ctx.startActivity(confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } else {
                    Atualizador.marcarErro("O relógio não abriu a confirmação.")
                }
            }
            PackageInstaller.STATUS_SUCCESS -> Atualizador.limpar(ctx)
            else -> {
                val msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "código $status"
                Atualizador.marcarErro("Instalação recusada: $msg")
            }
        }
    }
}
