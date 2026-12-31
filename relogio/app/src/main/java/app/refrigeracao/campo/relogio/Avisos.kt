package app.refrigeracao.campo.relogio

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.FonteTestes
import app.refrigeracao.campo.relogio.monitor.Nivel

/**
 * Avisa o técnico de um evento. Com o app na frente, só vibra (o alerta já está na tela). Com a tela apagada ou em
 * outro app, vira notificação, e é ela que vibra: o Android ignora vibração pedida por app em segundo plano.
 */
object Avisos {
    /** O app está na frente (ver MainActivity). */
    @Volatile var appNaFrente = false

    private const val ETIQUETA = "alerta"
    private const val CANAL_PERIGO = "alertas-perigo"
    private const val CANAL_COMUM = "alertas"
    private val DOIS_TOQUES = longArrayOf(0, 180, 120, 180)
    private val UM_TOQUE = longArrayOf(0, 120)

    fun avisar(ctx: Context, e: Evento, fonte: FonteTestes) {
        val olhando = appNaFrente && ctx.getSystemService(PowerManager::class.java).isInteractive
        if (olhando) { vibrar(ctx, e.nivel); return }
        // Alerta de exemplo não chama ninguém com o app fechado.
        if (fonte == FonteTestes.Demonstracao) return
        if (NotificationManagerCompat.from(ctx).areNotificationsEnabled()) notificar(ctx, e) else vibrar(ctx, e.nivel)
    }

    /** Quem abriu o app já vai ver os alertas nele. */
    fun recolher(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.activeNotifications.filter { it.tag == ETIQUETA }.forEach { nm.cancel(it.tag, it.id) }
    }

    /** Perigo: dois toques; demais: um. */
    private fun vibrar(ctx: Context, nivel: Nivel) {
        val v = ctx.getSystemService(Vibrator::class.java) ?: return
        val uso = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build()
        @Suppress("DEPRECATION")
        runCatching { v.vibrate(VibrationEffect.createWaveform(if (nivel == Nivel.Perigo) DOIS_TOQUES else UM_TOQUE, -1), uso) }
    }

    private fun notificar(ctx: Context, e: Evento) {
        val perigo = e.nivel == Nivel.Perigo
        val canal = if (perigo) CANAL_PERIGO else CANAL_COMUM
        ctx.getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(canal, if (perigo) "Alertas de perigo" else "Alertas e fim de teste", NotificationManager.IMPORTANCE_HIGH).apply {
                enableVibration(true)
                vibrationPattern = if (perigo) DOIS_TOQUES else UM_TOQUE
            },
        )
        val abrir = PendingIntent.getActivity(
            ctx, 1, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val aviso = NotificationCompat.Builder(ctx, canal)
            .setSmallIcon(R.drawable.ic_frente)
            .setContentTitle(e.titulo)
            .setContentText(e.detalhe)
            .setWhen(e.momento)
            .setContentIntent(abrir)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        // Um lugar por tipo de alerta: o novo entra no lugar do antigo.
        runCatching { NotificationManagerCompat.from(ctx).notify(ETIQUETA, e.chave.hashCode(), aviso) }
    }
}
