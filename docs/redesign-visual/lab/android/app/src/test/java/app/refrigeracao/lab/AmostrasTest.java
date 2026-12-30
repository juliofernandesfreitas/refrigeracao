package app.refrigeracao.lab;

import static org.junit.Assert.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.zip.GZIPInputStream;
import org.junit.Test;

public class AmostrasTest {
    private static String abre(byte[] b) throws IOException { return new String(new GZIPInputStream(new ByteArrayInputStream(b)).readAllBytes(), StandardCharsets.UTF_8); }

    @Test public void contaOQueNaoCoubeEOQueEstaNoIntervalo() {
        Amostras.Fonte f = new Amostras().nova("x", "ms", "medida", 3);
        for (int i = 1; i <= 5; i++) f.poe(i * 10, i);
        assertEquals(3, f.n); assertEquals(2, f.perdidas); assertEquals(2, f.dentro(15, 30));
    }

    @Test public void gravaComRelogioUnidadeEConfiabilidadeEEmendaPartes() throws IOException {
        File d = Files.createTempDirectory("lab").toFile(), a = new File(d, "a.csv.gz"), b = new File(d, "b.csv.gz");
        Amostras x = new Amostras(); Amostras.Fonte f = x.nova("janela.total", "ms", "parcial", 4);
        f.poe(9_007_199_254_740_993L, 10.5); f.poe(9_007_199_254_750_000L, Double.NaN);
        x.gravar(a, "e1;1;t1;", 0, 9_007_199_254_740_999L); x.gravar(b, "e1;2;t2;", 0, 1);
        assertEquals("e1;1;t1;janela.total;9007199254740993;10.5;ms;parcial;1\ne1;1;t1;janela.total;9007199254750000;;ms;parcial;0\n", abre(Files.readAllBytes(a.toPath())));
        ByteArrayOutputStream o = new ByteArrayOutputStream(); o.write(Files.readAllBytes(a.toPath())); o.write(Files.readAllBytes(b.toPath()));
        assertEquals(4, abre(o.toByteArray()).split("\n").length);
    }
}
