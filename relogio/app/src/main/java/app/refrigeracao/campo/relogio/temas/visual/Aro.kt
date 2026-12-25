package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate
import app.refrigeracao.campo.relogio.temas.comum.animar

/*
 * Aro: a borda da tela é o manômetro. O arco da esquerda é a baixa e o da direita é a alta; no meio, só números.
 */

private const val R = 223f
private const val ESP = 24f
private fun aB(f: Float) = 202f + f * 136f
private fun aA(f: Float) = 158f - f * 136f
/** Arco de uma medida só (vácuo, estanqueidade, alicate): de baixo à esquerda até embaixo à direita. */
private fun aU(f: Float) = 220f + f * 280f

private val trilhoBaixa = Color(0xFF0E2438)
private val trilhoAlta = Color(0xFF33110F)
private val zonaBoa = Color(0xFF17573A)
private val degrBaixa = Brush.linearGradient(listOf(Color(0xFF0B5FC4), Color(0xFF5BC0FF)), Offset(0f, 447f), Offset(0f, 33f))
private val degrAlta = Brush.linearGradient(listOf(Color(0xFFB3211A), Color(0xFFFF6A4D)), Offset(0f, 447f), Offset(0f, 33f))
private val degrVacuo = Brush.linearGradient(listOf(Color(0xFFE08A00), Color(0xFFFFD95A)), Offset(17f, 411f), Offset(463f, 17f))

@Composable
fun AroPainel(c: Contexto) {
    val cara = LocalCara.current
    val m = c.m; val a = c.monitor.ajustes
    val maxB = fundoDeEscala(m?.pBaixa, DEGRAUS_BAIXA); val maxA = fundoDeEscala(m?.pAlta, DEGRAUS_ALTA)
    val fB = animar(parte(m?.pBaixa, maxB), "baixa"); val fA = animar(parte(m?.pAlta, maxA), "alta")
    val limiteB = parte(a.limiteLpMin, maxB); val limiteA = parte(a.limiteHpMax, maxA)
    Desenho {
        arco(R, aB(0f), aB(1f), ESP, trilhoBaixa)
        arco(R, aB(0f), aB(limiteB), 4f, Color(0xFF38A1FF))
        if (m?.pBaixa != null) { arco(R, aB(0f), aB(fB), ESP, degrBaixa); drawCircle(Color.White, 8f, ponto(R, aB(fB))) }
        arco(R, aA(0f), aA(1f), ESP, trilhoAlta)
        if (m?.pAlta != null) { arco(R, aA(0f), aA(fA), ESP, degrAlta); drawCircle(Color.White, 8f, ponto(R, aA(fA))) }
        risco(aA(limiteA), 208f, 238f, 5f, cara.alta)
    }
    Txt(c.topo, 240f, 58f, 27f, if (c.demo) cara.aviso else cara.apagado, cara.medio, max = 150f)
    Txt(c.fluido, 240f, 98f, 32f, max = 200f)
    Txt("Baixa", 146f, 142f, 28f, cara.baixa); Txt("Alta", 334f, 142f, 28f, cara.alta)
    Txt(textoPressao(m?.pBaixa), 146f, 232f, 106f, max = 170f); Txt(textoPressao(m?.pAlta), 334f, 232f, 106f, max = 170f)
    Txt(F.um(m?.satBaixa) + " °C", 146f, 270f, 34f, cara.baixa, cara.medio); Txt(F.um(m?.satAlta) + " °C", 334f, 270f, 34f, cara.alta, cara.medio)
    val v = VisorFaixas(c)
    Txt(v.textoSuperaq, 166f, 350f, 62f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta)
    Txt(v.textoSubresfr, 314f, 350f, 62f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta)
    Txt("Superaq.", 162f, 384f, 28f, cara.apagado, cara.medio); Txt("Sub-resfr.", 318f, 384f, 28f, cara.apagado, cara.medio)
}

@Composable
fun AroFaixas(c: Contexto) {
    val cara = LocalCara.current
    val v = VisorFaixas(c)
    val fSh = animar(parte(v.superaq, v.fimSuperaq), "sh"); val fSc = animar(parte(v.subresfr, v.fimSubresfr), "sc")
    Desenho {
        fun lado(onde: (Float) -> Float, f: Float, min: Double, max: Double, fim: Double, faixa: Faixa) {
            arco(R, onde(0f), onde(1f), ESP, Color(0xFF1A232C))
            arco(R, onde(parte(min, fim)), onde(parte(max, fim)), ESP, zonaBoa, redondo = false)
            if (faixa != Faixa.SemLeitura) {
                drawCircle(Color.White, 15f, ponto(R, onde(f)))
                drawCircle(if (faixa == Faixa.Na) cara.ok else cara.aviso, 8f, ponto(R, onde(f)))
            }
        }
        lado(::aB, fSh, v.shMin, v.shMax, v.fimSuperaq, v.faixaSuperaq)
        lado(::aA, fSc, v.scMin, v.scMax, v.fimSubresfr, v.faixaSubresfr)
    }
    Txt(c.topo, 240f, 72f, 27f, if (c.demo) cara.aviso else cara.apagado, cara.medio)
    Txt("Superaquecimento", 240f, 128f, 30f, cara.baixa)
    Txt(v.textoSuperaq, 240f, 212f, 96f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta, unidade = "K", tamUnidade = 38f, corUnidade = cara.apagado)
    Txt("Sub-resfriamento", 240f, 274f, 30f, cara.alta)
    Txt(v.textoSubresfr, 240f, 358f, 96f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta, unidade = "K", tamUnidade = 38f, corUnidade = cara.apagado)
    Txt(v.frase, 240f, 402f, 28f, if (v.bom) cara.ok else cara.aviso, max = 240f)
}

private fun DrawScope.arcoUnico(f: Float?, cor: Brush, trilho: Color, zonaDe: Float, zonaAte: Float) {
    arco(R, aU(0f), aU(1f), ESP, trilho)
    if (zonaAte > zonaDe) arco(R, aU(zonaDe), aU(zonaAte), ESP, zonaBoa)
    if (f != null) { arco(R, aU(0f), aU(f), ESP, cor); drawCircle(Color.White, 8f, ponto(R, aU(f))) }
}

@Composable
fun AroTeste(c: Contexto, v: VisorTeste) {
    val cara = LocalCara.current
    if (v.vacuo) {
        val micron = c.monitor.vacuo.micron()
        val f = animar(parteVacuo(micron), "vacuo")
        val meta = parteVacuo(c.monitor.vacuo.meta)
        Desenho { arcoUnico(f.takeIf { micron != null }, degrVacuo, Color(0xFF2E2508), meta, 1f) }
    } else {
        val queda = parteQueda(c)
        val f = animar(queda ?: 0f, "queda")
        val cor = Brush.linearGradient(listOf(cara.nivel(v.nivel), cara.nivel(v.nivel)))
        Desenho { arcoUnico(f.takeIf { queda != null }, cor, trilhoAlta, 0f, 0.5f) }
    }
    Txt(v.titulo, 240f, 96f, 30f, if (v.vacuo) cara.servico else cara.nivel(v.nivel))
    Txt(v.numero, 240f, if (',' in v.numero) 226f else 232f, if (',' in v.numero) 134f else 148f, max = 370f)
    Txt(v.unidade, 240f, 272f, 30f, cara.apagado, cara.medio)
    Txt(v.linha, 240f, 322f, 34f, cara.nivel(v.nivel), max = 330f)
    Botao("", 240f, 377f, 176f, 62f, cara.servico, Color(0xFF1A1400), 38f, v.alternar)
    Desenho { pausaOuPlay(v.rodando, 187f, 377f, 26f, Color(0xFF1A1400)) }
    Txt(v.tempo, 262f, 389f, 38f, Color(0xFF1A1400), max = 112f, relogio = true)
    if (v.podeZerar) { Txt("Zerar", 240f, 444f, 28f, cara.apagado); Toque(150f, 412f, 180f, 60f, v.zerar) }
}

@Composable
fun AroAlicate(v: VisorAlicate) {
    val cara = LocalCara.current
    val parado = v.situacao == SituacaoVisor.Parado
    val cor = when { parado -> cara.apagado; v.situacao == SituacaoVisor.AcimaDaEscala -> cara.perigo; v.guardado -> cara.aviso; else -> corGrandeza(v.grandeza) }
    val f = animar(if (v.situacao == SituacaoVisor.AcimaDaEscala) 1f else v.fracao ?: 0f, "alicate")
    Desenho {
        arco(R, aU(0f), aU(1f), ESP, Color(0xFF1A232C))
        v.fracaoMax?.let { if (it > f) arco(R, aU(f), aU(it), ESP, cor.copy(alpha = 0.4f), redondo = false) }
        if (f > 0.002f) arco(R, aU(0f), aU(f), ESP, cor)
        v.fracaoMax?.let { risco(aU(it), 208f, 238f, 5f, Color.White) }
    }
    Txt(v.origem ?: "", 240f, 78f, 24f, cara.apagado, cara.medio)
    Txt(v.funcao, 240f, 122f, 32f, cor, max = 330f)
    Txt(v.texto, 240f, 246f, 136f, if (parado) cara.apagado else cara.tinta, max = 384f, unidade = v.unidade, tamUnidade = 52f, corUnidade = cor)
    MinMax(v, 312f, 36f, 150f, 330f, cor)
    Selos(v, 378f, 32f)
}

@Composable
fun AroAlarme(c: Contexto, fechar: () -> Unit) {
    val cara = LocalCara.current
    val limite = c.monitor.ajustes.limiteHpMax
    val f = parte(limite, fundoDeEscala(c.m?.pAlta, DEGRAUS_ALTA))
    Desenho {
        arco(R, aB(0f), aB(1f), ESP, trilhoBaixa)
        arco(R, aA(0f), aA(1f), ESP, cara.perigo)
        risco(aA(f), 206f, 240f, 6f, Color.White)
    }
    Txt("Alta acima do limite", 240f, 100f, 34f, cara.alta, max = 330f)
    Txt(textoPressao(c.m?.pAlta), 240f, 246f, 164f, max = 370f)
    Txt("psi", 240f, 288f, 32f, cara.apagado, cara.medio)
    Txt("Limite ${textoLimite(limite)}", 240f, 330f, 32f, cara.tinta, cara.medio)
    Botao("Fechar", 240f, 381f, 160f, 58f, Color(0xFF2A3540), Color.White, 32f, fechar)
}
