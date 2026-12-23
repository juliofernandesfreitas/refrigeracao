package app.refrigeracao.campo;

import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Ponte do botão Consulta › Projetos para o visualizador de projetos 2D e 3D (módulo android/visualizador).
 * O visualizador abre em telas nativas próprias, fora do WebView, numa tarefa separada.
 */
@CapacitorPlugin(name = "Visualizador")
public class VisualizadorPlugin extends Plugin {
    /** Mesmo limite do módulo: as telas do visualizador só ficam ligadas a partir do Android 11. */
    private static boolean disponivel() {
        return Build.VERSION.SDK_INT >= 30;
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("disponivel", disponivel());
        call.resolve(r);
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        if (!disponivel()) {
            call.reject("O visualizador de projetos precisa do Android 11 ou mais novo.");
            return;
        }
        Intent i = new Intent();
        i.setClassName(getContext(), "br.app.visualizador.ui.MainActivity");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("Não foi possível abrir o visualizador: " + e.getMessage());
        }
    }
}
