package app.refrigeracao.campo.relogio.dados

import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.complicacoes.Complicacoes
import com.google.android.gms.wearable.ChannelClient
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService

/**
 * Recebe do celular, mesmo com o app do relógio fechado:
 *  - "/refrigeracao/leituras": leituras ao vivo (JSON, ~1 por segundo);
 *  - canal "/refrigeracao/apk": o APK novo do relógio, para a atualização.
 */
class OuvinteCelular : WearableListenerService() {

    override fun onMessageReceived(evento: MessageEvent) {
        when (evento.path) {
            CAMINHO_LEITURAS -> {
                Celular.receber(evento.data.decodeToString())
                // Mostradores com as leituras do app (complicações) redesenham quando o número muda.
                Complicacoes.avisar(applicationContext)
            }
        }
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
