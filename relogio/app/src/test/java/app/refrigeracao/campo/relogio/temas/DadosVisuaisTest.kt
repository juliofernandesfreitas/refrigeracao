package app.refrigeracao.campo.relogio.temas

import app.refrigeracao.campo.relogio.temas.visual.AlarmeNaTela
import app.refrigeracao.campo.relogio.temas.visual.Faixa
import app.refrigeracao.campo.relogio.temas.visual.faixa
import app.refrigeracao.campo.relogio.temas.visual.fraseFaixas
import app.refrigeracao.campo.relogio.temas.visual.fundoDeEscala
import app.refrigeracao.campo.relogio.temas.visual.DEGRAUS_JUNTOS
import app.refrigeracao.campo.relogio.temas.visual.marcasSaturacao
import app.refrigeracao.campo.relogio.temas.visual.parteVacuo
import app.refrigeracao.campo.relogio.temas.visual.tempoCurto
import app.refrigeracao.campo.relogio.temas.visual.textoPressao
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** O que os temas Aro, Cor cheia, Ciclo e Manômetro decidem antes de desenhar. */
class DadosVisuaisTest {

    @Test fun pressaoGrande() {
        assertEquals("--", textoPressao(null, casa = true))
        assertEquals("120,4", textoPressao(120.4, casa = true))
        assertEquals("34,5", textoPressao(34.5, casa = true))
        assertEquals("120", textoPressao(120.4, casa = false))
        assertEquals("35", textoPressao(34.5, casa = false))
        assertEquals("-12", textoPressao(-12.3, casa = false))
    }

    @Test fun escalaCresceComAPressao() {
        assertEquals(500.0, fundoDeEscala(null, DEGRAUS_JUNTOS), 0.0)
        assertEquals(500.0, fundoDeEscala(500.0, DEGRAUS_JUNTOS), 0.0)
        assertEquals(1000.0, fundoDeEscala(501.0, DEGRAUS_JUNTOS), 0.0)
        assertEquals(2000.0, fundoDeEscala(9000.0, DEGRAUS_JUNTOS), 0.0)
    }

    @Test fun faixasEFrase() {
        assertEquals(Faixa.Na, faixa(3.0, 3.0, 15.0))
        assertEquals(Faixa.Alto, faixa(15.1, 3.0, 15.0))
        assertEquals(Faixa.SemLeitura, faixa(null, 3.0, 15.0))
        assertEquals("Na faixa", fraseFaixas(Faixa.Na, Faixa.Na))
        assertEquals("Superaq. alto", fraseFaixas(Faixa.Alto, Faixa.Na))
        assertEquals("Sub-resfr. baixo", fraseFaixas(Faixa.SemLeitura, Faixa.Baixo))
        assertEquals("Os dois fora da faixa", fraseFaixas(Faixa.Baixo, Faixa.Alto))
        // Só um deles com leitura e bom: não dá para dizer que está tudo na faixa.
        assertEquals("", fraseFaixas(Faixa.Na, Faixa.SemLeitura))
    }

    @Test fun tempo() {
        assertEquals("12:05", tempoCurto(725))
        assertEquals("1:02:05", tempoCurto(3725))
        assertEquals("00:00", tempoCurto(-3))
    }

    @Test fun vacuoEmDecadas() {
        assertEquals(0f, parteVacuo(null), 0f)
        assertEquals(0f, parteVacuo(25_000.0), 0.001f)
        assertEquals(0.5f, parteVacuo(1_000.0), 0.001f)
        assertEquals(1f, parteVacuo(40.0), 0.001f)
    }

    @Test fun escalaDeTemperaturaSoComFluidoConhecido() {
        assertTrue(marcasSaturacao("R407C", 500.0).isEmpty())
        assertTrue(marcasSaturacao(null, 500.0).isEmpty())
        assertEquals(listOf(-10, 0, 10, 20, 30, 40, 50), marcasSaturacao("R410A", 500.0).map { it.first })
        // Nenhuma marca encosta na outra, em nenhum fluido nem escala.
        for (f in listOf("R22", "R410A", "R32", "R134a", "R1234yf", "R404A", "R507A", "R290")) for (max in DEGRAUS_JUNTOS)
            marcasSaturacao(f, max).zipWithNext { a, b -> assertTrue("$f $max", b.second - a.second >= 0.06 * max) }
    }

    @Test fun alarmeDeAlta() {
        val a = AlarmeNaTela()
        assertFalse(a.mostrar(listOf("lpMin", "shMax"), false))
        assertTrue(a.mostrar(listOf("hpMax"), false))
        assertFalse(a.mostrar(listOf("hpMax"), emEstanqueidade = true))
        a.fechar(1_000)
        a.conferir(listOf("hpMax"), 200_000)
        assertFalse("fechado, continua fechado enquanto a pressão não baixa", a.mostrar(listOf("hpMax"), false))
        a.conferir(emptyList(), 30_000)
        assertFalse("subiu de novo em menos de um minuto", a.mostrar(listOf("hpMax"), false))
        a.conferir(emptyList(), 61_000)
        assertTrue(a.mostrar(listOf("hpMax"), false))
    }
}
