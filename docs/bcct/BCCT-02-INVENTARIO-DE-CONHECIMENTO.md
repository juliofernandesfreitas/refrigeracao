# BCCT-02 · Inventário do conhecimento

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · `main` em `93b4f69` · revisado em 2026-12-10

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). Cada um dos 130 itens agora tem um nó principal na taxonomia científica, listado no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §3. Este inventário cobre só o que o app usa; o conhecimento que o app não usa é mapeado no [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md). Histórico no fim.

Este documento lista **todo o conhecimento científico e técnico que o código usa hoje**: teoria, fórmulas, propriedades físicas, tabelas, algoritmos e regras de diagnóstico. Para cada item, diz onde ele está no código, de onde veio, quais testes o cobrem e como foi classificado.

- IDs, fichas e fontes ligados a cada item: [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md).
- Como cada item é ou deve ser validado: [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md).
- Achados citados (`ACH-nn`): [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md).

---

## 1. Escalas de classificação (resumo)

A definição completa, com exemplos e critérios de mudança de nível, está no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 3.

| Dimensão | Níveis |
|---|---|
| **Profundidade (P)** — quanto de física o item carrega | **P1** número ou limiar isolado · **P2** tabela ou regra empírica · **P3** correlação semiempírica com domínio de validade · **P4** modelo físico simplificado · **P5** modelo físico de referência (equação de estado, formulação padrão) |
| **Fundamentação (F)** — em que fonte se apoia | **F0** sem fonte · **F1** experiência de campo ou pedido do Júlio [J] · **F2** fonte secundária (apostila [T], texto técnico sem autoria conferida) · **F3** fabricante (catálogo, manual, boletim) · **F4** norma ou handbook (ASHRAE, ABNT, ISO, EN, AHRI) · **F5** literatura primária revisada por pares ou base de referência (NIST, equações publicadas do CoolProp) |
| **Confiabilidade (C)** — confiança de que o valor implementado está certo para o uso que o app faz | **A** conferido contra fonte independente, sem divergência · **B** fonte F4/F5 bem transcrita, conferência parcial · **C** plausível, não conferido · **D** inconsistência ou divergência conhecida · **E** erro provável |
| **Abrangência (Ab)** — quanto do escopo do app o item cobre | **Am** ampla (todo o escopo) · **Pa** parcial (alguns fluidos ou aplicações) · **Re** restrita (caso único ou faixa estreita) |
| **Validação (V)** — que prova existe hoje | **V0** nenhum teste · **V1** teste de regressão (fixa o valor do próprio código) · **V2** teste contra exemplo da própria fonte · **V3** teste contra referência independente · **V4** dados de campo ou laboratório · **V5** desempenho estatístico medido |

Códigos de fonte, os mesmos de [`docs/teoria/fontes.md`](../teoria/fontes.md):

- **[T]** PDF “Termodinâmica e Diagnóstico em Refrigeração”;
- **[CP]** CoolProp 8.1.0;
- **[F]** fabricantes (Bitzer, Danfoss, Copeland, via [T]);
- **[J]** pedido ou experiência do Júlio;
- **[HC]** Heatcraft;
- **[THR]** tabela de rejeição de calor;
- **[R404]** derating R-404A;
- **[SOM]** tabela de sommelier;
- **ASHRAE-F** ASHRAE Fundamentals;
- **ASHRAE-R** ASHRAE Refrigeration.

---

## 2. Visão geral

| Domínio | Prefixo | Itens | Módulos principais | Testes principais |
|---|---|---|---|---|
| Propriedades dos fluidos | TER | 8 | `src/core/saturacao.ts`, `src/data/saturacao.json`, `tools/gerar_tabelas.py`, `src/core/linhaLiquido.ts` | `saturacao.test.ts` (11), `linhaLiquido.test.ts` (7) |
| Informação dos fluidos | FLU | 5 | `src/data/fluidos-info.json`, `tools/gerar_info_fluidos.py` | `busca-fluido.test.ts` |
| Metrologia e unidades | MET | 9 | `src/core/unidades.ts`, `src/ui/comoMedir.ts`, `src/bluetooth/testo552.ts`, `netlify/ia/comum.ts` | `saturacao.test.ts`, `como-medir.test.ts`, `testo552.test.ts` |
| Grandezas do ciclo | CIC | 13 | `src/core/diagnostico.ts`, `src/core/perfis.ts` | `diagnostico.test.ts` (15) |
| Diagnóstico | DIA | 13 | `diagnostico.ts`, `perfis.ts`, `contestacao.ts`, `sintomas.ts` | `diagnostico.test.ts`, `contestacao.test.ts` (21), `sintomas.test.ts` (12) |
| Equalização | EQU | 7 | `src/core/equalizacao.ts`, `linhaLiquido.ts` | `equalizacao.test.ts` (17), `linhaLiquido.test.ts` |
| Simulador | SIM | 4 | `src/core/simulador/**` | `simulador-mapeador.test.ts` (23), `simulador-catalogo.test.ts`, `simulador-modelos.test.ts` |
| Psicrometria | PSI | 7 | `src/core/cargaTermica/psicrometria.ts` | `carga-adega.test.ts` + fixture `psicrometria-estados.json` |
| Carga térmica de câmaras | CTE | 27 | `src/core/cargaTermica/*` | `carga-termica-*.test.ts`, `carga-adega.test.ts` |
| Adegas | ADG | 11 | `src/core/adega/*` | `carga-adega.test.ts` (21), `vinhos.test.ts` (8) |
| Seleção de equipamentos | SEL | 9 | `src/core/selecao/index.ts` | `carga-adega.test.ts` |
| Compressores | CMP | 3 | `src/core/compressores.ts`, `src/data/compressores.json` | `compressores.test.ts` (26) |
| Controladores | CTL | 3 | `assets/controladores/*.json`, `src/core/controladores/gerador/regras.ts` | `controladores.test.ts` (18), `gerador-parametros.test.ts` (36) |
| Vácuo e gravação | VAC | 6 | `src/core/avisosGravacao.ts`, `src/bluetooth/testo552.ts` (e `src/core/vacuo.ts` no PR #52) | `avisos-gravacao.test.ts` (16) |
| Elétrica | ELE | 2 | `src/core/sintomas.ts` | `sintomas.test.ts` |
| Inteligência artificial | IA | 3 | `netlify/ia/*.ts`, `src/core/debate.ts` | `debate.test.ts` (5), `escolha-ia.test.ts` |
| **Total** | | **130** | | |

### 2.1 Distribuição das classificações

Contagem feita por script sobre as 130 linhas das tabelas abaixo. Os 3 itens de IA não têm profundidade física (“—”).

| Dimensão | Contagem por nível |
|---|---|
| Profundidade | P1 52 · P2 25 · P3 20 · P4 22 · P5 8 · — 3 |
| Fundamentação | F0 3 · F1 26 · F2 25 · F3 17 · F4 51 · F5 8 |
| Confiabilidade | A 30 · B 40 · C 41 · D 17 · E 2 |
| Abrangência | Am 106 · Pa 13 · Re 11 |
| Validação | V0 14 · V1 68 · V2 34 · V3 14 · V4 0 · V5 0 |

Leitura:

- **Nenhum item tem validação de campo (V4) nem estatística (V5).**
- 82 de 130 itens (63%) têm só teste de regressão ou nenhum teste.
- 54 itens (42%) se apoiam só em experiência de campo, em fonte secundária ou em nada (F0–F2).
- A fundamentação forte (F4/F5) se concentra em psicrometria, carga térmica e propriedades dos fluidos.
- Os 19 itens com confiabilidade D ou E estão quase todos no diagnóstico, na seleção e nos catálogos.

---

## 3. Propriedades termodinâmicas dos fluidos (TER)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TER-001 | Tabela de saturação P×T, bolha e orvalho | 26 fluidos, −50 a 70 °C, passo de 1 K, kPa abs; `tcrit` e `classe` por fluido | [CP] CoolProp 8.1.0, HEOS | `src/data/saturacao.json`; gerador `tools/gerar_tabelas.py` | `saturacao.test.ts` (fixture `tabela_pdf_barg.json`, 15 colunas de 11 fluidos, ±0,35 K) | P5 | F5 | B | Am | V3 | 15 fluidos sem conferência externa; misturas HFO com parâmetros de interação não conferidos (ACH-15) |
| TER-002 | Interpolação na tabela | ln P linear em 1/T entre pontos vizinhos (mesma forma funcional da integrada de Clausius-Clapeyron, sem as hipóteses do modelo) | Método numérico clássico | `saturacao.ts:37-78` | `saturacao.test.ts` (ida e volta) | P3 | F5 | A | Am | V3 | Erro de interpolação desprezível em passos de 1 K. Método numérico sobre a tabela TER-001, não o modelo `MOD-0001`: a inclinação vem dos nós, não de h_lv/R_esp (etapa K+, K-AUD-10; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3) |
| TER-003 | Preenchimento de pontos que o CoolProp não resolve | Interpolação ln P × 1/T; extrapolação de até 6 K perto do ponto crítico; pontos marcados em `estimados` | [CP] + método do gerador | `tools/gerar_tabelas.py`; `saturacao.json` (`estimados`) | — | P3 | F2 | C | Pa | V0 | R-410A de 42 a 45 °C está entre os estimados (ACH-15) |
| TER-004 | Glide | glide(t) = T_orvalho(P_bolha(t)) − t | Definição | `saturacao.ts:29` | `saturacao.test.ts` (orvalho > bolha) | P4 | F4 | B | Am | V1 | Glide do R-454B 1,47 K × 1,29 K na fonte do Bloco 1 |
| TER-005 | Convenção para misturas | SA → orvalho na baixa; SR → bolha na alta; CTOA → média bolha/orvalho; DTD → orvalho | [T], [J] | `diagnostico.ts:73-89` | `diagnostico.test.ts` (R-407C) | P2 | F2 | D | Pa | V1 | DTD e CTOA distorcidos em glide alto (ACH-04) |
| TER-006 | Densidade do líquido saturado | ρ_l(T) tabelada, interpolada linearmente | [CP] | `linhaLiquido.ts:16`; `tools/gerar_densidade.py` | `linhaLiquido.test.ts` (R-134a 1147, R-22 1129 kg/m³ a 40 °C) | P5 | F5 | A | Am | V3 | Batem com o NIST (por referência) |
| TER-007 | Limites da tabela | Fora de [tmin, tmax] retorna nulo; tolerância de 0,2% no topo | Implementação | `saturacao.ts:58-80` | `saturacao.test.ts` (pressão fora da tabela) | P1 | F0 | B | Am | V1 | |
| TER-008 | R-744 (CO₂) | Só subcrítico, até 30 °C (`tcrit` 30,98 °C) | [CP] | `saturacao.json` | `saturacao.test.ts`, `linhaLiquido.test.ts` | P5 | F5 | B | Re | V1 | Sem modelo transcrítico (LAC-07) |

## 4. Informação dos fluidos (FLU)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FLU-001 | Composição das misturas | Frações mássicas, por exemplo R-410A 50/50 R-32/R-125 | ASHRAE 34 via [CP] | `src/data/fluidos-info.json` | — | P1 | F4 | A | Am | V0 | Conferidas por referência |
| FLU-002 | GWP (100 anos) | AR4; nas misturas, Σ wᵢ·GWPᵢ | IPCC AR4 via [CP] | `tools/gerar_info_fluidos.py`; `fluidos-info.json` | — | P1 | F4 | B | Am | V0 | Versão não aparece na tela (ACH-24) |
| FLU-003 | ODP | Por fluido | [CP] | idem | — | P1 | F4 | B | Am | V0 | |
| FLU-004 | Classe de segurança | A1, A2L, A3, B2L | ASHRAE 34 | `saturacao.json` (`classe`) | — | P1 | F4 | B | Am | V0 | Sem limite de carga nem regra de uso (LAC-01) |
| FLU-005 | Notas de óleo e aplicação | Texto de campo (POE, PAG, MO/AB) | [J], [F] | `fluidos-info.json` | — | P1 | F1 | C | Pa | V0 | |

## 5. Metrologia, unidades e protocolo de medição (MET)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MET-001 | Conversões de pressão | 1 psi = 6,894757 kPa; 1 bar = 100 kPa; 1 kgf/cm² = 98,0665 kPa | SI / NIST SP 811 | `unidades.ts:5-10` | `saturacao.test.ts` | P1 | F5 | A | Am | V3 | |
| MET-002 | Pressão atmosférica pela altitude | p = 101,325·(1 − 2,25577·10⁻⁵·h)^5,25588 kPa | Atmosfera padrão ISA (ISO 2533); ASHRAE-F Cap. 1 | `unidades.ts:15-16` | `saturacao.test.ts` (cidades do [T]) | P4 | F4 | A | Am | V3 | Ignora a variação do tempo (±1 a 2 kPa) |
| MET-003 | Manométrica → absoluta | p_abs = p_man·k + p_atm(h) | Definição | `unidades.ts:28` | `saturacao.test.ts` (BH: R-134a +0,91 K) | P4 | F4 | A | Am | V2 | |
| MET-004 | Absoluta → manométrica | p_man = (p_abs − 101,325)/k | Definição, ao nível do mar | `unidades.ts:33` | — | P1 | F4 | D | Am | V0 | Inconsistente com MET-003 (ACH-10) |
| MET-005 | Protocolo de medição | Regime de 10–20 min; sondas a 15 cm do compressor; alta pela linha de líquido; pinças 0,5–1 K entre si; recirculação se a face do condensador estiver 2–3 K acima da sombra | [T], [J] | `src/ui/comoMedir.ts` | `como-medir.test.ts` | P2 | F2 | C | Am | V1 | Texto; o app não confere a estabilidade (F2 do PR #33) |
| MET-006 | Ar do condensador estimado pela previsão do tempo | Usa a previsão quando o campo fica vazio | [J] | `src/core/debate.ts`; UI | `temp-ambiente.test.ts` | P1 | F1 | D | Am | V1 | Viés positivo esperado (ACH-21) |
| MET-007 | Avisos de leitura impossível | SA ou SR negativos etc. | [T] | `diagnostico.ts` (`avisosLeitura`) | `diagnostico.test.ts` | P1 | F2 | B | Pa | V1 | Faltam V-06 a V-08 (PR #33) |
| MET-008 | Vácuo | 1 mícron (mTorr) = 0,1333224 Pa | Definição | `src/bluetooth/testo552.ts` | `testo552.test.ts` | P1 | F5 | A | Am | V3 | |
| MET-009 | Leitura de foto do visor do manifold por IA | Instrução de leitura do layout HULTER | [J] | `netlify/ia/comum.ts` | `escolha-ia.test.ts` | P1 | F1 | C | Re | V0 | Sem conjunto de avaliação de acerto |

## 6. Grandezas do ciclo (CIC)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CIC-001 | SA total | T_sucção − T_orvalho(P_baixa) | [T]; ASHRAE-R | `diagnostico.ts:73-103` | `diagnostico.test.ts` (exemplo do [T]: SA 10 K) | P4 | F4 | A | Am | V2 | |
| CIC-002 | SA do evaporador | T_saída_evap − T_orvalho(P_baixa) | [T] | idem | `diagnostico.test.ts` | P4 | F4 | A | Am | V1 | Sem correção da perda de pressão na linha |
| CIC-003 | SR | T_bolha(P_alta) − T_líquido | [T] | idem | `diagnostico.test.ts` (SR 5 K) | P4 | F4 | A | Am | V2 | Sem correção de ΔP entre a tomada e o ponto de T (LAC-12) |
| CIC-004 | CTOA | T_cond(média bolha/orvalho) − T_ar_entra_cond | [T] | `diagnostico.ts:84-86` | `diagnostico.test.ts` | P4 | F2 | D | Am | V1 | Média em vez de bolha (ACH-04) |
| CIC-005 | Approach | T_líquido − T_ar_entra_cond | [T] | `diagnostico.ts` | — | P4 | F2 | B | Am | V0 | |
| CIC-006 | DTD | T_ar_retorno − T_evap(orvalho) | [T] | `diagnostico.ts:89` | `diagnostico.test.ts` | P4 | F2 | D | Am | V1 | Orvalho em misturas (ACH-04) |
| CIC-007 | ΔT do ar | T_retorno − T_insuflamento | [T] | `diagnostico.ts` | `diagnostico.test.ts` | P4 | F2 | B | Pa | V1 | Faixa fixa, sem considerar a umidade (E6 do PR #33) |
| CIC-008 | Queda no filtro secador | T_entrada − T_saída | [T] | `diagnostico.ts` | `diagnostico.test.ts` (restrição) | P2 | F2 | B | Am | V1 | |
| CIC-009 | SA de descarga mínimo | 30 K para R-744, R-407A/C/F, R-410A, R-22 e R-717; 20 K nos demais | [F] via [T] | `perfis.ts:123` | `diagnostico.test.ts` | P1 | F3 | C | Am | V1 | Fonte primária a localizar |
| CIC-010 | Temperatura máxima de descarga | Hermético de refrigeração 107 °C (104 °C com R-448A/R-449A); alternativo ou scroll 130 °C; scroll Copeland 135 °C | [F] via [T] | `perfis.ts:115-117` | `diagnostico.test.ts` | P1 | F3 | C | Pa | V1 | Medida a 15 cm na linha, não na válvula |
| CIC-011 | SA alvo do capilar | (3·TBU − TBS − 8,89)/2; sem carga abaixo de 2,8 K | Carrier (°F) via [T] | `diagnostico.ts:56-66` | `diagnostico.test.ts` (3 pontos da tabela) | P3 | F3 | B | Re | V2 | Conversão exata; domínio não conferido (ACH-12) |
| CIC-012 | Corrente relativa | I / I_nominal | [T] | `diagnostico.ts:139` | `diagnostico.test.ts` | P1 | F2 | C | Am | V1 | Ver DIA-006 |
| CIC-013 | Razão de compressão | P_alta,abs / P_baixa,abs | Definição | `equalizacao.ts:109` | `equalizacao.test.ts` | P4 | F4 | A | Am | V1 | |

## 7. Diagnóstico (DIA)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| DIA-001 | Perfis de aplicação e faixas | 8 perfis: `ac_capilar`, `ac_vet`, `ac_inverter`, `ref_media`, `ref_baixa`, `camara_resfriados`, `camara_congelados`, `adega`. Faixas de SA, SR, DTD, CTOA e ΔT do ar (tabela 7.1) | [T], [J], práticas dos EUA convertidas de °F | `perfis.ts:41-85` | `diagnostico.test.ts` | P2 | F2 | C | Am | V1 | DTD de adega e de congelados conflitantes (ACH-09) |
| DIA-002 | Faixa de SA pelo alvo | [alvo − 3; alvo + 3] K no capilar | [J] | `diagnostico.ts:117` | `diagnostico.test.ts` | P1 | F1 | C | Re | V1 | Tolerância sem fonte |
| DIA-003 | Classificação | baixo / normal / alto por faixa fechada, sem zona limítrofe | Implementação | `diagnostico.ts` (`classificar`) | `diagnostico.test.ts` | P1 | F0 | D | Am | V1 | Faixas menores que a incerteza (ACH-03) |
| DIA-004 | Pressão de baixa substituta | DTD alto → `pBaixa = baixo`; DTD baixo → `alto` | [J] | `diagnostico.ts:134-136` | `diagnostico.test.ts` | P2 | F1 | D | Am | V1 | Erro de sinal na carga térmica (ACH-01) |
| DIA-005 | Pressão de alta substituta | Classe do CTOA | [T] | `diagnostico.ts:137` | `diagnostico.test.ts` | P2 | F2 | C | Am | V1 | |
| DIA-006 | Corrente | < 0,6 → baixa; > 1,0 → alta | [J] | `diagnostico.ts:139` | `diagnostico.test.ts` | P1 | F1 | D | Am | V1 | Não depende da condição (ACH-11) |
| DIA-007 | Matriz de falhas | 10 falhas × 6 indicadores com estados esperados (tabela 7.2) | [T], F-001, [J] | `diagnostico.ts:163-185` | `diagnostico.test.ts` (5 casos sintéticos) | P2 | F2 | C | Am | V2 | A1 decidida e não aplicada (PR #33); carga térmica marcada “a confirmar” |
| DIA-008 | Pontuação | Σ(±w)/Σw, com w = 2 se o indicador está anormal e 1 se normal; restrição +3 se a queda no filtro passa de 2 K; mostra até 3 falhas com ≥ 0,4 | [J] | `diagnostico.ts:195-255` | `diagnostico.test.ts` | P2 | F1 | C | Am | V1 | Sem calibração (ACH-17); exibida como índice heurístico de −1 a +1, não como porcentagem (ACH-27, `indiceHeuristico.ts`) |
| DIA-009 | Alertas | CTOA > 19 K crítico; SA alvo < 2,8 K; sistema com reservatório; DTD < 5 K na adega; descarga; SA < 3 K | [T], [J] | `diagnostico.ts:215-245` | `diagnostico.test.ts` | P1 | F2 | C | Am | V1 | |
| DIA-010 | Teste de pressão estática para GNC | Máquina parada e equalizada: diferença = T_bolha(P) − T_ambiente; suspeita acima de 1,7 K | Prática dos EUA (3 °F), [T] | `diagnostico.ts:262-267` | `diagnostico.test.ts` | P4 | F2 | B | Am | V1 | Método físico certo; limiar de campo |
| DIA-011 | Contestação | 22 conferências de campo; efeitos descarta / enfraquece (−0,3) / reforça (+0,3) / confirma; leituras duvidosas saem da pontuação | [J], F-004 | `contestacao.ts:16-300` | `contestacao.test.ts` (21) | P2 | F1 | C | Am | V1 | Pesos sem calibração |
| DIA-012 | Sintomas → causas | 5 sintomas (não gela, congela, pinga, disjuntor, barulho), com causas em ordem de campo ligadas às falhas | [J] | `src/core/sintomas.ts` | `sintomas.test.ts` (12) | P2 | F1 | C | Am | V1 | |
| DIA-013 | Testes de confirmação e ajuste da VET | Bulbo na água com gelo / aquecido na mão; ajuste de ¼ de volta e espera de 15 min; bulbo entre 1 e 4 h (tubo até 22 mm) ou às 4 ou 8 h, nunca às 6 h | [T], [F] (Danfoss/Sporlan) | `diagnostico.ts` (`FALHAS.confirmar`), `src/ui/dicas.ts`, `src/ui/mais/AjudaVet.tsx` | `dicas.test.ts` | P2 | F3 | B | Pa | V1 | Coerente com os manuais (por referência) |

### 7.1 Faixas dos perfis (`perfis.ts`)

| Perfil | SA evap (K) | SA total (K) | SR (K) | DTD (K) | CTOA (K) | ΔT ar (K) | Origem provável |
|---|---|---|---|---|---|---|---|
| `ac_capilar` | — (alvo) | 5–12 | 3–8 | 16,6–22,2 (= 30–40 °F) | 8,3–16,7 (= 15–30 °F) | 9,4–11,7 (= 17–21 °F) | Prática dos EUA, era SEER 10–13 |
| `ac_vet` | 5–7 | 8–17 | 3–8 | 16,6–22,2 | 8,3–16,7 | 9,4–11,7 | idem |
| `ac_inverter` | 3–6 | 5–30 | 3–8 | 16,6–22,2 | 8,3–12,2 | 9,4–11,7 | idem; a faixa larga de SA total reflete a VEE |
| `ref_media` | 3–6 | 8–17 | 0–3 | 3,9–7,3 (= 7–13 °F) | 8,3–11,1 (= 15–20 °F) | — | Prática dos EUA |
| `ref_baixa` | 1–3 | 8–17 | 0–3 | 3,9–7,3 | 5,6–8,3 (= 10–15 °F) | — | idem |
| `camara_resfriados` | 3–6 | 8–17 | 0–3 | 3,9–7,3 | 8,3–11,1 | — | idem |
| `camara_congelados` | 1–3 | 8–17 | 0–3 | 3,9–7,3 | 5,6–8,3 | — | idem; a F-007 pede DTD de 6–8 K |
| `adega` | 4–7 | 8–17 | 3–8 | 8–11 | 8,3–11,1 | — | Sem fonte para o DTD |

### 7.2 Matriz de falhas (`diagnostico.ts:163-185`)

B = baixo, N = normal, A = alto; “BN” = baixo ou normal. Entre parênteses, o valor para capilar e para válvula quando eles diferem.

| Falha | pBaixa (via DTD) | pAlta (via CTOA) | SA | SR | Corrente | ΔT ar | Observação científica |
|---|---|---|---|---|---|---|---|
| `falta` | B | B | A | B | BN | BN | Padrão clássico |
| `excesso` | NA | A | B (capilar) / BN (válvula) | A | NA | BN | |
| `restricao` | B | BN | A | A | BN | BN | A1 decidida: tirar pAlta |
| `ar_evap` | B | BN | B (capilar) / BN (válvula) | BN | BN | A | |
| `ar_cond` | NA | A | NA (capilar) / N (válvula) | — | A | BN | |
| `gnc` | NA | A | N | A | NA | BN | Confirmação pela pressão estática |
| `vet_fechada` | B | BN | A | NA | B | B | Só válvula; A1: tirar pAlta |
| `vet_aberta` | A | BN | B | BN | NA | BN | Só válvula |
| `compressor` | A | B | NA | — | B | B | |
| `carga_termica` | **A** | A | A | N | A | — | **Contradiz o substituto DTD (ACH-01)** |

## 8. Equalização de componentes (EQU)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EQU-001 | COP estimado | min(6; max(1,2; 0,55·T_e/(T_c − T_e))), em K | [J] | `equalizacao.ts:86-88` | `equalizacao.test.ts` | P3 | F1 | C | Am | V1 | Fração de Carnot fixa |
| EQU-002 | Capacidade do trocador fora do ponto | Proporcional ao DT (ou CTOA) medido / de catálogo | [J] | `equalizacao.ts` | `equalizacao.test.ts` | P3 | F1 | C | Am | V1 | Ignora a serpentina molhada e a vazão de ar |
| EQU-003 | Relações de capacidade | Evaporador 0,85–1,3; condensador 0,95–1,5; expansão 1,0–2,0; desvio 0,85 | [J] (“a confirmar”) | `equalizacao.ts:41-49` | `equalizacao.test.ts` | P1 | F1 | C | Am | V1 | |
| EQU-004 | ΔP mínimo na válvula | 350 kPa | [J] (“a confirmar”) | `equalizacao.ts:51` | `equalizacao.test.ts` | P1 | F1 | C | Pa | V1 | Depende da válvula e do orifício |
| EQU-005 | Razão de compressão | Atenção acima de 8; crítico acima de 10 | [J] | `equalizacao.ts:52` | `equalizacao.test.ts` | P1 | F1 | C | Am | V1 | O envelope real é em (T_e, T_c) |
| EQU-006 | Linha de líquido | ΔP = ρ_l·g·Δz (g = 9,80665); SR perdido = ΔP/(dP/dT) na bolha; flash gas se SR na válvula ≤ 0 | Física (hidrostática) | `linhaLiquido.ts:11-78` | `linhaLiquido.test.ts` (7) | P4 | F5 | A | Am | V3 | Perda por atrito só como valor digitado (LAC-10) |
| EQU-007 | Calor a rejeitar | Q_comp + W (informada) ou Q·(1 + 1/COP) | Balanço de energia | `equalizacao.ts` | `equalizacao.test.ts` | P4 | F4 | B | Am | V1 | |

## 9. Simulador (SIM)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SIM-001 | Árvore de 7 cenários | Ordem: SH < 3 K → retorno de líquido; ventilador parado ou pAlta alta → condensador sujo; SH alto + capilar → falta; SH alto + SR baixo → falta; SH alto + SR alto → filtro (ΔT > 2 K) ou orifício; carga < 70% → hunting; tudo normal → normal | [T], F-001 | `DiagnosticToCircuitMapper.ts:56-97` | `simulador-mapeador.test.ts` (23) | P2 | F2 | D | Pa | V1 | Diverge da matriz (ACH-02) |
| SIM-002 | Constantes | SH_RETORNO_LIQUIDO 3 K; DT_FILTRO_OBSTRUIDO 2 K; CARGA_ORIFICIO_HUNTING 0,7 | [T], F-001 | `DiagnosticToCircuitMapper.ts:18-22` | idem | P1 | F2 | D | Am | V1 | Hunting 70% × 50% (ACH-19) |
| SIM-003 | Orifícios da VET | Orifícios 0X a 06; padrão 02 com equalização externa | [F] Danfoss | `src/core/simulador/model/expansao.ts` | `simulador-modelos.test.ts` | P1 | F3 | C | Re | V1 | Capacidades por orifício não conferidas (F-001 P8) |
| SIM-004 | Faixas típicas por componente | Textos; por exemplo SH do parafuso 5–10 K, do centrífugo 0,5–2 K, descarga 70–95 °C, queda na solenoide ≤ 1 K, diferencial do pressostato de baixa 0,5–1,5 bar | Sem fonte registrada | `src/core/simulador/catalogo/ComponentInfoCatalog.ts` | `simulador-catalogo.test.ts` | P1 | F0 | C | Am | V0 | Conhecimento em texto, fora da regra de ouro |

## 10. Psicrometria (PSI)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PSI-001 | Pressão de saturação do vapor d’água | Hyland-Wexler (1983): água de 0 a 200 °C e gelo de −100 a 0 °C | ASHRAE-F Cap. 1, eq. 5 e 6 | `psicrometria.ts:42-55` | `carga-adega.test.ts` + `psicrometria-estados.json` | P5 | F4 | A | Am | V3 | Coeficientes conferidos por referência |
| PSI-002 | Razão de umidade | W = 0,621945·p_w/(p − p_w) | ASHRAE-F Cap. 1 | `psicrometria.ts` | idem | P5 | F4 | A | Am | V3 | Sem fator de intensificação f (erro < 0,5%) |
| PSI-003 | W pelo bulbo úmido | Eq. 33 (TBU ≥ 0) e 35 (TBU < 0) | ASHRAE-F Cap. 1 | `psicrometria.ts:57-62` | idem (8 cidades) | P5 | F4 | A | Am | V3 | |
| PSI-004 | Entalpia do ar úmido | h = 1,006·t + W·(2501 + 1,86·t) kJ/kg de ar seco | ASHRAE-F Cap. 1 | `psicrometria.ts:75` | idem | P5 | F4 | A | Am | V3 | |
| PSI-005 | Volume específico e densidade | v = 0,287042·T·(1 + 1,607858·W)/p; ρ = (1 + W)/v | ASHRAE-F Cap. 1 | `psicrometria.ts:100-105` | idem | P5 | F4 | A | Am | V3 | |
| PSI-006 | Orvalho e TBU | Inversão da p_ws; TBU por bisseção | Métodos numéricos | `psicrometria.ts:102` | `carga-adega.test.ts` (UR → TBU → UR) | P4 | F4 | A | Am | V3 | |
| PSI-007 | Domínio de validade | TBS −50 a 60 °C; UR 0 a 100%; TBU ≤ TBS; altitude −100 a 3.000 m | Implementação | `psicrometria.ts:77` | `carga-adega.test.ts` (entrada fora da faixa) | P1 | F4 | A | Am | V1 | |

## 11. Carga térmica de câmaras (CTE)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CTE-001 | Transmissão pelas paredes | U = f/(R_si + Σe/λ + R_se), f = 1,15 com pontes térmicas; Q = U·A·(Δt + Δt_solar) | ASHRAE-R Cap. 24; NBR 15220-2; [J] (f) | `transmissao.ts:68-169` | `carga-adega.test.ts` (PIR de 100 mm: 0,2028 e 0,2332) | P4 | F4 | B | Am | V2 | O fator 1,15 é heurístico |
| CTE-002 | λ dos materiais | PIR 0,021; PUR 0,023; XPS 0,032; EPS 0,036; lã de rocha 0,040; concreto 1,75; argamassa 1,15; tijolo 0,80; drywall 0,35; madeira 0,15; vidro 1,0 W/m·K | NBR 15220-2 (alvenaria), fabricantes (isolantes), Bloco 4 | `transmissao.ts:10-22` | idem | P1 | F4 | C | Am | V2 | O λ dos isolantes deveria ser o envelhecido (LAC-15) |
| CTE-003 | Resistências superficiais | Parede externa 0,13/0,04; divisória 0,13/0,13; teto descendente 0,17/0,04; teto interno 0,17/0,17 m²K/W | NBR 15220-2 | `transmissao.ts:29-38` | idem | P1 | F4 | A | Am | V2 | |
| CTE-004 | Acréscimo solar | Claro L/N/O/telhado 3/2/3/5 K; médio 4/3/4/9; escuro 5/3/5/11; face sul 0 (hemisfério sul) | ASHRAE-R Cap. 24, Tab. 1 | `transmissao.ts:48-52` | — | P2 | F4 | A | Am | V0 | Conferido por referência |
| CTE-005 | U de vidros (centro do vidro) | 5,7 / 5,5 / 2,8 / 2,6 / 1,7 / 1,2 / 0,7 W/m²K | F-007 (tipo EN 673) | `transmissao.ts:57-65` | `carga-adega.test.ts` | P1 | F3 | B | Am | V2 | U do centro, sem caixilho; Rse externo (ACH-13) |
| CTE-006 | Trocas de ar por volume | Tabela de 5,7 a 8.495 m³ (= 200 a 300.000 ft³), acima e abaixo de 0 °C, interpolada em log-log, sem extrapolar | ASHRAE-R Cap. 24 (tabela clássica) | `infiltracao.ts:8-30` | `carga-adega.test.ts` | P2 | F4 | B | Am | V2 | |
| CTE-007 | Fatores de uso | Normal 1,0; intenso 2,0; longa estocagem 0,6 | ASHRAE-R Cap. 24 | `infiltracao.ts:18-22` | idem | P1 | F4 | B | Am | V1 | |
| CTE-008 | Geada na infiltração | Abaixo de 0 °C: Δh += 334·ΔW | Calor de fusão do gelo | `infiltracao.ts:100` | idem | P4 | F4 | B | Am | V1 | |
| CTE-009 | Infiltração por porta | q = 0,221·A·(h_i − h_r)·ρ_r·√(1 − ρ_i/ρ_r)·√(gH)·F_m; F_m = [2/(1 + (ρ_r/ρ_i)^(1/3))]^1,5 | Gosney & Olama (1975); ASHRAE-R Cap. 24 | `infiltracao.ts:120-130` | `carga-adega.test.ts` + `gosney-olama-porta.json` | P4 | F5 | A | Am | V3 | −0,04% contra o valor informado |
| CTE-010 | Fluxo e proteção da porta | D_f = 0,8 se ΔT > 11 K, senão 1,1; fator residual: nenhuma 1, cortina de PVC 0,6, cortina de ar 0,5, aquecida 0,3, porta rápida 0,2, antecâmara 0,15 | ASHRAE-R Cap. 24 | `infiltracao.ts:37-45`, `:140` | idem | P2 | F4 | B | Am | V2 | Eficácia real das cortinas varia muito (LAC-16) |
| CTE-011 | Propriedades do produto (Siebel) | c₁ = 0,837 + 3,349·X_w; c₂ = 0,84 + 1,26·X_w; h_if = 334·X_w; t_f = −2 °C | ASHRAE-R Cap. 19 | `produto.ts:17-25` | `carga-termica-produto.test.ts` | P3 | F4 | B | Am | V2 | Sem fração não congelada (ACH-14) |
| CTE-012 | Casos exclusivos e CF | Resfriar, congelar ou já congelado (trava T7); CF 0,5–1 só na parte sensível acima de t_f e só na potência (T6); sugestões: bovina 0,67, carnes 0,8 | F-002 | `produto.ts:56-142` | idem (carne: 292.102 kJ; 6,762 kW) | P3 | F4 | B | Am | V2 | |
| CTE-013 | Pull-down e regime | q = Q/(3600·n); por dia, Q·24/n | ASHRAE-R Cap. 24 | `produto.ts` | idem | P3 | F4 | B | Am | V2 | “Q24h” não é a energia física do dia (nota do ACH, n < 24 h) |
| CTE-014 | Embalagens | Massa e calor específico próprios (T9) | ASHRAE-R Cap. 24 | `produto.ts` | idem | P3 | F4 | B | Am | V1 | |
| CTE-015 | Respiração | Q = m·R·0,0864 kJ/dia (R em mW/kg); log-linear em T; usa R_max | ASHRAE-R Cap. 19 | `respiracao.ts:13-23` | `carga-termica-produto.test.ts` (maçã: 20.909 kJ/dia) | P3 | F4 | C | Re | V2 | Só há dados a 0 °C (ACH-14) |
| CTE-016 | Catálogo de produtos | Validação: h_if ≈ 334·X_w ± 15%; R_min ≤ R_max etc. | F-002 | `catalogo.ts:60-128`; `src/data/produtos.json` | `carga-termica-catalogo.test.ts` (6) | P1 | F4 | D | Re | V1 | Os 15 produtos estão “pendente” |
| CTE-017 | Pessoas em câmara | 272 − 6·t W (× 1,25 com entrada frequente) | ASHRAE-R Cap. 24 | `internas.ts:32-45` | `carga-termica-internas.test.ts` | P3 | F4 | A | Am | V2 | |
| CTE-018 | Pessoas em adega | Sentado 66/31; leve 72/45; em pé 75/70 W (sensível/latente) | ASHRAE-F Cap. 18 (24 °C) | `internas.ts:21-25` | idem | P2 | F4 | D | Re | V1 | Valores de 24 °C usados a 13 °C (ACH-13) |
| CTE-019 | Iluminação | 2–6 (LED), 10–16, 20–32 W/m²; × 1,23 com reator ferromagnético | F-002 / ASHRAE-R | `internas.ts:82` | idem | P1 | F4 | B | Am | V2 | |
| CTE-020 | Motores | Casos A, B e C; 1246 / 1084 / 865 W por HP no eixo | ASHRAE-R Cap. 24 (4250 / 3700 / 2950 Btu/h·hp) | `internas.ts:97-102` | idem | P2 | F4 | A | Am | V2 | |
| CTE-021 | Empilhadeiras e anti-suor | 3–5 kW por empilhadeira; anti-suor 50–100 / 100–300 W por porta | F-002 | `internas.ts` | idem | P1 | F2 | C | Am | V1 | |
| CTE-022 | Degelo | Implícito (pelo t_op) ou explícito: Q₅ = P·t·N·f_retido; t_líquido = 24 − N·(t_deg + t_gotej), mínimo 12 h; f_retido 0,3–0,8 | ASHRAE-R Cap. 24, F-002 | `degelo.ts:90-137` | `carga-termica-fechamento.test.ts` | P3 | F4 | B | Am | V2 | |
| CTE-023 | Redução da capacidade do evaporador | 3 / 5 / 8 / 10% conforme o degelo; só na seleção (T4) | F-002 | `degelo.ts` | idem (T4) | P1 | F2 | C | Am | V1 | Pendência: soma com o t_op |
| CTE-024 | Perfis de câmara | FS e t_op: resfriados naturais 10–15% e 16–18 h; resfriados elétrico/gás 18–22 h; congelados 16–20 h; túnel FS 10–50%; adega FS 0–10% e 20–24 h | ASHRAE-R, F-002, F-007 | `degelo.ts:20-24` | idem | P1 | F4 | B | Am | V1 | Adega “+10 a +18 °C” (ACH-08) |
| CTE-025 | Fechamento | q_req = (1 + FS)·E/[3600·(t − (1 + FS)·0,0731·h_v)]; ventiladores a 73,1 W/kW | F-002 | `fechamento.ts:12-223` | `carga-termica-fechamento.test.ts` (16) | P3 | F2 | C | Am | V2 | 73,1 W/kW sem fonte (ACH-22) |
| CTE-026 | Túnel por lote | Potência do lote + demais cargas médias; lotes e degelos cabendo em 24 h | F-002 | `fechamento.ts:121-160` | idem | P3 | F4 | B | Re | V2 | |
| CTE-027 | Travas T1–T15 | Regras de consistência (sem dupla contagem do degelo, casos exclusivos etc.) | F-002, F-007 | `cargaTermica/*`, `adega/*` | `carga-termica-*.test.ts` | P2 | F4 | A | Am | V2 | Boa prática de engenharia de software científica |

## 12. Adegas (ADG)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ADG-001 | Microclima por uso | Guarda 12–14 °C (13), UR 60–65% (aceitável 50–70%); barricas 12–15 °C, UR 75–85%; serviço de brancos e rosés 7–12 °C; tintos jovens 11–16 °C | F-007, [SOM] | `microclima.ts:13-17` | `carga-adega.test.ts` | P1 | F2 | C | Am | V1 | Quatro definições no app (ACH-08) |
| ADG-002 | Temperaturas de serviço por vinho | Tabela de sommelier | [SOM] | `adega/vinhos.ts` | `vinhos.test.ts` (8) | P1 | F2 | C | Am | V1 | Fonte a identificar |
| ADG-003 | Capacidade térmica das garrafas | C = m_vinho·3,80 + m_vidro·0,84; garrafa padrão de 750 mL = 3,27 kJ/K | F-007 | `garrafas.ts:12-18` | `carga-adega.test.ts` | P3 | F4 | A | Am | V2 | |
| ADG-004 | Ponto de congelamento do vinho | t_f = −3,9 − 0,55·(ABV − 10) °C | F-007 | `garrafas.ts:26` | idem (12% vol.) | P3 | F2 | C | Am | V2 | Ajuste linear sem fonte primária |
| ADG-005 | Inércia | τ = C/(UA·3,6) h; aquecimento exponencial | F-007 | `garrafas.ts` | idem (600 garrafas: τ 26,8 h) | P4 | F4 | B | Am | V2 | Ignora a massa da construção |
| ADG-006 | Reposição de garrafas | Q = C·ΔT; P = Q/(3600·t) | F-007 | `garrafas.ts:61` | idem (120 garrafas: 4.709 kJ/dia) | P4 | F4 | A | Am | V2 | |
| ADG-007 | Condensação em vidros | T_s = T_e − (U/h_ext)·(T_e − T_i); h_ext = 7,7 W/m²K; margem de 2 K sobre o orvalho | F-007; NBR 15220-2 (1/0,13) | `vidros.ts:10-47` | idem (3 casos) | P4 | F4 | B | Am | V2 | U com Rse externo (ACH-13) |
| ADG-008 | SHR e retirada de água | ṁ = q_lat·3,6/h_fg, h_fg = 2450 kJ/kg | F-007 | `microclima.ts:32` | idem (0,165 e 0,043 kg/h) | P4 | F4 | A | Am | V2 | |
| ADG-009 | Conferência por W/m³ | 36–47 W/m³ sem vidro; 47–94 W/m³ com 20% ou mais de vidro | F-007 (prática de mercado) | `cargaAdega.ts:87-89` | `carga-adega.test.ts` | P1 | F2 | C | Pa | V1 | Benchmark sem fonte primária |
| ADG-010 | Temperatura do solo | T_solo = TBU externa de projeto, UR 100% | F-007 / [J] | `cargaAdega.ts:113`, `:158` | `carga-adega.test.ts` | P1 | F1 | D | Am | V1 | Heurística incomum (ACH-13) |
| ADG-011 | Carga da adega de ponta a ponta | Junta transmissão, infiltração, garrafas, pessoas, iluminação e fechamento com FS ≤ 10% | F-007 | `cargaAdega.ts` | `carga-adega.test.ts` | P3 | F4 | B | Am | V2 | |

## 13. Seleção de equipamentos (SEL)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SEL-001 | Classes de evaporador por DT | 1: 4–5 K (UR 90–95%); 2: 6–7 K; 3: 7–9 K; 4: 9–12 K (UR 50–65%) | [HC]/F-007 | `selecao/index.ts:12-20` | `carga-adega.test.ts` | P2 | F3 | B | Am | V1 | |
| SEL-002 | Fator de altitude | 1,00 (0 m) a 1,17 (2.134 m) | [HC] | `selecao/index.ts:25` | idem (762 m: 1,06) | P2 | F3 | B | Am | V2 | |
| SEL-003 | Perda pela temperatura do ar | 27 °C 1,0; 32 °C 0,932; 38 °C 0,85; 43 °C 0,775 | [R404] | `selecao/index.ts:26` | idem (35 °C: 0,891) | P2 | F3 | D | Re | V2 | Conceito de unidade condensadora (ACH-07) |
| SEL-004 | Fator THR | 1,47 (−34,4 °C) a 1,14 (+10 °C), com condensação a 43 °C | [THR] | `selecao/index.ts:47` | idem (−17,8 °C: 1,32) | P2 | F3 | E | Pa | V2 | Implica 69 a 83% de Carnot (ACH-06) |
| SEL-005 | Margem do compressor | 1,05–1,30; adega 1,05–1,15 | F-007 | `selecao/index.ts:64` | idem | P1 | F2 | D | Am | V1 | Conflita com 70–85% (ACH-18) |
| SEL-006 | Aplicação pela evaporação | HBP ≥ 0 °C; MBP de −15 a 0 °C; LBP abaixo de −15 °C | Convenção de mercado | `selecao/index.ts:114` | — | P1 | F3 | B | Am | V0 | Limites variam por fabricante |
| SEL-007 | Evaporador no catálogo | q·(DT_cat/DT_proj)·f_alt | [HC] | `selecao/index.ts:135` | `carga-adega.test.ts` | P3 | F3 | B | Am | V1 | Linear com o DT |
| SEL-008 | Candidatos de compressor | Capacidade de catálogo (condição ASHRAE) / q ≥ 1, os 3 primeiros | [J] | `selecao/index.ts:146-152` | `carga-adega.test.ts` | P1 | F1 | E | Am | V1 | Sem correção para o ponto (ACH-05) |
| SEL-009 | Condensador | THR = max(q·f, q + W_el); capacidade de catálogo = THR·f_alt/f_amb | [THR], [R404] | `selecao/index.ts:156-170` | idem | P3 | F3 | D | Am | V2 | |

## 14. Compressores (CMP)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CMP-001 | Catálogo de compressores | 42 modelos (Embraco 14, Danfoss 10, Tecumseh 8, Copeland 7, Elgin 3); R-134a 20, R-404A 11, R-600a 4, R-290 3, R-22 3, R-410A 1; capacidade, RLA, LRA, partida, óleo | [F] | `src/data/compressores.json`; `compressores.ts` | `compressores.test.ts` (26) | P1 | F3 | D | Pa | V1 | 0 de 42 com `conferido: true` |
| CMP-002 | Condições de classificação | LBP −23,3/54,4 °C; MBP −6,7/48,9 °C; HBP +7,2/54,4 °C | ASHRAE / AHRI 540 | `compressores.json` (`condicoesCapacidade`) | — | P1 | F4 | B | Am | V0 | Faltam o gás de retorno e o líquido a 32,2 °C; o EN 12900 não aparece |
| CMP-003 | Validações de dados | LRA > RLA; tipo de partida conhecido; 1 W = 3,412 BTU/h | Definições | `compressores.ts:80-110` | `compressores.test.ts` | P1 | F4 | A | Am | V1 | |

## 15. Controladores (CTL)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CTL-001 | Catálogo de controladores | 19 modelos (Full Gauge, Ageon, Dixell, Coel etc.); 11 conferidos com a versão do manual; 8 “a conferir” (variantes copiadas do modelo base) | [F] manuais | `assets/controladores/*.json` | `controladores.test.ts` (18) | P1 | F3 | B | Pa | V2 | |
| CTL-002 | Perfis de parâmetros | Congelados SP −18 (−25 a −12), resfriados 2 (−2 a 10), cervejeira −4, adega 14 (10 a 18), balcão 3; diferencial 2 K; degelo por tipo, número por dia e fim por temperatura | [J], [F] | `controladores/gerador/regras.ts:32-52` | `gerador-parametros.test.ts` (36) | P2 | F1 | C | Am | V1 | Adega (ACH-08) |
| CTL-003 | Limites do gerador | Diferencial 1–6 K; compressor desligado 3–10 min; máximo de 10 partidas/h; SP −40 a 25 °C | [J], [F] | `regras.ts:58-75` | idem | P1 | F3 | C | Am | V1 | Partidas/h variam por compressor |

## 16. Vácuo, estanqueidade e gravação (VAC)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| VAC-001 | Meta de vácuo | 500 mícrons | Prática de campo | `avisosGravacao.ts:43` | `avisos-gravacao.test.ts` | P1 | F1 | C | Am | V1 | Fonte a citar (ACH-25) |
| VAC-002 | Leitura do decaimento | Subiu mais de 20% e ≥ 100 µ → alerta; sobe e para = umidade; sobe sempre = vazamento | Prática de campo | `avisosGravacao.ts:165-168` | idem | P2 | F1 | C | Am | V1 | |
| VAC-003 | Pressões equalizadas | \|P_alta − P_baixa\| < 15 psi | [J] | `avisosGravacao.ts:41`, `:95` | idem | P1 | F1 | C | Am | V1 | |
| VAC-004 | Instabilidade da baixa | Variação acima de max(5 unidades; 10%) no intervalo de 5 min | [J] | `avisosGravacao.ts` | idem | P1 | F1 | C | Am | V1 | |
| VAC-005 | Ebulição da água no vácuo | Fornecida pelo próprio Testo 552 | [F] Testo | `src/bluetooth/testo552.ts` | `testo552.test.ts` | P1 | F3 | B | Am | V1 | |
| VAC-006 | Decaimento e nitrogênio (**só no PR #52**) | 10 min com limite de 1.000 µ; patamar se o ritmo final < 0,35 do inicial; N₂ corrigido pela temperatura (gás ideal), tolerância de 1 psi | [J] | `src/core/vacuo.ts` (PR #52) | `tests/vacuo.test.ts` (PR #52) | P3 | F1 | C | Am | V1 | Fora da `main` |

## 17. Elétrica (ELE)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ELE-001 | Enrolamentos do motor monofásico | A maior das leituras C-R, C-S e S-R é a soma das outras duas; isolamento de cada terminal para a carcaça | Circuito em série; prática | `sintomas.ts:171-172` | `sintomas.test.ts` | P2 | F4 | A | Am | V1 | Sem valores de referência (LAC-13) |
| ELE-002 | Verificações qualitativas | Capacitor (µF), contatos da contatora, tensão na bobina | Prática | `sintomas.ts:157-207` | `sintomas.test.ts` | P1 | F1 | C | Am | V1 | Sem tolerâncias numéricas |

## 18. Inteligência artificial (IA)

| ID | Conhecimento | Expressão / valor | Fonte | Código | Testes | P | F | C | Ab | V | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| IA-001 | Debate com IA | Tom de colega, até 120 palavras, regras de segurança, saída em JSON pelo esquema; Claude, ChatGPT ou Gemini | [J] | `netlify/ia/debate.ts` | `debate.test.ts` (5) | — | F1 | C | Am | V1 | Não consulta a BCCT (ACH-20) |
| IA-002 | Leitura de foto do visor | Instruções do layout | [J] | `netlify/ia/comum.ts` | `escolha-ia.test.ts` | — | F1 | C | Re | V0 | Sem medida de acerto |
| IA-003 | Contexto enviado à IA | Leituras, cálculos, hipóteses, contestação; ar do condensador pela previsão | [J] | `src/core/debate.ts` | `debate.test.ts`, `indice-heuristico.test.ts` | — | F1 | B | Am | V1 | Hipóteses com índice heurístico, não porcentagem (ACH-27) |

---

## 19. Conhecimento nos PRs abertos (fora da `main`)

Não está no código; fica registrado aqui para o revisor saber que **já foi analisado**:

| Origem | Conteúdo | Situação |
|---|---|---|
| PR #33, F-002 metrologia (Bloco 1) | Conversões, erro de instrumento (EN 837-1), regra bolha/orvalho, casos de borda B-1 a B-13, validações V-01 a V-09, decisões D-1 a D-8 | Analisada; o item D-3 tem o sentido do erro do DTD invertido (ACH-04) |
| PR #33, F-003 (Bloco 2) | Expansão, VEE, CO₂ transcrítico, envelope do compressor, óleo POE | Analisada |
| PR #33, F-004 (Bloco 3) | Matriz de 9 falhas, GNC, protocolo de campo de 8 passos, normas | Analisada; A1 decidida |
| PR #33, `propostas-diagnostico.md` | Propostas A1, B1–B8, C, D1–D6, E1–E11, F1–F9, G1–G9 | Lista de propostas |
| PR #37, `01-clima-envoltoria-infiltracao.md` | Clima ASHRAE 2009, envoltória, piso, infiltração; dá origem às fixtures que já estão na `main` | Analisada |
| PR #52, `src/core/vacuo.ts` | Critérios de vácuo e de N₂ (VAC-006) | Código em PR |
| PR #92, `docs/adega/PLANO-ecossistema-adega.md` | Plano do ecossistema de adega | Proposta (não lido em detalhe) |

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): “Projeto 3 PhDs” retirado do cabeçalho; nota sobre o nó principal de cada item. Nenhum item, valor ou classificação foi alterado |
| 1.2 | 2026-12-10 | Etapa K+ (K-AUD-10; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3): na linha do TER-002, a expressão dizia “ln P linear em 1/T entre pontos vizinhos (Clausius-Clapeyron local)”; passou a dizer que é a mesma forma funcional da integrada, sem as hipóteses do modelo, e a coluna de notas diz que o item é método numérico, não o `MOD-0001`. Nenhum valor, classificação ou código foi alterado |
| 1.3 | 2026-12-23 | ACH-27: as observações de DIA-008 e IA-003 dizem como a pontuação é exibida. Antes: DIA-008 “Sem calibração (ACH-17)”; IA-003 sem observação e só com `debate.test.ts`. Nenhum valor, fórmula ou classificação mudou |
