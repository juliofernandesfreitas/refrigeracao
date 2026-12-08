package app.refrigeracao.campo.relogio.telas

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import app.refrigeracao.campo.relogio.dados.Formato
import app.refrigeracao.campo.relogio.dados.Leituras
import app.refrigeracao.campo.relogio.tema.BotaoHud
import app.refrigeracao.campo.relogio.tema.CodigoCanal
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.Divisoria
import app.refrigeracao.campo.relogio.tema.Espaco
import app.refrigeracao.campo.relogio.tema.Mono
import app.refrigeracao.campo.relogio.tema.Numero
import app.refrigeracao.campo.relogio.tema.Rotulo
import app.refrigeracao.campo.relogio.tema.TamanhoBotao
import app.refrigeracao.campo.relogio.tema.TelaHud
import app.refrigeracao.campo.relogio.tema.Texto
import app.refrigeracao.campo.relogio.tema.Tom
import app.refrigeracao.campo.relogio.tema.TracoVertical
import app.refrigeracao.campo.relogio.tema.Unidade
import app.refrigeracao.campo.relogio.tema.cw

/**
 * Amostra da tela Manifold (layout do protótipo): baixa e alta grandes, cronômetro de monitoramento.
 * O gráfico das pressões entra na etapa das telas.
 */
@Composable
fun TelaManifold(leituras: Leituras, hora: String, ligado: Boolean, demo: Boolean, agora: Long) {
    val m = leituras.manifold
    val detalhe = listOfNotNull(m?.nome, m?.fluido, "psi").joinToString(" · ")

    // Cronômetro de monitoramento (local do relógio).
    var inicio by rememberSaveable { mutableLongStateOf(0L) }
    var acumulado by rememberSaveable { mutableLongStateOf(0L) }
    var rodando by rememberSaveable { mutableStateOf(false) }
    val segundos = (acumulado + if (rodando) agora - inicio else 0L) / 1000

    TelaHud("Manifold", hora, ligado, demo, detalhe, semSinal = !demo && !ligado) {
        Row(Modifier.width(70f.cw).height(21f.cw), verticalAlignment = Alignment.CenterVertically) {
            CelulaPressao("LP · baixa", Formato.pressao(m?.pBaixa), Cores.baixa, Modifier.weight(1f))
            Column(
                Modifier.width(4f.cw).height(13f.cw),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                TracoVertical(Modifier.weight(1f))
                Texto("Δ", 2.2f, Modifier.padding(vertical = 0.6f.cw), cor = Cores.textoApagado, fonte = Mono)
                TracoVertical(Modifier.weight(1f))
            }
            CelulaPressao("HP · alta", Formato.pressao(m?.pAlta), Cores.alta, Modifier.weight(1f))
        }
        Espaco(1.5f)
        Row(Modifier.width(62f.cw), horizontalArrangement = Arrangement.SpaceEvenly) {
            ParValor("SA", Formato.temperatura(m?.superaquecimento), "K", Cores.baixa)
            ParValor("SR", Formato.temperatura(m?.subresfriamento), "K", Cores.alta)
        }
        Espaco(1.5f)
        Column(Modifier.width(58f.cw)) {
            Divisoria()
            Row(
                Modifier.padding(vertical = 0.7f.cw),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Rotulo("Monitoramento", Modifier.weight(1f))
                Numero(Formato.cronometro(segundos), 5.1f, Cores.texto, espacamentoEm = -0.05f)
            }
        }
        Espaco(0.6f)
        Row(horizontalArrangement = Arrangement.spacedBy(1.6f.cw), verticalAlignment = Alignment.CenterVertically) {
            BotaoHud(
                if (rodando) "Pausar" else "Iniciar",
                {
                    if (rodando) { acumulado += System.currentTimeMillis() - inicio; rodando = false }
                    else { inicio = System.currentTimeMillis(); rodando = true }
                },
                Modifier.width(23f.cw),
                tom = if (rodando) Tom.Alerta else Tom.Vacuo,
                simbolo = if (rodando) "❚❚" else "▶",
                tamanho = TamanhoBotao.Pequeno,
            )
            BotaoHud(
                "Zerar",
                { acumulado = 0L; inicio = System.currentTimeMillis() },
                simbolo = "↺",
                tamanho = TamanhoBotao.Pequeno,
            )
        }
    }
}

@Composable
private fun CelulaPressao(codigo: String, valor: String, cor: Color, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        CodigoCanal(codigo, cor)
        Numero(valor, 13.5f, cor, Modifier.padding(top = 0.5f.cw))
        Unidade("psi")
    }
}

@Composable
private fun ParValor(rotulo: String, valor: String, unidade: String, cor: Color) {
    Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(1f.cw)) {
        Texto(rotulo, 2.4f, cor = Cores.textoApagado, fonte = Mono, espacamentoEm = 0.1f)
        Numero(valor, 4.6f, cor, espacamentoEm = -0.04f)
        Unidade(unidade)
    }
}

