package app.refrigeracao.lab;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.GZIPOutputStream;

/**
 * Amostras brutas de um trecho. Cada fonte tem memória reservada antes de medir; durante a medição só se escreve em vetores.
 * Todo instante está no relógio monotônico do Android (System.nanoTime), em nanossegundos.
 */
final class Amostras {
    /** Uma fonte é escrita por uma única linha de execução; quem lê espera a medição terminar. */
    static final class Fonte {
        final String id, un, conf;
        final long[] t;
        final double[] v;
        int n, perdidas;
        Fonte(String id, String un, String conf, int cabem) { this.id = id; this.un = un; this.conf = conf; t = new long[cabem]; v = new double[cabem]; }
        void poe(long quando, double valor) { if (n < t.length) { t[n] = quando; v[n++] = valor; } else perdidas++; }
        /** Quantas amostras caem em [de, ate]. */
        int dentro(long de, long ate) { int k = 0; for (int i = 0; i < n; i++) if (t[i] >= de && t[i] <= ate) k++; return k; }
    }

    final List<Fonte> fontes = new ArrayList<>();
    Fonte nova(String id, String un, String conf, int cabem) { Fonte f = new Fonte(id, un, conf, cabem); fontes.add(f); return f; }

    static final String CABECALHO = "ensaio;sessao;trecho;fonte;t_ns;valor;unidade;confiabilidade;no_intervalo\n";

    static void linha(StringBuilder b, String prefixo, String id, long t, double v, String un, String conf, boolean dentro) {
        b.append(prefixo).append(id).append(';').append(t).append(';');
        if (Double.isNaN(v) || Double.isInfinite(v)) b.append(""); // ausente fica vazio, nunca zero
        else if (v == Math.rint(v) && Math.abs(v) < 1e15) b.append((long) v);
        else b.append(v);
        b.append(';').append(un).append(';').append(conf).append(';').append(dentro ? 1 : 0).append('\n');
    }

    /** Um arquivo compactado por trecho: se o Lab fechar no meio, os anteriores continuam íntegros. As partes podem ser emendadas. */
    void gravar(File destino, String prefixo, long de, long ate) throws IOException {
        File tmp = new File(destino.getPath() + ".tmp");
        try (Writer w = new OutputStreamWriter(new GZIPOutputStream(new FileOutputStream(tmp)), StandardCharsets.UTF_8)) {
            StringBuilder b = new StringBuilder(1 << 16);
            for (Fonte f : fontes) for (int i = 0; i < f.n; i++) {
                linha(b, prefixo, f.id, f.t[i], f.v[i], f.un, f.conf, f.t[i] >= de && f.t[i] <= ate);
                if (b.length() > 60_000) { w.append(b); b.setLength(0); }
            }
            w.append(b);
        }
        if (!tmp.renameTo(destino)) throw new IOException("não gravou " + destino.getName());
    }
}
