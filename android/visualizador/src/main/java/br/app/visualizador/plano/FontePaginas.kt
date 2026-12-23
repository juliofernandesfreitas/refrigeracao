package br.app.visualizador.plano

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapRegionDecoder
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.pdf.PdfRenderer
import android.os.Build
import android.os.ParcelFileDescriptor
import java.io.Closeable
import java.io.File
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/**
 * Fonte de páginas para o visualizador 2D. As coordenadas "da página" são as de origem:
 * pontos PDF (1/72 pol.) ou pixels da imagem. Medições usam sempre essas coordenadas.
 * Todas as chamadas devem vir da mesma thread de renderização.
 */
interface FontePaginas : Closeable {
    val quantidade: Int
    /** "pt" para PDF, "px" para imagem. */
    val unidade: String
    fun largura(i: Int): Float
    fun altura(i: Int): Float
    /** Desenha a [regiao] da página (em coordenadas da página) ocupando todo o [destino]. */
    fun renderizar(i: Int, destino: Bitmap, regiao: RectF)
    val buscaDisponivel: Boolean get() = false
    /** Retângulos (coordenadas da página) onde o texto aparece. */
    fun buscar(i: Int, texto: String): List<RectF> = emptyList()
}

class FontePdf(arquivo: File) : FontePaginas {
    private val fd = ParcelFileDescriptor.open(arquivo, ParcelFileDescriptor.MODE_READ_ONLY)
    private val renderer = PdfRenderer(fd)
    private val tamanhos: List<Pair<Float, Float>> = (0 until renderer.pageCount).map { i ->
        renderer.openPage(i).use { it.width.toFloat() to it.height.toFloat() }
    }

    override val quantidade get() = renderer.pageCount
    override val unidade = "pt"
    override fun largura(i: Int) = tamanhos[i].first
    override fun altura(i: Int) = tamanhos[i].second

    override fun renderizar(i: Int, destino: Bitmap, regiao: RectF) {
        destino.eraseColor(Color.WHITE)
        val m = Matrix()
        m.setRectToRect(regiao, RectF(0f, 0f, destino.width.toFloat(), destino.height.toFloat()), Matrix.ScaleToFit.FILL)
        renderer.openPage(i).use { it.render(destino, null, m, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY) }
    }

    /** Pesquisa de texto do próprio Android (API 35+, presente no One UI 7 / Android 15 do S25 Ultra). */
    override val buscaDisponivel: Boolean get() = Build.VERSION.SDK_INT >= 35

    override fun buscar(i: Int, texto: String): List<RectF> {
        if (Build.VERSION.SDK_INT < 35 || texto.isBlank()) return emptyList()
        return try {
            renderer.openPage(i).use { p -> p.searchText(texto).flatMap { it.bounds } }
        } catch (e: Throwable) { emptyList() }
    }

    override fun close() { renderer.close(); fd.close() }
}

class FonteImagem(private val arquivo: File) : FontePaginas {
    private val decodificador: BitmapRegionDecoder? = runCatching {
        if (Build.VERSION.SDK_INT >= 31) BitmapRegionDecoder.newInstance(arquivo.path)
        else @Suppress("DEPRECATION") BitmapRegionDecoder.newInstance(arquivo.path, false)
    }.getOrNull()
    private val w: Int
    private val h: Int

    init {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(arquivo.path, o)
        w = o.outWidth; h = o.outHeight
        require(w > 0 && h > 0) { "Imagem ilegível" }
    }

    override val quantidade = 1
    override val unidade = "px"
    override fun largura(i: Int) = w.toFloat()
    override fun altura(i: Int) = h.toFloat()

    override fun renderizar(i: Int, destino: Bitmap, regiao: RectF) {
        destino.eraseColor(Color.WHITE)
        val r = Rect(floor(regiao.left).toInt().coerceIn(0, w), floor(regiao.top).toInt().coerceIn(0, h),
            Math.ceil(regiao.right.toDouble()).toInt().coerceIn(0, w), Math.ceil(regiao.bottom.toDouble()).toInt().coerceIn(0, h))
        if (r.width() <= 0 || r.height() <= 0) return
        val escala = min(destino.width / regiao.width(), destino.height / regiao.height())
        // maior potência de 2 que ainda deixa resolução suficiente (tolerância de 25%)
        var amostra = 1
        while (amostra * 2 <= 64 && 1f / (amostra * 2) >= escala * 0.75f) amostra *= 2
        val opc = BitmapFactory.Options().apply { inSampleSize = amostra; inPreferredConfig = Bitmap.Config.ARGB_8888 }
        val parte = decodificador?.decodeRegion(r, opc) ?: BitmapFactory.decodeFile(arquivo.path, opc)?.let {
            // sem decodificador de região: recorta da imagem inteira
            val rs = Rect(r.left / amostra, r.top / amostra, max(r.left / amostra + 1, r.right / amostra), max(r.top / amostra + 1, r.bottom / amostra))
            Bitmap.createBitmap(it, rs.left, rs.top, min(rs.width(), it.width - rs.left), min(rs.height(), it.height - rs.top))
        } ?: return
        val c = Canvas(destino)
        val m = Matrix()
        // mapeia o pedaço decodificado (que começa em r.left/r.top) para a região pedida
        m.setRectToRect(RectF(regiao.left - r.left, regiao.top - r.top, regiao.right - r.left, regiao.bottom - r.top)
            .apply { left /= amostra; top /= amostra; right /= amostra; bottom /= amostra },
            RectF(0f, 0f, destino.width.toFloat(), destino.height.toFloat()), Matrix.ScaleToFit.FILL)
        c.drawBitmap(parte, m, Paint(Paint.FILTER_BITMAP_FLAG))
        parte.recycle()
    }

    override fun close() { decodificador?.recycle() }
}
