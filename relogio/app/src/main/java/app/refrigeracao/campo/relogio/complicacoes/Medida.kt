package app.refrigeracao.campo.relogio.complicacoes

import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.dados.Leituras

/**
 * As leituras que o app do relógio oferece como "complicação" (o quadradinho de dado que
 * qualquer mostrador põe na tela). Cada uma vira uma fonte separada no editor do mostrador.
 * [titulo] é curto (cabe em cima do número); [nome] aparece na lista do editor e na versão longa.
 */
enum class Medida(val titulo: String, val nome: String, val unidade: String) {
    BAIXA("BAIXA", "Pressão de baixa", "psi"),
    ALTA("ALTA", "Pressão de alta", "psi"),
    SA("SA K", "Superaquecimento", "K"),
    SR("SR K", "Subresfriamento", "K"),
    VACUO("MÍCRON", "Vácuo", "µ");

    /** O número já formatado, ou "--" se o aparelho não está ligado ou o celular parou de mandar. */
    fun valor(l: Leituras?, ligado: Boolean): String {
        if (l == null || !ligado) return SEM_DADO
        val m = l.manifold?.takeIf { it.conectado }
        val v = l.vacuometro?.takeIf { it.conectado }
        return when (this) {
            BAIXA -> Formato.pressao(m?.pBaixa)
            ALTA -> Formato.pressao(m?.pAlta)
            SA -> Formato.temperatura(m?.superaquecimento)
            SR -> Formato.temperatura(m?.subresfriamento)
            VACUO -> Formato.micron(v?.micron)
        }
    }

    /** Texto da versão longa ("119 psi") e da leitura em voz alta. */
    fun longo(valor: String): String = if (valor == SEM_DADO) "$nome: sem leitura" else "$valor $unidade"

    companion object {
        const val SEM_DADO = "--"
    }
}
