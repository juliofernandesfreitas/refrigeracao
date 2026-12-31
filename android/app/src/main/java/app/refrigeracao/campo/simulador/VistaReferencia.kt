package app.refrigeracao.campo.simulador

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.zip.DataFormatException
import java.util.zip.Inflater

/**
 * Vista em camadas do compressor de referencia (2B.4-B): le do APK o manifesto, o atlas de cor e o mapa de
 * identificacao gerados por modelagem/render/vista.py. Quem valida o conjunto e o motor (vista.hpp).
 */
object VistaReferencia {
    /** `opacidade`: a inicial das camadas de transparencia ajustavel. */
    enum class Vista(val arquivo: String, val nome: String, val ajuste: String, val opacidade: Int) {
        CONJUNTO("geral", "Conjunto", "Carcaça", 0),
        MECANISMO("mecanismo", "Mecanismo", "Contrapeso", 50)
    }

    /** Papeis das camadas em vista.hpp. */
    const val PAPEL_AJUSTAVEL = 1
    const val PAPEL_ESCOAMENTO = 2

    private const val PASTA = "vistas/mtz80"
    private const val LADO_MAXIMO = 8192

    class Dados(val manifesto: ByteArray, val cor: ByteArray, val ids: ByteArray)

    /** Fora da thread de interface: decodifica alguns megabytes. `null` = arquivo ausente ou invalido. */
    fun carregar(assets: AssetManager, vista: Vista): Dados? {
        fun ler(extensao: String) = assets.open("$PASTA/${vista.arquivo}.$extensao").use { it.readBytes() }
        return try {
            val manifesto = ler("rsi")
            val (largura, altura) = tamanhoDoAtlas(manifesto) ?: return null
            val ids = inflar(ler("ids.z"), largura * altura) ?: return null
            val opcoes = BitmapFactory.Options().apply {
                inScaled = false
                inPreferredConfig = Bitmap.Config.ARGB_8888  // pre-multiplicado, na ordem R, G, B, A
            }
            val webp = ler("webp")
            val imagem = BitmapFactory.decodeByteArray(webp, 0, webp.size, opcoes) ?: return null
            if (imagem.width != largura || imagem.height != altura || imagem.config != Bitmap.Config.ARGB_8888) {
                return null
            }
            val cor = ByteArray(largura * altura * 4)
            imagem.copyPixelsToBuffer(ByteBuffer.wrap(cor))
            imagem.recycle()
            Dados(manifesto, cor, ids)
        } catch (_: java.io.IOException) {
            null
        }
    }

    /** Largura e altura do atlas no cabecalho RSI1. */
    fun tamanhoDoAtlas(manifesto: ByteArray): Pair<Int, Int>? {
        if (manifesto.size < 56 || String(manifesto, 0, 4, Charsets.US_ASCII) != "RSI1") return null
        val cabecalho = ByteBuffer.wrap(manifesto).order(ByteOrder.LITTLE_ENDIAN)
        val largura = cabecalho.getInt(36)
        val altura = cabecalho.getInt(40)
        return if (largura in 1..LADO_MAXIMO && altura in 1..LADO_MAXIMO) largura to altura else null
    }

    /** Exatamente `tamanho` bytes, ou `null`. */
    fun inflar(comprimido: ByteArray, tamanho: Int): ByteArray? {
        val inflador = Inflater()
        return try {
            inflador.setInput(comprimido)
            val saida = ByteArray(tamanho)
            var lidos = 0
            while (lidos < tamanho && !inflador.finished()) {
                val n = inflador.inflate(saida, lidos, tamanho - lidos)
                if (n == 0 && (inflador.needsInput() || inflador.needsDictionary())) return null
                lidos += n
            }
            // Sobra de dados alem do tamanho tambem e recusada.
            if (lidos != tamanho || (!inflador.finished() && inflador.inflate(ByteArray(1)) != 0)) null
            else if (!inflador.finished()) null
            else saida
        } catch (_: DataFormatException) {
            null
        } finally {
            inflador.end()
        }
    }
}
