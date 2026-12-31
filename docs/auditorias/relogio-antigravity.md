# Auditoria do código do relógio (Frente B — parte "Auditar")

- **Ramo auditado:** `antigravity/auditoria-relogio` (criado a partir de `origin/claude/nifty-sagan-pw0hu2`, commit `031ff29`)
- **Escopo:** leitura e conferência estática do código do celular (TypeScript/Java) e do relógio (Kotlin/Compose), seguindo os 5 focos da seção "Auditar" em `docs/relogio-teste-no-aparelho.md` e sem repetir o que já foi corrigido na revisão final do plano.
- **Nenhuma correção de código foi feita** e **o emulador ainda não foi usado**.

---

## Resumo por foco da auditoria

1. **Teste aprovado sem medição suficiente:** o motor `src/core/testesCampo.ts` resistiu bem à auditoria (buracos de leitura, `null`, pausa/retomada, reabertura do app e espera de 2 min no fim estão bem amarrados). Porém há **1 falha grave na entrada do vacuômetro** (`VacuometroAoVivo`) que pode alimentar o motor com valor velho de vácuo como se fosse leitura nova (Achado 1).
2. **Leitura elétrica velha, congelada ou errada parecendo de agora:** há **3 problemas relevantes** — janela real de até 10–25 s de leitura velha no alicate (Achado 2), envio de leituras intermediárias durante troca automática de função no celular (Achado 3) e demais telas do relógio mantendo números congelados ao perder o sinal (Achado 4).
3. **Alarme que não toca ou toca sem motivo:** há **3 problemas relevantes** — alarme mudo ao desconectar o manifold de uma máquina com defeito e ligar em outra com o mesmo defeito (Achado 5), risco de perder notificação em segundo plano no `OuvinteCelular` / falta de aviso quando notificações estão negadas no relógio (Achado 6), e ajustes de alarme recusados sem aviso quando o relógio atrasa >6 s (Achado 11).
4. **Serviço, notificação e bateria:** há **4 problemas relevantes** — `InstrumentosService` e `PARTIAL_WAKE_LOCK` ficam ligados para sempre ao fechar o app do celular (Achado 7), serviço desliga com teste ainda rodando quando não há instrumento conectado (Achado 8), laço de 1 s na `MainActivity` do relógio rodando em segundo plano e acordar do relógio a cada 3 s/6 s sem nada conectado (Achado 9), e `RelogioPlugin` empilhando pacotes e sem fechar executores (Achado 10).
5. **Diferença entre celular e relógio:** há **4 problemas relevantes** — perda silenciosa de quedas de sinal em `Quedas.kt` (Achado 12), resposta de comando adiada quando há envio em andamento (Achado 13), troca de lado HP/LP mudando o gráfico e o rótulo no relógio (Achado 14), e atraso de até 20 s para avisar `"internet": true` (Achado 2/10) + valor final do vácuo não espelhado na página (Achado 15).

---

## Achados

### 1. [Grave] Vacuômetro pode repetir pressão antiga como se fosse leitura nova durante o teste de vácuo

- **Arquivos e linhas:**
  - `src/bluetooth/vacuometroAoVivo.ts`, linhas 43 e 153–159
  - `src/bluetooth/testo552.ts`, linhas 134–143
  - `src/relogio/testes.ts`, linhas 88–93
- **O que acontece no código:**
  `VacuometroAoVivo.chegou()` acumula cada grandeza em `this.acumulada` (espalhando os campos anteriores em `somarMedida`) e dispara uma nova leitura com `quando: Date.now()` tanto quando chega `VacuumPressure` quanto quando chega `DifferentialTemperature` (ou qualquer primeira grandeza se ainda não estava em `lendo`). Depois, `ControleTestes.vacuometro()` olha só se `s.quando` mudou e manda `s.leitura.microns` para `TestesCampo.leitura(...)`.
- **Como repetir:**
  1. Iniciar um teste de vácuo regressivo com leitura válida (ex.: `450` mícrons).
  2. Durante o teste, fazer o vacuômetro parar de entregar quadros `VacuumPressure` (por falha de CRC ou perda desse quadro) enquanto continuam chegando quadros `DifferentialTemperature`.
- **O que aparece:** `TestesCampo` recebe `450` mícrons repetido a cada ciclo com carimbo novo de hora, não conta falha de leitura (`falhaMs = 0`) e pode **aprovar o teste de vácuo** sem medição nova de pressão.
- **O que devia aparecer:** só contar como leitura nova de vácuo quando chegar um quadro `VacuumPressure` novo; se só vier temperatura sem pressão por mais de 5 s, contar como falha de leitura (`inconclusivo` se passar de 10% ou não voltar em 2 min).

---

### 2. [Grave] Leitura elétrica velha pode aparecer como ao vivo por 10 a 25 s no relógio

- **Arquivos e linhas:**
  - `src/relogio/pacote.ts`, linhas 70, 89 e 121
  - `android/app/src/main/java/app/refrigeracao/campo/RelogioPlugin.java`, linhas 55, 95–103 e 188
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/novos/PaginaAlicate.kt`, linha 117
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/comum/VisorAlicate.kt`, linhas 45 e 66–67
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/dados/Celular.kt`, linhas 11, 29, 35 e 50–51
- **O que acontece no código:**
  Três pontos se somam:
  1. Em `pacote.ts`, `alicateDoPacote()` aceita leitura do alicate de até **5 s** atrás (`IDADE_MAXIMA_MS = 5000`), mas o pacote sai carimbado com `t: agora` (hora do envio), e não com `s.quando` (hora real em que o alicate leu).
  2. Em `RelogioPlugin.java`, a lista de nós `nos` (onde está `n.isNearby()`) fica em cache por **20 s** (`VALIDADE_NOS = 20_000`). Quando o técnico sai do alcance do Bluetooth e o relógio passa a receber pela internet (4G/Wi-Fi), o celular continua mandando sem `"internet": true` por até 20 s.
  3. Em `PaginaAlicate.kt` (linha 117), a idade só é passada para `visorAlicate(...)` quando `c.pelaInternet` é `true`. Quando `c.pelaInternet` é `false` (no Bluetooth ou durante os 20 s de cache vencido), `Celular.receber` aceita pacotes com até **15 s** de atraso (`IDADE_MAXIMA_MS = 15_000L`) e `Celular.ligado` segura o número na tela por mais **5 s** (`SEM_SINAL_MS = 5_000L`), sem nunca aplicar o corte de 8 s de `VisorAlicate`.
- **Como repetir:**
  - **Caso A (trava do alicate):** conectar o alicate lendo `220 V`, parar de entregar leituras BLE no celular (congelamento antes do timeout do vigia) e olhar o relógio. O valor congelado ainda é empacotado por até 5 s como se fosse de agora e fica mais 5 s no Bluetooth (~10 s) ou mais 8 s na internet (~13 s, mostrando `"Pela internet · agora"` quando o alicate parou há 5 s).
  - **Caso B (saída do Bluetooth para 4G/Wi-Fi):** afastar o relógio do celular até cair o Bluetooth e passar para a internet; nos primeiros até 20 s o celular continua mandando `internet: false`, e um pacote atrasado até 15 s aparece sem selo `"Pela internet"` e sem aviso `"Leitura atrasada"`, podendo ficar até 20 s na tela (25 s somando os 5 s do celular).
- **O que aparece:** número elétrico antigo mostrado como leitura de agora, sem aviso de atraso.
- **O que devia aparecer:** a idade da leitura elétrica deveria contar a partir da hora real da leitura do alicate (`s.quando`) e o limite de atraso em `PaginaAlicate`/`VisorAlicate` deveria valer também fora de `c.pelaInternet` (e o `isNearby()` não ficar preso em cache de 20 s).

---

### 3. [Importante] Troca automática de função/faixa no celular envia leituras intermediárias erradas ao relógio

- **Arquivos e linhas:**
  - `src/ui/AlicateBluetooth.tsx`, linhas 34, 42–49, 87–91, 153–160 e 286–290
  - `src/relogio/ponte.ts`, linha 167
- **O que acontece no código:**
  Quando o técnico toca em outra função ou em "Auto" na tela do celular, `semRegistrar()` liga `trocando = true` e o celular esconde o número mostrando `– – –`, porque o CMS061 passa por funções intermediárias (ex.: mV, resistência, etc.). Porém `aoMudar()` (linha 49) continua disparando todos os `ouvintes` — incluindo `ouvirSituacaoAlicate`, usado por `ponte.ts` — sem filtrar nem avisar que está no meio da troca.
- **Como repetir:**
  1. Conectar o alicate no celular e abrir a página Alicate no relógio.
  2. No celular, escolher outra função do mesmo bloco (ou tocar em Auto) para o app apertar a tecla Função/Faixa várias vezes.
- **O que aparece:** enquanto o celular mostra `– – –` ("Trocando…"), o relógio pode mostrar por 1–2 s uma leitura de passagem de outra função/escala como se fosse medição normal.
- **O que devia aparecer:** o relógio não deveria receber leituras intermediárias enquanto `trocando` estiver ativo (ou deveria mostrar que o alicate está trocando de função, sem número).

---

### 4. [Importante] Páginas de pressão, temperatura e vácuo mantêm números congelados sem sinal (e Mostrador/Tile nem avisam)

- **Arquivos e linhas:**
  - `relogio/PROTOCOLO.md`, linha 35
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/Contexto.kt`, linhas 40–42
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/novos/PaginasGerais.kt`, linhas 235–381 (`MostradorNovo`)
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/original/PaginasOriginal.kt`, linhas 586–662 (`Tile` e `Mostrador`)
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/leitura/PaginasLeitura.kt`, linhas 438–460 (`Mostrador`)
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/tema/Hud.kt`, linhas 161–172
- **O que acontece no código:**
  O protocolo diz: *"Sem mensagem por 5 s, o relógio mostra 'SEM SINAL DO CELULAR' e apaga os números."* Só a página do Alicate (`VisorAlicate.kt`, linha 62) troca os números por `--`. Em `Contexto.kt`, `c.m` e `c.micron` continuam devolvendo a última leitura congelada mesmo com `c.semSinal == true`. Pior: nas páginas `Mostrador` (todos os 10 temas) e `Tile` (Original), não há nenhum aviso de `"Sem sinal"`, e no tema `Original` com texto Grande ou Máximo (`Hud.kt`, linhas 161–172), os números nem sequer ficam esmaecidos (falta o `alpha(0.4f)`).
- **Como repetir:**
  1. Receber leituras do celular no relógio.
  2. Abrir a página `Mostrador` (qualquer tema) ou `Tile` (tema Original), ou `Painel`/`Manifold` no tema Original com texto Grande/Máximo.
  3. Colocar o relógio em modo avião ou fechar o app do celular por mais de 5 s.
- **O que aparece:** LP, HP, temperaturas e mícrons continuam exibindo o último valor recebido; no `Mostrador` e na `Tile` (Original), sem nenhum aviso de perda de sinal.
- **O que devia aparecer:** sem sinal, apagar os números para `--` (como já faz o Alicate) e mostrar aviso de sem sinal também no `Mostrador` e na `Tile`.

---

### 5. [Importante] Alarme fica mudo ao desconectar o manifold de um aparelho com problema e ligar em outro com o mesmo problema

- **Arquivos e linhas:**
  - `src/core/testesCampo.ts`, linhas 101 e 265–289
  - `src/relogio/testes.ts`, linhas 80–86
- **O que acontece no código:**
  `TestesCampo` guarda em `this.ativas` os alarmes que já dispararam e só limpa uma chave quando chega uma leitura de volta dentro da faixa (com folga) ou quando `alertasAtivos` é desligado. Quando o técnico desconecta o manifold (`s.estado === 'parado'`) ou a conexão cai (`s.estado === 'erro'`), `ControleTestes.manifold()` simplesmente dá `return` na linha 81 e nunca limpa `this.ativas`.
- **Como repetir:**
  1. Conectar o manifold em um sistema com pressão alta acima do limite (ex.: `hp = 460 psi`, limite `450 psi`) — o alarme dispara no relógio.
  2. Tocar em **Desconectar** no manifold (sem fechar o app do celular) e ir para outro equipamento que também está com `hp = 470 psi` (ou conectar de novo com LP em 0 psi após já ter disparado `lpMin`).
  3. Conectar o manifold no segundo equipamento.
- **O que aparece:** nenhum alarme novo toca nem entra na central, porque `'hpMax'` (ou `'lpMin'`) continuou preso em `ativas`.
- **O que devia aparecer:** ao desconectar o manifold (nova conexão), rearmar os alarmes do manifold para que uma condição fora do limite na máquina nova volte a avisar.

---

### 6. [Importante] Notificação com a tela apagada no relógio: corrida no `WearableListenerService` e silêncio sem aviso se permissão for negada

- **Arquivos e linhas:**
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/dados/OuvinteCelular.kt`, linhas 19–30
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/MainActivity.kt`, linha 44
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/Avisos.kt`, linhas 32–38
- **O que acontece no código:**
  1. Em `OuvinteCelular.onMessageReceived()`, o método chama `principal.post { monitor.receberDoCelular(l, agora) }` e **retorna imediatamente**. Como `WearableListenerService` é um serviço vinculado só enquanto o callback roda, em modo Doze/tela apagada o sistema pode desvincular ou suspender o processo antes do `Runnable` executar `Avisos.avisar()` e gravar o `Avisador`/quedas.
  2. Em `MainActivity.onCreate()`, a permissão `POST_NOTIFICATIONS` (Wear OS / Android 13+) só é pedida uma vez. Se o técnico recusar (ou instalar e não abrir o app), `Avisos.avisar()` (linha 37) cai em `vibrar()`, que o próprio comentário do arquivo lembra ser ignorado pelo Android em segundo plano — e nenhuma tela do relógio avisa que as notificações estão desativadas.
- **Como repetir:**
  - Negar notificações no relógio, apagar a tela e disparar um alarme ou fim de teste: o relógio não vibra nem mostra notificação, e o técnico não vê nenhum aviso na tela Sistema ou Alertas.
  - Em uso prolongado com tela apagada e Doze ativo, o retorno assíncrono de `onMessageReceived` pode atrasar ou perder o processamento do pacote recebido.
- **O que aparece:** alerta/fim de teste pode não tocar com a tela apagada sem o técnico saber o motivo.
- **O que devia aparecer:** `onMessageReceived` só deveria retornar depois que o processamento do pacote na thread principal terminar (ou esperar com latch curto), e o relógio deveria avisar na tela de Alertas/Sistema quando a permissão de notificação estiver desligada.

---

### 7. [Grave] `InstrumentosService` e `PARTIAL_WAKE_LOCK` ficam presos para sempre ao fechar o app do celular

- **Arquivos e linhas:**
  - `android/app/src/main/java/app/refrigeracao/campo/InstrumentosService.java`, linhas 48–55 e 69–73
  - `android/app/src/main/AndroidManifest.xml`, linhas 45–48
  - `android/app/src/main/java/app/refrigeracao/campo/SegundoPlanoPlugin.java`, linhas 15–35
  - `android/app/src/main/java/app/refrigeracao/campo/MainActivity.java`, linhas 65–68
  - `src/ui/telaAcesa.ts`, linhas 24 e 51–54
- **O que acontece no código:**
  Quando qualquer instrumento conecta, `telaAcesa` liga o serviço em primeiro plano `InstrumentosService`, que pega um `PARTIAL_WAKE_LOCK` **sem prazo de validade** (`cpu.acquire()`, linha 53). Porém:
  - `AndroidManifest.xml` não define `android:stopWithTask="true"` no serviço;
  - `InstrumentosService` não implementa `onTaskRemoved()`;
  - nem `SegundoPlanoPlugin.handleOnDestroy()` nem `MainActivity.onDestroy()` param o serviço.
  Se o técnico fechar o app do celular arrastando-o para fora dos apps recentes (ou saindo pelo Voltar) enquanto um instrumento está conectado ou reconectando, a WebView morre e `telaAcesa(..., false)` nunca é chamado. O serviço continua vivo em primeiro plano segurando a CPU acordada indefinidamente.
  Mesmo que o técnico reabra o app depois (no mesmo processo) sem conectar nenhum instrumento, `ativos` em `telaAcesa.ts` nasce vazio e nunca chama `desligar()` — o serviço e o WakeLock só desligam se ele conectar e desconectar algum instrumento ou forçar a parada do app nas configurações do Android.
- **Como repetir:**
  1. No celular, conectar qualquer instrumento (real ou no Modo de teste dos instrumentos).
  2. Abrir a lista de apps recentes do Android e arrastar o app Refrigeração para fechar.
  3. Olhar a barra de notificações (ou `adb shell dumpsys power` / Apps ativos).
- **O que aparece:** a notificação `"Instrumentos conectados"` continua presa mesmo com o app fechado e nenhum Bluetooth ativo, e o WakeLock `refrigeracao:instrumentos` continua segurando a CPU acordada, drenando a bateria do celular.
- **O que devia aparecer:** ao destruir a atividade / remover a tarefa do app, encerrar o `InstrumentosService` e liberar o WakeLock (ou, ao iniciar o app sem instrumentos, garantir que o serviço seja desligado).

---

### 8. [Grave] `InstrumentosService` é desligado com teste ainda rodando quando não há instrumento conectado/reconectando

- **Arquivos e linhas:**
  - `src/ui/telaAcesa.ts`, linhas 51–54
  - `src/ui/ManifoldBluetooth.tsx`, linha 28
  - `src/ui/VacuometroTesto.tsx`, linha 28
  - `src/bluetooth/manifoldAoVivo.ts`, linha 152 e `src/bluetooth/vacuometroAoVivo.ts`, linha 168
  - `src/relogio/ponte.ts`, linhas 143, 161–162 e 176
- **O que acontece no código:**
  O serviço em primeiro plano (`telaAcesa`) só é mantido ligado enquanto algum instrumento estiver em `lendo` ou `reconectando`. A ponte do relógio (`ponte.ts`) nunca chama `telaAcesa` quando `testes.algumRodando()` é `true`.
  Os instrumentos só tentam reconectar por 10 min (`tempoReconectar = 600_000` ms). Em um teste de estanqueidade ou vácuo de 15–30 min, se o instrumento cair e passar de 10 min sem voltar (`reconectando` vira `false`), ou se o técnico desconectar o instrumento à mão, ou se iniciar o vácuo em modo cronômetro sem o vacuômetro ligado, `telaAcesa` para o `InstrumentosService` e solta o WakeLock.
- **Como repetir:**
  1. Iniciar um teste de estanqueidade de 15 min (ou vácuo de 30 min) e apagar a tela do celular.
  2. Desligar o instrumento no começo do teste (por mais de 10 min) ou desconectá-lo manualmente no app, mantendo a tela apagada.
- **O que aparece:** o serviço em primeiro plano encerra antes do fim do teste; o Android pode congelar o processo/WebView e o temporizador `setInterval` para. O relógio fica sem sinal e o desfecho `"Faltou leitura"` (2 min após o fim) só acontece quando o técnico desbloquear o celular e abrir o app.
- **O que devia aparecer:** manter o `InstrumentosService` ligado também enquanto `testes.algumRodando()` for `true` (enquanto houver teste rodando, inclusive aguardando leitura no fim).

---

### 9. [Importante] Consumo desnecessário de bateria no relógio: laço de 1 s em segundo plano e acordar a cada 3 s/6 s sem nada ligado

- **Arquivos e linhas:**
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/MainActivity.kt`, linhas 86–95
  - `src/relogio/ponte.ts`, linhas 111–115 e 176
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/dados/OuvinteCelular.kt`, linhas 19–30
- **O que acontece no código:**
  1. Em `MainActivity.kt` (linhas 86–95), o `LaunchedEffect(Unit)` roda `while (true) { ... delay(1000L - agora % 1000L) }` sem estar preso ao ciclo de vida (`STARTED`/`RESUMED`). Quando o técnico abre o app no relógio e depois abaixa o pulso ou volta para o mostrador do relógio (`onStop`), o laço continua rodando a cada 1 s em segundo plano (e no modo DEMO continua gerando leituras e populando histórico/alertas a cada segundo).
  2. Em `ponte.ts` (linhas 111–115), mesmo sem nenhum instrumento conectado e sem nenhum teste rodando, o celular continua mandando `/refrigeracao/leituras` a cada **3 s** pelo Bluetooth (1.200 vezes/hora) ou a cada **6 s** pela internet (600 vezes/hora via nuvem do Google) o tempo todo em que o app do celular estiver aberto (ex.: usando Agenda ou Orçamento). Cada pacote acorda o `OuvinteCelular` no relógio mesmo com o app do relógio fechado e tela apagada.
- **Como repetir:**
  1. Abrir o app do celular em qualquer aba sem conectar instrumento nenhum (ou abrir o app do relógio em modo DEMO e voltar para o mostrador).
  2. Deixar a tela do relógio apagada.
- **O que aparece:** o relógio é acordado continuamente a cada 1 s (pelo laço da Activity) e a cada 3 s / 6 s (pelos pacotes de "sinal de vida" do celular), gastando bateria e dados móveis sem necessidade.
- **O que devia aparecer:** pausar o laço da `MainActivity` quando a tela sair de primeiro plano (`repeatOnLifecycle(Lifecycle.State.STARTED)`) e reduzir ou suspender o sinal de vida quando não houver instrumento conectado nem teste rodando e o app do relógio não estiver aberto.

---

### 10. [Importante] `RelogioPlugin`: fila de envios atrasados, acesso sem sincronização a `nos` e executores nunca fechados; falta `POST_NOTIFICATIONS` no celular

- **Arquivos e linhas:**
  - `android/app/src/main/java/app/refrigeracao/campo/RelogioPlugin.java`, linhas 57–63, 83–88, 95–103 e 164–201
  - `src/relogio/ponte.ts`, linha 142
  - `android/app/src/main/AndroidManifest.xml`, linhas 69–82 (com `targetSdkVersion = 36` em `android/variables.gradle`, linha 4)
- **O que acontece no código:**
  1. O comentário na linha 164 de `RelogioPlugin.java` diz *"sem fila: se o anterior não saiu, este substitui"*, mas `envio` é um `Executors.newSingleThreadExecutor()`, que **enfileira** as chamadas. Como `enviarLeituras()` pode bloquear até ~20 s (10 s `getCapability` + 5 s `getConnectedNodes` + 5 s `sendMessage`), enquanto `ponte.ts` (linha 142) libera `enviandoDesde` após 10 s, uma rede lenta faz entrar um segundo pacote na fila atrás do primeiro — enviando pacotes antigos em sequência.
  2. Os campos `nos` e `nosEm` são lidos e alterados pelas threads `fila` (`estado`, `atualizar`) e `envio` (`enviarLeituras`) sem `synchronized` nem `volatile`.
  3. Os 4 `ExecutorService` (`fila`, `envio`, `filaAdb`, `tentativaAdb`) não chamam `shutdown()` em `handleOnDestroy()`.
  4. No manifesto do celular (`targetSdkVersion = 36`), não há `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`. No Android 13+, o `InstrumentosService` roda, mas a notificação `"Instrumentos conectados"` pode ficar oculta na barra, escondendo do técnico que o serviço e o WakeLock estão ligados.
- **Como repetir:**
  - Com o relógio em 4G instável ou fora de alcance (fazendo `getCapability`/`sendMessage` passar de 10 s), observar que `ponte.ts` dispara novos `enviarLeituras` que acumulam no executor `envio`.
  - Instalar o APK do celular num aparelho com Android 13+ e conectar um instrumento: o app nunca pede permissão de notificação e a notificação do serviço pode não aparecer na barra.
- **O que aparece:** risco de rajada de pacotes atrasados e notificação do serviço oculta no Android 13+.
- **O que devia aparecer:** descartar o envio antigo em vez de enfileirar no executor (ou alinhar o prazo), sincronizar `nos`/`nosEm`, encerrar os executores em `handleOnDestroy()`, e declarar/solicitar `POST_NOTIFICATIONS` se a notificação do serviço deve ser visível ao técnico.

---

### 11. [Importante] Comandos `ajustes` e `teste` saem sem garantia de ordem, e `ajustes` recusado nunca avisa o técnico

- **Arquivos e linhas:**
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/monitor/Monitor.kt`, linhas 101–109, 119–124 e 128–133
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/dados/Comandos.kt`, linha 16
  - `src/relogio/testes.ts`, linhas 23 e 100
- **O que acontece no código:**
  1. Quando o técnico altera um ajuste no relógio (ex.: lado HP → LP, duração ou limite) e toca em **Iniciar** logo em seguida, `Monitor.comandar()` (linhas 119–123) chama `mandarAjustes()` e logo depois `saida.enviar(...)` de forma assíncrona em duas mensagens separadas (`MessageClient.sendMessage`). Se a mensagem `teste` chegar ao celular antes de `ajustes` (possível na Data Layer, principalmente pela internet), o teste inicia com o ajuste anterior — e no caso de `estanqLado`, o canal errado fica travado pelo teste inteiro.
  2. `mandarAjustes()` não registra `pendente`. Se o celular recusar o comando `ajustes` (por exemplo, `"Comando atrasado"` porque o relógio está >6 s atrasado em relação ao celular ou a entrega pela internet levou >6 s), o relógio não mostra nenhum aviso na tela, continua exibindo o ajuste novo localmente enquanto o celular aplica os limites/testes antigos, e fica reenviando `ajustes` a cada 8 s indefinidamente (causando gravações repetidas no `localStorage` do celular).
- **Como repetir:**
  - Atrasar o relógio do Wear OS em 7 s em relação ao celular (ou simular entrega >6 s pela internet): as leituras continuam chegando normalmente (pois `Celular.kt` aceita diferença negativa), mas mudar qualquer limite de alarme ou duração de teste no relógio é recusado em silêncio e o celular nunca adota o valor novo.
  - Trocar `estanqLado` e imediatamente tocar em Iniciar antes de chegar o próximo pacote do celular.
- **O que aparece:** relógio mostra limite/ajuste novo que o celular não está usando, sem aviso de erro; ou teste inicia com o lado/duração antigos.
- **O que devia aparecer:** incluir os ajustes junto do comando `iniciar` (ou aguardar confirmação dos ajustes antes de iniciar) e exibir aviso se `ajustes` não for aceito pelo celular após as tentativas.

---

### 12. [Grave] Queda de sinal nova é perdida em silêncio em `Quedas.kt` quando chega confirmação no mesmo pacote

- **Arquivos e linhas:**
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/dados/Quedas.kt`, linhas 32–41
  - `src/relogio/ponte.ts`, linhas 101, 150 e 174
- **O que acontece no código:**
  O celular repete os IDs confirmados em `quedasRecebidas` durante 30 s (`CONFIRMAR_MS = 30_000`). No relógio, `Quedas.chegou()` guarda `val antes = pendentes.length()` (linha 32), adiciona a nova queda se `vao > limite` (linha 35), remove as confirmadas que estão em `l.quedasRecebidas` (linha 37), e só atualiza `pendentes` e grava no armazenamento se `lista.size != antes` (linha 38).
  Se havia 1 queda pendente (`A`), ela é confirmada nesse pacote **e** ocorreu 1 queda nova (`B`) logo antes do pacote voltar, `lista` passa de tamanho `1 → 2 → 1`. Como `1 != 1` é **falso**, a queda nova `B` é descartada para sempre e `A` continua na lista até o pacote seguinte apagá-la.
- **Como repetir:**
  1. Com instrumento ligado, derrubar o sinal celular ↔ relógio por 7 s e voltar: o relógio anota a queda `A` e envia ao celular; o celular passa a mandar `quedasRecebidas: [A]` por 30 s.
  2. Antes de o relógio receber a confirmação de `A`, derrubar o sinal novamente por 7 s e voltar (ainda dentro dos 30 s).
  3. Exportar a planilha de quedas no celular.
- **O que aparece:** só a queda `A` aparece na planilha; a queda `B` sumiu sem deixar rastro.
- **O que devia aparecer:** atualizar e gravar `pendentes` sempre que a lista mudar (se houve adição **ou** remoção, não só comparando `lista.size != antes`).

---

### 13. [Importante] Resposta imediata de comando é perdida se já houver um pacote sendo enviado no celular

- **Arquivos e linhas:**
  - `src/relogio/ponte.ts`, linhas 142 e 169
- **O que acontece no código:**
  Quando um comando do relógio chega no listener `'comando'` (linha 169), o código faz `testes.receber(...)`, zera `ultimoEnvio = 0` e chama `void passo()` para responder na hora. Porém, se um `enviarLeituras()` anterior já estiver rodando naquele instante (`enviandoDesde != 0`), `passo()` cai no `if (enviandoDesde && agora - enviandoDesde < 10_000) return;` (linha 142) e **desiste** sem agendar um novo envio quando o atual terminar.
  O envio que já estava em andamento carrega o pacote **antigo** (antes do comando). Se a tela do celular estiver apagada e nenhum instrumento estiver enviando leitura naquele momento (ex.: vácuo em modo cronômetro sem vacuômetro, `zerar` depois de desligar o instrumento, ou comando `ajustes`), a resposta fica dependendo do `setInterval` do WebView, que o Android adia com a tela apagada.
- **Como repetir:**
  1. Com a tela do celular apagada (ou em conexão pela internet onde `enviarLeituras` demora ~0,5–2 s), mandar um comando do relógio (`iniciar` vácuo em cronômetro ou `zerar`) enquanto um pacote de leitura está em trânsito.
- **O que aparece:** o relógio pode não receber a confirmação dentro dos 8 s e mostrar `"Sem confirmação: veja se começou"` / `"Sem resposta do celular"`, mesmo com o comando já executado no celular.
- **O que devia aparecer:** se um comando chegar durante um envio em andamento, marcar uma flag para disparar `passo()` imediatamente no `finally` do envio atual.

---

### 14. [Importante] Trocar lado (HP/LP) durante estanqueidade mantém ΔP certo, mas muda o gráfico e o rótulo do lado no relógio

- **Arquivos e linhas:**
  - `src/core/testesCampo.ts`, linhas 14–25 e 56
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/monitor/Testes.kt`, linha 40
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/novos/PaginasTestes.kt`, linhas 274 e 279
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/original/PaginasOriginal.kt`, linha 368
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/leitura/PaginasLeitura.kt`, linhas 287 e 298
- **O que acontece no código:**
  Na revisão anterior, `TestesCampo` travou `t.canal` no início do teste e `Estanqueidade` no relógio passou a ler `atual` e `delta` de `doCelular`, mantendo `ΔP` correto (linha 4 da tabela de testes). Porém o celular não envia o `canal` do teste em `SituacaoTeste`, e `Estanqueidade.canal` no relógio (linha 40) continua lendo o ajuste atual `m.ajustes.estanqLado`.
- **Como repetir:**
  1. Iniciar um teste de estanqueidade no lado **HP** (ex.: 300 psi) com **LP** em outra pressão (ex.: 80 psi).
  2. Com o teste rodando, ir em Ajustes e trocar o lado para **LP**.
  3. Voltar para a página Estanqueidade no relógio.
- **O que aparece:** `P0`, `Atual` e `ΔP` continuam mostrando os números de HP (300 psi), mas o **gráfico** nos temas Samsung/Garmin muda para a curva de LP (80 psi, cor azul) e os temas Original e Leitura Fácil passam a dizer `"Lado de baixa"` / `"LP (baixa)"`.
- **O que devia aparecer:** o celular mandar o canal travado do teste (ou o relógio manter o canal do início) para gráfico e rótulo continuarem mostrando HP até o teste ser zerado.

---

### 15. [Menor] Página do Vacuômetro no relógio não congela o valor final do teste ao terminar

- **Arquivos e linhas:**
  - `relogio/app/src/main/java/app/refrigeracao/campo/relogio/monitor/Testes.kt`, linhas 130–131 e 156–160
- **O que acontece no código:**
  Ao contrário de `Estanqueidade` (que guarda `doCelular` e mantém `atual`/`delta` congelados no valor final do teste), `Vacuo.espelhar()` ignora `s.atual` e `s.inicial` recebidos do celular, e `Vacuo.micron()` lê sempre `m.atual(Canal.MICRON)`.
- **Como repetir:**
  1. Concluir um teste de vácuo regressivo (aprovado em 450 mícrons).
  2. Desconectar o vacuômetro ou quebrar o vácuo (subindo para 5.000 mícrons) e olhar a página Vacuômetro no relógio.
- **O que aparece:** a página mostra `--` (ou `5.000` mícrons) junto da situação `"Concluído"` (enquanto a Estanqueidade mostra o valor final do ensaio congelado). O número de fechamento só fica visível na tela de Alertas.
- **O que devia aparecer:** definir se a página do vácuo deve mostrar o valor de fechamento quando `estado.terminado` (como a Estanqueidade) ou explicitar que o número grande é sempre ao vivo.

---

## O que NÃO deu para verificar nesta etapa

Conforme as regras da Frente B (apenas a parte "Auditar", sem emulador e sem aparelhos físicos):

- **Emulador (Wear OS + celular):** não foi executado ainda (ficou para a próxima etapa). Não foram conferidos visualmente os 10 temas nas 11 páginas em telas de 40 mm e 44 mm com texto Normal e Máximo, nem o pareamento/troca real pela Data Layer.
- **Testes automatizados (Vitest / Gradle):** não foram rodados nesta etapa de auditoria estática; não se pode afirmar que compilam ou passam sem executá-los.
- **Comportamento real do Android e dos aparelhos físicos (Frente A):**
  - Bluetooth real do manifold Elitech LMG-10W, vacuômetro testo 552 e alicate OWON CMS061 (incluindo travamentos reais, quadros corrompidos e alcance).
  - Atraso real de `setInterval` na WebView do Android com a tela apagada (linha 3 da tabela — se demora ~2 min ou mais para acusar `"Faltou leitura"`).
  - Vibração real do Galaxy Watch, Always-On Display, entrega de notificações em Doze e permissão de segundo plano.
  - Consumo real de bateria no celular e no relógio.
  - Entrega pela internet (4G/Wi-Fi via Google Play Services / Conexão remota do Galaxy Wearable) e latência real entre celular e relógio.
  - Atualização do APK do relógio pelo Bluetooth, pela internet ou por ADB sem fio.
