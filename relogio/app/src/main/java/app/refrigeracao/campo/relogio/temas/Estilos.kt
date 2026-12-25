package app.refrigeracao.campo.relogio.temas

import androidx.compose.ui.graphics.Color

/** Paletas e variantes de cada tema, tiradas das imagens de referência. */
object Estilos {
    private val azul = Paleta(
        baixa = Color(0xFF2B8CFF), baixaClara = Color(0xFF5FB2FF),
        alta = Color(0xFFFF3B3B), altaClara = Color(0xFFFF7A6E),
        acento = Color(0xFF2B8CFF),
        cartao = Color(0xFF16233A), cartaoFundo = Color(0xFF0B111C), borda = Color(0xFF2A3B58),
    )
    private val laranja = Color(0xFFFF7A1A)
    private val grafite = Paleta(
        baixa = Color(0xFF2B8CFF), baixaClara = Color(0xFF5FB2FF),
        alta = Color(0xFFFF3B30), altaClara = Color(0xFFFF7A6E),
        acento = laranja,
        apagado = Color(0xFFB4B8BF),
        cartao = Color(0xFF1A1C20), cartaoFundo = Color(0xFF0E0F12), borda = Color(0xFF34373D),
        trilho = Color(0xFF34373D),
    )

    /** Os temas visuais têm letra e cores próprias (visual/Cara.kt); daqui saem só as telas que todos dividem. */
    private fun visual(id: TemaId, baixa: Long, alta: Long, acento: Long, cartao: Long, borda: Long) = id to Estilo(
        id,
        Paleta(
            baixa = Color(baixa), baixaClara = Color(baixa), alta = Color(alta), altaClara = Color(alta), acento = Color(acento),
            ok = Color(0xFF3FD98A), aviso = Color(0xFFFFB03A), perigo = Color(0xFFFF4B3E),
            cartao = Color(cartao), cartaoFundo = Color(0xFF0B0F13), borda = Color(borda),
        ),
        Cabeca.Floco, pressao = Pressao.CartaoCheio, neon = 0f, raio = 4f, maiusculas = false,
    )

    private val todos = mapOf(
        visual(TemaId.ARO, 0xFF4DA3FF, 0xFFFF6B5E, 0xFFFFD21F, 0xFF17212B, 0xFF2A3540),
        visual(TemaId.CHEIA, 0xFF3D8BFF, 0xFFFF5A4F, 0xFFFFC400, 0xFF24292E, 0xFF3A4148),
        visual(TemaId.CICLO, 0xFF2F8DFF, 0xFFFF5A3C, 0xFFFFC933, 0xFF16202C, 0xFF2A3644),
        visual(TemaId.MANOMETRO, 0xFF0757C8, 0xFFCC1F16, 0xFFF1F4F3, 0xFF1B2024, 0xFF3A4247),
        TemaId.ORIGINAL to Estilo(
            TemaId.ORIGINAL,
            Paleta(
                baixa = Color(0xFF00D0FC), baixaClara = Color(0xFF00D0FC), alta = Color(0xFFFF7062), altaClara = Color(0xFFFF7062),
                acento = Color(0xFF00D0FC), ok = Color(0xFF46DA89), aviso = Color(0xFFFFBC36), perigo = Color(0xFFFF7062),
                texto = Color(0xFFECF3F5), apagado = Color(0xFF88989E),
                cartao = Color(0xFF050A0D), cartaoFundo = Color(0xFF010304), borda = Color(0x2694A9B0),
            ),
            Cabeca.Floco, pressao = Pressao.ArcoLivre, raio = 0.4f, neon = 0f,
        ),
        TemaId.LEITURA to Estilo(
            TemaId.LEITURA,
            Paleta(
                baixa = Color(0xFF59B4FF), baixaClara = Color(0xFF8CCBFF), alta = Color(0xFFFF6257), altaClara = Color(0xFFFF8C83),
                acento = Color(0xFF59B4FF), ok = Color(0xFF45E08F), aviso = Color(0xFFFFC43D), perigo = Color(0xFFFF6257),
                apagado = Color(0xFF9AA4B2), cartao = Color(0xFF181C23), cartaoFundo = Color(0xFF0E1015), borda = Color(0xFF323946),
            ),
            Cabeca.Floco, pressao = Pressao.CartaoCheio, neon = 0f, raio = 3.4f, maiusculas = false,
        ),
        TemaId.SAMSUNG_01 to Estilo(TemaId.SAMSUNG_01, azul, Cabeca.LogoQuadrado, pressao = Pressao.CartaoArco),
        TemaId.SAMSUNG_02 to Estilo(
            TemaId.SAMSUNG_02, azul.copy(borda = Color(0xFF2E4466), cartao = Color(0xFF14213A)),
            Cabeca.LogoQuadrado, pressao = Pressao.ArcoLivre, neon = 0.35f,
        ),
        TemaId.SAMSUNG_03 to Estilo(
            TemaId.SAMSUNG_03, azul.copy(cartao = Color(0xFF181B22), cartaoFundo = Color(0xFF101217), borda = Color(0xFF2A2E37)),
            Cabeca.LogoQuadrado, pressao = Pressao.ArcoLivre, chip = Chip.TextoLinha, painelRodape = Rodape.BarraCrono,
            maiusculas = false, neon = 0.15f, raio = 4f,
        ),
        TemaId.SAMSUNG_04 to Estilo(
            TemaId.SAMSUNG_04,
            azul.copy(
                baixa = Color(0xFF1E88FF), baixaClara = Color(0xFF3FD0FF), alta = Color(0xFFFF2A2A),
                acento = Color(0xFF3FD0FF), cartao = Color(0xFF0F2244), cartaoFundo = Color(0xFF081022), borda = Color(0xFF2B5BA8),
            ),
            Cabeca.Floco, pressao = Pressao.CartaoCheio, neon = 0.8f,
        ),
        TemaId.SAMSUNG_05 to Estilo(
            TemaId.SAMSUNG_05, grafite.copy(cartao = Color(0xFF1B1D22), borda = Color(0xFF33363D)),
            Cabeca.FlocoLaranja, pressao = Pressao.CartaoIconeTopo, painelRodape = Rodape.PilulaLaranja, neon = 0.4f,
        ),
        TemaId.GARMIN_01 to Estilo(
            TemaId.GARMIN_01, grafite, Cabeca.FlocoLaranja, enfeite = Enfeite.Riscos,
            pressao = Pressao.CartaoIconeCanto, painelRodape = Rodape.PilulaLaranja, neon = 0.3f, raio = 2.6f,
        ),
        TemaId.GARMIN_03 to Estilo(
            TemaId.GARMIN_03, grafite, Cabeca.Montanha, enfeite = Enfeite.Chevrons,
            pressao = Pressao.ArcoLivre, chip = Chip.RotuloAoLado, painelRodape = Rodape.ContornoLaranja, italico = true, raio = 2.4f,
        ),
        TemaId.GARMIN_05 to Estilo(
            TemaId.GARMIN_05, grafite.copy(cartao = Color(0xFF17191C)), Cabeca.FlocoLaranja, enfeite = Enfeite.Chamas,
            pressao = Pressao.CartaoArcoCanto, painelRodape = Rodape.ContornoLaranja, neon = 0.35f, raio = 3f,
        ),
    )

    fun de(id: TemaId): Estilo = todos.getValue(id)
}
