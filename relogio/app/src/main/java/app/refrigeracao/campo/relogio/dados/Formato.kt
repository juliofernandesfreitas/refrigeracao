package app.refrigeracao.campo.relogio.dados

import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToInt

/** Formatação dos números como no app do celular (vírgula decimal, "--" quando falta). */
object Formato {
    private val br = Locale.forLanguageTag("pt-BR")

    /** Pressão com uma casa ("250,0") ou inteira ("250"), conforme o ajuste "Casa decimal". */
    fun pressao(psi: Double?, casa: Boolean): String =
        if (casa || psi == null || psi.isNaN()) temperatura(psi) else psi.roundToInt().toString()

    /** Temperatura com uma casa: "38,0". */
    fun temperatura(c: Double?): String =
        if (c == null || c.isNaN()) "--" else String.format(br, "%.1f", c)

    /** Mícron: inteiro com ponto de milhar ("1.250"); acima de 25.000 mostra ">25.000". */
    fun micron(u: Double?): String = when {
        u == null || u.isNaN() -> "--"
        u > 25000 -> ">25.000"
        else -> String.format(br, "%,d", u.roundToInt())
    }

    /** Cronômetro "hh:mm:ss". */
    fun cronometro(segundos: Long): String {
        val s = abs(segundos)
        return String.format(Locale.ROOT, "%02d:%02d:%02d", s / 3600, (s / 60) % 60, s % 60)
    }
}
