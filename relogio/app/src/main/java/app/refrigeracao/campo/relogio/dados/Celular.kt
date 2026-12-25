package app.refrigeracao.campo.relogio.dados

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONObject

/** Estado vindo do celular, compartilhado entre o serviço que recebe e as telas. */
object Celular {
    /** Depois disso sem mensagem, a luz fica âmbar e os números ficam apagados. */
    const val SEM_SINAL_MS = 5_000L
    /** Pela internet o celular manda a cada 2 s (parado, a cada 6 s) e cada mensagem pode atrasar. */
    const val SEM_SINAL_INTERNET_MS = 15_000L

    private val _leituras = MutableStateFlow<Leituras?>(null)
    val leituras: StateFlow<Leituras?> = _leituras.asStateFlow()

    /** Hora (relógio do relógio) da última mensagem recebida. */
    private val _ultimaChegada = MutableStateFlow(0L)
    val ultimaChegada: StateFlow<Long> = _ultimaChegada.asStateFlow()

    /** Chegada menos envio das últimas mensagens: a menor é a diferença entre os dois relógios; o que passa dela é atraso. */
    private val caminhos = ArrayDeque<Long>()

    /** Há quanto tempo a última leitura saiu do celular. */
    fun idade(agora: Long): Long {
        val l = _leituras.value ?: return 0L
        val bruta = agora - l.momento
        val corrigida = bruta - (synchronized(caminhos) { caminhos.minOrNull() } ?: 0L)
        // Pela internet pode nunca ter havido entrega rápida para comparar: vale a maior.
        return (if (l.internet) maxOf(bruta, corrigida) else corrigida).coerceAtLeast(0L)
    }

    /** De onde veio a última leitura (o nó do celular na Data Layer): é para lá que vão os comandos. */
    @Volatile var no: String? = null

    /**
     * Mensagem mais velha que isto (pela hora que o celular pôs nela) não é "ao vivo": pela internet o Google pode
     * entregar atrasado ou fora de ordem, e número velho não pode aparecer como se fosse de agora.
     */
    const val IDADE_MAXIMA_MS = 15_000L

    /** Hora da última mensagem que veio pelo Bluetooth. */
    @Volatile var ultimaBluetooth = 0L
        private set

    /** App à vista e Bluetooth calado: hora de pedir as leituras ao nosso servidor (ver CaminhoProprio). */
    fun precisaDoServidor(agora: Long, visivelDesde: Long): Boolean = agora - maxOf(ultimaBluetooth, visivelDesde) > SEM_SINAL_MS

    /** Devolve a leitura se ela valeu (null: estragada, velha ou repetida). [porInternet]: veio pelo nosso servidor. */
    fun receber(json: String, agora: Long = System.currentTimeMillis(), porInternet: Boolean = false): Leituras? {
        val l = runCatching { interpretar(json) }.getOrNull()?.let { if (porInternet) it.copy(internet = true) else it } ?: return null
        if (l.momento > 0L) {
            if (agora - l.momento > IDADE_MAXIMA_MS) return null
            val anterior = _leituras.value?.momento ?: 0L
            if (l.momento <= anterior) return null
        }
        synchronized(caminhos) { caminhos.addLast(agora - l.momento); if (caminhos.size > 20) caminhos.removeFirst() }
        if (!l.internet) ultimaBluetooth = agora
        _leituras.value = l
        _ultimaChegada.value = agora
        return l
    }

    /** Esquece tudo o que chegou (para os testes começarem do zero). */
    internal fun limpar() {
        synchronized(caminhos) { caminhos.clear() }
        _leituras.value = null
        _ultimaChegada.value = 0L
        ultimaBluetooth = 0L
    }

    fun ligado(agora: Long): Boolean =
        agora - _ultimaChegada.value < if (_leituras.value?.internet == true) SEM_SINAL_INTERNET_MS else SEM_SINAL_MS

    fun interpretar(json: String): Leituras {
        val o = JSONObject(json)
        return Leituras(
            momento = o.optLong("t", 0L),
            internet = o.optBoolean("internet", false),
            manifold = o.optJSONObject("manifold")?.let { m ->
                Manifold(
                    conectado = m.optBoolean("conectado", false),
                    nome = m.texto("nome"),
                    fluido = m.texto("fluido"),
                    pBaixa = m.numero("pBaixa"),
                    pAlta = m.numero("pAlta"),
                    tBaixa = m.numero("tBaixa"),
                    tAlta = m.numero("tAlta"),
                    satBaixa = m.numero("satBaixa"),
                    satAlta = m.numero("satAlta"),
                    superaquecimento = m.numero("sa"),
                    subresfriamento = m.numero("sr"),
                    bateria = m.numero("bateria")?.toInt(),
                )
            },
            vacuometro = o.optJSONObject("vacuometro")?.let { v ->
                Vacuometro(
                    conectado = v.optBoolean("conectado", false),
                    micron = v.numero("micron"),
                    bateria = v.numero("bateria")?.toInt(),
                )
            },
            alicate = o.optJSONObject("alicate")?.let { a ->
                Alicate(
                    conectado = a.optBoolean("conectado", false),
                    posicao = a.texto("posicao"),
                    funcao = a.texto("funcao"),
                    texto = a.texto("texto"),
                    valor = a.numero("valor"),
                    unidade = a.texto("unidade"),
                    casas = a.optInt("casas", 0).coerceIn(0, 4),
                    escala = a.numero("escala"),
                    min = a.numero("min"),
                    max = a.numero("max"),
                    auto = a.optBoolean("auto", false),
                    avisos = a.optJSONArray("avisos")?.let { l -> List(l.length()) { l.optString(it) }.toSet() }.orEmpty(),
                    idadeMs = a.optLong("idadeMs", 0L),
                )
            },
            // Campo estragado não pode apagar as leituras.
            testes = o.optJSONObject("testes")?.let { t -> runCatching { TestesCelular.ler(t) }.getOrNull() },
            quedasRecebidas = o.optJSONArray("quedasRecebidas")?.let { a -> List(a.length()) { a.optString(it) } }.orEmpty(),
        )
    }
}
