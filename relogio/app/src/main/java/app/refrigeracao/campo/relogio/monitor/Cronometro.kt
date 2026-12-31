package app.refrigeracao.campo.relogio.monitor

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/**
 * Cronômetro que não depende de tela nem de tema: guarda só o instante em que começou e o tempo acumulado.
 * Trocar de tema ou de página nunca o interrompe. O tempo vem de fora ([agora]) para dar para testar.
 */
class Cronometro {
    var rodando by mutableStateOf(false)
        private set
    private var inicio by mutableLongStateOf(0L)
    private var acumulado by mutableLongStateOf(0L)

    /** O tempo mostrado não passa disto (duração do teste que roda no celular). */
    var teto = Long.MAX_VALUE

    /** Já começou alguma vez desde o último "zerar" (rodando ou pausado). */
    val iniciado: Boolean get() = rodando || acumulado > 0L
    val pausado: Boolean get() = !rodando && acumulado > 0L

    fun iniciar(agora: Long) {
        if (!rodando) { inicio = agora; rodando = true }
    }

    fun pausar(agora: Long) {
        if (rodando) { acumulado += agora - inicio; rodando = false }
    }

    /** Iniciar, pausar e retomar com o mesmo botão. */
    fun alternar(agora: Long) = if (rodando) pausar(agora) else iniciar(agora)

    fun zerar() { rodando = false; acumulado = 0L; inicio = 0L; teto = Long.MAX_VALUE }

    fun ms(agora: Long): Long = (acumulado + if (rodando) (agora - inicio).coerceAtLeast(0L) else 0L).coerceAtMost(teto)
    fun segundos(agora: Long): Long = ms(agora) / 1000L

    /** Põe o cronômetro num tempo conhecido (o que veio do celular; capturas de tela e testes). */
    fun definir(ms: Long, rodandoDesde: Long? = null) {
        acumulado = ms
        if (rodandoDesde != null) { inicio = rodandoDesde; rodando = true } else rodando = false
    }
}
