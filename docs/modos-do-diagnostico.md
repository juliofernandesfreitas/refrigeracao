# Modos do diagnóstico (ligar e desligar)

Pedido do Júlio (2026-12-17): poder usar o app só como instrumento de medição, sem sugestões nem avisos do motor de diagnóstico.
Não muda nenhuma fórmula, faixa ou regra de falha de [teoria/regras-em-uso.md](teoria/regras-em-uso.md); só decide **quando o motor de hipóteses de falha roda**.

## Os três modos

| Modo | O que acontece |
|---|---|
| **Instrumentação** | Só medição. Nenhuma hipótese de falha é calculada nem mostrada (nem no Diagnóstico, nem no simulador ao vivo, nem nas verificações de 5 minutos da gravação). O cartão do relato do cliente, o Contestar, o Debater com IA e o simulador do circuito no Resultado ficam escondidos. |
| **Diagnóstico manual** | O Resultado mostra só medições e alarmes, com o botão **Diagnosticar**. O motor roda no toque (e quando o técnico contesta uma hipótese). Depois do pedido, as hipóteses ficam como no momento do pedido; se as leituras mudarem, aparece "Atualizar diagnóstico". Medições e alarmes continuam sempre os de agora. |
| **Diagnóstico automático** | Comportamento de sempre (padrão): o motor roda a cada leitura e nas verificações de 5 minutos. |

Onde escolher: **Mais › Diagnóstico** (configurações gerais) e o seletor de três botões no topo das leituras do Diagnóstico e em Aparelhos (Ao vivo, Gráfico e Vácuo). A escolha fica em `localStorage` (`refrigeracao.modoDiagnostico.v1`, entra na cópia de dados) e volta depois de fechar o app. Valor desconhecido volta para o automático.

## O que nunca muda, em nenhum modo

Bluetooth do manifold e do vacuômetro, gravação automática e armazenamento das leituras, gráficos, cálculos termodinâmicos, SA e SR (e os indicadores contra as faixas editáveis), pressão/temperatura/vácuo, alarmes operacionais e críticos (golpe de líquido, descarga quente, CTOA, queda no filtro, vácuo parado, conexão caída, bateria), histórico de medições e atendimentos já salvos. Trocar de modo só grava a própria chave: não desconecta instrumento nem apaga leitura.

## Como o motor é suspenso de verdade

- `src/core/modoDiagnostico.ts`: tipos e regras puras (padrão automático).
- `src/ui/modoDiagnostico.ts`: armazenamento + `useModoDiagnostico()`; o código de segundo plano lê `modoDiagnostico()` na hora.
- `medirSemDiagnostico()` (`src/core/contestacao.ts`): mesma conta de SA, SR, indicadores e alarmes de `diagnosticarContestado()`, sem chamar `hipoteses()`.
- `calcularResultado(..., comDiagnostico)` (`src/ui/leituras.ts`): usado com `false` fora do automático (tela de leituras, simulador ao vivo; ao salvar/comparar só roda o motor no automático ou no manual depois do pedido).
- `ContextoVerificacao.diagnostico` (`src/core/avisosGravacao.ts`): `false` nos modos Instrumentação e Manual; a verificação de 5 minutos mantém SA/SR contra as faixas e os alarmes, sem hipóteses.
- `tests/modo-diagnostico-motor.test.ts` espia `hipoteses()` e prova que ela não é chamada fora do automático.

No modo manual, atendimentos salvos antes de pedir o diagnóstico ficam com a falha em branco (`resumo.falha = null`); depois do pedido, a falha entra como no automático.

## Alertas separados

Cada item das verificações de 5 minutos tem `origem`: `operacional` (alarmes e limites) ou `diagnostico` (sugestão de falha). Na tela, as sugestões ficam num bloco à parte ("Sugestão do diagnóstico", marca azul); só os alarmes fazem o celular vibrar e contam no título "possíveis problemas". Verificações guardadas antes desta mudança não têm o campo e contam como operacionais. No Resultado, os alarmes (faixa vermelha/amarela no topo) já eram separados do cartão "Diagnóstico provável".

## Fora do escopo (não mexi)

O Simulador da aba Consulta (laboratório) continua igual: o técnico abre de propósito e o cenário dele não é uma sugestão do motor de hipóteses.
