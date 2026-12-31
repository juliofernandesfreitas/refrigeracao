package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import app.refrigeracao.campo.relogio.R
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.temas.TemaId

/**
 * Letra e cores de um dos temas novos. As cores vêm das mangueiras do manifold: azul na baixa, vermelho na alta,
 * amarelo no serviço (vácuo e botão principal).
 */
class Cara(
    val fonte: FontFamily,
    /** O tempo usa algarismos de largura fixa; falso onde a fonte abre buracos com eles. */
    val larguraFixa: Boolean,
    val forte: FontWeight,
    val medio: FontWeight,
    val fundo: Color,
    val tinta: Color,
    val apagado: Color,
    val baixa: Color,
    val alta: Color,
    val servico: Color,
    val ok: Color,
    val aviso: Color,
    val perigo: Color,
    /** Fundo das linhas das listas. */
    val linha: Color,
    /** Canto das linhas das listas, na grade. */
    val canto: Float,
    val pontinho: Color,
    val raioPontinhos: Float = 226f,
    /** Azul e vermelho para letra nas listas, quando os do bloco são escuros demais para isso. */
    val baixaLetra: Color = baixa,
    val altaLetra: Color = alta,
    val okLetra: Color = ok,
) {
    fun nivel(n: Nivel): Color = when (n) { Nivel.Ok -> ok; Nivel.Aviso -> aviso; Nivel.Perigo -> perigo; Nivel.Info -> apagado }
    val clara: Boolean get() = fundo != Color.Black
}

val LocalCara = staticCompositionLocalOf { Caras.aro }

object Caras {
    private val barlow = FontFamily(Font(R.font.barlow_semi_condensed_500, FontWeight.Medium), Font(R.font.barlow_semi_condensed_600, FontWeight.SemiBold))
    private val sofia = FontFamily(
        Font(R.font.sofia_sans_extra_condensed_600, FontWeight.SemiBold), Font(R.font.sofia_sans_extra_condensed_700, FontWeight.Bold),
        Font(R.font.sofia_sans_extra_condensed_800, FontWeight.ExtraBold),
    )
    private val lexend = FontFamily(Font(R.font.lexend_400, FontWeight.Normal), Font(R.font.lexend_500, FontWeight.Medium), Font(R.font.lexend_600, FontWeight.SemiBold))
    private val b612 = FontFamily(Font(R.font.b612_400, FontWeight.Normal), Font(R.font.b612_700, FontWeight.Bold))

    val aro = Cara(
        barlow, true, FontWeight.SemiBold, FontWeight.Medium,
        fundo = Color.Black, tinta = Color.White, apagado = Color(0xFF9DB0C2),
        baixa = Color(0xFF4DA3FF), alta = Color(0xFFFF6B5E), servico = Color(0xFFFFD21F),
        ok = Color(0xFF3FD98A), aviso = Color(0xFFFFB03A), perigo = Color(0xFFFF4B3E),
        linha = Color(0xFF17212B), canto = 34f, pontinho = Color(0xFF4A5866),
    )
    val cheia = Cara(
        sofia, false, FontWeight.ExtraBold, FontWeight.Bold,
        fundo = Color.Black, tinta = Color.White, apagado = Color(0xFFB9C3CC),
        baixa = Color(0xFF0A5FD6), alta = Color(0xFFD42A20), servico = Color(0xFFFFC400),
        ok = Color(0xFF0E8A4F), aviso = Color(0xFFFFA51F), perigo = Color(0xFFD42A20),
        linha = Color(0xFF24292E), canto = 0f, pontinho = Color(0xFF6B757E),
        baixaLetra = Color(0xFF5CA8FF), altaLetra = Color(0xFFFF6A5E), okLetra = Color(0xFF3FD98A),
    )
    /** Economia de energia: mesmas letras, só os números acesos (as cores ficam mais claras para ler no preto). */
    val cheiaEconomia = Cara(
        sofia, false, FontWeight.ExtraBold, FontWeight.Bold,
        fundo = Color.Black, tinta = Color.White, apagado = Color(0xFFB9C3CC),
        baixa = Color(0xFF5CA8FF), alta = Color(0xFFFF6A5E), servico = Color(0xFFFFC400),
        ok = Color(0xFF3FD98A), aviso = Color(0xFFFFA51F), perigo = Color(0xFFFF6A5E),
        linha = Color(0xFF1A1E22), canto = 0f, pontinho = Color(0xFF6B757E),
    )
    val ciclo = Cara(
        lexend, false, FontWeight.SemiBold, FontWeight.Normal,
        fundo = Color.Black, tinta = Color.White, apagado = Color(0xFFA3AEBA),
        baixa = Color(0xFF8CD3FF), alta = Color(0xFFFFB077), servico = Color(0xFFFFC933),
        ok = Color(0xFF52D98F), aviso = Color(0xFFFFC043), perigo = Color(0xFFFF5A3C),
        linha = Color(0xFF16202C), canto = 40f, pontinho = Color(0xFF515C68), raioPontinhos = 188f,
    )
    val manometro = Cara(
        b612, false, FontWeight.Bold, FontWeight.Normal,
        fundo = Color(0xFFF4F6F5), tinta = Color(0xFF14181B), apagado = Color(0xFF4B555C),
        baixa = Color(0xFF0757C8), alta = Color(0xFFCC1F16), servico = Color(0xFF14181B),
        ok = Color(0xFF0A7A4B), aviso = Color(0xFFA85800), perigo = Color(0xFFCC1F16),
        linha = Color(0xFFFFFFFF), canto = 14f, pontinho = Color(0xFFA9B2B5),
    )
    /** Economia de energia: o mesmo manômetro com o fundo preto. */
    val manometroEconomia = Cara(
        b612, false, FontWeight.Bold, FontWeight.Normal,
        fundo = Color.Black, tinta = Color(0xFFF1F4F3), apagado = Color(0xFFA9B2B5),
        baixa = Color(0xFF5CA8FF), alta = Color(0xFFFF6A5E), servico = Color(0xFFF1F4F3),
        ok = Color(0xFF3FD98A), aviso = Color(0xFFFFB03A), perigo = Color(0xFFFF6A5E),
        linha = Color(0xFF1B2024), canto = 14f, pontinho = Color(0xFF555E63),
    )

    fun de(t: TemaId, economia: Boolean): Cara = when (t) {
        TemaId.CHEIA -> if (economia) cheiaEconomia else cheia
        TemaId.CICLO -> ciclo
        TemaId.MANOMETRO -> if (economia) manometroEconomia else manometro
        else -> aro
    }
}
