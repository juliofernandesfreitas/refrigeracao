package br.app.visualizador.desempenho

import android.app.Activity
import android.content.Context
import android.os.Build
import android.view.Surface
import android.view.View
import kotlin.math.abs

/**
 * Pede a taxa de atualização da tela para as telas do visualizador.
 *
 * - Durante o movimento (arrastar e ampliar a planta, girar e navegar no modelo): a maior taxa que a tela
 *   oferece na resolução atual, 120 Hz no Galaxy S25 Ultra.
 * - Em repouso: a taxa escolhida no Refrigeração (Mais › Aparência › Taxa da tela, padrão 120 Hz).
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

    /** Taxa escolhida no Refrigeração (mesma preferência que a MainActivity grava), ajustada à mais próxima disponível. */
    fun emRepouso(): Float {
        val alvo = act.getSharedPreferences(PREFS_TELA, Context.MODE_PRIVATE).getFloat(CHAVE_TAXA, TAXA_PADRAO)
        val taxas = disponiveis()
        if (taxas.isEmpty()) return alvo
        var melhor = taxas.first()
        for (t in taxas) if (abs(t - alvo) < abs(melhor - alvo) - 0.5f) melhor = t
        return melhor
    }

    /** Taxa em que a tela está agora, segundo o sistema. */
    fun real(): Float = act.display?.refreshRate ?: 0f

    fun aplicar() {
        val hz = if (emMovimento) maxima() else emRepouso()
        pedida = hz
        val p = act.window.attributes
        if (p.preferredDisplayModeId != 0 || p.preferredRefreshRate != hz) {
            p.preferredDisplayModeId = 0
            p.preferredRefreshRate = hz
            act.window.attributes = p
        }
        if (Build.VERSION.SDK_INT >= 35) {
            for (v in vistas) runCatching {
                v.requestedFrameRate = if (emMovimento) View.REQUESTED_FRAME_RATE_CATEGORY_HIGH else View.REQUESTED_FRAME_RATE_CATEGORY_DEFAULT
            }
        }
        superficie?.let { s ->
            if (s.isValid) runCatching { s.setFrameRate(hz, Surface.FRAME_RATE_COMPATIBILITY_DEFAULT) }
        }
    }

    companion object {
        /** Mesmos nomes usados por app.refrigeracao.campo.MainActivity. */
        const val PREFS_TELA = "tela"
        const val CHAVE_TAXA = "taxaAlvo"
        const val TAXA_PADRAO = 120f
    }
}
