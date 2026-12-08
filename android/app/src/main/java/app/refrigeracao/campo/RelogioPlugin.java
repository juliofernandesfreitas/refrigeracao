package app.refrigeracao.campo;

import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.android.gms.wearable.CapabilityClient;
import com.google.android.gms.wearable.CapabilityInfo;
import com.google.android.gms.wearable.ChannelClient;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataItemBuffer;
import com.google.android.gms.wearable.DataMap;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.Wearable;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Ponte com o app do relógio (Galaxy Watch, Wear OS) pela Data Layer do Google:
 *  - acha o relógio que tem o app (capacidade "refrigeracao_relogio") e lê a versão que ele gravou;
 *  - manda as leituras ao vivo (mensagem "/refrigeracao/leituras", JSON);
 *  - atualiza o relógio: baixa o APK do relógio e manda pelo canal "/refrigeracao/apk".
 * O formato está em relogio/PROTOCOLO.md.
 */
@CapacitorPlugin(name = "Relogio")
public class RelogioPlugin extends Plugin {
    private static final String CAPACIDADE = "refrigeracao_relogio";
    private static final String CAMINHO_LEITURAS = "/refrigeracao/leituras";
    private static final String CAMINHO_APK = "/refrigeracao/apk";
    private static final String CAMINHO_VERSAO = "/refrigeracao/relogio/versao";
    /** Procura o relógio de novo depois disso (ms), para não perguntar a cada leitura. */
    private static final long VALIDADE_NOS = 20_000;

    private final ExecutorService fila = Executors.newSingleThreadExecutor();
    private final ExecutorService envio = Executors.newSingleThreadExecutor();
    private List<Node> nos = new ArrayList<>();
    private long nosEm = 0;
    private volatile boolean atualizando = false;

    /** Relógios com o app, perto ou não (FILTER_ALL) — com "proximo" dizendo se dá para falar agora. */
    private List<Node> relogios(boolean forcar) throws Exception {
        long agora = System.currentTimeMillis();
        if (!forcar && agora - nosEm < VALIDADE_NOS) return nos;
        CapabilityInfo info = Tasks.await(
            Wearable.getCapabilityClient(getContext()).getCapability(CAPACIDADE, CapabilityClient.FILTER_REACHABLE), 10, TimeUnit.SECONDS);
        nos = new ArrayList<>(info.getNodes());
        nosEm = agora;
        return nos;
    }

    /** Estado: tem relógio com o app? Qual versão? */
    @PluginMethod
    public void estado(PluginCall call) {
        fila.execute(() -> {
            JSObject r = new JSObject();
            JSArray lista = new JSArray();
            try {
                for (Node n : relogios(true)) {
                    JSObject o = new JSObject();
                    o.put("id", n.getId());
                    o.put("nome", n.getDisplayName());
                    o.put("proximo", n.isNearby());
                    lista.put(o);
                }
                r.put("servicos", true);
            } catch (Exception e) {
                // Sem Google Play Services / sem Galaxy Wearable: nenhum relógio.
                r.put("servicos", false);
                r.put("erro", String.valueOf(e.getMessage()));
            }
            r.put("relogios", lista);
            lerVersao(r);
            call.resolve(r);
        });
    }

    private void lerVersao(JSObject r) {
        try {
            Uri uri = new Uri.Builder().scheme("wear").path(CAMINHO_VERSAO).build();
            DataItemBuffer itens = Tasks.await(Wearable.getDataClient(getContext()).getDataItems(uri, com.google.android.gms.wearable.DataClient.FILTER_PREFIX), 10, TimeUnit.SECONDS);
            long maior = -1;
            String nome = null;
            for (DataItem item : itens) {
                DataMap m = DataMapItem.fromDataItem(item).getDataMap();
                long c = m.getLong("versaoCodigo", -1);
                if (c > maior) { maior = c; nome = m.getString("versaoNome"); }
            }
            itens.release();
            if (maior >= 0) {
                r.put("versaoCodigo", maior);
                r.put("versaoNome", nome);
            }
        } catch (Exception e) {
            // Relógio nunca abriu o app: sem versão.
        }
    }

    /** Manda um pacote de leituras (JSON) para os relógios. Rápido e sem fila: se o anterior não saiu, este substitui. */
    @PluginMethod
    public void enviarLeituras(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("Faltou o JSON."); return; }
        final byte[] dados = json.getBytes(StandardCharsets.UTF_8);
        envio.execute(() -> {
            int enviados = 0;
            try {
                for (Node n : relogios(false)) {
                    try {
                        Tasks.await(Wearable.getMessageClient(getContext()).sendMessage(n.getId(), CAMINHO_LEITURAS, dados), 5, TimeUnit.SECONDS);
                        enviados++;
                    } catch (Exception e) {
                        nosEm = 0; // procura de novo na próxima
                    }
                }
            } catch (Exception e) {
                nosEm = 0;
            }
            JSObject r = new JSObject();
            r.put("enviados", enviados);
            call.resolve(r);
        });
    }

    /**
     * Atualiza o app do relógio pelo Bluetooth: baixa o APK do endereço dado e manda pelo canal.
     * Avisa o andamento no evento "andamento" ({etapa, fracao, mensagem}).
     */
    @PluginMethod
    public void atualizar(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) { call.reject("Endereço do APK inválido."); return; }
        if (atualizando) { call.reject("Já tem uma atualização em andamento."); return; }
        atualizando = true;
        fila.execute(() -> {
            File apk = new File(getContext().getCacheDir(), "relogio.apk");
            try {
                List<Node> alvo = relogios(true);
                if (alvo.isEmpty()) throw new Exception("Nenhum relógio com o app por perto. Abra o app no relógio uma vez e tente de novo.");
                baixar(url, apk);
                int ok = 0;
                for (Node n : alvo) {
                    avisar("enviando", 0, "Enviando para " + n.getDisplayName() + "…");
                    if (enviarArquivo(n, apk)) ok++;
                }
                if (ok == 0) throw new Exception("O relógio não recebeu o arquivo. Chegue o celular perto e tente de novo.");
                avisar("enviado", 1, "Enviado. Toque em \"Atualizar\" no relógio.");
                JSObject r = new JSObject();
                r.put("relogios", ok);
                call.resolve(r);
            } catch (Exception e) {
                avisar("erro", 0, String.valueOf(e.getMessage()));
                call.reject(String.valueOf(e.getMessage()));
            } finally {
                apk.delete();
                atualizando = false;
            }
        });
    }

    private void baixar(String endereco, File destino) throws Exception {
        avisar("baixando", 0, "Baixando a versão nova…");
        HttpURLConnection c = (HttpURLConnection) new URL(endereco).openConnection();
        c.setInstanceFollowRedirects(true);
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("Accept", "application/octet-stream");
        int codigo = c.getResponseCode();
        if (codigo != 200) throw new Exception("Não deu para baixar (HTTP " + codigo + ").");
        long total = c.getContentLengthLong();
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(destino)) {
            byte[] buf = new byte[64 * 1024];
            long lido = 0;
            long ultimoAviso = 0;
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                lido += n;
                long agora = System.currentTimeMillis();
                if (total > 0 && agora - ultimoAviso > 300) {
                    ultimoAviso = agora;
                    avisar("baixando", (double) lido / total, "Baixando a versão nova…");
                }
            }
        } finally {
            c.disconnect();
        }
    }

    /** Abre o canal, manda o arquivo e espera o relógio terminar de receber (até 3 min). */
    private boolean enviarArquivo(Node n, File apk) throws Exception {
        ChannelClient canais = Wearable.getChannelClient(getContext());
        ChannelClient.Channel canal = Tasks.await(canais.openChannel(n.getId(), CAMINHO_APK), 15, TimeUnit.SECONDS);
        final CountDownLatch fim = new CountDownLatch(1);
        final boolean[] certo = { false };
        ChannelClient.ChannelCallback aviso = new ChannelClient.ChannelCallback() {
            @Override
            public void onOutputClosed(ChannelClient.Channel ch, int motivo, int erro) {
                if (ch.equals(canal)) { certo[0] = motivo == CLOSE_REASON_NORMAL; fim.countDown(); }
            }

            @Override
            public void onChannelClosed(ChannelClient.Channel ch, int motivo, int erro) {
                if (ch.equals(canal)) fim.countDown();
            }
        };
        Tasks.await(canais.registerChannelCallback(canal, aviso), 10, TimeUnit.SECONDS);
        try {
            Tasks.await(canais.sendFile(canal, Uri.fromFile(apk)), 30, TimeUnit.SECONDS);
            boolean terminou = fim.await(3, TimeUnit.MINUTES);
            return terminou && certo[0];
        } finally {
            try { Tasks.await(canais.unregisterChannelCallback(canal, aviso), 5, TimeUnit.SECONDS); } catch (Exception ignorado) { /* já fechou */ }
            try { Tasks.await(canais.close(canal), 5, TimeUnit.SECONDS); } catch (Exception ignorado) { /* já fechou */ }
        }
    }

    private void avisar(String etapa, double fracao, String mensagem) {
        JSObject o = new JSObject();
        o.put("etapa", etapa);
        o.put("fracao", fracao);
        o.put("mensagem", mensagem);
        notifyListeners("andamento", o);
    }
}
