package app.refrigeracao.campo.atualizacao

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.os.Build
import androidx.core.content.pm.PackageInfoCompat
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** Baixa o APK oficial, confere e entrega ao instalador do Android. Demora: chamar fora da thread de interface. */
class InstaladorApk(private val context: Context) {
    class Recusa(val motivo: String) : Exception(motivo)

    fun atualizar(numero: Int, sha: String?, aoAvancar: (baixado: Long, total: Long) -> Unit) {
        val arquivo = baixar(numero, sha, aoAvancar)
        conferir(arquivo, numero)
        instalar(arquivo)
    }

    @Suppress("DEPRECATION")
    fun versaoInstalada(): Long =
        PackageInfoCompat.getLongVersionCode(context.packageManager.getPackageInfo(context.packageName, 0))

    private fun baixar(numero: Int, sha: String?, aoAvancar: (Long, Long) -> Unit): File {
        val pasta = File(context.cacheDir, "apk").apply { mkdirs() }
        val destino = File(pasta, "$numero.apk")
        pasta.listFiles()?.filter { it != destino }?.forEach { it.delete() }
        // Ja baixado e conferido antes (a pessoa cancelou a confirmacao): nao gasta internet de novo.
        if (sha != null && destino.exists() && resumo(destino) == sha) return destino

        val conexao = URL(RegrasApk.endereco(numero)).openConnection() as HttpURLConnection
        conexao.connectTimeout = ESPERA_MS
        conexao.readTimeout = ESPERA_MS
        val digest = MessageDigest.getInstance("SHA-256")
        try {
            if (conexao.responseCode != HttpURLConnection.HTTP_OK) throw Recusa("nao_publicado")
            val total = conexao.contentLengthLong
            var lido = 0L
            var avisado = 0L
            conexao.inputStream.use { entrada ->
                destino.outputStream().use { saida ->
                    val bloco = ByteArray(BLOCO)
                    while (true) {
                        val n = entrada.read(bloco)
                        if (n < 0) break
                        saida.write(bloco, 0, n)
                        digest.update(bloco, 0, n)
                        lido += n
                        if (lido - avisado >= AVISO_BYTES) {
                            avisado = lido
                            aoAvancar(lido, total)
                        }
                    }
                }
            }
            if (total > 0 && lido != total) throw IOException("download incompleto: $lido de $total")
        } finally {
            conexao.disconnect()
        }
        if (sha != null && hex(digest.digest()) != sha) {
            destino.delete()
            throw Recusa("arquivo_invalido")
        }
        return destino
    }

    @Suppress("DEPRECATION")
    private fun conferir(arquivo: File, numero: Int) {
        val info: PackageInfo? = context.packageManager.getPackageArchiveInfo(arquivo.absolutePath, 0)
        val motivo = RegrasApk.recusa(
            info?.packageName, info?.let(PackageInfoCompat::getLongVersionCode) ?: 0L, numero,
            context.packageName, versaoInstalada()
        ) ?: return
        arquivo.delete()
        throw Recusa(motivo)
    }

    private fun instalar(arquivo: File) {
        val instalador = context.packageManager.packageInstaller
        instalador.mySessions.forEach { s -> runCatching { instalador.abandonSession(s.sessionId) } }  // restos de tentativas
        val pedido = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName)
            setSize(arquivo.length())
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            }
        }
        val id = instalador.createSession(pedido)
        instalador.openSession(id).use { sessao ->
            try {
                sessao.openWrite("app", 0, arquivo.length()).use { saida ->
                    arquivo.inputStream().use { it.copyTo(saida, BLOCO) }
                    sessao.fsync(saida)
                }
                // O instalador preenche a resposta no Intent: precisa ser mutavel; o destino e explicito.
                val mutavel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
                val resposta = PendingIntent.getBroadcast(
                    context, id, Intent(context, RespostaInstalador::class.java), PendingIntent.FLAG_UPDATE_CURRENT or mutavel
                )
                sessao.commit(resposta.intentSender)
            } catch (t: Throwable) {
                sessao.abandon()
                throw t
            }
        }
    }

    private fun resumo(f: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { e ->
            val bloco = ByteArray(BLOCO)
            while (true) {
                val n = e.read(bloco)
                if (n < 0) break
                digest.update(bloco, 0, n)
            }
        }
        return hex(digest.digest())
    }

    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }

    private companion object {
        const val ESPERA_MS = 20_000
        const val BLOCO = 64 * 1024
        const val AVISO_BYTES = 1024 * 1024L
    }
}
