# Resposta à auditoria do relógio (Frente B)

Relatório: `docs/auditorias/relogio-antigravity.md` (ramo `antigravity/auditoria-relogio`). Cada achado foi conferido no código.

| Nº | O que era | Situação |
|---|---|---|
| 1 | Pressão velha do vacuômetro parecia nova quando só a temperatura chegava | Corrigido, com teste |
| 2 | Leitura velha do alicate sem aviso | Corrigido: a idade conta desde o alicate e vale também no Bluetooth |
| 3 | Leitura de passagem durante a troca de função | Corrigido na ligação com o relógio; sem teste automático |
| 4 | Números congelados sem sinal | Corrigido: viram `--` em todos os temas; aviso também no Mostrador e na Tile. A Estanqueidade também não diz mais "Estável" sem sinal |
| 5 | Alarme mudo na segunda máquina | Corrigido, com teste |
| 6 | Aviso podia se perder com a tela apagada; notificação negada em silêncio | Corrigido; a página Alertas mostra "Notificações desligadas". Conferir no aparelho |
| 7 | Serviço preso depois de fechar o app do celular | Corrigido. Conferir no aparelho |
| 8 | Serviço desligava com teste rodando sem instrumento | Corrigido, com teste |
| 9 | Laço de 1 s no relógio fora da tela | Corrigido. O sinal de vida a cada 3 s sem instrumento fica para a entrega 2 (muda o protocolo) |
| 10 | Fila de envios, campos sem sincronização, executores abertos | Corrigido. Pedir permissão de notificação no **celular** ficou de fora: o serviço funciona sem ela |
| 11 | Teste podia começar com ajuste antigo; ajuste recusado em silêncio | Corrigido, com teste |
| 12 | Queda de sinal nova se perdia | Corrigido, com teste |
| 13 | Resposta do comando se perdia no meio de um envio | Corrigido, com teste |
| 14 | Gráfico e nome do lado mudavam no meio do teste | Corrigido, com teste |
| 15 | Vacuômetro não congela o valor final | Mantido: o técnico precisa ver o vácuo ao vivo depois do teste. O resultado fica em Alertas |

## Conferir no aparelho ou no emulador

- Fechar o app do celular pela lista de recentes com instrumento ligado: a notificação "Instrumentos conectados" some (7).
- Começar um teste, desligar o instrumento por mais de 10 min com a tela apagada: chega "Teste inconclusivo" (8).
- Negar as notificações do relógio: aparece o aviso em Alertas (6).
- Afastar o relógio até perder o sinal: os números viram `--` em todas as páginas (4).
