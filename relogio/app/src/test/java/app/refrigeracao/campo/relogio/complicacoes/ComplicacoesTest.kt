package app.refrigeracao.campo.relogio.complicacoes

import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Números das complicações e quando avisar o mostrador. */
@RunWith(RobolectricTestRunner::class)
class ComplicacoesTest {
    @Before
    fun limpar() = Complicacoes.zerar()

    @Test
    fun valoresFormatados() {
        assertEquals("119", Medida.BAIXA.valor(LeiturasDemo, true))
        assertEquals("336", Medida.ALTA.valor(LeiturasDemo, true))
        assertEquals("5,4", Medida.SA.valor(LeiturasDemo, true))
        assertEquals("5,3", Medida.SR.valor(LeiturasDemo, true))
        assertEquals("1.250", Medida.VACUO.valor(LeiturasDemo, true))
        assertEquals("119 psi", Medida.BAIXA.longo("119"))
    }

    @Test
    fun semCelularOuDesligadoMostraTracos() {
        assertEquals("--", Medida.BAIXA.valor(null, true))
        assertEquals("--", Medida.BAIXA.valor(LeiturasDemo, false))
        val semManifold = LeiturasDemo.copy(manifold = LeiturasDemo.manifold!!.copy(conectado = false))
        assertEquals("--", Medida.ALTA.valor(semManifold, true))
        assertEquals("1.250", Medida.VACUO.valor(semManifold, true))
        assertEquals("Pressão de baixa: sem leitura", Medida.BAIXA.longo("--"))
    }

    @Test
    fun avisaSoOQueMudouENoMaximoACada3s() {
        val json = { pb: Int -> """{"v":1,"t":1,"manifold":{"conectado":true,"pBaixa":$pb,"pAlta":336},"vacuometro":{"conectado":true,"micron":900}}""" }
        Celular.receber(json(119), agora = 10_000L)
        assertEquals(Medida.entries.toList(), Complicacoes.mudancas(10_000L))
        // Mesmo número: nada.
        Celular.receber(json(119), agora = 14_000L)
        assertNull(Complicacoes.mudancas(14_000L))
        // Mudou: só a baixa é avisada.
        Celular.receber(json(125), agora = 15_000L)
        assertEquals(listOf(Medida.BAIXA), Complicacoes.mudancas(15_000L))
        // Mudou de novo, mas cedo demais (menos de 3 s): fica para a próxima mensagem.
        Celular.receber(json(130), agora = 16_000L)
        assertNull(Complicacoes.mudancas(16_000L))
        Celular.receber(json(130), agora = 18_100L)
        assertEquals(listOf(Medida.BAIXA), Complicacoes.mudancas(18_100L))
    }
}
