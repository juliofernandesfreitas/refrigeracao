package br.app.visualizador.core

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class ManifestoTest {
    @get:Rule val tmp = TemporaryFolder()

    @Test fun geraConfereEDetectaAlteracoes() {
        val raiz = tmp.newFolder("arquivos")
        File(raiz, "a.pdf").writeText("conteudo A")
        File(raiz, "sub").mkdirs(); File(raiz, "sub/b.bin").writeBytes(ByteArray(100) { it.toByte() })
        val itens = Manifesto.deJson(Manifesto.paraJson(Manifesto.gerar(raiz)))
        assertEquals(listOf("a.pdf", "sub/b.bin"), itens.map { it.caminho })
        assertTrue(Manifesto.verificar(raiz, itens, completo = true).ok)

        // mesmo tamanho, conteúdo diferente: só a verificação completa (SHA-256) pega
        File(raiz, "a.pdf").writeText("conteudo B")
        assertTrue(Manifesto.verificar(raiz, itens, completo = false).ok)
        val v = Manifesto.verificar(raiz, itens, completo = true)
        assertFalse(v.ok); assertEquals(listOf("a.pdf"), v.divergentes)

        File(raiz, "sub/b.bin").delete()
        assertEquals(listOf("sub/b.bin"), Manifesto.verificar(raiz, itens, completo = false).faltando)
    }

    @Test fun manifestoVazioNaoContaComoOffline() {
        assertFalse(Manifesto.verificar(tmp.newFolder("v"), emptyList(), completo = true).ok)
    }

    @Test fun sha256Conhecido() {
        val f = tmp.newFile("abc"); f.writeText("abc")
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", Manifesto.sha256(f))
    }
}
