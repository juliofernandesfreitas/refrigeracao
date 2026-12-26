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

    private fun campo(n: Int, corpo: ByteArray) = byteArrayOf(((n shl 3) or 2).toByte(), corpo.size.toByte()) + corpo
    private fun numero(n: Int, v: Int) = byteArrayOf((n shl 3).toByte(), v.toByte())
    private fun thread(id: Int, nome: String, arquivo: String, funcao: String) =
        // Campo 16: a chave ocupa dois bytes.
        (numero(1, id) + campo(2, campo(2, nome.toByteArray()) + campo(4, numero(1, 0x1f) + campo(4, funcao.toByteArray()) + campo(6, arquivo.toByteArray()))))
            .let { byteArrayOf(0x82.toByte(), 1, it.size.toByte()) + it }

    @Test
    fun tiraDoRastroSoAPilhaDaThreadQueCaiu() {
        val bytes = numero(6, 7) + campo(10, numero(1, 11) + campo(2, "SIGSEGV".toByteArray())) +
            thread(3, "main", "/system/lib64/libc.so", "poll") +
            thread(7, "desenho", "/vendor/lib64/hw/vulkan.adreno.so", "compilar")
        assertEquals(listOf("SIGSEGV", "thread desenho", "vulkan.adreno.so 1f compilar"), RastroNativo.resumir(bytes))
        assertEquals(emptyList<String>(), RastroNativo.resumir(bytes.copyOf(bytes.size - 5)))
        assertEquals(emptyList<String>(), RastroNativo.resumir("lixo qualquer".toByteArray()))
    }
}
