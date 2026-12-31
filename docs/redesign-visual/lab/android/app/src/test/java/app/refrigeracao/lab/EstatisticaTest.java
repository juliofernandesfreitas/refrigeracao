package app.refrigeracao.lab;

import static org.junit.Assert.*;
import org.junit.Test;

public class EstatisticaTest {
    @Test public void percentisDeSerieConhecida() {
        long[] v = new long[200];
        for (int i = 0; i < 100; i++) v[i] = 100 - i;
        assertEquals(50, Estatistica.percentil(v, 100, .5), 0);
        assertEquals(95, Estatistica.percentil(v, 100, .95), 0);
        assertEquals(99, Estatistica.percentil(v, 100, .99), 0);
        assertEquals(50.5, Estatistica.media(v, 100), 1e-9);
    }
    @Test public void semAmostraNaoViraZero() {
        assertTrue(Double.isNaN(Estatistica.percentil(new long[4], 0, .5)));
        assertTrue(Double.isNaN(Estatistica.media(new long[4], 0)));
    }
    @Test public void intervalosIgnoramRepetidos() {
        long[] s = new long[5];
        assertEquals(2, Estatistica.intervalos(new long[]{10, 18, 18, 27}, 4, s));
        assertEquals(8, s[0]); assertEquals(9, s[1]);
    }
    @Test public void unidadeDaCorrente() {
        assertEquals("µA", Estatistica.unidadeCorrente(450_000));
        assertTrue(Estatistica.unidadeCorrente(450).startsWith("a confirmar"));
        assertEquals("sem valor", Estatistica.unidadeCorrente(0));
    }
}
