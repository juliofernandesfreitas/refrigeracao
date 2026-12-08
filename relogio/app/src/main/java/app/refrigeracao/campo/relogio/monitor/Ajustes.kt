package app.refrigeracao.campo.relogio.monitor

import androidx.compose.runtime.MutableState
import androidx.compose.runtime.mutableStateOf
import kotlin.reflect.KProperty

/** Onde os ajustes ficam guardados (SharedPreferences no relógio, mapa nos testes). */
interface Armazem {
    fun ler(chave: String): String?
    fun gravar(chave: String, valor: String)
}

class ArmazemMemoria : Armazem {
    val mapa = HashMap<String, String>()
    override fun ler(chave: String) = mapa[chave]
    override fun gravar(chave: String, valor: String) { mapa[chave] = valor }
}

/**
 * Preferências do relógio. Cada uma é estado do Compose (a tela muda na hora) e é gravada sozinha
 * a cada mudança (salvamento automático).
 */
class Ajustes(private val armazem: Armazem) {

    private inner class Pref<T>(private val chave: String, padrao: T, private val ler: (String) -> T?) {
        private val estado: MutableState<T> = mutableStateOf(armazem.ler(chave)?.let { runCatching { ler(it) }.getOrNull() } ?: padrao)
        operator fun getValue(dono: Any?, p: KProperty<*>): T = estado.value
        operator fun setValue(dono: Any?, p: KProperty<*>, valor: T) {
            if (estado.value == valor) return
            estado.value = valor
            armazem.gravar(chave, valor.toString())
        }
    }

    private fun texto(chave: String, padrao: String) = Pref(chave, padrao) { it }
    private fun logico(chave: String, padrao: Boolean) = Pref(chave, padrao) { it.toBooleanStrictOrNull() }
    private fun numero(chave: String, padrao: Double) = Pref(chave, padrao) { it.toDoubleOrNull() }
    private fun inteiro(chave: String, padrao: Int) = Pref(chave, padrao) { it.toIntOrNull() }

    /** Identificador do tema visual (ver TemaId). */
    var tema by texto("tema", "ORIGINAL")
    var economia by logico("economia", false)
    var altoContraste by logico("altoContraste", false)
    /** Tamanho do texto: 0 Normal, 1 Grande, 2 Máximo. */
    var tamanhoTexto by inteiro("texto.tamanho", 0)
    /** Já mostrou a lista de temas na primeira abertura (v2: de novo, para mostrar o tema Leitura Fácil). */
    var temasApresentados by logico("temas.apresentados.v2", false)
    /** Guardar o histórico das leituras para os gráficos ("Registro de dados"). */
    var registro by logico("registro", true)

    // Alertas configuráveis (psi relativo, K).
    var alertasAtivos by logico("alertas.ativos", true)
    var limiteHpMax by numero("alertas.hpMax", 450.0)
    var limiteLpMin by numero("alertas.lpMin", 20.0)
    var limiteShMin by numero("alertas.shMin", 3.0)
    var limiteShMax by numero("alertas.shMax", 15.0)
    var limiteScMin by numero("alertas.scMin", 2.0)
    var limiteScMax by numero("alertas.scMax", 12.0)

    // Vacuômetro.
    var vacuoMeta by numero("vacuo.meta", 500.0)
    /** "CRONO" (progressivo) ou "REGRESSIVO". */
    var vacuoModo by texto("vacuo.modo", "REGRESSIVO")
    var vacuoDuracaoMin by inteiro("vacuo.duracao", 30)

    // Estanqueidade (queda de pressão com nitrogênio).
    var estanqLimite by numero("estanq.limite", 5.0)
    var estanqDuracaoMin by inteiro("estanq.duracao", 15)
    /** "HP" (lado de alta) ou "LP". */
    var estanqLado by texto("estanq.lado", "HP")

    // Elevação do vácuo com a bomba isolada.
    var elevLimite by numero("elev.limite", 500.0)
    var elevDuracaoMin by inteiro("elev.duracao", 10)
}
