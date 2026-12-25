package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate
import app.refrigeracao.campo.relogio.temas.comum.animar

/*
 * Ciclo: a borda é o circuito. Compressor à direita, condensador em cima, válvula à esquerda, evaporador embaixo.
 * Cada número fica perto da peça onde ele acontece.
 */

private const val R = 215f
private val quente = Color(0xFFFF5A3C)
private val frio = Color(0xFF2F8DFF)
private val pulmao = Color(0xFFFFC933)
private val degrQuente = Brush.linearGradient(0f to Color(0xFFFFB077), 0.45f to quente, 1f to Color(0xFFFF3A24), start = Offset(25f, 0f), end = Offset(455f, 0f))
private val degrFrio = Brush.linearGradient(0f to Color(0xFF1F6CF0), 0.5f to frio, 1f to Color(0xFF8CD3FF), start = Offset(25f, 0f), end = Offset(455f, 0f))
private val quenteApagado = Brush.linearGradient(listOf(Color(0xFF45231B), Color(0xFF45231B)))
private val frioApagado = Brush.linearGradient(listOf(Color(0xFF122849), Color(0xFF122849)))

private fun DrawScope.circuito(altaAcesa: Boolean = true, baixaAcesa: Boolean = true) {
    arco(R, 270f, 450f, 11f, if (altaAcesa) degrQuente else quenteApagado, redondo = false)
    arco(R, 90f, 270f, 11f, if (baixaAcesa) degrFrio else frioApagado, redondo = false)
    for (k in 310..410 step 5) risco(k.toFloat(), 198f, 232f, 4f, if (altaAcesa) quente else Color(0xFF45231B), redondo = true)
    for (k in 130..230 step 5) risco(k.toFloat(), 198f, 232f, 4f, if (baixaAcesa) frio else Color(0xFF122849), redondo = true)
}

private fun DrawScope.compressorEValvula(corValvula: Color = Color.White) {
    val o = Offset(454f, 240f)
    drawCircle(Color.Black, 24f, o); drawCircle(Color.White, 24f, o, style = Stroke(5f))
    drawLine(Color.White, Offset(438f, 254f), Offset(447f, 220f), 4f); drawLine(Color.White, Offset(470f, 254f), Offset(461f, 220f), 4f)
    drawRect(Color.Black, Offset(6f, 212f), Size(40f, 56f))
    drawPath(Path().apply { moveTo(10f, 216f); lineTo(42f, 216f); lineTo(10f, 264f); lineTo(42f, 264f); close() }, corValvula, style = Stroke(5f, join = StrokeJoin.Round))
}

@Composable
fun CicloPainel(c: Contexto) {
    val cara = LocalCara.current
    val m = c.m; val v = VisorFaixas(c)
    Desenho { circuito(m?.pAlta != null, m?.pBaixa != null); compressorEValvula() }
    val alta = textoPressao(m?.pAlta)
    Txt(alta, 240f, if (',' in alta) 138f else 142f, if (',' in alta) 80f else 90f, max = 300f)
    Txt("condensa ${v.condensa} °C", 240f, 178f, 28f, cara.alta, cara.medio)
    val medio = androidx.compose.ui.text.font.FontWeight.Medium
    Txt(v.textoSubresfr, 134f, 248f, 54f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta, medio)
    Txt("Sub-resfr.", 134f, 278f, 25f, cara.alta, cara.medio)
    Txt(v.textoSuperaq, 340f, 248f, 54f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta, medio)
    Txt("Superaq.", 340f, 278f, 25f, cara.baixa, cara.medio)
    if (c.demo) Txt("exemplo", 238f, 238f, 21f, cara.aviso, cara.medio)
    val baixa = textoPressao(m?.pBaixa)
    Txt(baixa, 240f, if (',' in baixa) 364f else 368f, if (',' in baixa) 80f else 90f, max = 300f)
    Txt("evapora ${v.evapora} °C", 240f, 401f, 28f, cara.baixa, cara.medio)
}

@Composable
fun CicloFaixas(c: Contexto) {
    val cara = LocalCara.current
    val v = VisorFaixas(c)
    Desenho { circuito(v.subresfr != null, v.superaq != null); compressorEValvula() }
    Txt("Sub-resfriamento", 240f, 92f, 24f, cara.alta, cara.medio)
    Txt(v.textoSubresfr, 240f, 172f, 80f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta, unidade = "K")
    Txt("${v.condensa} menos ${v.liquido} °C", 240f, 212f, 25f, cara.apagado, cara.medio)
    Txt("Superaquecimento", 240f, 268f, 24f, cara.baixa, cara.medio)
    Txt(v.textoSuperaq, 240f, 348f, 80f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta, unidade = "K")
    Txt("${v.gas} menos ${v.evapora} °C", 240f, 388f, 25f, cara.apagado, cara.medio)
}

/** Anel inteiro = chegou lá (na meta de vácuo ou no fim do teste). Começa e termina na peça de baixo. */
private fun DrawScope.anel(f: Float, cor: Color, trilho: Color) {
    arco(R, 0f, 360f, 11f, trilho, redondo = false)
    if (f > 0.002f) arco(R, 180f, 180f + 360f * f, 11f, cor)
}

@Composable
fun CicloTeste(c: Contexto, v: VisorTeste) {
    val cara = LocalCara.current
    val t = c.monitor.estanqueidade
    val alvo = when {
        v.vacuo -> parteVacuo(c.monitor.vacuo.micron()) / parteVacuo(c.monitor.vacuo.meta).coerceAtLeast(0.05f)
        v.estado == EstadoTeste.Pronto -> 0f
        else -> 1f - t.restanteMs(c.agora).toFloat() / t.duracaoMs
    }
    val f = animar(alvo, "anel")
    val cor = if (v.vacuo) pulmao else cara.nivel(v.nivel)
    Desenho {
        anel(f, cor, if (v.vacuo) Color(0xFF5C4700) else Color(0xFF1D3A2B))
        val o = Offset(240f, 456f)
        drawCircle(Color.Black, 21f, o); drawCircle(cor, 20f, o, style = Stroke(5f))
        if (v.vacuo) drawPath(Path().apply { moveTo(230f, 462f); lineTo(240f, 444f); lineTo(250f, 462f); close() }, cor)
    }
    if (!v.vacuo) Txt("N₂", 240f, 462f, 18f, cor)
    Txt(v.titulo, 240f, 112f, 28f, cor, cara.medio)
    Txt(v.numero, 240f, if (',' in v.numero) 230f else 238f, if (',' in v.numero) 108f else 122f, max = 360f)
    Txt(v.unidade, 240f, 276f, 26f, cara.apagado, cara.medio)
    Txt(v.linha, 240f, 328f, 30f, cara.nivel(v.nivel), max = 340f)
    val y = if (v.podeZerar) 372f else 386f
    Desenho { pausaOuPlay(v.rodando, 158f, y - 16f, 30f, cara.tinta) }
    Txt(v.tempo, 252f, y, if (v.podeZerar) 40f else 46f, max = 150f, relogio = true)
    if (v.podeZerar) { Txt("Zerar", 240f, 410f, 26f, cara.apagado); Toque(150f, 382f, 180f, 50f, v.zerar) }
    Toque(110f, y - 48f, 260f, if (v.podeZerar) 58f else 70f, v.alternar)
}

@Composable
fun CicloAlicate(v: VisorAlicate) {
    val cara = LocalCara.current
    val parado = v.situacao == SituacaoVisor.Parado
    val cor = when { parado -> cara.apagado; v.situacao == SituacaoVisor.AcimaDaEscala -> cara.perigo; v.guardado -> cara.aviso; else -> corGrandeza(v.grandeza) }
    val f = animar(if (v.situacao == SituacaoVisor.AcimaDaEscala) 1f else v.fracao ?: 0f, "alicate")
    Desenho {
        anel(f, cor, Color(0xFF222B35))
        v.fracaoMax?.let { risco(180f + 360f * it, 200f, 230f, 5f, Color.White, redondo = true) }
    }
    Txt(v.origem ?: "", 240f, 80f, 22f, cara.apagado, cara.medio, max = 270f)
    Txt(v.funcao, 240f, 122f, 28f, cor, cara.medio, max = 310f)
    Txt(v.texto, 240f, 246f, 116f, if (parado) cara.apagado else cara.tinta, max = 374f, unidade = v.unidade, tamUnidade = 44f, corUnidade = cor)
    MinMax(v, 314f, 32f, 152f, 328f, cor)
    Selos(v, 378f, 28f)
}

@Composable
fun CicloAlarme(c: Contexto, fechar: () -> Unit) {
    val cara = LocalCara.current
    Desenho {
        circuito(baixaAcesa = false)
        arco(R, 300f, 420f, 24f, Color(0xFFFF3B2A))
        compressorEValvula(Color(0xFF6B747D))
    }
    val medio = androidx.compose.ui.text.font.FontWeight.Medium
    Txt("Alta demais", 240f, 124f, 30f, Color(0xFFFF8A73), medio)
    Txt(textoPressao(c.m?.pAlta), 240f, 260f, 126f, max = 360f)
    Txt("psi, limite ${textoLimite(c.monitor.ajustes.limiteHpMax)}", 240f, 300f, 28f, cara.apagado, cara.medio)
    Botao("Fechar", 240f, 361f, 164f, 62f, Color.White, Color.Black, 30f, fechar)
}
