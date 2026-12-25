package app.refrigeracao.campo;

import android.net.Uri;
import android.os.SystemClock;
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
import com.google.android.gms.wearable.MessageClient;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.Wearable;
import io.github.muntashirakon.adb.AdbStream;
import java.io.File;
import java.io.FileInputStream;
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
 *  - recebe os comandos dos testes (mensagem "/refrigeracao/comando", JSON) e as quedas de sinal que ele
 *    anotou ("/refrigeracao/quedas"), e avisa a parte web (eventos "comando" e "quedas");
 *  - atualiza o relógio: baixa o APK do relógio e manda pelo canal "/refrigeracao/apk".
 * O formato está em relogio/PROTOCOLO.md.
 */
@CapacitorPlugin(name = "Relogio")
public class RelogioPlugin extends Plugin {
    private static final String CAPACIDADE = "refrigeracao_relogio";
    private static final String CAMINHO_LEITURAS = "/refrigeracao/leituras";
    private static final String CAMINHO_COMANDO = "/refrigeracao/comando";
    private static final String CAMINHO_QUEDAS = "/refrigeracao/quedas";
    private static final String CAMINHO_APK = "/refrigeracao/apk";
    private static final String CAMINHO_VERSAO = "/refrigeracao/relogio/versao";
    /** Procura o relógio de novo depois disso (ms), para não perguntar a cada leitura. Curto: é daqui que sai se a leitura vai pela internet. */
    private static final long VALIDADE_NOS = 5_000;
    /** A parte web desiste de um envio em 10 s: o que esperou mais que isto na fila já é leitura velha. */
    private static final long ESPERA_MAXIMA = 2_000;

    private final ExecutorService fila = Executors.newSingleThreadExecutor();
    private final ExecutorService envio = Executors.newSingleThreadExecutor();
    /** Depuração sem fio numa fila própria: não espera a procura do relógio pelo Bluetooth (até 20 s). */
    private final ExecutorService filaAdb = Executors.newSingleThreadExecutor();
    private final ExecutorService tentativaAdb = Executors.newCachedThreadPool();
    private volatile List<Node> nos = new ArrayList<>();
    private volatile long nosEm = 0;
    private volatile boolean atualizando = false;
    private CaminhoProprio proprio;

    private final MessageClient.OnMessageReceivedListener ouvinteComando = (m) -> {
        String evento = CAMINHO_COMANDO.equals(m.getPath()) ? "comando" : CAMINHO_QUEDAS.equals(m.getPath()) ? "quedas" : null;
        if (evento == null) return;
        JSObject o = new JSObject();
        o.put("json", new String(m.getData(), StandardCharsets.UTF_8));
        // Guardado até a parte web estar pronta; ela recusa o comando que chegar velho.
        notifyListeners(evento, o, true);
    };

    @Override
    public void load() {
        proprio = new CaminhoProprio(getContext(), (evento, json) -> {
            JSObject o = new JSObject();
            o.put("json", json);
            notifyListeners(evento, o, true);
        });
        fila.execute(proprio::parear);
        try {
            Wearable.getMessageClient(getContext()).addListener(ouvinteComando);
        } catch (Exception ignorado) { /* sem Google Play Services: não há relógio */ }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            Wearable.getMessageClient(getContext()).removeListener(ouvinteComando);
        } catch (Exception ignorado) { /* nada a desligar */ }
        proprio.usar(false);
        fila.shutdown();
        envio.shutdown();
        filaAdb.shutdown();
        tentativaAdb.shutdown();
        super.handleOnDestroy();
    }

    /** Diz à parte web que este APK entrega os comandos do relógio (nos antigos este método não existe). */
    @PluginMethod
    public void recebeComandos(PluginCall call) { call.resolve(); }

    /** Relógios com o app, perto ou não (FILTER_ALL) — com "proximo" dizendo se dá para falar agora. */
    private List<Node> relogios(boolean forcar) throws Exception {
        long agora = System.currentTimeMillis();
        if (!forcar && agora - nosEm < VALIDADE_NOS) return nos;
        CapabilityInfo info = Tasks.await(
            Wearable.getCapabilityClient(getContext()).getCapability(CAPACIDADE, CapabilityClient.FILTER_REACHABLE), 3, TimeUnit.SECONDS);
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
                // Relógios ligados ao celular, com ou sem o app (para a 1ª instalação).
                JSArray ligados = new JSArray();
                try {
                    for (Node n : Tasks.await(Wearable.getNodeClient(getContext()).getConnectedNodes(), 10, TimeUnit.SECONDS)) {
                        JSObject o = new JSObject();
                        o.put("id", n.getId());
                        o.put("nome", n.getDisplayName());
                        o.put("proximo", n.isNearby());
                        ligados.put(o);
                    }
                } catch (Exception ignorado) { /* sem a lista: segue só com quem tem o app */ }
                r.put("ligados", ligados);
            } catch (Exception e) {
                // Sem Google Play Services / sem Galaxy Wearable: nenhum relógio.
                r.put("servicos", false);
                r.put("erro", String.valueOf(e.getMessage()));
            }
            r.put("relogios", lista);
            lerVersao(r);
            JSObject p = new JSObject();
            p.put("par", proprio.temPar());
            p.put("emUso", proprio.emUso());
            if (proprio.erro() != null) p.put("erro", proprio.erro());
            r.put("proprio", p);
            call.resolve(r);
            // Com esta tela aberta, o par com o servidor se refaz logo. Depois da resposta, para não segurar a tela.
            if (!proprio.temPar()) proprio.parear();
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

    /** Manda um pacote de leituras (JSON) para os relógios. Os prazos somam menos que os 10 s da parte web, para não formar fila. */
    @PluginMethod
    public void enviarLeituras(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("Faltou o JSON."); return; }
        final byte[] dados = json.getBytes(StandardCharsets.UTF_8);
        // Há instrumento ligado ou teste rodando: só assim vale abrir conexão com o servidor.
        final boolean ligado = Boolean.TRUE.equals(call.getBoolean("ligado", false));
        final long pedido = SystemClock.elapsedRealtime();
        envio.execute(() -> {
            if (SystemClock.elapsedRealtime() - pedido > ESPERA_MAXIMA) { call.reject("Leitura velha."); return; }
            int enviados = 0;
            int perto = 0;
            try {
                List<Node> alvo = relogios(false);
                // Sem o app achado pela capacidade (a lista dela pode demorar a voltar quando o relógio só está pela
                // internet): manda para os relógios ligados mesmo assim. Quem não tem o app só ignora a mensagem.
                if (alvo.isEmpty()) {
                    try {
                        alvo = new ArrayList<>(Tasks.await(Wearable.getNodeClient(getContext()).getConnectedNodes(), 2, TimeUnit.SECONDS));
                    } catch (Exception ignorado) { /* segue sem relógio */ }
                    nosEm = 0; // a próxima vez procura a capacidade de novo
                }
                // Longe: primeiro o nosso servidor; o caminho do Google fica de reserva.
                boolean longe = true;
                for (Node n : alvo) if (n.isNearby()) longe = false;
                proprio.usar(longe && ligado);
                if (!longe && proprio.horaDeParear() && !fila.isShutdown()) fila.execute(() -> { if (proprio.horaDeParear()) proprio.parear(); });
                if (proprio.mandar(json)) { enviados = 1; alvo = new ArrayList<>(); }
                for (Node n : alvo) {
                    try {
                        Tasks.await(Wearable.getMessageClient(getContext()).sendMessage(n.getId(), CAMINHO_LEITURAS, dados), 4, TimeUnit.SECONDS);
                        enviados++;
                        // Perto = Bluetooth. Longe = o Google entrega pela internet (4G ou Wi-Fi do relógio).
                        if (n.isNearby()) perto++;
                    } catch (Exception e) {
                        nosEm = 0; // procura de novo na próxima
                    }
                }
            } catch (Exception e) {
                nosEm = 0;
            }
            JSObject r = new JSObject();
            r.put("enviados", enviados);
            r.put("perto", perto);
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

    // ---------- Depuração sem fio (ADB pelo Wi-Fi) ----------

    private static final String ATIVIDADE_RELOGIO = "app.refrigeracao.campo/app.refrigeracao.campo.relogio.MainActivity";

    /** Pareia com o relógio usando o código de 6 dígitos de "Parear novo dispositivo" (uma vez só). */
    @PluginMethod
    public void parear(PluginCall call) {
        String host = call.getString("host");
        Integer porta = call.getInt("porta");
        String codigo = call.getString("codigo");
        if (host == null || porta == null || codigo == null) { call.reject("Preencha o endereço, a porta e o código."); return; }
        if (android.os.Build.VERSION.SDK_INT < 30) { call.reject("Parear pelo Wi-Fi precisa de Android 11 ou mais novo no celular."); return; }
        filaAdb.execute(() -> {
            try {
                AdbRelogio adb = AdbRelogio.obter(getContext());
                boolean ok = comPrazo(() -> adb.pair(host.trim(), porta, codigo.trim()), 25,
                    "O relógio não respondeu no endereço " + host.trim() + ":" + porta + ". Confira o IP e a porta da tela do código e se o relógio está no mesmo Wi-Fi.");
                if (!ok) throw new Exception("O relógio recusou o código. Gere um código novo e tente de novo.");
                call.resolve();
            } catch (Exception e) {
                call.reject(textoErro(e));
            }
        });
    }

    /** Conecta: procura o relógio na rede sozinho; se não achar e vier endereço:porta, usa ele. */
    private AdbRelogio conectarAdb(String host, Integer porta) throws Exception {
        if (android.os.Build.VERSION.SDK_INT < 30) throw new Exception("A depuração sem fio precisa de Android 11 ou mais novo no celular.");
        AdbRelogio adb = AdbRelogio.obter(getContext());
        if (adb.isConnected()) return adb;
        avisar("conectando", 0, "Procurando o relógio na rede Wi-Fi…");
        boolean ok = false;
        try { ok = adb.autoConnect(getContext(), 8000); } catch (Exception ignorado) { /* tenta o endereço */ }
        if (!ok && host != null && porta != null) {
            final String h = host.trim();
            final int p = porta;
            ok = comPrazo(() -> adb.connect(h, p), 20, "O relógio não respondeu em " + h + ":" + p + ".");
        }
        if (!ok) throw new Exception("Não achei o relógio pelo Wi-Fi. Confira se a depuração sem fio está ligada no relógio e se os dois estão na mesma rede.");
        return adb;
    }

    /** Roda uma tentativa de rede com prazo: sem isso, um IP errado deixa o botão girando por minutos. */
    private <T> T comPrazo(java.util.concurrent.Callable<T> tarefa, int segundos, String mensagemPrazo) throws Exception {
        java.util.concurrent.Future<T> f = tentativaAdb.submit(tarefa);
        try {
            return f.get(segundos, TimeUnit.SECONDS);
        } catch (java.util.concurrent.TimeoutException t) {
            f.cancel(true);
            throw new Exception(mensagemPrazo);
        } catch (java.util.concurrent.ExecutionException e) {
            Throwable c = e.getCause();
            if (c instanceof Exception) throw (Exception) c;
            throw new Exception(String.valueOf(c));
        }
    }

    /** Roda um comando no relógio e devolve o que ele respondeu. */
    private static String executar(AdbRelogio adb, String comando) throws Exception {
        AdbStream fluxo = adb.openStream("exec:" + comando);
        try (InputStream in = fluxo.openInputStream()) {
            return lerTudo(in);
        } finally {
            try { fluxo.close(); } catch (Exception ignorado) { /* já fechou */ }
        }
    }

    private static String lerTudo(InputStream in) throws Exception {
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
        byte[] b = new byte[4096];
        int n;
        try {
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
        } catch (java.io.IOException fim) {
            // O relógio fechou o fluxo: é o fim normal da resposta.
        }
        return o.toString("UTF-8").trim();
    }

    /**
     * Instala (ou atualiza) o app no relógio pela depuração sem fio, sem tocar no relógio:
     * baixa o APK, manda para o "cmd package install", libera a atualização pelo Bluetooth e abre o app.
     */
    @PluginMethod
    public void instalarPorWifi(PluginCall call) {
        String url = call.getString("url");
        String host = call.getString("host");
        Integer porta = call.getInt("porta");
        if (url == null || !url.startsWith("https://")) { call.reject("Endereço do APK inválido."); return; }
        if (atualizando) { call.reject("Já tem uma atualização em andamento."); return; }
        atualizando = true;
        filaAdb.execute(() -> {
            File apk = new File(getContext().getCacheDir(), "relogio-wifi.apk");
            try {
                baixar(url, apk);
                AdbRelogio adb = conectarAdb(host, porta);
                avisar("instalando", 0, "Instalando no relógio…");
                long tamanho = apk.length();
                AdbStream fluxo = adb.openStream("exec:cmd package install -r -S " + tamanho);
                String resposta;
                try {
                    try (InputStream arquivo = new FileInputStream(apk)) {
                        OutputStream saida = fluxo.openOutputStream();
                        byte[] buf = new byte[64 * 1024];
                        long enviado = 0;
                        long ultimoAviso = 0;
                        int n;
                        while ((n = arquivo.read(buf)) > 0) {
                            saida.write(buf, 0, n);
                            enviado += n;
                            long agora = System.currentTimeMillis();
                            if (agora - ultimoAviso > 300) {
                                ultimoAviso = agora;
                                avisar("instalando", (double) enviado / tamanho, "Instalando no relógio…");
                            }
                        }
                        saida.flush();
                    }
                    resposta = lerTudo(fluxo.openInputStream());
                } finally {
                    try { fluxo.close(); } catch (Exception ignorado) { /* já fechou */ }
                }
                if (!resposta.contains("Success")) throw new Exception("O relógio não instalou: " + (resposta.isEmpty() ? "sem resposta" : resposta));
                // Deixa o próprio app do relógio instalar as próximas versões que chegarem pelo Bluetooth.
                try { executar(adb, "appops set app.refrigeracao.campo REQUEST_INSTALL_PACKAGES allow"); } catch (Exception ignorado) { /* opcional */ }
                // Abre o app no relógio: ele grava a versão e já começa a receber as leituras.
                try { executar(adb, "am start -n " + ATIVIDADE_RELOGIO); } catch (Exception ignorado) { /* opcional */ }
                nosEm = 0;
                avisar("enviado", 1, "Instalado no relógio.");
                call.resolve();
            } catch (Exception e) {
                avisar("erro", 0, textoErro(e));
                call.reject(textoErro(e));
            } finally {
                apk.delete();
                atualizando = false;
            }
        });
    }

    /** Esquece a conexão ADB (por exemplo, para trocar de relógio). */
    @PluginMethod
    public void desconectarWifi(PluginCall call) {
        filaAdb.execute(() -> {
            try { AdbRelogio.obter(getContext()).disconnect(); } catch (Exception ignorado) { /* já desligado */ }
            call.resolve();
        });
    }

    private static String textoErro(Exception e) {
        String m = e.getMessage();
        return m == null || m.isEmpty() ? e.getClass().getSimpleName() : m;
    }

    private void avisar(String etapa, double fracao, String mensagem) {
        JSObject o = new JSObject();
        o.put("etapa", etapa);
        o.put("fracao", fracao);
        o.put("mensagem", mensagem);
        notifyListeners("andamento", o);
    }
}
