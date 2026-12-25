package app.refrigeracao.campo.relogio

import android.app.NotificationManager
import android.content.Context
import androidx.test.core.app.ApplicationProvider
import app.refrigeracao.campo.relogio.monitor.Evento
import app.refrigeracao.campo.relogio.monitor.FonteTestes
import app.refrigeracao.campo.relogio.monitor.Nivel
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AvisosTest {
    private val ctx = ApplicationProvider.getApplicationContext<Context>()
    private val nm = ctx.getSystemService(NotificationManager::class.java)
    private val fim = Evento("vacuo.fim", Nivel.Ok, "Evacuação concluída", "480 mícron · meta 500", 1000)

    private fun titulos() = nm.activeNotifications.map { it.notification.extras.getString("android.title") }

    @After fun volta() { Avisos.appNaFrente = false }

    @Test fun semOAppNaFrenteViraNotificacao() {
        Avisos.avisar(ctx, fim, FonteTestes.Celular)
        assertEquals(listOf("Evacuação concluída"), titulos())
        Avisos.recolher(ctx)
        assertEquals(emptyList<String>(), titulos())
    }

    @Test fun comOAppNaFrenteNaoNotifica() {
        Avisos.appNaFrente = true
        Avisos.avisar(ctx, fim, FonteTestes.Celular)
        assertEquals(emptyList<String>(), titulos())
    }

    @Test fun demonstracaoNaoNotifica() {
        Avisos.avisar(ctx, fim, FonteTestes.Demonstracao)
        assertEquals(emptyList<String>(), titulos())
    }
}
