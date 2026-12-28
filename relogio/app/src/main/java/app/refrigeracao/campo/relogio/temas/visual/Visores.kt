package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.ui.graphics.Color
import app.refrigeracao.campo.relogio.monitor.Canal
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Grandeza
import app.refrigeracao.campo.relogio.temas.novos.nivelVacuo
import app.refrigeracao.campo.relogio.temas.novos.situacaoEstanq
import app.refrigeracao.campo.relogio.temas.novos.situacaoVacuo

/** O que as telas de vácuo e de estanqueidade mostram, igual nos quatro temas. */
class VisorTeste(
    val vacuo: Boolean,
    val titulo: String,
    val numero: String,
    /** Unidade por extenso: "mícrons", "psi na alta". */
    val unidade: String,
    /** "Meta 500", "Estável", "Reprovado"… */
    val linha: String,
    val nivel: Nivel,
    /** A mesma coisa numa linha só: "mícrons, meta 500". */
    val resumo: String,
    val tempo: String,
    val estado: EstadoTeste,
    val alternar: () -> Unit,
    val zerar: () -> Unit,
) {
    val rodando: Boolean get() = estado == EstadoTeste.Rodando
    val podeZerar: Boolean get() = estado == EstadoTeste.Pausado || estado.terminado
}

fun visorVacuo(c: Contexto): VisorTeste {
    val v = c.monitor.vacuo
    val situacao = situacaoVacuo(c)
    val meta = "Meta ${F.milhar(v.meta.toLong())}"
    // Enquanto puxa, o que interessa é a meta; o resto é recado.
    val linha = if (situacao == "Em evacuação" || situacao == "Parado" || situacao == "Pausado") meta else situacao
    return VisorTeste(
        true, "Vácuo", F.micron(v.micron()), "mícrons", linha,
        if (linha == meta) Nivel.Ok else nivelVacuo(c), "mícrons, " + linha.replaceFirstChar { it.lowercase() },
        tempoCurto(v.tempoMostrado(c.agora)), v.estado,
        { v.alternar(System.currentTimeMillis()) }, { v.zerar() },
    )
}

fun visorEstanq(c: Contexto): VisorTeste {
    val t = c.monitor.estanqueidade
    val (situacao, nivel) = situacaoEstanq(c)
    val pronto = t.estado == EstadoTeste.Pronto
    val lado = if (t.canal == Canal.LP) "na baixa" else "na alta"
    return VisorTeste(
        // Antes de começar, a pressão; depois, quanto ela mudou.
        false, "Estanqueidade", if (pronto) c.pressao(t.atual()) else F.sinal(t.delta()).replace('-', '−'),
        if (pronto) "psi $lado" else "psi desde ${c.pressao(t.p0)}",
        situacao, nivel, if (pronto) "psi $lado" else "psi, ${situacao.lowercase()}",
        tempoCurto(t.restanteMs(c.agora) / 1000L), t.estado,
        { t.alternar(System.currentTimeMillis()) }, { t.zerar() },
    )
}

/** O que vai no alto da tela: a hora, ou o aviso de que os números são de exemplo. */
val Contexto.topo: String get() = if (demo) "Demonstração" else hora

/** Quanto da queda permitida já foi: 0 = parada, 0,5 = no limite, 1 = o dobro do limite. */
fun parteQueda(c: Contexto): Float? {
    val t = c.monitor.estanqueidade
    if (t.estado == EstadoTeste.Pronto) return null
    return t.delta()?.let { (-it / (2 * t.limite)).toFloat().coerceIn(0f, 1f) }
}

/** Cor de cada medição do alicate, a mesma dos outros temas. */
fun corGrandeza(g: Grandeza): Color = when (g) {
    Grandeza.Corrente -> Color(0xFFD8F34A)
    Grandeza.Tensao -> Color(0xFFB78CFF)
    Grandeza.Resistencia -> Color(0xFFFF7AC8)
    Grandeza.Outra -> Color(0xFF6FE3FF)
}

/** Superaquecimento e sub-resfriamento contra os limites dos alertas. */
class VisorFaixas(c: Contexto) {
    private val m = c.m
    private val a = c.monitor.ajustes
    val superaq: Double? = m?.superaquecimento
    val subresfr: Double? = m?.subresfriamento
    val textoSuperaq: String = F.um(superaq)
    val textoSubresfr: String = F.um(subresfr)
    val faixaSuperaq: Faixa = faixa(superaq, a.limiteShMin, a.limiteShMax)
    val faixaSubresfr: Faixa = faixa(subresfr, a.limiteScMin, a.limiteScMax)
    val shMin = a.limiteShMin; val shMax = a.limiteShMax; val scMin = a.limiteScMin; val scMax = a.limiteScMax
    val frase: String = fraseFaixas(faixaSuperaq, faixaSubresfr)
    val bom: Boolean = faixaSuperaq == Faixa.Na && faixaSubresfr == Faixa.Na
    val gas = F.um(m?.tBaixa); val evapora = F.um(m?.satBaixa); val condensa = F.um(m?.satAlta); val liquido = F.um(m?.tAlta)
    val limites = "${textoLimite(shMin)} a ${textoLimite(shMax)} K e ${textoLimite(scMin)} a ${textoLimite(scMax)} K"
    /** Fim da escala de cada um: a faixa boa ocupa o miolo. */
    val fimSuperaq = maxOf(20.0, shMax * 1.3)
    val fimSubresfr = maxOf(20.0, scMax * 1.3)
}

fun foraDaFaixa(f: Faixa) = f == Faixa.Baixo || f == Faixa.Alto
