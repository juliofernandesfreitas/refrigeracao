package app.refrigeracao.lab;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Debug;
import android.os.Handler;
import android.os.PowerManager;
import android.os.Process;
import android.os.StatFs;
import android.os.SystemClock;
import android.provider.Settings;
import android.system.Os;
import android.system.OsConstants;
import android.view.Display;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Leituras acrescentadas no Lab 0.8. Nenhuma pede permissão. O que o aparelho não mostra sai com o motivo, nunca como zero. */
final class Extras {
    private Extras() {}

    private static String linha(String arquivo) throws IOException { try (BufferedReader r = new BufferedReader(new FileReader(arquivo))) { return r.readLine(); } }

    /** "nome" e tempo de CPU (em tiques) de uma linha de /proc/.../stat. O nome pode ter espaços e parênteses: vale o último fecha. */
    static Object[] linhaDeCpu(String stat) {
        if (stat == null) return null;
        int a = stat.indexOf('('), b = stat.lastIndexOf(')'); if (a < 0 || b < a) return null;
        String[] c = stat.substring(b + 1).trim().split("\\s+"); if (c.length < 13) return null;
        try { return new Object[]{stat.substring(a + 1, b), Long.parseLong(c[11]) + Long.parseLong(c[12])}; } catch (NumberFormatException e) { return null; }
    }
    private static Map<Integer, Object[]> linhas() {
        Map<Integer, Object[]> m = new HashMap<>(); File[] l = new File("/proc/self/task").listFiles(); if (l == null) return m;
        for (File f : l) try { Object[] x = linhaDeCpu(linha(f + "/stat")); if (x != null) m.put(Integer.parseInt(f.getName()), x); } catch (IOException | NumberFormatException e) { /* a linha acabou no meio da leitura */ }
        return m;
    }

    /** CPU de cada linha de execução do processo do Lab: principal, desenho e GPU do WebView. */
    static MetricasPlugin.Sonda porLinha() {
        Map<Integer, Object[]> ini = linhas(); long t0 = SystemClock.elapsedRealtime(), tique = Math.max(1, Os.sysconf(OsConstants._SC_CLK_TCK));
        return (o) -> {
            Map<Integer, Object[]> fim = linhas(); double seg = (SystemClock.elapsedRealtime() - t0) / 1000.0;
            double principal = Double.NaN, desenho = 0, gpu = 0, maior = -1; boolean temD = false, temG = false; String nome = ""; JSArray todas = new JSArray();
            for (Map.Entry<Integer, Object[]> e : fim.entrySet()) {
                Object[] a = ini.get(e.getKey()); String n = (String) e.getValue()[0];
                double p = 100.0 * ((Long) e.getValue()[1] - (a == null ? 0 : (Long) a[1])) / tique / seg;
                if (e.getKey() == Process.myPid()) { principal = p; n = "principal"; }
                if (n.equals("RenderThread")) { desenho += p; temD = true; }
                if (n.contains("Gpu") || n.contains("Viz")) { gpu += p; temG = true; }
                if (p > maior) { maior = p; nome = n; }
                if (p >= 1) { JSObject x = new JSObject(); x.put("nome", n); x.put("pct", p); todas.put(x); }
            }
            String un = "% de um núcleo";
            o.put("cpuPrincipal", Double.isNaN(principal) ? MetricasPlugin.nao("A linha principal não apareceu") : MetricasPlugin.ok(principal, un, 2, seg * 1000));
            o.put("cpuDesenho", temD ? MetricasPlugin.ok(desenho, un, 2, seg * 1000) : MetricasPlugin.nao("A linha de desenho não apareceu"));
            o.put("cpuWebGpu", temG ? MetricasPlugin.ok(gpu, un, 2, seg * 1000) : MetricasPlugin.nao("O WebView não mostrou uma linha de GPU neste processo"));
            if (maior < 0) { o.put("cpuMaior", MetricasPlugin.nao("Nenhuma linha foi lida")); o.put("linhas", MetricasPlugin.nao("Nenhuma linha foi lida")); return; }
            JSObject m = MetricasPlugin.ok(maior, un + ", em " + nome, 2, seg * 1000); m.put("todas", todas); o.put("cpuMaior", m);
            o.put("linhas", MetricasPlugin.ok(fim.size(), "linhas de execução", 1, Double.NaN));
        };
    }

    /** Velocidade de cada núcleo, duas vezes por segundo: o núcleo mais rápido em cada leitura e a média de todos. */
    static MetricasPlugin.Sonda velocidade(Handler h) {
        int nuc = Runtime.getRuntime().availableProcessors(); long[] topo = new long[64], media = new long[64]; int[] n = new int[1]; boolean[] vivo = {true}; String[] falha = new String[1];
        h.post(new Runnable() {
            @Override public void run() {
                if (!vivo[0] || n[0] >= topo.length) return;
                long mx = 0, s = 0; int k = 0;
                for (int i = 0; i < nuc; i++) try { long v = Long.parseLong(linha("/sys/devices/system/cpu/cpu" + i + "/cpufreq/scaling_cur_freq").trim()); mx = Math.max(mx, v); s += v; k++; } catch (IOException | RuntimeException e) { falha[0] = e.getMessage(); }
                if (k > 0) { topo[n[0]] = mx; media[n[0]++] = s / k; }
                h.postDelayed(this, 500);
            }
        });
        return (o) -> {
            vivo[0] = false; String m = "O Android não mostrou a velocidade dos núcleos" + (falha[0] == null ? "" : ": " + falha[0]);
            if (n[0] == 0) { o.put("cpuGHz", MetricasPlugin.nao(m)); o.put("cpuGHzMedia", MetricasPlugin.nao(m)); return; }
            o.put("cpuGHz", MetricasPlugin.ok(Estatistica.percentil(topo, n[0], 1) / 1e6, "GHz no núcleo mais rápido (pico)", n[0], 500));
            o.put("cpuGHzMedia", MetricasPlugin.ok(Estatistica.media(media, n[0]) / 1e6, "GHz, média de todos os núcleos", n[0], 500));
        };
    }

    private static long status(String campo) {
        try (BufferedReader r = new BufferedReader(new FileReader("/proc/self/status"))) { String l; while ((l = r.readLine()) != null) if (l.startsWith(campo + ":")) return Long.parseLong(l.replaceAll("\\D", "")); } catch (IOException | NumberFormatException e) { return -1; }
        return -1;
    }
    private static long art(String k) { String v = Debug.getRuntimeStat(k); return v == null || v.isEmpty() ? -1 : Long.parseLong(v); }

    static MetricasPlugin.Sonda memoria(Context c) {
        long q0 = art("art.gc.gc-count"), t0 = art("art.gc.gc-time");
        return (o) -> {
            long q = art("art.gc.gc-count"), t = art("art.gc.gc-time");
            if (q0 < 0 || q < 0) o.put("coletas", MetricasPlugin.nao("O Android não informou")); else { JSObject x = MetricasPlugin.ok(q - q0, "limpezas durante o teste", 2, Double.NaN); x.put("ms", t - t0); o.put("coletas", x); }
            long rss = status("VmRSS"), pico = status("VmHWM");
            o.put("memRss", rss > 0 ? MetricasPlugin.ok(rss / 1024.0, "MB", 1, Double.NaN) : MetricasPlugin.nao("Sem leitura"));
            o.put("memPico", pico > 0 ? MetricasPlugin.ok(pico / 1024.0, "MB desde que o Lab abriu", 1, Double.NaN) : MetricasPlugin.nao("Sem leitura"));
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo(); c.getSystemService(ActivityManager.class).getMemoryInfo(m);
            JSObject r = MetricasPlugin.ok(m.availMem / 1073741824.0, "GB livres", 1, Double.NaN); r.put("totalGB", m.totalMem / 1073741824.0); r.put("pouca", m.lowMemory); o.put("ramLivre", r);
            o.put("ramUso", m.totalMem > 0 ? MetricasPlugin.ok(100.0 * (m.totalMem - m.availMem) / m.totalMem, "% da memória do celular em uso", 1, Double.NaN) : MetricasPlugin.nao("Sem leitura"));
            StatFs s = new StatFs(c.getFilesDir().getPath()); o.put("espaco", MetricasPlugin.ok(s.getAvailableBytes() / 1e9, "GB livres", 1, Double.NaN));
        };
    }

    private static Object ou(boolean vale, Object v) { return vale ? v : JSObject.NULL; }
    /** O que faltar vai como nulo. */
    static JSObject leitura(Context c) {
        BatteryManager b = c.getSystemService(BatteryManager.class); Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED)); JSObject r = new JSObject();
        long q = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER), a = b.getLongProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
        int n = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), de = i == null ? 0 : i.getIntExtra(BatteryManager.EXTRA_SCALE, 0), mv = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1), t = i == null ? Integer.MIN_VALUE : i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
        r.put("t", SystemClock.elapsedRealtime()); r.put("cargaUAh", ou(q > 0, q)); r.put("corrente", ou(a != Long.MIN_VALUE, a)); r.put("tensaoMv", ou(mv > 0, mv)); r.put("tempC", ou(t != Integer.MIN_VALUE, t / 10.0)); r.put("nivel", ou(n >= 0 && de > 0, 100.0 * n / Math.max(1, de))); r.put("ligado", i != null && i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0);
        r.put("estado", Build.VERSION.SDK_INT < 29 ? JSObject.NULL : (Object) c.getSystemService(PowerManager.class).getCurrentThermalStatus());
        return r;
    }

    static MetricasPlugin.Sonda bateria(Context c) {
        return (o) -> {
            Intent i = c.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int n = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), de = i == null ? 0 : i.getIntExtra(BatteryManager.EXTRA_SCALE, 100), st = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_STATUS, -1), sa = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_HEALTH, -1), li = i == null ? -1 : i.getIntExtra(BatteryManager.EXTRA_PLUGGED, -1);
            o.put("nivel", n >= 0 && de > 0 ? MetricasPlugin.ok(100.0 * n / de, "%", 1, Double.NaN) : MetricasPlugin.nao("Sem leitura"));
            String e = st == BatteryManager.BATTERY_STATUS_CHARGING ? "Carregando" : st == BatteryManager.BATTERY_STATUS_FULL ? "Cheia" : st == BatteryManager.BATTERY_STATUS_DISCHARGING || st == BatteryManager.BATTERY_STATUS_NOT_CHARGING ? "Sem carregar" : null;
            if (e == null) o.put("carregador", MetricasPlugin.nao("O aparelho não informa")); else { JSObject x = MetricasPlugin.ok(e, "", 1, Double.NaN); x.put("ligado", li > 0); o.put("carregador", x); }
            String s = sa == BatteryManager.BATTERY_HEALTH_GOOD ? "Boa" : sa == BatteryManager.BATTERY_HEALTH_OVERHEAT ? "Quente demais" : sa == BatteryManager.BATTERY_HEALTH_COLD ? "Fria demais" : sa == BatteryManager.BATTERY_HEALTH_DEAD ? "Esgotada" : sa == BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE ? "Tensão alta" : null;
            o.put("saude", s == null ? MetricasPlugin.nao("O aparelho não informa") : MetricasPlugin.ok(s, "", 1, Double.NaN));
            int ci = i == null ? -1 : i.getIntExtra("android.os.extra.CYCLE_COUNT", -1);
            o.put("ciclos", ci > 0 ? MetricasPlugin.ok(ci, "ciclos de carga", 1, Double.NaN) : MetricasPlugin.nao(Build.VERSION.SDK_INT < 34 ? "Exige Android 14 ou mais novo" : "O aparelho não informa"));
            PowerManager p = c.getSystemService(PowerManager.class);
            o.put("economia", MetricasPlugin.ok(p.isPowerSaveMode() ? "Ligada" : "Desligada", "", 1, Double.NaN));
            if (Build.VERSION.SDK_INT < 31) o.put("previsao", MetricasPlugin.nao("Exige Android 12 ou mais novo"));
            else { java.time.Duration d = p.getBatteryDischargePrediction(); o.put("previsao", d == null ? MetricasPlugin.nao("O Android não deu previsão (no carregador, não há)") : MetricasPlugin.ok(d.toMinutes() / 60.0, "horas até acabar, pelo Android", 1, Double.NaN)); }
        };
    }

    static MetricasPlugin.Sonda tela(Context c, Display d) {
        return (o) -> {
            Display.Mode m = d.getMode(); float mx = 0; for (Display.Mode x : d.getSupportedModes()) mx = Math.max(mx, x.getRefreshRate());
            o.put("resolucao", MetricasPlugin.ok(m.getPhysicalWidth() + " x " + m.getPhysicalHeight(), "pontos", 1, Double.NaN));
            o.put("taxaMaxima", mx > 0 ? MetricasPlugin.ok((double) mx, "Hz", 1, Double.NaN) : MetricasPlugin.nao("Sem leitura"));
            int b = Settings.System.getInt(c.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, -1);
            o.put("brilho", b >= 0 ? MetricasPlugin.ok(b, "no ajuste do Android", 1, Double.NaN) : MetricasPlugin.nao("O aparelho não informa"));
            o.put("hdr", Build.VERSION.SDK_INT < 26 ? MetricasPlugin.nao("Exige Android 8 ou mais novo") : MetricasPlugin.ok(d.isHdr() ? "Sim" : "Não", "", 1, Double.NaN));
            o.put("aberto", MetricasPlugin.ok((SystemClock.elapsedRealtime() - Process.getStartElapsedRealtime()) / 60000.0, "minutos desde que o Lab abriu", 1, Double.NaN));
        };
    }
}
