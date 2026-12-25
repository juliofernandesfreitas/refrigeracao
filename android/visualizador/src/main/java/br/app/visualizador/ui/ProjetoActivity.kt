package br.app.visualizador.ui

import android.app.AlertDialog
import android.content.Intent
import android.os.Bundle
import android.text.format.DateFormat
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import br.app.visualizador.core.Suporte
import br.app.visualizador.dados.ArquivoProjeto
import br.app.visualizador.dados.Projeto
import br.app.visualizador.dados.mb
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Date

/** Conteúdo de um projeto: arquivos, situação de cada formato, vínculos faltando e "Disponibilizar para a obra". */
class ProjetoActivity : BaseActivity() {
    private val REQ_LOCALIZAR = 10
    private lateinit var projeto: Projeto
    private lateinit var corpo: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val p = repo.obter(intent.getStringExtra(Navegacao.EXTRA_PROJETO) ?: "")
        if (p == null) { finish(); return }
        projeto = p
        val rolagem = ScrollView(this)
        corpo = coluna().apply { setPadding(dp(20), dp(16), dp(20), dp(24)) }
        rolagem.addView(corpo)
        setContentView(rolagem)
        respeitarInsets(rolagem)
    }

    override fun onResume() {
        super.onResume()
        if (::projeto.isInitialized) atualizar()
    }

    private fun atualizar() {
        escopo.launch {
            val (arquivos, verif) = withContext(Dispatchers.IO) {
                repo.obter(projeto.id)?.let { projeto = it }
                repo.arquivos(projeto) to repo.conferirOffline(projeto, completo = false)
            }
            desenhar(arquivos, verif?.ok == true)
        }
    }

    private fun desenhar(arquivos: List<ArquivoProjeto>, offlineOk: Boolean) {
        corpo.removeAllViews()
        corpo.addView(linha().apply {
            addView(botaoFerramenta("‹ Voltar") { finish() })
            addView(texto(projeto.nome, 22f, negrito = true).apply { maxLines = 2 },
                lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).margens(dp(8), 0, 0, 0))
        })

        val tamanho = arquivos.sumOf { it.arquivo.length() }
        val estado = when {
            offlineOk -> "Disponível offline. Conferido em ${DateFormat.format("dd/MM/yyyy HH:mm", Date(projeto.verificadoEm))}: ${projeto.resumoVerificacao ?: ""}"
            projeto.offline -> "Atenção: salvo para a obra, mas a conferência rápida falhou. Toque em \"Disponibilizar para a obra\" de novo."
            else -> "Ainda não está salvo para a obra. Está só nos recentes, que o Android pode limpar se faltar espaço."
        }
        corpo.addView(texto(estado, 15f, if (offlineOk) Cores.OK else if (projeto.offline) Cores.ERRO else Cores.TEXTO_2),
            lp().margens(0, dp(10), 0, 0))
        corpo.addView(texto("${arquivos.size} arquivo(s), ${mb(tamanho)}. Espaço livre: ${mb(repo.espacoLivre(filesDir))}",
            14f, Cores.TEXTO_2), lp().margens(0, dp(4), 0, 0))

        corpo.addView(botao(if (offlineOk) "Conferir novamente para a obra" else "Disponibilizar para a obra", principal = !offlineOk) {
            tarefa("Disponibilizar para a obra", { repo.disponibilizarOffline(projeto, it) }) { v ->
                alerta("Disponível offline", "Conteúdo salvo e conferido (${v.conferidos} arquivo(s), assinatura SHA-256 relida).\n\n" +
                    "Teste de aceite: feche o app, ative o modo avião e abra o projeto em \"Projetos offline\".")
                atualizar()
            }
        }, lp().margens(0, dp(14), 0, 0))

        val faltando = arquivos.flatMap { it.faltando }.distinct()
        if (faltando.isNotEmpty()) {
            corpo.addView(texto("Arquivos vinculados que não vieram junto:", 17f, Cores.ERRO, negrito = true),
                lp().margens(0, dp(20), 0, dp(4)))
            for (f in faltando) corpo.addView(texto("• $f", 16f, Cores.ERRO))
            corpo.addView(botao("Localizar pasta com esses arquivos") {
                startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), REQ_LOCALIZAR)
            }, lp().margens(0, dp(10), 0, 0))
        }

        corpo.addView(texto("Arquivos", 18f, negrito = true), lp().margens(0, dp(22), 0, dp(6)))
        val ordenados = arquivos.sortedWith(compareByDescending<ArquivoProjeto> { it.abre }.thenBy { it.caminho.lowercase() })
        for (a in ordenados) corpo.addView(linhaArquivo(a), lp().margens(0, 0, 0, dp(8)))

        corpo.addView(botao("Remover projeto do aparelho") {
            AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Remover projeto")
                .setMessage("Apaga a cópia deste projeto e as anotações feitas no app. Os arquivos originais (WhatsApp, e-mail, Downloads) não são afetados.")
                .setPositiveButton("Remover") { _, _ -> repo.remover(projeto); finish() }
                .setNegativeButton("Cancelar", null).show()
        }, lp().margens(0, dp(24), 0, 0))
    }

    private fun linhaArquivo(a: ArquivoProjeto): LinearLayout {
        val cartao = coluna().apply {
            background = fundoArredondado(Cores.SUPERFICIE, dp(12).toFloat())
            setPadding(dp(14), dp(10), dp(14), dp(10))
        }
        cartao.addView(texto(a.caminho, 16f, negrito = a.abre))
        val fmt = a.formato
        val situacao = when {
            a.erro != null -> a.erro
            a.faltando.isNotEmpty() -> "Faltam ${a.faltando.size} arquivo(s) vinculado(s)"
            fmt == null -> "Formato não reconhecido"
            fmt.suporte == Suporte.FUNCIONA -> "${fmt.nome} · ${mb(a.arquivo.length())} · toque para abrir"
            else -> "${fmt.nome} · ${fmt.suporte.rotulo}. ${fmt.observacao}"
        }
        cartao.addView(texto(situacao, 14f, when {
            a.erro != null || a.faltando.isNotEmpty() -> Cores.ERRO
            a.abre -> Cores.OK
            else -> Cores.TEXTO_2
        }))
        if (a.abre) cartao.setOnClickListener {
            escopo.launch(Dispatchers.IO) { repo.marcarAberto(projeto) }
            Navegacao.abrirArquivo(this, projeto, a.caminho)
        }
        return cartao
    }

    @Deprecated("API de Activity do framework")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_LOCALIZAR || resultCode != RESULT_OK) return
        val arvore = data?.data ?: return
        tarefa("Localizando arquivos vinculados", { repo.localizarFaltantes(projeto, arvore, it) }) { achados ->
            alerta("Arquivos vinculados",
                if (achados.isEmpty()) "Nenhum dos arquivos que faltam foi encontrado nessa pasta."
                else "Encontrados e copiados: ${achados.joinToString()}")
            atualizar()
        }
    }
}
