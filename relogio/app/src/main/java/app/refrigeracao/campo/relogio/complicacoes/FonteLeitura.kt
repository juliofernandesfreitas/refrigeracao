package app.refrigeracao.campo.relogio.complicacoes

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.LongTextComplicationData
import androidx.wear.watchface.complications.data.PhotoImageComplicationData
import androidx.wear.watchface.complications.data.PlainComplicationText
import androidx.wear.watchface.complications.data.RangedValueComplicationData
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingComplicationDataSourceService
import app.refrigeracao.campo.relogio.MainActivity
import app.refrigeracao.campo.relogio.R
import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo

/**
 * Entrega uma leitura ao mostrador. O mostrador pede quando aparece na tela e quando
 * [Complicacoes.avisar] diz que o número mudou. Tocar abre o app do relógio.
 * Tipos: texto curto, texto longo e "valor na faixa" (o mostrador desenha o arco/anel).
 */
abstract class FonteLeitura(private val medida: Medida) : SuspendingComplicationDataSourceService() {

    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData? {
        val l = Celular.leituras.value
        val ligado = Celular.ligado(System.currentTimeMillis())
        return dados(request.complicationType, medida.valor(l, ligado), medida.nivel(l, ligado))
    }

    /** O que aparece no editor do mostrador, antes de escolher. */
    override fun getPreviewData(type: ComplicationType): ComplicationData? =
        dados(type, medida.valor(LeiturasDemo, true), medida.nivel(LeiturasDemo, true))

    private fun dados(tipo: ComplicationType, valor: String, nivel: Float): ComplicationData? {
        val descricao = texto("${medida.nome}: ${medida.longo(valor)}")
        return when (tipo) {
            ComplicationType.SHORT_TEXT ->
                ShortTextComplicationData.Builder(texto(valor), descricao)
                    .setTitle(texto(medida.titulo))
                    .setTapAction(abrirApp(this))
                    .build()
            ComplicationType.LONG_TEXT ->
                LongTextComplicationData.Builder(texto(medida.longo(valor)), descricao)
                    .setTitle(texto(medida.nome))
                    .setTapAction(abrirApp(this))
                    .build()
            ComplicationType.RANGED_VALUE -> {
                val min = medida.minimo ?: return null
                val max = medida.maximo ?: return null
                RangedValueComplicationData.Builder(nivel, min, max, descricao)
                    .setText(texto(valor))
                    .setTitle(texto(medida.titulo))
                    .setTapAction(abrirApp(this))
                    .build()
            }
            else -> null
        }
    }

    private fun texto(s: String) = PlainComplicationText.Builder(s).build()
}

/** Abre o app do relógio ao tocar na complicação. */
internal fun abrirApp(ctx: Context): PendingIntent = PendingIntent.getActivity(
    ctx, 0,
    Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
)

class FonteBaixa : FonteLeitura(Medida.BAIXA)
class FonteAlta : FonteLeitura(Medida.ALTA)
class FonteSa : FonteLeitura(Medida.SA)
class FonteSr : FonteLeitura(Medida.SR)
class FonteEv : FonteLeitura(Medida.EV)
class FonteCo : FonteLeitura(Medida.CO)
class FonteVacuo : FonteLeitura(Medida.VACUO)
class FonteFluido : FonteLeitura(Medida.FLUIDO)

/** Gráfico dos últimos 10 minutos (pressões ou vácuo), como imagem. */
class FonteGrafico : SuspendingComplicationDataSourceService() {
    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationData? {
        val agora = System.currentTimeMillis()
        val pontos = if (Celular.ligado(agora)) Tendencia.pontos() else emptyList()
        return imagem(request.complicationType, pontos, agora)
    }

    override fun getPreviewData(type: ComplicationType): ComplicationData? {
        val agora = System.currentTimeMillis()
        return imagem(type, Tendencia.exemplo(agora), agora)
    }

    private fun imagem(tipo: ComplicationType, pontos: List<Tendencia.Ponto>, agora: Long): ComplicationData? {
        if (tipo != ComplicationType.PHOTO_IMAGE) return null
        val descricao = PlainComplicationText.Builder(
            when (Tendencia.modo(pontos)) {
                Tendencia.Modo.PRESSOES -> "Gráfico das pressões, últimos 10 minutos"
                Tendencia.Modo.VACUO -> "Gráfico do vácuo, últimos 10 minutos"
                Tendencia.Modo.VAZIO -> "Gráfico: sem leituras"
            },
        ).build()
        val fonte = runCatching { resources.getFont(R.font.jetbrains_mono_medium) }.getOrNull()
        return PhotoImageComplicationData.Builder(Icon.createWithBitmap(Tendencia.desenhar(pontos, agora, fonte)), descricao)
            .setTapAction(abrirApp(this))
            .build()
    }
}
