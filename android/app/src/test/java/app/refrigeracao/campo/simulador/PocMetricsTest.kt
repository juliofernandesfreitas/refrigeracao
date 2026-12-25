package app.refrigeracao.campo.simulador

import java.nio.FloatBuffer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** A ordem do buffer e um contrato com jni_entry.cpp: cada medida tem de sair com o seu nome. */
class PocMetricsTest {

    private fun metrics(gpu: Float = 2.5f, pace: Float = 0f, target: Float = 0f) = PocMetrics(
        FloatBuffer.wrap(
            floatArrayOf(
                0.4f, 0.6f, gpu, 3.5f, 7.1f, 8.2f, 119.8f, 8.6f, 1.5f, target, pace, 1440f, 3120f, 90f, 1234f, 1f, 2f
            )
        )
    )

    @Test
    fun oBufferTemOTamanhoDosValores() {
        assertEquals(17 * 4, PocMetrics.BUFFER_BYTES)
    }

    @Test
    fun cadaMedidaSaiSeparadaNaTela() {
        val hud = metrics().hud(120f)
        assertTrue(hud, hud.contains("Fluidez 120 FPS · p95 8,6 ms · atrasados 1,5%"))
        assertTrue(hud, hud.contains("CPU 0,40 ms (p95 0,60)"))
        assertTrue(hud, hud.contains("GPU 2,50 ms (p95 3,50)"))
        assertTrue(hud, hud.contains("Espera da tela 7,10 ms (p95 8,20)"))
        assertTrue(hud, hud.contains("tela a 120 Hz · 1440×3120 · giro 90°"))
    }

    @Test
    fun semRelogioDeGpuNaoMostraZero() {
        val hud = metrics(gpu = -1f).hud(120f)
        assertTrue(hud, hud.contains("GPU: sem medida"))
    }

    @Test
    fun ritmoReduzidoDizOMotivo() {
        assertTrue(metrics(pace = 2f, target = 30f).hud(120f).contains("ritmo reduzido a 30 FPS por calor"))
        assertTrue(metrics(pace = 1f, target = 60f).hud(120f).contains("ritmo reduzido a 60 FPS em repouso"))
        assertEquals("full", metrics(pace = 9f).pace)
    }
}
