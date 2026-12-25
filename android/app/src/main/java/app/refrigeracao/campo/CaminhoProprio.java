package app.refrigeracao.campo;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;
import androidx.annotation.NonNull;
import com.google.android.gms.tasks.Tasks;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataItemBuffer;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.database.DataSnapshot;
import com.google.firebase.database.DatabaseError;
import com.google.firebase.database.DatabaseReference;
import com.google.firebase.database.FirebaseDatabase;
import com.google.firebase.database.ValueEventListener;
import java.util.HashMap;
import java.util.Map;
import java.util.TreeSet;
import java.util.concurrent.TimeUnit;

/**
 * Leituras ao relógio pela internet, por um servidor nosso (Firebase), quando ele está fora do Bluetooth.
 * A conexão só abre com o relógio longe e instrumento ligado (ou teste rodando), e a leitura só sai se o relógio pediu.
 * No banco fica só a última leitura, apagada ao fim do uso.
 *
 * O par se forma sozinho pela Data Layer: o relógio deixa lá a conta anônima dele, este lado autoriza e deixa a sua.
 * As regras do banco estão em servidor/relogio/regras.json; as mensagens, em relogio/PROTOCOLO.md.
 */
class CaminhoProprio {
    interface Ouvinte { void recebeu(String evento, String json); }

    private static final String PAR_RELOGIO = "/refrigeracao/relogio/par";
    private static final String PAR_CELULAR = "/refrigeracao/celular/par";
    /** O relógio renova o pedido a cada 30 s. */
    private static final long PEDIDO_VALE = 90_000;
    /** Falhou: usa o caminho do Google por este tempo antes de tentar de novo. */
    private static final long DESCANSO = 10_000;
    private static final long PAREAR_DE_NOVO = 10 * 60_000;

    private final Context ctx;
    private final Ouvinte ouvinte;
    private final SharedPreferences prefs;
    private DatabaseReference par;
    /** Trava só do pareamento, que espera a rede: o envio pelo Bluetooth não pode esperar junto. */
    private final Object pareando = new Object();
    private volatile long pareouEm = -PAREAR_DE_NOVO;
    private final Map<DatabaseReference, ValueEventListener> ouvindo = new HashMap<>();
    private volatile boolean conectado = false;
    private volatile long pedidoEm = 0;
    private volatile long diferencaServidor = 0;
    private volatile long falhouEm = -DESCANSO;
    private volatile String erro = null;
    /** Último texto entregue de cada assunto: ao reconectar, o banco repete o que já tinha mandado. */
    private final Map<String, String> entregue = new HashMap<>();

    CaminhoProprio(Context contexto, Ouvinte ouvinte) {
        ctx = contexto.getApplicationContext();
        this.ouvinte = ouvinte;
        prefs = ctx.getSharedPreferences("caminho_proprio", Context.MODE_PRIVATE);
    }

    /** Estes dados identificam o projeto, não são senha: quem protege o banco são as regras dele. */
    private synchronized FirebaseDatabase abrir() {
        if (FirebaseApp.getApps(ctx).isEmpty()) {
            FirebaseApp.initializeApp(ctx, new FirebaseOptions.Builder()
                .setProjectId("refrigeracao-relogio")
                .setApplicationId("1:226858427655:android:9d96614c60982e921711a2")
                .setApiKey("AIzaSyAfhTkT0G4kHzl8LfbR10-3M2bIuZa3ewI")
                .setDatabaseUrl("https://refrigeracao-relogio-default-rtdb.firebaseio.com")
                .build());
            FirebaseDatabase.getInstance().goOffline();
        }
        return FirebaseDatabase.getInstance();
    }

    boolean temPar() { return prefs.getString("par", null) != null; }
    synchronized boolean emUso() { return par != null && pediu(); }
    String erro() { return erro; }

    private boolean pediu() {
        return conectado && pedidoEm > 0 && System.currentTimeMillis() + diferencaServidor - pedidoEm < PEDIDO_VALE;
    }

    /** Autoriza os relógios que deixaram a conta na Data Layer. Sem relógio não cria conta nem abre conexão. Fora da linha principal. */
    void parear() {
        synchronized (pareando) {
            pareouEm = SystemClock.elapsedRealtime();
            autorizar();
        }
    }

    /** Sem par, tenta de minuto em minuto; com par, confere de vez em quando se o relógio trocou de conta. */
    boolean horaDeParear() { return SystemClock.elapsedRealtime() - pareouEm > (temPar() ? PAREAR_DE_NOVO : 60_000); }

    private void autorizar() {
        try {
            TreeSet<String> relogios = new TreeSet<>();
            Uri uri = new Uri.Builder().scheme("wear").path(PAR_RELOGIO).build();
            DataItemBuffer itens = Tasks.await(Wearable.getDataClient(ctx).getDataItems(uri, DataClient.FILTER_LITERAL), 5, TimeUnit.SECONDS);
            for (DataItem i : itens) {
                String uid = DataMapItem.fromDataItem(i).getDataMap().getString("uid");
                if (uid != null) relogios.add(uid);
            }
            itens.release();
            if (relogios.isEmpty()) return;

            FirebaseDatabase db = abrir();
            FirebaseUser eu = FirebaseAuth.getInstance().getCurrentUser();
            if (eu == null) eu = Tasks.await(FirebaseAuth.getInstance().signInAnonymously(), 10, TimeUnit.SECONDS).getUser();
            if (eu == null) throw new Exception("sem conta no servidor");
            String feito = eu.getUid() + relogios;
            if (feito.equals(prefs.getString("par", null))) return;

            Map<String, Object> lista = new HashMap<>();
            for (String r : relogios) lista.put(r, true);
            db.goOnline();
            try {
                Tasks.await(db.getReference("pares").child(eu.getUid()).child("relogios").setValue(lista), 10, TimeUnit.SECONDS);
            } finally {
                synchronized (this) { if (par == null) db.goOffline(); }
            }
            PutDataMapRequest p = PutDataMapRequest.create(PAR_CELULAR);
            p.getDataMap().putString("uid", eu.getUid());
            p.getDataMap().putLong("em", System.currentTimeMillis());
            Tasks.await(Wearable.getDataClient(ctx).putDataItem(p.asPutDataRequest().setUrgent()), 5, TimeUnit.SECONDS);
            prefs.edit().putString("par", feito).apply();
            erro = null;
        } catch (Exception e) {
            Throwable causa = e.getCause() != null ? e.getCause() : e;
            erro = causa.getMessage() != null ? causa.getMessage() : causa.getClass().getSimpleName();
        }
    }

    /** Liga ou desliga a conexão com o servidor. */
    synchronized void usar(boolean sim) {
        if (sim == (par != null)) return;
        if (!sim) { desligar(); return; }
        if (!temPar()) return;
        FirebaseDatabase db = abrir();
        FirebaseUser eu = FirebaseAuth.getInstance().getCurrentUser();
        if (eu == null) return;
        par = db.getReference("pares").child(eu.getUid());
        db.goOnline();
        final DatabaseReference leitura = par.child("leitura");
        ouvir(db.getReference(".info/serverTimeOffset"), (s) -> {
            Long d = s.getValue(Long.class);
            diferencaServidor = d == null ? 0 : d;
        });
        ouvir(db.getReference(".info/connected"), (s) -> {
            conectado = Boolean.TRUE.equals(s.getValue(Boolean.class));
            // A limpeza na queda vale por conexão: registra de novo a cada uma.
            if (conectado) leitura.onDisconnect().removeValue();
        });
        ouvir(par.child("pedido"), (s) -> {
            long maior = 0;
            for (DataSnapshot r : s.getChildren()) {
                Long t = r.getValue(Long.class);
                if (t != null && t > maior) maior = t;
            }
            pedidoEm = maior;
        });
        for (String assunto : new String[] { "comando", "quedas" }) {
            ouvir(par.child(assunto), (s) -> {
                for (DataSnapshot r : s.getChildren()) {
                    String json = r.getValue(String.class);
                    if (json != null && !json.equals(entregue.put(assunto + r.getKey(), json))) ouvinte.recebeu(assunto, json);
                }
            });
        }
    }

    private interface Mudou { void com(DataSnapshot s); }

    private void ouvir(DatabaseReference ref, Mudou f) {
        ValueEventListener o = new ValueEventListener() {
            @Override public void onDataChange(@NonNull DataSnapshot s) { f.com(s); }
            @Override public void onCancelled(@NonNull DatabaseError e) { erro = e.getMessage(); }
        };
        ref.addValueEventListener(o);
        ouvindo.put(ref, o);
    }

    private void desligar() {
        for (Map.Entry<DatabaseReference, ValueEventListener> e : ouvindo.entrySet()) e.getKey().removeEventListener(e.getValue());
        ouvindo.clear();
        final FirebaseDatabase db = FirebaseDatabase.getInstance();
        if (conectado) {
            // Não deixa rastro: apaga a última leitura antes de sair.
            par.child("leitura").removeValue().addOnCompleteListener((t) -> { synchronized (this) { if (par == null) db.goOffline(); } });
        } else {
            db.goOffline();
        }
        par = null;
        conectado = false;
        pedidoEm = 0;
    }

    /** Manda a leitura se o relógio pediu. Devolve se o servidor confirmou; senão, quem chama usa o caminho do Google. Fora da linha principal. */
    boolean mandar(String json) {
        final DatabaseReference p;
        synchronized (this) { p = par; }
        if (p == null || !pediu() || SystemClock.elapsedRealtime() - falhouEm < DESCANSO) return false;
        try {
            Tasks.await(p.child("leitura").setValue(json), 2, TimeUnit.SECONDS);
            return true;
        } catch (Exception e) {
            falhouEm = SystemClock.elapsedRealtime();
            return false;
        }
    }
}
