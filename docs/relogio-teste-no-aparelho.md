# Teste do relógio: duas frentes

Branch `claude/nifty-sagan-pw0hu2`, [PR 158](https://github.com/juliofernandesfreitas/refrigeracao/pull/158). Nada daqui foi
testado em relógio real até agora.

| Frente | Quem | O que cobre |
|---|---|---|
| A. Aparelhos de verdade | O técnico | Bluetooth dos instrumentos, vibração, tela apagada, quedas de sinal |
| B. Auditoria e emulador | IA no computador do técnico (Antigravity) | Código, telas e comunicação celular ↔ relógio com instrumentos de mentira |

As versões de teste ficam em Releases como pré-lançamento (`apk-N` e `relogio-N`). Quem usa a versão oficial não recebe.
Os dois apps precisam ter a mesma assinatura e o mesmo nome (`app.refrigeracao.campo`), senão não conversam.

## Frente A: aparelhos de verdade

### Instalar

1. Celular: baixar o APK de teste e instalar **por cima** do app. Não desinstalar: apagaria os dados.
2. Relógio: no app do celular, Aparelhos › Relógio, marcar "Mostrar versões de teste" e tocar em "Atualizar relógio".
3. Se a instalação for recusada, parar e avisar.

Este APK não troca a parte web sozinho. Para voltar à versão oficial, instalar o próximo APK oficial por cima.

### Conferir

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

## Frente B: auditoria e emulador

### Regras

- Não alterar `main` nem `claude/nifty-sagan-pw0hu2`, não mesclar o PR, não publicar versão, não rodar os workflows.
- Não corrigir o código. O resultado é um relatório em `docs/auditorias/relogio-antigravity.md`, no ramo
  `antigravity/auditoria-relogio`, em português. Quem corrige é a sessão do PR 158, para as duas frentes não se atropelarem.
- Não usar os aparelhos do técnico: eles são da frente A.
- Não copiar senha nem chave para o relatório.
- Só achado relevante, com arquivo e linha, passos para repetir, o que apareceu e o que devia aparecer. Gosto e estilo ficam fora.
- Dizer o que não deu para testar. Não marcar como aprovado o que não rodou.

### Auditar

Ler antes `relogio/PROTOCOLO.md` e o fim de `docs/superpowers/plans/2026-12-25-relogio-entrega1-testes-no-celular.md` (o que a
revisão anterior já achou e corrigiu; não repetir). Procurar principalmente:

1. Teste de estanqueidade ou vácuo **aprovado sem medição suficiente** (`src/core/testesCampo.ts`). É a falha mais grave possível.
2. Leitura elétrica velha, congelada ou de mentira parecendo leitura de agora (`temas/comum/VisorAlicate.kt`, `dados/Celular.kt`).
3. Alarme que não toca, ou que toca sem motivo.
4. Serviço, notificação e bateria: algo que fica ligado sem precisar, ou que o Android encerra com a tela apagada
   (`android/app/src/main/java/.../InstrumentosService.java`, `RelogioPlugin.java` e o serviço do relógio).
5. Diferença entre o que o celular manda e o que o relógio entende.

### Emulador

1. Um emulador de celular com Google Play e um de Wear OS, emparelhados pelo Android Studio (Device Manager › Pair Wearable).
2. Instalar neles os mesmos APKs da frente A, sem montar de novo.
3. No celular: Mais › Ajustes, ligar **Modo de teste dos instrumentos**. Manifold, vacuômetro e alicate de mentira passam a mandar
   leituras. Ligar cada um na tela dele.
4. Fazer as linhas 1, 2, 4 e 7 da tabela acima (o emulador não vibra: conferir a notificação).
5. Passar pelas 11 páginas do relógio nos dez temas, em tela redonda pequena e grande, com o texto Normal e Máximo. Procurar
   texto cortado, encostado ou ilegível. Guardar foto só do que estiver errado.
6. Fechar e reabrir cada app no meio de um teste; girar entre com e sem conexão.
7. Se os dois emuladores não conversarem, registrar e seguir com a auditoria e as telas em demonstração.

Emulador não prova Bluetooth, consumo de bateria, vibração nem alcance do sinal.
