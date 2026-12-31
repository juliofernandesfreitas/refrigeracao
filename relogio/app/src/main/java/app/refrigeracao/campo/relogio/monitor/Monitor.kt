package app.refrigeracao.campo.relogio.monitor

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.refrigeracao.campo.relogio.Avisos
import app.refrigeracao.campo.relogio.dados.AjustesCelular
import app.refrigeracao.campo.relogio.dados.Comandos
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.dados.Quedas
import app.refrigeracao.campo.relogio.dados.TestesCelular
import org.json.JSONObject
import java.util.UUID

/** Quem faz os testes agora. */
enum class FonteTestes {
    /** Sem celular: números de exemplo, e o próprio relógio simula os testes. */
    Demonstracao,
    /** Os testes rodam no celular; o relógio só mostra e manda comandos. */
    Celular,
    /** O app do celular ainda não sabe fazer os testes. */
    CelularAntigo,
}

/** Por onde os comandos saem para o celular (Data Layer no relógio, lista nos testes). */
fun interface EnviaComando { fun enviar(json: String) }

/**
 * Tudo o que o relógio acompanha, num lugar só e fora das telas: histórico, estatísticas, cronômetro de
 * monitoramento, testes e alertas. Os temas só desenham este estado; trocar de tema (ou de página)
 * não para nada que estiver em andamento.
 */
class Monitor(val ajustes: Ajustes) {
    val historico = Historico()
    val cronometro = Cronometro()
    val alertas = Alertas(ajustes)
    val estanqueidade = Estanqueidade(this)
    val vacuo = Vacuo(this)

    /** Leitura mais recente (do celular ou do modo demonstração). */
    var ultima by mutableStateOf<Leituras?>(null)
        private set
    /** O celular parou de mandar: o último número não pode parecer de agora. Quem confere é a tela, a cada segundo. */
    var semSinal by mutableStateOf(false)
    /** Desde quando valem MIN/AVG/MAX (zera com o cronômetro de monitoramento). */
    var marcoEstatistica by mutableLongStateOf(0L)
        private set
    /** Qual estatística o Manifold 02 mostra (toca para trocar). */
    var estatisticaMostrada by mutableStateOf(0)

    var fonte by mutableStateOf(FonteTestes.Demonstracao)
        private set
    var envia: EnviaComando? = null
    var enviaQuedas: EnviaComando? = null
    private val quedas = Quedas(ajustes.armazem)
    /** Recado curto sobre o último comando ("Confirmando…", "Sem confirmação: …"). */
    var aviso by mutableStateOf<String?>(null)
        private set
    private var avisoAte = 0L

    private class Pendente(val id: String, val teste: String, val acao: String, val estado: EstadoTeste, val em: Long)
    private var pendente: Pendente? = null
    private var ajustesEnviados: AjustesCelular? = null
    private var ajustesEm = 0L

    /** Tem teste andando no celular (ele segue mesmo se o relógio perder o sinal). */
    val testeNoCelular: Boolean get() = fonte == FonteTestes.Celular &&
        (estanqueidade.estado == EstadoTeste.Rodando || vacuo.estado == EstadoTeste.Rodando)

    fun atual(c: Canal): Double? = ultima?.valor(c)

    fun registrar(l: Leituras, agora: Long) {
        ultima = l
        if (ajustes.registro) historico.adicionar(l, agora)
        alertas.avaliar(l, agora)
        tique(agora)
    }

    /** Pacote do celular: leituras e, se o app dele já souber, o estado dos testes. */
    fun receberDoCelular(l: Leituras, agora: Long) {
        if (fonte == FonteTestes.Demonstracao) {
            // Chegou leitura de verdade: nada da demonstração pode ficar misturado.
            estanqueidade.limpar(); vacuo.limpar()
            alertas.eventos.clear(); alertas.ativas.clear(); historico.limpar()
        }
        fonte = if (l.testes != null) FonteTestes.Celular else FonteTestes.CelularAntigo
        semSinal = false
        ultima = l
        if (ajustes.registro) historico.adicionar(l, agora)
        alertas.avaliar(l, agora, avisar = l.testes == null)
        l.testes?.let { aplicar(it, agora) }
        quedas.chegou(l, agora)
        // Celular antigo não confirmaria nunca.
        if (l.testes != null) quedas.paraMandar(agora)?.let { enviaQuedas?.enviar(it) }
        tique(agora)
    }

    private fun aplicar(t: TestesCelular, agora: Long) {
        estanqueidade.espelhar(t.estanqueidade, agora)
        vacuo.espelhar(t.vacuo, agora)
        alertas.juntar(t.eventos, agora)
        pendente?.let { p ->
            val r = t.ultimoComando?.takeIf { it.id == p.id }
            // Um ajuste mandado logo depois pode tomar o lugar da resposta: a mudança de estado também confirma.
            if (r != null || estadoDe(p.teste) != p.estado) {
                pendente = null; aviso = null
                if (r != null && !r.ok) avisar(r.motivo ?: "O celular recusou", agora)
            }
        }
        if (t.ajustes == AjustesCelular.de(ajustes)) ajustesEnviados = null else mandarAjustes(agora)
    }

    private fun estadoDe(teste: String) = if (teste == "vacuo") vacuo.estado else estanqueidade.estado

    /** Pede ao celular. Só vale quando ele confirmar; enquanto espera, outro toque não manda de novo. */
    internal fun comandar(teste: String, acao: String, estado: EstadoTeste, agora: Long): Boolean {
        if (fonte == FonteTestes.CelularAntigo) { avisar("Atualize o app do celular", agora); return false }
        val saida = envia
        if (saida == null || pendente != null) return false
        if (AjustesCelular.de(ajustes) != (ajustesEnviados ?: ultima?.testes?.ajustes)) mandarAjustes(agora)
        val p = Pendente(novoId(), teste, acao, estado, agora)
        pendente = p
        aviso = "Confirmando…"
        saida.enviar(JSONObject().put("id", p.id).put("t", agora).put("tipo", "teste").put("teste", teste).put("acao", acao)
            .put("ajustes", AjustesCelular.de(ajustes).json()).toString())
        return true
    }

    /** Os ajustes são os do relógio. Manda quando mudam e repete se o celular não pegou. */
    private fun mandarAjustes(agora: Long) {
        val a = AjustesCelular.de(ajustes)
        if (a == ajustesEnviados && agora - ajustesEm < SEM_RESPOSTA_MS) return
        ajustesEnviados = a; ajustesEm = agora
        envia?.enviar(JSONObject().put("id", novoId()).put("t", agora).put("tipo", "ajustes").put("ajustes", a.json()).toString())
    }

    private fun novoId() = UUID.randomUUID().toString().take(8)

    private fun avisar(texto: String, agora: Long) { aviso = texto; avisoAte = agora + AVISO_MS }

    /** Chamado a cada segundo: confere fim de contagens e limites dos testes. */
    fun tique(agora: Long) {
        val p = pendente
        if (p != null) {
            if (agora - p.em >= SEM_RESPOSTA_MS) {
                pendente = null
                avisar(if (p.acao == "iniciar") "Sem confirmação: veja se começou" else "Sem resposta do celular", agora)
            }
        } else if (aviso != null && agora >= avisoAte) aviso = null
        // Com o celular, quem julga é ele.
        if (fonte != FonteTestes.Demonstracao) return
        estanqueidade.tique(agora)
        vacuo.tique(agora)
    }

    fun estatistica(c: Canal): Estatistica? = historico.estatistica(c, marcoEstatistica)

    fun zerarMonitoramento(agora: Long) {
        cronometro.zerar()
        marcoEstatistica = agora
    }

    companion object {
        /** Sem confirmação do celular neste tempo, o comando não valeu. */
        const val SEM_RESPOSTA_MS = 8_000L
        const val AVISO_MS = 6_000L

        @Volatile private var unico: Monitor? = null

        /** Um monitor por processo, com os ajustes gravados no relógio. */
        fun de(contexto: Context): Monitor = unico ?: synchronized(this) {
            unico ?: contexto.applicationContext.let { app ->
                Monitor(Ajustes(ArmazemPreferencias(app))).apply {
                    envia = Comandos(app)
                    enviaQuedas = Comandos(app, Comandos.CAMINHO_QUEDAS)
                    alertas.aoAvisar = { e -> Avisos.avisar(app, e, fonte) }
                }
            }.also { unico = it }
        }
    }
}

private class ArmazemPreferencias(contexto: Context) : Armazem {
    private val p = contexto.getSharedPreferences("ajustes_relogio", Context.MODE_PRIVATE)
    override fun ler(chave: String): String? = p.getString(chave, null)
    override fun gravar(chave: String, valor: String) { p.edit().putString(chave, valor).apply() }
}
