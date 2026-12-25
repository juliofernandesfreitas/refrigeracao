package app.refrigeracao.campo.relogio.dados

import android.content.Context
import android.net.Uri
import android.util.Log
import app.refrigeracao.campo.relogio.monitor.Monitor
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.database.DataSnapshot
import com.google.firebase.database.DatabaseError
import com.google.firebase.database.DatabaseReference
import com.google.firebase.database.FirebaseDatabase
import com.google.firebase.database.ServerValue
import com.google.firebase.database.ValueEventListener

/**
 * Leituras pela internet por um servidor nosso (Firebase), quando o celular está fora do alcance do Bluetooth.
 * Só abre conexão com o app à vista e sem Bluetooth: perto, ou com a tela apagada, não gasta nada.
 *
 * O par se forma sozinho e perto, pela Data Layer (que só liga aparelhos do mesmo dono): cada lado deixa lá a sua conta
 * anônima, e o celular autoriza a do relógio. As regras do banco (servidor/relogio/regras.json) recusam qualquer outra.
 * Tudo aqui roda na linha principal.
 */
object CaminhoProprio {
    private const val ETIQUETA = "CaminhoProprio"
    private const val PAR_RELOGIO = "/refrigeracao/relogio/par"
    private const val PAR_CELULAR = "/refrigeracao/celular/par"
    private const val PREFS = "caminho_proprio"
    /** O celular esquece o pedido em 90 s: renova bem antes. */
    private const val RENOVAR_MS = 30_000L
    private const val PROCURAR_PAR_MS = 10_000L

    private var celular: String? = null
    private var procurouEm = 0L
    private var entrando = false

    private var par: DatabaseReference? = null
    private var pedido: DatabaseReference? = null
    private var pediuEm = 0L
    private var conectado = false
    private val soltar = mutableListOf<() -> Unit>()

    /** Estes dados identificam o projeto, não são senha: quem protege o banco são as regras dele. */
    private fun abrir(ctx: Context): FirebaseDatabase {
        if (FirebaseApp.getApps(ctx).isEmpty()) {
            FirebaseApp.initializeApp(ctx, FirebaseOptions.Builder()
                .setProjectId("refrigeracao-relogio")
                .setApplicationId("1:226858427655:android:9d96614c60982e921711a2")
                .setApiKey("AIzaSyAfhTkT0G4kHzl8LfbR10-3M2bIuZa3ewI")
                .setDatabaseUrl("https://refrigeracao-relogio-default-rtdb.firebaseio.com")
                .build())
            FirebaseDatabase.getInstance().goOffline()
        }
        return FirebaseDatabase.getInstance()
    }

    /** Ao abrir o app: garante a conta do relógio, deixa ela para o celular e lê a dele. */
    fun preparar(contexto: Context) {
        val ctx = contexto.applicationContext
        celular = celular ?: ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("celular", null)
        procurarCelular(ctx)
        runCatching {
            abrir(ctx)
            val contas = FirebaseAuth.getInstance()
            val minha = contas.currentUser?.uid
            if (minha != null) { mostrarConta(ctx, minha); return }
            if (entrando) return
            entrando = true
            contas.signInAnonymously().addOnCompleteListener { t ->
                entrando = false
                val uid = t.resultado()?.user?.uid
                if (uid != null) mostrarConta(ctx, uid) else Log.w(ETIQUETA, "Sem conta no servidor", t.exception)
            }
        }.onFailure { Log.w(ETIQUETA, "Servidor indisponível", it) }
    }

    private fun <T> com.google.android.gms.tasks.Task<T>.resultado(): T? = if (isSuccessful) result else null

    /** Igual ao que já está lá, a Data Layer não manda de novo. */
    private fun mostrarConta(ctx: Context, uid: String) {
        val p = PutDataMapRequest.create(PAR_RELOGIO).apply { dataMap.putString("uid", uid) }.asPutDataRequest().setUrgent()
        Wearable.getDataClient(ctx).putDataItem(p)
    }

    private fun procurarCelular(ctx: Context) {
        procurouEm = System.currentTimeMillis()
        val uri = Uri.Builder().scheme("wear").path(PAR_CELULAR).build()
        Wearable.getDataClient(ctx).getDataItems(uri, DataClient.FILTER_LITERAL).addOnSuccessListener { itens ->
            // Trocou de celular: vale o par mais novo.
            val uid = itens.map { DataMapItem.fromDataItem(it).dataMap }.maxByOrNull { it.getLong("em") }?.getString("uid")
            itens.release()
            if (uid != null && uid != celular) {
                celular = uid
                ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("celular", uid).apply()
                parar()
            }
        }
    }

    /** A cada segundo, com o app à vista: liga quando o Bluetooth some e desliga quando ele volta. */
    fun passo(contexto: Context, agora: Long, visivelDesde: Long) {
        if (!Celular.precisaDoServidor(agora, visivelDesde)) { parar(); return }
        val ctx = contexto.applicationContext
        if (par == null) {
            val uid = runCatching { abrir(ctx); FirebaseAuth.getInstance().currentUser?.uid }.getOrNull()
            val c = celular
            if (uid == null || c == null) {
                if (agora - procurouEm !in 0 until PROCURAR_PAR_MS) preparar(ctx)
                return
            }
            ligar(ctx, c, uid)
        } else if (conectado && agora - pediuEm !in 0 until RENOVAR_MS) pedir(agora)
    }

    private fun ligar(ctx: Context, celular: String, uid: String) {
        val db = abrir(ctx)
        val p = db.getReference("pares").child(celular)
        par = p
        pedido = p.child("pedido").child(uid)
        db.goOnline()
        ouvir(db.getReference(".info/connected")) { s ->
            conectado = s.getValue(Boolean::class.java) == true
            // A limpeza na queda vale por conexão: registra de novo a cada uma.
            if (conectado) { pedido?.onDisconnect()?.removeValue(); pedir(System.currentTimeMillis()) }
        }
        ouvir(p.child("leitura")) { s ->
            val json = s.getValue(String::class.java) ?: return@ouvir
            val agora = System.currentTimeMillis()
            Celular.receber(json, agora, porInternet = true)?.let { Monitor.de(ctx).receberDoCelular(it, agora) }
        }
    }

    private fun ouvir(ref: DatabaseReference, f: (DataSnapshot) -> Unit) {
        val o = object : ValueEventListener {
            override fun onDataChange(s: DataSnapshot) = f(s)
            // O celular ainda não autorizou este relógio: solta, e o próximo passo tenta de novo com o par em dia.
            override fun onCancelled(e: DatabaseError) { Log.w(ETIQUETA, "Recusado: ${e.message}"); celular = null; procurouEm = System.currentTimeMillis(); parar() }
        }
        ref.addValueEventListener(o)
        soltar += { ref.removeEventListener(o) }
    }

    private fun pedir(agora: Long) { pediuEm = agora; pedido?.setValue(ServerValue.TIMESTAMP) }

    fun parar() {
        if (par == null) return
        soltar.forEach { it() }
        soltar.clear()
        val db = FirebaseDatabase.getInstance()
        if (conectado) pedido?.removeValue()?.addOnCompleteListener { if (par == null) db.goOffline() } else db.goOffline()
        par = null; pedido = null; conectado = false
    }

    /** Comando ou quedas para o celular. Só com a conexão de pé: o que esperasse na fila chegaria velho. */
    fun mandar(assunto: String, json: String) {
        val uid = runCatching { FirebaseAuth.getInstance().currentUser?.uid }.getOrNull() ?: return
        if (conectado) par?.child(assunto)?.child(uid)?.setValue(json)
    }
}
