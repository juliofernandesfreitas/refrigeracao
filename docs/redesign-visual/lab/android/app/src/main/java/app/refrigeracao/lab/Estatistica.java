package app.refrigeracao.lab;

import java.util.Arrays;

/** Resumo de amostras. Sem amostra, devolve NaN: valor ausente nunca vira zero. */
final class Estatistica {
    private Estatistica() {}

    /** Percentil pelo posto mais próximo (o mesmo método do visualizador do app oficial). */
    static double percentil(long[] v, int n, double p) {
        if (n <= 0) return Double.NaN;
        long[] o = Arrays.copyOf(v, n);
        Arrays.sort(o);
        return o[Math.max(0, Math.min(n - 1, (int) Math.ceil(p * n) - 1))];
    }

    static double media(long[] v, int n) {
        if (n <= 0) return Double.NaN;
        double s = 0;
        for (int i = 0; i < n; i++) s += v[i];
        return s / n;
    }

    /** Intervalos positivos entre instantes já em ordem. Devolve quantos gravou em saida. */
    static int intervalos(long[] t, int n, long[] saida) {
        int k = 0;
        for (int i = 1; i < n; i++) if (t[i] > t[i - 1]) saida[k++] = t[i] - t[i - 1];
        return k;
    }

    /** Unidade provável da corrente lida: o Android pede µA, mas há aparelhos que devolvem mA. */
    static String unidadeCorrente(long maiorModulo) {
        if (maiorModulo <= 0) return "sem valor";
        if (maiorModulo >= 20_000) return "µA";
        return "a confirmar (pequena demais para µA; talvez mA)";
    }
}
