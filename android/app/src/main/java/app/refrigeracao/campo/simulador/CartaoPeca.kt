package app.refrigeracao.campo.simulador

/** Uma secao de texto do cartao (ex.: "Funcao", "Onde medir"). */
data class SecaoCartao(val rotulo: String, val texto: String)

/** O que o cartao de uma peca mostra. Os textos vem prontos da interface (catalogo da BCCT). */
data class CartaoPeca(
    /** Identificador no modelo tecnico. */
    val parte: String,
    val titulo: String,
    val subtitulo: String,
    /** Alerta do cenario simulado sobre a peca; vazio = nenhum. */
    val alerta: String,
    val critico: Boolean,
    val secoes: List<SecaoCartao>,
    /** Fidelidade e origem do que se ve: sempre visivel. */
    val rodape: String,
    val podeInspecionar: Boolean
)
