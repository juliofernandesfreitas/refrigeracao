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

    @Test
    fun corVemEmHexadecimal() {
        assertEquals(0xFFDC2626.toInt(), TelaEscala.corHex("#DC2626"))
        for (ruim in listOf("", "DC2626", "#DC26", "#GG2626", "rgb(1,2,3)")) assertEquals(null, TelaEscala.corHex(ruim))
    }

    @Test
    fun cadaPecaDaBarraTemMiniatura() {
        val nomes = listOf("compressor", "compressor-semi", "condensador", "tanque-liquido", "filtro-secador", "visor-liquido",
            "solenoide", "expansao", "evaporador")
        for (nome in nomes) assertTrue(nome, ImagensEscala.nomeValido(nome) && File("src/main/assets/cenas/pecas/$nome.webp").exists())
    }

    @Test
    fun emPeUsaOCaminhoDoOutroArranjo() {
        fun mapa(largura: Float, altura: Float) = MapaEscala(largura, altura, 50f, floatArrayOf(0f, 1f), floatArrayOf(0f, 1f), intArrayOf(0, 0), emptyList())
        fun peca(saida: Float) = listOf(PecaBarra("condensador", "Condensador", "condensador", 0, 0, AlertaPeca.NENHUM, saida))
        val soDeitada = TelaEscala("camara-fria", emptyList(), emptyList(), 1f, 0.5f, 2f, "", false, null, peca(10f), mapa(3f, 2f))
        val dupla = soDeitada.copy(emPe = CaminhoEmPe(null, peca(20f), mapa(2f, 3f)))
        assertEquals(20f, dupla.paraTela(true).pecas[0].saida, 0f)
        assertEquals(3f, dupla.paraTela(true).mapa!!.altura, 0f)
        assertEquals(dupla, dupla.paraTela(false))
        assertEquals(soDeitada, soDeitada.paraTela(true))
    }
}
