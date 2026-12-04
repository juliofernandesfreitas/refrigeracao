package app.refrigeracao.campo;

import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        pedirTaxaMaxima();
    }

    @Override
    public void onResume() {
        super.onResume();
        pedirTaxaMaxima();
    }

    /**
     * Pede ao Android a maior taxa de atualização da tela (ex.: 120 Hz) na resolução atual.
     * Sem isso, alguns aparelhos deixam apps com WebView em 60 Hz.
     */
    private void pedirTaxaMaxima() {
        Display tela = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
        if (tela == null) return;
        Display.Mode atual = tela.getMode();
        Display.Mode melhor = atual;
        for (Display.Mode m : tela.getSupportedModes()) {
            boolean mesmaResolucao = m.getPhysicalWidth() == atual.getPhysicalWidth() && m.getPhysicalHeight() == atual.getPhysicalHeight();
            if (mesmaResolucao && m.getRefreshRate() > melhor.getRefreshRate()) melhor = m;
        }
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (p.preferredDisplayModeId != melhor.getModeId()) {
            p.preferredDisplayModeId = melhor.getModeId();
            p.preferredRefreshRate = melhor.getRefreshRate();
            getWindow().setAttributes(p);
        }
    }
}
