package app.refrigeracao.campo.relogio.monitor

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.dados.Leituras

/**
 * Tudo o que o relógio acompanha, num lugar só e fora das telas: histórico, estatísticas, cronômetro de
 * monitoramento, testes e alertas. Os nove temas só desenham este estado; trocar de tema (ou de página)
 * não para nada que estiver em andamento.
 */
class Monitor(val ajustes: Ajustes) {
    val historico = Historico()
    val cronometro = Cronometro()
    val alertas = Alertas(ajustes)
    val estanqueidade = Estanqueidade(this)
    val vacuo = Vacuo(this)
    val elevacao = Elevacao(this)

    /** Leitura mais recente (do celular ou do modo demonstração). */
    var ultima by mutableStateOf<Leituras?>(null)
        private set
    /** Desde quando valem MIN/AVG/MAX (zera com o cronômetro de monitoramento). */
    var marcoEstatistica by mutableLongStateOf(0L)
        private set
    /** Qual estatística o Manifold 02 mostra (toca para trocar). */
    var estatisticaMostrada by mutableStateOf(0)

    fun atual(c: Canal): Double? = ultima?.valor(c)

    fun registrar(l: Leituras, agora: Long) {
        ultima = l
        if (ajustes.registro) historico.adicionar(l, agora)
        alertas.avaliar(l, agora)
        tique(agora)
    }

    /** Chamado a cada segundo: confere fim de contagens e limites dos testes. */
    fun tique(agora: Long) {
        estanqueidade.tique(agora)
        vacuo.tique(agora)
        elevacao.tique(agora)
    }

    fun estatistica(c: Canal): Estatistica? = historico.estatistica(c, marcoEstatistica)

    fun zerarMonitoramento(agora: Long) {
        cronometro.zerar()
        marcoEstatistica = agora
    }

    companion object {
        @Volatile private var unico: Monitor? = null

        /** Um monitor por processo, com os ajustes gravados no relógio. */
        fun de(contexto: Context): Monitor = unico ?: synchronized(this) {
            unico ?: Monitor(Ajustes(ArmazemPreferencias(contexto.applicationContext))).also { unico = it }
        }
    }
}

private class ArmazemPreferencias(contexto: Context) : Armazem {
    private val p = contexto.getSharedPreferences("ajustes_relogio", Context.MODE_PRIVATE)
    override fun ler(chave: String): String? = p.getString(chave, null)
    override fun gravar(chave: String, valor: String) { p.edit().putString(chave, valor).apply() }
}
