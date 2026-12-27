package app.refrigeracao.campo.simulador

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** Quadro do Vulkan dentro da pagina: onde a camada fica e que pedaco dela aparece. Numeros em px da WebView. */
class LayoutQuadroTest {
    // Pagina de 400 px CSS numa WebView de 1200 px: escala 3. Quadro de 300 x 400 em (10, 200) do documento.
    private val pedido = PosicaoQuadro(x = 10f, y = 200f, largura = 300f, altura = 400f,
        topoLivre = 20f, fundoLivre = 700f, coberto = 0f, larguraDaPagina = 400f, visivel = true)

    @Test
    fun `quadro inteiro na tela`() {
        val l = LayoutQuadro.calcular(pedido, larguraDaWebView = 1200, rolagemX = 0, rolagemY = 0)!!
        assertEquals(30, l.esquerda); assertEquals(600, l.topo)
        assertEquals(900, l.largura); assertEquals(1200, l.altura)
        assertEquals(Recorte(30, 600, 930, 1800), l.recorte)
    }

    @Test
    fun `a rolagem sobe o quadro e a faixa de cima corta o que passou dela`() {
        val l = LayoutQuadro.calcular(pedido, 1200, 0, rolagemY = 900)!!
        assertEquals(-300, l.topo)
        assertEquals(Recorte(30, 60, 930, 900), l.recorte)
    }

    @Test
    fun `a barra de baixo corta o fundo`() {
        val l = LayoutQuadro.calcular(pedido.copy(fundoLivre = 500f), 1200, 0, 0)!!
        assertEquals(1500, l.recorte!!.baixo)
    }

    @Test
    fun `o cartao cobre o pe do quadro`() {
        val l = LayoutQuadro.calcular(pedido.copy(coberto = 120f), 1200, 0, 0)!!
        assertEquals(1440, l.recorte!!.baixo)
        assertEquals(360, l.cobertoPx)
    }

    @Test
    fun `fora da tela ou escondido nao aparece, mas a camada ja tem tamanho e lugar`() {
        // O quadro costuma abrir abaixo da dobra: a superficie nasce do tamanho certo, so nao e mostrada.
        val abaixo = LayoutQuadro.calcular(pedido.copy(y = 3000f), 1200, 0, 0)!!
        assertNull(abaixo.recorte)
        assertEquals(900, abaixo.largura); assertEquals(9000, abaixo.topo)
        assertNull(LayoutQuadro.calcular(pedido, 1200, 0, rolagemY = 3000)!!.recorte)
        assertNull(LayoutQuadro.calcular(pedido.copy(visivel = false), 1200, 0, 0)!!.recorte)
    }

    @Test
    fun `sem medida nao ha o que posicionar`() {
        assertNull(LayoutQuadro.calcular(pedido.copy(larguraDaPagina = 0f), 1200, 0, 0))
        assertNull(LayoutQuadro.calcular(pedido.copy(largura = Float.NaN), 1200, 0, 0))
    }
}
