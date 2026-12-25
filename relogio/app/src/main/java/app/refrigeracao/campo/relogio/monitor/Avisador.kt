package app.refrigeracao.campo.relogio.monitor

/**
 * Decide quais eventos do celular ainda merecem vibrar. O mesmo evento vem em vários pacotes seguidos e o app do
 * relógio pode ser fechado no meio: os já avisados ficam gravados.
 */
class Avisador(private val armazem: Armazem) {
    fun novos(eventos: List<Evento>, agora: Long): List<Evento> {
        val avisados = armazem.ler(CHAVE)?.split('\n').orEmpty()
        val chegaram = eventos.filter { it.id !in avisados }.distinctBy { it.id }
        if (chegaram.isEmpty()) return chegaram
        armazem.gravar(CHAVE, (avisados + chegaram.map { it.id }).takeLast(GUARDA).joinToString("\n"))
        return chegaram.filter { agora - it.momento <= VELHO_MS }
    }

    private companion object {
        const val CHAVE = "eventos.avisados"
        const val GUARDA = 50
        /** Mais velho que isto entra na lista, mas não vibra. */
        const val VELHO_MS = 30 * 60_000L
    }
}
