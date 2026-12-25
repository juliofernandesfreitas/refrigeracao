package br.app.visualizador.desempenho

import android.app.Activity
import android.os.Build
import android.view.Surface
import android.view.View

/**
 * Pede a taxa de atualização da tela para as telas do visualizador.
 *
 * O visualizador pede sempre a maior taxa que a tela oferece na resolução atual (120 Hz no Galaxy S25 Ultra),
 * em movimento e em repouso.
 *
 * Pede só a taxa (preferredRefreshRate), nunca um modo de tela inteiro, para não prender a resolução
 * (mesmo cuidado da MainActivity do Refrigeração). O One UI ainda pode limitar a 60 Hz se
 * "Suavidade de movimento" estiver em "Padrão" ou com a economia de energia ligada; por isso a taxa
 * real da tela é registrada no teste de desempenho, ao lado da pedida.
 */
class TaxaDeQuadros(private val act: Activity) {
    private val vistas = mutableListOf<View>()
    private var superficie: Surface? = null

    var emMovimento = false
        private set

    /** Taxa pedida agora, em Hz. */
    var pedida = 0f
        private set

    /** Vistas que desenham o conteúdo (Android 15+ aceita pedido de taxa por vista). */
    fun acompanhar(v: View) {
        vistas += v
        aplicar()
    }

    /** Superfície do 3D (Filament): o pedido de taxa por superfície vale desde o Android 11. */
    fun superficie(s: Surface?) {
        superficie = s
        aplicar()
    }

    fun movimento(ativo: Boolean) {
        if (ativo == emMovimento && pedida != 0f) return
        emMovimento = ativo
        aplicar()
    }

    /** Taxas que a tela oferece na resolução atual (sem trocar FHD+ ↔ QHD+). */
    fun disponiveis(): List<Float> {
        val tela = act.display ?: return emptyList()
        val atual = tela.mode
        return tela.supportedModes
            .filter { it.physicalWidth == atual.physicalWidth && it.physicalHeight == atual.physicalHeight }
            .map { it.refreshRate }
            .distinct()
            .sorted()
    }

    fun maxima(): Float = disponiveis().lastOrNull() ?: 60f

    /** Taxa em que a tela está agora, segundo o sistema. */
    fun real(): Float = act.display?.refreshRate ?: 0f

    fun aplicar() {
        val hz = maxima()
        pedida = hz
        val p = act.window.attributes
        if (p.preferredDisplayModeId != 0 || p.preferredRefreshRate != hz) {
            p.preferredDisplayModeId = 0
            p.preferredRefreshRate = hz
            act.window.attributes = p
        }
        if (Build.VERSION.SDK_INT >= 35) {
            for (v in vistas) runCatching {
                v.requestedFrameRate = View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
            }
        }
        superficie?.let { s ->
            if (s.isValid) runCatching { s.setFrameRate(hz, Surface.FRAME_RATE_COMPATIBILITY_DEFAULT) }
        }
    }
}
