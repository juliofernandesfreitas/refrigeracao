package app.refrigeracao.campo.relogio.atualizacao

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import app.refrigeracao.campo.relogio.R
import com.google.android.gms.wearable.ChannelClient
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.io.File

/**
 * Atualização do app do relógio sem Play Store:
 * 1. o celular abre o canal "/refrigeracao/apk" e manda o APK novo pelo Bluetooth;
 * 2. o relógio grava o arquivo e confere: mesmo pacote, versão maior e mesma assinatura;
 * 3. aparece um aviso "Atualizar?"; um toque instala (ver [Instalador]).
 * O relógio também baixa sozinho pela internet dele ([BuscaInternet]) e cai no mesmo passo 2.
 * A outra via (depuração sem fio, feita pelo celular) não passa por aqui.
 */
object Atualizador {

    sealed interface Estado {
        data object Nenhuma : Estado
        data object Recebendo : Estado
        data class Pronta(val versaoNome: String, val versaoCodigo: Long) : Estado
        data object Instalando : Estado
        data class Erro(val mensagem: String) : Estado
    }

    private val _estado = MutableStateFlow<Estado>(Estado.Nenhuma)
    val estado: StateFlow<Estado> = _estado.asStateFlow()

    private const val CANAL_AVISO = "atualizacao"
    private const val ID_AVISO = 41

    private fun pasta(ctx: Context) = File(ctx.filesDir, "atualizacao").apply { mkdirs() }
    fun arquivoTemporario(ctx: Context) = File(pasta(ctx), "recebendo.apk")
    fun arquivoPronto(ctx: Context) = File(pasta(ctx), "relogio.apk")

    fun comecarAReceber(ctx: Context, canal: ChannelClient.Channel) {
        val tmp = arquivoTemporario(ctx)
        tmp.delete()
        _estado.value = Estado.Recebendo
        Wearable.getChannelClient(ctx).receiveFile(canal, Uri.fromFile(tmp), false)
            .addOnFailureListener { _estado.value = Estado.Erro("Falha ao receber: ${it.message}") }
    }

    fun recebimentoTerminou(ctx: Context, motivo: Int) {
        val tmp = arquivoTemporario(ctx)
        if (motivo != ChannelClient.ChannelCallback.CLOSE_REASON_NORMAL || !tmp.exists()) {
            tmp.delete()
            _estado.value = Estado.Erro("A transferência caiu. O celular tenta de novo.")
            return
        }
        arquivoChegou(ctx, tmp)
    }

    /** Baixando pela internet do próprio relógio ([BuscaInternet]). */
    fun baixando() { _estado.value = Estado.Recebendo }

    /** O APK novo terminou de chegar (pelo celular ou pela internet): confere e pergunta "Atualizar?". */
    fun arquivoChegou(ctx: Context, tmp: File) {
        val pronto = arquivoPronto(ctx)
        pronto.delete()
        if (!tmp.renameTo(pronto)) {
            _estado.value = Estado.Erro("Sem espaço para gravar a atualização.")
            return
        }
        conferir(ctx)
        (estado.value as? Estado.Pronta)?.let { avisar(ctx, it) }
    }

    /** Confere o arquivo guardado (também chamado ao abrir o app). Apaga se não servir. */
    fun conferir(ctx: Context) {
        val arq = arquivoPronto(ctx)
        if (!arq.exists()) {
            if (_estado.value is Estado.Pronta) _estado.value = Estado.Nenhuma
            return
        }
        val pm = ctx.packageManager
        val novo = lerApk(pm, arq)
        val atual = pm.getPackageInfo(ctx.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        if (novo != null && novo.packageName == ctx.packageName && novo.longVersionCode <= atual.longVersionCode) {
            // Já está nesta versão (ou numa mais nova): nada a fazer.
            arq.delete()
            _estado.value = Estado.Nenhuma
            return
        }
        val problema = when {
            novo == null -> "Arquivo de atualização inválido."
            novo.packageName != ctx.packageName -> "O arquivo não é do app Refrigeração."
            !mesmaAssinatura(novo, atual) -> "Assinatura diferente: atualização recusada."
            else -> null
        }
        if (problema != null || novo == null) {
            arq.delete()
            _estado.value = Estado.Erro(problema ?: "Arquivo de atualização inválido.")
        } else {
            _estado.value = Estado.Pronta(novo.versionName ?: novo.longVersionCode.toString(), novo.longVersionCode)
        }
    }

    fun marcarInstalando() { _estado.value = Estado.Instalando }
    fun marcarErro(msg: String) { _estado.value = Estado.Erro(msg) }
    fun limpar(ctx: Context) {
        arquivoPronto(ctx).delete()
        _estado.value = Estado.Nenhuma
        NotificationManagerCompat.from(ctx).cancel(ID_AVISO)
    }

    @Suppress("DEPRECATION")
    private fun lerApk(pm: PackageManager, arq: File): PackageInfo? =
        if (Build.VERSION.SDK_INT >= 33) {
            pm.getPackageArchiveInfo(arq.path, PackageManager.PackageInfoFlags.of(PackageManager.GET_SIGNING_CERTIFICATES.toLong()))
        } else {
            pm.getPackageArchiveInfo(arq.path, PackageManager.GET_SIGNING_CERTIFICATES)
        }

    private fun mesmaAssinatura(a: PackageInfo, b: PackageInfo): Boolean {
        val sa = a.signingInfo?.apkContentsSigners?.map { it.toCharsString() }?.toSet() ?: return false
        val sb = b.signingInfo?.apkContentsSigners?.map { it.toCharsString() }?.toSet() ?: return false
        return sa.isNotEmpty() && sa == sb
    }

    private fun avisar(ctx: Context, pronta: Estado.Pronta) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CANAL_AVISO, "Atualizações do app", NotificationManager.IMPORTANCE_HIGH),
        )
        val abrir = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, AtualizarActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val aviso = NotificationCompat.Builder(ctx, CANAL_AVISO)
            .setSmallIcon(R.drawable.ic_frente)
            .setContentTitle("Atualizar o app?")
            .setContentText("Versão ${pronta.versaoNome} pronta. Toque para instalar.")
            .setContentIntent(abrir)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        runCatching { NotificationManagerCompat.from(ctx).notify(ID_AVISO, aviso) }
    }
}
