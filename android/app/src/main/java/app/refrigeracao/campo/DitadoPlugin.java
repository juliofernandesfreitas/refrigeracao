package app.refrigeracao.campo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

/** Ponte da Agenda (Nova visita) para ditar por voz: abre a janela de voz do Google em português e devolve o texto falado. */
@CapacitorPlugin(name = "Ditado")
public class DitadoPlugin extends Plugin {

    @PluginMethod
    public void ouvir(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, call.getString("dica", "Fale a visita"));
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, i, "aoOuvir");
        } catch (ActivityNotFoundException e) {
            call.reject("indisponivel");
        } catch (Exception e) {
            call.reject("erro");
        }
    }

    @ActivityCallback
    private void aoOuvir(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        String texto = "";
        if (resultado.getResultCode() == Activity.RESULT_OK && resultado.getData() != null) {
            ArrayList<String> lista = resultado.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (lista != null && !lista.isEmpty()) texto = lista.get(0);
        }
        JSObject r = new JSObject();
        r.put("texto", texto);
        call.resolve(r);
    }
}
