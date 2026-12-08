package app.refrigeracao.campo.relogio.complicacoes

import android.content.ComponentName
import android.content.Context
import androidx.wear.watchface.complications.datasource.ComplicationDataSourceUpdateRequester
import app.refrigeracao.campo.relogio.dados.Celular

/**
 * Avisa os mostradores quando um número mudou. Só pede de novo a leitura que mudou
 * (pressão em psi inteiro, SA/SR com uma casa) e no máximo uma vez a cada [INTERVALO_MS],
 * para não gastar bateria: o mostrador redesenha a cada pedido.
 */
object Complicacoes {
    const val INTERVALO_MS = 3_000L

    private val classes = mapOf(
        Medida.BAIXA to FonteBaixa::class.java,
        Medida.ALTA to FonteAlta::class.java,
        Medida.SA to FonteSa::class.java,
        Medida.SR to FonteSr::class.java,
        Medida.VACUO to FonteVacuo::class.java,
    )

    private var mostrados: Map<Medida, String> = emptyMap()
    private var ultimoPedido = 0L

    /** Chamado a cada mensagem do celular. */
    fun avisar(ctx: Context, agora: Long = System.currentTimeMillis()) {
        val mudaram = mudancas(agora) ?: return
        for (m in mudaram) {
            runCatching {
                ComplicationDataSourceUpdateRequester
                    .create(ctx, ComponentName(ctx, classes.getValue(m)))
                    .requestUpdateAll()
            }
        }
    }

    /** Quais leituras mudaram desde o último aviso (null = nada a fazer agora). */
    @Synchronized
    fun mudancas(agora: Long): List<Medida>? {
        if (agora - ultimoPedido < INTERVALO_MS) return null
        val l = Celular.leituras.value
        val ligado = Celular.ligado(agora)
        val novos = Medida.entries.associateWith { it.valor(l, ligado) }
        val mudaram = Medida.entries.filter { novos[it] != mostrados[it] }
        if (mudaram.isEmpty()) return null
        mostrados = novos
        ultimoPedido = agora
        return mudaram
    }

    /** Só para os testes. */
    @Synchronized
    fun zerar() {
        mostrados = emptyMap()
        ultimoPedido = 0L
    }
}
