package app.refrigeracao.campo.simulador

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.util.Log
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Diario da abertura do simulador: cada passo vai para o disco antes de comecar, por este arquivo e pelo motor
 * (jni_entry.cpp). Se o app cair, a ultima linha diz onde foi. So sai do aparelho se a pessoa copiar o texto.
 */
object DiarioAbertura {
    private const val TAG = "DiarioAbertura"
    private const val ATUAL = "simulador-abertura.txt"
    private const val ANTERIOR = "simulador-abertura-anterior.txt"
    private const val MAX_TEXTO = 24_000
    private const val MAX_LINHAS_ERRO = 25
    private const val MAX_SAIDAS = 3
    private const val MAX_TRECHOS = 14
    private const val MAX_RASTRO = 4 * 1024 * 1024

    const val ABRIU = "ABRIU"
    const val FALHOU = "NAO ABRIU"
    const val FECHOU = "FECHADO"
    /** Escrito pelo motor (engine.cpp). */
    const val PRIMEIRO_QUADRO = "primeiro quadro terminado"

    private var arquivo: File? = null
    private var inicio = 0L
    private var vigiando = false

    /** Comeca um diario novo e guarda o anterior. Devolve o caminho, para o motor escrever no mesmo arquivo. */
    @Synchronized
    fun iniciar(context: Context, pedido: String): String {
        val novo = File(context.filesDir, ATUAL)
        try {
            if (novo.exists()) novo.renameTo(File(context.filesDir, ANTERIOR))
            novo.writeText("")
        } catch (e: Exception) {
            Log.w(TAG, "Diario indisponivel", e)
            arquivo = null
            return ""
        }
        arquivo = novo
        inicio = SystemClock.elapsedRealtime()
        vigiarErros()
        passo("abertura pedida ($pedido) em ${hora(System.currentTimeMillis())}")
        return novo.absolutePath
    }

    fun caminho(): String = arquivo?.absolutePath ?: ""

    @Synchronized
    fun passo(texto: String) {
        val destino = arquivo ?: return
        try {
            destino.appendText("app +${SystemClock.elapsedRealtime() - inicio} ms: $texto\n")
        } catch (e: Exception) {
            Log.w(TAG, "Passo nao gravado", e)
        }
    }

    /** Um erro do app que ninguem tratou, com o simulador em uso, tambem vai para o diario. */
    private fun vigiarErros() {
        if (vigiando) return
        vigiando = true
        val padrao = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, erro ->
            passo("ERRO DO APP em ${thread.name}:\n" + resumoDoErro(erro))
            padrao?.uncaughtException(thread, erro)
        }
    }

    fun resumoDoErro(erro: Throwable): String =
        Log.getStackTraceString(erro).lineSequence().take(MAX_LINHAS_ERRO).joinToString("\n")

    /**
     * Como terminou a ultima abertura: "nada" (nunca abriu), "abriu", "falhou" ou "interrompida" (o app fechou
     * no meio). Com a tela em uso, quem chama ja sabe a resposta.
     */
    fun situacao(texto: String): String = when {
        texto.isBlank() -> "nada"
        ultimoComeca(texto, FALHOU) -> "falhou"
        ultimoComeca(texto, FECHOU) -> "abriu"
        // ABRIU sai antes do primeiro quadro: so o quadro terminado prova que o desenho funcionou.
        texto.contains(PRIMEIRO_QUADRO) -> "abriu"
        else -> "interrompida"
    }

    private fun ultimoComeca(texto: String, marca: String) =
        texto.lineSequence().lastOrNull { it.startsWith("app +") }?.substringAfter(": ")?.startsWith(marca) == true

    fun ultima(context: Context): String = ler(File(context.filesDir, ATUAL))

    /** O texto que a pessoa copia: aparelho, as duas ultimas aberturas e por que o Android fechou o app. */
    fun relatorio(context: Context, placa: String): String = buildString {
        append("Refrigeração ${versao(context)} · ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE}")
        append(" (API ${Build.VERSION.SDK_INT})\n$placa\n${memoria(context)}\n")
        append("\n== Última abertura ==\n").append(ultima(context).ifBlank { "nenhuma\n" })
        val anterior = ler(File(context.filesDir, ANTERIOR))
        if (anterior.isNotBlank()) append("\n== Abertura anterior ==\n").append(anterior)
        val saidas = saidasDoApp(context)
        if (saidas.isNotBlank()) append("\n== Por que o Android fechou o app ==\n").append(saidas)
    }.take(MAX_TEXTO)

    private fun ler(f: File): String = try {
        if (f.exists()) f.readText() else ""
    } catch (e: Exception) {
        ""
    }

    private fun versao(context: Context): String = try {
        context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "?"
    } catch (e: Exception) {
        "?"
    }

    private fun memoria(context: Context): String {
        val am = context.getSystemService(ActivityManager::class.java) ?: return ""
        val info = ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        val mb = 1024L * 1024L
        return "Memória: ${info.availMem / mb} MB livres de ${info.totalMem / mb} MB; " +
            "cota do app ${Runtime.getRuntime().maxMemory() / mb} MB"
    }

    private fun saidasDoApp(context: Context): String {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return ""
        return try {
            val am = context.getSystemService(ActivityManager::class.java) ?: return ""
            am.getHistoricalProcessExitReasons(null, 0, MAX_SAIDAS).joinToString("") { s ->
                val trechos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    s.reason == ApplicationExitInfo.REASON_CRASH_NATIVE
                ) rastroNativo(s) else ""
                "${hora(s.timestamp)}: ${nomeDaSaida(s.reason)}, código ${s.status}, ${s.pss / 1024} MB" +
                    "${s.description?.let { ", ${it.take(300)}" } ?: ""}\n$trechos"
            }
        } catch (e: Exception) {
            "não deu para ler: ${e.javaClass.simpleName}\n"
        }
    }

    /** O rastro nativo vem em protobuf; bastam os textos que dizem o sinal e as bibliotecas da pilha. */
    private fun rastroNativo(s: ApplicationExitInfo): String {
        val bytes = s.traceInputStream?.use { entrada ->
            val lido = ByteArray(MAX_RASTRO)
            var n = 0
            while (n < lido.size) {
                val k = entrada.read(lido, n, lido.size - n)
                if (k < 0) break
                n += k
            }
            lido.copyOf(n)
        } ?: return ""
        return trechosUteis(bytes).joinToString("") { "    $it\n" }
    }

    fun trechosUteis(bytes: ByteArray): List<String> {
        val achados = LinkedHashSet<String>()
        val atual = StringBuilder()
        for (i in 0..bytes.size) {
            val c = if (i < bytes.size) bytes[i].toInt() else 0
            if (c in 32..126) {
                atual.append(c.toChar())
                continue
            }
            val t = atual.toString()
            atual.setLength(0)
            if (t.length in 6..200 && (t.contains(".so") || t.startsWith("SIG") || t.contains("vk", true))) achados += t
            if (achados.size >= MAX_TRECHOS) break
        }
        return achados.toList()
    }

    private fun nomeDaSaida(r: Int): String = when (r) {
        ApplicationExitInfo.REASON_ANR -> "app sem responder"
        ApplicationExitInfo.REASON_CRASH -> "erro do app"
        ApplicationExitInfo.REASON_CRASH_NATIVE -> "erro no motor ou no driver"
        ApplicationExitInfo.REASON_LOW_MEMORY -> "falta de memória"
        ApplicationExitInfo.REASON_SIGNALED -> "encerrado pelo sistema"
        ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "uso excessivo"
        ApplicationExitInfo.REASON_USER_REQUESTED -> "fechado pela pessoa"
        ApplicationExitInfo.REASON_EXIT_SELF -> "saiu sozinho"
        else -> "motivo $r"
    }

    private fun hora(ms: Long): String = SimpleDateFormat("dd/MM/yyyy HH:mm:ss", Locale.ROOT).format(Date(ms))
}
