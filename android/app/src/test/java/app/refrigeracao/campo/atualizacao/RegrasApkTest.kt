package app.refrigeracao.campo.atualizacao

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class RegrasApkTest {
    private val eu = "app.refrigeracao.campo"

    @Test
    fun enderecoSaiDoNumero() = assertEquals(
        "https://github.com/juliofernandesfreitas/refrigeracao/releases/download/apk-200/Refrigeracao-0.1.200.apk",
        RegrasApk.endereco(200)
    )

    @Test
    fun soAceitaOMesmoAppNaVersaoPedidaEMaisNova() {
        assertNull(RegrasApk.recusa(eu, 200, 200, eu, 199))
        assertEquals("arquivo_invalido", RegrasApk.recusa(null, 0, 200, eu, 199))
        assertEquals("outro_app", RegrasApk.recusa("$eu.teste", 200, 200, eu, 199))
        assertEquals("outra_versao", RegrasApk.recusa(eu, 201, 200, eu, 199))
        assertEquals("ja_instalado", RegrasApk.recusa(eu, 200, 200, eu, 200))
    }

    @Test
    fun impressaoDigitalSoComFormatoCerto() {
        assertEquals("a".repeat(64), RegrasApk.sha256Valido("A".repeat(64)))
        assertNull(RegrasApk.sha256Valido("abc"))
        assertNull(RegrasApk.sha256Valido(null))
    }
}
