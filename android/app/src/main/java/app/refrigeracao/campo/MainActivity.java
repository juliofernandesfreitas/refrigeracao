package app.refrigeracao.campo;

import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final float TAXA_ALVO = 120f;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        pedir120Hz();
    }

    @Override
    public void onResume() {
        super.onResume();
        pedir120Hz();
    }

    /**
     * Prioriza 120 Hz entre os modos disponíveis na resolução atual.
     * Sem isso, alguns aparelhos deixam apps com WebView em 60 Hz.
     */
    private void pedir120Hz() {
        Display tela = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
        if (tela == null) return;
        Display.Mode atual = tela.getMode();
        Display.Mode melhor = atual;
        for (Display.Mode m : tela.getSupportedModes()) {
            boolean mesmaResolucao = m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight();
            if (mesmaResolucao && Math.abs(m.getRefreshRate() - TAXA_ALVO)
                    < Math.abs(melhor.getRefreshRate() - TAXA_ALVO)) melhor = m;
        }
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.preferredDisplayModeId != melhor.getModeId() || p.preferredRefreshRate != melhor.getRefreshRate()) {
            p.preferredDisplayModeId = melhor.getModeId();
            p.preferredRefreshRate = melhor.getRefreshRate();
            getWindow().setAttributes(p);
        }
        if (Build.VERSION.SDK_INT >= 35 && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setRequestedFrameRate(melhor.getRefreshRate());
        }
    }
}
