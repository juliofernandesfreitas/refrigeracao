package app.refrigeracao.campo.relogio.dados

/**
 * O que o celular manda ao relógio a cada segundo (mensagem "/refrigeracao/leituras", JSON v1).
 * Tudo pode faltar: o relógio mostra "--" no que não veio. Pressões em psi relativo, temperaturas em °C,
 * vácuo em mícron. O relógio não calcula nada: SA, SR e saturação já chegam prontos do celular.
 * O formato completo está em relogio/PROTOCOLO.md.
 */
data class Leituras(
    val momento: Long,
    val manifold: Manifold? = null,
    val vacuometro: Vacuometro? = null,
    /** Chegou pela internet (4G ou Wi-Fi, via Google), não pelo Bluetooth: vem mais devagar. */
    val internet: Boolean = false,
    /** Testes e alertas, que rodam no celular (celular antigo não manda). */
    val testes: TestesCelular? = null,
    /** Quedas de sinal que o celular já recebeu deste relógio (ver Quedas). */
    val quedasRecebidas: List<String> = emptyList(),
)

data class Manifold(
    val conectado: Boolean,
    val nome: String? = null,
    val fluido: String? = null,
    val pBaixa: Double? = null,
    val pAlta: Double? = null,
    val tBaixa: Double? = null,
    val tAlta: Double? = null,
    val satBaixa: Double? = null,
    val satAlta: Double? = null,
    val superaquecimento: Double? = null,
    val subresfriamento: Double? = null,
    val bateria: Int? = null,
)

data class Vacuometro(
    val conectado: Boolean,
    val micron: Double? = null,
    val bateria: Int? = null,
)

/** Números de exemplo para a tela não ficar vazia antes do celular mandar dados (aparece o selo DEMO). */
val LeiturasDemo = Leituras(
    momento = 0L,
    manifold = Manifold(
        conectado = true, nome = "Hulter HT5EF", fluido = "R410A",
        pBaixa = 119.0, pAlta = 336.0, tBaixa = 9.5, tAlta = 38.0,
        satBaixa = 4.1, satAlta = 43.3, superaquecimento = 5.4, subresfriamento = 5.3, bateria = 82,
    ),
    vacuometro = Vacuometro(conectado = true, micron = 1250.0, bateria = 64),
)
