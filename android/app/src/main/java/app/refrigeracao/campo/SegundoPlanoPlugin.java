package app.refrigeracao.campo;

import android.content.Intent;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Liga e desliga o serviço em primeiro plano que mantém o app vivo com a tela bloqueada, em outro app
 * ou na câmera, enquanto o manifold ou o vacuômetro estiverem conectados.
 */
@CapacitorPlugin(name = "SegundoPlano")
public class SegundoPlanoPlugin extends Plugin {
    /** App abrindo ou fechando: nada está conectado; a parte web liga de novo quando precisar. */
    @Override
    public void load() { parar(); }

    @Override
    protected void handleOnDestroy() {
        parar();
        super.handleOnDestroy();
    }

    private void parar() {
        try {
            getContext().stopService(new Intent(getContext(), InstrumentosService.class));
        } catch (Exception ignorado) { /* já parado */ }
    }

    @PluginMethod
    public void ligar(PluginCall call) {
        try {
            Intent i = new Intent(getContext(), InstrumentosService.class);
            ContextCompat.startForegroundService(getContext(), i);
            call.resolve();
        } catch (Exception e) {
            // Sem permissão de Bluetooth ou o sistema recusou: o app segue sem o serviço.
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void desligar(PluginCall call) {
        parar();
        call.resolve();
    }
}
