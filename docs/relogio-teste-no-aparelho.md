# Teste do relógio nos aparelhos de verdade

Roteiro para o técnico, ou para uma IA que rode no computador dele (Antigravity, por exemplo). Branch
`claude/nifty-sagan-pw0hu2`. Nada daqui foi testado em relógio real até agora.

O emulador só serve para ver telas e a demonstração: ele não recebe o Bluetooth do manifold, do vacuômetro nem do alicate.

## Instalar

1. Ligar o celular e o relógio ao computador (`adb devices` mostra os dois).
2. Ver o número da versão instalada em cada um: `adb -s APARELHO shell dumpsys package app.refrigeracao.campo | grep versionCode`.
3. Montar cada app com **esse mesmo número** em `VERSAO_CODIGO`. Menor, o Android recusa instalar; maior, ele recusa depois as
   atualizações normais.
   - Celular: `npm ci && npm run android`, depois em `android/`: `VERSAO_CODIGO=N ./gradlew assembleRelease`.
   - Relógio, em `relogio/`: `VERSAO_CODIGO=N ./gradlew assembleRelease`.
4. Instalar por cima com `adb -s APARELHO install -r app/build/outputs/apk/release/app-release.apk`, primeiro o celular.
   **Não desinstalar**: apagaria os dados do app. Se a instalação for recusada, parar e avisar.

## Conferir

| # | O que fazer | O que tem de acontecer |
|---|---|---|
| 1 | Teste de estanqueidade curto, tela do relógio apagada até o fim | Vibra e mostra o resultado |
| 2 | Relógio em modo avião por 1 minuto no meio do teste | O teste não para; na volta o tempo está certo |
| 3 | Desligar o instrumento perto do fim, celular com a tela apagada | "Faltou leitura" em cerca de 2 minutos |
| 4 | Trocar o lado (HP/LP) nos ajustes com o teste rodando | A queda mostrada não muda |
| 5 | Alicate em corrente e tensão, contínua e alternada, e resistência | Mesmo valor e mesma função do visor |
| 6 | Alicate em HOLD, depois em MÁX e MÍN | Arco âmbar e o selo escrito |
| 7 | Fechar o app do celular com pressão acima do limite e abrir de novo | O alarme avisa outra vez |
| 8 | Um dia de uso normal, depois Aparelhos › Relógio › compartilhar | A planilha mostra em qual trecho o sinal cai |

Anotar para cada linha: passou ou não, hora, modelo do relógio e do celular, e uma foto se não passou. A linha 3 é a mais
incerta: se demorar bem mais que 2 minutos, o Android está atrasando a contagem com a tela apagada.

Não testar tensão em circuito que não esteja seguro só para conferir o relógio: a medição que vale é a do visor do alicate.
