package app.refrigeracao.lab;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Rect;
import android.hardware.SyncFence;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Debug;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.PowerManager;
import android.os.Process;
import android.os.SystemClock;
import android.system.Os;
import android.system.OsConstants;
import android.view.AttachedSurfaceControl;
import android.view.Choreographer;
import android.view.FrameMetrics;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.PixelCopy;
import android.view.SurfaceControl;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.zip.GZIPOutputStream;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * Medição por trecho. As fontes ligam antes e desligam depois do intervalo; quem define o intervalo são começar e terminar.
 * Não calcula resumo: devolve as amostras à página, que faz todas as contas num lugar só (web/resultado.ts), e guarda o bruto em arquivo.
 */
@CapacitorPlugin(name = "Ensaio")
public class EnsaioPlugin extends Plugin {
    private HandlerThread fio;
    private Handler h;
    private volatile Trecho atual;

    /** Relógio do Android lido de forma síncrona pela página, para alinhar os dois. Texto porque o número não cabe exato no JavaScript. */
    public static final class Relogio { @JavascriptInterface public String agora() { return Long.toString(System.nanoTime()); } }

    @Override
    public void load() {
        super.load();
        getBridge().getWebView().addJavascriptInterface(new Relogio(), "LabRelogio");
        fio = new HandlerThread("lab-ensaio"); fio.start(); h = new Handler(fio.getLooper());
    }

    @Override protected void handleOnDestroy() { Trecho t = atual; atual = null; if (t != null) t.soltar(); if (fio != null) fio.quitSafely(); }

    private static String erro(Throwable e) { return e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()); }
    private void naTela(PluginCall call, Runnable r) { getActivity().runOnUiThread(() -> { try { r.run(); } catch (RuntimeException e) { call.reject(erro(e)); } }); }

    /* ---------- Trecho ---------- */

    private final class Trecho {
        final Amostras a = new Amostras();
        final JSObject falhas = new JSObject();
        final String nivel;
        long de, ate;
        volatile boolean vivo = true;
        Window w;
        Window.OnFrameMetricsAvailableListener metr;
        SurfaceControl.OnJankDataListenerRegistration reg;
        long[] vId, vT; int vN; // identificador do vsync → instante, para situar os engasgos no tempo
        long[] jId; double[] jV; long[] jRec; int jN, jPerd;
        final int[] pedidos = new int[2];

        Trecho(String nivel) { this.nivel = nivel; }

        @SuppressLint("NewApi") // cada bloco é protegido pela versão do Android
        void ligar(int seg) {
            w = getActivity().getWindow();
            int q = seg * 130 + 512, len = seg * 5 + 64;
            boolean apres = !"minimo".equals(nivel);
            if (Build.VERSION.SDK_INT >= 26) {
                Amostras.Fonte total = a.nova("janela.total", "ms", "parcial", q), gpu = a.nova("janela.gpu", "ms", "parcial", q), prazo = a.nova("janela.folga_prazo", "ms", "calculada", q), sem = a.nova("janela.sem_registro", "quadros", "medida", 256);
                metr = (win, m, perdidos) -> {
                    long t = m.getMetric(FrameMetrics.INTENDED_VSYNC_TIMESTAMP), d = m.getMetric(FrameMetrics.TOTAL_DURATION);
                    total.poe(t, d / 1e6);
                    if (Build.VERSION.SDK_INT >= 31) {
                        long g = m.getMetric(FrameMetrics.GPU_DURATION), p = m.getMetric(FrameMetrics.DEADLINE);
                        if (g > 0) gpu.poe(t, g / 1e6);
                        if (p > 0) prazo.poe(t, (p - d) / 1e6);
                    }
                    if (perdidos > 0) sem.poe(t, perdidos);
                };
                w.addOnFrameMetricsAvailableListener(metr, h);
            } else falhas.put("janela", "Exige Android 8 ou mais novo");

            if (Build.VERSION.SDK_INT >= 36) try {
                jId = new long[q]; jV = new double[q]; jRec = new long[q];
                AttachedSurfaceControl raiz = w.getRootSurfaceControl();
                if (raiz == null) throw new IllegalStateException("a janela não expôs a superfície");
                reg = raiz.registerOnJankDataListener(h::post, (l) -> {
                    long agora = System.nanoTime();
                    for (SurfaceControl.JankData d : l) { if (jN < jId.length) { jId[jN] = d.getVsyncId(); jV[jN] = d.getJankType(); jRec[jN++] = agora; } else jPerd++; }
                });
            } catch (RuntimeException e) { falhas.put("engasgo", erro(e)); } else falhas.put("engasgo", "Exige Android 16 ou mais novo");

            if (apres && Build.VERSION.SDK_INT >= 33) {
                // Várias linhas do tempo por vsync: o mapa precisa de mais espaço que as amostras.
                vId = new long[q * 8]; vT = new long[q * 8];
                Amostras.Fonte vs = a.nova("vsync", "ms até o prazo", "medida", q);
                Choreographer c = Choreographer.getInstance();
                c.postVsyncCallback(new Choreographer.VsyncCallback() {
                    @Override public void onVsync(Choreographer.FrameData d) {
                        if (!vivo) return;
                        Choreographer.FrameTimeline p = d.getPreferredFrameTimeline();
                        vs.poe(d.getFrameTimeNanos(), (p.getDeadlineNanos() - d.getFrameTimeNanos()) / 1e6);
                        // O sistema pode adotar qualquer linha do tempo oferecida neste vsync.
                        for (Choreographer.FrameTimeline x : d.getFrameTimelines()) if (vN < vId.length) { vId[vN] = x.getVsyncId(); vT[vN++] = d.getFrameTimeNanos(); }
                        c.postVsyncCallback(this);
                    }
                });
            }
            if (apres && Build.VERSION.SDK_INT >= 35) ligarApresentacao(q); else if (apres) falhas.put("apresentado", "Exige Android 15 ou mais novo");
            lentas(len);
        }

        @SuppressLint("NewApi")
        private void ligarApresentacao(int q) {
            AttachedSurfaceControl raiz = w.getRootSurfaceControl();
            if (raiz == null) { falhas.put("apresentado", "A janela não expôs a superfície"); return; }
            Amostras.Fonte ap = a.nova("apresentado", "ms do início do quadro até a tela", "medida", q), semHora = a.nova("apresentado.sem_horario", "respostas", "medida", 256);
            Executor ex = h::post;
            Choreographer c = Choreographer.getInstance();
            c.postFrameCallback(new Choreographer.FrameCallback() {
                @Override public void doFrame(long ns) {
                    if (!vivo) return;
                    pedidos[0]++;
                    SurfaceControl.Transaction x = new SurfaceControl.Transaction();
                    x.addTransactionCompletedListener(ex, (s) -> {
                        pedidos[1]++;
                        try (SyncFence f = s.getPresentFence()) {
                            if (f.isValid() && f.getSignalTime() == SyncFence.SIGNAL_TIME_PENDING) f.await(java.time.Duration.ofMillis(20));
                            long v = f.isValid() ? f.getSignalTime() : SyncFence.SIGNAL_TIME_INVALID;
                            if (v > 0 && v != SyncFence.SIGNAL_TIME_PENDING && v != SyncFence.SIGNAL_TIME_INVALID) ap.poe(v, (v - ns) / 1e6); else semHora.poe(System.nanoTime(), 1);
                        }
                    });
                    raiz.applyTransactionOnDraw(x);
                    c.postFrameCallback(this);
                }
            });
        }

        /** Fontes lentas: cada leitura leva o próprio carimbo. Nenhuma usa a linha principal. */
        private void lentas(int len) {
            Amostras.Fonte i = a.nova("bateria.corrente", "µA", "parcial", len), u = a.nova("bateria.tensao", "mV", "medida", len), tb = a.nova("bateria.temperatura", "°C", "medida", len), cg = a.nova("bateria.carga", "µAh", "medida", len),
                fg = a.nova("termico.folga", "fração do limite severo", "medida", len), es = a.nova("termico.estado", "nível de 0 a 6", "medida", len), cpu = a.nova("cpu.lab", "ms acumulados", "parcial", len), rss = a.nova("mem.rss", "MB", "parcial", len), hz = a.nova("tela.taxa", "Hz", "medida", len);
            BatteryManager b = getContext().getSystemService(BatteryManager.class);
            PowerManager pm = getContext().getSystemService(PowerManager.class);
            h.post(new Runnable() {
                int k = 0; double ant = Double.NaN;
                @Override public void run() {
                    if (!vivo) return;
                    long c = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
                    if (c != Long.MIN_VALUE && c != ant) { i.poe(System.nanoTime(), c); ant = c; } // só quando muda: repetir a mesma leitura não é amostra nova
                    if (k % 2 == 0) { cpu.poe(System.nanoTime(), Process.getElapsedCpuTime()); double m = rss(); if (m > 0) rss.poe(System.nanoTime(), m); }
                    if (k % 4 == 0) {
                        Intent x = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                        if (x != null) { long t = System.nanoTime(); int mv = x.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1), dt = x.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE); if (mv > 0) u.poe(t, mv); if (dt != Integer.MIN_VALUE) tb.poe(t, dt / 10.0); }
                        long q = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER); if (q > 0) cg.poe(System.nanoTime(), q);
                        if (Build.VERSION.SDK_INT >= 30 && getActivity().getDisplay() != null) hz.poe(System.nanoTime(), getActivity().getDisplay().getRefreshRate());
                    }
                    if (k % 8 == 0) {
                        if (Build.VERSION.SDK_INT >= 29) es.poe(System.nanoTime(), pm.getCurrentThermalStatus());
                        if (Build.VERSION.SDK_INT >= 30) { float f = pm.getThermalHeadroom(0); if (!Float.isNaN(f)) fg.poe(System.nanoTime(), f); }
                    }
                    k++; h.postDelayed(this, 250);
                }
            });
        }

        /** Tira os ouvintes. Na linha principal. */
        @SuppressLint("NewApi")
        void soltar() {
            vivo = false;
            if (metr != null) try { w.removeOnFrameMetricsAvailableListener(metr); } catch (RuntimeException ignorado) { /* já saiu */ }
            if (reg != null) { reg.flush(); reg.removeAfter(0); }
        }

        /** Situa cada engasgo no instante do vsync dele; sem par, usa a hora em que o aviso chegou e diz isso na confiabilidade. */
        void fecharEngasgos() {
            if (jId == null || falhas.has("engasgo")) return;
            Amostras.Fonte exato = a.nova("engasgo", "tipo (0 nenhum, 1 compositor, 2 app, 4 outro)", "medida", Math.max(1, jN)), aprox = a.nova("engasgo.hora_aproximada", "tipo (0 nenhum, 1 compositor, 2 app, 4 outro)", "parcial", Math.max(1, jN));
            for (int k = 0; k < jN; k++) {
                int p = vN > 0 ? Arrays.binarySearch(vId, 0, vN, jId[k]) : -1;
                if (p >= 0) exato.poe(vT[p], jV[k]); else aprox.poe(jRec[k], jV[k]);
            }
            exato.perdidas = jPerd;
        }
    }

    /** Memória residente do processo, barata o bastante para ler durante o trecho. Não inclui toda a memória gráfica. */
    private static double rss() {
        try (RandomAccessFile f = new RandomAccessFile("/proc/self/statm", "r")) { return Long.parseLong(f.readLine().split(" ")[1]) * (double) Os.sysconf(OsConstants._SC_PAGESIZE) / 1048576.0; }
        catch (IOException | RuntimeException e) { return -1; }
    }

    /** Liga as fontes. O intervalo ainda não começou. */
    @PluginMethod
    public void preparar(PluginCall call) {
        naTela(call, () -> {
            if (atual != null) { atual.soltar(); atual = null; }
            Trecho t = new Trecho(call.getString("nivel", "completo"));
            t.ligar(Math.max(2, Math.min(90, call.getInt("segundos", 10))));
            atual = t; call.resolve();
        });
    }

    /** Começo do intervalo comum a todas as fontes. */
    @PluginMethod
    public void comecar(PluginCall call) { Trecho t = atual; if (t == null) { call.reject("Nada preparado"); return; } t.de = System.nanoTime(); JSObject r = new JSObject(); r.put("de", Long.toString(t.de)); call.resolve(r); }

    /** Fim do intervalo. As fontes seguem ligadas por um instante, para entregar o que ainda pertence a ele. */
    @PluginMethod
    public void terminar(PluginCall call) {
        Trecho t = atual; if (t == null || t.de == 0) { call.reject("Nada começou"); return; }
        t.ate = System.nanoTime(); atual = null;
        Handler tela = new Handler(Looper.getMainLooper());
        tela.postDelayed(() -> { t.soltar(); h.postDelayed(() -> { try { call.resolve(entregar(t, call)); } catch (Exception e) { call.reject(erro(e)); } }, 350); }, 250);
    }

    private JSObject entregar(Trecho t, PluginCall call) throws IOException {
        t.fecharEngasgos();
        // Leitura completa da memória: pesa, por isso só depois do intervalo. Vai com o próprio horário e fora das contas do trecho.
        Debug.MemoryInfo m = new Debug.MemoryInfo(); Debug.getMemoryInfo(m);
        Amostras.Fonte pss = t.a.nova("mem.pss_depois", "MB", "parcial", 1), gr = t.a.nova("mem.graficos_depois", "MB", "parcial", 1);
        pss.poe(System.nanoTime(), m.getTotalPss() / 1024.0);
        String g = m.getMemoryStat("summary.graphics"); if (g != null) gr.poe(System.nanoTime(), Integer.parseInt(g) / 1024.0);
        String ensaio = call.getString("ensaio", ""), trecho = call.getString("trecho", "");
        t.a.gravar(new File(pasta(ensaio), seguro(trecho) + ".android.csv.gz"), ensaio + ";" + call.getInt("sessao", 1) + ";" + trecho + ";", t.de, t.ate);
        JSObject r = new JSObject(); r.put("de", Long.toString(t.de)); r.put("ate", Long.toString(t.ate)); r.put("falhas", t.falhas); r.put("pedidos", t.pedidos[0]); r.put("respostas", t.pedidos[1]);
        JSArray fs = new JSArray();
        for (Amostras.Fonte f : t.a.fontes) {
            JSObject o = new JSObject(); o.put("id", f.id); o.put("un", f.un); o.put("conf", f.conf); o.put("perdidas", f.perdidas); o.put("dentro", f.dentro(t.de, t.ate));
            // Instantes em microssegundos a partir do começo do trecho: exatos no JavaScript.
            JSONArray dt = new JSONArray(), v = new JSONArray();
            try { for (int i = 0; i < f.n; i++) { dt.put((f.t[i] - t.de) / 1000.0); if (Double.isFinite(f.v[i])) v.put(f.v[i]); else v.put(JSObject.NULL); } } catch (JSONException e) { throw new IOException(e); }
            o.put("t", dt); o.put("v", v); fs.put(o);
        }
        r.put("fontes", fs);
        return r;
    }

    @PluginMethod public void cancelar(PluginCall call) { naTela(call, () -> { Trecho t = atual; atual = null; if (t != null) t.soltar(); call.resolve(); }); }

    /* ---------- Toques e janela ---------- */

    /** Toque ou arrasto entregue à página como evento de toque do Android. Coordenadas em px da página. Não mede o atraso da tela sensível. */
    @PluginMethod
    public void gesto(PluginCall call) {
        naTela(call, () -> {
            WebView w = getBridge().getWebView();
            float k = getActivity().getResources().getDisplayMetrics().density;
            float x0 = call.getFloat("x", 0f) * k, y0 = call.getFloat("y", 0f) * k, x1 = call.getFloat("x2", call.getFloat("x", 0f)) * k, y1 = call.getFloat("y2", call.getFloat("y", 0f)) * k;
            int ms = Math.max(30, Math.min(3000, call.getInt("ms", 60)));
            long ini = SystemClock.uptimeMillis(); long de = System.nanoTime();
            envia(w, MotionEvent.ACTION_DOWN, ini, ini, x0, y0);
            Choreographer c = Choreographer.getInstance();
            c.postFrameCallback(new Choreographer.FrameCallback() {
                @Override public void doFrame(long ns) {
                    long agora = SystemClock.uptimeMillis(); float p = Math.min(1f, (agora - ini) / (float) ms);
                    float s = p * p * (3 - 2 * p); // acelera e freia, como um dedo
                    if (p < 1f) { if (x0 != x1 || y0 != y1) envia(w, MotionEvent.ACTION_MOVE, ini, agora, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s); c.postFrameCallback(this); return; }
                    if (x0 != x1 || y0 != y1) envia(w, MotionEvent.ACTION_MOVE, ini, agora, x1, y1);
                    envia(w, MotionEvent.ACTION_UP, ini, agora, x1, y1);
                    JSObject r = new JSObject(); r.put("de", Long.toString(de)); r.put("ate", Long.toString(System.nanoTime())); call.resolve(r);
                }
            });
        });
    }
    private static void envia(WebView w, int acao, long ini, long agora, float x, float y) {
        MotionEvent e = MotionEvent.obtain(ini, agora, acao, x, y, 0); e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        try { w.dispatchTouchEvent(e); } finally { e.recycle(); }
    }

    /** Com a guarda ligada, um toque da pessoa não chega à página: avisa o Lab, que pausa o ensaio. */
    @PluginMethod
    public void guarda(PluginCall call) { naTela(call, () -> { ((LabActivity) getActivity()).guarda = Boolean.TRUE.equals(call.getBoolean("ligar", false)); call.resolve(); }); }

    /** Brilho só desta janela, de 0,05 a 1; negativo devolve ao ajuste do celular. */
    @PluginMethod
    public void brilho(PluginCall call) {
        naTela(call, () -> { float v = call.getFloat("valor", -1f); WindowManager.LayoutParams p = getActivity().getWindow().getAttributes(); p.screenBrightness = v < 0 ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE : Math.max(.05f, Math.min(1f, v)); getActivity().getWindow().setAttributes(p); call.resolve(); });
    }

    /* ---------- Conferir a evidência: lê na imagem da janela o código desenhado pela página ---------- */

    /** Faixa com `bits` + 2 células: a primeira branca, a última preta, e entre elas o número em binário. Retângulo em px da página. */
    @PluginMethod
    public void lerCodigo(PluginCall call) {
        if (Build.VERSION.SDK_INT < 26) { call.reject("Exige Android 8 ou mais novo"); return; }
        naTela(call, () -> {
            float k = getActivity().getResources().getDisplayMetrics().density;
            int[] o = new int[2]; getBridge().getWebView().getLocationInWindow(o);
            float x = call.getFloat("x", 0f), y = call.getFloat("y", 0f), l = call.getFloat("l", 0f), a = call.getFloat("a", 0f);
            Rect r = new Rect(o[0] + Math.round(x * k), o[1] + Math.round(y * k), o[0] + Math.round((x + l) * k), o[1] + Math.round((y + a) * k));
            int bits = call.getInt("bits", 12), vezes = Math.min(200, call.getInt("vezes", 40)), pausa = Math.max(8, call.getInt("pausaMs", 60)), cel = bits + 2;
            Bitmap b = Bitmap.createBitmap(cel * 4, 4, Bitmap.Config.ARGB_8888);
            JSArray out = new JSArray(); Window w = getActivity().getWindow();
            new Runnable() {
                int n = 0;
                @Override public void run() {
                    if (n >= vezes) { JSObject s = new JSObject(); s.put("leituras", out); call.resolve(s); return; }
                    n++; long t0 = System.nanoTime();
                    try {
                        PixelCopy.request(w, r, b, (cod) -> {
                            JSObject s = new JSObject(); s.put("pediu", Long.toString(t0)); s.put("t", Long.toString(System.nanoTime()));
                            if (cod != PixelCopy.SUCCESS) s.put("erro", cod);
                            else if (claro(b, 0) < 160 || claro(b, cel - 1) > 95) s.put("erro", "calibração");
                            else { int v = 0; for (int i = 0; i < bits; i++) v = v << 1 | (claro(b, i + 1) > 128 ? 1 : 0); s.put("codigo", v); }
                            synchronized (out) { out.put(s); }
                            h.postDelayed(this, pausa);
                        }, h);
                    } catch (RuntimeException e) { call.reject(erro(e)); }
                }
            }.run();
        });
    }
    private static int claro(Bitmap b, int cel) { int p = b.getPixel(cel * 4 + 2, 2); return (Color.red(p) + Color.green(p) + Color.blue(p)) / 3; }

    /* ---------- Arquivos do ensaio, na área privada do Lab ---------- */

    private static String seguro(String s) { String r = s == null ? "" : s.replaceAll("[^A-Za-z0-9_-]", "-"); if (r.isEmpty()) throw new IllegalArgumentException("nome vazio"); return r; }
    private File pasta(String ensaio) throws IOException { File p = new File(getContext().getFilesDir(), "ensaios/" + seguro(ensaio)); if (!p.isDirectory() && !p.mkdirs()) throw new IOException("sem espaço para gravar"); return p; }
    private static void escreve(File f, String txt, boolean somar) throws IOException {
        if (somar) { try (FileOutputStream o = new FileOutputStream(f, true)) { o.write(txt.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); } return; }
        File t = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(t)) { o.write(txt.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); }
        if (!t.renameTo(f)) throw new IOException("não gravou " + f.getName());
    }
    private static String le(File f) throws IOException { try (InputStream i = new FileInputStream(f)) { byte[] b = new byte[(int) f.length()]; int n = 0, k; while (n < b.length && (k = i.read(b, n, b.length - n)) > 0) n += k; return new String(b, 0, n, StandardCharsets.UTF_8); } }
    private interface Faz { JSObject em() throws IOException, JSONException; }
    private void fora(PluginCall call, Faz f) { h.post(() -> { try { call.resolve(f.em()); } catch (IOException | JSONException | RuntimeException e) { call.reject(erro(e)); } }); }

    @PluginMethod
    public void gravar(PluginCall call) {
        fora(call, () -> { escreve(new File(pasta(call.getString("ensaio")), seguro(call.getString("nome")) + ".json"), call.getString("texto", ""), Boolean.TRUE.equals(call.getBoolean("somar", false))); return new JSObject(); });
    }
    @PluginMethod
    public void ler(PluginCall call) { fora(call, () -> { File f = new File(pasta(call.getString("ensaio")), seguro(call.getString("nome")) + ".json"); JSObject r = new JSObject(); r.put("texto", f.isFile() ? le(f) : JSObject.NULL); return r; }); }
    @PluginMethod
    public void listar(PluginCall call) {
        fora(call, () -> { JSArray a = new JSArray(); File[] l = new File(getContext().getFilesDir(), "ensaios").listFiles(File::isDirectory); if (l != null) { Arrays.sort(l); for (File f : l) a.put(f.getName()); } JSObject r = new JSObject(); r.put("ensaios", a); return r; });
    }
    @PluginMethod
    public void apagar(PluginCall call) { fora(call, () -> { File p = pasta(call.getString("ensaio")); File[] l = p.listFiles(); if (l != null) for (File f : l) if (!f.delete()) throw new IOException("não apagou " + f.getName()); if (!p.delete()) throw new IOException("não apagou"); return new JSObject(); }); }

    /** Amostras do lado da página, já no relógio do Android (µs a partir do começo do trecho). */
    @PluginMethod
    public void anexar(PluginCall call) {
        fora(call, () -> {
            String ensaio = call.getString("ensaio"), trecho = call.getString("trecho"), pre = ensaio + ";" + call.getInt("sessao", 1) + ";" + trecho + ";"; long de = Long.parseLong(call.getString("de", "0")), ate = Long.parseLong(call.getString("ate", "0"));
            JSArray fs = call.getArray("fontes", new JSArray()); Amostras a = new Amostras();
            for (int i = 0; i < fs.length(); i++) {
                org.json.JSONObject f = fs.getJSONObject(i); JSONArray t = f.getJSONArray("t"), v = f.getJSONArray("v"); Amostras.Fonte x = a.nova(f.getString("id"), f.getString("un"), f.getString("conf"), Math.max(1, t.length()));
                for (int k = 0; k < t.length(); k++) x.poe(de + Math.round(t.getDouble(k) * 1000), v.isNull(k) ? Double.NaN : v.getDouble(k));
            }
            a.gravar(new File(pasta(ensaio), seguro(trecho) + ".pagina.csv.gz"), pre, de, ate); return new JSObject();
        });
    }

    /** Emenda todas as partes num arquivo só, em Downloads. */
    @PluginMethod
    public void exportarBruto(PluginCall call) {
        fora(call, () -> {
            File[] l = pasta(call.getString("ensaio")).listFiles((d, n) -> n.endsWith(".csv.gz"));
            if (l == null || l.length == 0) throw new IOException("Este ensaio não tem amostras brutas");
            Arrays.sort(l); List<File> partes = new ArrayList<>(Arrays.asList(l));
            return RelatorioPlugin.gravar(getContext().getContentResolver(), seguro(call.getString("nome")) + ".csv.gz", "application/gzip", (o) -> {
                GZIPOutputStream z = new GZIPOutputStream(o); z.write(Amostras.CABECALHO.getBytes(StandardCharsets.UTF_8)); z.finish();
                byte[] b = new byte[65536]; for (File f : partes) try (InputStream i = new FileInputStream(f)) { int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); }
            });
        });
    }
}
