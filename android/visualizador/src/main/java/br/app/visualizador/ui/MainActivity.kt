package br.app.visualizador.ui

import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.TextView
import br.app.visualizador.core.Formatos
import br.app.visualizador.core.Grupo
import br.app.visualizador.core.Suporte
import br.app.visualizador.dados.Projeto
import br.app.visualizador.dados.mb
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Date

/** Tela inicial: Abrir arquivo, Abrir pasta ou ZIP, Projetos recentes e Projetos offline. */
class MainActivity : BaseActivity() {
    private val REQ_ARQUIVO = 1
    private val REQ_PASTA = 2
    private val REQ_ZIP = 3

    private var mostrandoOffline = false
    private var projetos: List<Projeto> = emptyList()
    private var estadoOffline: Map<String, Boolean> = emptyMap()
    private lateinit var lista: ListView
    private lateinit var vazio: TextView
    private lateinit var abaRecentes: Button
    private lateinit var abaOffline: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        montar()
        if (savedInstanceState == null) tratarIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        tratarIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        recarregar()
    }

    private fun montar() {
        val raiz = coluna().apply { setPadding(dp(20), dp(16), dp(20), dp(8)) }
        val topo = linha()
        topo.addView(coluna().apply {
            addView(texto("Visualizador de Projeto", 26f, negrito = true))
            addView(texto("Abre: " + Formatos.resumoCompativeis(), 14f, Cores.TEXTO_2))
        }, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        topo.addView(botaoFerramenta("Formatos") { mostrarFormatos() })
        raiz.addView(topo)

        raiz.addView(botao("Abrir arquivo", principal = true) { escolherArquivo() },
            lp().margens(0, dp(18), 0, 0))
        raiz.addView(botao("Abrir pasta ou ZIP") { escolherPastaOuZip() },
            lp().margens(0, dp(10), 0, 0))

        val abas = linha()
        abaRecentes = botao("Projetos recentes") { mostrandoOffline = false; recarregar() }
        abaOffline = botao("Projetos offline") { mostrandoOffline = true; recarregar() }
        abas.addView(abaRecentes, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).margens(0, 0, dp(5), 0))
        abas.addView(abaOffline, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).margens(dp(5), 0, 0, 0))
        raiz.addView(abas, lp().margens(0, dp(22), 0, dp(8)))

        vazio = texto("", 16f, Cores.TEXTO_2).apply { gravity = Gravity.CENTER; setPadding(dp(8), dp(24), dp(8), dp(24)) }
        lista = ListView(this).apply {
            divider = null
            dividerHeight = dp(8)
            adapter = Adaptador()
            emptyView = vazio
        }
        raiz.addView(vazio, lp())
        raiz.addView(lista, lp(h = 0, peso = 1f))
        setContentView(raiz)
        respeitarInsets(raiz)
    }

    private fun recarregar() {
        abaRecentes.marcar(!mostrandoOffline)
        abaOffline.marcar(mostrandoOffline)
        escopo.launch {
            val (todos, estados) = withContext(Dispatchers.IO) {
                val t = repo.listar()
                t to t.associate { it.id to (repo.conferirOffline(it, completo = false)?.ok == true) }
            }
            estadoOffline = estados
            projetos = if (mostrandoOffline) todos.filter { estados[it.id] == true } else todos
            vazio.text = if (mostrandoOffline)
                "Nenhum projeto salvo para a obra.\nAbra um projeto e toque em \"Disponibilizar para a obra\"."
            else "Nenhum projeto aberto ainda.\nToque em \"Abrir arquivo\" ou use \"Abrir com\" no WhatsApp, e-mail ou Arquivos."
            (lista.adapter as BaseAdapter).notifyDataSetChanged()
        }
    }

    private inner class Adaptador : BaseAdapter() {
        override fun getCount() = projetos.size
        override fun getItem(i: Int) = projetos[i]
        override fun getItemId(i: Int) = i.toLong()
        override fun getView(i: Int, convertView: View?, parent: ViewGroup?): View {
            val p = projetos[i]
            val ok = estadoOffline[p.id] == true
            val cartao = linha().apply {
                background = fundoArredondado(Cores.SUPERFICIE, dp(14).toFloat())
                setPadding(dp(16), dp(12), dp(8), dp(12))
            }
            val info = coluna()
            info.addView(texto(p.nome, 18f, negrito = true).apply { maxLines = 2 })
            val quando = DateFormat.format("dd/MM/yyyy HH:mm", Date(p.abertoEm))
            info.addView(texto(
                if (ok) "Disponível offline · conferido em ${DateFormat.format("dd/MM HH:mm", Date(p.verificadoEm))}"
                else if (p.offline) "Salvo para a obra, mas a conferência falhou. Abra e confira."
                else "Recente · aberto em $quando · ainda não salvo para a obra",
                14f, if (ok) Cores.OK else if (p.offline) Cores.ERRO else Cores.TEXTO_2))
            info.setOnClickListener { abrir(p) }
            cartao.addView(info, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            cartao.addView(botaoFerramenta("Arquivos") { Navegacao.abrirProjeto(this@MainActivity, p) })
            return cartao
        }
    }

    private fun abrir(p: Projeto) {
        val principal = p.principal
        val arquivosOk = repo.arquivos(p).none { it.faltando.isNotEmpty() }
        if (principal != null && arquivosOk && Navegacao.abrirArquivo(this, p, principal)) {
            escopo.launch(Dispatchers.IO) { repo.marcarAberto(p) }
        } else Navegacao.abrirProjeto(this, p)
    }

    // ---------- Seleção de arquivos ----------

    private fun escolherArquivo() {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }
        startActivityForResult(i, REQ_ARQUIVO)
    }

    private fun escolherPastaOuZip() {
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle("Abrir pasta ou ZIP")
            .setItems(arrayOf("Pasta inteira (mantém as referências)", "Arquivo ZIP da obra")) { _, qual ->
                if (qual == 0) startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), REQ_PASTA)
                else startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream"))
                }, REQ_ZIP)
            }.show()
    }

    @Deprecated("API de Activity do framework")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK || data == null) return
        when (requestCode) {
            REQ_ARQUIVO, REQ_ZIP -> {
                val uris = mutableListOf<Uri>()
                data.clipData?.let { c -> for (k in 0 until c.itemCount) uris += c.getItemAt(k).uri }
                if (uris.isEmpty()) data.data?.let(uris::add)
                if (uris.isNotEmpty()) importar(uris, "seletor")
            }
            REQ_PASTA -> data.data?.let { arv ->
                tarefa("Abrindo pasta", { repo.importarPasta(arv, it) }) { depoisDeImportar(it) }
            }
        }
    }

    /** "Abrir com" e "Compartilhar" vindos do WhatsApp, e-mail, Arquivos, Downloads ou USB-C. */
    private fun tratarIntent(i: Intent?) {
        i ?: return
        val uris = mutableListOf<Uri>()
        when (i.action) {
            Intent.ACTION_VIEW -> i.data?.let(uris::add)
            Intent.ACTION_SEND -> anexo(i)?.let(uris::add)
            Intent.ACTION_SEND_MULTIPLE -> anexos(i)?.let(uris::addAll)
        }
        if (uris.isNotEmpty()) {
            // evita reimportar ao girar a tela ou voltar
            intent = Intent(this, MainActivity::class.java)
            importar(uris, i.`package` ?: referrer?.host ?: "abrir com")
        }
    }

    // A leitura com o tipo só existe no Android 13+; o módulo aceita a partir do 11.
    @Suppress("DEPRECATION")
    private fun anexo(i: Intent): Uri? =
        if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
        else i.getParcelableExtra(Intent.EXTRA_STREAM)

    @Suppress("DEPRECATION")
    private fun anexos(i: Intent): ArrayList<Uri>? =
        if (Build.VERSION.SDK_INT >= 33) i.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
        else i.getParcelableArrayListExtra(Intent.EXTRA_STREAM)

    private fun importar(uris: List<Uri>, origem: String) {
        tarefa("Abrindo projeto", { repo.importarUris(uris, origem, it) }) { depoisDeImportar(it) }
    }

    private fun depoisDeImportar(p: Projeto) {
        recarregar()
        val arquivos = repo.arquivos(p)
        val faltando = arquivos.any { it.faltando.isNotEmpty() }
        val visualizaveis = arquivos.filter { it.abre }
        when {
            !faltando && visualizaveis.size == 1 -> Navegacao.abrirArquivo(this, p, visualizaveis[0].caminho)
            else -> Navegacao.abrirProjeto(this, p)
        }
    }

    private fun mostrarFormatos() {
        val sb = StringBuilder()
        for (g in Grupo.values()) {
            val fs = Formatos.todos.filter { it.grupo == g && it.suporte != Suporte.AUXILIAR }
            if (fs.isEmpty()) continue
            sb.append("■ ").append(g.rotulo).append('\n')
            for (f in fs) sb.append(if (f.abre) "  ✔ " else "  • ").append(f.nome).append(" — ").append(f.suporte.rotulo)
                .append(". ").append(f.observacao).append('\n')
            sb.append('\n')
        }
        sb.append("Espaço livre no aparelho: ").append(mb(repo.espacoLivre(filesDir)))
        alerta("Formatos", sb.toString())
    }
}
