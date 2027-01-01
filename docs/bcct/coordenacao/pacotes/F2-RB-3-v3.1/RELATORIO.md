# Relatório do pacote 3.1 · modelo e esforço fixados

## Por que o parâmetro não basta

Ensaio no Claude Code 2.1.358 verdadeiro, com API simulada, lendo o que cada pedido levava:

| Abertura | Depois de Shift+Seta ou Ctrl+X = |
|---|---|
| Sem nada, como no pacote 3 | começa em `medium`; sobe a `high` e a `xhigh` |
| Só `--model` e `--effort high` | começa em `high`; **sobe a `xhigh`** |
| Com as variáveis do pacote 3.1 | continua em `high` |

Por isso o nível vai também em `CLAUDE_CODE_EFFORT_LEVEL`, que a [documentação](https://code.claude.com/docs/en/model-config) põe acima do atalho, do comando e do parâmetro.

## O que mudou

| Pedido | Como ficou |
|---|---|
| Fixar modelo e esforço na abertura e nas retomadas | `--model claude-opus-5-6 --effort high` faz parte das travas usadas no teste de isolamento, na abertura, na retomada e na passagem de fase. Os valores ficam num só lugar, no `comum.ps1` |
| Impedir escalonamento | Variável de esforço fixada em `high`; ultrathink, workflows (de que o ultracode depende), modo rápido e trocas automáticas de modelo desligados. As variáveis do usuário, inclusive `MAX_THINKING_TOKENS`, são limpas antes. Nenhum modelo reserva é configurado |
| Registrar o que foi usado | O pedido vai em `sessao.json`, no relatório de isolamento e em cada abertura do diário. O **usado** é lido da conversa, resposta por resposta, e vai em `conversa-*.json`, no fechamento do diário e no `DEVOLUCAO.json` |
| Desvio | Resposta com outro modelo, outro esforço ou sem o registro para com o código 9 no fechamento, impede retomar e impede devolver |
| Versão mínima | Sobe de 2.1.248 para 2.1.316, a primeira em que o ultrathink pode ser desligado, segundo a [documentação](https://code.claude.com/docs/en/env-vars) |

## Testes, só os ligados ao ajuste

| Teste | Resultado |
|---|---|
| Regressão do ajuste, PowerShell 7.5 no Linux | 29 de 29, um deles com o Claude Code verdadeiro |
| A mesma, no Windows 11 ARM e no Windows Server x64, PowerShell 5.1 e 7 | 29 de 29 em cada um ([execução 53199455215](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/53199455215), commit `a6419c9`) |
| Ponta a ponta interativo no Linux, abertura e retomada, com Claude Code verdadeiro e API simulada; Shift+Seta, Ctrl+X =, “ultrathink” e “ultracode” nas duas | as 10 respostas em `claude-opus-5-6`, `high`, na mesma conversa |
| Pré-teste do ZIP definitivo, com Claude Code verdadeiro e API simulada | aprovado: 9 recusas e 2 acessos permitidos |
| Comparação com o pacote 3 | 598 arquivos iguais, 4 trocados |

Não foram repetidos a bateria completa do pacote 3, a auditoria, nem o teste do recebimento do JavaScript, que não mudou.

## Limites

- **Alt+P ainda troca o modelo**: não achei na documentação como desligar o atalho. O pacote detecta, não impede: a resposta já teria sido dada quando o script para. O LEIA-ME manda não usar.
- O script não acompanha a sessão enquanto ela está aberta. A conferência vem no fechamento.
- Os ensaios usam uma API simulada. Provam o que o Claude Code **pede** e registra, não o que o serviço faz por dentro. O registro de modelo e esforço é do próprio Claude Code.
- O modelo que o serviço cobra numa conta com login não foi testado: isso só ocorre na sessão do Júlio. O teste de isolamento confere o modelo antes de abrir.
- `-Autorizado` é a declaração de quem roda. O script não sabe que a fase 2 não foi liberada; o LEIA-ME diz.
- A pré-aprovação no Windows 11 do Júlio foi do pacote 3, conforme ele informou. O 3.1 refaz o teste de isolamento sozinho na abertura.
