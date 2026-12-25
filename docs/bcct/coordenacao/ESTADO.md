# Estado da coordenação · Etapa R

Leia primeiro: [`CLAUDE.md`](../../../CLAUDE.md), este arquivo e o [BCCT-16](../BCCT-16-PROTOCOLO-MULTIAGENTE.md). Só o integrador (Claude Code) edita este arquivo. Atualizado em 2026-12-25.

| Item | Situação |
|---|---|
| Fase | **0 · Base**, executada; espera o aceite do Júlio |
| Branch de integração | `bcct/r-integracao` |
| Último commit integrado | `01c8ed4`: `2640281` (PR #115) + `main` em `e2c1af1` |
| Base comum (B0) | O último commit da Fase 0 em `bcct/r-integracao`, depois do aceite |
| Frente R-A (Claude Code) | Não iniciada; branch `bcct/r-a-bancada` ainda não criada |
| Frente R-B (Antigravity) | Não iniciada; branch `bcct/r-b-oraculos` ainda não criada |
| Próxima tarefa | Nenhuma autorizada. Proposta: Fase 1, contratos C2, C3, C4 e C6 |

## Decisões pendentes do Júlio

Numeração do BCCT-16 §8:

- **2.** Se a auditoria externa cobriu `2640281` (PR #115) ou só `e63e020` (PR #95).
- **3.** Registro formal da aprovação da etapa L.
- **4.** Divisão R-A / R-B com os seis ajustes.
- **5.** Conjunto reservado vazio no início, com guarda do Júlio fora deste repositório, que é público.
- **6.** CI de validação para `bcct/**` e `AGENTS.md`.
- **7.** Papel de integrador e autorização de cada merge.

## Não fazer

- Nenhum merge ou push na `main`: ele publica o app.
- Não mexer nos PRs #92, #94, #95 e #115 nem em `feat/simulador-vulkan`.
- Não iniciar a Fase 1 sem autorização.

## Histórico

| Data | Agente | Evento |
|---|---|---|
| 2026-12-25 | Claude Code | Fase 0: branch criada, `main` incorporada, protocolo registrado |
