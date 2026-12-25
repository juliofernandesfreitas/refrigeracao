package app.refrigeracao.campo.simulador

import android.app.Activity
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** G-02: a PoC nao pode ser montada numa Activity que esta fechando ou ja foi destruida. */
class ActivityPodeReceberPocTest {

    private class ActivityFalsa(private val fechando: Boolean, private val destruida: Boolean) : Activity() {
        override fun isFinishing() = fechando
        override fun isDestroyed() = destruida
    }

    @Test
    fun activityDePeRecebeAPoc() {
        assertTrue(activityPodeReceberPoc(ActivityFalsa(fechando = false, destruida = false)))
    }

    @Test
    fun activityFechandoNaoRecebeAPoc() {
        assertFalse(activityPodeReceberPoc(ActivityFalsa(fechando = true, destruida = false)))
    }

    /** O sistema pode destruir a Activity (recriacao, memoria) sem que ela esteja "finishing". */
    @Test
    fun activityDestruidaSemEstarFechandoNaoRecebeAPoc() {
        assertFalse(activityPodeReceberPoc(ActivityFalsa(fechando = false, destruida = true)))
    }
}
