package br.app.visualizador

import android.content.Context
import android.os.Build
import br.app.visualizador.dados.Repositorio
import com.google.android.filament.utils.Utils

/**
 * Estado do visualizador dentro do app Refrigeração.
 * Não é uma classe Application: o app é do Refrigeração, e o visualizador só inicia
 * (repositório e bibliotecas do Filament) quando a primeira tela dele abre.
 */
object App {
    @Volatile
    private var repositorio: Repositorio? = null

    /** Inicia na primeira chamada; as próximas devolvem o mesmo repositório. */
    fun iniciar(ctx: Context): Repositorio =
        repositorio ?: synchronized(this) {
            repositorio ?: run {
                Utils.init() // carrega as bibliotecas nativas do Filament (filament, gltfio, utils)
                Repositorio(ctx.applicationContext).also { repositorio = it }
            }
        }

    /** Identifica emulador para separar os resultados de desempenho do aparelho físico. */
    fun ehEmulador(): Boolean =
        Build.HARDWARE.contains("ranchu") || Build.HARDWARE.contains("goldfish") ||
            Build.FINGERPRINT.startsWith("generic") || Build.FINGERPRINT.contains("emulator") ||
            Build.MODEL.contains("sdk_gphone") || Build.PRODUCT.contains("sdk")

    fun descricaoAparelho(): String =
        "${Build.MANUFACTURER} ${Build.MODEL} (${Build.DEVICE}), Android ${Build.VERSION.RELEASE} / API ${Build.VERSION.SDK_INT}, SoC ${
            if (Build.VERSION.SDK_INT >= 31) Build.SOC_MODEL else Build.HARDWARE}"
}
