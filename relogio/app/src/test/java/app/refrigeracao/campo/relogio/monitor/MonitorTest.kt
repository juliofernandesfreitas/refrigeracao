package app.refrigeracao.campo.relogio.monitor

import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.Manifold
import app.refrigeracao.campo.relogio.dados.Vacuometro
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MonitorTest {
    private fun novo() = Monitor(Ajustes(ArmazemMemoria()))
    private fun l(lp: Double? = 100.0, hp: Double? = 300.0, sh: Double? = 6.0, sc: Double? = 5.0, micron: Double? = null) =
        Leituras(0, Manifold(true, pBaixa = lp, pAlta = hp, superaquecimento = sh, subresfriamento = sc), micron?.let { Vacuometro(true, it) })

    @Test fun cronometroPausaRetomaZera() {
        val c = Cronometro()
        c.iniciar(1_000); assertEquals(5L, c.segundos(6_000))
        c.pausar(6_000); assertEquals(5L, c.segundos(60_000)); assertTrue(c.pausado)
        c.iniciar(10_000); assertEquals(8L, c.segundos(13_000))
        c.zerar(); assertEquals(0L, c.segundos(99_000)); assertFalse(c.iniciado)
    }

    @Test fun estatisticaMinMediaMax() {
        val m = novo()
        m.registrar(l(lp = 100.0), 1_000); m.registrar(l(lp = 110.0), 2_000); m.registrar(l(lp = 120.0), 3_000)
        val e = m.estatistica(Canal.LP)!!
        assertEquals(100.0, e.min, 1e-6); assertEquals(110.0, e.media, 1e-6); assertEquals(120.0, e.max, 1e-6)
        m.zerarMonitoramento(2_500)
        assertEquals(120.0, m.estatistica(Canal.LP)!!.min, 1e-6)
    }

    @Test fun historicoNaoInventaValores() {
        val h = Historico(3)
        h.adicionar(l(lp = 1.0), 1); h.adicionar(l(lp = null), 2); h.adicionar(l(lp = 3.0), 3); h.adicionar(l(lp = 4.0), 4)
        val s = h.serie(Canal.LP, 0)
        assertEquals(3, s.valores.size)
        assertTrue(s.valores[0].isNaN())
        assertEquals(4f, s.ultimo())
        h.adicionar(l(lp = 9.0), 4) // instante repetido: descartado
        assertEquals(4f, h.serie(Canal.LP, 0).ultimo())
    }

    @Test fun alertaSoQuandoEntraNaCondicao() {
        val m = novo()
        m.ajustes.limiteHpMax = 350.0
        m.registrar(l(hp = 360.0), 1_000); m.registrar(l(hp = 365.0), 2_000)
        assertEquals(1, m.alertas.eventos.count { it.chave == "hpMax" })
        m.registrar(l(hp = 300.0), 3_000); m.registrar(l(hp = 400.0), 4_000)
        assertEquals(2, m.alertas.eventos.count { it.chave == "hpMax" })
        m.ajustes.alertasAtivos = false
        m.registrar(l(hp = 300.0), 5_000); m.registrar(l(hp = 400.0), 6_000)
        assertEquals(2, m.alertas.eventos.count { it.chave == "hpMax" })
    }

    @Test fun estanqueidadeAprovaEReprova() {
        val m = novo()
        m.ajustes.estanqDuracaoMin = 1; m.ajustes.estanqLimite = 5.0
        m.registrar(l(hp = 300.0), 0)
        assertTrue(m.estanqueidade.alternar(0))
        m.registrar(l(hp = 298.0), 30_000)
        assertEquals(-2.0, m.estanqueidade.delta()!!, 1e-6)
        m.registrar(l(hp = 298.0), 61_000)
        assertEquals(EstadoTeste.Aprovado, m.estanqueidade.estado)

        m.estanqueidade.alternar(62_000)
        m.registrar(l(hp = 290.0), 70_000)
        assertTrue(m.alertas.eventos.any { it.chave == "estanq.queda" })
        m.tique(130_000)
        assertEquals(EstadoTeste.Reprovado, m.estanqueidade.estado)
    }

    @Test fun estanqueidadePrecisaDeLeitura() {
        val m = novo()
        assertFalse(m.estanqueidade.alternar(0))
        assertEquals(EstadoTeste.Pronto, m.estanqueidade.estado)
    }

    @Test fun vacuoRegressivoConcluiEAvisaMeta() {
        val m = novo()
        m.ajustes.vacuoDuracaoMin = 1; m.ajustes.vacuoMeta = 500.0; m.vacuo.mudarModo(true)
        m.registrar(l(micron = 900.0), 0)
        m.vacuo.alternar(0)
        assertEquals(60L, m.vacuo.tempoMostrado(0))
        m.registrar(l(micron = 450.0), 20_000)
        assertTrue(m.alertas.eventos.any { it.chave == "vacuo.meta" })
        assertEquals(40L, m.vacuo.tempoMostrado(20_000))
        m.vacuo.alternar(20_000) // pausa
        assertEquals(40L, m.vacuo.tempoMostrado(50_000))
        m.vacuo.alternar(50_000) // retoma
        m.tique(90_000)
        assertTrue(m.vacuo.concluido)
        assertTrue(m.alertas.eventos.any { it.chave == "vacuo.fim" })
        m.vacuo.mudarModo(false); m.vacuo.zerar(); m.vacuo.alternar(100_000)
        assertEquals(5L, m.vacuo.tempoMostrado(105_000))
    }

    @Test fun tendenciaDoVacuo() {
        val m = novo()
        m.registrar(l(micron = 900.0), 0); m.registrar(l(micron = 700.0), 30_000)
        assertEquals(-200.0, m.vacuo.tendencia(30_000)!!, 1e-6)
    }

    @Test fun elevacaoExigeIsolamentoEDetectaPerda() {
        val m = novo()
        m.ajustes.elevLimite = 500.0
        m.registrar(l(micron = 400.0), 0)
        assertFalse(m.elevacao.alternar(0))
        m.elevacao.isolada = true
        assertTrue(m.elevacao.alternar(0))
        m.registrar(l(micron = 600.0), 60_000)
        assertEquals(200.0, m.elevacao.delta()!!, 1e-6)
        assertEquals(200.0, m.elevacao.taxa(60_000)!!, 1e-6)
        m.registrar(l(micron = 950.0), 120_000)
        assertEquals(EstadoTeste.Reprovado, m.elevacao.estado)
        assertTrue(m.alertas.eventos.any { it.chave == "elev.perda" })
        m.elevacao.zerar()
        assertNull(m.elevacao.inicial)
    }

    @Test fun ajustesGravamSozinhos() {
        val a = ArmazemMemoria()
        Ajustes(a).tema = "GARMIN_05"
        assertEquals("GARMIN_05", Ajustes(a).tema)
    }
}
