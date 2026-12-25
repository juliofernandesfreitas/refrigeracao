package app.refrigeracao.campo.relogio.monitor

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.dados.SituacaoCelular
import kotlin.math.abs

enum class EstadoTeste {
    Pronto, Rodando, Pausado, Aprovado, Reprovado,
    /** Faltou leitura demais: o celular não tem como julgar. */
    Inconclusivo;

    val terminado: Boolean get() = this == Aprovado || this == Reprovado || this == Inconclusivo

    /** O que o botão principal pede ao celular. */
    internal val acao: String get() = when (this) { Rodando -> "pausar"; Pausado -> "retomar"; else -> "iniciar" }
}

/**
 * Teste de estanqueidade: com o sistema pressurizado (nitrogênio), grava a pressão inicial P0 e acompanha a
 * variação ΔP pelo tempo do ensaio. Aprovado se a queda não passar do limite até o fim.
 */
class Estanqueidade(private val m: Monitor) {
    val cronometro = Cronometro()
    var estado by mutableStateOf(EstadoTeste.Pronto)
        private set
    var p0 by mutableStateOf<Double?>(null)
        private set
    var inicio by mutableLongStateOf(0L)
        private set
    private var avisouQueda = false
    /** Leitura do fim do teste, quando ele rodou no celular: o resultado não muda depois. */
    private var final by mutableStateOf<Double?>(null)
    /** O celular está sem a leitura do instrumento agora. */
    var semLeitura by mutableStateOf(false)
        private set

    val canal: Canal get() = if (m.ajustes.estanqLado == "LP") Canal.LP else Canal.HP
    val duracaoMs: Long get() = m.ajustes.estanqDuracaoMin * 60_000L
    val limite: Double get() = m.ajustes.estanqLimite

    fun atual(): Double? = final ?: m.atual(canal)
    fun delta(): Double? { val a = atual(); val b = p0; return if (a == null || b == null) null else a - b }
    /** Estabilidade em %: 100 % = pressão igual à inicial. */
    fun estabilidade(): Double? { val d = delta(); val b = p0; return if (d == null || b == null || b <= 0) null else (100.0 * (1 - abs(d) / b)).coerceIn(0.0, 100.0) }
    fun restanteMs(agora: Long) = (duracaoMs - cronometro.ms(agora)).coerceAtLeast(0L)
    fun queda(): Boolean { val d = delta() ?: return false; return -d > limite }

    /** Liga, pausa e retoma. Começar precisa de uma leitura de pressão. */
    fun alternar(agora: Long): Boolean {
        if (m.fonte != FonteTestes.Demonstracao) return m.comandar("estanqueidade", estado.acao, estado, agora)
        when (estado) {
            EstadoTeste.Pronto, EstadoTeste.Aprovado, EstadoTeste.Reprovado, EstadoTeste.Inconclusivo -> {
                val p = atual() ?: return false
                limpar(); p0 = p; inicio = agora; cronometro.iniciar(agora); estado = EstadoTeste.Rodando
            }
            EstadoTeste.Rodando -> { cronometro.pausar(agora); estado = EstadoTeste.Pausado }
            EstadoTeste.Pausado -> { cronometro.iniciar(agora); estado = EstadoTeste.Rodando }
        }
        return true
    }

    fun zerar(agora: Long = System.currentTimeMillis()) {
        if (m.fonte == FonteTestes.Demonstracao) limpar() else if (estado != EstadoTeste.Pronto) m.comandar("estanqueidade", "zerar", estado, agora)
    }

    internal fun limpar() { cronometro.zerar(); estado = EstadoTeste.Pronto; p0 = null; avisouQueda = false; final = null; semLeitura = false }

    /** O teste roda no celular: copia o que ele mandou. */
    internal fun espelhar(s: SituacaoCelular, agora: Long) {
        estado = s.estado; p0 = s.inicial; inicio = s.inicio ?: 0L; semLeitura = s.semLeitura
        final = s.atual.takeIf { s.estado.terminado }
        cronometro.teto = duracaoMs
        cronometro.definir(s.decorridoMs, agora.takeIf { s.estado == EstadoTeste.Rodando })
    }

    fun tique(agora: Long) {
        if (estado != EstadoTeste.Rodando) return
        if (queda() && !avisouQueda) {
            avisouQueda = true
            m.alertas.publicar(Evento("estanq.queda", Nivel.Perigo, "Queda de pressão", "ΔP: ${Alertas.um(delta()!!)} psi", agora))
        }
        if (cronometro.ms(agora) >= duracaoMs) {
            cronometro.pausar(agora)
            val ok = !queda()
            estado = if (ok) EstadoTeste.Aprovado else EstadoTeste.Reprovado
            m.alertas.publicar(
                Evento(
                    "estanq.fim", if (ok) Nivel.Ok else Nivel.Perigo,
                    if (ok) "Estanqueidade aprovada" else "Estanqueidade reprovada",
                    "ΔP: ${Alertas.um(delta() ?: 0.0)} psi", agora,
                ),
            )
        }
    }

    /** Só para capturas e testes. */
    fun simular(p0: Double, inicio: Long, decorrido: Long, agora: Long) {
        this.p0 = p0; this.inicio = inicio; cronometro.definir(decorrido, agora); estado = EstadoTeste.Rodando
    }
}

/**
 * Vacuômetro: meta em mícron, cronômetro progressivo ou contagem regressiva com duração configurável,
 * tendência (variação em 30 s), aviso de meta atingida e de fim da contagem.
 */
class Vacuo(private val m: Monitor) {
    val cronometro = Cronometro()
    var concluido by mutableStateOf(false)
        private set
    private var avisouMeta = false
    /** Estado que veio do celular; null quando o teste é do próprio relógio (demonstração). */
    private var espelho by mutableStateOf<EstadoTeste?>(null)
    var semLeitura by mutableStateOf(false)
        private set

    val estado: EstadoTeste get() = espelho ?: when {
        concluido -> if (metaAtingida()) EstadoTeste.Aprovado else EstadoTeste.Reprovado
        cronometro.rodando -> EstadoTeste.Rodando
        cronometro.pausado -> EstadoTeste.Pausado
        else -> EstadoTeste.Pronto
    }

    val meta: Double get() = m.ajustes.vacuoMeta
    val regressivo: Boolean get() = m.ajustes.vacuoModo == "REGRESSIVO"
    val duracaoMs: Long get() = m.ajustes.vacuoDuracaoMin * 60_000L

    fun micron(): Double? = m.atual(Canal.MICRON)
    fun metaAtingida(): Boolean = micron()?.let { it <= meta } == true

    /** Variação dos últimos 30 s (negativa = vácuo melhorando). */
    fun tendencia(agora: Long): Double? {
        val a = micron() ?: return null
        val antes = m.historico.valorEm(Canal.MICRON, agora - 30_000L) ?: return null
        return a - antes
    }

    /** Segundos mostrados: decorridos (crono) ou que faltam (regressivo). */
    fun tempoMostrado(agora: Long): Long =
        if (regressivo) ((duracaoMs - cronometro.ms(agora)).coerceAtLeast(0L) + 999L) / 1000L else cronometro.segundos(agora)

    fun alternar(agora: Long) {
        if (m.fonte != FonteTestes.Demonstracao) { m.comandar("vacuo", estado.acao, estado, agora); return }
        if (concluido) limpar()
        cronometro.alternar(agora)
    }

    fun zerar(agora: Long = System.currentTimeMillis()) {
        if (m.fonte == FonteTestes.Demonstracao) limpar() else if (estado != EstadoTeste.Pronto) m.comandar("vacuo", "zerar", estado, agora)
    }

    internal fun limpar() { cronometro.zerar(); concluido = false; avisouMeta = false; espelho = null; semLeitura = false }

    internal fun espelhar(s: SituacaoCelular, agora: Long) {
        espelho = s.estado; concluido = s.estado.terminado; semLeitura = s.semLeitura
        cronometro.teto = if (regressivo) duracaoMs else Long.MAX_VALUE
        cronometro.definir(s.decorridoMs, agora.takeIf { s.estado == EstadoTeste.Rodando })
    }

    fun mudarModo(regressivo: Boolean) { m.ajustes.vacuoModo = if (regressivo) "REGRESSIVO" else "CRONO" }

    fun tique(agora: Long) {
        if (!cronometro.rodando) return
        if (metaAtingida() && !avisouMeta) {
            avisouMeta = true
            m.alertas.publicar(Evento("vacuo.meta", Nivel.Info, "Vácuo atingido", "${micron()!!.toInt()} mícron", agora))
        }
        if (regressivo && cronometro.ms(agora) >= duracaoMs) {
            cronometro.pausar(agora)
            concluido = true
            m.alertas.publicar(
                Evento(
                    "vacuo.fim", if (metaAtingida()) Nivel.Ok else Nivel.Aviso, "Evacuação concluída",
                    micron()?.let { "${it.toInt()} mícron · meta ${meta.toInt()}" } ?: "Tempo encerrado", agora,
                ),
            )
        }
    }
}

/**
 * Teste de elevação do vácuo (não é altitude): com a bomba isolada, grava o mícron inicial e acompanha quanto ele sobe.
 * Subir mais que o limite = perda de vácuo (vazamento ou umidade). Aprovado se ficar dentro até o fim do tempo.
 */
class Elevacao(private val m: Monitor) {
    val cronometro = Cronometro()
    var isolada by mutableStateOf(false)
    var estado by mutableStateOf(EstadoTeste.Pronto)
        private set
    var inicial by mutableStateOf<Double?>(null)
        private set
    private var final by mutableStateOf<Double?>(null)
    var semLeitura by mutableStateOf(false)
        private set

    val limite: Double get() = m.ajustes.elevLimite
    val duracaoMs: Long get() = m.ajustes.elevDuracaoMin * 60_000L

    fun atual(): Double? = final ?: m.atual(Canal.MICRON)
    fun delta(): Double? { val a = atual(); val b = inicial; return if (a == null || b == null) null else a - b }
    /** Mícron por minuto desde o isolamento. */
    fun taxa(agora: Long): Double? { val d = delta() ?: return null; val min = cronometro.ms(agora) / 60_000.0; return if (min < 0.05) null else d / min }

    /** Começar exige a bomba isolada e uma leitura do vacuômetro. */
    fun alternar(agora: Long): Boolean {
        if (m.fonte != FonteTestes.Demonstracao) {
            if (!isolada && estado.acao == "iniciar") return false
            return m.comandar("elevacao", estado.acao, estado, agora)
        }
        when (estado) {
            EstadoTeste.Pronto, EstadoTeste.Aprovado, EstadoTeste.Reprovado, EstadoTeste.Inconclusivo -> {
                if (!isolada) return false
                val v = atual() ?: return false
                cronometro.zerar(); inicial = v; cronometro.iniciar(agora); estado = EstadoTeste.Rodando
            }
            EstadoTeste.Rodando -> { cronometro.pausar(agora); estado = EstadoTeste.Pausado }
            EstadoTeste.Pausado -> { cronometro.iniciar(agora); estado = EstadoTeste.Rodando }
        }
        return true
    }

    fun zerar(agora: Long = System.currentTimeMillis()) {
        if (m.fonte == FonteTestes.Demonstracao) limpar() else if (estado != EstadoTeste.Pronto) m.comandar("elevacao", "zerar", estado, agora)
    }

    internal fun limpar() { cronometro.zerar(); estado = EstadoTeste.Pronto; inicial = null; final = null; semLeitura = false }

    internal fun espelhar(s: SituacaoCelular, agora: Long) {
        // Teste em andamento só existe com a bomba isolada; zerou, volta a perguntar.
        if (s.estado != EstadoTeste.Pronto) isolada = true else if (estado != EstadoTeste.Pronto) isolada = false
        estado = s.estado; inicial = s.inicial; semLeitura = s.semLeitura
        final = s.atual.takeIf { s.estado.terminado }
        cronometro.teto = duracaoMs
        cronometro.definir(s.decorridoMs, agora.takeIf { s.estado == EstadoTeste.Rodando })
    }

    fun tique(agora: Long) {
        if (estado != EstadoTeste.Rodando) return
        val d = delta()
        if (d != null && d > limite) {
            cronometro.pausar(agora)
            estado = EstadoTeste.Reprovado
            m.alertas.publicar(Evento("elev.perda", Nivel.Perigo, "Perda de vácuo", "Subiu ${d.toInt()} mícron (limite ${limite.toInt()})", agora))
        } else if (cronometro.ms(agora) >= duracaoMs) {
            cronometro.pausar(agora)
            estado = EstadoTeste.Aprovado
            m.alertas.publicar(Evento("elev.ok", Nivel.Ok, "Elevação aprovada", "Subiu ${(d ?: 0.0).toInt()} mícron", agora))
        }
    }

    fun simular(inicial: Double, decorrido: Long, agora: Long) {
        isolada = true; this.inicial = inicial; cronometro.definir(decorrido, agora); estado = EstadoTeste.Rodando
    }
}
