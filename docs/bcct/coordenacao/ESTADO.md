# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **1 · Contratos**, aberta pelo Júlio em 2026-12-25 |
| Base comum (B0) | `f72a7dc`, em `bcct/r-integracao`, aceita pelo Júlio |
| Frente R-A (Claude Code) | Contratos C2, C3, C4, C6 e C7 (lacre) na versão **0.2**, commit `981cdfb` de `bcct/r-a-bancada` (PR #155, rascunho), com as lacunas N1 a N7 corrigidas. Espera o aceite do Júlio |
| Frente R-B (Antigravity) | Primeira revisão entregue (`3288183`, PR #156): 11 achados, parecer “requer ajustes”. [Segunda revisão](tarefas/F1-segunda-revisao-dos-contratos.md) entregue (`6df1f75`, PR #156): parecer “aceitar com ajustes”, 7 achados resolvidos, 4 em parte e 7 lacunas novas (N1 a N7). [Checagem de N1 a N7](tarefas/F1-checagem-n1-n7.md) entregue (`843ac63`): parecer “aceitar”, com sete casos de borda (A1 a A7) propostos como ressalvas. A pesquisa e os oráculos são da Fase 2 e ainda não foram liberados |
| Integração | Cada merge em `bcct/r-integracao` depende de autorização do Júlio |
| Sessão integradora | Uma só publica em `bcct/r-integracao`: a do Claude Code que abriu os PRs #154 e #155 (`session_01AfHunu9yqKt9rb8g2SPfvS`), autorizada pelo Júlio em 2026-12-25. Outra sessão propõe a mudança ao Júlio e não faz push nesta branch |
| CI | `.github/workflows/bcct.yml`: só valida |

## Auditoria externa: questão encerrada

Confirmado pelo Júlio em 2026-12-25: a auditoria externa contemplou o commit **`2640281`** (PR #115), e não somente o `e63e020` (PR #95). A etapa L está **aprovada com ressalvas**. A suíte completa **não** foi reexecutada independentemente pelo ChatGPT (RSV-0072, aberta). Não perguntar de novo ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8).

## Agora

Os contratos 0.2 esperam o **aceite do Júlio**. A Fase 2 só começa depois disso.

- **Ordem dos merges, se autorizados:** PR #155 e depois #156, em `bcct/r-integracao`. A junção das três branches foi ensaiada e passa inteira.
- **Para o aceite:** quatro decisões do Júlio, que ele deixou para o aceite, no fim de `revisoes/F1-resposta-r-a.md`, na branch `bcct/r-a-bancada`.
- **Na integração:** o integrador atualiza o BCCT-16 (§5 e §7, por causa do C7) e abre no quadro as ressalvas propostas: grandezas sem GRZ, Wilson (1927) sem fonte aberta, autoria e lacre declarados, não provados, e os casos de borda A1 a A7 da R-B (`F1-checagem-n1-n7-por-r-b.md`, na branch `bcct/r-b-oraculos`).

## Não fazer

- Nenhum merge ou push na `main`: ele publica o app.
- Não mexer nos PRs #92, #94, #95 e #115 nem em `feat/simulador-vulkan`.
- Não começar a Fase 2 (bancada, oráculos, pesquisa) sem o aceite dos contratos pelo Júlio.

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
