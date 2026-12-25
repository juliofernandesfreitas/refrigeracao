package app.refrigeracao.campo.relogio.dados

import android.content.Context
import app.refrigeracao.campo.relogio.monitor.EnviaComando
import com.google.android.gms.wearable.Wearable

/** Manda os comandos dos testes ao celular ("/refrigeracao/comando"). A confirmação vem no próximo pacote de leituras. */
class Comandos(contexto: Context) : EnviaComando {
    private val app = contexto.applicationContext

    override fun enviar(json: String) {
        val dados = json.encodeToByteArray()
        val mensagens = Wearable.getMessageClient(app)
        // Vai para quem mandou a última leitura; sem isso, para quem estiver ligado.
        val no = Celular.no
        if (no != null) mensagens.sendMessage(no, CAMINHO, dados)
        else Wearable.getNodeClient(app).connectedNodes.addOnSuccessListener { nos -> nos.forEach { mensagens.sendMessage(it.id, CAMINHO, dados) } }
    }

    companion object { const val CAMINHO = "/refrigeracao/comando" }
}
