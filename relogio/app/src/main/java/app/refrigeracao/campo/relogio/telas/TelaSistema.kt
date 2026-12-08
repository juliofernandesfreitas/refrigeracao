package app.refrigeracao.campo.relogio.telas

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.atualizacao.Atualizador
import app.refrigeracao.campo.relogio.tema.BotaoHud
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.Divisoria
import app.refrigeracao.campo.relogio.tema.Espaco
import app.refrigeracao.campo.relogio.tema.LuzLigacao
import app.refrigeracao.campo.relogio.tema.Mono
import app.refrigeracao.campo.relogio.tema.Rotulo
import app.refrigeracao.campo.relogio.tema.TamanhoBotao
import app.refrigeracao.campo.relogio.tema.TelaHud
import app.refrigeracao.campo.relogio.tema.Texto
import app.refrigeracao.campo.relogio.tema.Tom
import app.refrigeracao.campo.relogio.tema.cw

/** Sistema (amostra): ligação com o celular, versão, atualização e as cores do tema. */
@Composable
fun TelaSistema(hora: String, ligado: Boolean, demo: Boolean, aoAbrirAtualizacao: () -> Unit) {
    val atualizacao by Atualizador.estado.collectAsState()

    TelaHud("Sistema", hora, ligado, demo, "Tema HUD Ciano") {
        Column(Modifier.width(64f.cw)) {
            Divisoria()
            Row(
                Modifier.padding(horizontal = 2f.cw, vertical = 1.5f.cw),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(1.6f.cw),
            ) {
                LuzLigacao(ligado, 2f)
                Column(Modifier.weight(1f)) {
                    Rotulo("Celular")
                    Texto(
                        when {
                            ligado -> "Recebendo"
                            demo -> "Aguardando"
                            else -> "Sem sinal"
                        },
                        2.8f, fonte = Mono, cor = if (ligado) Cores.vacuo else Cores.alerta,
                    )
                }
                Texto(BuildConfig.VERSION_NAME, 2.4f, cor = Cores.textoApagado, fonte = Mono)
            }
            Divisoria()
        }
        Espaco(2.4f)
        Row(horizontalArrangement = Arrangement.spacedBy(3f.cw)) {
            Amostra("LP", Cores.baixa)
            Amostra("HP", Cores.alta)
            Amostra("VÁC", Cores.vacuo)
            Amostra("ALR", Cores.alerta)
        }
        Espaco(2.4f)
        when (val a = atualizacao) {
            is Atualizador.Estado.Pronta ->
                BotaoHud("Atualizar p/ ${a.versaoNome}", aoAbrirAtualizacao, tom = Tom.Vacuo, tamanho = TamanhoBotao.Pequeno, simbolo = "↓")
            Atualizador.Estado.Recebendo -> Texto("Recebendo atualização…", 2.6f, cor = Cores.baixa)
            Atualizador.Estado.Instalando -> Texto("Instalando…", 2.6f, cor = Cores.baixa)
            is Atualizador.Estado.Erro ->
                BotaoHud("Atualização falhou", aoAbrirAtualizacao, tom = Tom.Alerta, tamanho = TamanhoBotao.Pequeno)
            Atualizador.Estado.Nenhuma ->
                BotaoHud("Atualização", aoAbrirAtualizacao, tamanho = TamanhoBotao.Pequeno)
        }
    }
}

@Composable
private fun Amostra(nome: String, cor: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(3.2f.cw).background(cor, CircleShape))
        Texto(nome, 2.1f, Modifier.padding(top = 0.8f.cw), cor = Cores.textoApagado, fonte = Mono, espacamentoEm = 0.1f)
    }
}
