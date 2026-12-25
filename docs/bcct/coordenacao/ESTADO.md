# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **1 · Contratos: encerrada** com o aceite do Júlio em 2026-12-25. A Fase 2 **não** foi aberta |
| Base comum (B0) | `f72a7dc`, em `bcct/r-integracao`, aceita pelo Júlio |
| Frente R-A (Claude Code) | Contratos C2, C3, C4, C6 e C7 (lacre), versão **0.2** (`981cdfb`), aceitos e integrados pelo PR #155. Sem tarefa aberta |
| Frente R-B (Antigravity) | Três revisões entregues (`3288183`, `6df1f75`, `843ac63`), a última com parecer “aceitar”, integradas pelo PR #156. Sem tarefa aberta: a pesquisa e os oráculos são da Fase 2 |
| Integração | Cada merge em `bcct/r-integracao` depende de autorização do Júlio |
| Sessão integradora | Uma só publica em `bcct/r-integracao`: a do Claude Code que abriu os PRs #154 e #155 (`session_01AfHunu9yqKt9rb8g2SPfvS`), autorizada pelo Júlio em 2026-12-25. Outra sessão propõe a mudança ao Júlio e não faz push nesta branch |
| CI | `.github/workflows/bcct.yml`: só valida |

## Auditoria externa: questão encerrada

Confirmado pelo Júlio em 2026-12-25: a auditoria externa contemplou o commit **`2640281`** (PR #115), e não somente o `e63e020` (PR #95). A etapa L está **aprovada com ressalvas**. A suíte completa **não** foi reexecutada independentemente pelo ChatGPT (RSV-0072, aberta). Não perguntar de novo ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8).

## Agora

Espera a decisão do Júlio sobre a **Fase 2**. Se ela for aberta:

1. As duas frentes atualizam as branches a partir de `bcct/r-integracao`.
2. A R-A corrige primeiro os casos de borda A1 a A7 (RSV-0083 a RSV-0086) e a contagem do Observatório (RSV-0087), antes do primeiro documento real, e a R-B confere e promove os `it.fails`.
3. A criação das GRZ que faltam (RSV-0080) precisa vir antes do primeiro congelamento.

As quatro decisões do aceite estão no [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8.

## Não fazer

- Nenhum merge ou push na `main`: ele publica o app.
- Não mexer nos PRs #92, #94, #95 e #115 nem em `feat/simulador-vulkan`.
- Não começar a Fase 2 (bancada, oráculos, pesquisa) sem a abertura da fase pelo Júlio: aceitar os contratos não a abriu.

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
