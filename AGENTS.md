# AGENTS.md · Orientação comum para agentes de IA

Vale para qualquer agente (Claude Code, Codex, Gemini, Antigravity ou outro). O responsável pelo projeto e quem autoriza é o **Júlio**.

App de campo para refrigeração e ar-condicionado: Preact + Vite + TypeScript, no Android com Capacitor. Visão geral e comandos no [`README.md`](README.md).

## Leia só o que a tarefa pede

| Tarefa | Leia |
|---|---|
| Qualquer uma | Este arquivo |
| Simulador em Vulkan | [`09-HANDOFF.md`](docs/simulador-vulkan/09-HANDOFF.md); os demais documentos da pasta, só os que ele ou a tarefa citarem |
| BCCT (branches `bcct/**`) | O `AGENTS.md` e o `CLAUDE.md` **da própria branch**, que valem mais que este arquivo para aquela frente |
| Teoria e regras de cálculo | [`docs/teoria/`](docs/teoria/README.md) |
| Outras | O documento do assunto em `docs/` |

## Regras

1. **A BCCT é a fonte científica oficial** (`src/core/`, `src/data/`, `docs/teoria/` e, nas branches dela, `bcct/` e `docs/bcct/`). Fórmula, faixa ou limite só muda com aprovação do Júlio e com teste. Resposta de IA não é fonte: não invente valor, referência nem medição; escreva "a confirmar".
2. **Frentes independentes.** Trabalhe só nos arquivos da sua frente e não altere o que outra está fazendo (BCCT, simulador, relógio em `relogio/`, app).
3. **Um agente por branch.** Antes de trabalhar, `git fetch` e confira se a branch mudou. Nunca faça *squash*, *rebase* nem *push* forçado em branch compartilhada.
4. **Autorização antes de merge e publicação.** Um *push* em `main`, `app-android`, `novidades`, `claude/project-thread-kz9m3m` ou `claude/project-thread-tyawsw` publica o app e o APK ([`apk.yml`](.github/workflows/apk.yml)), mesmo que só mude documentos. APK de teste também pede autorização. Uma autorização vale só para o que nomeia.
5. **Mudança que chega ao app** leva entrada em [`src/ui/novidades.ts`](src/ui/novidades.ts), com o número do próximo APK.
6. **Repositório público:** nunca registre chaves, senhas nem dados pessoais.
7. **Português do Brasil** em commits e documentos. Ao fechar uma tarefa, registre o que mudou, o que foi e o que não foi verificado, e o próximo passo (no simulador, `08` e `09`). Nada essencial pode ficar só na conversa.
8. **Antes de dizer que está pronto:** `npm test` e, se o código mudou, `npm run build`.

9. **Atualização e publicação:** antes de liberar qualquer versão, siga [`docs/atualizacao/PROTOCOLO-PUBLICACAO.md`](docs/atualizacao/PROTOCOLO-PUBLICACAO.md). Histórico, build aprovado e download não comprovam instalação. Não declare atualização concluída sem evidência da versão efetivamente executada; se faltar teste de ponta a ponta, informe a restrição e peça autorização para publicar.
