package app.refrigeracao.campo.relogio.temas

import app.refrigeracao.campo.relogio.dados.Alicate
import app.refrigeracao.campo.relogio.monitor.Demo
import app.refrigeracao.campo.relogio.temas.comum.Grandeza
import app.refrigeracao.campo.relogio.temas.comum.Onda
import app.refrigeracao.campo.relogio.temas.comum.Selo
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.visorAlicate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class VisorAlicateTest {
    private val aac = Alicate(true, "aac", "Corrente alternada", "12,34", 12.34, "A", 2, 20.0, 10.8, 14.2, auto = true)
    private fun ver(a: Alicate?, semSinal: String? = null, demo: Boolean = false, idade: Long? = null, internet: Boolean = idade != null) = visorAlicate(a, semSinal, demo, idade ?: 0L, internet)

    @Test fun mostraOVisorDoAlicateComMinimoEMaximo() {
        val v = ver(aac)
        assertEquals(SituacaoVisor.Lendo, v.situacao)
        assertEquals(listOf("Corrente alternada", "12,34", "A", "10,80", "14,20"), listOf(v.funcao, v.texto, v.unidade, v.min, v.max))
        assertEquals(Grandeza.Corrente to Onda.Alternada, v.grandeza to v.onda)
        assertEquals(0.617f, v.fracao!!, 0.001f)
        assertEquals(0.71f, v.fracaoMax!!, 0.001f)
        assertEquals(listOf(Selo.Auto), v.selos)
        assertNull(v.mensagem)
    }

    @Test fun cadaMedicaoTemCorEDesenhoProprios() {
        fun g(p: String) = ver(aac.copy(posicao = p)).let { it.grandeza to it.onda }
        assertEquals(Grandeza.Corrente to Onda.Continua, g("adc"))
        assertEquals(Grandeza.Tensao to Onda.Alternada, g("vac"))
        assertEquals(Grandeza.Tensao to Onda.Continua, g("vdc"))
        assertEquals(Grandeza.Tensao to Onda.Continua, g("mvdc"))
        assertEquals(Grandeza.Resistencia to Onda.Resistencia, g("ohm"))
        assertEquals(Grandeza.Outra to Onda.Nenhuma, g("cap"))
    }

    @Test fun acimaDaEscalaNuncaMostraNumeroNemMinimo() {
        val v = ver(aac.copy(texto = "OL", valor = null))
        assertEquals(SituacaoVisor.AcimaDaEscala, v.situacao)
        assertEquals("OL", v.texto)
        assertEquals("Acima da escala", v.mensagem)
        assertNull(v.min); assertNull(v.max); assertNull(v.fracao)
    }

    @Test fun semSinalApagaONumeroMasDizAFuncao() {
        val v = ver(aac, semSinal = "Sem sinal do celular")
        assertEquals(SituacaoVisor.Parado, v.situacao)
        assertEquals(listOf("Corrente alternada", "--", "A", "Sem sinal do celular"), listOf(v.funcao, v.texto, v.unidade, v.mensagem))
        assertNull(v.fracao); assertNull(v.min)
        assertEquals(emptyList<Selo>(), v.selos)
    }

    @Test fun alicateDesligadoOuSemLeitura() {
        assertEquals("Sem alicate no celular", ver(null).mensagem)
        assertEquals("Alicate desconectado", ver(Alicate(false)).mensagem)
        assertEquals("Sem leitura do alicate", ver(Alicate(true)).mensagem)
        assertEquals(listOf("Alicate", "--", ""), ver(null).let { listOf(it.funcao, it.texto, it.unidade) })
    }

    @Test fun avisosTomamOLugarDoAutoEBorneErradoVaiPorExtenso() {
        assertEquals(listOf(Selo.Hold, Selo.Rel), ver(aac.copy(avisos = setOf("REL", "HOLD", "DESCONHECIDO"))).selos)
        val v = ver(aac.copy(avisos = setOf("BORNE", "BATERIA")))
        assertEquals("Ponta no borne errado", v.mensagem)
        assertEquals(listOf(Selo.Bateria), v.selos)
        assertEquals("12,34", v.texto)
        assertEquals(listOf(Selo.Demo), ver(aac, demo = true).selos)
    }

    @Test fun picoGuardadoNaoPareceLeituraDeAgora() {
        listOf("HOLD" to Selo.Hold, "MAX" to Selo.Max, "MIN" to Selo.Min, "INRUSH" to Selo.Inrush).forEach { (aviso, selo) ->
            val v = ver(aac.copy(avisos = setOf(aviso)))
            assertEquals(listOf(selo), v.selos)
            assertTrue(aviso, v.guardado)
        }
        assertFalse(ver(aac.copy(avisos = setOf("REL", "BATERIA"))).guardado)
    }

    @Test fun pelaInternetMostraAIdadeEApagaALeituraVelha() {
        assertNull(ver(aac).origem)
        assertEquals("Pela internet · há 3 s", ver(aac, idade = 3_400L).origem)
        assertEquals("Pela internet · agora", ver(aac, idade = -900L).origem) // relógio um pouco atrasado
        assertEquals("12,34", ver(aac, idade = 8_000L).texto)
        val velha = ver(aac, idade = 8_001L)
        assertEquals(listOf("--", "Leitura atrasada"), listOf(velha.texto, velha.mensagem))
        assertNull(velha.fracao); assertNull(velha.origem)
    }

    @Test fun arcoComValorNegativoSemEscalaEMaximoDeOutraFaixa() {
        val neg = ver(aac.copy(posicao = "adc", texto = "-5,00", valor = -5.0, min = -8.0, max = 1.0))
        assertEquals(0.25f, neg.fracao!!, 0.001f)
        assertEquals(0.4f, neg.fracaoMax!!, 0.001f)
        assertNull(ver(aac.copy(escala = null)).fracao)
        // O alicate baixou de faixa: o máximo antigo não cabe no arco, mas continua escrito.
        val faixa = ver(aac.copy(escala = 2.0, valor = 1.5, max = 14.2))
        assertNull(faixa.fracaoMax)
        assertEquals("14,20", faixa.max)
    }

    @Test fun demonstracaoTemLeituraDeAlicate() {
        val v = ver(Demo.leituras(60_000L, 0L).alicate, demo = true)
        assertEquals(SituacaoVisor.Lendo, v.situacao)
        assertEquals("Corrente alternada", v.funcao)
    }

    @Test fun peloBluetoothTambemNaoMostraLeituraVelha() {
        assertEquals("12,34", ver(aac, idade = 8_000L, internet = false).texto)
        assertEquals(null, ver(aac, idade = 3_000L, internet = false).origem)
        assertEquals(listOf("--", "Leitura atrasada"), ver(aac, idade = 8_001L, internet = false).let { listOf(it.texto, it.mensagem) })
        // Já saiu do celular com 5 s: conta junto com o caminho.
        assertEquals("--", ver(aac.copy(idadeMs = 5_000L), idade = 3_500L).texto)
    }
}
