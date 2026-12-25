package app.refrigeracao.campo.simulador

import com.getcapacitor.JSObject
import java.nio.FloatBuffer
import java.util.Locale

/**
 * Medidas do motor, separadas por origem: CPU (gravar e enviar), GPU (desenhar), apresentacao (esperar a fila e a
 * tela) e fluidez (intervalo entre quadros). A ordem no buffer e a de nativePocMetrics em jni_entry.cpp.
 */
internal class PocMetrics(values: FloatBuffer) {
    val cpuMs = values.get(0)
    val cpuP95Ms = values.get(1)

    /** Negativo = nao medido: a GPU nao tem relogio ou ainda nao ha amostra. */
    val gpuMs = values.get(2)
    val gpuP95Ms = values.get(3)
    val waitMs = values.get(4)
    val waitP95Ms = values.get(5)
    val fps = values.get(6)
    val frameP95Ms = values.get(7)
    val latePercent = values.get(8)

    /** 0 = acompanha a tela. */
    val targetFps = values.get(9)
    val pace = PACES.getOrElse(values.get(10).toInt()) { PACES[0] }
    val width = values.get(11).toInt()
    val height = values.get(12).toInt()
    val transformDegrees = values.get(13).toInt()
    val frameCount = values.get(14).toLong()
    val deviceLosses = values.get(15).toInt()
    val stalls = values.get(16).toInt()

    fun toJson(displayHz: Float, thermalStatus: Int): JSObject {
        val json = JSObject()
            .put("cpuMs", cpuMs.toDouble())
            .put("cpuP95Ms", cpuP95Ms.toDouble())
            .put("waitMs", waitMs.toDouble())
            .put("waitP95Ms", waitP95Ms.toDouble())
            .put("fps", fps.toDouble())
            .put("frameP95Ms", frameP95Ms.toDouble())
            .put("latePercent", latePercent.toDouble())
            .put("targetFps", targetFps.toDouble())
            .put("pace", pace)
            .put("width", width)
            .put("height", height)
            .put("transformDegrees", transformDegrees)
            .put("frameCount", frameCount)
            .put("deviceLosses", deviceLosses)
            .put("stalls", stalls)
            .put("displayHz", displayHz.toDouble())
            .put("thermalStatus", thermalStatus)
        if (gpuMs >= 0f) json.put("gpuMs", gpuMs.toDouble()).put("gpuP95Ms", gpuP95Ms.toDouble())
        return json
    }

    fun hud(displayHz: Float): String {
        val gpu = if (gpuMs >= 0f) format("GPU %.2f ms (p95 %.2f)", gpuMs, gpuP95Ms) else "GPU: sem medida"
        val rhythm = when (pace) {
            "thermal" -> format("ritmo reduzido a %.0f FPS por calor", targetFps)
            "idle" -> format("ritmo reduzido a %.0f FPS em repouso", targetFps)
            else -> format("tela a %.0f Hz", displayHz)
        }
        return listOf(
            format("Fluidez %.0f FPS · p95 %.1f ms · atrasados %.1f%%", fps, frameP95Ms, latePercent),
            format("CPU %.2f ms (p95 %.2f)", cpuMs, cpuP95Ms),
            gpu,
            format("Espera da tela %.2f ms (p95 %.2f)", waitMs, waitP95Ms),
            "$rhythm · $width×$height · giro $transformDegrees°"
        ).joinToString("\n")
    }

    private fun format(pattern: String, vararg args: Any) = String.format(PT_BR, pattern, *args)

    companion object {
        const val BUFFER_BYTES = 17 * Float.SIZE_BYTES
        private val PT_BR: Locale = Locale.forLanguageTag("pt-BR")
        private val PACES = listOf("full", "idle", "thermal")
    }
}
