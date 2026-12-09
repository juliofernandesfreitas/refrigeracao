package app.refrigeracao.campo.relogio.complicacoes

import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.dados.Leituras
import kotlin.math.log10

/**
 * As leituras que o app do relógio oferece como "complicação" (o dado que qualquer mostrador
 * põe na tela). Cada uma vira uma fonte separada no editor do mostrador.
 * [titulo] é curto (cabe em cima do número); [nome] aparece na lista do editor e na versão longa.
 * [minimo]..[maximo] é a escala do arco/anel no mostrador (null = só texto).
 */
enum class Medida(val titulo: String, val nome: String, val unidade: String, val minimo: Float?, val maximo: Float?) {
    BAIXA("BAIXA", "Pressão de baixa", "psi", 0f, 250f),
    ALTA("ALTA", "Pressão de alta", "psi", 0f, 600f),
    SA("SA", "Superaquecimento", "K", 0f, 20f),
    SR("SR", "Subresfriamento", "K", 0f, 20f),
    /** Saturação do lado de baixa (temperatura de evaporação). */
    EV("EV", "Temperatura de evaporação", "°C", -40f, 40f),
    /** Saturação do lado de alta (temperatura de condensação). */
    CO("CO", "Temperatura de condensação", "°C", 0f, 80f),
    /** Escala do vácuo: 0 a 100 % do caminho até a meta, em escala logarítmica (25.000 → 500 µ). */
    VACUO("MÍCRON", "Vácuo", "µ", 0f, 100f),
    FLUIDO("FLUIDO", "Fluido do manifold", "", null, null);

    /** O número já formatado, ou "--" se o aparelho não está ligado ou o celular parou de mandar. */
    fun valor(l: Leituras?, ligado: Boolean): String {
        if (l == null || !ligado) return SEM_DADO
        val m = l.manifold?.takeIf { it.conectado }
        val v = l.vacuometro?.takeIf { it.conectado }
        return when (this) {
            BAIXA -> Formato.pressao(m?.pBaixa)
            ALTA -> Formato.pressao(m?.pAlta)
            SA -> Formato.temperatura(m?.superaquecimento)
            SR -> Formato.temperatura(m?.subresfriamento)
            EV -> Formato.temperatura(m?.satBaixa)
            CO -> Formato.temperatura(m?.satAlta)
            VACUO -> Formato.micron(v?.micron)
            FLUIDO -> m?.fluido ?: SEM_DADO
        }
    }

    /** Posição na escala ([minimo]..[maximo]); sem leitura fica no [minimo]. */
    fun nivel(l: Leituras?, ligado: Boolean): Float {
        val min = minimo ?: return 0f
        val max = maximo ?: return 0f
        if (l == null || !ligado) return min
        val m = l.manifold?.takeIf { it.conectado }
        val bruto: Double? = when (this) {
            BAIXA -> m?.pBaixa
            ALTA -> m?.pAlta
            SA -> m?.superaquecimento
            SR -> m?.subresfriamento
            EV -> m?.satBaixa
            CO -> m?.satAlta
            VACUO -> l.vacuometro?.takeIf { it.conectado }?.micron?.let { progressoVacuo(it) }
            FLUIDO -> null
        }
        val x = bruto?.toFloat()?.takeUnless { it.isNaN() } ?: return min
        return x.coerceIn(min, max)
    }

    /** Texto da versão longa ("119 psi") e da leitura em voz alta. */
    fun longo(valor: String): String = when {
        valor == SEM_DADO -> "$nome: sem leitura"
        unidade.isEmpty() -> valor
        else -> "$valor $unidade"
    }

    companion object {
        const val SEM_DADO = "--"
        const val VACUO_INICIO = 25_000.0
        const val VACUO_META = 500.0

        /** 0 % em 25.000 µ (ou mais), 100 % na meta de 500 µ (ou menos), em escala logarítmica. */
        fun progressoVacuo(micron: Double): Double {
            if (micron.isNaN()) return 0.0
            val p = (log10(VACUO_INICIO) - log10(micron.coerceAtLeast(1.0))) / (log10(VACUO_INICIO) - log10(VACUO_META))
            return (p * 100).coerceIn(0.0, 100.0)
        }
    }
}
