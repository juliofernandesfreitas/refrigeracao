# Tarefa F2-RB-1 · Conferência dos contratos 0.3, fontes e tabela de sentidos

**Frente:** R-B (Antigravity) · **Commit a conferir:** `2ad5e96`, em `bcct/r-a-bancada` ([PR #160](https://github.com/juliofernandesfreitas/refrigeracao/pull/160)) · A tarefa vale quando o Júlio a encaminhar.

> **Situação em 2026-12-25:** partes 1 e 2 entregues e integradas (PR #161); a §3 da parte 2 foi refeita pela sessão integradora. A parte 3 passou para a [fila F2-RB-2](F2-rb-2-fila-acumulada.md), itens 6 e 7: antes dela, leia lá o que não consultar.

São três partes. **Entregue a parte 1 primeiro**, com push próprio: a R-A depende dela. As partes 2 e 3 vêm depois, em commits separados.

## Preparação

`git fetch origin`. Na branch `bcct/r-b-oraculos`, `git merge origin/bcct/r-a-bancada`, sem rebase nem `--force`. Confira que o commit incorporado é o `2ad5e96`; se for outro, pare e avise o Júlio. Depois, `npm ci` e `npm test`: **oito falhas são esperadas** (seis no seu arquivo, duas da integração). Qualquer outra é achado.

## Parte 1 · Conferir a correção de A1 a A7 e as três grandezas

1. Leia `docs/bcct/coordenacao/revisoes/F2-casos-de-borda-r-a.md` e `contratos.md`.
2. Para cada caso, A1 a A7: resolvido, em parte ou não resolvido, com o motivo.
3. Atualize `tests/bcct/adversariais-r/contratos.test.ts`. Há uma proposta no relato; não é obrigatório segui-la.
4. Ataque as regras novas dos dois lados: documento errado que passa e documento correto que é recusado. Pontos prováveis: a tabela de limites por família e transformação; o nome que separa valor de temperatura de diferença; `superado` com exigência de congelado.
5. Abra a brochura do SI e confira as páginas citadas em GRZ-0013, GRZ-0014 e GRZ-0015.
6. Diga se aceita a versão 0.3.

## Parte 2 · Fontes das definições que faltam (RSV-0080 e RSV-0081)

Procure fonte **que você consiga abrir** para a definição de: pressão manométrica e diferença de pressão; potência elétrica ativa; capacidade frigorífica; vazão mássica; COP; umidade relativa e umidade absoluta. E o artigo de Wilson (1927), do intervalo.

- Registre em `bcct/fontes/` só o que foi aberto, com edição, acesso, hash e páginas conferidas. O que não abrir fica como “a confirmar” na revisão, sem página nem valor.
- Não crie GRZ: indique a definição, a unidade e a página, e a R-A cria.

## Parte 3 · Tabela de sentidos das falhas (PQ-03, contrato C3)

Leia a PQ-03 no `docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md`. A tabela diz, para cada falha, se cada indicador aumenta, diminui ou não muda, em que condições e com que fonte.

- **Não use nem consulte a matriz do app** (`src/core/diagnostico.ts`): a tabela serve para conferi-lo, e copiá-lo a tornaria circular.
- Prioridade: estudos experimentais com falha induzida. Separe por tipo de expansão (capilar, VET) e pelo controle da vazão de ar.
- Comece pequeno: duas falhas bem documentadas (por exemplo, carga de refrigerante baixa e baixa vazão de ar no condensador) valem mais que dez sem fonte. É ordem de trabalho, não limite da pesquisa.
- Sem evidência, escreva `sem-evidencia`. Procure e registre evidência contrária.
- Entregue como `proposto`, em `tools/bcct/oraculos/`, com a versão no nome. Não congele.

## Entrega

- `docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md`: ferramenta e modelo (ou “não exposto pelo ambiente”), commit, comandos e resultados, situação de cada caso, achados novos com reprodução e parecer sobre a 0.3.
- Push só em `bcct/r-b-oraculos` e PR em rascunho para `bcct/r-integracao`. Liste as falhas que restarem e o motivo de cada uma; não pule nem apague teste.

## Limites

- Não altere `tools/bcct/bancada/`, `bcct/esquemas/`, `bcct/grandezas/`, `tests/bcct/bancada/`, `src/`, o quadro nem o Observatório. Proponha por escrito.
- Nenhum valor, fonte, página ou resultado inventado. Resposta de IA não é fonte, e concordância entre agentes de IA não é validação científica.
- Repositório público: cite e parafraseie; não copie tabelas nem textos de normas, livros ou artigos.
