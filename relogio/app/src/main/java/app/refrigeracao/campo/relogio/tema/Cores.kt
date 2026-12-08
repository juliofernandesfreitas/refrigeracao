package app.refrigeracao.campo.relogio.tema

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color

/**
 * Cores do tema original "HUD Ciano" do protótipo Refri Watch Pro (Lovable),
 * convertidas de oklch para sRGB. As cores de significado (baixa, alta, vácuo, alerta)
 * são iguais em todos os temas; só o "acento" muda quando houver outros temas.
 */
object Cores {
    /** Tela: preto puro (OLED). */
    val tela = Color(0xFF000000)
    /** Pressão de baixa (LP), azul ciano como no manifold. */
    val baixa = Color(0xFF00D0FC)
    /** Pressão de alta (HP), vermelho. */
    val alta = Color(0xFFFF7062)
    /** Vácuo e "tudo certo", verde. */
    val vacuo = Color(0xFF46DA89)
    /** Alerta e aviso, âmbar. */
    val alerta = Color(0xFFFFBC36)

    /** "Alto contraste" (Sistema): textos secundários e linhas mais claros, para sol forte. */
    var altoContraste by mutableStateOf(false)

    val texto = Color(0xFFECF3F5)
    val textoApagado: Color get() = if (altoContraste) Color(0xFFC9D4D8) else Color(0xFF88989E)
    val fundo = Color(0xFF010304)
    val cartao = Color(0xFF050A0D)

    /** Linhas finas das réguas, divisórias e moldura. */
    val trilho: Color get() = if (altoContraste) Color(0x5594A9B0) else Color(0x2694A9B0)
    /** Grade dos gráficos. */
    val grade = Color(0x1794A9B0)
    val grafite = Color(0xFF080F11)
    val vidro = Color(0x3D111D20)
    val fundoAviso = Color(0xF5060F12)

    /** Acento do tema (HUD Ciano = cor da baixa). */
    val acento = baixa
}

/** Tons usados por botões, anéis e números. */
enum class Tom(val cor: Color) {
    Neutro(Cores.texto),
    Baixa(Cores.baixa),
    Alta(Cores.alta),
    Vacuo(Cores.vacuo),
    Alerta(Cores.alerta),
}

/** Mistura uma cor sobre outra, como o color-mix do CSS. */
fun Color.sobre(fundo: Color, fracao: Float): Color = Color(
    red = red * fracao + fundo.red * (1 - fracao),
    green = green * fracao + fundo.green * (1 - fracao),
    blue = blue * fracao + fundo.blue * (1 - fracao),
    alpha = 1f,
)
