package app.refrigeracao.campo;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/**
 * Ponte da Agenda (Nova visita) para ditar por voz. Escuta direto pelo reconhecedor de fala do Android (sem abrir
 * a janela do Assistente) e manda o texto parcial para a tela enquanto a pessoa fala. Se o celular não tiver o
 * reconhecedor, cai na janela de voz do sistema.
 */
@CapacitorPlugin(name = "Ditado", permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microfone") })
public class DitadoPlugin extends Plugin {
    private SpeechRecognizer reconhecedor;
    private PluginCall chamada;

    @PluginMethod
    public void ouvir(PluginCall call) {
        if (getPermissionState("microfone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microfone", call, "aoPermitir");
            return;
        }
        comecar(call);
    }

    @PermissionCallback
    private void aoPermitir(PluginCall call) {
        if (getPermissionState("microfone") == PermissionState.GRANTED) comecar(call);
        else call.reject("Permita o microfone nas configurações do app.", "permissao");
    }

    /** Termina de ouvir e entrega o que foi dito até agora. */
    @PluginMethod
    public void parar(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (reconhecedor != null) reconhecedor.stopListening();
            call.resolve();
        });
    }

    @PluginMethod
    public void cancelar(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            encerrar();
            if (chamada != null) {
                JSObject r = new JSObject();
                r.put("texto", "");
                chamada.resolve(r);
                chamada = null;
            }
            call.resolve();
        });
    }

    private void comecar(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            usarJanela(call);
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                encerrar();
                chamada = call;
                reconhecedor = SpeechRecognizer.createSpeechRecognizer(getContext());
                reconhecedor.setRecognitionListener(ouvinte);
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "pt-BR");
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
                reconhecedor.startListening(i);
            } catch (Exception e) {
                encerrar();
                chamada = null;
                usarJanela(call);
            }
        });
    }

    private void encerrar() {
        if (reconhecedor != null) {
            try {
                reconhecedor.destroy();
            } catch (Exception ignorado) {
                // já encerrado
            }
            reconhecedor = null;
        }
    }

    private static String primeiro(Bundle b) {
        if (b == null) return "";
        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return l != null && !l.isEmpty() ? l.get(0) : "";
    }

    private final RecognitionListener ouvinte = new RecognitionListener() {
        @Override
        public void onReadyForSpeech(Bundle params) {
            notifyListeners("pronto", new JSObject());
        }

        @Override
        public void onPartialResults(Bundle parcial) {
            JSObject o = new JSObject();
            o.put("texto", primeiro(parcial));
            notifyListeners("parcial", o);
        }

        @Override
        public void onResults(Bundle resultados) {
            PluginCall c = chamada;
            chamada = null;
            encerrar();
            if (c == null) return;
            JSObject r = new JSObject();
            r.put("texto", primeiro(resultados));
            c.resolve(r);
        }

        @Override
        public void onError(int erro) {
            PluginCall c = chamada;
            chamada = null;
            encerrar();
            if (c == null) return;
            if (erro == SpeechRecognizer.ERROR_NO_MATCH || erro == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                JSObject r = new JSObject();
                r.put("texto", "");
                r.put("naoOuviu", true);
                c.resolve(r);
            } else if (erro == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                c.reject("Permita o microfone nas configurações do app.", "permissao");
            } else if (erro == SpeechRecognizer.ERROR_NETWORK || erro == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                c.reject("Sem internet para reconhecer a voz.", "rede");
            } else {
                c.reject("Erro do reconhecedor de voz (" + erro + ").", "erro");
            }
        }

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float rmsdB) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int eventType, Bundle params) {}
    };

    /** Plano B: a janela de voz do sistema. */
    private void usarJanela(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Fale a visita");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, i, "aoOuvirJanela");
        } catch (ActivityNotFoundException e) {
            call.reject("Este celular não tem reconhecimento de voz.", "indisponivel");
        } catch (Exception e) {
            call.reject("Não consegui abrir o reconhecimento de voz.", "erro");
        }
    }

    @ActivityCallback
    private void aoOuvirJanela(PluginCall call, ActivityResult resultado) {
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

    @Override
    protected void handleOnDestroy() {
        encerrar();
        super.handleOnDestroy();
    }
}
