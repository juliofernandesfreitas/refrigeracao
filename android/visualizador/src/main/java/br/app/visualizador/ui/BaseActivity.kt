package br.app.visualizador.ui

import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import br.app.visualizador.App
import br.app.visualizador.core.BotaoCaneta
import br.app.visualizador.dados.Repositorio
import br.app.visualizador.desempenho.TaxaDeQuadros
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

abstract class BaseActivity : Activity() {
    protected val escopo = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    protected val repo: Repositorio get() = App.iniciar(this)
    /** Pedido de taxa da tela: 120 Hz durante o movimento, a taxa escolhida no Refrigeração em repouso. */
    protected val taxa by lazy { TaxaDeQuadros(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        App.iniciar(this)
        window.decorView.setBackgroundColor(Cores.FUNDO)
        window.statusBarColor = Cores.FUNDO
        window.navigationBarColor = Cores.FUNDO
        taxa.aplicar()
    }

    override fun onResume() {
        super.onResume()
        taxa.aplicar()
    }

    /** A tela fecha o que estiver aberto (painel, ferramenta) e devolve true. */
    protected open fun fecharAlgo(): Boolean = false

    private val botaoCaneta = BotaoCaneta()

    /** Aperto do botão da S Pen, com a ponta encostada ou pairando perto da tela. */
    protected open fun aoBotaoCaneta() {}

    private fun observarCaneta(e: MotionEvent) {
        if (e.getToolType(0) != MotionEvent.TOOL_TYPE_STYLUS) return
        if (botaoCaneta.ler(botaoApertado(e), e.eventTime)) aoBotaoCaneta()
    }

    protected fun botaoApertado(e: MotionEvent): Boolean =
        e.buttonState and (MotionEvent.BUTTON_STYLUS_PRIMARY or MotionEvent.BUTTON_SECONDARY) != 0

    override fun dispatchTouchEvent(e: MotionEvent): Boolean {
        observarCaneta(e)
        return super.dispatchTouchEvent(e)
    }

    /** Com a caneta pairando, o botão chega por aqui. */
    override fun dispatchGenericMotionEvent(e: MotionEvent): Boolean {
        observarCaneta(e)
        return super.dispatchGenericMotionEvent(e)
    }

    private var retorno: Any? = null

    /** Android 13+ só entrega o Voltar a quem se registra; o registro existe só enquanto há algo aberto. */
    protected fun interceptarVoltar(ativo: Boolean) {
        if (Build.VERSION.SDK_INT < 33 || ativo == (retorno != null)) return
        if (ativo) {
            val c = OnBackInvokedCallback { fecharAlgo() }
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, c)
            retorno = c
        } else {
            onBackInvokedDispatcher.unregisterOnBackInvokedCallback(retorno as OnBackInvokedCallback)
            retorno = null
        }
    }

    @Deprecated("Android 12 e anteriores, e 13+ sem o Voltar preditivo")
    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (!fecharAlgo()) super.onBackPressed()
    }

    override fun onDestroy() {
        escopo.cancel()
        super.onDestroy()
    }

    /** Esconde as barras do sistema para deixar a maior área possível para o desenho. */
    protected fun telaCheia(ativo: Boolean) {
        val c: WindowInsetsController = window.insetsController ?: return
        if (ativo) {
            c.hide(WindowInsets.Type.systemBars())
            c.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        } else c.show(WindowInsets.Type.systemBars())
    }

    /** Aplica as margens das barras do sistema/recorte da câmera como padding (edge-to-edge do Android 15+). */
    protected fun respeitarInsets(v: View) {
        v.setOnApplyWindowInsetsListener { view, insets ->
            val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            view.setPadding(i.left, i.top, i.right, i.bottom)
            insets
        }
        v.requestApplyInsets()
    }

    /** Executa [bloco] fora da thread principal mostrando progresso; erros viram alerta em português. */
    protected fun <T> tarefa(titulo: String, bloco: (Repositorio.Progresso) -> T, depois: (T) -> Unit) {
        val dlg = DialogoProgresso(this, titulo)
        escopo.launch {
            try {
                val r = withContext(Dispatchers.IO) { bloco(Repositorio.Progresso { dlg.informar(it) }) }
                dlg.fechar()
                depois(r)
            } catch (e: Exception) {
                dlg.fechar()
                alerta(titulo, e.message ?: e.javaClass.simpleName)
            }
        }
    }

    protected val emulador: Boolean get() = App.ehEmulador()

    @Suppress("unused")
    protected val apiNivel: Int get() = Build.VERSION.SDK_INT
}
