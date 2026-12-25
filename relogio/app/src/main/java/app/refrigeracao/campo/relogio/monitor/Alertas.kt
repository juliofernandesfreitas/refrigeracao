package app.refrigeracao.campo.relogio.monitor

import androidx.compose.runtime.mutableStateListOf
import app.refrigeracao.campo.relogio.dados.Leituras
import java.util.Locale

enum class Nivel { Perigo, Aviso, Info, Ok }

/** Um evento da central de alertas (sempre informativo: não substitui as proteções da máquina). */
data class Evento(
    val chave: String,
    val nivel: Nivel,
    val titulo: String,
    val detalhe: String,
    val momento: Long,
    /** Valor medido e limite, para as telas que mostram "193,0 psi (limite: 180,0)". */
    val valor: String? = null,
    val limite: String? = null,
    /** Identifica o evento entre pacotes, para não entrar nem avisar duas vezes. */
    val id: String = "$chave-$momento",
)

/**
 * Alarmes configuráveis sobre as leituras (HP máxima, LP mínima, SH e SC fora da faixa) e eventos dos testes.
 * Um alarme só gera evento quando entra na condição (não repete a cada segundo); sai da condição e volta, avisa de novo.
 */
class Alertas(private val ajustes: Ajustes) {
    val eventos = mutableStateListOf<Evento>()
    /** Condições fora do limite agora. */
    val ativas = mutableStateListOf<String>()
    var aoAvisar: ((Evento) -> Unit)? = null

    private val avisador = Avisador(ajustes.armazem)

    /** Vindos do celular até este momento já foram apagados pelo técnico. */
    private var limpoAte = Long.MIN_VALUE

    /** [avisar] falso: só marca o que está fora do limite (os eventos vêm prontos do celular). */
    fun avaliar(l: Leituras, agora: Long, avisar: Boolean = true) {
        if (!ajustes.alertasAtivos) { ativas.clear(); return }
        val m = l.manifold ?: return
        this.avisar = avisar
        checar("hpMax", m.pAlta, { it > ajustes.limiteHpMax }, Nivel.Perigo, "Pressão alta (HP)", agora, "psi", ajustes.limiteHpMax, "limite")
        checar("lpMin", m.pBaixa, { it < ajustes.limiteLpMin }, Nivel.Aviso, "Pressão baixa (LP)", agora, "psi", ajustes.limiteLpMin, "mín.")
        checar("shMin", m.superaquecimento, { it < ajustes.limiteShMin }, Nivel.Aviso, "Superaquecimento baixo", agora, "K", ajustes.limiteShMin, "mín.", "SH")
        checar("shMax", m.superaquecimento, { it > ajustes.limiteShMax }, Nivel.Aviso, "Superaquecimento alto", agora, "K", ajustes.limiteShMax, "limite", "SH")
        checar("scMin", m.subresfriamento, { it < ajustes.limiteScMin }, Nivel.Aviso, "Sub-resfriamento baixo", agora, "K", ajustes.limiteScMin, "mín.", "SC")
        checar("scMax", m.subresfriamento, { it > ajustes.limiteScMax }, Nivel.Aviso, "Sub-resfriamento alto", agora, "K", ajustes.limiteScMax, "limite", "SC")
    }

    private var avisar = true

    private fun checar(
        chave: String, valor: Double?, fora: (Double) -> Boolean, nivel: Nivel, titulo: String, agora: Long,
        unidade: String, limite: Double, nomeLimite: String, sigla: String? = null,
    ) {
        if (valor == null) return
        val agoraFora = fora(valor)
        val estava = chave in ativas
        if (agoraFora && !estava) {
            ativas.add(chave)
            if (!avisar) return
            val v = "${um(valor)} $unidade"
            val lim = "${um(limite)} $unidade"
            val det = (if (sigla != null) "$sigla: " else "") + v
            publicar(Evento(chave, nivel, titulo, det, agora, v, "$nomeLimite: ${um(limite)}"))
        } else if (!agoraFora && estava) {
            ativas.remove(chave)
        }
    }

    /** Evento de teste (estanqueidade, vácuo) ou do sistema. */
    fun publicar(e: Evento) { guardar(e); aoAvisar?.invoke(e) }

    private fun guardar(e: Evento) {
        eventos.add(0, e)
        while (eventos.size > 30) eventos.removeAt(eventos.lastIndex)
    }

    /** Eventos do celular (o mais novo primeiro): entra só o que ainda não está na lista e vibra só o que é novidade. */
    fun juntar(doCelular: List<Evento>, agora: Long) {
        val conhecidos = eventos.mapTo(HashSet()) { it.id }
        val novos = doCelular.asReversed().filter { it.momento > limpoAte && it.id !in conhecidos }
        novos.forEach(::guardar)
        avisador.novos(novos, agora).forEach { aoAvisar?.invoke(it) }
    }

    fun limpar() { eventos.maxOfOrNull { it.momento }?.let { limpoAte = maxOf(limpoAte, it) }; eventos.clear() }

    /** Alertas de perigo/aviso na lista (o número do selo). */
    val contagem: Int get() = eventos.count { it.nivel == Nivel.Perigo || it.nivel == Nivel.Aviso }

    companion object {
        private val br = Locale.forLanguageTag("pt-BR")
        fun um(x: Double) = String.format(br, "%.1f", x)
    }
}
