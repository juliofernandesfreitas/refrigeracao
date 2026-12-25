# Alicate amperímetro OWON CMS061 pelo Bluetooth

## Objetivo

O técnico quer fazer pelo app tudo o que hoje faz no iMeter (o app do fabricante): ver a leitura, comandar o alicate,
gravar, ver em gráfico e tabela, salvar e reabrir. O ganho além do iMeter (leitura nossa do pedido): a corrente entra
sozinha no Diagnóstico, em vez de digitada.

**Fora do escopo:** forma de onda do osciloscópio (o alicate não a transmite, segundo a pesquisa abaixo) e outros
modelos de alicate.

**Seria um fracasso:** mandar para o Diagnóstico um número que não é a corrente AC do momento.

## Caminhos considerados

1. **Terceiro instrumento integrado, em duas etapas (escolhido pelo técnico).** Confirma a comunicação no aparelho real
   antes de montar gráfico, gravação e alarme em cima. Contra: o conjunto completo só chega na segunda atualização.
2. Tudo de uma vez: um erro de protocolo afetaria todas as partes juntas.
3. Tela isolada, cópia do iMeter: mais simples, mas sem Diagnóstico nem gravação junto com as pressões.

## O que se sabe do aparelho

Fonte: especificação pública do projeto dmm-tools (docs/research/owon), testada por eles num UNI-T UT217A, que se
identifica com o mesmo código do CMS061 (61). Nada foi testado ainda no nosso aparelho. O projeto é GPL-3.0: usar só os
fatos do protocolo e escrever código próprio.

- Anuncia "BDM" (o nome pode ser trocado; aceitar também "CMS061"). Serviço FFF0. FFF2: leitura, byte 0 = 61.
  FFF3: teclas (escrita com resposta). FFF4: leituras (notificação), sem comando de início.
- Quadro de 15 bytes, ~5 por segundo, sem cabeçalho nem CRC: cinco palavras de 24 bits, little-endian.
  - Palavra 1 (função): bits 0-2 casas decimais (0 a 4; 6 = UL, 7 = OL), 3-5 prefixo, 6-10 função, 12 = há visor secundário.
  - Palavra 2 (leitura): bits 0-18 módulo, 20-22 situação (0 número, 1 OL, 2 UL, 3 HI, 4 LO, outros = sem leitura), 23 sinal.
  - Palavras 3 e 4: função e leitura do visor secundário, no mesmo formato.
  - Palavra 5 (estado): 0 HOLD, 1 REL, 2 AUTO, 3 bateria fraca, 4 MIN, 5 MAX, 16 borne errado, 17 Inrush, 18 osciloscópio.
  - Quadro com o byte 14 = 0xFF é ignorado.
- Funções: 0 V DC, 1 V AC, 2 A DC, 3 A AC, 4 Ω, 5 capacitância, 6 Hz, 7 duty, 10 diodo, 11 continuidade, 13 NCV, 14/15 osciloscópio.
- Teclas `[código, 01]`: 1 Select, 2 Range, 3 Hold, 4 Rel, 5 Hz/Duty, 6 Max/Min, 0x0D Inrush. Luz: `[09, 01]`, não confirmada.
- F1 a F4, setas, Tab e osciloscópio não têm código conhecido. Select passa para a próxima função do bloco atual:
  AC/DC em corrente; no bloco da capacitância chega à frequência (conferido no aparelho). Hz/Duty só age em Frequência.
  No alicate, F1 corrente, F2 tensão, F3 resistência, F4 capacitância; F3 e F4 repetidas também passam para a próxima função (registro do aparelho).
  Ordem no aparelho: A DC, A AC | V DC, V AC, mV DC, mV AC | Ω, continuidade, diodo | capacitância, Hz, NCV. O app aperta Select até
  chegar na função tocada, conferindo cada leitura. Trocar de função tira do MANUAL e volta para AUTO (conferido na corrente): é o que o
  botão Auto faz, dando a volta no bloco. Na tela, F1 a F4 são fichas: tocar numa só abre as funções dela. Função de outro bloco: o app pede para apertar a tecla F
  no alicate, percebe a mudança pela leitura e segue com Select. Ao entrar em V, espera 1,5 s antes de decidir passar pelos mV, porque
  a primeira leitura pode ainda ser zero. Select só anda para a frente (V AC para V DC passa por mV DC e mV AC, uns 1,5 s no aparelho): durante a troca a tela mostra
  só o destino piscando e o visor sem número. mV AC, continuidade, diodo e NCV não mostram AUTO. FFF4 não traz sinal de tecla. Há também FFF5 (só leitura) e o serviço AE00
  (escreve AE01, avisa AE02), que parece ser do fabricante do chip: não escrever nele.
- Prefixo: 1 = n, 2 = µ, 3 = m, 4 = nenhum, 5 = k, 6 = M (0 e 7 não confirmados: sem leitura).

## Etapa 1

- **Conexão** igual à do testo 552: acha, conecta, guarda o endereço, reconecta sozinho após queda, vigia a falta de
  leitura. O aviso de erro lembra de fechar o iMeter e de ligar o Bluetooth do alicate segurando Tab.
- **Barra de instrumentos e luzes do topo:** terceira luz, "Alicate". A conexão conjunta passa a ligar os três, um por vez.
- **Ficha "Alicate"** em Aparelhos, em todos os temas: função, AUTO/manual, HOLD, REL, bateria fraca, leitura grande,
  escala, visor secundário, mínimo, média e máximo calculados no app desde que conectou (zeram ao mudar de função) e
  as sete teclas. O visual segue a opção de prévia aprovada pelo técnico.
- **Escala direta:** Faixa abre as escalas no lugar das teclas. O app aperta Range até a escala pedida ficar travada, espera a
  leitura firmar a cada toque (o primeiro tira do AUTO e às vezes já muda a escala) e para depois de uma volta. Escala menor que
  o valor lido fica apagada. As escalas de frequência (200 Hz a 20 MHz) vêm da tabela do manual e faltam
  conferir no aparelho. Em capacitância o aparelho não aceitou trocar (só automático) e no ciclo ativo (duty) não há escala: a tecla
  Faixa fica apagada.
- **Durante a troca:** as leituras das funções do caminho não entram no gráfico, na tabela nem no mínimo e máximo. Sem
  mudança e com HOLD ligado, o aviso manda soltar o Segurar.
- **Teclas:** o estado mostrado vem sempre do alicate, nunca do toque. Trocar a função nas teclas F1 a F4 atualiza a tela
  sozinho. No modo osciloscópio, a tela avisa que a onda só aparece no alicate.
- **Corrente no Diagnóstico:** chave liga/desliga, ligada de início. Preenche "Corrente do compressor" só com função A AC,
  leitura numérica de 0,1 A ou mais (abaixo disso não há condutor na garra) e sem HOLD, REL, MIN/MAX nem Inrush. Digitar no campo desliga a chave. Desligada, vale o que o técnico digitar. Ao desconectar, a última
  corrente fica no campo, como já acontece com o manifold.
- **Descobrir teclas:** tela que manda um código por vez (07 a 14 em hexadecimal, fora os já conhecidos), só quando o
  técnico toca. Mostra a função antes e depois, aceita anotação e gera um texto para copiar. Avisa antes: alicate sem
  pontas e sem condutor, comandos não documentados podem mudar alguma configuração.
  **Resultado no aparelho:** de 07 a 14, só o 09 respondeu (brilho); toque demorado das teclas conhecidas não faz nada.
  A tela virou "Registro do Bluetooth": só escuta, e mostra o quadro que chega a cada tecla apertada no alicate. A busca
  por outros códigos foi descartada: poderia mexer na calibração, sem volta conhecida.
- **Modo de teste:** alicate de mentira, para ver as telas sem o aparelho.
- **Histórico de versões:** nota em `src/ui/novidades.ts`.

**Conferir no aparelho real antes da etapa 2:** leitura igual à do visor em cada função, as sete teclas, queda e volta da
conexão, manifold, vacuômetro e alicate ligados juntos.

## Etapa 2

**Decidido com o técnico:** a tela normal mostra só os números; tocar no número abre o gráfico e Voltar fecha. São cinco
modelos, trocados por miniatura: Linha com preenchimento, Tela 3D, Partidas sobrepostas, Saindo do alicate e Três canais
(corrente, alta e baixa). Sai em partes, para ele testar a leveza do 3D no celular dele:

1. Linha e Tela 3D, com zoom, tela cheia, tabela, pausa, apagar e planilha.
2. Os outros três modelos e a engrenagem: as configurações (modelo, tempo, zoom, posição, planilha, apagar) só aparecem ao tocar nela; na tela ficam Tabela e Pausar. Partidas e Três canais abrem sempre; sem partida ou sem manifold, dizem o que falta.
   O modelo Alicate usa o desenho do aparelho com a marca JF Refrigera: fio na garra só na corrente; pontas de prova nos
   dois fios (tensão, frequência) ou na peça (resistência, continuidade, diodo, capacitor). O visor desenhado segue a faixa.
3. Salvar e reabrir junto com pressões e vácuo, e o alarme sonoro.

O alicate não manda a onda pelo Bluetooth: os gráficos mostram o valor ao longo do tempo, nunca uma onda desenhada.
O 3D usa WebGL2 direto, sem biblioteca; sem WebGL2, fica só a Linha.


- Gráfico ao vivo com zoom nos dois eixos, volta a 1:1 e tela cheia; tabela com número, função, valor, unidade e hora.
- Pausar, apagar, salvar, reabrir gravações e exportar CSV.
- Gravação junto com pressões e vácuo, no mesmo arquivo do atendimento. Gravações antigas continuam abrindo.
- Alarme sonoro por limite mínimo e máximo, com botão de silenciar.
- "Read record": decidir quando o técnico mostrar o que esse botão abre no iMeter.
- Botões para F1 a F4, se a etapa 1 descobrir os códigos.

## Testes

Decodificador, teclas, regra do Diagnóstico e conexão (com Bluetooth simulado) têm testes automáticos, no padrão do
testo 552. O que depende do aparelho é conferido pelo técnico.

## Decisões deixadas para quem constrói

Divisão dos arquivos, detalhes de animação e textos curtos, seguindo o padrão do vacuômetro.
