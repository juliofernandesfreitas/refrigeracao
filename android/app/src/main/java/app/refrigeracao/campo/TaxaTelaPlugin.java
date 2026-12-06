package app.refrigeracao.campo;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Ponte do app (Mais › Aparência) para escolher a taxa da tela: 60, 90 ou 120 Hz, no app todo. */
@CapacitorPlugin(name = "TaxaTela")
public class TaxaTelaPlugin extends Plugin {

    @PluginMethod
    public void info(PluginCall call) {
        MainActivity a = (MainActivity) getActivity();
        a.runOnUiThread(() -> call.resolve(a.infoTaxa()));
    }

    @PluginMethod
    public void definir(PluginCall call) {
        Float hz = call.getFloat("hz");
        if (hz == null || hz < 1f || hz > 240f) {
            call.reject("Taxa inválida");
            return;
        }
        MainActivity a = (MainActivity) getActivity();
        a.runOnUiThread(() -> {
            a.definirTaxaAlvo(hz);
            JSObject r = a.infoTaxa();
            call.resolve(r);
        });
    }
}
