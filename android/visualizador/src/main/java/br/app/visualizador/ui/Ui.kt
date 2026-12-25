package br.app.visualizador.ui

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView

/** Paleta de alto contraste para uso em campo (sol, poeira, tela suja). */
object Cores {
    val FUNDO = Color.parseColor("#101317")
    val SUPERFICIE = Color.parseColor("#1B2027")
    val SUPERFICIE_2 = Color.parseColor("#262D36")
    val TEXTO = Color.parseColor("#F2F4F7")
    val TEXTO_2 = Color.parseColor("#AEB6C2")
    val DESTAQUE = Color.parseColor("#FFB300")
    val SOBRE_DESTAQUE = Color.parseColor("#1A1200")
    val OK = Color.parseColor("#4CC38A")
    val ERRO = Color.parseColor("#FF6B6B")
    val BARRA = Color.parseColor("#E6161A1F")
}

fun Context.dp(v: Float): Int = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics).toInt()
fun Context.dp(v: Int): Int = dp(v.toFloat())

fun fundoArredondado(cor: Int, raio: Float, borda: Int = 0, corBorda: Int = 0): GradientDrawable =
    GradientDrawable().apply {
        setColor(cor); cornerRadius = raio
        if (borda > 0) setStroke(borda, corBorda)
    }

fun Context.texto(t: CharSequence, sp: Float = 16f, cor: Int = Cores.TEXTO, negrito: Boolean = false): TextView =
    TextView(this).apply {
        text = t
        setTextSize(TypedValue.COMPLEX_UNIT_SP, sp)
        setTextColor(cor)
        if (negrito) typeface = Typeface.DEFAULT_BOLD
    }

/** Botão grande, legível com luva ou sob sol. */
fun Context.botao(t: String, principal: Boolean = false, aoTocar: (View) -> Unit): Button =
    Button(this).apply {
        text = t
        isAllCaps = false
        setTextSize(TypedValue.COMPLEX_UNIT_SP, if (principal) 19f else 16f)
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(if (principal) Cores.SOBRE_DESTAQUE else Cores.TEXTO)
        val fundo = fundoArredondado(if (principal) Cores.DESTAQUE else Cores.SUPERFICIE_2, dp(14).toFloat())
        background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#33FFFFFF")), fundo, null)
        minHeight = dp(if (principal) 64 else 52)
        stateListAnimator = null
        setPadding(dp(18), dp(10), dp(18), dp(10))
        setOnClickListener(aoTocar)
    }

/** Botão compacto das barras de ferramentas do visualizador (alvo de toque ≥ 48 dp). */
fun Context.botaoFerramenta(t: String, aoTocar: (View) -> Unit): Button =
    Button(this).apply {
        text = t
        isAllCaps = false
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(Cores.TEXTO)
        background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#33FFFFFF")),
            fundoArredondado(Color.TRANSPARENT, dp(10).toFloat()), null)
        minHeight = dp(48); minimumHeight = dp(48)
        minWidth = dp(56); minimumWidth = dp(56)
        stateListAnimator = null
        setPadding(dp(10), 0, dp(10), 0)
        setOnClickListener(aoTocar)
    }

fun Button.marcar(ativo: Boolean) {
    setTextColor(if (ativo) Cores.SOBRE_DESTAQUE else Cores.TEXTO)
    background = RippleDrawable(ColorStateList.valueOf(Color.parseColor("#33FFFFFF")),
        fundoArredondado(if (ativo) Cores.DESTAQUE else Color.TRANSPARENT, context.dp(10).toFloat()), null)
}

fun Context.coluna(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
fun Context.linha(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }

fun lp(w: Int = ViewGroup.LayoutParams.MATCH_PARENT, h: Int = ViewGroup.LayoutParams.WRAP_CONTENT, peso: Float = 0f) =
    LinearLayout.LayoutParams(w, h, peso)

fun LinearLayout.LayoutParams.margens(e: Int, c: Int, d: Int, b: Int) = apply { setMargins(e, c, d, b) }

fun Activity.alerta(titulo: String, msg: CharSequence) {
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
        .setTitle(titulo).setMessage(msg).setPositiveButton("OK", null).show()
}

fun Activity.perguntarTexto(titulo: String, dica: String, msg: String? = null, numerico: Boolean = false,
                            inicial: String = "", aoConfirmar: (String) -> Unit) {
    val campo = EditText(this).apply {
        hint = dica
        setText(inicial)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
        inputType = if (numerico) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL else InputType.TYPE_CLASS_TEXT
        setSingleLine()
    }
    val caixa = coluna().apply { setPadding(dp(20), dp(8), dp(20), 0); addView(campo) }
    AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
        .setTitle(titulo).apply { if (msg != null) setMessage(msg) }
        .setView(caixa)
        .setPositiveButton("OK") { _, _ -> aoConfirmar(campo.text.toString()) }
        .setNegativeButton("Cancelar", null)
        .show()
    campo.requestFocus()
}

/** Diálogo de progresso simples (sem bibliotecas extras). */
class DialogoProgresso(private val act: Activity, titulo: String) {
    private val msg = act.texto("Preparando…", 16f)
    private val dlg: AlertDialog

    init {
        val caixa = act.linha().apply {
            setPadding(act.dp(24), act.dp(20), act.dp(24), act.dp(12))
            addView(ProgressBar(act), lp(act.dp(48), act.dp(48)))
            addView(msg, lp(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).margens(act.dp(16), 0, 0, 0))
        }
        dlg = AlertDialog.Builder(act, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(titulo).setView(caixa).setCancelable(false).create()
        dlg.show()
    }

    fun informar(t: String) { act.runOnUiThread { msg.text = t } }
    fun fechar() { act.runOnUiThread { if (dlg.isShowing) dlg.dismiss() } }
}
