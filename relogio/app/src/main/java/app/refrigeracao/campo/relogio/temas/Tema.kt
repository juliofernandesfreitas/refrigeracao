package app.refrigeracao.campo.relogio.temas

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/** Os catorze temas visuais. A lógica (monitor, testes, alertas) é a mesma; muda a composição visual. */
enum class TemaId(val nome: String, val descricao: String) {
    ARO("Aro", "A borda é o manômetro"),
    CHEIA("Cor cheia", "Azul e vermelho na tela toda"),
    CICLO("Ciclo", "O circuito em volta da tela"),
    MANOMETRO("Manômetro", "Mostrador claro de ponteiros"),
    ORIGINAL("Tema Original", "HUD Ciano"),
    LEITURA("Leitura Fácil", "Letras grandes, pouca coisa por tela"),
    SAMSUNG_01("Samsung 01", "Cartões em vidro azul"),
    SAMSUNG_02("Samsung 02", "Arcos e manômetros"),
    SAMSUNG_03("Samsung 03", "Limpo e arejado"),
    SAMSUNG_04("Samsung 04", "Neon azul e vermelho"),
    SAMSUNG_05("Samsung 05", "Acento laranja"),
    GARMIN_01("Garmin 01", "Robusto laranja"),
    GARMIN_03("Garmin 03", "Chevrons e montanha"),
    GARMIN_05("Garmin 05", "Aro taquimétrico");

    val samsung get() = name.startsWith("SAMSUNG")
    /** Os quatro temas da letra grande e das páginas próprias (pacote temas.visual). */
    val visual get() = this == ARO || this == CHEIA || this == CICLO || this == MANOMETRO
    val garmin get() = name.startsWith("GARMIN")

    companion object {
        fun de(id: String?): TemaId = entries.firstOrNull { it.name == id } ?: ORIGINAL
    }
}

private val paginasVisuais = listOf(
    Pagina.Painel, Pagina.Manifold02, Pagina.Vacuometro, Pagina.Estanqueidade, Pagina.Alicate, Pagina.Manifold, Pagina.Alertas, Pagina.Sistema,
)

/** Páginas do tema, na ordem de deslizar. Os temas visuais juntam as que repetiam os mesmos números. */
val TemaId.paginas: List<Pagina> get() = if (visual) paginasVisuais else Pagina.entries

/** Página do tema que mostra o que [p] mostra. */
fun TemaId.equivalente(p: Pagina): Pagina = when {
    p in paginas -> p
    p == Pagina.Temperaturas -> Pagina.Manifold
    else -> Pagina.Painel
}

/** Nome da página no tema. */
fun TemaId.titulo(p: Pagina): String = if (!visual) p.titulo else when (p) {
    Pagina.Painel -> "Pressões"
    Pagina.Manifold02 -> "Superaquecimento"
    Pagina.Vacuometro -> "Vácuo"
    Pagina.Manifold -> "Medidas"
    Pagina.Sistema -> "Ajustes"
    else -> p.titulo
}

/** Cores de um tema. Baixa/alta/ok/aviso/perigo têm o mesmo significado em todos. */
data class Paleta(
    val baixa: Color,
    val baixaClara: Color,
    val alta: Color,
    val altaClara: Color,
    val acento: Color,
    val ok: Color = Color(0xFF34D36B),
    val aviso: Color = Color(0xFFFFB020),
    val perigo: Color = Color(0xFFFF3B30),
    val texto: Color = Color.White,
    val apagado: Color = Color(0xFFA8B3C4),
    val cartao: Color,
    val cartaoFundo: Color,
    val borda: Color,
    val trilho: Color = Color(0xFF2A303A),
    val grade: Color = Color(0x2EFFFFFF),
)

/** Como cada parte se desenha no tema (as "variantes" que dão a identidade de cada referência). */
enum class Cabeca { LogoQuadrado, Floco, FlocoLaranja, Montanha }
enum class Pressao { CartaoArco, ArcoLivre, CartaoCheio, CartaoIconeTopo, CartaoIconeCanto, CartaoArcoCanto }
enum class Chip { IconeRotuloValor, TextoLinha, RotuloAoLado }
enum class Rodape { Pontos, BarraCrono, PilulaLaranja, ContornoLaranja }
enum class Enfeite { Nenhum, Riscos, Chevrons, Chamas }

data class Estilo(
    val id: TemaId,
    val cor: Paleta,
    val cabeca: Cabeca,
    val enfeite: Enfeite = Enfeite.Nenhum,
    val pressao: Pressao,
    val chip: Chip = Chip.IconeRotuloValor,
    val painelRodape: Rodape = Rodape.Pontos,
    /** Títulos em itálico (Garmin). */
    val italico: Boolean = false,
    /** Títulos em maiúsculas (falso no Samsung 03). */
    val maiusculas: Boolean = true,
    /** Intensidade do brilho neon (0 = nenhum). */
    val neon: Float = 0.25f,
    /** Raio dos cartões em % da largura. */
    val raio: Float = 3.2f,
    /** Cor dos pontinhos de página ativos. */
    val pontoAtivo: Color = cor.acento,
)

val LocalEstilo = staticCompositionLocalOf { Estilos.de(TemaId.SAMSUNG_01) }
