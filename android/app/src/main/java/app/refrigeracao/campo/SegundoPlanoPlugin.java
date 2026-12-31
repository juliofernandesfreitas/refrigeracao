package app.refrigeracao.campo;

import android.content.Intent;
import android.view.View;
import android.webkit.WebView;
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
    /** A parte web está mandando ou recebendo leituras pela internet: não pode ser pausada com a tela apagada. */
    private boolean semPausa = false;
    /** O app está fora da tela (outro app, tela bloqueada). */
    private boolean foraDaTela = false;

    /** App abrindo ou fechando: nada está conectado; a parte web liga de novo quando precisar. */
    @Override
    public void load() { parar(); }

    @Override
    protected void handleOnStart() {
        foraDaTela = false;
        super.handleOnStart();
    }

    @Override
    protected void handleOnStop() {
        super.handleOnStop();
        foraDaTela = true;
        // O Android avisa a página de que ela sumiu um pouco depois do onStop: repete para valer por último.
        manterPaginaAtiva(300);
        manterPaginaAtiva(2000);
    }

    /**
     * Página escondida tem os temporizadores segurados (até um por minuto) e pode ser congelada pelo WebView depois de
     * alguns minutos. Dizer a ela que a janela segue visível evita as duas coisas; nada é desenhado com a tela apagada.
     */
    private void manterPaginaAtiva(long espera) {
        final WebView w = getBridge().getWebView();
        if (w == null) return;
        w.postDelayed(() -> { if (semPausa && foraDaTela) w.dispatchWindowVisibilityChanged(View.VISIBLE); }, espera);
    }

    @PluginMethod
    public void semPausa(PluginCall call) {
        final boolean ligar = Boolean.TRUE.equals(call.getBoolean("ligar", false));
        getActivity().runOnUiThread(() -> {
            semPausa = ligar;
            if (foraDaTela) {
                if (ligar) manterPaginaAtiva(0);
                else if (getBridge().getWebView() != null) getBridge().getWebView().dispatchWindowVisibilityChanged(View.GONE);
            }
            call.resolve();
        });
    }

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
