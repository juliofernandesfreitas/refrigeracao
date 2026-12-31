package app.refrigeracao.campo;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/**
 * Serviço em primeiro plano ("dispositivo conectado") enquanto há instrumento Bluetooth ligado.
 * Sem ele o Android congela o app quando a tela bloqueia ou outro app abre: o Bluetooth cai, as leituras
 * param e nada chega ao relógio. Não lê nada: só segura o processo (e a CPU acordada) para a parte web continuar.
 */
public class InstrumentosService extends Service {
    private static final String CANAL = "instrumentos";
    private static final int ID = 4101;
    private PowerManager.WakeLock cpu;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        criarCanal();
        Intent abrir = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent toque = PendingIntent.getActivity(this, 0, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CANAL) : new Notification.Builder(this);
        Notification n = b
            .setSmallIcon(android.R.drawable.stat_sys_data_bluetooth)
            .setContentTitle("Instrumentos conectados")
            .setContentText("As leituras continuam com a tela bloqueada. Toque para abrir.")
            .setContentIntent(toque)
            .setOngoing(true)
            .build();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);
            } else {
                startForeground(ID, n);
            }
        } catch (RuntimeException e) {
            // Sem permissão de Bluetooth ou o sistema recusou: o app segue sem o serviço, como antes.
            stopSelf();
            return START_NOT_STICKY;
        }
        if (cpu == null) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) {
                cpu = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "refrigeracao:instrumentos");
                cpu.setReferenceCounted(false);
                cpu.acquire();
            }
        }
        // Se o sistema matar o processo, não sobe de novo sozinho: a conexão é refeita ao abrir o app.
        return START_NOT_STICKY;
    }

    private void criarCanal() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && nm.getNotificationChannel(CANAL) == null) {
            nm.createNotificationChannel(new NotificationChannel(CANAL, "Instrumentos conectados", NotificationManager.IMPORTANCE_LOW));
        }
    }

    /** O técnico fechou o app pela lista de recentes: sem ele não há leitura, e a CPU não pode ficar presa. */
    @Override
    public void onTaskRemoved(Intent intent) {
        stopSelf();
        super.onTaskRemoved(intent);
    }

    @Override
    public void onDestroy() {
        if (cpu != null && cpu.isHeld()) cpu.release();
        cpu = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
