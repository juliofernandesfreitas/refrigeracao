package br.app.visualizador.ui

import android.app.Activity
import android.content.Intent
import br.app.visualizador.core.Formatos
import br.app.visualizador.core.Visualizador
import br.app.visualizador.dados.Projeto
import br.app.visualizador.modelo.ModeloActivity
import br.app.visualizador.plano.PlantaActivity
import java.io.File

object Navegacao {
    const val EXTRA_PROJETO = "projeto"
    const val EXTRA_CAMINHO = "caminho"

    /** Abre o arquivo no visualizador certo. Retorna false se o formato ainda não tem leitor. */
    fun abrirArquivo(act: Activity, p: Projeto, caminho: String): Boolean {
        val f = File(p.arquivosDir, caminho)
        val fmt = Formatos.detectar(f.name, runCatching { f.inputStream().use { val b = ByteArray(16); b.copyOf(maxOf(0, it.read(b))) } }.getOrDefault(ByteArray(0)))
        val destino = when {
            fmt == null || !fmt.abre -> return false
            fmt.visualizador == Visualizador.PLANTA -> PlantaActivity::class.java
            fmt.visualizador == Visualizador.MODELO -> ModeloActivity::class.java
            else -> return false
        }
        act.startActivity(Intent(act, destino).putExtra(EXTRA_PROJETO, p.id).putExtra(EXTRA_CAMINHO, caminho))
        return true
    }

    fun abrirProjeto(act: Activity, p: Projeto) {
        act.startActivity(Intent(act, ProjetoActivity::class.java).putExtra(EXTRA_PROJETO, p.id))
    }
}
