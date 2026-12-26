package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Test

class DiarioAberturaTest {
    private val comeco = "app +0 ms: abertura pedida (simulador)\n"

    @Test
    fun dizComoAUltimaAberturaTerminou() {
        assertEquals("nada", DiarioAbertura.situacao(""))
        assertEquals("interrompida", DiarioAbertura.situacao(comeco + "motor +5 ms: montando o programa de desenho\n"))
        // Avisou que abriu, mas caiu antes de a placa terminar um quadro.
        assertEquals("interrompida", DiarioAbertura.situacao(comeco + "app +9 ms: ABRIU\nmotor +9 ms: desenhando o primeiro quadro\n"))
        assertEquals("abriu", DiarioAbertura.situacao(comeco + "app +9 ms: ABRIU\nmotor +20 ms: primeiro quadro terminado pela placa de video\n"))
        assertEquals("falhou", DiarioAbertura.situacao(comeco + "app +9 ms: NAO ABRIU: open_timeout\nmotor +10 ms: x\n"))
        assertEquals("abriu", DiarioAbertura.situacao(comeco + "app +9 ms: FECHADO\n"))
    }

    @Test
    fun tiraDoRastroSoOsTextosQueAjudam() {
        val bytes = "\u0001SIGSEGV\u0000/vendor/lib64/hw/vulkan.adreno.so\u0002abcdefgh\u0000vkCreateGraphicsPipelines\u0000".toByteArray()
        assertEquals(
            listOf("SIGSEGV", "/vendor/lib64/hw/vulkan.adreno.so", "vkCreateGraphicsPipelines"),
            DiarioAbertura.trechosUteis(bytes)
        )
    }
}
