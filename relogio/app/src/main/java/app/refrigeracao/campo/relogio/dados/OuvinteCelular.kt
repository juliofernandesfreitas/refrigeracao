package app.refrigeracao.campo.relogio.dados

import android.os.Handler
import android.os.Looper
import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.monitor.Monitor
import com.google.android.gms.wearable.ChannelClient
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Recebe do celular, mesmo com o app do relógio fechado:
 *  - "/refrigeracao/leituras": leituras ao vivo (JSON, ~1 por segundo);
 *  - canal "/refrigeracao/apk": o APK novo do relógio, para a atualização.
 */
class OuvinteCelular : WearableListenerService() {
    private val principal = Handler(Looper.getMainLooper())

    override fun onMessageReceived(evento: MessageEvent) {
        when (evento.path) {
            CAMINHO_LEITURAS -> {
                Celular.no = evento.sourceNodeId
                val agora = System.currentTimeMillis()
                val l = Celular.receber(evento.data.decodeToString(), agora) ?: return
                // Quem registra é o serviço, não a tela: histórico e alertas seguem com ela apagada.
                val monitor = Monitor.de(this)
                // Espera terminar: ao voltar daqui, o Android pode congelar o app antes de o aviso tocar.
                naPrincipal { monitor.receberDoCelular(l, agora) }
            }
        }
    }

    private fun naPrincipal(f: () -> Unit) {
        if (Looper.myLooper() == Looper.getMainLooper()) return f()
        val pronto = CountDownLatch(1)
        principal.post { try { f() } finally { pronto.countDown() } }
        pronto.await(3, TimeUnit.SECONDS)
    }

    override fun onChannelOpened(canal: ChannelClient.Channel) {
        if (canal.path == CAMINHO_APK) Atualizador.comecarAReceber(applicationContext, canal)
    }

    /** O Google Play Services avisa aqui quando terminou de gravar o arquivo do canal. */
    override fun onInputClosed(canal: ChannelClient.Channel, motivo: Int, erroApp: Int) {
        if (canal.path == CAMINHO_APK) Atualizador.recebimentoTerminou(applicationContext, motivo)
    }

    companion object {
        const val CAMINHO_LEITURAS = "/refrigeracao/leituras"
        const val CAMINHO_APK = "/refrigeracao/apk"
        const val CAMINHO_VERSAO = "/refrigeracao/relogio/versao"
    }
}
