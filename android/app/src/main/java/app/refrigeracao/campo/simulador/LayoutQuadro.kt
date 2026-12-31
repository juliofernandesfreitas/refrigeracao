package app.refrigeracao.campo.simulador

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Onde o quadro da pagina esta, como a interface o mede: `x` e `y` no documento, as faixas livres e o que o cartao
 * cobre embaixo, tudo em px CSS. `visivel` falso = algo da pagina esta por cima.
 */
data class PosicaoQuadro(
    val x: Float, val y: Float, val largura: Float, val altura: Float,
    /** Da janela: acima disto fica a barra do sistema; abaixo de [fundoLivre], a barra do app. */
    val topoLivre: Float, val fundoLivre: Float,
    val coberto: Float, val larguraDaPagina: Float, val visivel: Boolean
)

/** Retangulo em px da WebView (sem classes do Android, para o teste no computador). */
data class Recorte(val esquerda: Int, val topo: Int, val direita: Int, val baixo: Int)

/** A camada do desenho em px da WebView: o quadro inteiro e o pedaco dele que aparece (`null` = nenhum). */
data class LugarDoQuadro(val esquerda: Int, val topo: Int, val largura: Int, val altura: Int, val recorte: Recorte?, val cobertoPx: Int)

object LayoutQuadro {
    /** Maior lado aceito: protege de um pedido sem sentido. */
    private const val LADO_MAXIMO = 8192

    /** `null` = pedido sem medidas que sirvam. */
    fun calcular(p: PosicaoQuadro, larguraDaWebView: Int, rolagemX: Int, rolagemY: Int): LugarDoQuadro? {
        val medidas = floatArrayOf(p.x, p.y, p.largura, p.altura, p.topoLivre, p.fundoLivre, p.coberto, p.larguraDaPagina)
        if (medidas.any { !it.isFinite() } || p.larguraDaPagina <= 0f || larguraDaWebView <= 0) return null
        val k = larguraDaWebView / p.larguraDaPagina
        val largura = (p.largura * k).roundToInt()
        val altura = (p.altura * k).roundToInt()
        if (largura !in 1..LADO_MAXIMO || altura !in 1..LADO_MAXIMO) return null
        val esquerda = (p.x * k).roundToInt() - rolagemX
        val topo = (p.y * k).roundToInt() - rolagemY
        val coberto = (p.coberto * k).roundToInt().coerceIn(0, altura)
        val recorte = Recorte(
            max(esquerda, 0),
            max(topo, (p.topoLivre * k).roundToInt()),
            min(esquerda + largura, larguraDaWebView),
            min(topo + altura - coberto, (p.fundoLivre * k).roundToInt())
        )
        val aparece = p.visivel && recorte.direita > recorte.esquerda && recorte.baixo > recorte.topo
        return LugarDoQuadro(esquerda, topo, largura, altura, if (aparece) recorte else null, coberto)
    }
}
