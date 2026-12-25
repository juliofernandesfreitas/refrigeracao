package app.refrigeracao.campo.relogio.dados

import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Nivel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** Ligação pela internet (4G ou Wi-Fi do relógio): espera mais antes de "sem sinal". */
@RunWith(RobolectricTestRunner::class)
class CelularTest {
    @Before
    fun comecarDoZero() = Celular.limpar()

    @Test
    fun bluetoothFicaSemSinalDepoisDe5s() {
        Celular.receber("""{"v":1,"t":1}""", agora = 1_000L)
        assertFalse(Celular.leituras.value!!.internet)
        assertTrue(Celular.ligado(5_000L))
        assertFalse(Celular.ligado(6_500L))
    }

    @Test
    fun internetEspera15s() {
        Celular.receber("""{"v":1,"t":1,"internet":true}""", agora = 1_000L)
        assertTrue(Celular.leituras.value!!.internet)
        assertTrue(Celular.ligado(12_000L))
        assertFalse(Celular.ligado(16_500L))
    }

    @Test
    fun mensagemAtrasadaNaoViraAoVivo() {
        Celular.receber("""{"v":1,"t":100000}""", agora = 100_500L)
        val chegada = Celular.ultimaChegada.value
        // Chegou 30 s depois de sair do celular (atraso da internet): ignora, continua valendo a anterior.
        Celular.receber("""{"v":1,"t":101000,"manifold":{"conectado":true,"pBaixa":50.0}}""", agora = 131_000L)
        assertTrue(Celular.leituras.value!!.momento == 100000L)
        assertTrue(Celular.ultimaChegada.value == chegada)
    }

    @Test
    fun mensagemForaDeOrdemNaoSubstituiAMaisNova() {
        Celular.receber("""{"v":1,"t":200000}""", agora = 200_100L)
        Celular.receber("""{"v":1,"t":199000}""", agora = 200_200L)
        assertTrue(Celular.leituras.value!!.momento == 200000L)
    }

    @Test
    fun atrasoPeloBluetoothDescontaADiferencaDosRelogios() {
        // O relógio está 3 s adiantado em relação ao celular: isso não é atraso.
        for (i in 0..5) Celular.receber("""{"v":1,"t":${100_000 + i * 1000}}""", agora = 103_100L + i * 1000)
        assertEquals(0L, Celular.idade(108_100L))
        // Esta demorou 9 s no caminho.
        Celular.receber("""{"v":1,"t":106000}""", agora = 118_100L)
        assertEquals(9_000L, Celular.idade(118_100L))
        assertEquals(11_000L, Celular.idade(120_100L))
    }

    private val situacao = """{"estado":"rodando","inicio":5,"decorridoMs":61000,"inicial":300.0,"atual":299.1,"semLeitura":true,"falhas":1,"falhaMs":7000,"maiorFalhaMs":7000}"""
    private val pronto = """{"estado":"pronto","inicio":null,"decorridoMs":0,"inicial":null,"atual":null,"semLeitura":false,"falhas":0,"falhaMs":0,"maiorFalhaMs":0}"""
    private val ajustes = """{"alertasAtivos":true,"hpMax":450,"lpMin":20,"shMin":3,"shMax":15,"scMin":2,"scMax":12,"estanqLimite":5,"estanqDuracaoMin":15,"estanqLado":"LP","vacuoMeta":500,"vacuoRegressivo":true,"vacuoDuracaoMin":30}"""

    @Test
    fun leOsTestesDoPacote() {
        Celular.receber(
            """{"v":1,"t":1,"testes":{"estanqueidade":$situacao,"vacuo":$pronto,"ajustes":$ajustes,
            "eventos":[{"id":"hpMax-5","chave":"hpMax","nivel":"Perigo","titulo":"Pressão alta (HP)","detalhe":"460,0 psi","momento":5,"valor":"460,0 psi","limite":"limite: 450,0"}],
            "ultimoComando":{"id":"k1","ok":false,"motivo":"Sem leitura de pressão"}}}""",
            agora = 1_000L,
        )
        val t = Celular.leituras.value!!.testes!!
        assertEquals(SituacaoCelular(EstadoTeste.Rodando, 5L, 61_000L, 300.0, 299.1, true, 7_000L), t.estanqueidade)
        assertEquals(SituacaoCelular(EstadoTeste.Pronto, null, 0L, null, null, false, 0L), t.vacuo)
        assertEquals("LP", t.ajustes.estanqLado)
        assertEquals(450.0, t.ajustes.hpMax, 0.0)
        assertEquals("hpMax-5", t.eventos.single().id)
        assertEquals(Nivel.Perigo, t.eventos.single().nivel)
        assertEquals(RespostaComando("k1", false, "Sem leitura de pressão"), t.ultimoComando)
    }

    @Test
    fun testesMalformadosNaoDerrubamAsLeituras() {
        Celular.receber("""{"v":1,"t":1,"manifold":{"conectado":true,"pBaixa":50.0},"testes":{"estanqueidade":7}}""", agora = 1_000L)
        assertEquals(50.0, Celular.leituras.value!!.manifold!!.pBaixa!!, 0.0)
        assertNull(Celular.leituras.value!!.testes)
    }

    @Test
    fun aMesmaMensagemDuasVezesValeUmaSo() {
        assertNotNull(Celular.receber("""{"v":1,"t":200000}""", agora = 200_100L))
        assertNull(Celular.receber("""{"v":1,"t":200000}""", agora = 200_200L))
    }

    @Test
    fun quedasConfirmadasVemNoPacote() {
        assertEquals(listOf("r-1", "r-2"), Celular.interpretar("""{"v":1,"t":1,"quedasRecebidas":["r-1","r-2"]}""").quedasRecebidas)
        assertEquals(emptyList<String>(), Celular.interpretar("""{"v":1,"t":1}""").quedasRecebidas)
    }

    @Test
    fun alicateComLeituraSemLeituraEAusente() {
        val a = Celular.interpretar(
            """{"v":1,"t":1,"alicate":{"conectado":true,"posicao":"aac","funcao":"Corrente alternada","texto":"12,34","valor":12.34,
               "unidade":"A","casas":2,"escala":20,"min":9.0,"max":15.0,"auto":true,"avisos":["HOLD","NOVO"]}}""",
        ).alicate!!
        assertEquals(Alicate(true, "aac", "Corrente alternada", "12,34", 12.34, "A", 2, 20.0, 9.0, 15.0, true, setOf("HOLD", "NOVO")), a)
        assertEquals(Alicate(true), Celular.interpretar("""{"v":1,"t":1,"alicate":{"conectado":true}}""").alicate)
        assertNull(Celular.interpretar("""{"v":1,"t":1}""").alicate)
    }

    @Test
    fun peloServidorValeComoInternetMesmoSemOCelularDizer() {
        Celular.receber("""{"v":1,"t":1000}""", agora = 1_100L, porInternet = true)
        assertTrue(Celular.leituras.value!!.internet)
        assertEquals(0L, Celular.ultimaBluetooth)
        assertTrue(Celular.ligado(12_000L))
    }

    @Test
    fun soPedeAoServidorQuandoOBluetoothSome() {
        // Acabou de abrir: dá tempo de o Bluetooth chegar.
        assertFalse(Celular.precisaDoServidor(agora = 14_000L, visivelDesde = 10_000L))
        assertTrue(Celular.precisaDoServidor(agora = 15_500L, visivelDesde = 10_000L))
        Celular.receber("""{"v":1,"t":16000}""", agora = 16_000L)
        assertFalse(Celular.precisaDoServidor(agora = 17_000L, visivelDesde = 10_000L))
        // Leitura que veio pela internet não conta como Bluetooth: continua pedindo.
        Celular.receber("""{"v":1,"t":21000,"internet":true}""", agora = 21_500L)
        assertTrue(Celular.precisaDoServidor(agora = 21_600L, visivelDesde = 10_000L))
        // Voltou para perto: para de pedir.
        Celular.receber("""{"v":1,"t":23000}""", agora = 23_000L)
        assertFalse(Celular.precisaDoServidor(agora = 23_100L, visivelDesde = 10_000L))
    }

    @Test
    fun mesmaLeituraPelosDoisCaminhosValeUmaVez() {
        assertNotNull(Celular.receber("""{"v":1,"t":5000}""", agora = 5_200L, porInternet = true))
        assertNull(Celular.receber("""{"v":1,"t":5000,"internet":true}""", agora = 5_900L))
    }
}
