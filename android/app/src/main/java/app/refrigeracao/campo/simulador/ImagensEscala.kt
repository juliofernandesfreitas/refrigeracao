package app.refrigeracao.campo.simulador

import android.content.res.AssetManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Log

/**
 * Imagens do circuito em escala: o atlas de cor dos equipamentos e do compressor, e os recortes das pecas moveis
 * (geradas por modelagem/movel/atlas.py). A linha de liquido (filtro secador e visor) sai de
 * modelagem/linha_liquido/motor.py; a valvula de expansao e o bulbo, de modelagem/vet/motor.py; o separador, o
 * acumulador, o tanque de liquido e a solenoide, de modelagem/vasos/motor.py; os
 * pressostatos, de modelagem/pressostatos/motor.py.
 * Os nomes e os lugares de cada figura vem na cena.
 */
object ImagensEscala {
    private const val TAG = "ImagensEscala"
    private const val PASTA = "cenas"
    private const val LADO_MAXIMO = 4096
    private val NOME = Regex("[a-z0-9-]{1,40}")

    // Lugares em nativeImagensGuardar (jni_entry.cpp).
    private const val CORES = 0
    private const val MASCARAS = 1
    private const val LINHA = 2
    private const val LINHA_DADOS = 3
    private const val VALVULA = 4
    private const val VALVULA_CAMPO = 5
    private const val VASOS = 6
    private const val VASOS_CAMPO = 7
    private const val PRESSOSTATOS = 8

    /** As imagens ja na memoria do motor. Quem carrega solta, tenha a tela aberto ou nao. */
    class Dados(imagens: Long) {
        var imagens = imagens
            private set

        fun soltar() {
            if (imagens != 0L) NativeVulkanBridge.nativeImagensSoltar(imagens)
            imagens = 0L
        }
    }

    fun nomeValido(nome: String): Boolean = NOME.matches(nome)

    /**
     * Fora da thread de interface: decodifica dezenas de megabytes, uma imagem por vez, e guarda na memoria do motor,
     * que nao conta na cota do Java. `null` = imagem principal ausente ou invalida.
     */
    fun carregar(assets: AssetManager, nome: String): Dados? {
        if (!nomeValido(nome)) return null
        val dados = Dados(NativeVulkanBridge.nativeImagensNova())
        var pronto = false
        try {
            val destino = dados.imagens
            if (destino == 0L || !guardar(assets, nome, destino, CORES) ||
                !guardar(assets, "$nome-mascaras", destino, MASCARAS)) return null
            // Conjunto incompleto: o motor fica com o desenho simples dessas pecas.
            if (guardar(assets, "$nome-linha", destino, LINHA) &&
                guardar(assets, "$nome-linha-dados", destino, LINHA_DADOS, multiplicar = false)) {
                guardarCampoDaLinha(assets, "$nome-linha-campo", destino)
            }
            if (guardar(assets, "$nome-vet", destino, VALVULA)) {
                guardar(assets, "$nome-vet-campo", destino, VALVULA_CAMPO, multiplicar = false)
            }
            if (guardar(assets, "$nome-vasos", destino, VASOS)) {
                guardar(assets, "$nome-vasos-campo", destino, VASOS_CAMPO, multiplicar = false)
            }
            guardar(assets, "$nome-pressostatos", destino, PRESSOSTATOS)
            pronto = true
            return dados
        } finally {
            if (!pronto) dados.soltar()
        }
    }

    private fun guardarCampoDaLinha(assets: AssetManager, nome: String, destino: Long) {
        try {
            NativeVulkanBridge.nativeImagensCampoDaLinha(destino, assets.open("$PASTA/$nome.bin").use { it.readBytes() })
        } catch (e: java.io.IOException) {
            Log.w(TAG, "Campo $nome nao lido", e)
        }
    }

    /** `multiplicar`: cor pelo alfa. Falso quando os quatro canais sao numeros independentes. */
    private fun guardar(assets: AssetManager, nome: String, destino: Long, lugar: Int, multiplicar: Boolean = true): Boolean {
        val opcoes = BitmapFactory.Options().apply {
            inScaled = false
            inPreferredConfig = Bitmap.Config.ARGB_8888  // na ordem R, G, B, A
            inPremultiplied = multiplicar
        }
        try {
            val imagem = assets.open("$PASTA/$nome.webp").use { BitmapFactory.decodeStream(it, null, opcoes) } ?: return false
            try {
                return imagem.config == Bitmap.Config.ARGB_8888 && imagem.width <= LADO_MAXIMO && imagem.height <= LADO_MAXIMO &&
                    NativeVulkanBridge.nativeImagensGuardar(destino, lugar, imagem)
            } finally {
                imagem.recycle()
            }
        } catch (e: java.io.IOException) {
            Log.w(TAG, "Imagem $nome nao lida", e)
        } catch (e: OutOfMemoryError) {
            Log.e(TAG, "Sem memoria para a imagem $nome", e)
        }
        return false
    }
}
