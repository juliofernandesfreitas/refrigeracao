package app.refrigeracao.campo.simulador

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class TelaEscalaTest {
    @Test
    fun aReguaVaiDaMenorAMaiorVelocidade() {
        assertEquals(0.05f, TelaEscala.voltas(0f, 0.05f, 8f), 1e-4f)
        assertEquals(8f, TelaEscala.voltas(1f, 0.05f, 8f), 1e-3f)
        assertEquals(8f, TelaEscala.voltas(3f, 0.05f, 8f), 1e-3f)
        for (v in listOf(0.05f, 0.25f, 0.7f, 1.5f, 5f, 8f)) {
            assertEquals(v, TelaEscala.voltas(TelaEscala.curso(v, 0.05f, 8f), 0.05f, 8f), 0.002f)
        }
    }

    @Test
    fun soAceitaNomeDeImagemDoApp() {
        assertTrue(ImagensEscala.nomeValido("camara-fria"))
        for (nome in listOf("", "../vistas/x", "a/b", "a.webp", "A", "x".repeat(41))) assertFalse(ImagensEscala.nomeValido(nome))
        for (nome in listOf("camara-fria", "camara-fria-mascaras")) assertTrue(File("src/main/assets/cenas/$nome.webp").exists())
    }
}
