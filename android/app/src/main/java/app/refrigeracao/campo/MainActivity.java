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

    private DisplayManager telas;

    /** Se o usuário troca a resolução (ex.: FHD+ → QHD+ 3120x1440) com o app aberto, pede de novo a taxa máxima. */
    private final DisplayManager.DisplayListener ouvinteTela = new DisplayManager.DisplayListener() {
        @Override
        public void onDisplayAdded(int displayId) {}

        @Override
        public void onDisplayRemoved(int displayId) {}

        @Override
        public void onDisplayChanged(int displayId) {
            Display tela = telaAtual();
            if (tela != null && tela.getDisplayId() == displayId) pedirTaxaMaxima();
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        telas = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        if (telas != null) telas.registerDisplayListener(ouvinteTela, new Handler(Looper.getMainLooper()));
        pedirTaxaMaxima();
    }

    @Override
    public void onResume() {
        super.onResume();
        pedirTaxaMaxima();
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
     * Pede ao Android a maior taxa de atualização da tela (ex.: 120 Hz) na resolução que o usuário escolheu.
     * Sem isso, alguns aparelhos deixam apps com WebView em 60 Hz.
     * Pede só a taxa (preferredRefreshRate), não um modo de tela inteiro (preferredDisplayModeId): o modo
     * inclui a resolução, e um modo guardado de antes de trocar FHD+ ↔ QHD+ prendia a tela na resolução antiga.
     */
    private void pedirTaxaMaxima() {
        Display tela = telaAtual();
        if (tela == null) return;
        Display.Mode atual = tela.getMode();
        float maior = atual.getRefreshRate();
        for (Display.Mode m : tela.getSupportedModes()) {
            boolean mesmaResolucao = m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight();
            if (mesmaResolucao && m.getRefreshRate() > maior) maior = m.getRefreshRate();
        }
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.preferredDisplayModeId != 0 || p.preferredRefreshRate != maior) {
            p.preferredDisplayModeId = 0;
            p.preferredRefreshRate = maior;
            getWindow().setAttributes(p);
        }
    }
}
