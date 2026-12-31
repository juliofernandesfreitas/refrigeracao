# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **2 · Paralelo**, aberta pelo Júlio em 2026-12-25. A Fase 1 está encerrada; as fases 3 e 4 não foram abertas |
| Base comum (B0) | `f72a7dc`, em `bcct/r-integracao`, aceita pelo Júlio |
| Frente R-A (Claude Code) | Contratos **0.3 em vigor**; GRZ-0013 a 0024, propagação de incerteza, gerador do banco sintético e métricas integrados. Contrato C8, da máquina sem falha, integrado **como proposta**: não vale para documento real |
| Frente R-B (Antigravity) | **Ativa:** o Júlio informou a volta em 2026-12-25. Entregou a [fila F2-RB-2](tarefas/F2-rb-2-fila-acumulada.md) (PR #175, **não integrado**). Tarefa: [F2-RB-3](tarefas/F2-rb-3-ajustes-da-tabela.md), cinco ajustes na tabela de sentidos |
| Integração | Cada merge em `bcct/r-integracao` depende de autorização do Júlio |
| Sessão integradora | Uma só publica em `bcct/r-integracao`: a do Claude Code que abriu os PRs #154 e #155 (`session_01AfHunu9yqKt9rb8g2SPfvS`), autorizada pelo Júlio em 2026-12-25. Outra sessão propõe a mudança ao Júlio e não faz push nesta branch |
| CI | `.github/workflows/bcct.yml`: só valida |

## Auditoria externa: questão encerrada

Confirmado pelo Júlio em 2026-12-25: a auditoria externa contemplou o commit **`2640281`** (PR #115), e não somente o `e63e020` (PR #95). A etapa L está **aprovada com ressalvas**. A suíte completa **não** foi reexecutada independentemente pelo ChatGPT (RSV-0072, aberta). Não perguntar de novo ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8).

## Agora

1. **R-A:** segue no que não depende da R-B: gerador do banco sintético e métricas integrados (PR #164), só com dados fictícios. O que resta da bancada depende da tabela de sentidos e dos valores da máquina sem falha (RSV-0092). V1 a V6 (RSV-0088 e RSV-0089) ficam para antes do primeiro documento real.
2. **Integração:** a cada entrega da R-A, acrescenta à fila o que a R-B precisa conferir.
3. **Antigravity:** a [fila F2-RB-2](tarefas/F2-rb-2-fila-acumulada.md), começando pela tabela de sentidos (PQ-03), que é o caminho crítico. A sessão integradora não a escreve, porque já leu o diagnóstico que a tabela vai conferir.

As decisões do Júlio estão no [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8.

## Não fazer

- Nenhum merge ou push na `main`: ele publica o app.
- Não mexer nos PRs #92, #94, #95 e #115 nem em `feat/simulador-vulkan`.
- Não congelar oráculos nem executar a bancada contra o diagnóstico: é a Fase 3, que não foi aberta.

## Histórico

| Data | Agente | Evento |
|---|---|---|
| 2026-12-25 | Claude Code | Fase 0: branch criada, `main` incorporada, protocolo registrado (`f72a7dc`) |
| 2026-12-25 | Júlio | Aceitou a base e abriu a Fase 1 com as recomendações 3 a 7 |
| 2026-12-25 | Claude Code | CI, `AGENTS.md` e correção da RSV-0079 (`4fa76ea`) |
| 2026-12-25 | Claude Code | Contratos da Fase 1, versão 0.1 (`7d1c106`, PR #155) |
| 2026-12-25 | Júlio | Confirmou que a auditoria externa cobriu `2640281`; L aprovada com ressalvas; aguardar a revisão do Antigravity antes da Fase 2 |
| 2026-12-25 | Júlio | Autorizou a regra da expansão científica (BCCT-16 §9, `00e641e`) e definiu a sessão integradora única |
| 2026-12-25 | Antigravity | Revisão dos contratos 0.1: 11 achados, 9 bloqueantes (`3288183`, PR #156) |
| 2026-12-25 | Claude Code, outra sessão, na R-A | Contratos 0.2 em resposta aos 11 achados (`151d201`) e a seis brechas achadas pela sessão integradora (`6d7729d`) |
| 2026-12-25 | Claude Code, integração | Conferência do `6d7729d`: `npm test` (1570), `tsc` e build passam; as seis brechas são recusadas. Não é revisão independente |
| 2026-12-25 | Antigravity | Segunda revisão, sobre o `6d7729d`: “aceitar com ajustes”, lacunas N1 a N7, duas de gravidade alta (`6df1f75`, PR #156) |
| 2026-12-25 | Claude Code, integração | Suíte da R-B reexecutada (1579 passam, 7 falhas esperadas) e as sete lacunas reproduzidas |
| 2026-12-25 | Claude Code, integração, a pedido do Júlio | Lacunas N1 a N7 corrigidas em `bcct/r-a-bancada` (`981cdfb`): `npm test` (1601), `npm run bcct` (493), `tsc` e build passam. Quem corrigiu também conferiu; a checagem de outra ferramenta é a da R-B |
| 2026-12-25 | Antigravity | Checagem do `981cdfb`: “aceitar”; N1 a N7 fechadas nos casos relatados, A1 a A7 como ressalvas (`843ac63`, PR #156) |
| 2026-12-25 | Claude Code, integração | A1 a A7 reproduzidos. Ensaio da junção de integração, R-A e R-B: 1617 testes passam, 7 falhas esperadas; `tsc` e build passam |
| 2026-12-25 | Júlio | Aceitou os contratos 0.2 com as quatro decisões e autorizou juntar os PRs #155 e #156 |
| 2026-12-25 | Claude Code, integração | PRs #155 e #156 integrados com commit de mesclagem; RSV-0080 a RSV-0087 abertas; BCCT-14, 15 e 16 atualizados |
| 2026-12-25 | Júlio | Abriu a Fase 2, começando pela correção das RSV-0083 a 0087 |
| 2026-12-25 | Claude Code, R-A | Contratos 0.3, RSV-0087 e três GRZ (`71e4bc2` e `2ad5e96`, PR #160) |
| 2026-12-25 | Antigravity | F2-RB-1, partes 1 e 2: 0.3 “aceitar”, V1 a V6 como ressalvas (`dd26c75`), e dez fontes (`41e9c57`, PR #161) |
| 2026-12-25 | Claude Code, integração, por ordem do Júlio | Comparação com Wilson (1927) refeita e descrição de três equações corrigida (`42b229c`). Nove das dez fontes reabertas, com o mesmo hash |
| 2026-12-25 | Júlio | Aceitou os contratos 0.3 e autorizou juntar os PRs #160 e #161 |
| 2026-12-25 | Claude Code, integração | PRs #160 e #161 integrados com commit de mesclagem; RSV-0081 e RSV-0083 a 0087 corrigidas, à espera de reverificação; RSV-0088 a RSV-0090 abertas |
| 2026-12-25 | Claude Code, R-A | GRZ-0016 a 0024 (`9f35645`) e propagação de incerteza (`487dcdc`), PR #162 |
| 2026-12-25 | Júlio | Autorizou juntar o PR #162 |
| 2026-12-25 | Claude Code, integração | PR #162 integrado (`40dc2ec`), sem revisão cruzada; RSV-0080 corrigida, à espera de reverificação; RSV-0091 aberta |
| 2026-12-25 | Júlio | Decidiu esperar o Antigravity na R-B: pular o que depende dela e acumular a conferência numa fila |
| 2026-12-25 | Claude Code, integração | Fila F2-RB-2 criada |
| 2026-12-25 | Claude Code, R-A | Gerador do banco sintético (`4d64fb5`) e métricas (`087fbfd`), PR #164 |
| 2026-12-25 | Júlio | Autorizou juntar o PR #164 |
| 2026-12-25 | Claude Code, integração | PR #164 integrado (`85fde82`), sem revisão cruzada; RSV-0092 aberta |
| 2026-12-25 | Claude Code, R-A | Contrato C8, da máquina sem falha, proposto a pedido do Júlio (`a7c7701`, PR #171). Não está em vigor |
| 2026-12-25 | Júlio | Autorizou juntar o PR #171, com o C8 ainda como proposta |
| 2026-12-25 | Claude Code, integração | PR #171 integrado (`a83ea40`), sem revisão cruzada; RSV-0093 aberta |
| 2026-12-25 | Júlio | Informou que o Antigravity voltou |
| 2026-12-25 | Claude Code, integração | Frente R-B reaberta. A fila passou a listar todos os lugares que repetem a matriz do diagnóstico, não só o código |
| 2026-12-25 | Antigravity | Fila F2-RB-2 entregue: tabela de sentidos v1, máquina sem falha, sete fontes e 14 defeitos da R-A (`1b680c4`, PR #175) |
| 2026-12-25 | Claude Code, integração | Entrega conferida nos PDFs: 192 magnitudes e 22 valores de referência conferem; cinco ajustes pedidos na F2-RB-3 |
| 2026-12-31 | Júlio | Autorizou trazer a `main` para `bcct/r-integracao`, com as versões da BCCT de `AGENTS.md` e `CLAUDE.md`. Os 14 achados da R-B no código da R-A ficam para decisão separada |
| 2026-12-31 | Claude Code, integração | `main` (`fa596df`) incorporada em `d3e7fc1`. [Lista dos 14 achados](revisoes/F2-achados-na-r-a-para-decisao.md), com evidência e proposta; nada corrigido |
