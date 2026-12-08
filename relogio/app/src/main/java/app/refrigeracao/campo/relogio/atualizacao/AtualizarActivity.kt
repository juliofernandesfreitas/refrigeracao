package app.refrigeracao.campo.relogio.atualizacao

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import app.refrigeracao.campo.relogio.BuildConfig
import app.refrigeracao.campo.relogio.tema.BotaoHud
import app.refrigeracao.campo.relogio.tema.Cores
import app.refrigeracao.campo.relogio.tema.Espaco
import app.refrigeracao.campo.relogio.tema.MolduraHud
import app.refrigeracao.campo.relogio.tema.Mono
import app.refrigeracao.campo.relogio.tema.Rotulo
import app.refrigeracao.campo.relogio.tema.TamanhoBotao
import app.refrigeracao.campo.relogio.tema.TemaRelogio
import app.refrigeracao.campo.relogio.tema.Texto
import app.refrigeracao.campo.relogio.tema.Tom
import app.refrigeracao.campo.relogio.tema.cw

/** Tela "Atualizar?" aberta pelo aviso. */
class AtualizarActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Atualizador.conferir(this)
        setContent { TemaRelogio { TelaAtualizar(aoFechar = { finish() }) } }
    }

    override fun onResume() {
        super.onResume()
        // Voltando da tela de permissão do sistema: confere de novo.
        Atualizador.conferir(this)
    }

    @Composable
    private fun TelaAtualizar(aoFechar: () -> Unit) {
        val estado by Atualizador.estado.collectAsState()
        var semTela by remember { mutableStateOf(false) }

        Box(Modifier.fillMaxSize().background(Cores.tela), contentAlignment = Alignment.Center) {
            MolduraHud()
            Column(
                Modifier.width(70f.cw),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Rotulo("Atualização")
                Espaco(2f)
                when (val e = estado) {
                    is Atualizador.Estado.Pronta -> {
                        Texto("Versão ${e.versaoNome}", 5f, peso = FontWeight.Medium, cor = Cores.vacuo)
                        Espaco(1f)
                        Texto("instalada: ${BuildConfig.VERSION_NAME}", 2.6f, cor = Cores.textoApagado, fonte = Mono)
                        Espaco(4f)
                        if (!Instalador.liberado(this@AtualizarActivity)) {
                            Texto("Falta liberar a instalação", 3f, cor = Cores.alerta)
                            Espaco(2f)
                            if (semTela) {
                                Texto("Pelo PC ou pela depuração", 2.5f, cor = Cores.textoApagado)
                                Texto("do celular (uma vez só)", 2.5f, cor = Cores.textoApagado)
                            } else {
                                BotaoHud("Liberar", { semTela = !Instalador.abrirLiberacao(this@AtualizarActivity) }, tom = Tom.Alerta)
                            }
                        } else {
                            Row(horizontalArrangement = Arrangement.spacedBy(1.6f.cw)) {
                                BotaoHud("Atualizar", { Instalador.instalar(this@AtualizarActivity) }, tom = Tom.Vacuo, simbolo = "↓")
                                BotaoHud("Depois", aoFechar)
                            }
                        }
                    }
                    is Atualizador.Estado.Instalando -> Texto("Instalando…", 4f, cor = Cores.baixa)
                    is Atualizador.Estado.Recebendo -> Texto("Recebendo atualização…", 3.4f, cor = Cores.baixa)
                    is Atualizador.Estado.Erro -> {
                        Texto("Não atualizou", 4f, cor = Cores.alta)
                        Espaco(1.5f)
                        Texto(e.mensagem, 2.4f, cor = Cores.textoApagado, modifier = Modifier.padding(horizontal = 2f.cw), maxLinhas = 3)
                        Espaco(3f)
                        BotaoHud("Fechar", aoFechar, tamanho = TamanhoBotao.Pequeno)
                    }
                    Atualizador.Estado.Nenhuma -> {
                        Texto("Tudo em dia", 4.2f, cor = Cores.vacuo)
                        Espaco(1f)
                        Texto("versão ${BuildConfig.VERSION_NAME}", 2.6f, cor = Cores.textoApagado, fonte = Mono)
                        Espaco(3f)
                        BotaoHud("Procurar", { BuscaInternet.procurar(this@AtualizarActivity, forcar = true) }, tamanho = TamanhoBotao.Pequeno)
                        Espaco(1.5f)
                        BotaoHud("Fechar", aoFechar, tamanho = TamanhoBotao.Pequeno)
                    }
                }
            }
        }
    }
}
