package app.refrigeracao.campo.relogio.temas

import androidx.compose.runtime.staticCompositionLocalOf
import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.Manifold
import app.refrigeracao.campo.relogio.monitor.Monitor
import java.util.Calendar
import java.util.Locale

/** As páginas do app. Cada tema diz quais usa e em que ordem ([paginas]). */
enum class Pagina(val titulo: String) {
    Painel("Painel"), Manifold("Manifold"), Manifold02("Manifold 02"), Temperaturas("Temperaturas"), Alicate("Alicate"),
    Estanqueidade("Estanqueidade"), Vacuometro("Vacuômetro"), Alertas("Alertas"),
    Sistema("Sistema"), Tile("Tile"), Mostrador("Mostrador"),
}

/** Telas sobrepostas (abrem por cima do pager, sem parar nada). */
enum class Sobreposta { Temas, Limites, AjustesTestes, Fluido }

class Acoes(
    val irPara: (Pagina) -> Unit = {},
    val abrir: (Sobreposta) -> Unit = {},
    val abrirAtualizacao: () -> Unit = {},
)

/** O que toda página recebe: dados, hora e ações. Igual para todos os temas. */
class Contexto(
    val monitor: Monitor,
    val leituras: Leituras,
    val agora: Long,
    val ligado: Boolean,
    val demo: Boolean,
    val bateriaRelogio: Int?,
    val acoes: Acoes = Acoes(),
    /** Tela de 44 mm (480 px) ou 40 mm (432 px). */
    val tela44: Boolean = true,
    /** Miniatura do gerenciador de temas: sem animação e sem toque. */
    val miniatura: Boolean = false,
    /** Há quanto tempo a leitura saiu do celular. */
    val idade: Long = 0L,
    /** O relógio deixa o app avisar com a tela apagada. */
    val avisosLigados: Boolean = true,
) {
    /** Sem sinal, os números somem ("--"): o último não pode parecer de agora. */
    val m: Manifold? get() = leituras.manifold?.let { if (semSinal) Manifold(it.conectado, it.nome, it.fluido) else it }
    val micron: Double? get() = leituras.vacuometro?.micron.takeUnless { semSinal }
    val semSinal: Boolean get() = !demo && !ligado
    /** Sem sinal, o teste que está no celular não para. */
    val textoSemSinal: String get() = if (monitor.testeNoCelular) "Sem sinal, teste segue no celular" else "Sem sinal do celular"
    /** Recebendo pela internet (4G ou Wi-Fi do relógio), sem Bluetooth. */
    val pelaInternet: Boolean get() = ligado && !demo && leituras.internet
    /** "Conectado", "Pela internet", "Demonstração" ou "Sem sinal". */
    val textoConexao: String get() = when {
        demo -> "Demonstração"
        pelaInternet -> "Pela internet"
        ligado -> "Conectado"
        else -> "Sem sinal"
    }
    val economia: Boolean get() = monitor.ajustes.economia || miniatura
    /** Pressão no formato escolhido nos ajustes. */
    fun pressao(psi: Double?): String = Formato.pressao(psi, monitor.ajustes.casaDecimal)

    /** Mesmo estado, desenhado como miniatura (gerenciador de temas): sem toque e sem animação. */
    fun miniatura(): Contexto = Contexto(monitor, leituras, agora, ligado, demo, bateriaRelogio, Acoes(), tela44, miniatura = true, idade = idade, avisosLigados = avisosLigados)

    private val cal: Calendar by lazy { Calendar.getInstance().apply { timeInMillis = agora } }
    val hora: String get() = String.format(Locale.ROOT, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))
    val horas: Int get() = cal.get(Calendar.HOUR)
    val minutos: Int get() = cal.get(Calendar.MINUTE)
    val segundos: Int get() = cal.get(Calendar.SECOND)

    /** "Seg, 28 Jan". */
    val data: String get() = "${SEMANA[cal.get(Calendar.DAY_OF_WEEK) - 1]}, ${cal.get(Calendar.DAY_OF_MONTH)} ${MESES[cal.get(Calendar.MONTH)]}"

    /** Fluido como o celular manda ("R410A"), escrito com hífen ("R-410A"). */
    val fluido: String get() = m?.fluido?.let { if (it.startsWith("R") && it.getOrNull(1)?.isDigit() == true) "R-" + it.substring(1) else it } ?: "--"

    companion object {
        val SEMANA = arrayOf("Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb")
        val MESES = arrayOf("Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez")
    }
}

val LocalContexto = staticCompositionLocalOf<Contexto> { error("Contexto não fornecido") }
