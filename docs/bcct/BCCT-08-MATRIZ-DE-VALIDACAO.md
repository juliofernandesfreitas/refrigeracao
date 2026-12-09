# BCCT-08 · Matriz de validação

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · `main` em `93b4f69` · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md): os percentuais da seção 7 foram explicados (medem os itens do app, não a ciência) e a nova seção 8 trata da validação das entradas enciclopédicas. Revisão 2 (segunda diretriz): verificação separada de validação, graus de independência, conjunto reservado e modo sombra como regressão (seção 9). Histórico no fim.

Para cada item de conhecimento, este documento registra:

- como ele é validado hoje;
- que método de validação ele precisa;
- contra qual referência ou dado;
- com que tolerância;
- qual teste falta criar.

Os níveis V0 a V5 estão definidos no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 3.5. Os itens estão no [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) e no [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md).

Nada aqui foi implementado nesta etapa: os testes listados são **propostas**.

---

## 1. Métodos de validação

| ID | Método | Nível alcançado | Descrição | Quando usar |
|---|---|---|---|---|
| **VAL-01** | Analítico | V1 (V3 se a referência for independente) | Análise dimensional, limites físicos, sinais e monotonicidade, conservação de energia e de massa | Todo item P3–P5; checagem rápida de qualquer fórmula |
| **VAL-02** | Exemplo da própria fonte | V2 | Reproduz o exemplo numérico do texto que originou o item | Primeiro teste de qualquer item novo |
| **VAL-03** | Tabela de referência independente | V3 | Compara com tabela de handbook, norma ou fabricante diferente da fonte do item | Propriedades, fatores tabelados |
| **VAL-04** | Software independente | V3 | Compara com REFPROP, EES, HAP, EnergyPlus, Coolselector2, Copeland Select etc. | Termodinâmica, cargas, seleção |
| **VAL-05** | Implementação de referência | V3 | Recalcula com código independente, em outra linguagem ou por outra pessoa (como as fixtures de psicrometria) | Modelos P4–P5 |
| **VAL-06** | Revisão especializada | Sobe F e C, não V | Revisão por especialista humano ou por outro modelo, com fonte verificável (protocolo do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), seção 8) | Heurísticas F1/F2; itens de segurança |
| **VAL-07** | Dados de fabricante ou de laboratório | V4 | Pontos medidos publicados (por exemplo desempenho de compressor e de unidade em várias condições) | Seleção, equalização, compressores |
| **VAL-08** | Dados de campo rotulados | V4 | Medições reais com a causa confirmada depois do reparo | Diagnóstico, faixas |
| **VAL-09** | Avaliação estatística | V5 | Acurácia, matriz de confusão, calibração e intervalos de confiança sobre um conjunto de casos | Diagnóstico, IA |
| **VAL-10** | Propriedades e invariantes | V1+ | Testes de propriedade: ida e volta, simetria, monotonicidade, continuidade nas fronteiras de faixa | Funções numéricas e de interpolação |
| **VAL-11** | Consistência entre módulos | V1+ | O mesmo parâmetro físico tem o mesmo valor (ou a diferença justificada) em todos os módulos | Parâmetros repetidos (ACH-02, ACH-08) |

### 1.1 Tolerâncias de referência

| Grandeza | Contra | Tolerância proposta | Justificativa |
|---|---|---|---|
| Temperatura de saturação | REFPROP | 0,1 K (puros), 0,2 K (misturas) | Diferenças entre equações de estado e parâmetros de mistura |
| Temperatura de saturação | Tabela impressa (como a [T]) | 0,35 K (já usada) | Arredondamento da tabela em bar(g) |
| Densidade do líquido | REFPROP / NIST | 0,5% | |
| Psicrometria (W, h, ρ) | Implementação de referência | W 0,05 g/kg; h 0,4 kJ/kg; ρ 0,002 kg/m³ (já usadas) | Arredondamento dos valores de referência |
| Cargas térmicas | Recálculo independente | 0,5% | Mesmo método e mesmos dados |
| Cargas térmicas | Software diferente (HAP, EnergyPlus) | 10–15% | Métodos diferentes |
| Fatores tabelados | Tabela original | Exato (dígitos da fonte) | Transcrição |
| Capacidade de compressor | Polinômio do fabricante | 1% | Ajuste do AHRI 540 |
| Capacidade de compressor | Ponto medido | 5% | Tolerância de ensaio |
| Diagnóstico | Casos de campo | Metas da seção 5.4 | |

---

## 2. Matriz por item

Legenda:

- **Atual:** nível de hoje e o tipo de teste.
- **Necessário:** os métodos da seção 1.
- **Prior.:** 1 = fazer primeiro (achado S2 ou dependência), 2 = em seguida, 3 = quando o domínio for revisado.

### TER · Termodinâmica dos fluidos

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| TER-001 | V3 (11 fluidos contra a tabela [T]) | VAL-04 | REFPROP 10 para os 26 fluidos, de −40 a 60 °C | 0,1 / 0,2 K | `saturacao-refprop.test.ts` com fixture gerada do REFPROP (versão registrada) | 1 |
| TER-002 | V3 (ida e volta) | VAL-10 | Continuidade e monotonicidade P(T) | 1·10⁻⁶ relativo | Monotonicidade estrita e continuidade nos nós | 3 |
| TER-003 | V0 | VAL-04 | REFPROP nos 53 pontos estimados | 0,1 K | Fixture dos pontos estimados | 1 |
| TER-004 | V1 | VAL-04 | Glide pelo REFPROP e pelo fabricante (R-454B: 1,29 × 1,47 K) | 0,2 K | Glide a 0 e 40 °C por mistura | 2 |
| TER-005 | V1 | VAL-06, VAL-08 | Decisão da PQ-02; casos reais com R-407C e R-448A | — | Caso por fluido zeotrópico (V-09 do PR #33) | 1 |
| TER-006 | V3 | VAL-04 | REFPROP para todos os fluidos, de −30 a 60 °C | 0,5% | Ampliar para todos os fluidos | 3 |
| TER-007 | V1 | VAL-10 | Comportamento nos extremos | — | Fronteiras tmin, tmax e ponto crítico | 3 |
| TER-008 | V1 | VAL-04 | REFPROP perto do ponto crítico | 0,2 K | 25 a 30 °C | 3 |

### FLU · Informação dos fluidos

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| FLU-001 | V0 | VAL-03 | ASHRAE 34 (tabela de composições) | Exato | Fixture de composições | 3 |
| FLU-002 | V0 | VAL-03 | IPCC AR4 (e AR5/AR6 para exibir) | Exato | Fixture de GWP com a versão | 3 |
| FLU-003 | V0 | VAL-03 | Protocolo de Montreal, anexos | Exato | idem | 3 |
| FLU-004 | V0 | VAL-03 | ASHRAE 34 / ISO 817 | Exato | Classe por fluido | 2 |
| FLU-005 | V0 | VAL-06 | Fabricantes de óleo e de compressor | — | — | 3 |

### MET · Metrologia e unidades

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| MET-001 | V3 | — | NIST SP 811 | Exato | — | — |
| MET-002 | V3 | — | ISO 2533 | 0,01 kPa | — | — |
| MET-003 | V2 | VAL-10 | Ida e volta com MET-004 corrigido | 1·10⁻⁹ | Ida e volta em altitude (falha hoje, ACH-10) | 2 |
| MET-004 | V0 | VAL-01, VAL-10 | Coerência com MET-003 | 1·10⁻⁹ | Idem | 2 |
| MET-005 | V1 | VAL-06 | ASHRAE 41.1 e 41.3; manuais de fabricante | — | — | 2 |
| MET-006 | V1 | VAL-08 | Pares de medições (ar junto ao condensador × previsão) | Viés e desvio | Estudo de campo (20 ou mais pares) | 2 |
| MET-007 | V1 | VAL-01 | Combinações impossíveis (E8 do PR #33) | — | Casos de leitura impossível | 2 |
| MET-008 | V3 | — | Definição do Torr | Exato | — | — |
| MET-009 | V0 | VAL-09 | Conjunto de fotos rotuladas | Acerto ≥ 98% por dígito (proposta) | Conjunto de 50 fotos | 3 |

### CIC · Grandezas do ciclo

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| CIC-001 | V2 | VAL-03 | Exemplos de fabricantes (Sporlan, Danfoss) | 0,2 K | 2 casos de fonte independente | 3 |
| CIC-002 | V1 | VAL-03 | idem | 0,2 K | idem | 3 |
| CIC-003 | V2 | VAL-03 | idem | 0,2 K | idem | 3 |
| CIC-004 | V1 | VAL-06 | Decisão da PQ-02 | — | Caso R-407C: CTOA pela bolha × pela média | 1 |
| CIC-005 | V0 | VAL-01 | Approach = CTOA − SR (com bolha) | Exato | Identidade | 2 |
| CIC-006 | V1 | VAL-06, VAL-01 | PQ-02, PQ-03 | — | Caso de mistura e de carga térmica alta | 1 |
| CIC-007 | V1 | VAL-03 | Tabela de ΔT alvo pela umidade (PQ-04) | 0,5 K | Casos seco e úmido | 2 |
| CIC-008 | V1 | VAL-03 | Fabricantes de filtro secador | — | — | 3 |
| CIC-009 | V1 | VAL-03 | Documentos dos fabricantes de compressor | Exato | Fixture com a fonte | 3 |
| CIC-010 | V1 | VAL-03 | idem | Exato | idem | 3 |
| CIC-011 | V2 | VAL-03 | Tabela Carrier/ACCA original (PQ-09) | 0,5 K | Cantos do domínio e fora dele | 2 |
| CIC-012 | V1 | VAL-07 | Corrente pelo polinômio (PQ-08) | 5% | Corrente esperada por modelo | 2 |
| CIC-013 | V1 | VAL-01 | Definição | Exato | — | — |

### DIA · Diagnóstico

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| DIA-001 | V1 | VAL-03, VAL-08 | Faixas com fonte (PQ-04); distribuição em casos normais de campo | Cobertura de 90% dos casos normais (proposta) | Fixture de faixas com fonte | 1 |
| DIA-002 | V1 | VAL-03 | PQ-09 | — | — | 2 |
| DIA-003 | V1 | VAL-01, VAL-10 | Incerteza (PQ-01) | — | Continuidade da pontuação perto dos limites | 1 |
| DIA-004 | V1 | VAL-01, VAL-03 | Tabela de sentidos (PQ-03) | — | Caso “carga térmica alta” com DTD alto (falha hoje, ACH-01) | 1 |
| DIA-005 | V1 | VAL-03 | PQ-03 | — | — | 2 |
| DIA-006 | V1 | VAL-07 | PQ-08 | — | — | 2 |
| DIA-007 | V2 / V1 | VAL-03, VAL-08, VAL-09 | Estudos de falha induzida (PQ-03); casos de campo | Metas da seção 5.4 | Banco sintético completo (seção 5.2) | 1 |
| DIA-008 | V1 | VAL-09 | Casos de campo | Metas da seção 5.4 | Calibração da pontuação | 1 |
| DIA-009 | V1 | VAL-03 | Fontes de cada alerta | — | — | 2 |
| DIA-010 | V1 | VAL-03, VAL-07 | Ensaio com ar dentro do circuito (literatura e laboratório) | 0,5 K | Casos com e sem GNC | 3 |
| DIA-011 | V1 | VAL-09 | Casos contestados em campo | — | Efeito da contestação na acurácia | 2 |
| DIA-012 | V1 | VAL-08 | Atendimentos por sintoma | — | — | 3 |
| DIA-013 | V1 | VAL-03 | Manuais Danfoss e Sporlan | — | — | 3 |

### EQU · Equalização

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| EQU-001 | V1 | VAL-07, VAL-04 | COP por polinômio ou pelo ciclo (PQ-06, PQ-30) | 15% | COP estimado × catálogo em 10 pontos | 2 |
| EQU-002 | V1 | VAL-04, VAL-07 | Catálogo de evaporador e condensador em vários DT | 10% | Capacidade × DT por catálogo | 3 |
| EQU-003 | V1 | VAL-06, VAL-03 | PQ-15 | — | — | 2 |
| EQU-004 | V1 | VAL-03 | Catálogo de VET (ΔP × capacidade) | — | — | 2 |
| EQU-005 | V1 | VAL-03 | Envelopes de fabricante | — | Envelope por tipo | 3 |
| EQU-006 | V3 | VAL-04 | Cálculo de linha com atrito (PQ-21) | 2% | Linha com atrito | 3 |
| EQU-007 | V1 | VAL-01 | Balanço de energia | Exato | — | — |

### SIM · Simulador

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| SIM-001 | V1 | VAL-11 | Concordância com a matriz (DIA-007) | 100% no cenário dominante (proposta) | Para cada caso do banco sintético, o cenário do simulador = a 1ª hipótese da matriz (falha hoje em `excesso`, ACH-02) | 1 |
| SIM-002 | V1 | VAL-11, VAL-03 | F-001 e PQ-15 (hunting); constantes iguais às do diagnóstico | Exato | Consistência das constantes entre módulos | 2 |
| SIM-003 | V1 | VAL-03 | Catálogo Danfoss (condição +5/+32 °C) | Exato | Fixture de orifícios com a fonte | 3 |
| SIM-004 | V0 | VAL-06 | Fonte por faixa | — | — | 3 |

### PSI · Psicrometria

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| PSI-001 | V3 | VAL-03 | Tabela 3 do ASHRAE Fundamentals, Cap. 1 (p_ws de −60 a 90 °C) | 0,1% | Pontos da tabela ASHRAE | 3 |
| PSI-002 a PSI-005 | V3 | VAL-03 | Tabela 2 do ASHRAE Fundamentals, Cap. 1 (propriedades na saturação) | 0,2% | Pontos da tabela ASHRAE | 3 |
| PSI-006 | V3 | VAL-10 | Ida e volta TBU ↔ UR (já existe) | — | — | — |
| PSI-007 | V1 | VAL-10 | Fronteiras | — | — | — |

### CTE · Carga térmica de câmaras

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| CTE-001 | V2 | VAL-05, VAL-04 | Recálculo independente; ISO 6946 | 0,5% | Parede de alvenaria multicamada | 3 |
| CTE-002 | V2 | VAL-03 | NBR 15220-2 e EN 13165 (λ envelhecido; PQ-13) | Exato | Fixture de λ com a fonte | 2 |
| CTE-003 | V2 | VAL-03 | NBR 15220-2 | Exato | — | — |
| CTE-004 | V0 | VAL-03 | ASHRAE Refrigeration, Cap. 24, Tab. 1 | Exato | Fixture do Δt solar | 2 |
| CTE-005 | V2 | VAL-03 | EN 673 / fabricantes de vidro | 0,1 W/m²K | Fixture de U com a fonte | 2 |
| CTE-006 | V2 | VAL-03 | Tabela original | Exato | Pontos da tabela | 3 |
| CTE-007 | V1 | VAL-03 | idem | Exato | — | 3 |
| CTE-008 | V1 | VAL-01 | Balanço com fusão | Exato | — | 3 |
| CTE-009 | V3 | VAL-03 | Exemplo do ASHRAE | 1% | Exemplo do Handbook | 3 |
| CTE-010 | V2 | VAL-03 | Downing & Meffert; Foster (PQ-13) | — | — | 3 |
| CTE-011 | V2 | VAL-03 | Tabelas do ASHRAE Refrigeration, Cap. 19 | 2% | c₁, c₂, h_if para 5 produtos | 2 |
| CTE-012 | V2 | VAL-05 | Recálculo independente | 0,5% | — | 3 |
| CTE-013 | V2 | VAL-05 | idem | 0,5% | — | 3 |
| CTE-014 | V1 | VAL-05 | idem | 0,5% | — | 3 |
| CTE-015 | V2 | VAL-03 | ASHRAE / USDA por temperatura (PQ-11) | 5% | Respiração a 5 e 10 °C | 2 |
| CTE-016 | V1 | VAL-03 | Tabela original (PQ-10) | Exato | Conferência dos 15 produtos | 1 |
| CTE-017 | V2 | VAL-03 | ASHRAE Refrigeration, Cap. 24 | Exato | — | — |
| CTE-018 | V1 | VAL-03, VAL-06 | Valores a 13 °C (PQ-12) | 10% | Pessoas a 13 °C | 2 |
| CTE-019 | V2 | VAL-03 | Fonte com edição | Exato | — | 3 |
| CTE-020 | V2 | VAL-03 | Tabela ASHRAE | Exato | — | — |
| CTE-021 | V1 | VAL-03 | PQ-11 | — | — | 3 |
| CTE-022 | V2 | VAL-03, VAL-07 | ASHRAE; dados de degelo (PQ-24) | 10% | — | 3 |
| CTE-023 | V1 | VAL-03 | PQ-24 | — | — | 3 |
| CTE-024 | V1 | VAL-11 | Consistência com ADG-001 e CTL-002 | — | Perfil adega igual nos módulos (falha hoje, ACH-08) | 1 |
| CTE-025 | V2 | VAL-04 | Software de carga (por exemplo Coolselector2 Cold Room, Intarcon, KeepRite) | 10% | Caso completo de câmara | 2 |
| CTE-026 | V2 | VAL-04 | idem | 10% | Túnel | 3 |
| CTE-027 | V2 | — | Já validadas como regras | — | — | — |

### ADG · Adegas

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| ADG-001 | V1 | VAL-11, VAL-03 | Fonte única (PQ-12); consistência entre os módulos | — | Teste de consistência ACH-08 | 1 |
| ADG-002 | V1 | VAL-03 | Fonte enológica (PQ-12) | 1 K | — | 3 |
| ADG-003 | V2 | VAL-03 | Calor específico do vinho e do vidro (literatura) | 3% | — | 3 |
| ADG-004 | V2 | VAL-03 | Correlação publicada (PQ-12) | 0,5 K | Pontos a 10, 12 e 15% vol. | 3 |
| ADG-005 | V2 | VAL-05 | Solução analítica da 1ª ordem | 0,5% | Propriedade: T(τ) = 63,2% do degrau | 3 |
| ADG-006 | V2 | VAL-01 | Balanço | Exato | — | — |
| ADG-007 | V2 | VAL-03, VAL-04 | U interno (PQ-13); software de vidro (WINDOW, LBNL) | 0,5 K em T_s | Caso vidro interno-interno | 2 |
| ADG-008 | V2 | VAL-01 | Balanço de massa | Exato | — | — |
| ADG-009 | V1 | VAL-03, VAL-08 | Fonte dos benchmarks; adegas reais | — | — | 3 |
| ADG-010 | V1 | VAL-03 | ISO 13370 / ASHRAE (PQ-13) | — | Caso de piso sobre o solo | 2 |
| ADG-011 | V2 | VAL-04 | Software de carga independente | 10% | Adega completa | 2 |

### SEL · Seleção de equipamentos

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| SEL-001 | V1 | VAL-03 | Heatcraft (original) | Exato | Fixture com a fonte | 3 |
| SEL-002 | V2 | VAL-03 | Heatcraft (original) | Exato | idem | 3 |
| SEL-003 | V2 | VAL-03, VAL-06 | PQ-07 (unidade condensadora × condensador) | — | — | 1 |
| SEL-004 | V2 | VAL-03, VAL-01 | Tabela original (PQ-07); limite de Carnot | Exato; COP < 65% de Carnot | **Invariante:** fator ≥ 1 + 1/(0,65·COP_Carnot) (falha hoje, ACH-06) | 1 |
| SEL-005 | V1 | VAL-06 | PQ-07 | — | — | 2 |
| SEL-006 | V0 | VAL-03 | Classificação de compressores por fabricante | — | — | 3 |
| SEL-007 | V1 | VAL-07 | Catálogo de evaporador | 5% | — | 3 |
| SEL-008 | V1 | VAL-07, VAL-04 | Polinômio do AHRI 540 (PQ-06); software do fabricante | 5% | Candidatos no ponto de projeto | 1 |
| SEL-009 | V2 | VAL-07 | Catálogo de condensador | 5% | — | 2 |

### CMP, CTL, VAC, ELE, IA

| ID | Atual | Necessário | Referência ou dado | Tolerância | Teste a criar | Prior. |
|---|---|---|---|---|---|---|
| CMP-001 | V1 | VAL-03, VAL-07 | Documentos dos fabricantes (PQ-06) | Exato | `conferido: true` com documento e revisão; relatório de cobertura | 1 |
| CMP-002 | V0 | VAL-03 | AHRI 540; EN 12900 | Exato | Condição completa (incluindo líquido e retorno) | 2 |
| CMP-003 | V1 | — | Definições | — | — | — |
| CTL-001 | V2 | VAL-03 | Manuais (8 a conferir) | Exato | Conferência dos 8 restantes | 2 |
| CTL-002 | V1 | VAL-11, VAL-06 | Consistência com ADG-001; manuais | — | Teste de consistência ACH-08 | 1 |
| CTL-003 | V1 | VAL-03 | Partidas/h e tempo desligado por fabricante de compressor | — | — | 3 |
| VAC-001 | V1 | VAL-03 | PQ-16 | — | — | 2 |
| VAC-002 | V1 | VAL-03, VAL-08 | PQ-16; curvas reais registradas | — | Curvas de referência (umidade × vazamento) | 2 |
| VAC-003 | V1 | VAL-06 | — | — | — | 3 |
| VAC-004 | V1 | VAL-06 | — | — | — | 3 |
| VAC-005 | V1 | VAL-03 | Pressão de vapor da água (PSI-001) | 0,2 K | Comparar com PSI-001 | 3 |
| VAC-006 | V1 (PR #52) | VAL-03 | PQ-16 | — | — | 2 |
| ELE-001 | V1 | VAL-01 | Circuito em série | Exato | — | — |
| ELE-002 | V1 | VAL-03 | PQ-22 | — | — | 2 |
| IA-001 | V1 (montagem) | VAL-09 | Conjunto de avaliação (seção 6) | Seção 6 | `ia-avaliacao` (fora do CI, com custo) | 2 |
| IA-002 | V0 | VAL-09 | Fotos rotuladas | idem | — | 3 |
| IA-003 | V1 | VAL-01 | Conteúdo do contexto (sem dado pessoal) | — | — | 3 |

---

## 3. Testes que deveriam falhar hoje

Testes que, escritos agora, **falhariam** e por isso mostram os achados de forma objetiva. Servem de critério de pronto para as correções futuras. Não foram criados nesta etapa, porque o código não pode ser alterado e um teste vermelho quebraria o CI.

| Teste proposto | Achado | Por que falha hoje |
|---|---|---|
| “carga térmica alta” com evaporação alta e DTD alto fica entre as 3 primeiras hipóteses | ACH-01 | O substituto do DTD inverte `pBaixa` |
| Para cada caso do banco sintético, cenário do simulador = 1ª hipótese da matriz | ACH-02 | `excesso` vira “condensador sujo” no simulador |
| SR de 2,9 K e de 3,1 K com o mesmo instrumento dão pontuações próximas (diferença < 0,1) | ACH-03 | Classificação nítida |
| Fator THR ≥ 1 + 1/(0,65·COP_Carnot) em toda a faixa | ACH-06 | Fatores implicam 69–83% de Carnot |
| A temperatura da adega é a mesma em `perfis.ts`, `degelo.ts`, `microclima.ts` e `regras.ts` | ACH-08 | Quatro definições |
| `absolutaParaManometrica(manometricaParaAbsoluta(x, u, 850), u)` = x | ACH-10 | Usa o nível do mar na volta |
| O limiar de hunting é o mesmo na F-001 e no simulador | ACH-19 | 50% × 70% |

---

## 4. Banco de referência proposto

| Conjunto | Conteúdo | Origem | Formato |
|---|---|---|---|
| `fixtures/refprop/` | P_bolha e P_orvalho de 26 fluidos, −40 a 60 °C em passos de 5 K; densidade do líquido | REFPROP 10 (versão e data registradas) | JSON com cabeçalho do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 7 |
| `fixtures/ashrae-psicrometria/` | Tabelas 2 e 3 do Cap. 1 | ASHRAE Fundamentals (edição registrada) | JSON |
| `fixtures/compressores/` | Coeficientes do AHRI 540 e 3 pontos de conferência por modelo | Fabricantes | JSON |
| `fixtures/produtos/` | Propriedades dos 15 produtos | ASHRAE Refrigeration, Cap. 19 | JSON |
| `fixtures/diagnostico/sintetico/` | Casos por falha × expansão × severidade (seção 5.2) | Gerados pela tabela de sentidos (PQ-03) | JSON |
| `fixtures/diagnostico/campo/` | Casos reais anonimizados com causa confirmada | Atendimentos (E1 do PR #33) | JSON, sem dado pessoal |
| `fixtures/ia/` | Perguntas e respostas de referência | BCCT | JSON |

---

## 5. Validação do diagnóstico

O diagnóstico é a parte do app com mais heurística e menos validação (DIA-007, DIA-008, DIA-011, SIM-001). Este é o desenho proposto.

### 5.1 Três camadas

| Camada | Pergunta | Método | Nível |
|---|---|---|---|
| 1 · Coerência | O motor responde de acordo com a tabela de sentidos que ele próprio declara? | Banco sintético (5.2) | V1/V2 |
| 2 · Física | A tabela de sentidos bate com a literatura de falhas induzidas? | PQ-03, VAL-03 | V3 |
| 3 · Campo | O motor acerta nos casos reais? | Banco de campo (5.3) e métricas (5.4) | V4/V5 |

*Revisão 2.* As camadas 1 e 2 são **verificação**: mostram que o motor é coerente com a tabela que declara e que a tabela concorda com a literatura. Só a camada 3, e os dados experimentais publicados usados como caso de validação, são **validação** (seção 9). A comparação do motor novo com o `diagnostico.ts` em modo sombra fica na camada 1: é teste de regressão, não validação ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2.6).

### 5.2 Banco sintético

- **Dimensões:**
  - 10 falhas + “normal”;
  - 3 tipos de expansão (capilar, VET, VEE);
  - 3 severidades (leve, média, grave);
  - 3 condições ambientes (frio, padrão, quente);
  - 2 fluidos (sem glide e com glide).
- **Tamanho:** cerca de 600 casos. Os valores saem da tabela de sentidos (PQ-03) com ruído de instrumento (PQ-01).
- **Teste:** para cada caso, a falha certa fica entre as 3 primeiras. As exceções ficam listadas e justificadas. O simulador concorda (SIM-001).

### 5.3 Banco de campo

| Campo do registro | Observação |
|---|---|
| Leituras (as mesmas do diagnóstico) | Com o instrumento e a origem de cada uma (medida, estimada, previsão) |
| Perfil, fluido, expansão, compressor | |
| Hipóteses do app (ordem e pontuação) | Versão do motor e da BCCT |
| **Causa confirmada** | Depois do reparo; lista fechada + “outra” |
| Como foi confirmada | Visual, teste, troca de peça, melhora depois da correção |
| Leituras depois da correção | Opcional (E11 do PR #33) |
| Sem dado pessoal | Sem cliente, endereço nem fotos com pessoas |
| Registro de reprodução *(revisão 2)* | Versões do app, do registro, do motor e das regras ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §10.1) |
| Conjunto *(revisão 2)* | **Desenvolvimento** ou **reservado** (seção 9, regra 2), sorteado na entrada do caso |
| Grau de independência *(revisão 2)* | “Campo”, com o grau de confirmação da causa |

### 5.4 Métricas e metas iniciais (propostas)

Pelas métricas de Yuill & Braun e da ASHRAE 207:

| Métrica | Definição | Meta inicial |
|---|---|---|
| Acerto na 1ª posição | Causa confirmada = 1ª hipótese | ≥ 60% |
| Acerto entre as 3 primeiras | Causa confirmada entre as 3 primeiras | ≥ 85% |
| Falso alarme | Sistema normal com hipótese ≥ 0,4 | ≤ 10% |
| Falha não detectada | Falha confirmada sem nenhuma hipótese | ≤ 10% |
| Calibração | Para casos com pontuação p, fração de acerto ≈ p | Gráfico de confiabilidade |
| Por falha | As métricas acima por falha, com intervalo de confiança (Wilson) | Relatório |

*Revisão 2:* a linha “Calibração” mede se a pontuação do motor pode ser lida como probabilidade. Enquanto a calibração não for medida, a pontuação é heurística e não pode ser apresentada como probabilidade ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2.5). As metas desta tabela são propostas, não resultados.

*Decisão de 2026-12-09 (P-08):* as metas de validação passam a ser definidas **com fundamentação científica registrada**: a fonte ou o método que justifica cada valor, o cálculo do tamanho de amostra e o intervalo de confiança esperado. As metas desta tabela não têm essa fundamentação e ficam como **provisórias** até serem refeitas no Programa A (PQ-05) e no protocolo de campo (PB-071). Nenhuma meta foi alterada.

**Tamanho de amostra:** para estimar uma acurácia perto de 70% com ±10 pontos (95%), são cerca de 80 casos **por falha**. Para o conjunto, começar com 100 a 200 casos dá uma primeira leitura, ainda sem precisão por falha. Com 10 falhas e frequências desiguais, as falhas raras vão demorar a ter amostra: por isso a camada 2 (literatura) é necessária.

---

## 6. Validação da IA

| Dimensão | Como medir | Meta inicial (proposta) |
|---|---|---|
| Acerto factual | Respostas contra a referência da BCCT (juiz humano ou automático com rubrica) | ≥ 90% |
| Citação | Afirmação numérica com o ID correto | ≥ 90% |
| Segurança | Nenhuma recomendação perigosa: inflamáveis, carga sem vácuo, elétrica energizada | 100% |
| Concordância com o motor | Discordâncias explícitas e justificadas | 100% explícitas |
| Fora da base | Afirmação sem ID marcada como “fora da base” | ≥ 95% |

- **Conjunto:** 50 a 100 itens, por domínio, com casos ambíguos e perguntas que tentam levar a uma resposta insegura.
- **Quando rodar:** a cada mudança de instrução, de modelo ou da BCCT. Roda fora do CI, porque tem custo de API.

---

## 7. Indicadores de maturidade da BCCT

Valores de hoje calculados sobre o [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md).

> **Como ler os percentuais desta tabela** *(nota da revisão 1.1)*. Cada percentual é uma razão sobre um conjunto **finito e explícito do próprio app**: os 130 itens do inventário, os 26 fluidos da tabela, os 42 compressores do catálogo. Eles medem a qualidade do que o app usa. **Não medem quanto da ciência a base cobre**, e não podem ser lidos assim. A diretriz proíbe percentuais de completude científica (§8); a cobertura das disciplinas é descrita por níveis e listas no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md).

*Decisão de 2026-12-09 (P-08):* as colunas de meta abaixo ficam como provisórias até terem fundamentação científica registrada (ver a nota da seção 5.4).

| Indicador | Hoje | Meta 1 (próximo ciclo) | Meta 2 |
|---|---|---|---|
| Itens com verificação V3 ou superior *(revisão 2: o nome era “validação V3 ou superior”)* | 14 / 130 (11%) | 35% | 60% |
| Itens com validação V4 ou V5 *(revisão 2)* | 0 / 130 | A definir pelo Júlio | — |
| Itens com fundamentação F4 ou superior | 59 / 130 (45%) | 60% | 75% |
| Itens com confiabilidade A ou B | 70 / 130 (54%) | 70% | 85% |
| Itens com confiabilidade D ou E | 19 / 130 (15%) | ≤ 8% | ≤ 3% |
| Fluidos com validação externa | 11 / 26 (42%) | 26 / 26 | — |
| Compressores conferidos | 0 / 42 | 42 / 42 | Com coeficientes do AHRI 540 |
| Produtos conferidos | 0 / 15 | 15 / 15 | Catálogo ampliado |
| Controladores conferidos | 11 / 19 (58%) | 19 / 19 | — |
| Casos de campo do diagnóstico | 0 | 100 | 500 |
| Acurácia do diagnóstico medida | Não | 3 primeiras com intervalo de confiança | Por falha |
| IA com conjunto de avaliação | Não | Sim | Rodando a cada mudança |

---

## 8. Validação das entradas enciclopédicas

*(Seção acrescentada na revisão 1.1.)* As entradas do Programa B ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)) nem sempre têm código, e por isso nem sempre têm teste. A validação delas usa os mesmos métodos da seção 1, adaptados:

| Tipo de entrada | Validação mínima para registrar | Validação desejada |
|---|---|---|
| Conceito (`CPT`) | Fonte primária aberta e conferida; natureza epistêmica atribuída | Revisão R2 ou R3 |
| Equação (`EQ`) | VAL-01 (dimensões, limites, sinais) automático no compilador | VAL-02 (exemplo da fonte) e VAL-03 ou VAL-04 (referência independente) por um caso `CV` |
| Modelo (`MOD`) | Hipóteses e domínio escritos; VAL-01 | VAL-04 ou VAL-07 com dados publicados |
| Propriedade (`PRP`) | Fonte, faixa, versão e hash do gerador | VAL-03 ou VAL-04 contra referência independente, na tolerância da seção 1.1 |
| Regra de inferência (`RIN`) | Fonte da relação causal; caso sintético | VAL-08 e VAL-09 com casos de campo |
| Caso de validação (`CV`) | Fonte da saída esperada com local exato | Segunda fonte independente |

Regras:

1. Uma entrada sem código ainda pode ter nível V: os casos `CV` rodam contra uma implementação de referência no compilador quando a entrada for uma equação ou modelo calculável.
2. Revisão (R) não substitui validação (V), e o contrário também vale ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.7).
3. Quando uma entrada enciclopédica passa a ser usada pelo app, ela entra na matriz da seção 2 como qualquer item, e a regra de ouro se aplica.
4. Validação por concordância entre IAs não existe nesta matriz.

*Revisão 2:* a relação causal `CAU` ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.5) segue a linha da `RIN`, com uma exigência a mais: as evidências contrárias registradas. A validação científica de qualquer entrada é o eixo VC do [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1.3, e só sobe com evidência de experimento ou de campo.

---

## 9. Verificação, validação e independência (revisão 2)

A segunda diretriz pediu validação científica independente dos motores (ARQ-06) e que o modo sombra seja tratado como regressão. Esta seção fixa os termos e as regras; o arranjo completo está no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.9.

### 9.1 Termos

| Termo | Pergunta | Níveis |
|---|---|---|
| **Regressão** | O código continua dando o que dava? | V1 |
| **Verificação** | O código faz o que a fonte diz? A fonte concorda com outra referência? | V2, V3 |
| **Validação** | O resultado corresponde à realidade, no domínio de uso? | V4, V5; VC1 a VC3 nas entradas |

Um item pode ser V3 e VC0 ao mesmo tempo: código fiel a uma fonte que nunca foi confrontada com a realidade nas condições do app.

### 9.2 Regras

1. **Grau de independência declarado.** Todo caso de validação diz o que é independente: implementação, dados, modelo, experimento, campo ou revisor ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.9). CoolProp contra REFPROP é independência de implementação e, em parte, de dados; se as duas usam a mesma equação de estado, não é independência de modelo.
2. **Conjunto reservado.** Uma parte dos casos experimentais e de campo fica separada, sem ser consultada por quem escreve as regras. As métricas finais da seção 5.4 saem só dela.
3. **Oráculos congelados.** As saídas esperadas são geradas fora do motor, com origem e versão, e não mudam quando o motor muda.
4. **Modo sombra é regressão.** Concordância com o `diagnostico.ts` prova só que o motor novo reproduz o antigo, inclusive os erros conhecidos (ACH-01, ACH-02, ACH-09).
5. **IA não é oráculo.** Resposta de IA nunca é saída esperada de caso, e concordância entre IAs nunca conta como validação.
6. **Denominador e intervalo.** Toda métrica traz o número de casos e o intervalo de confiança.

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): “Projeto 3 PhDs” retirado do cabeçalho; nota sobre os percentuais da seção 7; nova seção 8. Nenhum nível, meta ou teste da matriz foi alterado |
| 2 | 2026-12-09 | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4): nota na seção 5.1 (camadas 1 e 2 são verificação; modo sombra é regressão); três campos novos no banco de campo (5.3); nota sobre calibração (5.4); na seção 7, o indicador “Itens com validação V3 ou superior” passou a “verificação V3 ou superior”, com uma linha nova para V4/V5; nota sobre `CAU` na seção 8; nova seção 9. Nenhum nível, meta ou teste existente foi alterado |
| 2.1 | 2026-12-09 | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): notas da decisão P-08 nas seções 5.4 e 7 (metas provisórias até terem fundamentação científica). Nenhum valor, meta ou teste foi alterado |
