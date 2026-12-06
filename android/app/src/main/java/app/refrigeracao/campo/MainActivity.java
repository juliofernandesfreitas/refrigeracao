package app.refrigeracao.campo;

import android.content.Context;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final float TAXA_ALVO = 120f;

    private DisplayManager telas;

    /** Se o usuário troca a resolução (ex.: FHD+ → QHD+ 3120x1440) com o app aberto, pede de novo os 120 Hz. */
    private final DisplayManager.DisplayListener ouvinteTela = new DisplayManager.DisplayListener() {
        @Override
        public void onDisplayAdded(int displayId) {}

        @Override
        public void onDisplayRemoved(int displayId) {}

        @Override
        public void onDisplayChanged(int displayId) {
            Display tela = telaAtual();
            if (tela != null && tela.getDisplayId() == displayId) pedir120Hz();
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        telas = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        if (telas != null) telas.registerDisplayListener(ouvinteTela, new Handler(Looper.getMainLooper()));
        pedir120Hz();
    }

    @Override
    public void onResume() {
        super.onResume();
        pedir120Hz();
    }

    @Override
    public void onDestroy() {
        if (telas != null) telas.unregisterDisplayListener(ouvinteTela);
        super.onDestroy();
    }

    private Display telaAtual() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
    }

    /**
     * Prioriza 120 Hz entre as taxas disponíveis na resolução que o usuário escolheu.
     * Sem isso, alguns aparelhos deixam apps com WebView em 60 Hz.
     * Pede só a taxa (preferredRefreshRate), não um modo de tela inteiro (preferredDisplayModeId): o modo
     * inclui a resolução, e um modo guardado de antes de trocar FHD+ ↔ QHD+ prendia a tela na resolução antiga.
     */
    private void pedir120Hz() {
        Display tela = telaAtual();
        if (tela == null) return;
        Display.Mode atual = tela.getMode();
        float melhor = atual.getRefreshRate();
        for (Display.Mode m : tela.getSupportedModes()) {
            boolean mesmaResolucao = m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight();
            if (mesmaResolucao && Math.abs(m.getRefreshRate() - TAXA_ALVO) < Math.abs(melhor - TAXA_ALVO)) melhor = m.getRefreshRate();
        }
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
