package app.refrigeracao.lab;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.MotionEvent;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/** Tela única do Lab: a mesma base do app oficial (Capacitor e WebView), sem as partes nativas dele. */
public class LabActivity extends BridgeActivity {
    private static final float TAXA = 120f;
    private final Handler fila = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate(Bundle estado) {
        registerPlugin(AparelhoPlugin.class);
        registerPlugin(MetricasPlugin.class);
        registerPlugin(RelatorioPlugin.class);
        registerPlugin(EnsaioPlugin.class);
        super.onCreate(estado);
        if (getBridge() == null || getBridge().getWebView() == null) { mostrarErro("O WebView do Android não abriu."); return; }
        letra();
        aplicarTaxa();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { voltar(); }
        });
        // Se a página não avisar que abriu, mostra o motivo em vez de uma tela vazia.
        fila.postDelayed(this::conferirAbertura, 12_000);
    }

    @Override public void onResume() { super.onResume(); aplicarTaxa(); }

    @Override public void onDestroy() { fila.removeCallbacksAndMessages(null); super.onDestroy(); }

    @Override
    public void onConfigurationChanged(Configuration nova) {
        super.onConfigurationChanged(nova);
        letra();
        if (getBridge() != null) getBridge().triggerWindowJSEvent("lab:config");
    }

    /** Ligada durante um ensaio. Os toques do roteiro vão direto ao WebView e não passam por aqui; o que chega é da pessoa. */
    volatile boolean guarda = false;

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (!guarda) return super.dispatchTouchEvent(e);
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN && getBridge() != null) getBridge().triggerWindowJSEvent("lab:toque");
        return true;
    }

    /** Aviso, painel de notificações ou outro app por cima: o trecho em andamento deixa de valer. */
    @Override
    public void onWindowFocusChanged(boolean tem) {
        super.onWindowFocusChanged(tem);
        if (!tem && guarda && getBridge() != null) getBridge().triggerWindowJSEvent("lab:perdeu");
    }

    /** Aumento da letra feito pelo WebView. 100 nas telas do Lab; com o aplicativo real aberto, o mesmo que ele recebe quando instalado. */
    volatile int zoomDaLetra = 100;

    /** O aumento automático do WebView é desligado; a página lê a escala do Android e se reorganiza. */
    void letra() {
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w != null) w.getSettings().setTextZoom(zoomDaLetra);
    }

    /** A página decide o que o Voltar fecha; se não houver nada, o Lab sai da frente, como o Android faz. */
    private void voltar() {
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w == null) { finish(); return; }
        w.evaluateJavascript("window.__labVoltar?window.__labVoltar():false", (r) -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    /** Mesmo pedido de 120 Hz do app oficial (MainActivity.aplicarTaxa): só a taxa, sem prender a resolução. */
    void aplicarTaxa() {
        Display d = Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
        if (d == null) return;
        Display.Mode atual = d.getMode();
        float melhor = 0;
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight()
                    && (melhor == 0 || Math.abs(m.getRefreshRate() - TAXA) < Math.abs(melhor - TAXA))) melhor = m.getRefreshRate();
        if (melhor == 0) return;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.preferredRefreshRate != melhor) { p.preferredRefreshRate = melhor; getWindow().setAttributes(p); }
        if (Build.VERSION.SDK_INT >= 35 && getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().setRequestedFrameRate(melhor);
    }

    private void conferirAbertura() {
        getBridge().getWebView().evaluateJavascript("window.__labPronto===true?'ok':JSON.stringify({url:location.href,erros:window.__labErros||'página não carregada'})",
            (r) -> { if (!"\"ok\"".equals(r)) mostrarErro(r); });
    }

    private void mostrarErro(String motivo) {
        String web = "?";
        try { if (Build.VERSION.SDK_INT >= 26 && WebView.getCurrentWebViewPackage() != null) web = WebView.getCurrentWebViewPackage().versionName; } catch (RuntimeException ignorado) { /* fica "?" */ }
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(48, 160, 48, 96);
        c.setBackgroundColor(Color.WHITE);
        TextView t = new TextView(this);
        t.setTextIsSelectable(true);
        t.setTextColor(Color.BLACK);
        t.setTextSize(16);
        t.setText("O Refrigeração Lab não conseguiu abrir a página.\n\nTire uma foto desta tela ou copie o texto e envie na conversa.\n\nVersão " + BuildConfig.VERSION_NAME + " (" + BuildConfig.COMMIT + ")\nAndroid "
            + Build.VERSION.RELEASE + ", " + Build.MODEL + "\nWebView " + web + "\n\n" + motivo);
        c.addView(t);
        Button b = new Button(this);
        b.setText("Abrir de novo");
        b.setOnClickListener((v) -> recreate());
        c.addView(b);
        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(Color.WHITE);
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w != null) {
            // Saída de emergência: as telas abrem direto do APK, sem a parte Android (sem painel nem relatórios).
            Button so = new Button(this);
            so.setText("Abrir só as telas");
            so.setOnClickListener((v) -> { ((ViewGroup) s.getParent()).removeView(s); w.loadUrl("file:///android_asset/public/index.html"); });
            c.addView(so);
        }
        s.addView(c);
        addContentView(s, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }
}
