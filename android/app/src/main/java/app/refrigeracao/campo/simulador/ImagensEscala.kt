package app.refrigeracao.campo.simulador

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.nio.ByteBuffer

/**
 * Imagens do circuito em escala: o atlas de cor dos equipamentos e do compressor, e os recortes das pecas moveis
 * (geradas por modelagem/movel/atlas.py). Os nomes e os lugares de cada figura vem na cena.
 */
object ImagensEscala {
    private const val PASTA = "cenas"
    private const val LADO_MAXIMO = 4096
    private val NOME = Regex("[a-z0-9-]{1,40}")

    class Imagem(val pixels: ByteArray, val largura: Int, val altura: Int)
    class Dados(val cores: Imagem, val mascaras: Imagem)

    fun nomeValido(nome: String): Boolean = NOME.matches(nome)

    /** Fora da thread de interface: decodifica dezenas de megabytes. `null` = imagem ausente ou invalida. */
    fun carregar(assets: AssetManager, nome: String): Dados? {
        if (!nomeValido(nome)) return null
        return try {
            Dados(ler(assets, nome) ?: return null, ler(assets, "$nome-mascaras") ?: return null)
        } catch (_: java.io.IOException) {
            null
        }
    }

    private fun ler(assets: AssetManager, nome: String): Imagem? {
        val opcoes = BitmapFactory.Options().apply {
            inScaled = false
            inPreferredConfig = Bitmap.Config.ARGB_8888  // pre-multiplicado, na ordem R, G, B, A
        }
        val imagem = assets.open("$PASTA/$nome.webp").use { BitmapFactory.decodeStream(it, null, opcoes) } ?: return null
        try {
            if (imagem.config != Bitmap.Config.ARGB_8888 || imagem.width > LADO_MAXIMO || imagem.height > LADO_MAXIMO) return null
            val pixels = ByteArray(imagem.width * imagem.height * 4)
            imagem.copyPixelsToBuffer(ByteBuffer.wrap(pixels))
            return Imagem(pixels, imagem.width, imagem.height)
        } finally {
            imagem.recycle()
        }
    }
}
