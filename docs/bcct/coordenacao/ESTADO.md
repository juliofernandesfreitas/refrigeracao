# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **1 · Contratos**, aberta pelo Júlio em 2026-12-25 |
| Base comum (B0) | `f72a7dc`, em `bcct/r-integracao`, aceita pelo Júlio |
| Frente R-A (Claude Code) | Contratos C2, C3, C4 e C6 escritos (versão 0.1, `7d1c106`, PR #155, rascunho). Espera a revisão da R-B |
| Frente R-B (Antigravity) | **Tarefa autorizada e em encaminhamento pelo Júlio: revisar os contratos**, na branch `bcct/r-b-oraculos`, criada a partir de `bcct/r-a-bancada`. A pesquisa e os oráculos são da Fase 2 e ainda não foram liberados |
| Integração | Cada merge em `bcct/r-integracao` depende de autorização do Júlio |
| CI | `.github/workflows/bcct.yml`: só valida |

## Auditoria externa (ChatGPT)

Contemplou o pacote correspondente ao commit `2640281` (PR #115), e não somente o `e63e020` (PR #95), segundo o Júlio em 2026-12-25. A suíte completa **não** foi reexecutada independentemente pelo ChatGPT (RSV-0072, aberta).

## Decisão pendente do Júlio

- Aceite dos contratos da Fase 1, depois da revisão da R-B.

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
| 2026-12-25 | Júlio | Confirmou o alcance da auditoria externa (`2640281`) e encaminhou os contratos ao Antigravity |
