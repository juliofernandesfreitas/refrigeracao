package app.refrigeracao.campo.relogio

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import app.refrigeracao.campo.relogio.atualizacao.AtualizarActivity
import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.dados.Celular
import app.refrigeracao.campo.relogio.dados.LeiturasDemo
import app.refrigeracao.campo.relogio.dados.OuvinteCelular
import app.refrigeracao.campo.relogio.tema.PontosPagina
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import app.refrigeracao.campo.relogio.telas.TelaManifold
import app.refrigeracao.campo.relogio.telas.TelaSistema
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : ComponentActivity() {

    private val pedirAvisos = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) pedirAvisos.launch(Manifest.permission.POST_NOTIFICATIONS)
        contarVersaoAoCelular()
        setContent { TemaRelogio { Telas() } }
    }

    override fun onResume() {
        super.onResume()
        Atualizador.conferir(this)
    }

    /** Deixa a versão do relógio guardada na Data Layer, para o celular saber se precisa mandar atualização. */
    private fun contarVersaoAoCelular() {
        val pedido = PutDataMapRequest.create(OuvinteCelular.CAMINHO_VERSAO).apply {
            dataMap.putLong("versaoCodigo", BuildConfig.VERSION_CODE.toLong())
            dataMap.putString("versaoNome", BuildConfig.VERSION_NAME)
        }.asPutDataRequest().setUrgent()
        Wearable.getDataClient(this).putDataItem(pedido)
    }

    @Composable
    private fun Telas() {
        var agora by remember { mutableLongStateOf(System.currentTimeMillis()) }
        LaunchedEffect(Unit) {
            while (true) {
                agora = System.currentTimeMillis()
                delay(1000L - agora % 1000L)
            }
        }
        val recebidas by Celular.leituras.collectAsState()
        val ligado = Celular.ligado(agora)
        val demo = recebidas == null
        val leituras = recebidas ?: LeiturasDemo
        val hora = remember(agora / 60_000) { SimpleDateFormat("HH:mm", Locale.ROOT).format(Date(agora)) }

        val paginas = rememberPagerState { 2 }
        Box(Modifier.fillMaxSize()) {
            HorizontalPager(paginas, Modifier.fillMaxSize()) { pagina ->
                when (pagina) {
                    0 -> TelaManifold(leituras, hora, ligado, demo, agora)
                    else -> TelaSistema(hora, ligado, demo) {
                        startActivity(Intent(this@MainActivity, AtualizarActivity::class.java))
                    }
                }
            }
            PontosPagina(2, paginas.currentPage)
        }
    }
}
