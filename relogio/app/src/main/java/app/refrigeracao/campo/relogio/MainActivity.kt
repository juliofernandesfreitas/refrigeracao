package app.refrigeracao.campo.relogio

import android.Manifest
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import app.refrigeracao.campo.relogio.atualizacao.AtualizarActivity
import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.dados.CaminhoProprio
import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import app.refrigeracao.campo.relogio.dados.OuvinteCelular
import app.refrigeracao.campo.relogio.monitor.Demo
import app.refrigeracao.campo.relogio.monitor.Monitor
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import app.refrigeracao.campo.relogio.temas.AppRelogio
import app.refrigeracao.campo.relogio.temas.Contexto
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.repeatOnLifecycle
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.delay

class MainActivity : ComponentActivity() {

    private val pedirAvisos = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) pedirAvisos.launch(Manifest.permission.POST_NOTIFICATIONS)
        contarVersaoAoCelular()
        val monitor = Monitor.de(this)
        setContent { TemaRelogio { Telas(monitor) } }
    }

    override fun onResume() {
        super.onResume()
        Avisos.appNaFrente = true
        Avisos.recolher(this)
        Atualizador.conferir(this)
        CaminhoProprio.preparar(this)
        // Procura versão nova pela internet do próprio relógio (no máximo a cada 6 h).
        app.refrigeracao.campo.relogio.atualizacao.BuscaInternet.procurar(this)
    }

    override fun onPause() {
        Avisos.appNaFrente = false
        super.onPause()
    }

    /** Deixa a versão do relógio guardada na Data Layer, para o celular saber se precisa mandar atualização. */
    private fun contarVersaoAoCelular() {
        val pedido = PutDataMapRequest.create(OuvinteCelular.CAMINHO_VERSAO).apply {
            dataMap.putLong("versaoCodigo", BuildConfig.VERSION_CODE.toLong())
            dataMap.putString("versaoNome", BuildConfig.VERSION_NAME)
        }.asPutDataRequest().setUrgent()
        Wearable.getDataClient(this).putDataItem(pedido)
    }

    private fun bateria(): Int? = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))?.let { i ->
        val n = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val t = i.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        if (n < 0 || t <= 0) null else n * 100 / t
    }

    @Composable
    private fun Telas(monitor: Monitor) {
        var agora by remember { mutableLongStateOf(System.currentTimeMillis()) }
        var nivelBateria by remember { mutableStateOf(bateria()) }
        var avisosLigados by remember { mutableStateOf(true) }
        val recebidas by Celular.leituras.collectAsState()
        val inicioDemo = remember { System.currentTimeMillis() }

        // Relógio de 1 s: cronômetros, contagens e (sem celular) o link simulado da demonstração.
        LaunchedEffect(Unit) {
            // Só com o app à vista: fora dele quem trabalha é o serviço que recebe do celular.
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                var n = 0
                val visivelDesde = System.currentTimeMillis()
                try { while (true) {
                    agora = System.currentTimeMillis()
                    CaminhoProprio.passo(this@MainActivity, agora, visivelDesde)
                    if (Celular.leituras.value == null) monitor.registrar(Demo.leituras(agora, inicioDemo), agora)
                    else { monitor.semSinal = !Celular.ligado(agora); monitor.tique(agora) }
                    if (n++ % 60 == 0) {
                        nivelBateria = bateria()
                        avisosLigados = NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()
                    }
                    delay(1000L - agora % 1000L)
                } } finally { CaminhoProprio.parar() }
            }
        }
        SideEffect { Cores.altoContraste = monitor.ajustes.altoContraste }

        val ligado = Celular.ligado(agora)
        val demo = recebidas == null
        val px = LocalConfiguration.current.screenWidthDp * LocalDensity.current.density
        AppRelogio(
            contexto = { acoes ->
                Contexto(monitor, monitor.ultima ?: LeiturasDemo, agora, ligado, demo, nivelBateria, acoes, tela44 = px >= 456f,
                    idade = if (demo) 0L else Celular.idade(agora), avisosLigados = avisosLigados)
            },
            abrirAtualizacao = { startActivity(Intent(this@MainActivity, AtualizarActivity::class.java)) },
        )
    }
}
