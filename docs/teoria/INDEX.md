# Índice mestre da base teórica (blocos 1 a 6)

Mapa dos 6 blocos de teoria enviados pelo Júlio: onde está a ficha de cada um, onde está a especificação, e o que cada bloco muda no código. Na coluna de código há dois casos: o bloco **atualiza** um arquivo que já existe em `src/core/` ou cria um **módulo novo**, independente, que não mexe no que já funciona.

Situação em 2026-12-06. Quando um PR for mesclado, atualize a coluna "Onde está".

## 1. Os 6 blocos

| Bloco | Assunto | Ficha (nº hoje) | Nº único proposto | Onde está | Especificação | Situação |
|---|---|---|---|---|---|---|
| 1 | Metrologia, ciclo e regra bolha/orvalho | F-002 (no PR) | **F-003** | [PR #33](https://github.com/juliofernandesfreitas/refrigeracao/pull/33) (o [PR #32](https://github.com/juliofernandesfreitas/refrigeracao/pull/32) tem só este bloco e ficou coberto pelo #33) | Na própria ficha | Analisada |
| 2 | Expansão, fluidos, CO₂ transcrítico, envelope do compressor e óleo POE | F-003 (no PR) | **F-004** | [PR #33](https://github.com/juliofernandesfreitas/refrigeracao/pull/33) | Na própria ficha | Analisada |
| 3 | Matriz de 9 falhas, não condensáveis, protocolo de campo e normas | F-004 (no PR) | **F-005** | [PR #33](https://github.com/juliofernandesfreitas/refrigeracao/pull/33) | Ficha + `propostas-diagnostico.md` | Analisada (A1 decidida) |
| 4 | Carga térmica: clima, envoltória, piso e infiltração | F-002 (no PR) | **F-006** | [PR #37](https://github.com/juliofernandesfreitas/refrigeracao/pull/37) | `carga-termica/01-clima-envoltoria-infiltracao.md` | Analisada |
| 5 | Carga térmica: produto, respiração, cargas internas, degelo e fechamento | [F-002](fichas/F-002-carga-termica-camara.md) | **F-002** (fica) | `main` ([PR #42](https://github.com/juliofernandesfreitas/refrigeracao/pull/42), mesclado) | Na ficha + [regras-em-uso.md](regras-em-uso.md), seção 11 | **Aplicada** (domínio, sem tela) |
| 6 | Adegas, seleção de equipamentos, condensação em vidros e normas | [F-007](fichas/F-007-adegas-selecao-equipamentos-normas.md) | **F-007** | este PR | [carga-termica/03-adegas-selecao-equipamentos.md](carga-termica/03-adegas-selecao-equipamentos.md) | Analisada |
| — | Sol pelo vidro (proposta, fora da carga até o Júlio aprovar) | — | — | este PR | [carga-termica/04-sol-pelo-vidro-proposta.md](carga-termica/04-sol-pelo-vidro-proposta.md) | Aguardando aprovação |

Antes dos blocos já existia a [F-001](fichas/F-001-expansao-vet-orificio.md) (dispositivos de expansão), aplicada.

## 2. O que cada bloco muda no código

### Atualiza código existente (`src/core/`)

| Arquivo | Bloco 1 | Bloco 2 | Bloco 3 | Bloco 4 | Bloco 5 | Bloco 6 |
|---|---|---|---|---|---|---|
| `unidades.ts` | conversões (°F, psia, BTU/h, kcal/h, TR) e manométrica pela altitude | — | — | usa `pressaoAtmosferica()` | — | usa a altitude |
| `saturacao.ts` + `src/data/saturacao.json` | glide do R-454B a conferir | R-744 (P_opt) | — | — | — | — |
| `diagnostico.ts` | CTOA e DTD em mistura, validações V-06 a V-08 | regras D1 a D18 (reservatório, inverter, VEE, R-744, R-717, flash gas) | pontuação, vetos, ordem "ar antes da carga", desempates | — | — | — |
| `perfis.ts` | cruza nas faixas (CTOA já bate; nada a mudar) | `metodoCarga`, SA útil, perfil VEE/AKV, envelope do compressor | — | — | — | **DTD da adega e de congelados** (P1, P2) |
| `linhaLiquido.ts` | — | ligado ao diagnóstico (flash gas, D17) | — | — | — | — |
| `cargaTermica/fechamento.ts` | — | — | — | Q₁ e Q₂ deixam de ser "valor informado" | (criou) | trava T12 e conferência W/m³ |
| `cargaTermica/internas.ts` | — | — | — | — | (criou) | vidro aquecido em W/m² (T15) |
| `cargaTermica/degelo.ts` | — | — | — | — | (criou) | perfil `adega` de 5 a 18 °C (P7); `capacidadeMinimaEvaporador` com DT e altitude (T14) |

`src/core/sintomas.ts` e `src/core/simulador/` não são tocados por nenhum bloco.

### Módulos novos (independentes)

| Módulo | Bloco | Depende de |
|---|---|---|
| `src/ui/PressaoEstatica.tsx` (tela de pressão estática) | 3 | `saturacao.ts` |
| `src/core/cargaTermica/psicrometria.ts`, `clima.ts`, `envoltoria.ts`, `infiltracao.ts` + `src/data/clima-ashrae-2009.json`, `materiais-envoltoria.json` | 4 | `unidades.ts` |
| `src/core/adega/` (`vinhos.ts` **já no app**; `microclima.ts`, `umidade.ts`, `garrafas.ts` previstos) | 6 | `cargaTermica/tipos.ts`; a inércia usa o UA do bloco 4 |
| `src/core/vidros/condensacao.ts` | 6 | **`psicrometria.ts` do bloco 4** (ponto de orvalho) |
| `src/core/selecao/` (`evaporador.ts`, `condensador.ts`, `compressor.ts`, `benchmark.ts`) | 6 | q_req do `cargaTermica/fechamento.ts` |
| `src/core/comissionamento/pulldown.ts` | 6 | nada |
| Normas: lista de conferência e textos de ajuda (sem cálculo) | 3, 6 | nada |

## 3. Numeração única das fichas (proposta)

Hoje há **três fichas F-002**: Bloco 1 no PR #33, Bloco 4 no PR #37 e Bloco 5 na `main`. Proposta:

- A `main` não muda. F-001 e F-002 (Bloco 5) ficam como estão, porque o código já cita a F-002 (`src/core/cargaTermica/index.ts` e os testes).
- Os PRs abertos renumeram ao serem atualizados com a `main`:

| PR | Arquivo hoje | Fica |
|---|---|---|
| #33 | `fichas/F-002-metrologia-ciclo-bolha-orvalho.md` | `fichas/F-003-metrologia-ciclo-bolha-orvalho.md` |
| #33 | `fichas/F-003-expansao-fluidos-co2-compressor.md` | `fichas/F-004-expansao-fluidos-co2-compressor.md` |
| #33 | `fichas/F-004-matriz-falhas-gnc-protocolo.md` | `fichas/F-005-matriz-falhas-gnc-protocolo.md` |
| #37 | `fichas/F-002-carga-termica-clima-envoltoria-infiltracao.md` | `fichas/F-006-carga-termica-clima-envoltoria-infiltracao.md` |
| #32 | (mesmo conteúdo do Bloco 1 no #33) | fechar sem mesclar |

- Com a renumeração, os links internos mudam junto. No #33, a F-003 cita a F-004 e as propostas citam "F-002 P…". No #37, a especificação aponta para a ficha.
- Os prefixos de pendência ficam por ficha (P1, P2… dentro de cada uma). Em [pendencias.md](pendencias.md), cada pergunta cita a ficha: "F-007 P3".

## 4. Ordem sugerida para virar código

1. **Bloco 3, item A1** (já decidido) e as prioridades 1 de `propostas-diagnostico.md`: corrigem erros de hoje no diagnóstico.
2. **Bloco 1**: camada de conversões em `unidades.ts`. O bloco 4 também pede conversões (TR, kcal/h, BTU/h); elas devem ficar **uma vez só**, em `src/core/unidades.ts`, e não num `cargaTermica/unidades.ts` separado como a especificação do bloco 4 propõe.
3. **Bloco 4**: psicrometria, clima, envoltória e infiltração. Fecha o Q₁ e o Q₂ que hoje entram como valor informado.
4. **Bloco 6, sem dependência**: seleção (DT, THR, ambiente, altitude, margem), pull-down, garrafas e inércia, SHR.
5. **Bloco 6, com dependência do 4**: verificador de vidros (precisa do orvalho de `estadoAr`).
6. **Bloco 2**: regras novas do diagnóstico e perfis. Muitas leituras novas e opcionais, então fica depois do diagnóstico estabilizar.
7. **Telas**: carga térmica e seleção (etapa 3 das [pendências](pendencias.md)), depois da aprovação do domínio.

Em todos os passos vale a regra de ouro: a ficha aponta, o Júlio aprova, e só então o código muda, com teste.

## 5. Conflitos a resolver ao juntar os PRs

| Arquivo | Quem mexe | Como resolver |
|---|---|---|
| `docs/teoria/README.md` (índice de fichas) | #33, #37, #42 (já na `main`), este | Uma linha por ficha, com o número único da seção 3 |
| `docs/teoria/pendencias.md` | #33, #37, #42, este | Manter as seções por ficha; itens numerados em sequência |
| `docs/teoria/fontes.md` | #33, #37, #42, este | Juntar as linhas; um código por fonte |
| `src/core/perfis.ts` (faixa de DTD) | blocos 1, 2 e 6 | Decidir P1 e P2 da F-007 junto com as mudanças de perfil do bloco 2 |
| Perfil "adega" | `perfis.ts` (12–14 °C) e `cargaTermica/degelo.ts` (+10 a +18 °C) | P7 da F-007 |

## 6. Travas contra dupla contagem (todas)

| Trava | Regra | Ficha |
|---|---|---|
| T1–T3 | Degelo implícito **ou** explícito | F-002 |
| T4 | Redução do evaporador pelo degelo só na seleção | F-002 |
| T5 | FS uma vez, no fechamento | F-002 |
| T6 | CF só na potência, não na energia | F-002 |
| T7 | Casos do produto se excluem | F-002 |
| T8 | Respiração sobre o estoque, só em vegetais e flores | F-002 |
| T9 | Embalagem fora da massa do produto | F-002 |
| T10 | Ventiladores estimados ou de catálogo | F-002 |
| T11 | Anti-suor em Q₄; resistência de degelo em Q₅ | F-002 |
| T12 | Garrafas pelo método da garrafa **ou** produto + embalagem | F-007 |
| T13 | FS no fechamento, funcionamento no t_op, margem no compressor | F-007 |
| T14 | Correções de catálogo (DT, altitude, ambiente, degelo) só na seleção | F-007 |
| T15 | Vidro aquecido de porta é anti-suor, entra uma vez | F-007 |
