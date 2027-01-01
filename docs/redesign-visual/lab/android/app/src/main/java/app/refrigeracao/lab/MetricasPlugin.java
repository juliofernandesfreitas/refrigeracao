package app.refrigeracao.lab;

import android.annotation.SuppressLint;
import android.app.ActivityManager;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.SyncFence;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.CpuHeadroomParams;
import android.os.Debug;
import android.os.GpuHeadroomParams;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.OutcomeReceiver;
import android.os.PowerManager;
import android.os.PowerMonitor;
import android.os.PowerMonitorReadings;
import android.os.Process;
import android.os.ProfilingManager;
import android.os.SystemClock;
import android.os.health.SystemHealthManager;
import android.view.AttachedSurfaceControl;
import android.view.Choreographer;
import android.view.FrameMetrics;
import android.view.SurfaceControl;
import android.view.Window;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

/**
 * Sonda de disponibilidade: pergunta ao aparelho o que cada API responde. Não classifica nem conclui nada: devolve o valor bruto,
 * quantas amostras vieram, de quanto em quanto tempo e, quando falha, o motivo. As etiquetas (medida, parcialmente medida…) ficam em web/metricas.ts.
 */
@CapacitorPlugin(name = "Metricas")
public class MetricasPlugin extends Plugin {
    private static final int MAX = 4096;
    private volatile boolean ocupado = false;

    interface Sonda { void parar(JSObject saida); }
    interface Abre { Sonda em() throws Exception; }

    static JSObject ok(Object valor, String un, int n, double intervaloMs) {
        JSObject r = new JSObject(); r.put("ok", true); r.put("valor", num(valor)); r.put("un", un); r.put("n", n); r.put("intervaloMs", num(intervaloMs)); return r;
    }
    static JSObject nao(String motivo) { JSObject r = new JSObject(); r.put("ok", false); r.put("motivo", motivo); return r; }
    private static Object num(Object v) { return v == null || v instanceof Double && !Double.isFinite((Double) v) || v instanceof Float && !Float.isFinite((Float) v) ? JSObject.NULL : v; }
    private static String erro(Throwable e) {
        String m = e.getMessage();
        return e instanceof UnsupportedOperationException ? "O aparelho declara que não oferece" + (m == null ? "" : ": " + m) : e instanceof SecurityException ? "Bloqueado pelo Android: " + m : e.getClass().getSimpleName() + (m == null ? "" : ": " + m);
    }
    private static String exige(int sdk, String v) { return Build.VERSION.SDK_INT < sdk ? "Exige Android " + v + " ou mais novo" : null; }

    /** Uma sonda com defeito vira "indisponível, com o motivo", e as outras continuam. */
    private static void abre(List<Sonda> l, JSObject s, String[] ids, String falta, Abre a) {
        if (falta != null) { for (String i : ids) s.put(i, nao(falta)); return; }
        try { Sonda x = a.em(); l.add((o) -> { try { x.parar(o); } catch (Throwable e) { for (String i : ids) if (!o.has(i)) o.put(i, nao(erro(e))); } }); }
        catch (Throwable e) { for (String i : ids) s.put(i, nao(erro(e))); }
    }

    /** Leitura leve da bateria, para o teste longo: sem quadros, sem fio próprio. */
    @PluginMethod
    public void bateria(PluginCall call) { try { call.resolve(Extras.leitura(getContext())); } catch (RuntimeException e) { call.reject(erro(e)); } }

    /** Roda por alguns segundos enquanto a página anima. Os tempos vão para memória já reservada; tudo é somado só depois. */
    // O lint não enxerga a proteção: exige(versão) impede a sonda de abrir em Android mais antigo.
    @SuppressLint("NewApi")
    @PluginMethod
    public void sondar(PluginCall call) {
        if (ocupado) { call.reject("Já há uma sondagem em andamento"); return; }
        ocupado = true;
        long ms = Math.max(3, Math.min(30, call.getInt("segundos", 8))) * 1000L;
        JSObject saida = new JSObject();
        List<Sonda> l = new ArrayList<>();
        HandlerThread fio = new HandlerThread("lab-medidor"); fio.start();
        Handler h = new Handler(fio.getLooper());
        Executor ex = h::post;
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            abre(l, saida, new String[]{"janelaTotal", "janelaGpu", "janelaPrazo", "faseEspera", "faseLayout", "faseDesenho", "faseSincronia", "faseComandos", "faseTroca"}, exige(24, "7"), () -> janela(w, h));
            abre(l, saida, new String[]{"vsync", "vsyncPrazo"}, exige(33, "13"), this::vsync);
            abre(l, saida, new String[]{"apresentado"}, exige(35, "15"), () -> apresentado(w, ex));
            abre(l, saida, new String[]{"engasgoSistema"}, exige(36, "16"), () -> engasgo(w, ex));
            abre(l, saida, new String[]{"cpuLab"}, null, MetricasPlugin::cpu);
            abre(l, saida, new String[]{"memLab", "memPagina"}, null, this::memoria);
            abre(l, saida, new String[]{"cpuPrincipal", "cpuDesenho", "cpuWebGpu", "cpuMaior", "linhas"}, null, Extras::porLinha);
            abre(l, saida, new String[]{"cpuGHz", "cpuGHzMedia"}, null, () -> Extras.velocidade(h));
            abre(l, saida, new String[]{"coletas", "memRss", "memPico", "ramLivre", "ramUso", "espaco"}, null, () -> Extras.memoria(getContext()));
            abre(l, saida, new String[]{"nivel", "carregador", "saude", "ciclos", "economia", "previsao"}, null, () -> Extras.bateria(getContext()));
            abre(l, saida, new String[]{"resolucao", "taxaMaxima", "brilho", "hdr", "aberto"}, null, () -> Extras.tela(getContext(), w.getDecorView().getDisplay()));
            abre(l, saida, new String[]{"corrente", "correnteMedia", "correntePico", "carga", "energiaBateria", "tensao", "tempBateria"}, null, () -> bateria(h, ms));
            abre(l, saida, new String[]{"termicoEstado"}, exige(29, "10"), () -> (o) -> o.put("termicoEstado", ok(getContext().getSystemService(PowerManager.class).getCurrentThermalStatus(), "nível de 0 a 6", 1, Double.NaN)));
            abre(l, saida, new String[]{"termicoFolga", "termicoPrevisao"}, exige(30, "11"), () -> folgaTermica(h, ms));
            abre(l, saida, new String[]{"energiaPartes"}, exige(35, "15"), () -> energiaPartes(ex));
            abre(l, saida, new String[]{"folgaCpu", "folgaGpu"}, exige(36, "16"), () -> folgas(h));
            new Handler(getActivity().getMainLooper()).postDelayed(() -> {
                for (Sonda s : l) s.parar(saida);
                // Alguns resultados chegam por outra linha de execução; meio segundo basta para fechar.
                h.postDelayed(() -> { fio.quitSafely(); ocupado = false; call.resolve(saida); }, 500);
            }, ms);
        });
    }

    /** Partes do quadro da janela, na ordem em que acontecem. */
    private static final String[] FASES = {"faseEspera", "faseLayout", "faseDesenho", "faseSincronia", "faseComandos", "faseTroca"};
    private static final int[] FASE_ID = {FrameMetrics.UNKNOWN_DELAY_DURATION, FrameMetrics.LAYOUT_MEASURE_DURATION, FrameMetrics.DRAW_DURATION, FrameMetrics.SYNC_DURATION, FrameMetrics.COMMAND_ISSUE_DURATION, FrameMetrics.SWAP_BUFFERS_DURATION};

    private Sonda janela(Window w, Handler h) {
        long[] total = new long[MAX], gpu = new long[MAX], folga = new long[MAX];
        int[] n = new int[4]; // quadros, com GPU, com prazo, dentro do prazo
        long[][] fase = new long[FASES.length][MAX];
        int[] perdidos = new int[1];
        Window.OnFrameMetricsAvailableListener f = (win, m, semAviso) -> {
            perdidos[0] += semAviso;
            if (n[0] >= MAX) return;
            long t = m.getMetric(FrameMetrics.TOTAL_DURATION);
            for (int i = 0; i < FASES.length; i++) fase[i][n[0]] = Math.max(0, m.getMetric(FASE_ID[i]));
            total[n[0]++] = t;
            if (Build.VERSION.SDK_INT >= 31) {
                long g = m.getMetric(FrameMetrics.GPU_DURATION); if (g > 0) gpu[n[1]++] = g;
                long p = m.getMetric(FrameMetrics.DEADLINE); if (p > 0) { folga[n[2]++] = p; if (t <= p) n[3]++; }
            }
        };
        w.addOnFrameMetricsAvailableListener(f, h);
        long ini = SystemClock.elapsedRealtime();
        return (o) -> {
            w.removeOnFrameMetricsAvailableListener(f);
            double seg = (SystemClock.elapsedRealtime() - ini) / 1000.0;
            if (n[0] == 0) { for (String i : new String[]{"janelaTotal", "janelaGpu", "janelaPrazo"}) o.put(i, nao("Nenhum quadro da janela foi informado")); for (String i : FASES) o.put(i, nao("Nenhum quadro da janela foi informado")); return; }
            for (int i = 0; i < FASES.length; i++) { JSObject x = ok(Estatistica.media(fase[i], n[0]) / 1e6, "ms por quadro (média)", n[0], Double.NaN); x.put("p95", Estatistica.percentil(fase[i], n[0], .95) / 1e6); o.put(FASES[i], x); }
            JSObject a = ok(Estatistica.percentil(total, n[0], .5) / 1e6, "ms por quadro (mediana)", n[0], seg * 1000 / n[0]);
            a.put("p95", Estatistica.percentil(total, n[0], .95) / 1e6); a.put("p99", Estatistica.percentil(total, n[0], .99) / 1e6); a.put("media", Estatistica.media(total, n[0]) / 1e6); a.put("pior", Estatistica.percentil(total, n[0], 1) / 1e6); a.put("semAviso", perdidos[0]);
            o.put("janelaTotal", a);
            if (n[1] == 0) o.put("janelaGpu", nao(Build.VERSION.SDK_INT < 31 ? "Exige Android 12 ou mais novo" : "A API existe, mas o tempo de GPU veio vazio"));
            else { JSObject g = ok(Estatistica.percentil(gpu, n[1], .5) / 1e6, "ms de GPU por quadro (mediana)", n[1], Double.NaN); g.put("p95", Estatistica.percentil(gpu, n[1], .95) / 1e6); o.put("janelaGpu", g); }
            if (n[2] == 0) o.put("janelaPrazo", nao(Build.VERSION.SDK_INT < 31 ? "Exige Android 12 ou mais novo" : "A API existe, mas o prazo veio vazio"));
            else { JSObject p = ok(100.0 * n[3] / n[2], "% dos quadros da janela dentro do prazo", n[2], Double.NaN); p.put("prazoMs", Estatistica.percentil(folga, n[2], .5) / 1e6); o.put("janelaPrazo", p); }
        };
    }

    @RequiresApi(33)
    private Sonda vsync() {
        long[] t = new long[MAX], prazo = new long[MAX]; int[] n = new int[2]; boolean[] vivo = {true};
        Choreographer c = Choreographer.getInstance();
        c.postVsyncCallback(new Choreographer.VsyncCallback() {
            @Override public void onVsync(Choreographer.FrameData d) {
                if (!vivo[0] || n[0] >= MAX) return;
                t[n[0]++] = d.getFrameTimeNanos();
                long p = d.getPreferredFrameTimeline().getDeadlineNanos() - d.getFrameTimeNanos(); if (p > 0) prazo[n[1]++] = p;
                c.postVsyncCallback(this);
            }
        });
        return (o) -> {
            vivo[0] = false;
            long[] iv = new long[MAX]; int k = Estatistica.intervalos(t, n[0], iv);
            double med = Estatistica.percentil(iv, k, .5) / 1e6;
            o.put("vsync", k == 0 ? nao("Nenhum sinal de vsync recebido") : ok(1000 / med, "Hz (sinal de vsync entregue ao app)", k, med));
            o.put("vsyncPrazo", n[1] == 0 ? nao("O prazo veio vazio") : ok(Estatistica.percentil(prazo, n[1], .5) / 1e6, "ms até o prazo do quadro (mediana)", n[1], med));
        };
    }

    /** Evidência mais forte sem computador: o instante em que o sistema levou o quadro desta janela à tela. */
    @RequiresApi(35)
    private Sonda apresentado(Window w, Executor ex) throws Exception {
        AttachedSurfaceControl raiz = w.getRootSurfaceControl();
        if (raiz == null) throw new IllegalStateException("A janela não expôs a superfície");
        long[] t = new long[MAX]; int[] n = new int[4]; boolean[] vivo = {true}; // n: apresentados, pedidos, respostas, sem horário
        Choreographer c = Choreographer.getInstance();
        c.postFrameCallback(new Choreographer.FrameCallback() {
            @Override public void doFrame(long ns) {
                if (!vivo[0] || n[1] >= MAX) return;
                n[1]++;
                SurfaceControl.Transaction x = new SurfaceControl.Transaction();
                x.addTransactionCompletedListener(ex, (s) -> {
                    n[2]++;
                    try (SyncFence f = s.getPresentFence()) {
                        // Neste ponto a cerca costuma já ter disparado; espera curta só para não perder o último.
                        if (f.isValid() && f.getSignalTime() == SyncFence.SIGNAL_TIME_PENDING) f.await(java.time.Duration.ofMillis(20));
                        long v = f.isValid() ? f.getSignalTime() : SyncFence.SIGNAL_TIME_INVALID;
                        if (v > 0 && v != SyncFence.SIGNAL_TIME_PENDING && v != SyncFence.SIGNAL_TIME_INVALID && n[0] < MAX) t[n[0]++] = v; else n[3]++;
                    }
                });
                raiz.applyTransactionOnDraw(x);
                c.postFrameCallback(this);
            }
        });
        return (o) -> {
            vivo[0] = false;
            // O fechamento roda na mesma linha das respostas, para nenhuma ficar de fora.
            ex.execute(() -> {
                long[] orden = java.util.Arrays.copyOf(t, n[0]); java.util.Arrays.sort(orden);
                long[] iv = new long[MAX]; int k = Estatistica.intervalos(orden, orden.length, iv);
                JSObject r;
                if (n[2] == 0) r = nao("O Android aceitou o pedido, mas não respondeu para esta janela (" + n[1] + " pedidos)");
                else if (k == 0) r = nao("Respondeu " + n[2] + " vezes, sem o horário de apresentação");
                else {
                    r = ok(Estatistica.percentil(iv, k, .5) / 1e6, "ms entre quadros apresentados (mediana)", k + 1, Estatistica.media(iv, k) / 1e6);
                    r.put("p95", Estatistica.percentil(iv, k, .95) / 1e6); r.put("p99", Estatistica.percentil(iv, k, .99) / 1e6); r.put("media", Estatistica.media(iv, k) / 1e6); r.put("pior", Estatistica.percentil(iv, k, 1) / 1e6);
                }
                r.put("pedidos", n[1]); r.put("respostas", n[2]); r.put("semHorario", n[3]);
                o.put("apresentado", r);
            });
        };
    }

    /** Android 16: o próprio sistema diz, quadro a quadro, se houve engasgo e de quem foi. */
    @RequiresApi(36)
    private Sonda engasgo(Window w, Executor ex) throws Exception {
        AttachedSurfaceControl raiz = w.getRootSurfaceControl();
        if (raiz == null) throw new IllegalStateException("A janela não expôs a superfície");
        int[] n = new int[5]; // total, do app, do compositor, outros, avisos
        SurfaceControl.OnJankDataListenerRegistration reg = raiz.registerOnJankDataListener(ex, (l) -> {
            n[4]++;
            for (SurfaceControl.JankData d : l) { n[0]++; int j = d.getJankType(); if ((j & SurfaceControl.JankData.JANK_APPLICATION) != 0) n[1]++; if ((j & SurfaceControl.JankData.JANK_COMPOSER) != 0) n[2]++; if ((j & SurfaceControl.JankData.JANK_OTHER) != 0) n[3]++; }
        });
        return (o) -> {
            reg.flush(); reg.removeAfter(0);
            // As últimas respostas ainda podem chegar: fecha 300 ms depois.
            new Handler(getActivity().getMainLooper()).postDelayed(() -> ex.execute(() -> {
                JSObject r = n[0] == 0 ? nao("O registro foi aceito, mas nenhum quadro foi classificado") : ok(100.0 * n[1] / n[0], "% de quadros com engasgo atribuído ao app", n[0], Double.NaN);
                if (n[0] > 0) { r.put("doApp", n[1]); r.put("doCompositor", n[2]); r.put("outros", n[3]); }
                o.put("engasgoSistema", r);
            }), 300);
        };
    }

    private static Sonda cpu() {
        long c0 = Process.getElapsedCpuTime(), t0 = SystemClock.elapsedRealtime();
        return (o) -> {
            double t = SystemClock.elapsedRealtime() - t0;
            JSObject r = ok(100.0 * (Process.getElapsedCpuTime() - c0) / t, "% de um núcleo", 2, t); r.put("nucleos", Runtime.getRuntime().availableProcessors()); o.put("cpuLab", r);
        };
    }

    private Sonda memoria() {
        return (o) -> {
            Debug.MemoryInfo m = new Debug.MemoryInfo(); Debug.getMemoryInfo(m);
            JSObject r = ok(m.getTotalPss() / 1024.0, "MB (PSS)", 1, Double.NaN);
            for (String k : new String[]{"summary.graphics", "summary.native-heap", "summary.java-heap", "summary.code", "summary.total-swap"}) { String v = m.getMemoryStat(k); r.put(k.substring(8), v == null ? JSObject.NULL : Integer.parseInt(v) / 1024.0); }
            o.put("memLab", r);
            // O processo que desenha a página é isolado. Só conta se o Android o mostrar entre os processos do Lab.
            List<ActivityManager.RunningAppProcessInfo> l = getContext().getSystemService(ActivityManager.class).getRunningAppProcesses();
            StringBuilder nomes = new StringBuilder(); int achou = 0;
            if (l != null) for (ActivityManager.RunningAppProcessInfo p : l) { nomes.append(nomes.length() > 0 ? ", " : "").append(p.processName); if (p.processName.contains("sandboxed") || p.processName.contains("webview")) achou = p.pid; }
            if (achou > 0) {
                Debug.MemoryInfo[] v = getContext().getSystemService(ActivityManager.class).getProcessMemoryInfo(new int[]{achou});
                o.put("memPagina", v.length > 0 && v[0].getTotalPss() > 0 ? ok(v[0].getTotalPss() / 1024.0, "MB (PSS)", 1, Double.NaN) : nao("O processo aparece, mas a memória dele vem vazia"));
                return;
            }
            boolean separado = Build.VERSION.SDK_INT >= 29 && getBridge().getWebView().getWebViewRenderProcess() != null;
            o.put("memPagina", nao(separado ? "A página roda em processo isolado, que o Android não mostra ao app (visíveis: " + nomes + ")" : "O WebView não informou processo separado (visíveis: " + nomes + ")"));
        };
    }

    private Sonda bateria(Handler h, long ms) {
        BatteryManager b = getContext().getSystemService(BatteryManager.class);
        long[] v = new long[256], quando = new long[256]; int[] n = new int[2]; long[] maior = new long[1]; double[] soma = new double[1]; int[] lidas = new int[1]; boolean[] vivo = {true};
        h.post(new Runnable() {
            @Override public void run() {
                if (!vivo[0] || n[0] >= v.length) return;
                long c = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
                if (c != Long.MIN_VALUE) {
                    // Só guarda quando muda: mostra de quanto em quanto tempo o aparelho atualiza a leitura.
                    if (n[1] == 0 || v[n[1] - 1] != c) { v[n[1]] = c; quando[n[1]++] = SystemClock.elapsedRealtimeNanos(); }
                    maior[0] = Math.max(maior[0], Math.abs(c)); soma[0] += Math.abs((double) c); lidas[0]++;
                }
                n[0]++;
                h.postDelayed(this, Math.max(100, ms / v.length));
            }
        });
        return (o) -> {
            vivo[0] = false;
            long[] iv = new long[256]; int k = Estatistica.intervalos(quando, n[1], iv);
            if (n[1] == 0 || maior[0] == 0) for (String i : new String[]{"corrente", "correnteMedia", "correntePico"}) o.put(i, nao(n[1] == 0 ? "O aparelho não informa a corrente" : "A corrente veio sempre zero"));
            else { JSObject r = ok(v[n[1] - 1], Estatistica.unidadeCorrente(maior[0]), n[1], Estatistica.percentil(iv, k, .5) / 1e6); r.put("leituras", n[0]); r.put("primeira", v[0]); o.put("corrente", r); String un = Estatistica.unidadeCorrente(maior[0]); o.put("correnteMedia", ok(soma[0] / lidas[0], un, lidas[0], Double.NaN)); o.put("correntePico", ok(maior[0], un, lidas[0], Double.NaN)); }
            long c = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER), e = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_ENERGY_COUNTER);
            o.put("carga", c > 0 ? ok(c, "µAh", 1, Double.NaN) : nao("O aparelho não informa a carga"));
            o.put("energiaBateria", e > 0 ? ok(e, "nWh", 1, Double.NaN) : nao("O aparelho não informa a energia"));
            Intent i = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int mv = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1), dt = i == null ? Integer.MIN_VALUE : i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
            o.put("tensao", mv > 0 ? ok(mv, "mV", 1, Double.NaN) : nao("Sem leitura de tensão"));
            o.put("tempBateria", dt != Integer.MIN_VALUE ? ok(dt / 10.0, "°C", 1, Double.NaN) : nao("Sem leitura de temperatura"));
        };
    }

    @RequiresApi(30)
    private Sonda folgaTermica(Handler h, long ms) {
        PowerManager p = getContext().getSystemService(PowerManager.class);
        float[] v = {Float.NaN, Float.NaN, Float.NaN}; int[] n = new int[1];
        // O Android limita a frequência desta consulta: as leituras ficam a mais de um segundo uma da outra.
        h.post(() -> { v[0] = p.getThermalHeadroom(0); if (!Float.isNaN(v[0])) n[0]++; });
        h.postDelayed(() -> { v[1] = p.getThermalHeadroom(0); if (!Float.isNaN(v[1])) n[0]++; }, ms - 700);
        h.postDelayed(() -> v[2] = p.getThermalHeadroom(30), ms / 2);
        return (o) -> {
            o.put("termicoPrevisao", Float.isNaN(v[2]) ? nao("A API existe, mas respondeu vazio") : ok((double) v[2], "fração do limite daqui a 30 s, pelo Android", 1, Double.NaN));
            float x = Float.isNaN(v[1]) ? v[0] : v[1];
            JSObject r = Float.isNaN(x) ? nao("A API existe, mas respondeu vazio") : ok((double) x, "fração do limite severo (1,0 = limite)", n[0], Double.NaN);
            if (Build.VERSION.SDK_INT >= 35) try { r.put("limites", p.getThermalHeadroomThresholds().toString()); } catch (RuntimeException e) { r.put("limites", JSObject.NULL); }
            o.put("termicoFolga", r);
        };
    }

    @RequiresApi(35)
    private Sonda energiaPartes(Executor ex) {
        SystemHealthManager s = getContext().getSystemService(SystemHealthManager.class);
        List<PowerMonitor> mon = new ArrayList<>(); PowerMonitorReadings[] ini = new PowerMonitorReadings[1]; String[] falha = new String[1];
        s.getSupportedPowerMonitors(ex, (l) -> { mon.addAll(l); if (!l.isEmpty()) s.getPowerMonitorReadings(l, ex, recebe((r) -> ini[0] = r, falha)); });
        return (o) -> {
            if (mon.isEmpty()) { o.put("energiaPartes", nao("O aparelho não oferece medidores de energia por componente")); return; }
            s.getPowerMonitorReadings(mon, ex, recebe((fim) -> {
                JSArray a = new JSArray(); int bons = 0;
                for (PowerMonitor m : mon) {
                    long e0 = ini[0] == null ? PowerMonitorReadings.ENERGY_UNAVAILABLE : ini[0].getConsumedEnergy(m), e1 = fim.getConsumedEnergy(m);
                    boolean b = e0 != PowerMonitorReadings.ENERGY_UNAVAILABLE && e1 != PowerMonitorReadings.ENERGY_UNAVAILABLE && fim.getTimestampMillis(m) > ini[0].getTimestampMillis(m);
                    JSObject x = new JSObject(); x.put("nome", m.getName()); x.put("tipo", m.getType() == PowerMonitor.POWER_MONITOR_TYPE_MEASUREMENT ? "medidor" : "modelo por consumidor");
                    x.put("uWs", b ? (Object) (e1 - e0) : JSObject.NULL); x.put("ms", b ? (Object) (fim.getTimestampMillis(m) - ini[0].getTimestampMillis(m)) : JSObject.NULL); a.put(x); if (b) bons++;
                }
                JSObject r = bons == 0 ? nao("Lista " + mon.size() + " medidores, mas nenhum atualizou durante o teste") : ok(bons, "medidores de energia que responderam", bons, Double.NaN);
                r.put("medidores", a); o.put("energiaPartes", r);
            }, falha, () -> o.put("energiaPartes", nao("Lista " + mon.size() + " medidores, mas a leitura falhou: " + falha[0]))));
        };
    }
    interface Usa { void em(PowerMonitorReadings r); }
    @RequiresApi(35) private static OutcomeReceiver<PowerMonitorReadings, RuntimeException> recebe(Usa u, String[] falha) { return recebe(u, falha, () -> { }); }
    @RequiresApi(35)
    private static OutcomeReceiver<PowerMonitorReadings, RuntimeException> recebe(Usa u, String[] falha, Runnable seErro) {
        return new OutcomeReceiver<>() {
            @Override public void onResult(PowerMonitorReadings r) { u.em(r); }
            @Override public void onError(RuntimeException e) { falha[0] = erro(e); seErro.run(); }
        };
    }

    @RequiresApi(36)
    private Sonda folgas(Handler h) {
        SystemHealthManager s = getContext().getSystemService(SystemHealthManager.class);
        JSObject r = new JSObject();
        // A primeira consulta só inicia a coleta em parte dos aparelhos; vale a última.
        Runnable le = () -> {
            try { float v = s.getCpuHeadroom(new CpuHeadroomParams.Builder().build()); r.put("cpu", Float.isNaN(v) ? nao("A API existe, mas respondeu vazio") : ok((double) v, "folga de 0 a 100", 1, s.getCpuHeadroomMinIntervalMillis())); } catch (RuntimeException e) { r.put("cpu", nao(erro(e))); }
            try { float v = s.getGpuHeadroom(new GpuHeadroomParams.Builder().build()); r.put("gpu", Float.isNaN(v) ? nao("A API existe, mas respondeu vazio") : ok((double) v, "folga de 0 a 100", 1, s.getGpuHeadroomMinIntervalMillis())); } catch (RuntimeException e) { r.put("gpu", nao(erro(e))); }
        };
        h.post(le); h.postDelayed(le, 2200);
        return (o) -> { o.put("folgaCpu", r.opt("cpu") == null ? nao("Sem resposta") : r.opt("cpu")); o.put("folgaGpu", r.opt("gpu") == null ? nao("Sem resposta") : r.opt("gpu")); };
    }

    /** Rastro do sistema (Perfetto) pedido pelo próprio app. O Android limita quantos por hora e entrega só o que é do Lab. */
    @SuppressLint("NewApi") // protegido por exige()
    @PluginMethod
    public void rastro(PluginCall call) {
        String falta = exige(35, "15");
        if (falta != null) { call.resolve(nao(falta)); return; }
        pedirRastro(call);
    }

    @RequiresApi(35)
    private void pedirRastro(PluginCall call) {
        int ms = Math.max(2, Math.min(20, call.getInt("segundos", 5))) * 1000;
        try {
            Bundle b = new Bundle(); b.putInt("KEY_DURATION_MS", ms); b.putInt("KEY_SIZE_KB", 16384);
            boolean[] fim = {false}; Handler h = new Handler(getActivity().getMainLooper());
            h.postDelayed(() -> { if (!fim[0]) { fim[0] = true; call.resolve(nao("O pedido foi aceito, mas o Android não devolveu o rastro em 90 s")); } }, ms + 90_000L);
            getContext().getSystemService(ProfilingManager.class).requestProfiling(ProfilingManager.PROFILING_TYPE_SYSTEM_TRACE, b, "lab", new CancellationSignal(), (r) -> new Thread(r).start(), (r) -> {
                synchronized (fim) { if (fim[0]) return; fim[0] = true; }
                if (r.getErrorCode() != android.os.ProfilingResult.ERROR_NONE || r.getResultFilePath() == null) { call.resolve(nao("Código " + r.getErrorCode() + (r.getErrorMessage() == null ? "" : ": " + r.getErrorMessage()) + (r.getErrorCode() == android.os.ProfilingResult.ERROR_FAILED_RATE_LIMIT_PROCESS || r.getErrorCode() == android.os.ProfilingResult.ERROR_FAILED_RATE_LIMIT_SYSTEM ? " (limite de uso do Android; tente mais tarde)" : ""))); return; }
                File f = new File(r.getResultFilePath());
                JSObject x = ok(f.length() / 1024.0, "KB de rastro", 1, Double.NaN);
                try { x.put("arquivo", RelatorioPlugin.copiar(getContext().getContentResolver(), f, "lab-rastro-" + System.currentTimeMillis() + ".perfetto-trace", "application/octet-stream")); } catch (java.io.IOException | RuntimeException e) { x.put("motivo", "Gerado, mas não foi copiado para Downloads: " + e.getMessage()); }
                call.resolve(x);
            });
        } catch (RuntimeException e) { call.resolve(nao(erro(e))); }
    }
}
