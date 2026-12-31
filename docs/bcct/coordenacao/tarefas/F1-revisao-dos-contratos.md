# Tarefa F1-RB · Revisão cruzada dos contratos

**Frente:** R-B (Antigravity) · **Autorizada pelo Júlio** na abertura da Fase 1, em 2026-12-25 · **Não inclui** pesquisa, oráculos nem dados reais: isso é da Fase 2.

## Preparação

1. Leia `AGENTS.md`, `CLAUDE.md`, `docs/bcct/coordenacao/ESTADO.md`, o BCCT-16 e `docs/bcct/coordenacao/contratos.md`.
2. Trabalhe numa worktree separada, com a branch `bcct/r-b-oraculos` criada de `origin/bcct/r-a-bancada`.
3. Rode `npm install`, `npm test` e `npx tsc --noEmit -p .`. Anote o commit exato que revisou.

## O que fazer

1. **Reexecutar** os testes e registrar a saída.
2. **Atacar os contratos.** Tente criar um documento errado que passe e um documento correto que seja recusado. Escreva cada caso como teste em `tests/bcct/adversariais-r/contratos.test.ts`. Um teste que falha é um achado: deixe-o descrito na revisão, com o resultado obtido.
3. **Conferir se servem para o seu trabalho.** Pense na literatura de falhas implantadas e em especificações reais de instrumentos: que informação necessária não cabe na C3 ou na C4?
4. **Conferir os fundamentos na fonte:** as conversões da C4 no JCGM 100 e o intervalo de Wilson. Cite seção e página que você abriu; o que não abrir fica “a confirmar”.
5. **Responder:**
   - a lista de indicadores da C3 basta para a PQ-03?
   - as condições da C3 separam os casos que a literatura separa?
   - o intervalo para casos simulados em grade deve usar outro método?

## Entrega

- `docs/bcct/coordenacao/revisoes/F1-contratos-por-r-b.md`, com: ferramenta e modelo usados, commit revisado, comandos e resultados, achados (gravidade, reprodução, proposta) e parecer: aceitar, aceitar com ajustes ou recusar.
- Pull request em rascunho de `bcct/r-b-oraculos` para `bcct/r-integracao`.
  Até os contratos serem integrados, ele também mostra os commits da R-A: é esperado.

## Limites

- Não altere `tools/bcct/`, `bcct/esquemas/`, `src/` nem os testes existentes. Proponha a mudança na revisão.
- Nenhum valor, fonte ou resultado inventado.
- Concordância entre agentes de IA não é validação científica.
