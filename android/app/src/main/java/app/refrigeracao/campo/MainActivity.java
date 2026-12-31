package app.refrigeracao.campo;

import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.WindowManager;
import app.refrigeracao.campo.atualizacao.AtualizadorApkPlugin;
import app.refrigeracao.campo.simulador.SimuladorVulkanPlugin;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.util.TreeSet;

public class MainActivity extends BridgeActivity {
    /** Taxa pedida quando a pessoa ainda não escolheu (Mais › Aparência › Taxa da tela). */
    private static final float TAXA_PADRAO = 120f;
    private static final String PREFS = "tela";
    private static final String CHAVE_TAXA = "taxaAlvo";

    private DisplayManager telas;
    private float taxaAlvo = TAXA_PADRAO;
    /** Taxa que ficou pedida de fato (a disponível mais perto da escolhida). */
    private float taxaAplicada = 0f;

    /** Se o usuário troca a resolução (ex.: FHD+ → QHD+ 3120x1440) com o app aberto, pede de novo a taxa escolhida. */
    private final DisplayManager.DisplayListener ouvinteTela = new DisplayManager.DisplayListener() {
        @Override
        public void onDisplayAdded(int displayId) {}

        @Override
        public void onDisplayRemoved(int displayId) {}

        @Override
        public void onDisplayChanged(int displayId) {
            Display tela = telaAtual();
            if (tela != null && tela.getDisplayId() == displayId) aplicarTaxa();
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(TaxaTelaPlugin.class);
        registerPlugin(DitadoPlugin.class);
        registerPlugin(RelogioPlugin.class);
        registerPlugin(SegundoPlanoPlugin.class);
        registerPlugin(SimuladorVulkanPlugin.class);
        registerPlugin(VisualizadorPlugin.class);
        registerPlugin(AtualizadorApkPlugin.class);
        super.onCreate(savedInstanceState);
        // A escolha fica guardada também aqui, para valer desde a abertura, antes da parte web carregar.
        taxaAlvo = getSharedPreferences(PREFS, MODE_PRIVATE).getFloat(CHAVE_TAXA, TAXA_PADRAO);
        telas = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        if (telas != null) telas.registerDisplayListener(ouvinteTela, new Handler(Looper.getMainLooper()));
        aplicarTaxa();
    }

    @Override
    public void onResume() {
        super.onResume();
        aplicarTaxa();
    }

    @Override
    public void onDestroy() {
        if (telas != null) telas.unregisterDisplayListener(ouvinteTela);
        super.onDestroy();
    }

    /** Chamado pela ponte TaxaTela: guarda a escolha (60, 90, 120…) e aplica já. */
    void definirTaxaAlvo(float hz) {
        taxaAlvo = hz;
        SharedPreferences.Editor e = getSharedPreferences(PREFS, MODE_PRIVATE).edit();
        e.putFloat(CHAVE_TAXA, hz);
        e.apply();
        aplicarTaxa();
    }

    /** Taxa escolhida, a aplicada e as que a tela oferece na resolução atual. */
    JSObject infoTaxa() {
        JSObject r = new JSObject();
        r.put("alvo", taxaAlvo);
        r.put("aplicada", taxaAplicada);
        JSArray lista = new JSArray();
        for (Float t : taxasDisponiveis()) lista.put(Math.round(t));
        r.put("disponiveis", lista);
        return r;
    }

    private Display telaAtual() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
    }

    private TreeSet<Float> taxasDisponiveis() {
        TreeSet<Float> taxas = new TreeSet<>();
        Display tela = telaAtual();
        if (tela == null) return taxas;
        Display.Mode atual = tela.getMode();
        for (Display.Mode m : tela.getSupportedModes()) {
            if (m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight()) taxas.add(m.getRefreshRate());
        }
        return taxas;
    }

    /**
     * Pede a taxa escolhida (a disponível mais perto; no empate, a menor) na resolução que o usuário escolheu.
     * Sem isso, alguns aparelhos deixam apps com WebView em 60 Hz.
     * Pede só a taxa (preferredRefreshRate), não um modo de tela inteiro (preferredDisplayModeId): o modo
     * inclui a resolução, e um modo guardado de antes de trocar FHD+ ↔ QHD+ prendia a tela na resolução antiga.
     */
    private void aplicarTaxa() {
        TreeSet<Float> taxas = taxasDisponiveis();
        if (taxas.isEmpty()) return;
        float melhor = taxas.first();
        for (Float t : taxas) if (Math.abs(t - taxaAlvo) < Math.abs(melhor - taxaAlvo) - 0.5f) melhor = t;
        taxaAplicada = melhor;
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.preferredDisplayModeId != 0 || p.preferredRefreshRate != melhor) {
            p.preferredDisplayModeId = 0;
            p.preferredRefreshRate = melhor;
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 35 && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setRequestedFrameRate(melhor);
        }
    }
}
