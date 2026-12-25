package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

class GltfTest {
    @get:Rule val tmp = TemporaryFolder()

    /** Monta só o cabeçalho + bloco JSON de um GLB (estrutura do formato, sem geometria). */
    private fun glb(json: String): ByteArray {
        var j = json.toByteArray()
        while (j.size % 4 != 0) j += ' '.code.toByte()
        val total = 12 + 8 + j.size
        return ByteBuffer.allocate(total).order(ByteOrder.LITTLE_ENDIAN)
            .putInt(0x46546C67).putInt(2).putInt(total).putInt(j.size).putInt(0x4E4F534A).put(j).array()
    }

    @Test fun leJsonDoGlbEReferenciasExternas() {
        val f = tmp.newFile("m.glb")
        f.writeBytes(glb("""{"asset":{"version":"2.0"},"buffers":[{"byteLength":4}],"images":[{"uri":"tex/piso%20cer%C3%A2mico.png"},{"uri":"data:image/png;base64,AAAA"}]}"""))
        val refs = Gltf.referenciasDoArquivo(f)
        assertEquals(listOf("tex/piso cerâmico.png"), refs.map { it.uri })
        assertEquals("textura", refs[0].tipo)
    }

    @Test fun gltfComBinETexturas() {
        val refs = Gltf.referenciasExternas("""{"buffers":[{"uri":"cena.bin"}],"images":[{"uri":"a.jpg"},{"uri":"a.jpg"}]}""")
        assertEquals(listOf("cena.bin", "a.jpg"), refs.map { it.uri })
    }

    @Test(expected = Gltf.GlbInvalido::class) fun glbTruncadoEhRecusado() {
        val f = tmp.newFile("t.glb")
        f.writeBytes(glb("{}").copyOf(14))
        Gltf.jsonDoGlb(f)
    }

    @Test fun resolverNaoSaiDaPastaDoProjeto() {
        val raiz = tmp.newFolder("proj")
        val modelo = File(raiz, "modelos/m.gltf").apply { parentFile.mkdirs(); writeText("{}") }
        assertEquals(File(raiz, "modelos/tex/a.png").canonicalPath, Gltf.resolver(raiz, modelo, "tex/a.png")!!.path)
        assertNotNull(Gltf.resolver(raiz, modelo, "../texturas/a.png"))
        assertNull(Gltf.resolver(raiz, modelo, "../../fora.bin"))
        assertNull(Gltf.resolver(raiz, modelo, "https://exemplo.com/a.bin"))
    }

    @Test fun decodificaPercentSemTrocarMais() {
        assertEquals("a+b c.png", Gltf.decodificarUri("a+b%20c.png"))
        assertTrue(Gltf.decodificarUri("%E2%82%AC").contains("€"))
        assertEquals("50%", Gltf.decodificarUri("50%"))
    }
}
