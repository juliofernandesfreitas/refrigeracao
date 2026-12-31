package app.refrigeracao.campo.relogio.dados

import android.content.Context
import app.refrigeracao.campo.relogio.monitor.EnviaComando
import com.google.android.gms.wearable.Wearable

/** Manda mensagens ao celular: comandos dos testes ou quedas de sinal. A confirmação vem no próximo pacote de leituras. */
class Comandos(contexto: Context, private val caminho: String = CAMINHO) : EnviaComando {
    private val app = contexto.applicationContext

    override fun enviar(json: String) {
        // Longe, vai pelos dois caminhos: o celular reconhece o comando repetido pelo id.
        CaminhoProprio.mandar(caminho.substringAfterLast('/'), json)
        val dados = json.encodeToByteArray()
        val mensagens = Wearable.getMessageClient(app)
        // Vai para quem mandou a última leitura; sem isso, para quem estiver ligado.
        val no = Celular.no
        if (no != null) mensagens.sendMessage(no, caminho, dados)
        else Wearable.getNodeClient(app).connectedNodes.addOnSuccessListener { nos -> nos.forEach { mensagens.sendMessage(it.id, caminho, dados) } }
    }

    companion object {
        const val CAMINHO = "/refrigeracao/comando"
        const val CAMINHO_QUEDAS = "/refrigeracao/quedas"
    }
}
