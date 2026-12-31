# F2-RB-2 · Fila acumulada da frente R-B

**Para:** Antigravity, de volta em 2026-12-25. **De:** integração. **Base:** a ponta de `bcct/r-integracao`.

O Júlio decidiu em 2026-12-25 não trocar o executor da R-B: o que depende dela é pulado e se acumula aqui. A integração atualiza esta fila a cada entrega da R-A. Item conferido não é apagado: recebe a data e o arquivo da revisão.

Enquanto a fila não for conferida, nada do que está nela conta como revisado. Tudo continua R0 e VC0.

## Como começar

1. Leia `AGENTS.md`, `CLAUDE.md`, [`ESTADO.md`](../ESTADO.md) e este arquivo.
2. `git fetch origin`. Na branch `bcct/r-b-oraculos`, `git merge origin/bcct/r-integracao`, sem rebase nem `--force`.
3. `npm ci` e `npm test`. As únicas falhas aceitas são as marcadas como esperadas (`it.fails`): hoje, sete, todas em `tests/bcct/adversariais-r/contratos.test.ts`. Qualquer outra é achado.

**Não consulte o diagnóstico do app antes de entregar os itens 6 e 7.** A tabela serve para conferi-lo; quem o lê primeiro deixa de ser independente. Não é só o `src/core/diagnostico.ts`: o conteúdo dele está repetido em outros lugares. Até a entrega, não abra nem inclua em buscas de texto:

- `src/` inteiro, e `tests/` fora de `tests/bcct/` (rodar `npm test` pode);
- BCCT-01, BCCT-02, BCCT-04 e BCCT-08;
- `docs/teoria/`;
- na PQ-03 do BCCT-07, leia só **Perguntas** e **Fontes a obter**; pule Contexto e Hipótese.

`bcct/causais/` e `bcct/regras/` também trazem sentidos de falha já registrados: não parta deles; abra a fonte.

Se você já leu algum desses, nesta sessão ou em outra de que se lembre, **declare na revisão** quais. Não impede o trabalho, mas diz quanto a tabela é independente.

## Conferir o que já foi feito

| Nº | O que conferir | Onde | Como | Situação |
|---|---|---|---|---|
| 1 | Correção da parte 2 da F2-RB-1, feita pela sessão integradora: comparação com Wilson (1927) e eqs. (20) a (22) de Martinsons | [revisão](../revisoes/F2-fontes-rsv0080-rsv0081-por-r-b.md) §2.3, §3 e §4; `WILSON-1927.yaml`, `MARTINSONS-ET-AL-2013.yaml`; commit `42b229c` | Reabrir os dois artigos nas páginas citadas | Pendente |
| 2 | GRZ-0016 a GRZ-0024 (RSV-0080) | `bcct/grandezas/`; commit `9f35645`, PR #162 | Definição, unidade e página de cada fonte. Atenção à separação entre umidade absoluta (0023) e razão de mistura (0024) | Pendente |
| 3 | Propagação de incerteza e sorteio | `tools/bcct/bancada/incerteza.ts` e `aleatorio.ts`; commit `487dcdc`, PR #162 | Casos de referência **seus**, de exemplos publicados que os testes da R-A não usam (os usados são as tabelas 2, 3, 4, 8 e 9 do JCGM 101 e o exemplo de G.4.1 do JCGM 100). Tentar quebrar: domínio, correlação, unidade | Pendente |
| 4 | Gerador do banco sintético | `tools/bcct/bancada/banco.ts`; commit `4d64fb5`, PR #164 | Procurar caso em que ele invente número que a tabela não dá, ou descarte linha sem dizer | Pendente |
| 9 | Métricas: acerto entre os k primeiros e alarme falso | `tools/bcct/bancada/metricas.ts`; commit `087fbfd`, PR #164 | Refazer a conta à mão em casos seus. Discutir as escolhas: empate conta contra; falha desconhecida sai da conta, com a quantidade à vista | Pendente |
| 10 | Contrato C8 proposto, da máquina sem falha (RSV-0092) | `contratos.md`, `maquina-sem-falha.schema.json` e `maquina()` em `contratos.ts`; commit `a7c7701`, PR #171 | Atacar dos dois lados: documento errado que passa e correto que é recusado. Dizer se aceita. Avaliar levar o ponto de operação para a C3 na 0.4 | Pendente |

## Fazer

| Nº | O quê | Observação | Situação |
|---|---|---|---|
| 5 | Atualizar `bcct/fontes/JCGM-101.yaml`, que ainda está como alvo | Endereço, SHA-256 e páginas em [`r-a.md`](../r-a.md), “Proposta para a R-B” | Pendente |
| 6 | **Tabela de sentidos das falhas** (PQ-03, contrato C3) | Instruções na [F2-RB-1](F2-rb-1-conferencia-e-fontes.md), parte 3. É o caminho crítico. Registre a **magnitude** sempre que a fonte der: só com ela o gerador cria caso. Escreva em `extras` as temperaturas e vazões do ensaio, com o mesmo texto do item 7 (RSV-0093) | Pendente |
| 7 | Valores da **máquina sem falha** nas mesmas condições da tabela, com fonte e página | O estudo que mede a falha costuma trazer o ensaio de referência. O contrato é o C8, ainda proposto (item 10): até o aceite, entregue na revisão, no formato dele | Pendente |
| 8 | Fonte com método para sortear juntos dois erros correlacionados que não são normais (RSV-0091) | Caso típico: dois sensores do mesmo instrumento, com limite de erro declarado | Pendente |

## Vai entrar na fila

- Ponto de operação na C3 (RSV-0093) e correção de V1 a V6 (RSV-0088 e RSV-0089), que mudam o contrato para a versão 0.4. Os testes são da R-B; a R-A não os altera.

## Ordem sugerida

6 e 7 primeiro, porque travam a etapa; depois 10, 2, 3, 4 e 9; por fim 1, 5 e 8. Um commit por item.

## Entrega

- `docs/bcct/coordenacao/revisoes/F2-fila-por-r-b.md`: ferramenta e modelo (ou “não exposto pelo ambiente”), commit de base, comandos e resultados, e, para cada item, “resolvido”, “em parte” ou “não resolvido”, com o motivo.
- Push só em `bcct/r-b-oraculos` e PR em rascunho para `bcct/r-integracao`.
- Valem os limites da [F2-RB-1](F2-rb-1-conferencia-e-fontes.md): nada inventado, IA não é fonte, não alterar arquivos da R-A, não congelar oráculo nem executar contra o diagnóstico (Fase 3).
