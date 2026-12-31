package app.refrigeracao.lab;

import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInfo;
import android.content.res.Configuration;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.TreeSet;

/** Condições do aparelho. Nada que identifique a pessoa: sem número de série, conta, rede ou localização. */
@CapacitorPlugin(name = "Aparelho")
public class AparelhoPlugin extends Plugin {
    @PluginMethod
    public void info(PluginCall call) { getActivity().runOnUiThread(() -> { try { call.resolve(ler()); } catch (RuntimeException e) { call.reject(String.valueOf(e)); } }); }

    private JSObject ler() {
        JSObject r = new JSObject();
        r.put("labVersao", BuildConfig.VERSION_NAME); r.put("labCommit", BuildConfig.COMMIT);
        r.put("fabricante", Build.MANUFACTURER); r.put("modelo", Build.MODEL); r.put("android", Build.VERSION.RELEASE); r.put("sdk", Build.VERSION.SDK_INT);
        if (Build.VERSION.SDK_INT >= 31) r.put("chip", Build.SOC_MODEL);
        PackageInfo w = Build.VERSION.SDK_INT >= 26 ? WebView.getCurrentWebViewPackage() : null;
        r.put("webview", w == null ? JSObject.NULL : w.packageName + " " + w.versionName);

        Configuration c = getActivity().getResources().getConfiguration();
        DisplayMetrics m = getActivity().getResources().getDisplayMetrics();
        r.put("escalaLetra", c.fontScale); r.put("densidade", m.density); r.put("dpi", c.densityDpi);
        r.put("dpiPadrao", DisplayMetrics.DENSITY_DEVICE_STABLE);
        r.put("larguraDp", c.screenWidthDp); r.put("alturaDp", c.screenHeightDp);
        r.put("temaEscuro", (c.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        r.put("telaDividida", getActivity().isInMultiWindowMode());

        Display d = Build.VERSION.SDK_INT >= 30 ? getActivity().getDisplay() : getActivity().getWindowManager().getDefaultDisplay();
        if (d != null) {
            r.put("resolucao", d.getMode().getPhysicalWidth() + " x " + d.getMode().getPhysicalHeight()); r.put("taxaHz", d.getRefreshRate());
            TreeSet<Integer> tx = new TreeSet<>();
            for (Display.Mode x : d.getSupportedModes()) if (x.getPhysicalWidth() == d.getMode().getPhysicalWidth()) tx.add(Math.round(x.getRefreshRate()));
            JSArray a = new JSArray(); for (int t : tx) a.put(t); r.put("taxasHz", a);
        }
        WindowInsetsCompat in = ViewCompat.getRootWindowInsets(getActivity().getWindow().getDecorView());
        if (in != null) {
            r.put("margensBarras", margem(in.getInsets(WindowInsetsCompat.Type.systemBars()), m.density));
            r.put("margensCamera", margem(in.getInsets(WindowInsetsCompat.Type.displayCutout()), m.density));
            r.put("margensGestos", margem(in.getInsets(WindowInsetsCompat.Type.systemGestures()), m.density));
            // Com botões, a barra de baixo recebe toque; com gestos, não.
            r.put("navegacao", in.getInsets(WindowInsetsCompat.Type.tappableElement()).bottom > 0 ? "botões" : "gestos");
        }
        PowerManager p = getActivity().getSystemService(PowerManager.class);
        r.put("rede", rede());
        r.put("economiaEnergia", p.isPowerSaveMode());
        if (Build.VERSION.SDK_INT >= 29) r.put("termicoEstado", p.getCurrentThermalStatus());
        if (Build.VERSION.SDK_INT >= 30) { float f = p.getThermalHeadroom(0); r.put("termicoFolga", Float.isNaN(f) ? JSObject.NULL : (Object) f); }
        Intent b = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (b != null) {
            int max = b.getIntExtra(BatteryManager.EXTRA_SCALE, -1), n = b.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            r.put("bateriaPct", max > 0 && n >= 0 ? (Object) Math.round(100f * n / max) : JSObject.NULL);
            int dt = b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE); if (dt != Integer.MIN_VALUE) r.put("tempBateria", dt / 10.0);
            r.put("carregando", b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0);
        }
        try { r.put("brilho", Settings.System.getInt(getContext().getContentResolver(), Settings.System.SCREEN_BRIGHTNESS)); r.put("brilhoAutomatico", Settings.System.getInt(getContext().getContentResolver(), Settings.System.SCREEN_BRIGHTNESS_MODE) == 1); }
        catch (Settings.SettingNotFoundException | SecurityException e) { r.put("brilho", JSObject.NULL); }
        return r;
    }

    private static JSObject margem(Insets i, float k) { JSObject o = new JSObject(); o.put("cima", i.top / k); o.put("direita", i.right / k); o.put("baixo", i.bottom / k); o.put("esquerda", i.left / k); return o; }

    /** Cor dos ícones das barras do Android, conforme o fundo da versão aberta. */
    @PluginMethod
    public void barras(PluginCall call) {
        boolean escuro = Boolean.TRUE.equals(call.getBoolean("fundoEscuro", false));
        getActivity().runOnUiThread(() -> {
            WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getActivity().getWindow(), getActivity().getWindow().getDecorView());
            c.setAppearanceLightStatusBars(!escuro); c.setAppearanceLightNavigationBars(!escuro); call.resolve();
        });
    }

    /** "retrato", "paisagem" ou "livre". Serve à conferência de layout. */
    @PluginMethod
    public void orientar(PluginCall call) {
        String m = call.getString("modo", "livre");
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation("retrato".equals(m) ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : "paisagem".equals(m) ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
            call.resolve();
        });
    }

    /** Só o tipo de rede, para o relatório do Teste do servidor. Nome e endereço da rede não são lidos. */
    private String rede() {
        ConnectivityManager m = (ConnectivityManager) getContext().getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities c = m == null ? null : m.getNetworkCapabilities(m.getActiveNetwork());
        if (c == null) return "nenhuma";
        return c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "wifi" : c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "movel" : c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ? "cabo" : "outra";
    }

    /** Letra do aplicativo real, de 80 a 200%. */
    @PluginMethod
    public void letraDaPagina(PluginCall call) {
        int p = Math.max(80, Math.min(200, call.getInt("porcento", 100)));
        getActivity().runOnUiThread(() -> { LabActivity a = (LabActivity) getActivity(); a.zoomDaLetra = p; a.letra(); call.resolve(); });
    }

    @PluginMethod
    public void telaAcesa(PluginCall call) {
        boolean s = Boolean.TRUE.equals(call.getBoolean("ligar", false));
        getActivity().runOnUiThread(() -> { if (s) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); call.resolve(); });
    }
}
