package app.refrigeracao.campo.simulador

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.nio.ByteBuffer

/**
 * Imagens do circuito em escala: o atlas de cor dos equipamentos e do compressor, e os recortes das pecas moveis
 * (geradas por modelagem/movel/atlas.py). A linha de liquido (filtro secador e visor) sai de
 * modelagem/linha_liquido/motor.py; a valvula de expansao e o bulbo, de modelagem/vet/motor.py; o separador, o
 * acumulador, o tanque de liquido e a solenoide, de modelagem/vasos/motor.py.
 * Os nomes e os lugares de cada figura vem na cena.
 */
object ImagensEscala {
    private const val PASTA = "cenas"
    private const val LADO_MAXIMO = 4096
    private val NOME = Regex("[a-z0-9-]{1,40}")

    class Imagem(val pixels: ByteArray, val largura: Int, val altura: Int)
    /** Filtro secador e visor: cor, dados da superficie e campo-guia. */
    class Linha(val cores: Imagem, val dados: Imagem, val campo: ByteArray)
    /** Pecas em corte: cor e campo-guia. */
    class Corte(val cores: Imagem, val campo: Imagem)
    class Dados(val cores: Imagem, val mascaras: Imagem, val linha: Linha?, val valvula: Corte?, val vasos: Corte?)

    fun nomeValido(nome: String): Boolean = NOME.matches(nome)

    /** Fora da thread de interface: decodifica dezenas de megabytes. `null` = imagem ausente ou invalida. */
    fun carregar(assets: AssetManager, nome: String): Dados? {
        if (!nomeValido(nome)) return null
        return try {
            Dados(ler(assets, nome) ?: return null, ler(assets, "$nome-mascaras") ?: return null,
                carregarLinha(assets, "$nome-linha"), carregarCorte(assets, "$nome-vet"), carregarCorte(assets, "$nome-vasos"))
        } catch (_: java.io.IOException) {
            null
        }
    }

    /** `null` = o motor fica com o desenho simples das duas pecas. */
    private fun carregarLinha(assets: AssetManager, nome: String): Linha? = try {
        val cores = ler(assets, nome)
        val dados = ler(assets, "$nome-dados", multiplicar = false)
        if (cores == null || dados == null) null
        else Linha(cores, dados, assets.open("$PASTA/$nome-campo.bin").use { it.readBytes() })
    } catch (_: java.io.IOException) {
        null
    }

    /** `null` = o motor fica com o desenho simples dessas pecas. */
    private fun carregarCorte(assets: AssetManager, nome: String): Corte? = try {
        val cores = ler(assets, nome)
        val campo = ler(assets, "$nome-campo", multiplicar = false)
        if (cores == null || campo == null) null else Corte(cores, campo)
    } catch (_: java.io.IOException) {
        null
    }

    /** `multiplicar`: cor pelo alfa. Falso quando os quatro canais sao numeros independentes. */
    private fun ler(assets: AssetManager, nome: String, multiplicar: Boolean = true): Imagem? {
        val opcoes = BitmapFactory.Options().apply {
            inScaled = false
            inPreferredConfig = Bitmap.Config.ARGB_8888  // na ordem R, G, B, A
            inPremultiplied = multiplicar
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
