package app.refrigeracao.campo.relogio.monitor

import app.refrigeracao.campo.relogio.dados.AjustesCelular
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.Manifold
import app.refrigeracao.campo.relogio.dados.RespostaComando
import app.refrigeracao.campo.relogio.dados.SituacaoCelular
import app.refrigeracao.campo.relogio.dados.TestesCelular
import app.refrigeracao.campo.relogio.dados.Vacuometro
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Com o celular mandando o estado dos testes, o relógio só mostra e manda comandos. */
@RunWith(RobolectricTestRunner::class)
class EspelhoTest {
    private val enviados = ArrayList<JSONObject>()
    private val m = Monitor(Ajustes(ArmazemMemoria())).apply { envia = EnviaComando { enviados.add(JSONObject(it)) } }
    private val padrao = AjustesCelular.de(m.ajustes)
    private fun sit(e: EstadoTeste, ms: Long = 0L, inicial: Double? = null, atual: Double? = null, semLeitura: Boolean = false) =
        SituacaoCelular(e, 0L, ms, inicial, atual, semLeitura, 0L)

    private fun testes(
        estanq: SituacaoCelular = sit(EstadoTeste.Pronto), vacuo: SituacaoCelular = sit(EstadoTeste.Pronto),
        ajustes: AjustesCelular = padrao,
        eventos: List<Evento> = emptyList(), resposta: RespostaComando? = null,
    ) = TestesCelular(estanq, vacuo, ajustes, eventos, resposta)

    private fun chega(agora: Long, t: TestesCelular?, hp: Double? = 300.0, micron: Double? = 400.0) = m.receberDoCelular(
        Leituras(agora, Manifold(true, pBaixa = 100.0, pAlta = hp, superaquecimento = 6.0, subresfriamento = 5.0), Vacuometro(true, micron), testes = t), agora,
    )

    @Test fun iniciarMandaComandoESoAndaComAConfirmacao() {
        chega(0, testes())
        assertEquals(FonteTestes.Celular, m.fonte)
        assertTrue(m.estanqueidade.alternar(1_000))
        val c = enviados.single()
        assertEquals("teste", c.getString("tipo")); assertEquals("estanqueidade", c.getString("teste")); assertEquals("iniciar", c.getString("acao"))
        assertEquals(1_000L, c.getLong("t"))
        assertEquals(EstadoTeste.Pronto, m.estanqueidade.estado)
        assertEquals("Confirmando…", m.aviso)
        assertFalse(m.estanqueidade.alternar(1_200)) // segundo toque antes da resposta não manda de novo
        assertEquals(1, enviados.size)
        chega(2_000, testes(sit(EstadoTeste.Rodando, 500, 300.0, 300.0), resposta = RespostaComando(c.getString("id"), true, null)))
        assertEquals(EstadoTeste.Rodando, m.estanqueidade.estado)
        assertEquals(300.0, m.estanqueidade.p0!!, 0.0)
        assertEquals(3L, m.estanqueidade.cronometro.segundos(4_500)) // anda sozinho entre os pacotes
        assertNull(m.aviso)
    }

    @Test fun osOutrosBotoesMandamPausarRetomarEZerar() {
        chega(0, testes(sit(EstadoTeste.Rodando, 5_000, 300.0, 300.0)))
        m.estanqueidade.alternar(1)
        chega(1_000, testes(sit(EstadoTeste.Pausado, 5_000, 300.0, 300.0), resposta = RespostaComando(enviados.last().getString("id"), true, null)))
        assertEquals(5L, m.estanqueidade.cronometro.segundos(60_000))
        m.estanqueidade.alternar(1_001)
        chega(2_000, testes(sit(EstadoTeste.Rodando, 5_000, 300.0, 300.0), resposta = RespostaComando(enviados.last().getString("id"), true, null)))
        m.estanqueidade.zerar(2_001)
        assertEquals(listOf("pausar", "retomar", "zerar"), enviados.map { it.getString("acao") })
        assertEquals(EstadoTeste.Rodando, m.estanqueidade.estado)
    }

    @Test fun trocarOLadoNoMeioNaoInventaQueda() {
        val lp = padrao.copy(estanqLado = "LP")
        chega(0, testes(sit(EstadoTeste.Rodando, 5_000, 300.0, 299.0), ajustes = lp))
        assertEquals(-1.0, m.estanqueidade.delta()!!, 0.001) // o baixo está em 100 psi, mas o teste é do lado de alta
        assertFalse(m.estanqueidade.queda())
        chega(1_000, testes(sit(EstadoTeste.Rodando, 6_000, 300.0, 299.0, semLeitura = true), ajustes = lp))
        assertNull(m.estanqueidade.delta())
    }

    @Test fun trocarOLadoNoMeioMantemOGraficoEONome() {
        chega(0, testes(sit(EstadoTeste.Rodando, 5_000, 300.0, 299.0).copy(canal = Canal.HP), ajustes = padrao.copy(estanqLado = "LP")))
        m.ajustes.estanqLado = "LP"
        assertEquals(Canal.HP, m.estanqueidade.canal)
        chega(1_000, testes())
        assertEquals(Canal.LP, m.estanqueidade.canal)
    }

    @Test fun iniciarLevaOsAjustes() {
        chega(0, testes())
        m.ajustes.estanqLado = "LP"
        m.estanqueidade.alternar(1_000)
        assertEquals("LP", enviados.single { it.getString("tipo") == "teste" }.getJSONObject("ajustes").getString("estanqLado"))
    }

    @Test fun semSinalApagaOsNumerosMasNaoOResultado() {
        chega(0, testes(sit(EstadoTeste.Rodando, 5_000, 300.0, 299.0), sit(EstadoTeste.Rodando)))
        m.semSinal = true
        assertNull(m.estanqueidade.atual()); assertNull(m.vacuo.micron())
        val c = app.refrigeracao.campo.relogio.temas.Contexto(m, m.ultima!!, 9_000, ligado = false, demo = false, bateriaRelogio = null)
        assertEquals("Sem sinal" to Nivel.Aviso, app.refrigeracao.campo.relogio.temas.novos.situacaoEstanq(c)) // e não "Estável"
        assertNull(c.m!!.pAlta); assertNull(c.micron)
        chega(9_000, testes(sit(EstadoTeste.Aprovado, 5_000, 300.0, 299.0)))
        assertFalse(m.semSinal)
        m.semSinal = true
        assertEquals(299.0, m.estanqueidade.atual()!!, 0.0)
    }

    @Test fun semRespostaMandaConferir() {
        chega(0, testes())
        m.estanqueidade.alternar(1_000)
        m.tique(8_999); assertEquals("Confirmando…", m.aviso)
        m.tique(9_000); assertEquals("Sem confirmação: veja se começou", m.aviso)
        assertEquals(EstadoTeste.Pronto, m.estanqueidade.estado)
        m.tique(20_000); assertNull(m.aviso)
    }

    @Test fun recusaMostraOMotivo() {
        chega(0, testes(), hp = null)
        m.estanqueidade.alternar(1_000)
        chega(2_000, testes(resposta = RespostaComando(enviados.last().getString("id"), false, "Sem leitura de pressão")), hp = null)
        assertEquals("Sem leitura de pressão", m.aviso)
    }

    @Test fun oRelogioNaoJulgaNada() {
        chega(0, testes(sit(EstadoTeste.Rodando, 0, 300.0, 300.0), sit(EstadoTeste.Rodando, 0, 400.0, 400.0)))
        m.tique(3_600_000)
        assertEquals(EstadoTeste.Rodando, m.estanqueidade.estado)
        assertFalse(m.vacuo.concluido)
        assertTrue(m.alertas.eventos.isEmpty())
        // O tempo mostrado para na duração do teste, como no celular.
        assertEquals(15 * 60L, m.estanqueidade.cronometro.segundos(3_600_000))
    }

    @Test fun celularAntigoNaoComecaTeste() {
        chega(0, null)
        assertEquals(FonteTestes.CelularAntigo, m.fonte)
        assertFalse(m.estanqueidade.alternar(1_000))
        m.vacuo.alternar(1_000)
        assertFalse(m.vacuo.cronometro.rodando)
        assertTrue(enviados.isEmpty())
        assertEquals("Atualize o app do celular", m.aviso)
    }

    @Test fun celularAntigoContinuaComOsAlertasDoRelogio() {
        m.ajustes.limiteHpMax = 250.0
        chega(0, null)
        assertEquals("hpMax", m.alertas.eventos.single().chave)
    }

    @Test fun inconclusivoEResultadoCongelado() {
        chega(0, testes(sit(EstadoTeste.Inconclusivo, 900_000, 300.0, 299.0), sit(EstadoTeste.Inconclusivo, 1, 400.0, 400.0)), hp = 100.0)
        assertEquals(EstadoTeste.Inconclusivo, m.estanqueidade.estado)
        assertEquals(EstadoTeste.Inconclusivo, m.vacuo.estado)
        assertEquals(-1.0, m.estanqueidade.delta()!!, 1e-9) // o do fim do teste, não o de agora
    }

    @Test fun ajusteDiferenteVaiUmaVezSo() {
        m.ajustes.limiteHpMax = 300.0
        val antigo = AjustesCelular.de(Ajustes(ArmazemMemoria()))
        chega(0, testes(ajustes = antigo)); chega(1_000, testes(ajustes = antigo)); chega(2_000, testes(ajustes = antigo))
        assertEquals("ajustes", enviados.single().getString("tipo"))
        assertEquals(300.0, enviados.single().getJSONObject("ajustes").getDouble("hpMax"), 0.0)
        assertEquals(13, enviados.single().getJSONObject("ajustes").length())
        chega(3_000, testes(ajustes = AjustesCelular.de(m.ajustes)))
        assertEquals(1, enviados.size)
    }

    @Test fun ajusteMudadoVaiAntesDoInicio() {
        chega(0, testes())
        m.ajustes.estanqDuracaoMin = 30
        m.estanqueidade.alternar(500)
        assertEquals(listOf("ajustes", "teste"), enviados.map { it.getString("tipo") })
    }

    @Test fun eventosDoCelularEntramUmaVezEOLimparVale() {
        val a = Evento("hpMax", Nivel.Perigo, "Pressão alta (HP)", "460,0 psi", 500)
        val b = Evento("estanq.fim", Nivel.Ok, "Estanqueidade aprovada", "ΔP: 0,0 psi", 900)
        val avisados = ArrayList<String>()
        m.alertas.aoAvisar = { avisados.add(it.chave) }
        m.ajustes.limiteHpMax = 250.0 // só o celular publica
        val aj = AjustesCelular.de(m.ajustes)
        chega(1_000, testes(ajustes = aj, eventos = listOf(a)))
        chega(2_000, testes(ajustes = aj, eventos = listOf(b, a)))
        assertEquals(listOf("estanq.fim", "hpMax"), m.alertas.eventos.map { it.chave })
        assertEquals(listOf("hpMax", "estanq.fim"), avisados)
        assertEquals(listOf("hpMax"), m.alertas.ativas.toList())
        m.alertas.limpar()
        chega(3_000, testes(ajustes = aj, eventos = listOf(b, a)))
        assertTrue(m.alertas.eventos.isEmpty())
    }

    @Test fun aDemonstracaoSaiQuandoOCelularChega() {
        m.registrar(Leituras(0, Manifold(true, pAlta = 300.0)), 0)
        m.estanqueidade.alternar(0)
        assertEquals(EstadoTeste.Rodando, m.estanqueidade.estado)
        chega(1_000, null)
        assertEquals(EstadoTeste.Pronto, m.estanqueidade.estado)
        assertEquals(1, m.historico.tamanho)
    }

    @Test fun eventoNoPacoteAvisaUmaVezMesmoReabrindoOApp() {
        val a = Evento("hpMax", Nivel.Perigo, "Pressão alta (HP)", "460,0 psi", 500)
        val armazem = ArmazemMemoria()
        val avisados = ArrayList<String>()
        repeat(2) {
            val mon = Monitor(Ajustes(armazem)).apply { alertas.aoAvisar = { avisados.add(it.id) } }
            for (s in 1..3) mon.receberDoCelular(Leituras(s * 1000L, testes = testes(eventos = listOf(a))), s * 1000L)
            assertEquals(1, mon.alertas.eventos.size)
        }
        assertEquals(listOf(a.id), avisados)
    }

    @Test fun eventoVelhoEntraNaListaSemAvisar() {
        val avisados = ArrayList<String>()
        m.alertas.aoAvisar = { avisados.add(it.id) }
        val agora = 40 * 60_000L
        chega(agora, testes(eventos = listOf(Evento("vacuo.fim", Nivel.Ok, "Evacuação concluída", "", agora - 30 * 60_000L - 1))))
        assertEquals(1, m.alertas.eventos.size)
        assertTrue(avisados.isEmpty())
    }

    @Test fun avisadorLembraOsUltimos50() {
        val av = Avisador(ArmazemMemoria())
        val ev = List(60) { Evento("k", Nivel.Aviso, "", "", it.toLong()) }
        ev.forEach { assertEquals(1, av.novos(listOf(it), 100).size) }
        assertTrue(av.novos(ev.takeLast(50), 100).isEmpty())
    }

    @Test fun alertaDaDemonstracaoNaoEscondeFimDeTesteAnterior() {
        m.alertas.publicar(Evento("hpMax", Nivel.Perigo, "exemplo", "", 9_000))
        chega(10_000, testes(eventos = listOf(Evento("vacuo.fim", Nivel.Ok, "Evacuação concluída", "", 5_000))))
        assertEquals(listOf("Evacuação concluída"), m.alertas.eventos.map { it.titulo })
    }

    @Test fun celularAntigoNaoRecebeQuedas() {
        val foram = ArrayList<String>()
        m.enviaQuedas = EnviaComando { foram.add(it) }
        val lp = app.refrigeracao.campo.relogio.dados.Manifold(conectado = true)
        m.receberDoCelular(Leituras(1000, lp), 1000)
        m.receberDoCelular(Leituras(20_000, lp), 20_000)
        assertTrue(foram.isEmpty())
        m.receberDoCelular(Leituras(21_000, lp, testes = testes()), 21_000)
        assertEquals(1, foram.size)
    }
}
