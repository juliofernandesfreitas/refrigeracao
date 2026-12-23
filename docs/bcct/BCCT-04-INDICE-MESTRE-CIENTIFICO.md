# BCCT-04 · Índice mestre científico

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · `main` em `93b4f69` · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). Novos tipos de ID e o eixo científico da taxonomia foram acrescentados na seção 1.3. Revisão 2 (segunda diretriz): IDs sem limite de quantidade, tipos `CAU` e `OPO`, disciplinas TX-51 a TX-58 (seção 1.3). Histórico no fim.

Este é o sumário da BCCT. Cada item de conhecimento tem um **ID único**, e este índice liga o ID a:

- ficha;
- fonte;
- arquivo de código;
- teste;
- seção de [`regras-em-uso.md`](../teoria/regras-em-uso.md) (abreviada **RU §n**);
- achados e lacunas.

O conteúdo de cada item (fórmula, valor e classificação) está no [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md). A validação de cada um está no [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md).

---

## 1. Regras dos IDs

1. **Formato:** `PREFIXO-nnn`, por exemplo `CTE-009`. O prefixo é o domínio (tabela 1.1); o número é sequencial dentro do domínio. *Revisão 2:* a largura é **mínima**, não máxima. Depois de `CTE-999` vem `CTE-1000`; nada é renumerado. A identidade é o prefixo mais o valor numérico, e a ordenação é numérica ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.2).
2. **Estável:** um ID nunca muda de significado nem é reaproveitado. Um item retirado fica no índice com a situação **Retirado** e a data.
3. **Versão:** mudar um valor ou fórmula de um item **não** cria ID novo. A mudança vira uma nova versão do item (`CTE-009 v2`), registrada na ficha, com data e decisão do Júlio.
4. **Granularidade:** um ID por afirmação verificável de forma independente. Uma tabela inteira (por exemplo os fatores THR) é um item; cada constante solta com fonte própria é outro.
5. **Citação:** documentos, fichas, testes e (numa etapa futura, sem mudar o código agora) comentários no código citam o ID. Formato sugerido para o código: `// BCCT: CTE-009`.
6. **IDs de apoio:**
   - `ACH-nn`, achado de auditoria ([BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md));
   - `LAC-nn`, lacuna ([BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md));
   - `PQ-nn`, pergunta de pesquisa ([BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md));
   - `VAL-nn`, método de validação ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md));
   - `F-nnn`, ficha, numeração de [`docs/teoria/fichas/`](../teoria/fichas/);
   - `RSV-nnnn`, ressalva do Quadro de Ressalvas Científicas e Técnicas ([BCCT-15](BCCT-15-QUADRO-DE-RESSALVAS.md)). No mínimo quatro dígitos. O cartão guarda os IDs originais das auditorias (`ACH-J01`, `K-AUD-05`, `AF-06`, `OBS-L02`...) em `ids_relacionados`, sem renumerá-los. *(Acrescentado na revisão 2.3. Desde a revisão 2.4 o prefixo é reservado no validador, e o registro não cria relação com cartão.)*

### 1.1 Domínios

| Prefixo | Domínio | Escopo | Pasta principal |
|---|---|---|---|
| TER | Termodinâmica dos fluidos | Saturação, glide, densidade, convenções de mistura | `src/core/saturacao.ts`, `src/data/saturacao.json`, `tools/` |
| FLU | Informação dos fluidos | Composição, GWP, ODP, segurança, óleo | `src/data/fluidos-info.json` |
| MET | Metrologia e unidades | Conversões, altitude, protocolo, instrumentos | `src/core/unidades.ts`, `src/ui/comoMedir.ts`, `src/bluetooth/` |
| CIC | Grandezas do ciclo | SA, SR, CTOA, DTD, approach, descarga, SA alvo | `src/core/diagnostico.ts`, `src/core/perfis.ts` |
| DIA | Diagnóstico | Perfis, classificação, matriz, pontuação, contestação, sintomas | `src/core/diagnostico.ts`, `contestacao.ts`, `sintomas.ts` |
| EQU | Equalização | Casamento de componentes, linha de líquido | `src/core/equalizacao.ts`, `linhaLiquido.ts` |
| SIM | Simulador | Cenários, constantes, componentes | `src/core/simulador/` |
| PSI | Psicrometria | Propriedades do ar úmido | `src/core/cargaTermica/psicrometria.ts` |
| CTE | Carga térmica de câmaras | Envoltória, infiltração, produto, internas, degelo, fechamento | `src/core/cargaTermica/` |
| ADG | Adegas | Microclima, garrafas, vidro, benchmarks | `src/core/adega/` |
| SEL | Seleção de equipamentos | Evaporador, compressor, condensador | `src/core/selecao/` |
| CMP | Compressores | Catálogo e condições | `src/data/compressores.json`, `src/core/compressores.ts` |
| CTL | Controladores | Catálogo e gerador de parâmetros | `assets/controladores/`, `src/core/controladores/` |
| VAC | Vácuo e gravação | Metas, decaimento, avisos | `src/core/avisosGravacao.ts`, `src/bluetooth/testo552.ts` |
| ELE | Elétrica | Enrolamentos, verificações | `src/core/sintomas.ts` |
| IA | Inteligência artificial | Debate, leitura de visor, contexto | `netlify/ia/`, `src/core/debate.ts` |
| NOR | Normas e regulação *(reservado)* | Normas técnicas e legais, sem cálculo | — |
| CLI | Clima de projeto *(reservado)* | Dados climáticos por cidade | — |
| CON | Carga térmica de climatização *(reservado)* | NBR 16401 | — |
| TUB | Tubulação *(reservado)* | Dimensionamento e óleo | — |
| SEG | Segurança *(reservado)* | Inflamáveis, tóxicos, procedimentos | — |

### 1.2 Situação de cada item

| Situação | Significado |
|---|---|
| **Aplicada** | Tem ficha aprovada e está no código |
| **Em uso** | Está no código e em `regras-em-uso.md`, sem ficha própria (anterior à regra das fichas) |
| **Em uso, sem RU** | Está no código, mas não aparece em `regras-em-uso.md` |
| **Ficha em PR** | Código na `main`, ficha ou especificação só num PR aberto |
| **Só em PR** | Nem o código está na `main` |
| **Analisada** | Ficha analisada, ainda não aplicada |

### 1.3 Novos tipos de ID e o eixo científico

*(Seção acrescentada na revisão 1.1.)* Os prefixos da seção 1.1 classificam o conhecimento pela **função do app** que o usa. A diretriz acrescentou um segundo eixo, pela **ciência** a que ele pertence, e novos tipos de entrada:

| Prefixo | O que é | Definição |
|---|---|---|
| `TX-nn.m` | Nó da taxonomia científica (disciplina, subdisciplina, capítulo) | [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1 |
| `CPT`, `EQ`, `MOD`, `PRP`, `GRZ`, `CST`, `RIN`, `CV`, `EXP`, `FUN` | Conceito, equação, modelo, propriedade, grandeza, constante, regra de inferência, caso de validação, experiência de campo, funcionalidade. No mínimo quatro dígitos (`EQ-0001`; depois de `EQ-9999` vem `EQ-10000`) | [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4 |
| `CAU` *(revisão 2)* | Relação causal contextualizada: causa, efeito, mecanismo, condições de validade, contexto, evidências a favor e contra | [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.5 |
| `OPO` *(revisão 2)* | Oportunidade de aplicação, com os 11 campos da segunda diretriz. Registro atual: `OPO-0001` a `OPO-0018` | [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §5.3; [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15 |
| `PB-nnn`, `FB-nn` | Investigação e frente do Programa B. Na revisão 2: `PB-001` a `PB-104`, `FB-01` a `FB-58` | [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §6 e §7 |

Regras que valem junto com as da seção 1:

1. Cada item deste índice tem um nó `TX` principal, listado no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §3.
2. Os IDs novos nascem quando a entrada é criada. Não se reservam faixas. *Exceção (revisão 2):* os códigos das disciplinas e subdisciplinas propostas (TX-51 a TX-58 e as subdisciplinas novas da versão 2 do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md)) já constam no BCCT-09 com a situação “proposta”, para que a revisão possa citá-los. Se uma proposta for recusada, o código fica como “Retirado” e não é reaproveitado. *(2026-12-09: aprovados pelo Júlio, P-01; deixaram de ser propostas.)*
3. Fontes têm chave mnemônica (`ASHRAE-R-2022`), não número. Se duas coincidirem, a segunda ganha sufixo (`-B`).
4. *(Revisão 2.)* Códigos `TX`: o número da disciplina tem no mínimo dois dígitos (`TX-100` é válido); subdisciplinas e capítulos não têm limite de número nem de profundidade. A taxonomia tem 58 disciplinas na versão 2, e esse número não é teto.
5. *(Revisão 2.)* Se dois trabalhos paralelos criarem o mesmo número, o ID só é definitivo quando chega à `main`; o CI recusa o segundo, que renumera antes de entrar.

---

## 2. Índice por domínio

### TER · Termodinâmica dos fluidos

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| TER-001 | Tabela de saturação P×T | — (RU §1) | CP | `src/data/saturacao.json` | `saturacao.test.ts` | Em uso | ACH-15, LAC-29, PQ-14 |
| TER-002 | Interpolação ln P × 1/T | — (RU §1) | Método | `saturacao.ts:37-78` | `saturacao.test.ts` | Em uso | — |
| TER-003 | Pontos estimados e extrapolação | — | CP + gerador | `tools/gerar_tabelas.py` | — | Em uso, sem RU | ACH-15 |
| TER-004 | Glide | — (RU §1) | Definição | `saturacao.ts:29` | `saturacao.test.ts` | Em uso | ACH-04 |
| TER-005 | Convenção bolha/orvalho em misturas | F-002 metrologia (PR #33, D-2/D-3) | T, J | `diagnostico.ts:73-89` | `diagnostico.test.ts` | Em uso; decisão pendente | ACH-04, LAC-05, PQ-02 |
| TER-006 | Densidade do líquido saturado | — | CP | `linhaLiquido.ts:16` | `linhaLiquido.test.ts` | Em uso, sem RU | — |
| TER-007 | Limites da tabela | — (RU §1) | Implementação | `saturacao.ts:58-80` | `saturacao.test.ts` | Em uso | — |
| TER-008 | R-744 subcrítico | — | CP | `saturacao.json` | `saturacao.test.ts` | Em uso | LAC-07, PQ-19 |

### FLU · Informação dos fluidos

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| FLU-001 | Composição das misturas | — | ASHRAE 34 / CP | `fluidos-info.json` | — | Em uso, sem RU | — |
| FLU-002 | GWP (AR4) | — | IPCC AR4 / CP | `tools/gerar_info_fluidos.py` | — | Em uso, sem RU | ACH-24 |
| FLU-003 | ODP | — | CP | `fluidos-info.json` | — | Em uso, sem RU | — |
| FLU-004 | Classe de segurança | — | ASHRAE 34 | `saturacao.json` | — | Em uso, sem RU | LAC-01, PQ-17 |
| FLU-005 | Notas de óleo e aplicação | — | J, F | `fluidos-info.json` | — | Em uso, sem RU | LAC-28 |

### MET · Metrologia e unidades

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| MET-001 | Conversões de pressão | F-002 metrologia (PR #33) | SI | `unidades.ts:5-10` | `saturacao.test.ts` | Em uso (RU §1) | — |
| MET-002 | Atmosfera ISA | idem | ISO 2533 | `unidades.ts:15-16` | `saturacao.test.ts` | Em uso (RU §1) | — |
| MET-003 | Manométrica → absoluta | idem | Definição | `unidades.ts:28` | `saturacao.test.ts` | Em uso (RU §1) | — |
| MET-004 | Absoluta → manométrica | — | Definição | `unidades.ts:33` | — | Em uso, sem RU | ACH-10 |
| MET-005 | Protocolo de medição | F-004 (PR #33, 8 passos) | T, J | `src/ui/comoMedir.ts` | `como-medir.test.ts` | Em uso, sem RU | LAC-12 |
| MET-006 | Ar do condensador pela previsão | — | J | `src/core/debate.ts` | `temp-ambiente.test.ts` | Em uso, sem RU | ACH-21 |
| MET-007 | Avisos de leitura impossível | F-002 metrologia (V-06 a V-08) | T | `diagnostico.ts` | `diagnostico.test.ts` | Em uso (RU §6) | LAC-12 |
| MET-008 | Mícron ↔ Pa | — | Definição | `bluetooth/testo552.ts` | `testo552.test.ts` | Em uso, sem RU | — |
| MET-009 | Leitura de visor por IA | — | J | `netlify/ia/comum.ts` | `escolha-ia.test.ts` | Em uso, sem RU | LAC-27 |

### CIC · Grandezas do ciclo

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| CIC-001 | SA total | — (RU §2) | T | `diagnostico.ts:73-103` | `diagnostico.test.ts` | Em uso | — |
| CIC-002 | SA do evaporador | — (RU §2) | T | idem | idem | Em uso | LAC-10 |
| CIC-003 | SR | — (RU §2) | T | idem | idem | Em uso | LAC-12 |
| CIC-004 | CTOA | F-002 metrologia (D-2) | T | `diagnostico.ts:84-86` | idem | Em uso; decisão pendente | ACH-04 |
| CIC-005 | Approach | — (RU §2) | T | `diagnostico.ts` | — | Em uso | — |
| CIC-006 | DTD | F-002 metrologia (D-3) | T | `diagnostico.ts:89` | idem | Em uso; decisão pendente | ACH-01, ACH-04 |
| CIC-007 | ΔT do ar | — (RU §2) | T | `diagnostico.ts` | idem | Em uso | PQ-04 |
| CIC-008 | Queda no filtro secador | — (RU §2) | T | `diagnostico.ts` | idem | Em uso | — |
| CIC-009 | SA de descarga mínimo | — (RU §2) | F via T | `perfis.ts:123` | idem | Em uso | — |
| CIC-010 | Temperatura máxima de descarga | — (RU §2) | F via T | `perfis.ts:115-117` | idem | Em uso | — |
| CIC-011 | SA alvo do capilar | — (RU §2) | Carrier via T | `diagnostico.ts:56-66` | idem | Em uso | ACH-12, PQ-09 |
| CIC-012 | Corrente relativa | — (RU §4) | T | `diagnostico.ts:139` | idem | Em uso | ACH-11 |
| CIC-013 | Razão de compressão | — | Definição | `equalizacao.ts:109` | `equalizacao.test.ts` | Em uso, sem RU | — |

### DIA · Diagnóstico

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| DIA-001 | Perfis e faixas | F-001 (parte), F-007 P1/P2 | T, J | `perfis.ts:41-85` | `diagnostico.test.ts` | Em uso (RU §3) | ACH-09, LAC-30, PQ-04 |
| DIA-002 | Faixa de SA pelo alvo ± 3 K | — | J | `diagnostico.ts:117` | idem | Em uso (RU §4) | ACH-12 |
| DIA-003 | Classificação nítida | — | — | `diagnostico.ts` | idem | Em uso (RU §4) | ACH-03, LAC-03 |
| DIA-004 | pBaixa pelo DTD | — | J | `diagnostico.ts:134-136` | idem | Em uso (RU §4) | ACH-01, PQ-03 |
| DIA-005 | pAlta pelo CTOA | — | T | `diagnostico.ts:137` | idem | Em uso (RU §4) | — |
| DIA-006 | Corrente 60% / 100% | — | J | `diagnostico.ts:139` | idem | Em uso (RU §4) | ACH-11, PQ-08 |
| DIA-007 | Matriz de 10 falhas | F-001; F-004 (PR #33) | T, J | `diagnostico.ts:163-185` | idem | Em uso (RU §5) | ACH-01, ACH-17, LAC-31 |
| DIA-008 | Pontuação e limiar | — | J | `diagnostico.ts:195-255` | idem | Em uso (RU §5) | ACH-17, LAC-02, PQ-05 |
| DIA-009 | Alertas | — | T, J | `diagnostico.ts:215-245` | idem | Em uso (RU §6) | — |
| DIA-010 | Pressão estática (GNC) | F-004 (PR #33) | T | `diagnostico.ts:262-267` | idem | Em uso (RU §6) | — |
| DIA-011 | Contestação | Aprovada em 2026-12-08 (RU §5.1) | J | `contestacao.ts` | `contestacao.test.ts` | Aplicada | ACH-17 |
| DIA-012 | Sintomas → causas | — | J | `sintomas.ts` | `sintomas.test.ts` | Em uso, sem RU | LAC-31 |
| DIA-013 | Testes de confirmação e ajuste da VET | F-001 | T, F | `diagnostico.ts`, `ui/dicas.ts`, `ui/mais/AjudaVet.tsx` | `dicas.test.ts` | Aplicada | — |

### EQU · Equalização

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| EQU-001 | COP estimado (55% de Carnot) | — | J | `equalizacao.ts:86-88` | `equalizacao.test.ts` | Em uso, sem RU | ACH-16, LAC-22 |
| EQU-002 | Capacidade ∝ DT | — | J | `equalizacao.ts` | idem | Em uso, sem RU | LAC-11 |
| EQU-003 | Relações de capacidade | — | J | `equalizacao.ts:41-49` | idem | Em uso, sem RU | ACH-16, PQ-15 |
| EQU-004 | ΔP mínimo na válvula | — | J | `equalizacao.ts:51` | idem | Em uso, sem RU | PQ-15 |
| EQU-005 | Razão de compressão (limites) | — | J | `equalizacao.ts:52` | idem | Em uso, sem RU | LAC-04 |
| EQU-006 | Linha de líquido | — | Física | `linhaLiquido.ts:11-78` | `linhaLiquido.test.ts` | Em uso, sem RU | LAC-10 |
| EQU-007 | Calor a rejeitar | — | Balanço | `equalizacao.ts` | `equalizacao.test.ts` | Em uso, sem RU | — |

### SIM · Simulador

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| SIM-001 | Árvore de 7 cenários | F-001 | T | `DiagnosticToCircuitMapper.ts:56-97` | `simulador-mapeador.test.ts` | Em uso (RU §7) | ACH-02, PQ-05 |
| SIM-002 | Constantes do mapeador | F-001 | T | `DiagnosticToCircuitMapper.ts:18-22` | idem | Em uso (RU §7) | ACH-19 |
| SIM-003 | Orifícios da VET | F-001 (P8 em aberto) | F | `simulador/model/expansao.ts` | `simulador-modelos.test.ts` | Em uso (RU §8) | LAC-14 |
| SIM-004 | Faixas típicas por componente | — | — | `simulador/catalogo/ComponentInfoCatalog.ts` | `simulador-catalogo.test.ts` | Em uso (RU §8) | ver BCCT-06, seção 6 |

### PSI · Psicrometria

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| PSI-001 | p_ws (Hyland-Wexler) | Bloco 4 (PR #37) | ASHRAE-F Cap. 1 | `psicrometria.ts:42-55` | `carga-adega.test.ts` + fixture | Ficha em PR | — |
| PSI-002 | Razão de umidade | idem | idem | `psicrometria.ts` | idem | Ficha em PR | — |
| PSI-003 | W pelo bulbo úmido | idem | idem | `psicrometria.ts:57-62` | idem | Ficha em PR | — |
| PSI-004 | Entalpia | idem | idem | `psicrometria.ts:75` | idem | Ficha em PR | — |
| PSI-005 | Volume e densidade | idem | idem | `psicrometria.ts:100-105` | idem | Ficha em PR | — |
| PSI-006 | Orvalho e TBU | idem | idem | `psicrometria.ts:102` | idem | Ficha em PR | — |
| PSI-007 | Domínio de validade | idem | idem | `psicrometria.ts:77` | idem | Ficha em PR | — |

### CTE · Carga térmica de câmaras

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| CTE-001 | Transmissão (U, pontes 1,15) | Bloco 4 (PR #37) | ASHRAE-R 24; NBR 15220-2 | `transmissao.ts` | `carga-adega.test.ts` | Ficha em PR | LAC-15 |
| CTE-002 | λ dos materiais | idem | NBR 15220-2; fabricantes | `transmissao.ts:10-22` | idem | Ficha em PR | LAC-15, PQ-13 |
| CTE-003 | Resistências superficiais | idem | NBR 15220-2 | `transmissao.ts:29-38` | idem | Ficha em PR | — |
| CTE-004 | Acréscimo solar | idem | ASHRAE-R 24 | `transmissao.ts:48-52` | — | Ficha em PR | — |
| CTE-005 | U de vidros | F-007 | Tipo EN 673 | `transmissao.ts:57-65` | `carga-adega.test.ts` | Em uso (RU §13) | ACH-13 |
| CTE-006 | Trocas de ar por volume | Bloco 4 (PR #37) | ASHRAE-R 24 | `infiltracao.ts:8-30` | idem | Ficha em PR | LAC-16 |
| CTE-007 | Fatores de uso | idem | ASHRAE-R 24 | `infiltracao.ts:18-22` | idem | Ficha em PR | — |
| CTE-008 | Geada na infiltração | idem | Física | `infiltracao.ts:100` | idem | Ficha em PR | LAC-19 |
| CTE-009 | Gosney-Olama | idem | Gosney & Olama; ASHRAE-R 24 | `infiltracao.ts:120-130` | idem + fixture | Ficha em PR | — |
| CTE-010 | D_f e proteções de porta | idem | ASHRAE-R 24 | `infiltracao.ts:37-45`, `:140` | idem | Ficha em PR | LAC-16 |
| CTE-011 | Siebel | F-002 | ASHRAE-R 19 | `produto.ts:17-25` | `carga-termica-produto.test.ts` | Aplicada (RU §11) | ACH-14, LAC-17, PQ-10 |
| CTE-012 | Casos exclusivos e CF (T6, T7) | F-002 | ASHRAE-R 24 | `produto.ts:56-142` | idem | Aplicada (RU §11) | — |
| CTE-013 | Pull-down e regime | F-002 | ASHRAE-R 24 | `produto.ts` | idem | Aplicada (RU §11) | — |
| CTE-014 | Embalagens (T9) | F-002 | ASHRAE-R 24 | `produto.ts` | idem | Aplicada (RU §11) | — |
| CTE-015 | Respiração | F-002 (P4) | ASHRAE-R 19 | `respiracao.ts` | idem | Aplicada (RU §11) | ACH-14, LAC-18, PQ-11 |
| CTE-016 | Catálogo de produtos | F-002 (P6) | ASHRAE-R 19 | `catalogo.ts`; `produtos.json` | `carga-termica-catalogo.test.ts` | Aplicada; dados pendentes | LAC-17 |
| CTE-017 | Pessoas em câmara | F-002 | ASHRAE-R 24 | `internas.ts:32-45` | `carga-termica-internas.test.ts` | Aplicada (RU §11) | — |
| CTE-018 | Pessoas em adega | F-002 | ASHRAE-F 18 | `internas.ts:21-25` | idem | Aplicada (RU §11) | ACH-13, PQ-12 |
| CTE-019 | Iluminação | F-002 | ASHRAE-R 24 | `internas.ts:82` | idem | Aplicada (RU §11) | — |
| CTE-020 | Motores | F-002 | ASHRAE-R 24 | `internas.ts:97-102` | idem | Aplicada (RU §11) | — |
| CTE-021 | Empilhadeiras e anti-suor | F-002 | F-002 | `internas.ts` | idem | Aplicada (RU §11) | PQ-11 |
| CTE-022 | Degelo | F-002 | ASHRAE-R 24 | `degelo.ts:90-137` | `carga-termica-fechamento.test.ts` | Aplicada (RU §11) | LAC-19, PQ-24 |
| CTE-023 | Redução do evaporador (T4) | F-002 (P3) | F-002 | `degelo.ts` | idem | Aplicada (RU §11) | LAC-19 |
| CTE-024 | Perfis de câmara | F-002, F-007 P7 | ASHRAE-R | `degelo.ts:20-24` | idem | Aplicada (RU §11) | ACH-08 |
| CTE-025 | Fechamento e ventiladores | F-002 | F-002 | `fechamento.ts` | idem | Aplicada (RU §11) | ACH-22, PQ-11 |
| CTE-026 | Túnel por lote | F-002 | F-002 | `fechamento.ts:121-160` | idem | Aplicada (RU §11) | — |
| CTE-027 | Travas T1–T15 | F-002, F-007 | F-002, F-007 | `cargaTermica/*`, `adega/*` | `carga-termica-*.test.ts` | Aplicada | — |

### ADG · Adegas

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| ADG-001 | Microclima | F-007 | F-007, SOM | `microclima.ts:13-17` | `carga-adega.test.ts` | Em uso (RU §13); ficha “Analisada” | ACH-08, PQ-12 |
| ADG-002 | Temperatura de serviço | F-007 (P12) | SOM | `vinhos.ts` | `vinhos.test.ts` | Em uso (RU §12) | PQ-12 |
| ADG-003 | Capacidade térmica das garrafas | F-007 | F-007 | `garrafas.ts:12-18` | `carga-adega.test.ts` | Em uso (RU §13) | — |
| ADG-004 | Congelamento do vinho | F-007 | F-007 | `garrafas.ts:26` | idem | Em uso (RU §13) | PQ-12 |
| ADG-005 | Inércia | F-007 | F-007 | `garrafas.ts` | idem | Em uso (RU §13) | — |
| ADG-006 | Reposição de garrafas | F-007 | F-007 | `garrafas.ts:61` | idem | Em uso (RU §13) | — |
| ADG-007 | Condensação em vidros | F-007 (P4, P5) | F-007; NBR 15220-2 | `vidros.ts` | idem | Em uso (RU §13) | ACH-13, PQ-13 |
| ADG-008 | SHR e retirada de água | F-007 | F-007 | `microclima.ts:32` | idem | Em uso (RU §13) | LAC-20 |
| ADG-009 | W/m³ | F-007 (P10) | F-007 | `cargaAdega.ts:87-89` | idem | Em uso (RU §13) | PQ-12 |
| ADG-010 | Temperatura do solo | F-007 | J | `cargaAdega.ts:113` | idem | Em uso (RU §13) | ACH-13, PQ-13 |
| ADG-011 | Carga da adega de ponta a ponta | F-007 | F-007 | `cargaAdega.ts` | idem | Em uso (RU §13) | — |

### SEL · Seleção de equipamentos

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| SEL-001 | Classes de evaporador | F-007 | HC | `selecao/index.ts:12-20` | `carga-adega.test.ts` | Em uso (RU §13) | — |
| SEL-002 | Fator de altitude | F-007 | HC | `selecao/index.ts:25` | idem | Em uso (RU §13) | — |
| SEL-003 | Perda pela temperatura do ar | F-007 | R404 | `selecao/index.ts:26` | idem | Em uso (RU §13) | ACH-07, PQ-07 |
| SEL-004 | Fator THR | F-007 (P3) | THR | `selecao/index.ts:47` | idem | Em uso (RU §13) | ACH-06, PQ-07 |
| SEL-005 | Margem do compressor | F-007 (P8, P9) | F-007 | `selecao/index.ts:64` | idem | Em uso (RU §13) | ACH-18 |
| SEL-006 | Aplicação pela evaporação | F-007 | Mercado | `selecao/index.ts:114` | — | Em uso (RU §13) | — |
| SEL-007 | Evaporador no catálogo | F-007 | HC | `selecao/index.ts:135` | `carga-adega.test.ts` | Em uso (RU §13) | LAC-11 |
| SEL-008 | Candidatos de compressor | F-007 | J | `selecao/index.ts:146-152` | idem | Em uso (RU §13) | ACH-05, LAC-04, PQ-06 |
| SEL-009 | Condensador | F-007 | THR, R404 | `selecao/index.ts:156-170` | idem | Em uso (RU §13) | ACH-06, ACH-07 |

### CMP · Compressores

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| CMP-001 | Catálogo (42 modelos) | — | F | `compressores.json` | `compressores.test.ts` | Em uso, sem RU; 0 conferidos | LAC-04, PQ-06 |
| CMP-002 | Condições de classificação | — | ASHRAE / AHRI 540 | `compressores.json` | — | Em uso, sem RU | ACH-05 |
| CMP-003 | Validações de dados | — | Definições | `compressores.ts:80-110` | `compressores.test.ts` | Em uso, sem RU | — |

### CTL · Controladores

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| CTL-001 | Catálogo (19) | — | Manuais dos fabricantes | `assets/controladores/` | `controladores.test.ts` | Em uso; 11 conferidos | — |
| CTL-002 | Perfis de parâmetros | — | J, F | `controladores/gerador/regras.ts:32-52` | `gerador-parametros.test.ts` | Em uso, sem RU | ACH-08 |
| CTL-003 | Limites do gerador | — | J, F | `regras.ts:58-75` | idem | Em uso, sem RU | LAC-26 |

### VAC · Vácuo e gravação

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| VAC-001 | Meta de 500 µ | — | Campo | `avisosGravacao.ts:43` | `avisos-gravacao.test.ts` | Em uso, sem RU | ACH-25, LAC-23, PQ-16 |
| VAC-002 | Leitura do decaimento | — | Campo | `avisosGravacao.ts:165-168` | idem | Em uso, sem RU | ACH-25 |
| VAC-003 | Equalizado com menos de 15 psi | — | J | `avisosGravacao.ts:41` | idem | Em uso, sem RU | — |
| VAC-004 | Instabilidade da baixa | — | J | `avisosGravacao.ts` | idem | Em uso, sem RU | — |
| VAC-005 | Ebulição da água no vácuo | — | Testo | `bluetooth/testo552.ts` | `testo552.test.ts` | Em uso, sem RU | — |
| VAC-006 | Decaimento e N₂ | — | J | `src/core/vacuo.ts` (PR #52) | `vacuo.test.ts` (PR #52) | Só em PR | PQ-16 |

### ELE · Elétrica

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| ELE-001 | Enrolamentos monofásicos | — | Prática | `sintomas.ts:171-172` | `sintomas.test.ts` | Em uso, sem RU | LAC-13 |
| ELE-002 | Verificações qualitativas | — | Prática | `sintomas.ts:157-207` | idem | Em uso, sem RU | LAC-13, PQ-22 |

### IA · Inteligência artificial

| ID | Título | Ficha | Fonte | Código | Testes | Situação | Ver |
|---|---|---|---|---|---|---|---|
| IA-001 | Debate | — | J | `netlify/ia/debate.ts` | `debate.test.ts` | Em uso, sem RU | ACH-20, LAC-27, PQ-28 |
| IA-002 | Leitura de visor | — | J | `netlify/ia/comum.ts` | `escolha-ia.test.ts` | Em uso, sem RU | LAC-27 |
| IA-003 | Contexto enviado à IA | — | J | `src/core/debate.ts` | `debate.test.ts` | Em uso, sem RU | ACH-21 |

---

## 3. Índices cruzados

### 3.1 Ficha → itens

| Ficha | Onde | Situação da ficha | Itens |
|---|---|---|---|
| F-001 Expansão (VET, orifício, VEE) | `main` | Aplicada (P1, P3, P5, P6, P7) | DIA-001 (parte), DIA-007, DIA-013, SIM-001, SIM-002, SIM-003 |
| F-002 Carga térmica de câmara (Bloco 5) | `main` | Aplicada (domínio) | CTE-011 a CTE-027 |
| F-007 Adegas, seleção, vidros e normas (Bloco 6) | `main` | “Analisada” no README, mas o código está aplicado (ACH-23) | CTE-005, CTE-024, ADG-001 a ADG-011, SEL-001 a SEL-009, DIA-001 (P1, P2) |
| F-002 Metrologia, ciclo, bolha/orvalho (Bloco 1) → **F-003** | PR #33 | Analisada | MET-001 a MET-004, MET-007, TER-005, CIC-004, CIC-006 |
| F-003 Expansão, fluidos, CO₂, compressor, óleo (Bloco 2) → **F-004** | PR #33 | Analisada | TER-008, FLU-005, LAC-06, LAC-07 |
| F-004 Matriz de falhas, GNC, protocolo (Bloco 3) → **F-005** | PR #33 | Analisada (A1 decidida) | DIA-007, DIA-010, MET-005 |
| F-002 Clima, envoltória, infiltração (Bloco 4) → **F-006** | PR #37 | Analisada | PSI-001 a PSI-007, CTE-001 a CTE-004, CTE-006 a CTE-010 |
| Sem ficha | — | — | TER-001 a TER-004, TER-006, TER-007, FLU-*, MET-005, MET-006, MET-008, MET-009, CIC-001 a CIC-013 (salvo os citados acima), DIA-002 a DIA-006, DIA-008, DIA-009, DIA-012, EQU-*, SIM-004, CMP-*, CTL-*, VAC-*, ELE-*, IA-* |

### 3.2 Fonte → itens

| Fonte | Itens | Observação |
|---|---|---|
| CoolProp 8.1.0 (CP) | TER-001 a TER-004, TER-006 a TER-008, FLU-001 a FLU-003 | Fonte primária de propriedades; conferir com REFPROP |
| [T] PDF “Termodinâmica e Diagnóstico” | TER-005, MET-005, MET-007, CIC-001 a CIC-012, DIA-001, DIA-005, DIA-007, DIA-009, DIA-010, DIA-013, SIM-001, SIM-002 | Secundária; origem desconhecida (ACH-26) |
| [J] Júlio | MET-006, MET-009, DIA-002, DIA-004, DIA-006, DIA-008, DIA-011, DIA-012, EQU-001 a EQU-005, SEL-008, CTL-002, CTL-003, VAC-003, VAC-004, VAC-006, ADG-010, IA-* | Experiência de campo; precisa de validação (LAC-02) |
| [F] Fabricantes | CIC-009, CIC-010, SIM-003, CMP-001, CTL-001, VAC-005, DIA-013 | Conferir nos documentos originais |
| ASHRAE Fundamentals | PSI-001 a PSI-007, MET-002, CTE-018 | Hyland-Wexler; Cap. 18 (ocupantes) |
| ASHRAE Refrigeration (via Blocos 4 e 5) | CTE-001, CTE-004, CTE-006 a CTE-027 | Transcrição; conferir edição e página |
| ASHRAE 34 | FLU-001, FLU-004 | |
| IPCC AR4 | FLU-002 | |
| ABNT NBR 15220-2 | CTE-002, CTE-003, ADG-007 | |
| Gosney & Olama (1975) | CTE-009 | Via ASHRAE-R 24 |
| Carrier (tabela de SA alvo) | CIC-011 | Via [T] |
| Heatcraft (HC) | SEL-001, SEL-002, SEL-007 | |
| THR | SEL-004, SEL-009 | Suspeita (ACH-06) |
| R404 | SEL-003, SEL-009 | Conceito de unidade condensadora (ACH-07) |
| SOM | ADG-001, ADG-002 | A identificar |
| Bloco 6 (F-007) | ADG-*, CTE-005, SEL-005 | Transcrição de várias fontes |
| Sem fonte | TER-007, DIA-003, SIM-004 | |

### 3.3 Arquivo de código → itens

| Arquivo | Itens |
|---|---|
| `src/core/saturacao.ts` | TER-002, TER-004, TER-007 |
| `src/data/saturacao.json` | TER-001, TER-003, TER-008, FLU-004 |
| `src/data/fluidos-info.json` | FLU-001, FLU-002, FLU-003, FLU-005 |
| `src/core/unidades.ts` | MET-001 a MET-004 |
| `src/core/diagnostico.ts` | TER-005, MET-007, CIC-001 a CIC-008, CIC-011, CIC-012, DIA-002 a DIA-010, DIA-013 |
| `src/core/perfis.ts` | CIC-009, CIC-010, DIA-001 |
| `src/core/contestacao.ts` | DIA-011 |
| `src/core/sintomas.ts` | DIA-012, ELE-001, ELE-002 |
| `src/core/equalizacao.ts` | CIC-013, EQU-001 a EQU-005, EQU-007 |
| `src/core/linhaLiquido.ts` | TER-006, EQU-006 |
| `src/core/simulador/**` | SIM-001 a SIM-004 |
| `src/core/cargaTermica/psicrometria.ts` | PSI-001 a PSI-007 |
| `src/core/cargaTermica/transmissao.ts` | CTE-001 a CTE-005 |
| `src/core/cargaTermica/infiltracao.ts` | CTE-006 a CTE-010 |
| `src/core/cargaTermica/produto.ts` | CTE-011 a CTE-014 |
| `src/core/cargaTermica/respiracao.ts` | CTE-015 |
| `src/core/cargaTermica/catalogo.ts` + `src/data/produtos.json` | CTE-016 |
| `src/core/cargaTermica/internas.ts` | CTE-017 a CTE-021 |
| `src/core/cargaTermica/degelo.ts` | CTE-022 a CTE-024 |
| `src/core/cargaTermica/fechamento.ts` | CTE-025, CTE-026, CTE-027 |
| `src/core/adega/*` | ADG-001 a ADG-011 |
| `src/core/selecao/index.ts` | SEL-001 a SEL-009 |
| `src/core/compressores.ts` + `src/data/compressores.json` | CMP-001 a CMP-003 |
| `assets/controladores/*.json` | CTL-001 |
| `src/core/controladores/gerador/regras.ts` | CTL-002, CTL-003 |
| `src/core/avisosGravacao.ts` | VAC-001 a VAC-004 |
| `src/bluetooth/testo552.ts` | MET-008, VAC-005 |
| `src/ui/comoMedir.ts` | MET-005 |
| `src/ui/dicas.ts`, `src/ui/mais/AjudaVet.tsx` | DIA-013 |
| `src/core/debate.ts` | MET-006, IA-003 |
| `netlify/ia/debate.ts` | IA-001 |
| `netlify/ia/comum.ts` | MET-009, IA-002 |
| `tools/gerar_tabelas.py`, `gerar_densidade.py`, `gerar_info_fluidos.py` | TER-001, TER-003, TER-006, FLU-002 |

### 3.4 Teste → itens

| Teste | Itens | Tipo de validação |
|---|---|---|
| `saturacao.test.ts` (+ `tabela_pdf_barg.json`) | TER-001, TER-002, TER-004, TER-007, MET-001 a MET-003 | V3 (tabela [T] independente do CoolProp) |
| `linhaLiquido.test.ts` | TER-006, EQU-006 | V3 (densidades) e V1 |
| `diagnostico.test.ts` | CIC-001 a CIC-012, DIA-001 a DIA-010 | V2 (exemplos do [T]) e V1 (casos sintéticos) |
| `contestacao.test.ts` | DIA-011 | V1 |
| `sintomas.test.ts` | DIA-012, ELE-001, ELE-002 | V1 |
| `equalizacao.test.ts` | EQU-001 a EQU-005, EQU-007, CIC-013 | V1 |
| `simulador-mapeador.test.ts`, `simulador-catalogo.test.ts`, `simulador-modelos.test.ts` | SIM-001 a SIM-004 | V1 |
| `carga-adega.test.ts` (+ fixtures `psicrometria-estados.json`, `gosney-olama-porta.json`) | PSI-*, CTE-001 a CTE-010, ADG-*, SEL-* | V3 (psicrometria e porta) e V2 (casos da F-007) |
| `carga-termica-produto.test.ts` | CTE-011 a CTE-015 | V2 (casos da F-002) |
| `carga-termica-catalogo.test.ts` | CTE-016 | V1 |
| `carga-termica-internas.test.ts` | CTE-017 a CTE-021 | V2 |
| `carga-termica-fechamento.test.ts` | CTE-022 a CTE-027 | V2 |
| `vinhos.test.ts` | ADG-002 | V1 |
| `compressores.test.ts` | CMP-001, CMP-003 | V1 |
| `controladores.test.ts`, `gerador-parametros.test.ts` | CTL-001 a CTL-003 | V2 (manuais) e V1 |
| `avisos-gravacao.test.ts`, `testo552.test.ts` | VAC-001 a VAC-005, MET-008 | V1 |
| `como-medir.test.ts`, `temp-ambiente.test.ts`, `dicas.test.ts` | MET-005, MET-006, DIA-013 | V1 |
| `debate.test.ts`, `escolha-ia.test.ts` | IA-*, MET-009 | V1 (montagem, não qualidade) |

### 3.5 Seção de `regras-em-uso.md` → itens

| RU | Título | Itens |
|---|---|---|
| §1 | Pressão e saturação | TER-001, TER-002, TER-004, TER-007, MET-001 a MET-003 |
| §2 | Grandezas calculadas | CIC-001 a CIC-011 |
| §3 | Faixas por tipo de sistema | DIA-001 |
| §4 | Como o app lê cada indicador | DIA-002 a DIA-006, CIC-012 |
| §5 | Matriz de falhas | DIA-007, DIA-008 |
| §5.1 | Contestar uma falha | DIA-011 |
| §6 | Alertas | DIA-009, DIA-010, MET-007 |
| §7–§10 | Simulador, etapas 1 a 4 | SIM-001 a SIM-004 |
| §11 | Carga térmica de câmaras | CTE-011 a CTE-027 |
| §12 | Temperatura dos vinhos | ADG-002 |
| §13 | Carga térmica de adega e seleção | PSI-*, CTE-001 a CTE-010, ADG-*, SEL-* |

### 3.6 Achado → itens

| Achado | Itens |
|---|---|
| ACH-01 | DIA-004, DIA-007, CIC-006 |
| ACH-02 | SIM-001, DIA-007, DIA-008 |
| ACH-03 | DIA-001, DIA-003, MET-005 |
| ACH-04 | TER-005, CIC-004, CIC-006 |
| ACH-05 | SEL-008, CMP-001, CMP-002 |
| ACH-06 | SEL-004, SEL-009 |
| ACH-07 | SEL-003, SEL-009 |
| ACH-08 | DIA-001, CTE-024, ADG-001, CTL-002 |
| ACH-09 | DIA-001 |
| ACH-10 | MET-004 |
| ACH-11 | DIA-006, CIC-012 |
| ACH-12 | CIC-011, DIA-002 |
| ACH-13 | CTE-018, ADG-010, ADG-007, CTE-005 |
| ACH-14 | CTE-011, CTE-015, CTE-016 |
| ACH-15 | TER-001, TER-003 |
| ACH-16 | EQU-001 a EQU-005 |
| ACH-17 | DIA-008, DIA-011 |
| ACH-18 | SEL-005, SEL-008 |
| ACH-19 | SIM-002 |
| ACH-20 | IA-001, IA-003 |
| ACH-21 | MET-006 |
| ACH-22 | CTE-025 |
| ACH-23 | (documentação) |
| ACH-24 | FLU-002 |
| ACH-25 | VAC-001, VAC-002 |
| ACH-26 | todos os itens com fonte [T] (3.2) |
| ACH-27 | DIA-008, DIA-011, IA-003 |

---

## 4. Glossário de símbolos

| Símbolo | Significado | Unidade |
|---|---|---|
| P_baixa, P_alta | Pressão de sucção e de descarga (ou de líquido), absolutas no motor | kPa |
| T_evap, T_cond | Temperatura de saturação de evaporação (orvalho) e de condensação (bolha, orvalho ou média) | °C |
| SA, SR | Superaquecimento, sub-resfriamento | K |
| CTOA | T_cond − T_ar entrando no condensador | K |
| DTD | T_ar de retorno − T_evap | K |
| TBS, TBU | Temperatura de bulbo seco e úmido | °C |
| W | Razão de umidade | kg/kg de ar seco |
| h | Entalpia específica | kJ/kg |
| ρ, v | Densidade, volume específico | kg/m³, m³/kg |
| p_ws, p_w | Pressão de saturação e parcial do vapor d’água | kPa |
| U, λ | Transmitância, condutividade térmica | W/m²K, W/m·K |
| R_si, R_se | Resistência superficial interna e externa | m²K/W |
| X_w | Fração mássica de água do produto | — |
| c₁, c₂ | Calor específico acima e abaixo do congelamento | kJ/kg·K |
| h_if | Calor latente de congelamento do produto | kJ/kg |
| t_f | Temperatura inicial de congelamento | °C |
| CF | Fator de resfriamento rápido (*chilling factor*) | — |
| FS | Fator de segurança | — |
| t_op | Horas de funcionamento por dia | h |
| q_req | Capacidade requerida | kW |
| THR | Calor total rejeitado (*total heat of rejection*) | kW |
| COP | Coeficiente de desempenho | — |
| RLA, LRA | Corrente nominal e de rotor bloqueado | A |
| µ (mícron) | Mícron de mercúrio (mTorr) | 0,1333224 Pa |

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): “Projeto 3 PhDs” retirado do cabeçalho; nova seção 1.3 com os novos tipos de ID e o eixo científico. Nenhum ID existente foi alterado |
| 2 | 2026-12-09 | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4), ARQ-01: regra 1 da seção 1 com largura mínima e ordenação numérica; seção 1.3 com `CAU`, `OPO`, contagens de `PB` e `FB`, exceção dos códigos `TX` propostos e regras 4 e 5. Texto anterior da linha dos tipos novos: “Quatro dígitos (`EQ-0001`)”. Nenhum ID existente foi alterado |
| 2.1 | 2026-12-09 | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): nota na regra 2 da seção 1.3 (TX-51 a TX-58 e subdisciplinas novas aprovadas, P-01). Nenhum ID mudou |
| 2.2 | 2026-12-23 | §3.6: linha do ACH-27 (pontuação heurística exibida como porcentagem; [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md), §4.3) |
| 2.3 | 2026-12-23 | §1, item 6: prefixo `RSV-nnnn`, das ressalvas do [BCCT-15](BCCT-15-QUADRO-DE-RESSALVAS.md). Antes, a lista terminava em “`F-nnn`, ficha, numeração de `docs/teoria/fichas/`.” |
| 2.4 | 2026-12-23 | §1, item 6: o prefixo `RSV` passa a ser reservado no validador e no esquema do registro (RSV-0073, opção B). Antes, a nota do item dizia só “*(Acrescentado na revisão 2.3.)*” |
