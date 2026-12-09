package app.refrigeracao.campo.relogio.complicacoes

import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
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
        assertEquals("4,1", Medida.EV.valor(LeiturasDemo, true))
        assertEquals("43,3", Medida.CO.valor(LeiturasDemo, true))
        assertEquals(43.3f, Medida.CO.nivel(LeiturasDemo, true), 0.01f)
        assertEquals("119 psi", Medida.BAIXA.longo("119"))
        assertEquals("R410A", Medida.FLUIDO.valor(LeiturasDemo, true))
        assertEquals("R410A", Medida.FLUIDO.longo("R410A"))
    }

    @Test
    fun nivelDosArcosEAneis() {
        assertEquals(119f, Medida.BAIXA.nivel(LeiturasDemo, true), 0.01f)
        assertEquals(336f, Medida.ALTA.nivel(LeiturasDemo, true), 0.01f)
        // Sem leitura: no começo da escala.
        assertEquals(0f, Medida.BAIXA.nivel(null, true), 0f)
        assertEquals(0f, Medida.SA.nivel(LeiturasDemo, false), 0f)
        // Fora da escala: preso nas pontas.
        val alto = LeiturasDemo.copy(manifold = LeiturasDemo.manifold!!.copy(pAlta = 900.0, superaquecimento = -3.0))
        assertEquals(600f, Medida.ALTA.nivel(alto, true), 0f)
        assertEquals(0f, Medida.SA.nivel(alto, true), 0f)
    }

    @Test
    fun progressoDoVacuoAteAMeta() {
        assertEquals(0.0, Medida.progressoVacuo(25_000.0), 0.01)
        assertEquals(0.0, Medida.progressoVacuo(80_000.0), 0.01)
        assertEquals(100.0, Medida.progressoVacuo(500.0), 0.01)
        assertEquals(100.0, Medida.progressoVacuo(300.0), 0.01)
        // 1.250 µ: escala logarítmica, ~77 % do caminho.
        assertEquals(76.6, Medida.progressoVacuo(1_250.0), 0.5)
        assertEquals(76.6f, Medida.VACUO.nivel(LeiturasDemo, true), 0.5f)
    }

    @Test
    fun tendenciaGuardaUmPontoA5sPor10Min() {
        Tendencia.zerar()
        var t = 0L
        repeat(200) { Tendencia.anotar(LeiturasDemo, t); t += 1_000L }
        assertEquals(40, Tendencia.pontos().size)
        repeat(1_000) { Tendencia.anotar(LeiturasDemo, t); t += 1_000L }
        // Só os últimos 10 minutos.
        assertEquals(121, Tendencia.pontos().size)
        assertEquals(Tendencia.Modo.PRESSOES, Tendencia.modo(Tendencia.pontos()))
        val bmp = Tendencia.desenhar(Tendencia.pontos(), t)
        assertEquals(600, bmp.width)
    }

    @Test
    fun escalaDoGraficoComFolgaENaN() {
        val ys = Tendencia.escala(listOf(100f, Float.NaN, 110f), 0f, 1f, 6f)
        assertEquals(1f, ys[0], 0.001f)
        assertTrue(ys[1].isNaN())
        assertEquals(0f, ys[2], 0.001f)
        // Variação menor que a folga: fica no meio, sem exagerar o ruído.
        val quase = Tendencia.escala(listOf(100f, 101f), 0f, 1f, 6f)
        assertEquals(0.5833f, quase[0], 0.001f)
        assertEquals(0.4167f, quase[1], 0.001f)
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
