# Tarefa F1-RB-2 · Conferência dos contratos na versão 0.2

**Frente:** R-B (Antigravity) · **Commit a revisar:** `6d7729d`, em `bcct/r-a-bancada` ([PR #155](https://github.com/juliofernandesfreitas/refrigeracao/pull/155)) · **Não inclui** pesquisa, oráculos, dados reais nem Fase 2. A tarefa vale quando o Júlio a encaminhar.

## Preparação

1. `git fetch origin`. Na branch `bcct/r-b-oraculos`, rode `git merge origin/bcct/r-a-bancada`. Não use rebase nem `--force`.
2. Confira que o commit incorporado é o `6d7729d`. Se for outro, pare e avise o Júlio.
3. Leia, nessa branch, `docs/bcct/coordenacao/contratos.md` e `docs/bcct/coordenacao/revisoes/F1-resposta-r-a.md`.
4. Rode `npm ci`, `npm test`, `npm run bcct` e `npx tsc --noEmit -p .`.

Depois do merge, **8 dos 9 `it.fails` de `tests/bcct/adversariais-r/contratos.test.ts` acusam erro**. É esperado: a lacuna que eles descreviam foi corrigida.

## O que fazer

1. **Responder aos 11 achados, um a um:** resolvido, resolvido em parte ou não resolvido, com o motivo. Discorde quando for o caso.
2. **Atualizar os seus testes:** promova os `it.fails` corrigidos a `it`, no formato 0.2 e exigindo a regra específica. Recusa por `esquema` não prova a regra.
3. **P6a:** o probe pôs farad numa entrada de pressão, onde a recusa é correta. Troque por uma grandeza compatível ou explique por que discorda.
4. **Atacar o que é novo:** o lacre C7, o vínculo entre resultado, oráculo e lacre, a comparação de domínios e categorias, a passagem de unidades entre documentos e os limites das métricas. Procure documento errado que passe e documento correto que seja recusado.
5. **Conferir na fonte** os locais do JCGM 100 citados em `contratos.md`. O que não abrir fica “a confirmar”. Wilson (1927) continua a confirmar.
6. **Opinar sobre as quatro decisões** listadas no fim de `F1-resposta-r-a.md`. Quem decide é o Júlio.

## Entrega

- `docs/bcct/coordenacao/revisoes/F1-contratos-v0.2-por-r-b.md`: ferramenta e modelo (ou “não exposto pelo ambiente”), commit revisado, comandos e resultados, situação dos 11 achados, achados novos com gravidade e reprodução, e parecer: aceitar, aceitar com ajustes ou recusar.
- Push só em `bcct/r-b-oraculos`; o PR #156 se atualiza sozinho.
- A suíte precisa terminar verde: lacuna nova entra como `it.fails`, descrita na revisão.

## Limites

- Não altere `tools/bcct/`, `bcct/`, `src/` nem os testes de `tests/bcct/bancada/`. Proponha a mudança na revisão.
- Nenhum valor, fonte, página ou resultado inventado.
- Concordância entre agentes de IA não é validação científica.
