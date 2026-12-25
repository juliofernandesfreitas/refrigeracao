package app.refrigeracao.campo.relogio.dados

import app.refrigeracao.campo.relogio.monitor.ArmazemMemoria
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class QuedasTest {
    private val armazem = ArmazemMemoria()
    private var q = Quedas(armazem)
    private val ligado = Leituras(1, Manifold(conectado = true))
    private val desligado = Leituras(1, Manifold(conectado = false))

    private fun mandadas(agora: Long) = q.paraMandar(agora)?.let { JSONObject(it).getJSONArray("quedas") }

    @Test fun semInstrumentoESemTesteNaoEQueda() {
        q.chegou(desligado, 1_000)
        q.chegou(ligado, 60_000)
        assertNull(mandadas(60_000))
    }

    @Test fun comInstrumentoLigadoGeraUmaComADuracaoCerta() {
        q.chegou(ligado, 1_000); q.chegou(ligado, 2_000); q.chegou(ligado, 20_000); q.chegou(ligado, 21_000)
        val l = mandadas(21_000)!!
        assertEquals(1, l.length())
        assertEquals("""{"id":"r-2000","caminho":"bluetooth","inicio":2000,"fim":20000}""", l.getJSONObject(0).toString())
    }

    @Test fun pelaInternetEsperaMais() {
        val net = ligado.copy(internet = true)
        q.chegou(net, 1_000); q.chegou(net, 15_000)
        assertNull(mandadas(15_000))
        q.chegou(net, 40_000)
        assertEquals("internet", mandadas(40_000)!!.getJSONObject(0).getString("caminho"))
    }

    @Test fun insisteAteOCelularConfirmar() {
        q.chegou(ligado, 1_000); q.chegou(ligado, 20_000)
        assertEquals(1, mandadas(20_000)!!.length())
        assertNull(mandadas(25_000))
        assertEquals(1, mandadas(31_000)!!.length())
        q.chegou(ligado.copy(quedasRecebidas = listOf("r-1000")), 32_000 - 11_000)
        assertNull(mandadas(60_000))
    }

    @Test fun quedaNovaNoPacoteQueConfirmaAAnteriorNaoSome() {
        q.chegou(ligado, 1_000); q.chegou(ligado, 20_000)
        q.chegou(ligado.copy(quedasRecebidas = listOf("r-1000")), 40_000)
        assertEquals("r-20000", mandadas(40_000)!!.getJSONObject(0).getString("id"))
        assertEquals(1, JSONObject("{\"q\":" + armazem.ler("quedas.pendentes") + "}").getJSONArray("q").length())
    }

    @Test fun appFechadoNoMeioNaoPerdeAQueda() {
        q.chegou(ligado, 1_000)
        q = Quedas(armazem)
        q.chegou(ligado, 20_000)
        q = Quedas(armazem)
        assertEquals("r-1000", mandadas(20_000)!!.getJSONObject(0).getString("id"))
    }

    @Test fun maisDeDuasHorasEAparelhoDesligado() {
        q.chegou(ligado, 1_000); q.chegou(ligado, 3 * 3_600_000L)
        assertNull(mandadas(3 * 3_600_000L))
    }

    @Test fun soOAlicateLigadoTambemConta() {
        val a = Leituras(1, alicate = Alicate(true))
        q.chegou(a, 1_000); q.chegou(a, 20_000)
        assertEquals(1, mandadas(20_000)!!.length())
    }
}
