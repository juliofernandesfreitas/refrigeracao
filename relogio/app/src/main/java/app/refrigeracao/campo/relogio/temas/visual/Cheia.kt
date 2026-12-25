package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate

/*
 * Cor cheia: a cor ocupa a tela, os números são os maiores que cabem. A cor já diz o que é antes de ler o número.
 * Em economia de energia os blocos apagam e a cor vai para os números.
 */

private val escuro = Color(0xFF161100)
private val apagadoBloco = Color(0xFF24292E)

private fun DrawScope.bloco(x: Float, y: Float, w: Float, h: Float, cor: Color) = drawRect(cor, Offset(x, y), Size(w, h))

/** Texto que lê bem em cima de [bloco]; com os blocos apagados, a própria cor. */
private fun tintaSobre(bloco: Color, economia: Boolean): Color = when {
    economia -> if (bloco == apagadoBloco) Color.White else bloco
    bloco.red * 0.299f + bloco.green * 0.587f + bloco.blue * 0.114f > 0.6f -> escuro
    else -> Color.White
}

@Composable
private fun DoisBlocos(nome1: String, nome2: String, valor1: String, valor2: String, baixo1: String, baixo2: String, tam: Float, eco: Boolean) {
    val cara = LocalCara.current
    if (!eco) Desenho { bloco(0f, 82f, 237f, 254f, cara.baixa); bloco(243f, 82f, 237f, 254f, cara.alta) }
    val t1 = tintaSobre(cara.baixa, eco); val t2 = tintaSobre(cara.alta, eco)
    Txt(nome1, 130f, 122f, 38f, t1, cara.medio); Txt(nome2, 350f, 122f, 38f, t2, cara.medio)
    // Quatro algarismos ou mais encolhem um pouco além, para não encostar no vão entre os blocos.
    Txt(valor1, 132f, 264f, tam, t1, max = if (valor1.length > 3) 192f else 212f); Txt(valor2, 348f, 264f, tam, t2, max = if (valor2.length > 3) 192f else 212f)
    Txt(baixo1, 138f, 320f, 40f, t1, cara.medio, max = 190f); Txt(baixo2, 342f, 320f, 40f, t2, cara.medio, max = 190f)
}

@Composable
fun CheiaPainel(c: Contexto) {
    val cara = LocalCara.current
    val m = c.m; val v = VisorFaixas(c)
    DoisBlocos("Baixa", "Alta", textoPressao(m?.pBaixa), textoPressao(m?.pAlta), F.um(m?.satBaixa) + " °C", F.um(m?.satAlta) + " °C", 176f, c.monitor.ajustes.economia)
    Txt(c.topo, 240f, 40f, 32f, if (c.demo) cara.aviso else cara.tinta, cara.medio)
    Txt(c.fluido, 240f, 70f, 30f, cara.apagado, cara.medio, max = 250f)
    Txt(v.textoSuperaq, 178f, 398f, 76f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta)
    Txt(v.textoSubresfr, 302f, 398f, 76f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta)
    Txt("Superaq.", 182f, 430f, 30f, cara.apagado, cara.medio); Txt("Sub-resfr.", 298f, 430f, 30f, cara.apagado, cara.medio)
}

@Composable
fun CheiaFaixas(c: Contexto) {
    val cara = LocalCara.current
    val v = VisorFaixas(c); val eco = c.monitor.ajustes.economia
    DoisBlocos("Superaq.", "Sub-resfr.", v.textoSuperaq, v.textoSubresfr, "${v.gas} − ${v.evapora}", "${v.condensa} − ${v.liquido}", 150f, eco)
    Txt(c.topo, 240f, 50f, 34f, if (c.demo) cara.aviso else cara.tinta, cara.medio)
    val cor = when { v.frase.isEmpty() -> apagadoBloco; v.bom -> cara.ok; else -> cara.aviso }
    if (!eco) Desenho { bloco(0f, 342f, 480f, 140f, cor) }
    val t = tintaSobre(cor, eco)
    Txt(v.frase.ifEmpty { "Sem leitura" }, 240f, 396f, 50f, t, max = 340f)
    Txt(v.limites.replace(" ", "  "), 240f, 432f, 32f, t, cara.medio, max = 260f)
}

@Composable
private fun BlocoUnico(cor: Color, eco: Boolean, titulo: String, numero: String, embaixo: String) {
    val cara = LocalCara.current
    if (!eco) Desenho { bloco(0f, 0f, 480f, 342f, cor) }
    val t = tintaSobre(cor, eco)
    Txt(titulo, 240f, 74f, 42f, t, cara.medio, max = 320f)
    // Com vírgula o número sobe um pouco: a perna dela não pode cair em cima da linha de baixo.
    val virgula = ',' in numero
    Txt(numero, 240f, if (virgula) 246f else 264f, if (virgula) 224f else 270f, t, max = 430f)
    Txt(embaixo, 240f, 316f, 44f, t, cara.medio, max = 400f)
}

@Composable
fun CheiaTeste(c: Contexto, v: VisorTeste) {
    val cara = LocalCara.current
    // A cor do bloco é o resultado: dá para ver de longe se passou.
    val cor = when {
        v.vacuo && v.nivel == Nivel.Ok && c.monitor.vacuo.metaAtingida() -> cara.ok
        v.vacuo -> cara.servico
        v.estado == EstadoTeste.Pronto -> apagadoBloco
        v.nivel == Nivel.Ok -> cara.ok
        v.nivel == Nivel.Perigo -> cara.perigo
        else -> cara.servico
    }
    BlocoUnico(cor, c.monitor.ajustes.economia, v.titulo, v.numero, v.resumo)
    if (v.podeZerar) {
        Desenho { pausaOuPlay(v.rodando, 158f, 378f, 40f, cara.tinta) }
        Txt(v.tempo, 262f, 402f, 72f, max = 170f, relogio = true)
        Txt("Zerar", 240f, 446f, 36f, cara.apagado, cara.medio)
        Toque(140f, 412f, 200f, 60f, v.zerar)
    } else {
        Desenho { pausaOuPlay(v.rodando, 138f, 393f, 48f, cara.tinta) }
        Txt(v.tempo, 262f, 424f, 92f, max = 190f, relogio = true)
    }
    Toque(60f, 342f, 360f, if (v.podeZerar) 70f else 110f, v.alternar)
}

@Composable
fun CheiaAlicate(c: Contexto, v: VisorAlicate) {
    val cara = LocalCara.current
    val cor = when {
        v.situacao == SituacaoVisor.Parado -> apagadoBloco
        v.situacao == SituacaoVisor.AcimaDaEscala -> cara.perigo
        v.guardado -> cara.aviso
        else -> corGrandeza(v.grandeza)
    }
    val selos = v.selos.filter { it != app.refrigeracao.campo.relogio.temas.comum.Selo.Auto }.map { it.texto }
    BlocoUnico(cor, c.monitor.ajustes.economia, v.funcao, v.texto, (listOf(v.unidade) + selos).filter { it.isNotEmpty() }.joinToString(", "))
    if (v.mensagem != null) Txt(v.mensagem, 240f, 398f, 42f, cara.aviso, cara.medio, max = 330f)
    else if (v.min != null && v.max != null) {
        Txt(v.min, 172f, 404f, 66f, max = 130f); Txt(v.max, 308f, 404f, 66f, max = 130f)
        Txt("Mínimo", 178f, 436f, 30f, cara.apagado, cara.medio); Txt("Máximo", 302f, 436f, 30f, cara.apagado, cara.medio)
    }
    v.origem?.let { Txt(it, 240f, 36f, 24f, tintaSobre(cor, c.monitor.ajustes.economia), cara.medio, max = 220f) }
}

@Composable
fun CheiaAlarme(c: Contexto, fechar: () -> Unit) {
    val cara = LocalCara.current
    BlocoUnico(cara.alta, false, "Alta demais", textoPressao(c.m?.pAlta), "psi, limite ${textoLimite(c.monitor.ajustes.limiteHpMax)}")
    Txt("Fechar", 240f, 408f, 52f)
    Toque(60f, 342f, 360f, 120f, fechar)
}
