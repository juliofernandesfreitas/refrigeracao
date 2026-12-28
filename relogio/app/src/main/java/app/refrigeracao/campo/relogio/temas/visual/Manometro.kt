package app.refrigeracao.campo.relogio.temas.visual

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import app.refrigeracao.campo.relogio.monitor.EstadoTeste
import app.refrigeracao.campo.relogio.monitor.Nivel
import app.refrigeracao.campo.relogio.temas.Contexto
import app.refrigeracao.campo.relogio.temas.comum.F
import app.refrigeracao.campo.relogio.temas.comum.Selo
import app.refrigeracao.campo.relogio.temas.comum.SituacaoVisor
import app.refrigeracao.campo.relogio.temas.comum.VisorAlicate
import app.refrigeracao.campo.relogio.temas.comum.animar
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/*
 * Manômetro: mostrador claro de ponteiros, como o do conjunto de latão. Fundo claro para ler no sol; os dois
 * ponteiros na mesma escala e, por dentro, a temperatura do fluido em verde.
 */

private fun aM(f: Float) = 225f + f * 270f
private val verdeZona = Color(0xFF1FA566)

@Composable
fun FundoManometro(cor: Color? = null) {
    val cara = LocalCara.current
    val fundo = Brush.radialGradient(0f to Color.White, 0.86f to Color(0xFFF1F4F3), 1f to Color(0xFFC5CCCB), center = Offset(MEIO, MEIO), radius = 240f)
    val clara = cara.clara
    Desenho { if (cor != null) drawCircle(cor, 240f, Offset(MEIO, MEIO)) else if (clara) drawCircle(fundo, 240f, Offset(MEIO, MEIO)) }
}

private fun DrawScope.ponteiro(graus: Float, cor: Color, comprimento: Float = 176f, sombra: Boolean = true) {
    val p = Path().apply {
        moveTo(234f, 268f); lineTo(237f, MEIO - comprimento); lineTo(243f, MEIO - comprimento); lineTo(246f, 268f); close()
    }
    val centro = Offset(MEIO, MEIO)
    // Sombra macia sem desfoque: três cópias claras, uma mais larga que a outra.
    if (sombra) translate(0f, 3f) { rotate(graus, centro) { for (w in 1..3) drawPath(p, Color.Black.copy(alpha = 0.07f), style = Stroke(w * 2.5f)); drawPath(p, Color.Black.copy(alpha = 0.18f)) } }
    rotate(graus, centro) { drawPath(p, cor) }
}

/** Nas pontas da escala o ponteiro cairia em cima dos números: fica só o começo dele e a ponta, junto da escala. */
private fun DrawScope.ponteiroNaEscala(f: Float, cor: Color, comprimento: Float = 176f) {
    if (f in 0.12f..0.88f) ponteiro(aM(f), cor, comprimento)
    else { ponteiro(aM(f), cor, 40f); risco(aM(f), 198f, 236f, 9f, cor) }
}

private fun DrawScope.cubo(cor: Color, meio: Color) { drawCircle(cor, 17f, Offset(MEIO, MEIO)); drawCircle(meio, 6f, Offset(MEIO, MEIO)) }

/** Riscos de 0 a [divisoes]×[partes], com um maior a cada [partes]. */
private fun DrawScope.riscos(divisoes: Int, partes: Int, cor: Color) {
    val n = divisoes * partes
    for (k in 0..n) {
        val maior = k % partes == 0
        risco(aM(k / n.toFloat()), if (maior) 204f else 216f, 234f, if (maior) 5f else 2f, cor)
    }
}

/** Distância do centro para o número da escala não encostar no risco: na horizontal ele é mais comprido. */
private fun raioNumero(f: Float, texto: String): Float {
    val a = aM(f) * PI.toFloat() / 180f
    val meiaLargura = minOf(texto.length, 4) * 9f
    return 196f - (kotlin.math.abs(sin(a)) * meiaLargura + kotlin.math.abs(cos(a)) * 11f)
}

@Composable
private fun NumerosEscala(divisoes: List<Pair<Float, String>>, cor: Color, tam: Float = 28f) {
    divisoes.forEach { (f, texto) -> val o = ponto(raioNumero(f, texto), aM(f)); Txt(texto, o.x, o.y + tam * 0.36f, tam, cor) }
}

private class EscalaPsi(val max: Double) {
    val divisoes = if (max == 2000.0) 4 else 5
    val partes = 5
    val numeros = (0..divisoes).map { it / divisoes.toFloat() to (max / divisoes * it).roundToInt().toString() }
}

@Composable
fun ManometroPainel(c: Contexto) {
    val cara = LocalCara.current
    val m = c.m
    val e = EscalaPsi(fundoDeEscala(listOfNotNull(m?.pBaixa, m?.pAlta).maxOrNull(), DEGRAUS_JUNTOS))
    val fB = animar(parte(m?.pBaixa, e.max), "baixa"); val fA = animar(parte(m?.pAlta, e.max), "alta")
    val limite = parte(c.monitor.ajustes.limiteHpMax, e.max)
    val marcas = marcasSaturacao(m?.fluido, e.max)
    FundoManometro()
    Desenho {
        if (limite < 1f) arco(225f, aM(limite), aM(1f), 18f, cara.alta, redondo = false)
        riscos(e.divisoes, e.partes, cara.tinta)
        if (marcas.isNotEmpty()) {
            arco(132f, aM(parte(marcas.first().second, e.max)), aM(parte(marcas.last().second, e.max)), 2f, cara.ok, redondo = false)
            marcas.forEach { (_, p) -> risco(aM(parte(p, e.max)), 122f, 132f, 3f, cara.ok) }
        }
    }
    NumerosEscala(e.numeros, cara.tinta)
    marcas.forEach { (t, p) -> val o = ponto(106f, aM(parte(p, e.max))); Txt(t.toString().replace('-', '−'), o.x, o.y + 7f, 19f, cara.ok) }
    Desenho {
        if (m?.pBaixa != null) ponteiroNaEscala(fB, cara.baixa)
        if (m?.pAlta != null) ponteiroNaEscala(fA, cara.alta)
        cubo(cara.tinta, Color(0xFFC9CFD2))
    }
    val v = VisorFaixas(c)
    Txt(c.pressao(m?.pBaixa), 178f, 336f, 54f, cara.baixa, max = 116f); Txt(c.pressao(m?.pAlta), 302f, 336f, 54f, cara.alta, max = 116f)
    Txt("SA ${v.textoSuperaq}", 187f, 392f, 24f, if (foraDaFaixa(v.faixaSuperaq)) cara.aviso else cara.tinta, max = 92f)
    Txt("SR ${v.textoSubresfr}", 289f, 392f, 24f, if (foraDaFaixa(v.faixaSubresfr)) cara.aviso else cara.tinta, max = 92f)
    Txt(if (c.demo) c.topo else c.fluido, 240f, 434f, 24f, if (c.demo) cara.aviso else cara.ok, max = 180f)
}

/** Mostrador pequeno com centro em [cx], 222: faixa boa em verde e o ponteiro. */
private fun DrawScope.pequeno(cx: Float, f: Float?, de: Float, ate: Float, fim: Double, cor: Color, tinta: Color, zona: Color) {
    fun a(p: Float) = -120f + p * 240f
    fun arcoEm(r: Float, x: Float, y: Float, w: Float, k: Color) =
        drawArc(k, x - 90f, y - x, false, Offset(cx - r, 222f - r), Size(2 * r, 2 * r), style = Stroke(w))
    arcoEm(98f, -120f, 120f, 3f, tinta)
    arcoEm(90f, a(de), a(ate), 14f, zona)
    var k = 0.0
    while (k <= fim + 0.01) {
        val g = a((k / fim).toFloat()) * PI.toFloat() / 180f
        drawLine(tinta, Offset(cx + 82f * sin(g), 222f - 82f * cos(g)), Offset(cx + 98f * sin(g), 222f - 98f * cos(g)), 4f)
        k += 5.0
    }
    val o = Offset(cx, 222f)
    if (f != null) rotate(a(f), o) {
        drawPath(Path().apply { moveTo(cx - 5, 236f); lineTo(cx - 2, 134f); lineTo(cx + 2, 134f); lineTo(cx + 5, 236f); close() }, cor)
    }
    drawCircle(tinta, 10f, o)
}

@Composable
fun ManometroFaixas(c: Contexto) {
    val cara = LocalCara.current
    val v = VisorFaixas(c)
    val fSh = animar(parte(v.superaq, v.fimSuperaq), "sh"); val fSc = animar(parte(v.subresfr, v.fimSubresfr), "sc")
    FundoManometro()
    Desenho {
        pequeno(132f, fSh.takeIf { v.superaq != null }, parte(v.shMin, v.fimSuperaq), parte(v.shMax, v.fimSuperaq), v.fimSuperaq, cara.baixa, cara.tinta, verdeZona)
        pequeno(348f, fSc.takeIf { v.subresfr != null }, parte(v.scMin, v.fimSubresfr), parte(v.scMax, v.fimSubresfr), v.fimSubresfr, cara.alta, cara.tinta, verdeZona)
    }
    Txt(v.frase, 240f, 78f, 30f, if (v.bom) cara.ok else cara.aviso, max = 300f)
    Txt(v.textoSuperaq, 132f, 318f, 64f, cara.baixa, max = 180f); Txt(v.textoSubresfr, 348f, 318f, 64f, cara.alta, max = 180f)
    Txt("Superaq.", 150f, 354f, 25f); Txt("Sub-resfr.", 330f, 354f, 25f)
    Txt("em K", 240f, 404f, 24f, peso = cara.medio)
}

/** Escala do vácuo: 100 a 10 mil mícrons, cada década com metade do mostrador. */
private val riscosVacuo = (1..9).map { it * 100.0 } + (1..10).map { it * 1000.0 }
private val numerosVacuo = listOf(100.0 to "100", 500.0 to "500", 1000.0 to "1000", 5000.0 to "5000", 10_000.0 to "10 mil")

@Composable
fun ManometroTeste(c: Contexto, v: VisorTeste) {
    val cara = LocalCara.current
    FundoManometro()
    if (v.vacuo) {
        val micron = c.monitor.vacuo.micron()
        val f = animar(1f - parteVacuo(micron), "vacuo")
        val meta = 1f - parteVacuo(c.monitor.vacuo.meta)
        Desenho {
            arco(225f, aM(0f), aM(meta), 18f, verdeZona, redondo = false)
            riscosVacuo.forEach { x -> val maior = numerosVacuo.any { it.first == x }; risco(aM(1f - parteVacuo(x)), if (maior) 204f else 216f, 234f, if (maior) 5f else 2f, cara.tinta) }
        }
        NumerosEscala(numerosVacuo.map { (x, t) -> 1f - parteVacuo(x) to t }, cara.tinta, 25f)
        Desenho { if (micron != null) ponteiroNaEscala(f, cara.tinta, 170f); cubo(cara.tinta, Color(0xFFC9CFD2)) }
    } else {
        // Zero em cima: para a esquerda é queda. Passou do vermelho, reprovou.
        val t = c.monitor.estanqueidade
        val d = t.delta().takeIf { v.estado != EstadoTeste.Pronto }
        val f = animar(d?.let { (0.5 + it / (4 * t.limite)).toFloat() } ?: 0.5f, "queda")
        Desenho {
            arco(225f, aM(0f), aM(0.25f), 18f, cara.alta, redondo = false)
            arco(225f, aM(0.25f), aM(0.75f), 18f, verdeZona, redondo = false)
            riscos(4, 5, cara.tinta)
        }
        NumerosEscala((0..4).map { k -> val x = (k - 2) * t.limite; k / 4f to (if (x > 0) "+" else "") + textoLimite(x).replace('-', '−') }, cara.tinta, 26f)
        if (v.estado != EstadoTeste.Pronto) {
            Txt(c.pressao(t.p0), 128f, 238f, 26f); Txt("início", 128f, 262f, 20f, cara.apagado, cara.medio)
            Txt(c.pressao(t.atual()), 352f, 238f, 26f); Txt("agora", 352f, 262f, 20f, cara.apagado, cara.medio)
        }
        Desenho { ponteiroNaEscala(f, if (v.nivel == Nivel.Perigo) cara.alta else cara.tinta, 170f); cubo(cara.tinta, Color(0xFFC9CFD2)) }
    }
    Txt(v.numero, 240f, 336f, 72f, if (v.nivel == Nivel.Perigo) cara.alta else cara.tinta, max = 200f, unidade = if (v.vacuo) "" else "psi", tamUnidade = 26f)
    val recado = v.linha.startsWith("Meta ")
    Txt(if (v.vacuo && recado) v.unidade else v.linha, 240f, 370f, 24f, if (v.vacuo && recado) cara.tinta else cara.nivel(v.nivel), if (v.vacuo && recado) cara.medio else cara.forte, max = 220f)
    val y = if (v.podeZerar) 408f else 418f
    Desenho { pausaOuPlay(v.rodando, 172f, y - 12f, 24f, cara.tinta) }
    Txt(v.tempo, 252f, y, 34f, max = 120f, relogio = true)
    Toque(120f, 290f, 240f, y - 278f, v.alternar)
    if (v.podeZerar) { Txt("Zerar", 240f, 444f, 24f, cara.apagado); Toque(150f, 420f, 180f, 56f, v.zerar) }
}

@Composable
fun ManometroAlicate(v: VisorAlicate) {
    val cara = LocalCara.current
    val parado = v.situacao == SituacaoVisor.Parado
    val acima = v.situacao == SituacaoVisor.AcimaDaEscala
    val f = animar(if (acima) 1f else v.fracao ?: 0f, "alicate")
    FundoManometro()
    Desenho {
        if (acima) arco(225f, aM(0.9f), aM(1f), 18f, cara.alta, redondo = false)
        riscos(5, 5, if (parado) cara.apagado else cara.tinta)
    }
    v.origem?.let { Txt(it, 240f, 160f, 20f, cara.apagado, cara.medio, max = 220f) }
    v.escala?.let { max -> NumerosEscala((0..5).map { k -> k / 5f to textoEscala(max / 5 * k) }, cara.tinta) }
    Desenho {
        v.fracaoMax?.let { risco(aM(it), 190f, 234f, 6f, cara.alta) }
        if (!parado && (acima || v.fracao != null)) ponteiroNaEscala(f, cara.tinta, 170f)
        cubo(cara.tinta, Color(0xFFC9CFD2))
    }
    Txt(v.texto, 240f, 336f, 66f, if (acima) cara.alta else cara.tinta, max = 216f, unidade = v.unidade, tamUnidade = 34f)
    if (v.mensagem != null) Txt(v.mensagem, 240f, 374f, 24f, cara.aviso, max = 190f)
    else if (v.min != null && v.max != null) Txt("${v.min} a ${v.max}", 240f, 374f, 24f, cara.apagado, cara.medio, max = 152f)
    Txt(v.funcao, 240f, 408f, 23f, max = 200f)
    val selos = v.selos.filter { it != Selo.Auto }
    Txt(selos.joinToString("  ") { it.texto }, 240f, 440f, 22f, cara.aviso, max = 200f)
}

@Composable
fun ManometroAlarme(c: Contexto, fechar: () -> Unit) {
    val cara = LocalCara.current
    val limite = c.monitor.ajustes.limiteHpMax
    val e = EscalaPsi(fundoDeEscala(c.m?.pAlta, DEGRAUS_JUNTOS))
    val f = parte(c.m?.pAlta, e.max)
    val b = Color.White; val vermelho = Caras.manometro.alta
    FundoManometro(vermelho)
    Desenho {
        arco(225f, aM(parte(limite, e.max)), aM(1f), 18f, b, redondo = false)
        riscos(e.divisoes, e.partes, b)
    }
    NumerosEscala(e.numeros, b)
    Desenho { ponteiro(aM(f), b); drawCircle(b, 17f, Offset(MEIO, MEIO)) }
    Txt(c.pressao(c.m?.pAlta), 240f, 356f, 76f, b, max = 230f)
    Txt("Limite ${textoLimite(limite)}", 240f, 394f, 24f, b)
    Txt("Fechar", 240f, 436f, 26f, b)
    Toque(110f, 396f, 260f, 84f, fechar)
}
