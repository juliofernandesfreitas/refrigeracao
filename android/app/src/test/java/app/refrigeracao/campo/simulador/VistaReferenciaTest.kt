package app.refrigeracao.campo.simulador

import java.io.File
import java.util.zip.Deflater
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class VistaReferenciaTest {
    private fun comprimir(dados: ByteArray): ByteArray {
        val d = Deflater(9).apply { setInput(dados); finish() }
        val saida = ByteArray(dados.size + 64)
        val n = d.deflate(saida)
        d.end()
        return saida.copyOf(n)
    }

    @Test
    fun inflaSomenteNoTamanhoEsperado() {
        val dados = ByteArray(5000) { (it % 7).toByte() }
        assertArrayEquals(dados, VistaReferencia.inflar(comprimir(dados), dados.size))
        assertNull(VistaReferencia.inflar(comprimir(dados), dados.size - 1))
        assertNull(VistaReferencia.inflar(comprimir(dados), dados.size + 1))
        assertNull(VistaReferencia.inflar(byteArrayOf(1, 2, 3), 10))
    }

    @Test
    fun leOTamanhoDoAtlasNoManifestoDoApp() {
        for (vista in VistaReferencia.Vista.values()) {
            val pasta = File("src/main/assets/vistas/mtz80")
            val (largura, altura) = VistaReferencia.tamanhoDoAtlas(File(pasta, "${vista.arquivo}.rsi").readBytes())!!
            val ids = VistaReferencia.inflar(File(pasta, "${vista.arquivo}.ids.z").readBytes(), largura * altura)
            assertEquals(largura * altura, ids!!.size)
        }
        assertNull(VistaReferencia.tamanhoDoAtlas(byteArrayOf(1, 2, 3)))
    }
}
