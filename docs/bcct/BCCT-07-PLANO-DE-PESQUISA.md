# BCCT-07 · Plano de pesquisa (Programa A · Consolidação)

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). Este plano passa a ser o **Programa A** (consolidação do que o app já usa). As 30 perguntas e o texto da seção 6 continuam como estavam. A expansão enciclopédica, independente das funcionalidades, é o **Programa B**, no [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md). Os dois escrevem no mesmo registro. O que mudou aqui está no histórico de revisões, no fim.

Perguntas de pesquisa (`PQ-nn`) priorizadas para fechar os achados do [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md) e as lacunas do [BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md). Cada pergunta diz:

- o contexto no app;
- o que precisa ser respondido;
- o que a auditoria espera encontrar (hipótese a confirmar ou refutar);
- as fontes primárias a obter;
- o formato da entrega e o critério de aceitação.

**Para o pesquisador externo (ChatGPT):** siga o protocolo do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), seção 8:

- cite as fontes primárias com edição, ano e local exato;
- separe o que é citável, o que é conhecimento geral e o que é inferência;
- nunca invente página, número de norma ou valor de tabela;
- devolva cada resposta no formato da seção 8.3 daquele documento.

Há um texto pronto para colar na seção 6 deste documento, com as regras complementares da seção 6.1.

---

## 1. Como as perguntas foram priorizadas

Pontuação de 1 a 3 em cada critério; a ordem final também considera as dependências.

| Critério | Pergunta |
|---|---|
| **Impacto** | Muda um resultado que o técnico já vê hoje? Quantos atendimentos afeta? |
| **Risco** | Pode levar a uma decisão insegura ou a um erro grosseiro? |
| **Base** | Outras perguntas dependem desta? |
| **Viabilidade** | A fonte primária é acessível? A resposta cabe numa rodada? |

### 1.1 Ondas

| Onda | Foco | Perguntas |
|---|---|---|
| **1 · Base e segurança** | O que sustenta todo o resto ou envolve segurança | PQ-17, PQ-05, PQ-01, PQ-02, PQ-03 |
| **2 · Corrigir o que já existe** | Achados S2 e S3 com tela em uso | PQ-04, PQ-06, PQ-07, PQ-08, PQ-09, PQ-14, PQ-12, PQ-13 |
| **3 · Completar os domínios em uso** | Dados e modelos que faltam nas funções atuais; próxima etapa do app | PQ-10, PQ-11, PQ-15, PQ-16, PQ-18, PQ-20, PQ-22, PQ-28, PQ-29 |
| **4 · Ampliar o escopo** | Funções novas | PQ-19, PQ-21, PQ-23, PQ-24, PQ-25, PQ-26, PQ-27, PQ-30 |

### 1.2 Resumo

| PQ | Título | Onda | Achados / lacunas | Itens BCCT |
|---|---|---|---|---|
| PQ-01 | Incerteza de medição e zona limítrofe | 1 | ACH-03, LAC-03, LAC-12 | DIA-003, MET-005, CIC-001 a CIC-007 |
| PQ-02 | Misturas zeotrópicas: convenção de SA, SR, DTD e CTOA | 1 | ACH-04, LAC-05 | TER-005, CIC-004, CIC-006 |
| PQ-03 | Indicadores da matriz: evaporação absoluta × DTD | 1 | ACH-01 | DIA-004, DIA-007 |
| PQ-04 | Faixas por aplicação com fonte primária | 2 | ACH-09, LAC-30 | DIA-001, CIC-007 |
| PQ-05 | Método de diagnóstico, calibração e motor único | 1 | ACH-02, ACH-17, ACH-27, LAC-02 | DIA-007, DIA-008, DIA-011, SIM-001 |
| PQ-06 | Modelos de compressor (AHRI 540 / EN 12900) e o catálogo | 2 | ACH-05, LAC-04 | CMP-001, CMP-002, SEL-008 |
| PQ-07 | THR, derating ambiente, condensador e margem do compressor | 2 | ACH-06, ACH-07, ACH-18 | SEL-003, SEL-004, SEL-005, SEL-009 |
| PQ-08 | Corrente esperada do compressor | 2 | ACH-11 | DIA-006, CIC-012 |
| PQ-09 | SA alvo do capilar: tabela original e domínio | 2 | ACH-12 | CIC-011, DIA-002 |
| PQ-10 | Propriedades de alimentos, congelamento e catálogo | 3 | ACH-14, LAC-17 | CTE-011, CTE-016 |
| PQ-11 | Respiração por temperatura e cargas internas sem fonte | 3 | ACH-14, ACH-22, LAC-18 | CTE-015, CTE-021, CTE-025 |
| PQ-12 | Adegas: temperaturas, UR, pessoas, W/m³, vinho, acústica | 2 | ACH-08, ACH-13, LAC-32 | ADG-001, ADG-002, ADG-004, ADG-009, CTE-018, CTL-002 |
| PQ-13 | Envoltória: solo, vidro, λ envelhecido, pontes, portas | 2 | ACH-13, LAC-15, LAC-16 | ADG-007, ADG-010, CTE-001, CTE-002, CTE-005, CTE-010 |
| PQ-14 | Validação das tabelas de saturação e fluidos novos | 2 | ACH-15, LAC-29 | TER-001, TER-003, TER-004 |
| PQ-15 | Equalização, expansão e estabilidade | 3 | ACH-16, ACH-19, LAC-14, LAC-26 | EQU-001 a EQU-005, SIM-002, SIM-003 |
| PQ-16 | Vácuo, desidratação e estanqueidade | 3 | ACH-25, LAC-23 | VAC-001, VAC-002, VAC-006 |
| PQ-17 | Segurança de fluidos inflamáveis e tóxicos | 1 | LAC-01 | FLU-004 |
| PQ-18 | Inverter, multi-split, VRF e VEE | 3 | LAC-06 | DIA-001 (`ac_inverter`) |
| PQ-19 | CO₂ transcrítico e amônia | 4 | LAC-07 | TER-008 |
| PQ-20 | Carga térmica de climatização (NBR 16401) | 3 | LAC-08 | — (novo domínio CON) |
| PQ-21 | Tubulação, perda de carga, óleo e química | 4 | LAC-09, LAC-10, LAC-28 | EQU-006, FLU-005 |
| PQ-22 | Elétrica quantitativa | 3 | LAC-13 | ELE-001, ELE-002 |
| PQ-23 | Modelos de trocadores de calor | 4 | LAC-11 | EQU-002, SEL-007 |
| PQ-24 | Geada e degelo | 4 | LAC-19 | CTE-022, CTE-023 |
| PQ-25 | Balanço de umidade | 4 | LAC-20 | ADG-008 |
| PQ-26 | Clima de projeto brasileiro | 4 | LAC-21 | PSI-* (entrada) |
| PQ-27 | Normas brasileiras e regulação de fluidos | 4 | LAC-24, LAC-25 | — (novo domínio NOR) |
| PQ-28 | IA ancorada na BCCT: método e avaliação | 3 | ACH-20, LAC-27 | IA-001 a IA-003 |
| PQ-29 | Falhas novas para a matriz | 3 | LAC-31 | DIA-007, DIA-012 |
| PQ-30 | Ciclo com entalpias e indicadores de eficiência | 4 | LAC-22, LAC-33 | EQU-001 |

---

## 2. Onda 1 · Base e segurança

### PQ-01 · Incerteza de medição e zona limítrofe

- **Contexto:** o app classifica SA, SR, CTOA e DTD em baixo, normal ou alto por faixas fixas (`perfis.ts:41-85`), sem incerteza. A F-002 metrologia (PR #33) estima ±1,4 K de erro de saturação para manômetro classe 1,0 em R-410A (escala de 500 psi) e ±1,8 K em R-600a.
- **Perguntas:**
  1. Qual a incerteza padrão combinada (GUM) de SA, SR, CTOA e DTD medidos com:
     - (a) manifold analógico classe 1,0 e 1,6 (EN 837-1);
     - (b) manifold digital típico (por exemplo exatidão de ±0,5% do fundo de escala);
     - (c) pinça de temperatura de contato (±0,5 K a ±1 K), incluindo o erro de contato com o tubo, isolado ou não?
  2. Como a incerteza da pressão vira incerteza de temperatura de saturação (dT/dP pela Clausius-Clapeyron) para R-410A, R-32, R-134a, R-404A, R-290 e R-600a, a 0 °C e a 45 °C?
  3. Que método de classificação com incerteza é recomendado na literatura de detecção e diagnóstico de falhas (FDD) em HVAC&R: zona limítrofe, lógica difusa, teste de hipótese, Bayes?
  4. Qual o erro típico de não esperar o regime (tempo para estabilizar após a partida) em split e em câmara?
- **Hipótese:** a incerteza combinada de SA e SR fica entre ±1,2 e ±2 K (k = 1). Para as faixas de 2 K de largura (SA do evaporador em baixa temperatura) a classificação é dominada pelo ruído.
- **Fontes a obter:** JCGM 100:2008 (GUM); EN 837-1; ASHRAE Standards 41.1 e 41.3; manuais Testo (550, 557, 552), Fieldpiece e Elitech; literatura de FDD (Braun; Yuill & Braun).
- **Entrega:** tabela de incerteza por índice, fluido e instrumento; regra de zona limítrofe com justificativa; casos de teste.
- **Aceitação:** fórmulas reproduzíveis; valores de exatidão dos instrumentos tirados de manuais identificados.

### PQ-02 · Misturas zeotrópicas: convenção para SA, SR, DTD e CTOA

- **Contexto:** `diagnostico.ts:73-89` usa:
  - orvalho para SA e DTD;
  - bolha para SR;
  - média bolha/orvalho para CTOA.

  O glide medido no app chega a 6,3 K (R-407C) e 12,9 K (R-455A) na evaporação ([BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md), ACH-04).
- **Perguntas:**
  1. Que convenção os fabricantes de fluido (Chemours, Honeywell, Arkema, Koura) e de equipamento recomendam para medir SA, SR, “temperatura de evaporação” e “de condensação” com misturas de glide alto?
  2. Como o EN 12900 e o AHRI 540 definem a temperatura de evaporação e de condensação para misturas (ponto de orvalho, ponto médio, temperatura de entrada)? Os catálogos de compressor do mercado brasileiro usam qual?
  3. Para o **DTD** (ar de retorno − evaporação), qual temperatura do fluido reproduz as faixas de equipamento com fluido sem glide: orvalho, média ou entrada do evaporador? **Confirmar o sentido do erro:** pela análise desta auditoria, o DTD pelo orvalho sai **menor** que pela média (o contrário do que diz o item D-3 da F-002 metrologia no PR #33).
  4. Para o **CTOA**, qual temperatura usar (bolha, orvalho, média) e as faixas de CTOA servem para fluido com glide de 4 a 10 K?
  5. Depois de um vazamento em fase vapor, quanto a composição circulante de R-407C ou R-448A muda, e quanto isso desloca a saturação? Existe um critério de campo para decidir “recolher tudo e recarregar”?
- **Hipótese:** fabricantes de fluido recomendam o orvalho para SA e a bolha para SR. Para o “DTD” e o “CTOA”, a referência mais coerente com fluidos sem glide é a temperatura média (ou de entrada, no evaporador), e as faixas precisam de ajuste pelo glide.
- **Fontes a obter:** *Opteon™ / Solstice® Service Guides*; ASHRAE Fundamentals, Cap. 29; EN 12900:2013; AHRI 540; estudos do NIST sobre fracionamento de misturas (grupo de Didion).
- **Entrega:** convenção recomendada por índice, com a fonte; faixas corrigidas ou regra de correção pelo glide; casos de teste por fluido.

### PQ-03 · Indicadores da matriz: evaporação absoluta × DTD

- **Contexto:** a matriz usa “pressão de baixa” vinda do DTD (`diagnostico.ts:134-136`). Na falha “carga térmica alta” o padrão esperado (`pBaixa = alto`) contradiz o substituto, porque o DTD sobe com a carga (ACH-01).
- **Perguntas:**
  1. Nas falhas da matriz, como variam **juntas** a evaporação absoluta, o DTD, o SA, o SR, o CTOA, o ΔT do ar e a corrente? Pedir para:
     - (a) split com capilar;
     - (b) split com VET;
     - (c) câmara com VET e reservatório.
  2. Há estudos experimentais com falhas induzidas que deem os sentidos e as magnitudes, por exemplo a −20%, −40% e +20% de carga?
  3. Qual o conjunto mínimo de indicadores independentes recomendado por esses estudos? Os mais citados são:
     - temperatura de evaporação;
     - temperatura de condensação;
     - SA;
     - SR;
     - ΔT do ar no evaporador;
     - ΔT do ar no condensador;
     - temperatura de descarga.
- **Hipótese:** é preciso ter os dois indicadores separados, evaporação absoluta e DTD (ou ΔT do ar). A falha “carga térmica alta” tem DTD **alto** e evaporação alta.
- **Fontes a obter:**
  - Rossi & Braun (1997), *A statistical, rule-based fault detection and diagnostic method for vapor compression air conditioners*, HVAC&R Research;
  - Li & Braun (2007), *Decoupling features and virtual sensors for diagnosis of faults in vapor compression air conditioners*;
  - Kim, Payne, Domanski & Hermes (NIST, 2006–2009), *Performance of a residential heat pump operating in the cooling mode with single faults imposed*;
  - Breuker & Braun (1998).
- **Entrega:** tabela de sentidos (↑ ↓ ≈) por falha e indicador, com a magnitude típica e a fonte.

### PQ-05 · Método de diagnóstico, calibração e motor único

- **Contexto:**
  - matriz de padrões com pesos 2/1, limiar de 0,4 e ajuste de ±0,3 na contestação (DIA-008, DIA-011);
  - árvore de regras separada no simulador (SIM-001);
  - nenhum dado de campo (LAC-02).
- **Perguntas:**
  1. Quais métodos de FDD para equipamentos de refrigeração e ar-condicionado em campo são mais robustos com **poucas medições manuais**? Comparar:
     - regras;
     - matriz de padrões (como a do app);
     - classificador bayesiano (naive Bayes);
     - lógica difusa;
     - modelos de referência sem falha (*virtual sensors*).
  2. Que **probabilidades a priori** de falha em campo existem na literatura? (Por exemplo: estudos de campo da Califórnia/PG&E, Proctor; Downey & Proctor; NIST; dados de garantia.)
  3. Como avaliar um protocolo de FDD? (Métricas do Yuill & Braun: falso alarme, diagnóstico errado, falha não detectada; ASHRAE 207.)
  4. Quantos casos rotulados são necessários para estimar a acurácia por falha com um intervalo de confiança útil?
  5. Como unificar a matriz e a árvore do simulador sem perder a explicação para o técnico?
- **Hipótese:** com a mesma entrada, um classificador bayesiano com priori de campo e verossimilhança por indicador (que trate a incerteza, PQ-01) supera a matriz atual. A avaliação deve seguir Yuill & Braun.
- **Fontes a obter:** Yuill & Braun (2013, 2016); ANSI/ASHRAE 207-2021; Rossi & Braun (1997); estudos de campo de carga de fluido (Proctor Engineering; Mowris et al.); literatura de *naive Bayes* aplicada a FDD.
- **Entrega:** recomendação de método com justificativa; esquema de dados para o banco de casos; métricas e tamanho de amostra; proposta de motor único (o simulador só ilustra).

### PQ-17 · Segurança de fluidos inflamáveis e tóxicos

- **Contexto:** o app atende sistemas com R-290, R-600a, R-32, R-454B, R-1234yf, R-454C, R-455A e R-717 (FLU-004), sem conhecimento de segurança (LAC-01).
- **Perguntas:**
  1. Fórmulas de carga máxima por ambiente (IEC 60335-2-40 ed. 7 para ar-condicionado; IEC 60335-2-89 para refrigeração comercial; ISO 5149-1; EN 378-1), com LFL, altura de instalação e área do ambiente. Valores de LFL e da classe para cada fluido A2L e A3 do app.
  2. Limites de carga por circuito (por exemplo 150 g e 500 g de R-290 na IEC 60335-2-89, conforme a edição; a confirmar).
  3. Procedimentos de manutenção para A2L, A3 e B2L:
     - detecção;
     - ventilação;
     - ferramentas;
     - recolhimento;
     - purga com N₂ antes de brasar;
     - proibição de fontes de ignição;
     - sinalização.
  4. O que exigem a ABNT NBR 16069 e a NBR 16655 sobre esse assunto; existem regras do Inmetro ou de bombeiros?
  5. Que avisos mínimos o app deve mostrar quando o fluido for A2L, A3 ou B2L?
- **Fontes a obter:** IEC 60335-2-40:2022, IEC 60335-2-89:2019 (com emendas), ISO 5149-1/-2/-3/-4, EN 378, ASHRAE 15 e 34, ABNT NBR 16069 e 16655, guias do PBH/MMA sobre hidrocarbonetos, IIAR 2 (amônia).
- **Entrega:** ficha de segurança por classe, fórmula de carga máxima com exemplo numérico e lista de procedimentos.
- **Aceitação:** só fontes F4 com edição e item. Este domínio não aceita fonte secundária.

---

## 3. Onda 2 · Corrigir o que já existe

### PQ-04 · Faixas por aplicação com fonte primária

- **Contexto:** as faixas de `perfis.ts` são conversões de práticas dos EUA (por exemplo DTD 30–40 °F, CTOA 15–30 °F, ΔT 17–21 °F). O DTD da adega (8–11 K) não tem fonte, e o de congelados conflita com a F-007 (6–8 K) (ACH-09).
- **Perguntas:**
  1. Faixas de DTD por classe de UR (câmaras de resfriados, congelados, adegas, salas climatizadas), com fonte de fabricante de evaporador (Heatcraft, Bohn, Mipal, Danfoss, Güntner).
  2. CTOA esperado por tipo de condensador e eficiência:
     - split SEER 10 / 13 / 16+;
     - classes IDRS do Inmetro;
     - microcanal;
     - condensadora de refrigeração comercial.
  3. ΔT do ar alvo pela umidade do retorno (tabela de *target temperature split*, ACCA/Carrier).
  4. SA total e SR típicos por tipo de compressor e de expansão; SR com e sem reservatório.
  5. Existem faixas equivalentes publicadas por fabricantes que atuam no Brasil?
- **Entrega:** tabela de faixas por perfil, com a fonte de cada uma e a dispersão; proposta de faixa para `adega` e `camara_congelados`.

### PQ-06 · Modelos de compressor (AHRI 540 / EN 12900) e o catálogo

- **Contexto:**
  - 42 compressores com capacidade só na condição de classificação, nenhum conferido (CMP-001);
  - a seleção compara essa capacidade direto com a carga de projeto (ACH-05).
- **Perguntas:**
  1. Forma exata do polinômio de 10 coeficientes do AHRI 540 (variáveis, unidades, condições de SA e SR) e as correções para SA ou SR diferentes do padrão.
  2. Diferenças do EN 12900 (condições de classificação; ponto de orvalho × ponto médio).
  3. Onde obter os coeficientes dos modelos do catálogo, por fabricante: Embraco/Nidec, Danfoss, Tecumseh, Copeland, Elgin.
  4. Para os 42 modelos, conferir:
     - fluido;
     - aplicação;
     - capacidade na condição ASHRAE (incluindo líquido e retorno a 32,2 °C);
     - RLA e LRA;
     - tipo de partida;
     - óleo.
  5. Envelope de operação por modelo (limites de T_evap × T_cond).
- **Entrega:** coeficientes (capacidade, potência, corrente) por modelo, com documento e revisão; correções; casos de teste (três pontos por modelo).

### PQ-07 · THR, derating ambiente, condensador e margem do compressor

- **Contexto:**
  - fatores THR de 1,47 a 1,14 a 43 °C, que implicam 69–83% do COP de Carnot (ACH-06);
  - derating R-404A de unidade condensadora aplicado ao condensador (ACH-07);
  - margens de 1,05–1,30 contra “70–85%” (ACH-18).
- **Perguntas:**
  1. De que tabela vêm os fatores? Pedir as tabelas Heatcraft/Bohn de *Heat Rejection Factors* para compressor **aberto** e **resfriado pela sucção**, por temperatura de evaporação e de condensação.
  2. Os valores do app (−30 °F: 1,47; +50 °F: 1,14) batem com qual coluna?
  3. Como dimensionar um condensador remoto: THR / (U·A ou capacidade por TD de catálogo), correção de altitude e de fluido. O fator ambiente se aplica a ele ou só à unidade condensadora?
  4. Recomendação de margem de capacidade do compressor em câmaras e adegas, separando tempo de funcionamento (t_op) de margem de capacidade.
- **Hipótese:** os fatores são da coluna de compressor aberto. O fator ambiente pertence à unidade condensadora. 70–85% é tempo de funcionamento.
- **Entrega:** tabela THR correta com a fonte; método de seleção do condensador; regra de margem.

### PQ-08 · Corrente esperada do compressor

- **Contexto:** “baixa” abaixo de 60% e “alta” acima de 100% da corrente nominal (DIA-006).
- **Perguntas:**
  1. Definições de RLA, MCC e corrente de placa (UL 984, UL 60335-2-34, IEC 60335-2-34) e a relação RLA = MCC/1,56 (a confirmar).
  2. Variação típica da corrente com a evaporação, a condensação e a tensão em compressores herméticos (pelo polinômio de corrente do AHRI 540).
  3. Que faixa de corrente relativa a um modelo de referência indica as falhas da matriz (compressor ineficiente, falta de fluido, condensador sujo)?
- **Entrega:** método de corrente esperada (com e sem coeficientes) e faixas de desvio.

### PQ-09 · SA alvo do capilar: tabela original e domínio

- **Contexto:** (3·TBU − TBS − 8,89)/2 em °C, que é a conversão exata do ajuste em °F. Tolerância de ±3 K e mínimo de 2,8 K, ambos sem fonte primária (CIC-011, DIA-002).
- **Perguntas:**
  1. Fonte original da tabela de carga por superaquecimento (Carrier *Service Facts*, ACCA, Emerson), com o domínio de TBU interno e TBS externo.
  2. A fórmula linear é um ajuste da tabela? Qual o erro máximo do ajuste dentro do domínio?
  3. Tolerância recomendada pelos fabricantes (por exemplo ±3 °F ou ±5 °F) e por que não se carrega abaixo de 5 °F.
  4. Vale para split com orifício e capilar de fabricantes asiáticos atuais?
- **Entrega:** tabela original, domínio, erro do ajuste, tolerância com fonte e caso de teste nos cantos do domínio.

### PQ-12 · Adegas: temperaturas, UR, pessoas, W/m³, vinho, acústica

- **Contexto:** quatro definições da temperatura da adega (ACH-08); pessoas com valores de 24 °C (ACH-13); benchmarks de W/m³ e tabela de serviço sem fonte primária.
- **Perguntas:**
  1. Faixas de temperatura e UR para guarda (envelhecimento), barricas e serviço, com fonte enológica:
     - OIV;
     - literatura de enologia (Jackson, *Wine Science*; Ribéreau-Gayon, *Handbook of Enology*);
     - normas de adegas climatizadas.
  2. Calor sensível e latente de uma pessoa em repouso e em atividade leve a 12–14 °C (ASHRAE Fundamentals, Cap. 9, modelos de conforto, ou medições).
  3. Origem dos benchmarks de W/m³ (36–47 e 47–94).
  4. Ponto de congelamento do vinho pelo teor alcoólico: há uma correlação publicada que confirme t_f = −3,9 − 0,55·(ABV − 10)?
  5. Temperatura de serviço por tipo de vinho, com fonte (sommelier, ABS, WSET).
  6. Ruído admissível em adega residencial e comercial (NBR 10152).
- **Entrega:** fonte única para os parâmetros da adega, com faixas e fonte de cada uma.

### PQ-13 · Envoltória: solo, vidro, λ envelhecido, pontes, portas

- **Contexto:**
  - solo igual à TBU externa (ADG-010);
  - U de vidro com Rse externo (ADG-007);
  - λ inicial dos isolantes (CTE-002);
  - pontes térmicas por fator de 1,15 (CTE-001);
  - fatores das proteções de porta (CTE-010).
- **Perguntas:**
  1. Como estimar a temperatura do solo e a transferência pelo piso de câmara ou adega (ISO 13370; ASHRAE Fundamentals, Cap. 18; ASHRAE Refrigeration, Cap. 24 sobre piso de câmaras e aquecimento do piso de congelados)?
  2. U do vidro com os dois lados internos (Rsi em ambos) para os tipos da tabela; o efeito do caixilho (ISO 10077).
  3. λ de projeto envelhecido de PIR, PUR, XPS e EPS (EN 13165, EN 13164, EN 13163, EN 14509) e o valor declarado por fabricantes brasileiros de painel frigorífico.
  4. Ponte térmica típica de painel frigorífico com junta macho-fêmea (ψ linear) em vez do fator de 1,15.
  5. Eficácia medida de cortinas de PVC, de ar e de antecâmaras (Downing & Meffert, 1993; Foster et al.).
- **Entrega:** métodos e valores com fonte; casos de teste.

### PQ-14 · Validação das tabelas de saturação e fluidos novos

- **Contexto:**
  - 26 fluidos pelo CoolProp 8.1.0;
  - 11 conferidos contra a tabela [T];
  - 53 pontos estimados em 10 misturas (incluindo R-410A a 42–45 °C);
  - glide do R-454B de 1,47 K (app) contra 1,29 K (Bloco 1).
- **Perguntas:**
  1. Para os 15 fluidos sem validação externa, comparar P_bolha e P_orvalho do app com o REFPROP 10 (ou com tabelas oficiais dos fabricantes de fluido) em −40, −20, 0, 20, 40 e 60 °C. Tolerância proposta: 0,2 K.
  2. Conferir os 53 pontos estimados contra o REFPROP.
  3. Glide do R-454B, R-454C, R-455A e R-452A pelo REFPROP e pelo fabricante. O CoolProp 8.1.0 usa os parâmetros de mistura publicados por Bell et al. para esses pares?
  4. Quais fluidos novos o mercado brasileiro precisa? Candidatos: R-438A, R-1270, R-600, R-466A, R-454A, R-516A, R-1233zd(E), R-450A.
- **Entrega:** tabela de desvios por fluido e temperatura, e recomendação (manter CoolProp, trocar a fonte, corrigir pontos).
- **Aceitação:** valores de REFPROP com a versão, ou de tabela oficial do fabricante com o código do documento.

---

## 4. Onda 3 · Completar os domínios em uso

### PQ-10 · Propriedades de alimentos, congelamento e catálogo

- **Perguntas:**
  1. Conferir o catálogo `src/data/produtos.json` contra o ASHRAE Refrigeration, Cap. 19 (edição a declarar): X_w, t_f, c₁, c₂, h_if.
  2. Erro do Siebel frente ao Choi-Okos ou ao Chen para carnes, pescados, frutas e sorvete; quando trocar de modelo.
  3. O sorvete com h_if de 109 kJ/kg tem justificativa (fração já congelada na saída da produtora)? Que valor usar?
  4. Tempo de congelamento (Plank, Pham) para túnel: há método simples recomendado?
- **Fontes:** ASHRAE Refrigeration, Cap. 19 e 20; Goff & Hartel, *Ice Cream*; IIR.
- **Entrega:** catálogo conferido; recomendação de modelo; tempo de congelamento com caso de teste.

### PQ-11 · Respiração por temperatura e cargas internas sem fonte

- **Perguntas:**
  1. Calor de respiração (mW/kg) de 0 a 20 °C para os produtos do catálogo (ASHRAE Refrigeration, Cap. 19; USDA Handbook 66).
  2. Origem e validade dos 73,1 W de ventilador por kW de capacidade; potência típica de ventilador de evaporador comercial (motores PSC, de polos sombreados e EC).
  3. Fonte para empilhadeiras (3–5 kW) e anti-suor (50–100 / 100–300 W por porta).
- **Entrega:** tabelas por temperatura; valores com fonte.

### PQ-15 · Equalização, expansão e estabilidade

- **Perguntas:**
  1. Faixas recomendadas de relação de capacidade entre evaporador, condensador, expansão e compressor (fabricantes de unidades e de válvulas).
  2. ΔP mínimo para a VET alimentar bem, por fabricante e orifício (Danfoss TE 2 / TE 5; Sporlan).
  3. Estabilidade da VET:
     - linha MSS (Huelle);
     - capacidade mínima estável em % da nominal;
     - diferença entre válvula balanceada e não balanceada;
     - origem dos 50% (F-001) e dos 70% (simulador).
  4. Seleção de orifício da VET (F-001 P8) com a condição nominal Danfoss (+5/+32 °C) e as correções de ΔP e de SR.
  5. Dimensionamento de capilar (ASHRAE Refrigeration, Cap. 11; gráficos de capilar).
  6. Razão de compressão × envelope: existe limite genérico útil por tipo de compressor?
- **Entrega:** limites com fonte; método de seleção de VET e capilar; regra de hunting.

### PQ-16 · Vácuo, desidratação e estanqueidade

- **Perguntas:**
  1. Meta de vácuo, tempo e critério de decaimento recomendados (fabricantes de compressor e de split; ABNT NBR 16655; ASHRAE Refrigeration, Cap. 8).
  2. Pressão e duração do teste de estanqueidade com N₂ por norma (ISO 5149-2, EN 378-2) e pelo fabricante; correção da pressão pela temperatura (gás ideal).
  3. Como distinguir umidade de vazamento pela curva de decaimento (há critério numérico publicado?).
- **Entrega:** ficha de vácuo e estanqueidade com fonte; validação dos critérios do PR #52.

### PQ-18 · Inverter, multi-split, VRF e VEE

- **Perguntas:**
  1. Como diagnosticar split inverter em campo:
     - modo de teste por fabricante;
     - frequência fixa;
     - tabelas de pressão;
     - leitura da abertura da VEE.
  2. Quais indicadores da matriz deixam de valer em rotação variável?
  3. Faixas de SA com VEE e controle de superaquecimento por fabricante.
- **Fontes:** manuais de serviço (Daikin, LG, Samsung, Midea/Carrier, Gree, Fujitsu, Elgin); AHRI 1230.
- **Entrega:** ficha de diagnóstico inverter.

### PQ-20 · Carga térmica de climatização (NBR 16401)

- **Perguntas:**
  1. O que a NBR 16401-1 exige como método de carga, e qual método simplificado é aceitável para residências e pequenos comércios?
  2. Ganhos por pessoa, iluminação e equipamentos (NBR 16401-1; ASHRAE Fundamentals, Cap. 18).
  3. Insolação por orientação e vidro (fator solar, SHGC) com dados brasileiros.
  4. Renovação de ar (NBR 16401-3).
- **Entrega:** ficha do método, com caso de teste comparado com software de referência (HAP, EnergyPlus).

### PQ-22 · Elétrica quantitativa

- **Perguntas:**
  1. Tolerância de capacitores de partida e de marcha (IEC 60252-1/-2) e critério de troca.
  2. Resistência de isolamento mínima para compressor hermético (IEC 60335-1; fabricantes), com a tensão de ensaio.
  3. Desequilíbrio de tensão e a redução de potência (NEMA MG 1; IEC 60034-26).
  4. Faixa de tensão admissível (±10%?) e o efeito na corrente e na partida.
  5. Resistência típica dos enrolamentos por potência (para detectar bobina aberta ou em curto).
- **Entrega:** ficha elétrica com limites e procedimentos seguros (NR-10).

### PQ-28 · IA ancorada na BCCT: método e avaliação

- **Perguntas:**
  1. Boas práticas de recuperação de trechos (RAG) para bases técnicas pequenas e estruturadas por ID: quanto texto enviar, como forçar a citação.
  2. Como medir alucinação e segurança em respostas técnicas (conjunto de avaliação, métricas, juiz automático e humano).
  3. Como tratar a discordância entre a IA e o motor.
- **Entrega:** desenho do conjunto de avaliação (50–100 itens) com métricas e critério de aprovação.

### PQ-29 · Falhas novas para a matriz

- **Perguntas:** padrão de indicadores e teste de confirmação, com fonte, para:
  - válvula reversora passando;
  - umidade que congela na expansão;
  - óleo acumulado no evaporador;
  - válvula de retenção da bomba de calor;
  - ventilador lento;
  - válvula de descarga do compressor quebrada;
  - distribuidor entupido;
  - pressostato desregulado.
- **Entrega:** linhas novas da matriz (tabela de sentidos como na PQ-03).

---

## 5. Onda 4 · Ampliar o escopo

| PQ | Perguntas centrais | Fontes a obter | Entrega |
|---|---|---|---|
| **PQ-19** CO₂ e amônia | Pressão ótima do gas cooler (Kauf; Liao et al.); approach; diagnóstico de booster; amônia: carga pequena, óleo, segurança | ASHRAE Refrigeration (capítulos de CO₂ e amônia); IIAR 2 e 9; Danfoss e Bitzer | Ficha e extensão supercrítica da tabela |
| **PQ-21** Tubulação, óleo e química | Velocidade mínima para arrastar o óleo; perda de carga em K; acessórios; limpeza depois de queima do compressor; acidez | ASHRAE Refrigeration, Cap. 1, 2, 6, 7 e 12; Copeland; Danfoss | Ficha de dimensionamento |
| **PQ-23** Trocadores de calor | ε-NTU para serpentina seca e molhada; efeito da vazão de ar e da geada; como usar o UA de catálogo | Incropera; ASHRAE Fundamentals, Cap. 4; ASHRAE HVAC Systems and Equipment (serpentinas de resfriamento e desumidificação); ASHRAE Refrigeration, Cap. 14; Braun, Klein & Mitchell (1989); AHRI 410 | Modelo simplificado com casos |
| **PQ-24** Geada e degelo | Taxa de geada pela umidade; frequência ótima; eficiência do degelo (Niederer, 1976) | ASHRAE Refrigeration, Cap. 14 e 24 | f_retido e número de degelos com fonte |
| **PQ-25** Balanço de umidade | UR de equilíbrio pela SHR do evaporador e pelas fontes de umidade | ASHRAE Refrigeration, Cap. 24; Kuehn, Ramsey & Threlkeld | Método e aviso de umidificação |
| **PQ-26** Clima de projeto | TBS e TBU coincidentes (0,4%, 1%, 2%) para as cidades brasileiras; versão do conjunto ASHRAE; dados do INMET | ASHRAE Fundamentals, Cap. 14; INMET; NBR 16401-1, Anexo A | Tabela por cidade |
| **PQ-27** Normas e regulação | Anos e itens vigentes: NBR 16069, 16655, 16401, 13971, 15220-2; PMOC (Lei 13.589/2018); ANVISA RE 9/2003; Kigali no Brasil; PBH; recolhimento e destinação | ABNT; MMA; IBAMA; ANVISA | Ficha de normas (sem cálculo) |
| **PQ-30** Ciclo e eficiência | Entalpias pelo CoolProp; efeito refrigerante; vazão; eficiência isentrópica típica; descarga esperada; EER, IDRS, SEER e kW/TR | ASHRAE Fundamentals, Cap. 2; ISO 16358; AHRI 210/240; portaria do Inmetro | Ciclo de referência e conversões |

---

## 6. Texto pronto para o ChatGPT

Cole junto com os oito documentos BCCT e com as perguntas escolhidas:

```text
Você vai atuar como pesquisador e revisor científico do "Projeto 3 PhDs", a base de
conhecimento científico de um aplicativo brasileiro de campo para técnicos de refrigeração
e ar-condicionado. Os documentos BCCT-01 a BCCT-08 anexos descrevem o que o app sabe hoje,
os achados de uma auditoria, as lacunas e o plano de pesquisa.

Nesta rodada, responda às perguntas: <PQ-xx, PQ-yy, ...>.

Regras obrigatórias:
1. Para cada afirmação numérica ou normativa, dê a fonte primária com edição, ano e local
   exato (capítulo, tabela, equação, página). Se não souber o local exato, escreva
   "local não confirmado". Nunca invente número de página, de norma ou valor de tabela.
2. Separe em cada resposta: (a) o que você cita de fonte identificada, (b) o que é
   conhecimento geral sem referência exata, (c) o que é inferência sua.
3. Diga o seu grau de certeza (alto, médio, baixo) por resposta.
4. Se encontrar erro nos documentos BCCT, inclusive na auditoria, aponte com a justificativa.
5. Proponha, para cada mudança, o teste que a comprovaria (entrada, saída esperada,
   tolerância).
6. Use unidades SI (kPa absoluto, °C, K para diferenças, kW) e vírgula decimal.
7. Responda em português, no formato abaixo, uma seção por pergunta.

## PQ-nn · <título>
- Resposta curta:
- Valor / expressão / regra:
- Domínio de validade:
- Fontes primárias (com edição, ano, local exato):
- Fontes secundárias:
- Grau de certeza: alto | médio | baixo
- Itens BCCT afetados e mudança proposta (de → para):
- Teste sugerido (entrada, saída esperada, tolerância):
- Pontos em aberto:
```

---

### 6.1 Regras complementares (diretriz científica estratégica)

O texto acima é a versão 1 e fica preservado. Ao usá-lo:

1. Troque “Projeto 3 PhDs” por “Base de Conhecimento Científico e Técnico (BCCT)”. O nome antigo era só uma metáfora e não limita a pesquisa.
2. Anexe também o [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) e o [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md) revisado.
3. Acrescente estas regras depois da regra 7:

```text
8. Você não é fonte. Resposta de IA, inclusive a sua, nunca é fonte primária nem
   secundária. Toda afirmação técnica precisa de fonte identificada e conferível.
9. Não escolha uma fonte só por ser a mais recente. Justifique pela metodologia,
   pela qualidade da evidência, pelo domínio de validade, pelas condições
   experimentais e pela aplicabilidade.
10. Classifique cada resposta numa destas categorias: consolidado, modelo
    aproximado, correlação empírica, heurística de campo, hipótese, controverso,
    pesquisa emergente, não validado. Acrescente a linha "Categoria epistêmica:"
    ao formato de retorno.
11. Não reproduza tabelas inteiras nem trechos longos de normas, handbooks ou
    livros. Parafraseie, cite o local e traga só os valores necessários.
12. Concordância com outra IA não é validação. Se revisar texto de outra IA,
    confira as fontes, não só o raciocínio.
```

Para a pesquisa enciclopédica (Programa B), use o texto do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §10.

---

## 7. Bibliografia-alvo consolidada

Fontes a obter, por prioridade. Quando houver mais de uma edição, **registre qual foi usada** e escolha pela avaliação do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §4.4: a edição mais recente não é automaticamente a mais adequada. Em geral a edição vigente é o ponto de partida, mas uma edição anterior pode ser a certa quando foi ela a usada na origem de um item, ou quando descreve melhor o fenômeno. *(Antes da revisão 1.1, este parágrafo dizia “preferir a mais recente”.)* Os números de capítulo valem para as edições citadas e mudam entre edições: conferir sempre pelo título do capítulo.

| Grupo | Fonte | PQ |
|---|---|---|
| Handbooks | ASHRAE Handbook — Fundamentals (2021): Cap. 1, 2, 3, 4, 9, 14, 16, 18, 23, 26, 29, 30 | 01, 02, 12, 13, 20, 23, 26, 30 |
| Handbooks | ASHRAE Handbook — Refrigeration (2022): Cap. 1, 2, 6, 7, 8, 11, 12, 14, 19, 20, 21, 23, 24 | 07, 10, 11, 13, 15, 16, 21, 24, 25 |
| Handbooks | ASHRAE Handbook — HVAC Systems and Equipment: capítulo *Air-Cooling and Dehumidifying Coils* | 23 |
| Propriedades | NIST REFPROP 10; CoolProp 8.x (Bell et al., 2014; parâmetros de mistura); ASHRAE 34 | 02, 14, 30 |
| Compressores | AHRI 540; EN 12900; UL 984 / UL 60335-2-34; catálogos e softwares (Copeland Select, Coolselector2, Bitzer, Embraco, Tecumseh) | 06, 08 |
| Segurança | IEC 60335-2-40; IEC 60335-2-89; ISO 5149-1 a -4; EN 378; ASHRAE 15; ABNT NBR 16069; IIAR 2 | 17, 19 |
| Normas brasileiras | NBR 16401-1/-2/-3; NBR 16655; NBR 15220-2; NBR 13971; NBR 10152; NBR 5410 | 16, 20, 22, 27 |
| Envoltória | ISO 6946; ISO 10211; ISO 14683; ISO 13370; ISO 10077; EN 673; EN 13165; EN 14509 | 13 |
| Metrologia | JCGM 100 (GUM); JCGM 101; EN 837-1; ASHRAE 41.1 e 41.3 | 01 |
| Diagnóstico | Rossi & Braun (1997); Breuker & Braun (1998); Li & Braun (2007); Kim et al. (NIST, 2006–2009); Yuill & Braun (2013, 2016); ANSI/ASHRAE 207 | 03, 05, 29 |
| Expansão e controle | Danfoss e Sporlan (catálogos de VET); Huelle (1972, MSS) | 15 |
| Fluidos | Guias de serviço da Chemours, Honeywell e Arkema; estudos do NIST sobre fracionamento | 02, 14 |
| Alimentos | Goff & Hartel, *Ice Cream*; USDA Handbook 66; IIR | 10, 11 |
| Adegas | Jackson, *Wine Science*; Ribéreau-Gayon, *Handbook of Enology*; OIV | 12 |
| Infiltração | Gosney & Olama (1975); Downing & Meffert (1993); Foster et al. | 13 |
| Clima | ASHRAE Climatic Design Conditions; INMET | 26 |
| Elétrica | IEC 60252-1/-2; NEMA MG 1; IEC 60034-26; NR-10 | 22 |

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial: 30 perguntas em 4 ondas, texto para o ChatGPT, bibliografia-alvo |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)). Título marcado como Programa A; “Projeto 3 PhDs” retirado do cabeçalho; nova seção 6.1 com regras complementares (o texto da seção 6 ficou intacto); §7 deixou de recomendar a edição mais recente por padrão. Nenhuma pergunta foi alterada |
| 1.2 | 2026-12-23 | PQ-05 passou a citar o ACH-27 (pontuação heurística exibida como porcentagem), que depende da mesma calibração. A lista anterior era “ACH-02, ACH-17, LAC-02” |
