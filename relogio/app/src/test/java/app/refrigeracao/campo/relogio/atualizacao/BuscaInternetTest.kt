package app.refrigeracao.campo.relogio.atualizacao

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class BuscaInternetTest {
    private val json = """
        [
          {"tag_name":"relogio-12","prerelease":true,"assets":[{"name":"Refrigeracao-Relogio-0.1.12.apk","browser_download_url":"https://x/12.apk"}]},
          {"tag_name":"apk-90","prerelease":false,"assets":[{"name":"Refrigeracao-0.1.90.apk","browser_download_url":"https://x/c.apk"}]},
          {"tag_name":"relogio-11","prerelease":false,"assets":[{"name":"captura-sistema.png","browser_download_url":"https://x/a.png"},{"name":"Refrigeracao-Relogio-0.1.11.apk","browser_download_url":"https://x/11.apk"}]},
          {"tag_name":"relogio-9","prerelease":false,"assets":[{"name":"Refrigeracao-Relogio-0.1.9.apk","browser_download_url":"https://x/9.apk"}]}
        ]
    """.trimIndent()

    @Test fun pegaAMaisNovaFinalComApk() {
        val v = BuscaInternet.escolher(json, 9)
        assertEquals(11L, v?.codigo)
        assertEquals("https://x/11.apk", v?.url)
    }

    @Test fun ignoraOApkDoMostrador() {
        val comMostrador = """
            [{"tag_name":"relogio-30","prerelease":false,"assets":[
              {"name":"Refrigeracao-Mostrador-0.1.30.apk","browser_download_url":"https://x/m.apk"},
              {"name":"Refrigeracao-Relogio-0.1.30.apk","browser_download_url":"https://x/r.apk"}]}]
        """.trimIndent()
        assertEquals("https://x/r.apk", BuscaInternet.escolher(comMostrador, 20)?.url)
    }

    @Test fun nadaQuandoJaEstaEmDia() {
        assertNull(BuscaInternet.escolher(json, 11))
    }
}
