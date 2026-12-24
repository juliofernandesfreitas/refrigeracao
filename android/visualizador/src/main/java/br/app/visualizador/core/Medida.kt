package br.app.visualizador.core

import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale
import kotlin.math.hypot

/**
 * Conversões de medida. As distâncias são sempre calculadas sobre as coordenadas de origem
 * (pontos do PDF, pixels da imagem ou unidades do modelo), nunca sobre a imagem simplificada da tela.
 */
object Medida {
    /** 1 ponto PDF = 1/72 polegada. */
    const val MM_POR_PONTO = 25.4 / 72.0

    enum class Metodo(val rotulo: String) { COTA_CONHECIDA("cota conhecida"), ESCALA("escala da folha") }

    data class Calibracao(val metrosPorUnidade: Double, val metodo: Metodo, val descricao: String)

    fun distancia(x1: Double, y1: Double, x2: Double, y2: Double): Double = hypot(x2 - x1, y2 - y1)

    fun distancia3(a: DoubleArray, b: DoubleArray): Double {
        val dx = a[0] - b[0]; val dy = a[1] - b[1]; val dz = a[2] - b[2]
        return Math.sqrt(dx * dx + dy * dy + dz * dz)
    }

    /** Calibração a partir de uma linha desenhada sobre uma cota cujo valor real é conhecido. */
    fun porCotaConhecida(comprimentoUnidades: Double, metrosReais: Double): Calibracao {
        require(comprimentoUnidades > 0 && metrosReais > 0) { "Valores devem ser positivos" }
        return Calibracao(metrosReais / comprimentoUnidades, Metodo.COTA_CONHECIDA,
            "Calibrado por cota conhecida de ${formatarMetros(metrosReais)}")
    }

    /** Calibração de PDF pela escala impressa da folha (ex.: 1:50). Vale só para PDF em pontos. */
    fun porEscalaPdf(denominador: Double): Calibracao {
        require(denominador > 0) { "Escala inválida" }
        return Calibracao(MM_POR_PONTO / 1000.0 * denominador, Metodo.ESCALA, "Escala 1:${numero(denominador, 0)}")
    }

    private fun fmt(padrao: String) = DecimalFormat(padrao, DecimalFormatSymbols(Locale("pt", "BR")))

    fun numero(v: Double, casas: Int): String =
        fmt(if (casas == 0) "#,##0" else "#,##0." + "0".repeat(casas)).format(v)

    fun formatarMetros(m: Double): String = when {
        m >= 1000 -> numero(m / 1000, 3) + " km"
        m >= 1 -> numero(m, 3) + " m"
        m >= 0.1 -> numero(m * 100, 1) + " cm" // abaixo de 10 cm, em milímetros (ex.: diâmetro de tubo)
        else -> numero(m * 1000, 1) + " mm"
    }

    /**
     * Texto exibido para uma distância medida na prancha.
     * Sem calibração mostra a medida no papel (PDF) ou em pixels (imagem), deixando claro que não é a medida real.
     */
    fun rotuloPlanta(comprimentoUnidades: Double, unidade: String, cal: Calibracao?): String = when {
        cal != null -> "≈ " + formatarMetros(comprimentoUnidades * cal.metrosPorUnidade)
        unidade == "pt" -> numero(comprimentoUnidades * MM_POR_PONTO, 1) + " mm no papel"
        else -> numero(comprimentoUnidades, 0) + " px (calibre)"
    }

    /** Lê número digitado em português ("3,25" ou "3.25"). */
    fun lerNumero(texto: String): Double? {
        val t = texto.trim().replace(" ", "")
        if (t.isEmpty()) return null
        val normal = if (t.contains(',')) t.replace(".", "").replace(',', '.') else t
        return normal.toDoubleOrNull()
    }

    /** Lê escala "1:50", "1/50" ou "50". */
    fun lerEscala(texto: String): Double? {
        val t = texto.trim().replace(" ", "")
        val parte = when {
            t.contains(':') -> t.substringAfter(':')
            t.contains('/') -> t.substringAfter('/')
            else -> t
        }
        return lerNumero(parte)?.takeIf { it > 0 }
    }
}
