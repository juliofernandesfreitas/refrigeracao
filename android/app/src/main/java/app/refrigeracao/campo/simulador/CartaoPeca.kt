package app.refrigeracao.campo.simulador

/** Classificacao da origem de um dado, por extenso e com cor (`#RRGGBB`). */
data class Origem(val nome: String, val cor: String)

/** Uma secao de texto do cartao (ex.: "Funcao", "Onde medir"). */
data class SecaoCartao(
    val rotulo: String,
    val texto: String,
    val origem: Origem? = null,
    val fonte: String = "",
    /** Do que o valor depende. */
    val nota: String = ""
)

/** Oferta da vista em camadas no cartao. */
data class OutraVista(val rotulo: String, val titulo: String)

/** O que o cartao de uma peca mostra. Os textos vem prontos da interface. */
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
    val podeInspecionar: Boolean,
    /** Aprofundamento tecnico, mostrado a pedido. */
    val detalhes: List<SecaoCartao> = emptyList(),
    val outraVista: OutraVista? = null
)
