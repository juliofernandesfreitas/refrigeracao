package app.refrigeracao.campo.relogio.complicacoes

import android.app.PendingIntent
import android.content.Intent
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.LongTextComplicationData
import androidx.wear.watchface.complications.data.PlainComplicationText
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService
import app.refrigeracao.campo.relogio.MainActivity
import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo

/**
 * Entrega uma leitura ao mostrador. O mostrador pede quando aparece na tela e quando
 * [Complicacoes.avisar] diz que o número mudou. Tocar abre o app do relógio.
 */
abstract class FonteLeitura(private val medida: Medida) : SuspendingComplicationDataSourceService() {

    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData? {
        val valor = medida.valor(Celular.leituras.value, Celular.ligado(System.currentTimeMillis()))
        return dados(request.complicationType, valor)
    }

    /** O que aparece no editor do mostrador, antes de escolher. */
    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        dados(type, medida.valor(LeiturasDemo, true))

    private fun dados(tipo: ComplicationType, valor: String): ComplicationData? {
        val descricao = texto("${medida.nome}: ${medida.longo(valor)}")
        return when (tipo) {
            ComplicationType.SHORT_TEXT ->
                ShortTextComplicationData.Builder(texto(valor), descricao)
                    .setTitle(texto(medida.titulo))
                    .setTapAction(abrirApp())
                    .build()
            ComplicationType.LONG_TEXT ->
                LongTextComplicationData.Builder(texto(medida.longo(valor)), descricao)
                    .setTitle(texto(medida.nome))
                    .setTapAction(abrirApp())
                    .build()
            else -> null
        }
    }

    private fun texto(s: String) = PlainComplicationText.Builder(s).build()

    private fun abrirApp(): PendingIntent = PendingIntent.getActivity(
        this, 0,
        Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}

class FonteBaixa : FonteLeitura(Medida.BAIXA)
class FonteAlta : FonteLeitura(Medida.ALTA)
class FonteSa : FonteLeitura(Medida.SA)
class FonteSr : FonteLeitura(Medida.SR)
class FonteVacuo : FonteLeitura(Medida.VACUO)
