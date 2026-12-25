# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **1 · Contratos**, aberta pelo Júlio em 2026-12-25 |
| Base comum (B0) | `f72a7dc`, em `bcct/r-integracao`, aceita pelo Júlio |
| Frente R-A (Claude Code) | Contratos C2, C3, C4 e C6 escritos na branch `bcct/r-a-bancada` (versão 0.1, `7d1c106`, PR #155, rascunho). Espera a revisão da R-B |
| Frente R-B (Antigravity) | **Tarefa autorizada: revisar os contratos**, na branch `bcct/r-b-oraculos`, criada a partir de `bcct/r-a-bancada`. A pesquisa e os oráculos são da Fase 2 e ainda não foram liberados |
| Integração | Cada merge em `bcct/r-integracao` depende de autorização do Júlio |
| Sessão integradora | Uma só publica em `bcct/r-integracao`: a do Claude Code que abriu os PRs #154 e #155 (`session_01AfHunu9yqKt9rb8g2SPfvS`), autorizada pelo Júlio em 2026-12-25. Outra sessão propõe a mudança ao Júlio e não faz push nesta branch |
| CI | `.github/workflows/bcct.yml`: só valida |

## Auditoria externa: questão encerrada

Confirmado pelo Júlio em 2026-12-25: a auditoria externa contemplou o commit **`2640281`** (PR #115), e não somente o `e63e020` (PR #95). A etapa L está **aprovada com ressalvas**. A suíte completa **não** foi reexecutada independentemente pelo ChatGPT (RSV-0072, aberta). Não perguntar de novo ([BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md), §8).

**Agora:** o Júlio encaminha os contratos da Fase 1 ([PR #155](https://github.com/juliofernandesfreitas/refrigeracao/pull/155)) ao Antigravity, para revisão independente. A Fase 2 só começa depois do resultado.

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
