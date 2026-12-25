package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.nio.charset.Charset
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class ZipSeguroTest {
    @get:Rule val tmp = TemporaryFolder()

    private fun zip(nome: String, cs: Charset = Charsets.UTF_8, vararg itens: Pair<String, ByteArray>): File {
        val f = tmp.newFile(nome)
        ZipOutputStream(f.outputStream(), cs).use { z ->
            for ((n, b) in itens) { z.putNextEntry(ZipEntry(n)); z.write(b); z.closeEntry() }
        }
        return f
    }

    @Test fun extraiMantendoPastasEBloqueiaZipSlip() {
        val z = zip("obra.zip", Charsets.UTF_8,
            "folhas/A01.pdf" to "%PDF".toByteArray(),
            "modelos/m.gltf" to "{}".toByteArray(),
            "../fora.txt" to "x".toByteArray(),
            "__MACOSX/._A01.pdf" to "x".toByteArray())
        val destino = tmp.newFolder("dest")
        val r = ZipSeguro.extrair(z, destino, 1_000_000)
        assertEquals(setOf("folhas/A01.pdf", "modelos/m.gltf"), r.arquivos.toSet())
        assertTrue(File(destino, "folhas/A01.pdf").isFile)
        assertFalse(File(destino.parentFile, "fora.txt").exists())
        assertEquals(2, r.ignorados.size)
    }

    @Test fun nomesComAcentoDoWindowsAntigo() {
        val cp = Charset.forName("IBM850")
        val z = zip("cp850.zip", cp, "Elétrica/Iluminação.pdf" to "%PDF".toByteArray())
        val destino = tmp.newFolder("d2")
        val r = ZipSeguro.extrair(z, destino, 1_000_000)
        assertEquals(listOf("Elétrica/Iluminação.pdf"), r.arquivos)
    }

    @Test(expected = ZipSeguro.ZipGrandeDemais::class) fun interrompeAoPassarDoLimite() {
        val z = zip("grande.zip", Charsets.UTF_8, "a.bin" to ByteArray(500_000))
        ZipSeguro.extrair(z, tmp.newFolder("d3"), 100_000)
    }

    @Test fun somaTamanhoDescompactado() {
        val z = zip("t.zip", Charsets.UTF_8, "a" to ByteArray(1000), "b/c" to ByteArray(234))
        assertEquals(1234, ZipSeguro.tamanhoDescompactado(z))
    }
}
