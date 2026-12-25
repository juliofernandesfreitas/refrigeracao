package br.app.visualizador.ui

import android.view.MotionEvent
import br.app.visualizador.core.Pinca

/** Alimenta a [Pinca] com os dedos que continuam na tela. */
fun Pinca.passo(e: MotionEvent): Pinca.Passo? {
    val acao = e.actionMasked
    if (acao == MotionEvent.ACTION_UP || acao == MotionEvent.ACTION_CANCEL) { reiniciar(); return null }
    if (acao == MotionEvent.ACTION_DOWN) reiniciar()
    val saindo = if (acao == MotionEvent.ACTION_POINTER_UP) e.actionIndex else -1
    val indices = (0 until e.pointerCount).filter { it != saindo }
    return mover(
        IntArray(indices.size) { e.getPointerId(indices[it]) },
        FloatArray(indices.size) { e.getX(indices[it]) },
        FloatArray(indices.size) { e.getY(indices[it]) },
    )
}
