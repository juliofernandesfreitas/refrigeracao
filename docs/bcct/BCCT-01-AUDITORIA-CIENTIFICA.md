# BCCT-01 · Auditoria científica do repositório

**Base de Conhecimento Científico e Técnico (BCCT)** · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). O Júlio aprovou esta auditoria como **diagnóstico inicial** da base. Ela continua valendo como está e é a origem do Programa A ([BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md)). A expansão para todas as disciplinas está nos documentos BCCT-09 a BCCT-12; o índice de todos os documentos está em [`README.md`](README.md). Histórico no fim.

| Campo | Valor |
|---|---|
| Data da auditoria | 2026-12-09 |
| Versão auditada | `main` no commit `93b4f69` (“Diagnóstico: debater com IA as falhas sugeridas (#91)”) |
| Também lido (sem fazer parte da `main`) | PRs abertos de teoria [#32](https://github.com/juliofernandesfreitas/refrigeracao/pull/32), [#33](https://github.com/juliofernandesfreitas/refrigeracao/pull/33) e [#37](https://github.com/juliofernandesfreitas/refrigeracao/pull/37); PR de vácuo [#52](https://github.com/juliofernandesfreitas/refrigeracao/pull/52); só os títulos dos arquivos do PR [#92](https://github.com/juliofernandesfreitas/refrigeracao/pull/92) |
| Testes na data | 70 arquivos e 838 testes, todos passando (`vitest`) |
| Código alterado | Nenhum. Esta etapa só acrescenta documentos em `docs/bcct/` |
| Documentos irmãos | [00 Diretriz](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) · [02 Inventário](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) · [03 Lacunas](BCCT-03-MAPA-DE-LACUNAS.md) · [04 Índice mestre](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) · [05 Arquitetura](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) · [06 Padrão](BCCT-06-PADRAO-DE-DOCUMENTACAO.md) · [07 Plano de pesquisa](BCCT-07-PLANO-DE-PESQUISA.md) · [08 Matriz de validação](BCCT-08-MATRIZ-DE-VALIDACAO.md) · [09 Taxonomia](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) · [10 Cobertura](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) · [11 Expansão](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) · [12 Consumo](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) |

---

## 0. Como ler os oito documentos

| Documento | Pergunta que responde | Para quem |
|---|---|---|
| **01 Auditoria** (este) | O conhecimento científico do app está certo? Onde há erro, contradição ou fragilidade? | Júlio e o revisor externo (ChatGPT) |
| **02 Inventário** | O que o app sabe: cada fórmula, constante, tabela e regra, onde está no código e quanto se pode confiar nela | Revisor externo e quem mexe no código |
| **03 Lacunas** | O que o app não sabe, incluindo o que hoje não afeta nenhuma tela | Planejamento |
| **04 Índice mestre** | Um ID único por item de conhecimento, ligando fonte, ficha, código e teste | Todos (é o “sumário” da BCCT) |
| **05 Arquitetura** | Como organizar, versionar e governar a BCCT daqui em diante | Júlio e quem mantém o repositório |
| **06 Padrão** | Como escrever um item de conhecimento e citar fontes | Quem escreve fichas |
| **07 Plano de pesquisa** | Perguntas de pesquisa priorizadas, fontes primárias a obter e o que entregar | ChatGPT e Júlio |
| **08 Matriz de validação** | Como cada item é ou deve ser validado, com tolerância e teste | Quem escreve testes |

Os IDs dos itens de conhecimento (`TER-001`, `DIA-007` etc.) são definidos no [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) e usados em todos os documentos. Os achados desta auditoria têm IDs `ACH-nn`, as lacunas `LAC-nn` ([BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md)) e as perguntas de pesquisa `PQ-nn` ([BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md)).

---

## 1. Contexto para o revisor externo

O aplicativo (nome interno do repositório: `refrigeracao`) é uma ferramenta de campo para técnicos de refrigeração e ar-condicionado no Brasil. É um PWA (Preact + Vite + TypeScript) empacotado como app Android (Capacitor), que funciona sem internet, com funções na Netlify para a parte de IA.

O que ele calcula:

1. **Diagnóstico do ciclo**: das pressões e temperaturas medidas em campo, calcula superaquecimento, sub-resfriamento, CTOA, DTD e outros índices, classifica cada um como baixo, normal ou alto pelo perfil da aplicação e ordena 10 falhas possíveis por uma matriz de padrões.
2. **Equalização de componentes**: confere se compressor, evaporador, condensador e expansão estão compatíveis entre si.
3. **Linha de líquido**: perda de sub-resfriamento por desnível e risco de flash gas.
4. **Carga térmica de câmaras frias**, pelos métodos do ASHRAE Refrigeration Handbook: transmissão, infiltração, produto, respiração, cargas internas, degelo e fechamento.
5. **Adegas**: microclima, garrafas, inércia térmica, condensação em vidros e carga térmica.
6. **Seleção de equipamentos**: evaporador, compressor e condensador.
7. **Simulador visual** do circuito com 7 cenários de falha.
8. **Controladores**: catálogo de 19 controladores e gerador de parâmetros por aplicação.
9. **Vácuo e gravação**: leitura de vacuômetro e manifold por Bluetooth, com avisos a cada 5 minutos.
10. **IA**: um “colega” que debate as hipóteses do diagnóstico e uma leitura de foto do visor do manifold. Pela regra do projeto, a IA nunca altera os cálculos.

### 1.1 Convenções e siglas (português técnico brasileiro)

| Sigla | Significado | Equivalente em inglês |
|---|---|---|
| SA | Superaquecimento (total, na sucção do compressor; ou do evaporador, na saída dele) | Superheat (SH) |
| SR | Sub-resfriamento | Subcooling (SC) |
| CTOA | Diferença entre a temperatura de condensação e o ar que entra no condensador | Condenser TD / condensing temperature over ambient |
| DTD | Diferença entre o ar de retorno e a temperatura de evaporação | Evaporator TD (design temperature difference) |
| ΔT do ar | Retorno − insuflamento | Air temperature split |
| Approach | Temperatura do líquido − ar externo | Condenser approach |
| VET / VEE | Válvula de expansão termostática / eletrônica | TXV / EEV |
| TBS / TBU | Temperatura de bulbo seco / úmido | Dry bulb / wet bulb |
| RLA / LRA | Corrente nominal / de rotor bloqueado | Rated / locked-rotor amps |
| GNC | Gases não condensáveis | Non-condensables |
| Bolha / orvalho | Ponto de bolha / ponto de orvalho | Bubble / dew point |

Unidade interna de pressão no motor: **kPa absoluto**. As leituras de campo são manométricas (psig, bar, kgf/cm²) e são convertidas pela pressão atmosférica da altitude local.

### 1.2 Governança que já existe

A base teórica atual fica em [`docs/teoria/`](../teoria/README.md). A **regra de ouro** é que nenhuma fórmula, faixa ou limite muda sem três coisas: a aprovação do Júlio, uma ficha (`F-nnn`) e um teste. As fichas passam pelas situações Recebida → Analisada → Aprovada → Aplicada (ou “Só referência”). O arquivo [`regras-em-uso.md`](../teoria/regras-em-uso.md) lista as regras que o código aplica hoje, e [`fontes.md`](../teoria/fontes.md) lista as fontes por código ([T], [CP], [F], [J], ASHRAE, NBR etc.).

---

## 2. Escopo e método

### 2.1 O que foi lido

- **Teoria**: todo o conteúdo de `docs/teoria/`: README, INDEX, regras em uso, fontes, pendências, as fichas F-001, F-002 e F-007 e a especificação do Bloco 6.
- **PRs abertos**: as fichas e propostas dos PRs #33 e #37 (F-002 metrologia, F-003, F-004, `propostas-diagnostico.md`, `01-clima-envoltoria-infiltracao.md`) e as constantes do `src/core/vacuo.ts` do PR #52.
- **Motor científico** (`src/core/`): saturação, unidades, perfis, diagnóstico, equalização, linha de líquido, contestação, sintomas, compressores, avisos de gravação, `cargaTermica/*`, `adega/*`, `selecao/`, o mapeador e o catálogo do simulador, o modelo de expansão e o gerador de parâmetros dos controladores.
- **Dados**:
  - `src/data/saturacao.json`, `fluidos-info.json`, `compressores.json` e `produtos.json`;
  - `assets/controladores/*.json` (19);
  - os geradores em Python de `tools/`.
- **Textos com conteúdo técnico**:
  - `src/ui/comoMedir.ts`, `src/ui/dicas.ts` e `src/ui/mais/AjudaVet.tsx`;
  - as instruções da IA (`netlify/ia/debate.ts`, `netlify/ia/comum.ts`) e o contexto enviado a ela (`src/core/debate.ts`).
- **Testes**: todos os arquivos de teste científicos e as referências em `tests/fixtures/`.

### 2.2 O que foi conferido e como

Há três níveis de conferência, e cada achado diz qual foi usado:

| Nível | O que significa |
|---|---|
| **Numérico** | Refiz a conta nesta auditoria (Python), com os dados do próprio repositório |
| **Por referência** | Comparei com o valor que conheço da fonte primária (ASHRAE, NIST, normas). **Não abri o texto original nesta etapa**: a confirmação com a página e a edição fica para o [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md) |
| **Por coerência** | Comparei o código com a própria documentação, entre módulos e com a física qualitativa |

### 2.3 Limites desta auditoria

- Não tive acesso aos originais (o PDF [T] “Termodinâmica e Diagnóstico em Refrigeração”, as apostilas e os catálogos), que ficam fora do repositório.
- Não tive REFPROP nem acesso às normas pagas (ABNT, ISO, EN, AHRI). As conferências “por referência” precisam ser confirmadas com o documento em mãos.
- Não houve dado de campo rotulado: o app ainda não guarda a causa real de cada atendimento. Por isso **não é possível medir a acurácia do diagnóstico**, só a coerência dele.

---

## 3. Veredito geral

O app tem um **núcleo termodinâmico e de carga térmica de boa qualidade**:

- saturação por equação de estado de referência (CoolProp/HEOS);
- psicrometria ASHRAE (Hyland-Wexler);
- infiltração por Gosney-Olama;
- cargas pelo ASHRAE Refrigeration, Cap. 24.

Esse núcleo tem rastreabilidade incomum para um app de campo: fichas, regras em uso, “travas” e casos de teste com valores de referência.

A fragilidade está nas camadas que **interpretam** esses números:

- o diagnóstico de falhas;
- a equalização;
- a seleção de equipamentos;
- os catálogos de compressores e produtos.

Nessas camadas a maior parte do conhecimento é **heurística de campo sem fonte primária nem calibração**: limiares, pesos, faixas convertidas de °F de práticas americanas e tabelas de fabricante sem origem conferida. O próprio repositório reconhece isso: há muitos “a confirmar” no código e nas pendências. Mas falta um mecanismo para **medir** se essas heurísticas acertam.

### 3.1 Maturidade por domínio

Escala A (alta) a E (muito baixa). Os critérios estão no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 3.

| Domínio | ID | Profundidade | Fundamentação | Validação | Nota | Resumo |
|---|---|---|---|---|---|---|
| Propriedades dos fluidos | TER, FLU | Alta (equação de estado de referência) | CoolProp 8.1.0; composições ASHRAE 34 | 11 de 26 fluidos conferidos contra a tabela [T] (±0,35 K) | **B** | Faltam conferência independente de 15 fluidos, misturas HFO novas e R-744 transcrítico |
| Metrologia e unidades | MET | Média | ISA, conversões exatas | Testes de conversão e o exemplo de altitude do [T] | **C** | Conversões certas; falta tratar a incerteza; ida e volta manométrica inconsistente (ACH-10) |
| Grandezas do ciclo | CIC | Média | Definições clássicas; SA alvo da Carrier | Exemplos do [T] | **B/C** | Definições corretas; as convenções para misturas ainda não estão decididas (ACH-04) |
| Diagnóstico de falhas | DIA | Baixa a média (matriz qualitativa) | [T], [J], práticas dos EUA convertidas | Casos sintéticos escritos pelo próprio projeto | **D** | Sem calibração nem dado de campo; indicadores substitutos com um erro de sinal (ACH-01) |
| Equalização | EQU | Baixa | Heurística (“a confirmar”) | Testes de regressão | **D** | Limites arbitrários; COP em fração fixa de Carnot |
| Simulador | SIM | Baixa (árvore de regras) | [T], F-001 | 23 testes do mapeador | **C/D** | Diverge da matriz de falhas (ACH-02) |
| Psicrometria | PSI | Alta | ASHRAE Fundamentals Cap. 1 | Referência recalculada de forma independente (fixtures) | **A** | Melhor domínio do app |
| Carga térmica de câmaras | CTE | Média a alta | ASHRAE Refrigeration Caps. 19 e 24; NBR 15220-2 | Casos da ficha F-002 e Gosney-Olama | **B** | Catálogo de produtos vazio; respiração só a 0 °C |
| Adegas | ADG | Média | Misto: física (vidro, garrafas) e heurística (W/m³, solo) | Casos da F-007 | **C** | Parâmetros de adega conflitantes entre módulos (ACH-08) |
| Seleção de equipamentos | SEL | Baixa | Tabelas de fabricante sem origem conferida | Testes de regressão | **D** | Fatores THR suspeitos; sem polinômios de compressor (ACH-05, ACH-06) |
| Catálogo de compressores | CMP | Baixa | Catálogos de fabricante (não conferidos) | 0 de 42 conferidos | **D** | |
| Controladores | CTL | Média | Manuais dos fabricantes | 11 de 19 conferidos | **B** | |
| Vácuo e estanqueidade | VAC | Baixa | Prática de campo | Testes de regressão | **C/D** | Critérios numéricos só no PR #52 |
| Elétrica | ELE | Muito baixa (texto) | Prática de campo | — | **D/E** | Só regras qualitativas |
| IA | IA | — | Instruções de comportamento | 5 testes de montagem do contexto | **E** (governança) | A IA não consulta a BCCT e as respostas não são avaliadas |

---

## 4. Achados

### 4.1 Escala de severidade

| Nível | Critério |
|---|---|
| **S1 · Crítico** | Pode levar a uma decisão de campo insegura (segurança de pessoas, fluido inflamável, dano ao compressor) ou a um erro grosseiro de dimensionamento |
| **S2 · Alto** | Erro sistemático que muda o resultado do diagnóstico ou do dimensionamento em casos comuns |
| **S3 · Médio** | Inconsistência, imprecisão ou falta de fonte com impacto limitado ou só em casos de borda |
| **S4 · Baixo** | Rastreabilidade, documentação ou rótulo |

Nenhum achado S1 foi encontrado **no que o app calcula**. O tema de segurança aparece como lacuna (LAC-01 no [BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md)): o app não tem conhecimento de limite de carga de fluido inflamável.

### 4.2 Resumo

| ID | Sev. | Domínio | Título | Onde |
|---|---|---|---|---|
| ACH-01 | S2 | DIA | O indicador “pressão de baixa” vem do DTD e inverte o sinal na falha “carga térmica alta” | `src/core/diagnostico.ts:134-136`, `:183-184` |
| ACH-02 | S2 | DIA/SIM | Dois motores de diagnóstico com lógicas diferentes podem dar respostas diferentes | `src/core/simulador/mapper/DiagnosticToCircuitMapper.ts:56-97` × `diagnostico.ts:195-255` |
| ACH-03 | S2 | MET/DIA | Faixas mais estreitas que a incerteza das medições; sem zona limítrofe | `perfis.ts:41-85`, `diagnostico.ts` (`classificar`) |
| ACH-04 | S2 | TER/CIC | Misturas com glide: o DTD pelo orvalho e o CTOA pela média distorcem as faixas; o texto do PR #33 inverte o sentido do erro do DTD | `diagnostico.ts:73-89` |
| ACH-05 | S2 | SEL/CMP | O compressor é escolhido pela capacidade de catálogo na condição ASHRAE, sem corrigir para o ponto de projeto | `src/core/selecao/index.ts:146-152` |
| ACH-06 | S2 | SEL | Os fatores THR implicam COP de 69 a 83% do de Carnot: provável tabela de compressor aberto (ou errada) | `selecao/index.ts:47` |
| ACH-07 | S3 | SEL | O derating ambiente de unidade condensadora R-404A é aplicado a um condensador | `selecao/index.ts:26`, `:168` |
| ACH-08 | S3 | ADG/DIA/CTL | A temperatura da adega tem quatro definições diferentes | `perfis.ts:82`, `degelo.ts:24`, `microclima.ts:13`, `controladores/gerador/regras.ts:47-49` |
| ACH-09 | S3 | DIA | Faixas de DTD e CTOA sem fonte ou conflitantes (congelados, adega, ar-condicionado) | `perfis.ts:43-84` |
| ACH-10 | S3 | MET | A conversão absoluta → manométrica usa o nível do mar, a inversa usa a altitude | `src/core/unidades.ts:28-35` |
| ACH-11 | S3 | DIA/ELE | Corrente “baixa” abaixo de 60% e “alta” acima de 100% da RLA, sem considerar a condição de operação | `diagnostico.ts:139` |
| ACH-12 | S3 | CIC | SA alvo da Carrier sem conferir o domínio de validade; tolerância de ±3 K sem fonte | `diagnostico.ts:56-66`, `:117` |
| ACH-13 | S3 | ADG/CTE | Adega: pessoas com valores para 24 °C, solo = TBU externa, U do vidro com Rse externo | `internas.ts:21-25`, `cargaAdega.ts:113`, `vidros.ts` |
| ACH-14 | S3 | CTE | Catálogo de produtos todo “pendente”; respiração só a 0 °C; modelo de Siebel sem fração de água não congelada; h_if do sorvete suspeito | `produto.ts:17-25`, `respiracao.ts`, `src/data/produtos.json` |
| ACH-15 | S3 | TER | 15 de 26 fluidos sem conferência externa; pontos interpolados dentro da faixa de condensação do R-410A; parâmetros de mistura HFO não conferidos | `src/data/saturacao.json`, `tools/gerar_tabelas.py` |
| ACH-16 | S3 | EQU | Equalização inteira por heurística: COP = 55% de Carnot, capacidade linear com o DT, limites “a confirmar” | `src/core/equalizacao.ts:41-88` |
| ACH-17 | S3 | DIA | Pesos, limiar de 0,4 e ajuste de ±0,3 sem calibração; não há dado de acerto | `diagnostico.ts:201-212`, `:255`; `contestacao.ts:16` |
| ACH-18 | S3 | SEL | A margem do compressor tem duas versões que só se conciliam com uma decisão registrada; o filtro de candidatos ignora a margem | `selecao/index.ts:64`, `:150` |
| ACH-19 | S3 | SIM/DIA | O limiar de hunting é 70% no simulador e 50% na F-001 | `DiagnosticToCircuitMapper.ts:22` |
| ACH-20 | S3 | IA | A IA não consulta a BCCT, e as respostas dela não são avaliadas | `netlify/ia/debate.ts` |
| ACH-21 | S3 | MET | O ar do condensador pode vir da previsão do tempo e entra no CTOA com o mesmo peso de uma medição | `src/core/debate.ts`, `src/ui/comoMedir.ts` |
| ACH-22 | S4 | CTE | Ventiladores a 73,1 W/kW marcados “preliminar”, sem fonte | `cargaTermica/fechamento.ts:12` |
| ACH-23 | S4 | Governança | Deriva da documentação: o INDEX dá como “previstos” módulos que já estão na `main`; F-002 numerada três vezes | `docs/teoria/INDEX.md` |
| ACH-24 | S4 | FLU | GWP pelo AR4 sem que a versão apareça na tela | `src/data/fluidos-info.json`, `tools/gerar_info_fluidos.py` |
| ACH-25 | S4 | VAC | Meta de 500 mícrons e leitura do decaimento sem critério numérico nem fonte na `main` | `src/core/avisosGravacao.ts:43`, `:165-168` |
| ACH-26 | S4 | Fontes | A fonte [T] (PDF de 30 páginas) não tem autoria, edição nem data registradas, e muitas regras dependem dela | `docs/teoria/fontes.md` |
| ACH-27 | S3 | DIA/IA | A pontuação heurística do diagnóstico aparece como porcentagem, na tela e no contexto enviado à IA, como se fosse probabilidade *(registrado na etapa L e corrigido na apresentação em 2026-12-23)* | `ResultadoDiagnostico.tsx:137`, `Contestar.tsx:72`, `debate.ts:79` |

### 4.3 Detalhe dos achados

#### ACH-01 · O indicador “pressão de baixa” vem do DTD e inverte o sinal na falha “carga térmica alta” (S2)

- **Onde:** `src/core/diagnostico.ts:134-136` (substituto) e `:183-184` (padrão da falha `carga_termica`).
- **O que o código faz:** o app não classifica a pressão de baixa diretamente. Usa o DTD (retorno − evaporação): DTD alto → `pBaixa = baixo`; DTD baixo → `pBaixa = alto`. A falha `carga_termica` espera `pBaixa = alto`.
- **Física:** com carga térmica maior (ar de retorno mais quente e úmido), o evaporador troca mais calor. A evaporação sobe, mas sobe **menos** que o ar de retorno, porque Q ≈ UA·(T_ar − T_evap) aumenta. Então a pressão de baixa **absoluta** sobe e o **DTD também sobe**. Pelo substituto, um DTD alto vira `pBaixa = baixo`, o contrário do padrão esperado. A falha perde pontos justamente quando está presente.
- **Conferência:** por coerência (física qualitativa). Nas outras falhas com `pBaixa = A` (`vet_aberta`, `compressor`) o sentido do substituto está certo: nelas a evaporação sobe e o DTD cai.
- **Impacto:** “carga térmica alta” tende a sair da lista ou a ficar atrás de outras falhas. O código já marca a regra como “(Regra a confirmar.)”.
- **Recomendação:** separar dois indicadores, a evaporação **absoluta** em relação ao perfil (T_evap contra a faixa de T de evaporação da aplicação) e o DTD, e reescrever os padrões da matriz com os dois. A curto prazo, mudar o padrão de `carga_termica` para `pBaixa: NA` só depois de uma ficha. Pesquisa: **PQ-03**.

#### ACH-02 · Dois motores de diagnóstico com lógicas diferentes (S2)

- **Onde:** a matriz ponderada (`diagnostico.ts:195-255`) e a árvore de regras do simulador (`DiagnosticToCircuitMapper.ts:56-97`).
- **O que acontece:** a árvore testa nesta ordem:
  1. SA < 3 K → retorno de líquido;
  2. ventilador do condensador parado → condensador sujo;
  3. `pAlta = alto` → **condensador sujo**;
  4. SA alto em capilar → falta de gás;
  5. SA alto e SR baixo → falta de gás;
  6. SA alto e SR alto → filtro (se ΔT > 2 K) ou orifício restrito;
  7. carga do orifício < 70% → hunting.

  Um caso típico de **excesso de fluido** (CTOA alto e SR alto) cai na regra 3 e é desenhado como condensador sujo. Na matriz, o mesmo caso dá “excesso” ou “GNC”. **Não condensáveis** e **compressor ineficiente** não têm cenário no simulador.
- **Impacto:** o técnico pode ver duas causas diferentes para as mesmas leituras, em telas diferentes. Isso mina a confiança e pode reforçar a hipótese errada.
- **Recomendação:** o simulador deve **receber** a hipótese da matriz (ou da futura versão dela) e só escolher o cenário visual correspondente, sem decidir sozinho. Se ficar como está, a tela precisa dizer que é uma ilustração, não um diagnóstico. Pesquisa: **PQ-05**.

#### ACH-03 · Faixas mais estreitas que a incerteza das medições (S2)

- **Onde:** as faixas de `perfis.ts:41-85` e a classificação nítida (sem zona de transição) em `diagnostico.ts`.
- **Evidência:**
  - A F-002 metrologia (PR #33) calcula que um manômetro classe 1,0 (EN 837-1) dá até ±1,4 K na saturação do R-410A em escala de 500 psi e ±1,8 K no R-600a.
  - Uma pinça de temperatura tem ±0,5 a 1 K, e o contato do sensor com o tubo acrescenta erro sistemático.
  - Somando em quadratura, o SA e o SR ficam com incerteza de ±1,2 a ±2 K.
  - Comparação com as faixas: SA do evaporador em `ref_baixa` e `camara_congelados` é **1 a 3 K** (largura 2 K); SR das câmaras é **0 a 3 K**; SR do ar-condicionado é 3 a 8 K.
- **Impacto:** perto dos limites, a classificação baixo/normal/alto é decidida por ruído do instrumento, e a ordem das falhas pode trocar entre duas medições da mesma máquina.
- **Recomendação:** propagar a incerteza a partir da classe ou exatidão do instrumento e da escala; classificar com zona limítrofe (proposta E5 do PR #33) ou com pertinência gradual (lógica difusa); mostrar o ± ao lado de cada índice. Pesquisa: **PQ-01**.

#### ACH-04 · Misturas com glide: DTD pelo orvalho e CTOA pela média (S2)

- **Onde:** `diagnostico.ts:73-89`: `tEvap` é o orvalho na pressão de baixa; o CTOA usa a média entre bolha e orvalho na alta.
- **Conta (numérica, com `src/data/saturacao.json`):** glide na evaporação (orvalho a 0 °C) e na condensação (bolha a 45 °C):

  | Fluido | Glide na evaporação (K) | Glide na condensação (K) |
  |---|---|---|
  | R-407C | 6,27 | 4,68 |
  | R-448A | 6,09 | 4,77 |
  | R-449A | 5,66 | 4,47 |
  | R-407A / R-407F | 5,65 / 5,64 | 4,10 / 4,13 |
  | R-427A | 5,96 | 4,31 |
  | R-452A | 4,20 | 3,42 |
  | R-422D | 3,82 | 2,31 |
  | R-454C | 8,28 | 7,04 |
  | R-455A | 12,92 | 9,91 |
  | R-454B | 1,46 | 1,43 |
  | R-404A | 0,51 | 0,31 |
  | R-410A | 0,10 | 0,12 |

- **Análise:**
  - O orvalho é a **maior** temperatura de saturação dentro do evaporador; a entrada fica abaixo dela. A temperatura média do fluido no evaporador é, então, menor que o orvalho. O DTD pelo orvalho sai **menor** que o DTD pela temperatura média, por algo entre 0 e metade do glide. Num R-407C, por exemplo, a diferença chega a cerca de 3 K.
  - As faixas de DTD (`perfis.ts`) vêm de equipamentos com fluido de glide quase zero. Com R-407C, R-448A ou R-449A, um sistema normal tende a aparecer com DTD **baixo**, o que vira `pBaixa = alto` (ver ACH-01).
  - **Erro de sentido na documentação:** a ficha F-002 metrologia (PR #33, item D-3) e a proposta F6 dizem “pelo orvalho, o DTD sai até ~glide/2 **maior**”. Pela análise acima o sentido é o contrário (sai **menor**). Corrigir antes de decidir o item.
  - O CTOA pela média fica cerca de glide/2 **maior** que pelo ponto de bolha. Isso pode disparar o alerta de CTOA > 19 K (`diagnostico.ts:232`) à toa (proposta F1 do PR #33).
  - Fabricantes e normas não usam a mesma convenção para misturas: ponto de orvalho ou ponto médio (*mid-point*). O EN 12900 e o AHRI 540 diferem entre si nisso, e alguns fabricantes publicam as duas. A convenção do app precisa casar com a da faixa e com a do catálogo do compressor.
- **Recomendação:** decidir por ficha uma convenção única e explícita:
  - DTD pela temperatura média ou pela de entrada do evaporador, com faixas próprias;
  - CTOA pelo ponto de bolha (ou pela média), com faixa conferida para fluidos de glide alto;
  - incluir no teste V-09 (PR #33) a conferência por fluido zeotrópico.

  Pesquisa: **PQ-02**.

#### ACH-05 · Compressor escolhido pela capacidade de catálogo na condição ASHRAE (S2)

- **Onde:** `src/core/selecao/index.ts:146-152`. Filtra `c.capacidade_W / 1000 / q >= 1`, em que `capacidade_W` é a capacidade de catálogo na condição de classificação (`compressores.json`: LBP −23,3/54,4 °C, MBP −6,7/48,9 °C, HBP +7,2/54,4 °C). A memória de cálculo diz “capacidade no ponto (T_evap, T_cond)”, mas o filtro não corrige para o ponto.
- **Física:** a capacidade de um compressor varia muito com a evaporação e a condensação. Em ordem de grandeza, cai cerca de 3 a 6% por kelvin de evaporação a menos e 1 a 2% por kelvin de condensação a mais (valores a confirmar por modelo; ver PQ-06). Um projeto MBP a −10/40 °C contra a classificação −6,7/48,9 °C muda a capacidade em dezenas de por cento. Além disso, a condição ASHRAE fixa o gás de retorno e o líquido a 32,2 °C (90 °F), o que o catálogo não registra.
- **Impacto:** pode subdimensionar ou superdimensionar o compressor. O texto mostra a condição do catálogo, o que atenua o problema, mas a lista de candidatos é apresentada como se servisse.
- **Recomendação:** usar os polinômios de 10 coeficientes do AHRI 540 / EN 12900 por modelo, com as correções de superaquecimento e sub-resfriamento. Até lá, rotular os candidatos como “capacidade na condição de catálogo, não no seu ponto”. Pesquisa: **PQ-06**.

#### ACH-06 · Fatores THR implicam 69 a 83% do COP de Carnot (S2)

- **Onde:** `selecao/index.ts:47`: de 1,47 (−34,4 °C) a 1,14 (+10 °C), com condensação a 43 °C, “compressor resfriado pela sucção”.
- **Conta (numérica):** com THR = Q·(1 + 1/COP), temos COP = 1/(f − 1).
  - A −34,4 °C: COP = 2,13, contra Carnot de 3,08 → **69%**.
  - A +10 °C: COP = 7,14, contra Carnot de 8,58 → **83%**.

  Um compressor hermético real fica tipicamente entre 40 e 60% de Carnot nessa faixa.
- **Já registrado:** a mesma conta está na pendência 10 (F-007 P3) de [`pendencias.md`](../teoria/pendencias.md). Esta auditoria confirma o número e propõe a hipótese abaixo.
- **Hipótese:** os valores parecem da tabela de **compressor aberto** (o calor do motor sai para o ambiente), ou de outra condensação, e não da de compressor resfriado pela sucção. Num hermético resfriado pela sucção quase todo o calor do motor vai para o fluido, e o fator é maior.
- **Mitigação já no código:** o aviso `thr_fator` (“a conferir, pode subdimensionar”), o THR pela potência elétrica quando informada (`:160-166`) e o aviso de condensação diferente de 43 °C.
- **Impacto:** condensador subdimensionado quando o técnico não informa a potência elétrica.
- **Recomendação:** obter a tabela original (Heatcraft/Bohn, “Heat Rejection Factors”, para compressores abertos e resfriados pela sucção) e conferir. Pesquisa: **PQ-07**.

#### ACH-07 · Derating ambiente de unidade condensadora aplicado a um condensador (S3)

- **Onde:** `selecao/index.ts:26` (27 °C = 1,0; 32 °C = 0,932; 38 °C = 0,85; 43 °C = 0,775, “referência R-404A”) e `:168`: capacidade de catálogo = THR·f_alt/f_amb.
- **Análise:** um condensador remoto é classificado por TD (T_cond − T_ar): para um mesmo TD, a capacidade quase não depende da temperatura do ar. O fator do ar externo pertence à **unidade condensadora** (compressor + condensador), em que subir o ar sobe a condensação e derruba a capacidade do compressor. Aplicá-lo ao THR mistura os dois conceitos.
- **Recomendação:** dimensionar o condensador por THR/TD de catálogo, com correção de altitude, e usar o fator ambiente só ao selecionar unidade condensadora. Pesquisa: **PQ-07**.

#### ACH-08 · A temperatura da adega tem quatro definições (S3)

| Local | Valor |
|---|---|
| `perfis.ts:82` (diagnóstico) | `tAmbiente: [12, 14]` |
| `cargaTermica/degelo.ts:24` (perfil de câmara) | “Adega (+10 a +18 °C)” |
| `adega/microclima.ts:13` (guarda) | 12–14 °C, padrão 13 °C, UR 60–65% |
| `controladores/gerador/regras.ts:47-49` | setpoint 14 °C, faixa 10–18 °C; o texto diz “entre 12 e 16 °C” |

- **Impacto:** um técnico que configura o controlador pelo gerador (até 18 °C) e diagnostica pelo perfil (12–14 °C) recebe sinais contraditórios.
- **Recomendação:** uma única fonte (o microclima da F-007) importada pelos outros módulos, com a diferença explícita entre adega de **guarda** e de **serviço**. Pesquisa: **PQ-12**.

#### ACH-09 · Faixas de DTD e CTOA sem fonte ou conflitantes (S3)

- As faixas do ar-condicionado são conversões exatas de práticas dos EUA em °F:
  - DTD 16,6–22,2 K = 30–40 °F;
  - CTOA 8,3–16,7 K = 15–30 °F;
  - ΔT do ar 9,4–11,7 K = 17–21 °F.

  São coerentes com a literatura americana da era SEER 10–13. Não foram conferidas para equipamentos brasileiros atuais (Inmetro/IDRS), inverter ou serpentinas de microcanal, que trabalham com CTOA menor.
- O DTD de congelados é **3,9–7,3 K** em `perfis.ts:78`, contra **6–8 K** na F-007 (pendência P2).
- O DTD da adega, 8–11 K (`perfis.ts:84`), não tem fonte (pendência D4 no PR #33). A F-007 recomenda evaporador classe 3, com DT de 7–9 K (`selecao/index.ts`), o que não fecha com 8–11 K.
- **Recomendação:** ficha de faixas por aplicação com fonte primária e intervalo de confiança. Pesquisa: **PQ-04**.

#### ACH-10 · Ida e volta manométrica inconsistente (S3)

- **Onde:** `unidades.ts:28` (`manometricaParaAbsoluta`, usa a atmosfera da altitude) e `:33` (`absolutaParaManometrica`, usa 101,325 kPa).
- **Conta (numérica):** a 850 m a atmosfera ISA é 91,52 kPa. A ida e volta erra 9,8 kPa (≈ 0,1 bar ≈ 1,4 psi). No R-134a perto de 0 °C isso dá cerca de 0,9 K; é o mesmo exemplo do [T] reproduzido nos testes.
- **Uso:** hoje só o próprio `unidades.ts` a usa. Fica como risco latente: quem usar essa função para mostrar “a pressão manométrica esperada” no campo erra em altitude.
- **Recomendação:** acrescentar o parâmetro de altitude (com ficha e teste) ou renomear a função para deixar explícito “ao nível do mar”.

#### ACH-11 · Corrente relativa à RLA sem a condição de operação (S3)

- **Onde:** `diagnostico.ts:139`: abaixo de 0,6 = baixo, acima de 1,0 = alto.
- **Análise:** a RLA (ou a corrente nominal da placa) não é a corrente na condição de operação. A corrente segue a potência, que depende da evaporação, da condensação e da tensão. Num dia frio, a corrente normal pode ficar abaixo de 60%. Além disso, a RLA da norma UL 984 é derivada da corrente máxima de operação contínua (MCC/1,56), não da condição de classificação.
- **Recomendação:** corrente esperada pelo polinômio de corrente do AHRI 540 (proposta E9 do PR #33); enquanto isso, peso menor para esse indicador. Pesquisa: **PQ-06**, **PQ-08**.

#### ACH-12 · SA alvo da Carrier sem conferir o domínio (S3)

- **Onde:** `diagnostico.ts:56-66` e `:117`.
- **Conferência numérica:** (3·TBU − TBS − 8,89)/2 em °C é a conversão **exata** de (3·WB − 80 − ODB)/2 em °F. Ver a seção 6.
- **Problemas:**
  - A fórmula é um ajuste linear da tabela de carga por superaquecimento para orifício fixo. A tabela original cobre TBU interno de cerca de 50–76 °F (10–24 °C) e TBS externo de cerca de 55–115 °F (13–46 °C); fora disso o app extrapola sem aviso.
  - A tolerância de ±3 K (`:117`) não tem fonte (pendência D5).
  - O mínimo de 2,8 K (5 °F) segue a prática dos EUA.
- **Recomendação:** conferir o domínio e a tolerância com a tabela original (Carrier/ACCA, Service Facts) e avisar fora do domínio. Pesquisa: **PQ-09**.

#### ACH-13 · Adega: pessoas, solo e vidro (S3)

- **Pessoas** (`internas.ts:21-25`): 66/31, 72/45 e 75/70 W (sensível/latente) são os valores do ASHRAE Fundamentals (Cap. 18, calor de ocupantes) para um **ambiente a 24 °C**. A 13 °C o corpo perde mais calor sensível e menos latente, e o total tende a subir. A divisão errada mexe na relação de calor sensível (SHR) e na umidade da adega.
- **Solo** (`cargaAdega.ts:113`): a temperatura do solo é tomada como o **bulbo úmido externo** de projeto, com UR de 100%. É uma heurística pouco comum. Na prática a temperatura do solo a alguns metros é perto da média anual do ar, e a de laje sobre o solo depende do isolamento e da borda (ISO 13370; ASHRAE Fundamentals, Cap. 18). Isso pode mudar o sinal da carga do piso.
- **Vidro** (`vidros.ts`): os U de vidro (5,7 a 0,7 W/m²K) são do tipo EN 673, com Rse externo de 0,04 (vento). Quando os dois lados do vidro são ambientes internos, o U real é menor, e a conta de condensação fica conservadora (seguro, mas superdimensiona).
- Pesquisa: **PQ-12**, **PQ-13**.

#### ACH-14 · Carga de produto: catálogo, respiração e modelo de Siebel (S3)

- O catálogo `src/data/produtos.json` (15 produtos) está **todo “pendente”**: o cálculo de produto depende hoje de dado digitado pelo técnico.
- Respiração (`respiracao.ts`): só há dados a 0 °C, e o código usa sempre R_max. Pela pendência 12, a interpolação log-linear não tem dois pontos para trabalhar.
- **Siebel** (`produto.ts:17-25`): c₁ = 0,837 + 3,349·X_w, c₂ = 0,84 + 1,26·X_w, h_if = 334·X_w, t_f = −2 °C.
  - É o modelo mais simples do ASHRAE Refrigeration, Cap. 19. Ignora a fração de água não congelada abaixo do ponto inicial de congelamento: o calor latente sai aos poucos entre −1 e −10 °C, não de uma vez em t_f.
  - Para carnes e pescados, os modelos de Chen e de Choi-Okos (no mesmo capítulo) ficam mais perto das entalpias medidas.
- **Sorvete**: h_if = 109 kJ/kg (pendência) é bem menor que 334·X_w (X_w ≈ 0,6 dá cerca de 200 kJ/kg). Hipótese: o valor já considera que o sorvete sai parcialmente congelado da produtora (cerca de 50% da água congelada; Goff & Hartel, *Ice Cream*). Precisa de fonte.
- Pesquisa: **PQ-10**, **PQ-11**.

#### ACH-15 · Dados de saturação: cobertura da validação externa (S3)

- **Pontos estimados:** `saturacao.json` marca como “estimados” os pontos que o CoolProp não resolveu e que o gerador (`tools/gerar_tabelas.py`) preencheu por interpolação ln P × 1/T: são 53 pontos em 10 misturas. Entre eles:
  - R-410A de 42 a 45 °C, bem na faixa típica de condensação, e de 66 a 70 °C;
  - R-407F 49–59, R-507A 54–57 e 65–70, R-407C 55–59, R-454B 57/58/63/65, R-404A 68–70, R-448A 65/66/70, R-449A 65/66, R-452A 58/63/68–70, R-422D 70.
- **Precisão da interpolação:** em passos de 1 K, ela é muito boa (erro esperado bem abaixo de 0,05 K), mas os pontos deveriam ser conferidos com REFPROP.
- **Validação externa:** a tabela [T] (fixture `tabela_pdf_barg.json`, tolerância de 0,35 K) cobre 11 fluidos (R-22, R-134a, R-410A, R-32, R-404A, R-407C, R-454B, R-290, R-600a, R-717 e R-744) em 15 colunas, de −40 a 60 °C. Ficam **sem validação externa** 15 fluidos: R-12, R-502, R-507A, R-513A, R-448A, R-449A, R-452A, R-454C, R-455A, R-407A, R-407F, R-422D, R-427A, R-1234yf e R-1234ze(E).
- **Misturas HFO:** em misturas HFO novas (R-454B/C, R-455A, R-448A/449A, R-452A, R-513A), o CoolProp pode usar parâmetros de interação binária estimados. A F-002 metrologia registra glide de 1,29 K para o R-454B na fonte do bloco, contra 1,47 K no app.
- **R-744:** tabelado só até 30 °C (ponto crítico a 30,98 °C), sem modelo transcrítico.
- Pesquisa: **PQ-14**.

#### ACH-16 · Equalização por heurística (S3)

- **Onde:** `equalizacao.ts:41-53` (LIMITES) e `:86-88` (COP).
- **O que o módulo assume:**
  - COP = 0,55 × Carnot, limitado a 1,2–6;
  - capacidade dos trocadores linear com o DT;
  - relações de capacidade de 0,85–1,3 (evaporador), 0,95–1,5 (condensador) e 1,0–2,0 (expansão);
  - ΔP mínimo de 350 kPa na válvula;
  - razão de compressão: atenção acima de 8, crítico acima de 10.
- **Análise:**
  - O próprio código marca os limites como “regras práticas de campo, a confirmar”.
  - A razão de compressão admissível depende do tipo de compressor e do envelope do fabricante: scroll e alternativo de um estágio têm limites diferentes, e o envelope é dado por (T_evap, T_cond), não por razão.
  - A capacidade linear com o DT ignora a mudança do coeficiente de troca com a umidade (serpentina molhada) e com o regime.
  - O ΔP mínimo da válvula depende do orifício e do fabricante: a capacidade da VET é tabelada por ΔP.
- Pesquisa: **PQ-15**.

#### ACH-17 · Diagnóstico sem calibração (S3)

- **Onde:**
  - pesos de 2 (indicador anormal) e 1 (normal) e bônus de +3 para filtro com ΔT > 2 K (`diagnostico.ts:201-212`);
  - limiar de 0,4 e as 3 primeiras (`:255`);
  - ajuste de ±0,3 da contestação (`contestacao.ts:16`).
- **Análise:**
  - Não há probabilidade a priori: falta de fluido é muito mais comum que compressor ineficiente.
  - Não há verossimilhança medida nem matriz de confusão.
  - O app não registra a causa real do atendimento (proposta E1 do PR #33), então não há como calibrar.
  - Os testes são casos sintéticos escritos para o motor passar, não casos de campo.
- **Recomendação:** ver o [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), seção 5 (validação do diagnóstico), e as propostas E1–E3 do PR #33. Pesquisa: **PQ-05**.

#### ACH-18 · Margem do compressor (S3)

- **Onde:** `selecao/index.ts:64`: [1,05; 1,30], adega [1,05; 1,15].
- **Problema:** a F-007 registra a recomendação de que o compressor trabalhe “a 70–85%”. Lido como fração de capacidade, isso dá uma margem de 1,18 a 1,43, que não fecha com 1,05–1,30.
- **Leitura alternativa (pendência 15):** os 70–85% seriam **tempo de funcionamento**, já embutido no t_op de 16–20 h, e 1,05–1,30 seria a margem de capacidade. Se for isso, não há contradição, mas aplicar as duas coisas como margem empilharia o sobredimensionamento. A decisão precisa ser registrada na ficha.
- Além disso, o filtro de candidatos (`:150`) usa razão ≥ 1, não ≥ margem mínima, e não limita pela margem máxima.
- Pesquisa: **PQ-07**.

#### ACH-19 · Limiar de hunting (S3)

- **Valores:** o simulador usa carga do orifício < 70% (`DiagnosticToCircuitMapper.ts:22`); a F-001 diz que a oscilação aparece abaixo de 50%, com faixa recomendada de 70 a 100%.
- **Análise:** o 70% do simulador é o limite **recomendado**, não o de instabilidade. Os fabricantes (Danfoss, Sporlan) tratam a estabilidade da VET por capacidade mínima relativa, que depende do tipo de válvula (com ou sem porta balanceada) e do ΔP.
- Pesquisa: **PQ-15**.

#### ACH-20 · A IA não consulta a BCCT (S3)

- **Onde:** `netlify/ia/debate.ts` (instruções e esquema) e `src/core/debate.ts` (contexto).
- **Análise:** a IA recebe as leituras e as hipóteses e debate em tom de colega, com regras de segurança. Ela não recebe os itens da BCCT nem as fontes, e não é obrigada a citar. Pode afirmar números que não estão na base (ou que a contradizem), e não há conjunto de avaliação para medir isso. A regra “a IA não muda os cálculos” protege o motor, mas não protege o que o técnico lê.
- **Recomendação:** recuperação de trechos da BCCT por ID, citação obrigatória e um conjunto de perguntas de teste com respostas de referência. Ver o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), seção 7.

#### ACH-21 · Ar do condensador pela previsão do tempo (S3)

- Quando o técnico não mede o ar que entra no condensador, o app pode usar a previsão do tempo (`src/core/debate.ts`; `comoMedir.ts`).
- O ar junto ao condensador costuma estar vários kelvin acima da temperatura meteorológica (telhado, sol, recirculação). O próprio `comoMedir.ts` aponta recirculação com 2–3 K de diferença.
- O CTOA calculado assim entra com o mesmo peso. Proposta E4 do PR #33: peso menor e rótulo “estimado”.

#### ACH-22 · Ventiladores do evaporador a 73,1 W/kW (S4)

- `fechamento.ts:12` (0,0731) e a ficha F-002 (“preliminar”).
- Não há fonte registrada. A potência dos ventiladores varia muito com o tipo de motor (PSC, de polos sombreados, EC) e a pressão estática.
- Pesquisa: **PQ-11**.

#### ACH-23 · Deriva da documentação (S4)

- `docs/teoria/INDEX.md` lista como “módulos novos previstos” os arquivos `psicrometria.ts`, `infiltracao.ts`, `adega/microclima.ts`, `garrafas.ts` e `selecao/*.ts`. **Todos já estão na `main`**; a seleção ficou em um único `selecao/index.ts`.
- Há três fichas F-002: Bloco 1 no PR #33, Bloco 4 no PR #37 e Bloco 5 na `main`. A renumeração proposta no INDEX ainda não foi feita.
- As fixtures de psicrometria e Gosney-Olama já estão na `main`, mas a especificação (`01-clima-envoltoria-infiltracao.md`) só existe no PR #37. Os testes citam um documento que não está na `main`.
- O README da teoria dá a F-007 como “Analisada”, mas o código dela (`adega/*`, `selecao/index.ts`) está na `main` e já tem tela (seção 13 de `regras-em-uso.md`). Pela regra de ouro, a situação deveria ser “Aplicada” e ter a data de aprovação do Júlio. Se a aprovação não foi registrada, falta registrá-la.
- `docs/teoria/fontes.md` marca como “Planejado” as fontes HC, THR, R404, NBR 15220-2 e SOM, que **já são usadas** por `selecao/index.ts`, `transmissao.ts` e `vinhos.ts`. A linha da ASHRAE diz “via base do Bloco 5”, ou seja, os valores chegaram por transcrição, sem consulta direta ao Handbook. Isso deve aparecer na fundamentação de cada item (ver o [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 4).

#### ACH-24 · Versão do GWP (S4)

- O GWP vem do CoolProp pelo AR4 (IPCC 2007), e o das misturas é ponderado pela fração mássica.
- Conferência por referência: R-410A 2088, R-32 675, R-404A 3922, R-454B 466, R-448A 1387, R-449A 1397 e R-513A 631 batem com o AR4.
- O AR4 é a base do Protocolo de Montreal / Emenda de Kigali e da regulação brasileira, mas o AR5 e o AR6 dão valores diferentes: o R-32 tem 677 no AR5 e 771 no AR6. A tela deveria dizer “GWP (AR4, 100 anos)”.

#### ACH-25 · Vácuo (S4)

- `avisosGravacao.ts:43` (meta de 500 µ) e `:165-168`: “subiu mais de 20% e ≥ 100 µ” e “abaixo da meta → teste de decaimento de 10 min”.
- O critério de aprovação do decaimento só existe no PR #52: limite de 1.000 µ em 10 min; patamar quando o ritmo final fica abaixo de 35% do inicial.
- Não há fonte registrada. Há práticas publicadas por fabricantes (por exemplo Copeland/Emerson, Danfoss e as instruções dos fabricantes de ar-condicionado) e normas de instalação (ABNT NBR 16655; parte a confirmar). Pesquisa: **PQ-16**.

#### ACH-26 · Origem da fonte [T] (S4)

- Muitas regras do diagnóstico têm [T] como fonte: o PDF “Termodinâmica e Diagnóstico em Refrigeração”, de 30 páginas.
- Não há registro de autor, edição, data ou das fontes que o próprio PDF usou.
- Os números conferidos ([T] contra o CoolProp e contra os catálogos na F-001) mostram uma fonte **boa em termodinâmica**, mas com erros em dados de fabricante: a condição nominal Danfoss aparece como +4/+38 °C em vez de +5/+32 °C, e as capacidades de orifício estavam erradas.
- **Recomendação:** tratar [T] como fonte secundária. Cada regra que depende só dela fica com fundamentação F2 (ver o [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md)) até achar a fonte primária.

#### ACH-27 · Pontuação heurística exibida como porcentagem (S3)

*Acrescentado em 2026-12-23, depois da auditoria inicial.* Origem: o alerta AL-03 do Observatório, na etapa L ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5). O Júlio decidiu registrá-lo como achado. O código já era assim no commit auditado (`93b4f69`), e a auditoria inicial não o apontou.

- **Onde:**
  - `src/ui/ResultadoDiagnostico.tsx:137`: cada falha sugerida mostra a pontuação multiplicada por 100, com “%”;
  - `src/ui/Contestar.tsx:72`: a posição da falha na lista vem com a pontuação em “%”, e o texto “nota abaixo de 40%” escreve o limiar de 0,4 como porcentagem;
  - `src/core/debate.ts:79`: o contexto enviado à IA (IA-003) lista as falhas com a pontuação em “%”.
- **Análise:**
  - A pontuação (DIA-008) é Σ(±w)/Σw, com pesos sem calibração (ACH-17), e a contestação (DIA-011) a ajusta em ±0,3. Cada falha é pontuada em separado, e não há taxa de acerto medida. A pontuação é heurística, não probabilidade.
  - Com o sinal de porcentagem, o técnico e a IA tendem a ler “70%” como “70% de chance”. O [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5 (revisão 2), diz que, enquanto a calibração não for medida, a pontuação não pode ser apresentada como probabilidade. O [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.4, trata isso como erro (AL-03).
  - **Por que S3:** o cálculo e a ordem das falhas não mudam. O que muda é a leitura do resultado, em todo diagnóstico. Por isso o achado fica acima de S4, que é rótulo.
- **Recomendação (não implementada):**
  - Até existir a calibração da PQ-05, mostrar a pontuação sem o sinal de porcentagem e com o nome de pontuação heurística. Isso vale para a tela, para o texto do limiar e para o contexto enviado à IA.
  - Acrescentar um teste que impeça o “%” de voltar.
  - A correção mexe na interface e no contexto da IA: pela regra de ouro, só com aprovação do Júlio.
  - Pesquisa: **PQ-05**.
- **Situação (2026-12-23): apresentação corrigida, com aprovação do Júlio.** Detalhes no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.10.
  - O domínio foi conferido antes de escolher a forma: 64 valores distintos de −1 a +1, com os dois extremos atingidos.
  - O que mudou:
    - a tela, a folha Contestar e o contexto da IA mostram “índice 0,72” (duas casas, sinal de menos nos negativos);
    - a barra passou a ser divergente sobre [−1, +1], com o zero no meio;
    - a tela e a folha Contestar explicam o que o número é e o que não é;
    - as instruções da IA proíbem tratar o índice como probabilidade, porcentagem, chance, taxa de acerto ou confiança.
  - O motor não mudou: cálculos, pesos, limiar de 0,4, ajuste de ±0,3 e ordem das hipóteses são os mesmos. A impressão digital das saídas do motor, sobre 221.078 hipóteses e 1.566 contestações, é igual à do commit `64f27f2`.
  - A lista de exceções do AL-03 passou a valer por linha exata, e não mais pelo arquivo inteiro. Hoje ela está vazia.
  - A **calibração continua sem fazer**: ela é a PQ-05. O índice segue heurístico, sem validade estatística demonstrada. O ACH-17 continua aberto.

---

## 5. Pontos fortes verificados

| Item | Conferência | Resultado |
|---|---|---|
| Pressão de vapor d’água (Hyland-Wexler, água e gelo) | Por referência (coeficientes do ASHRAE Fundamentals, Cap. 1, eq. 5 e 6) | Coeficientes corretos |
| W pelo bulbo úmido (eq. 33 e 35, acima e abaixo de 0 °C) | Por referência | Corretas |
| Estados psicrométricos (9 internos e 8 cidades) | Numérico, no repositório: implementação de referência independente em Python, nas fixtures | Batem dentro da tolerância (W 0,05 g/kg, h 0,4 kJ/kg, ρ 0,002) |
| Gosney-Olama, F_m e D_f | Numérico (fixture: q aberta de 140,37 kW contra 140,43 kW informados, −0,04%) e por referência (ASHRAE Refrigeration, Cap. 24) | Corretos |
| Pessoas em câmara, 272 − 6·t | Por referência (ASHRAE Refrigeration, Cap. 24) | Correto |
| Motores: 1246, 1084 e 865 W/HP | Por referência: 4250, 3700 e 2950 Btu/h·hp, casos A/B/C do ASHRAE | Corretos |
| Siebel: c₁, c₂, h_if | Por referência (ASHRAE Refrigeration, Cap. 19) | Corretos (c₂ arredondado de 0,837 + 1,256·X_w) |
| Respiração: 0,0864 kJ/dia por mW | Numérico (1 mW × 86.400 s = 86,4 J) | Correto |
| Resistências superficiais (0,13/0,04; 0,17; 0,10) | Por referência (NBR 15220-2) | Corretas |
| Acréscimo solar (claro 3/2/3/5, médio 4/3/4/9, escuro 5/3/5/11 K), com N e S trocados para o hemisfério sul | Por referência (ASHRAE Refrigeration, Cap. 24, Tab. 1, em K) | Corretos |
| SA alvo em °C | Numérico | Conversão exata (seção 6) |
| Atmosfera ISA e conversões de pressão | Numérico | Corretas |
| h_ext do vidro, 7,7 W/m²K = 1/0,13 | Numérico | Coerente com a NBR 15220-2 |
| Garrafa de 750 mL: C = 3,27 kJ/K | Numérico (0,75 kg × 3,80 + 0,5 kg × 0,84 ≈ 3,27) | Coerente |
| Mícron → Pa (0,1333224) | Numérico (1 Torr = 133,3224 Pa) | Correto |
| Condições de classificação ASHRAE dos compressores | Por referência (LBP −10/130 °F, MBP 20/120 °F, HBP 45/130 °F) | Corretas |
| GWP (AR4) e composições (ASHRAE 34) | Por referência | Corretos |
| Teste de pressão estática pelo ponto de bolha, 1,7 K (3 °F) | Por referência (prática de campo dos EUA para GNC) | Método correto; o limiar é de campo |
| Regra dos enrolamentos monofásicos (`sintomas.ts:172`): a maior leitura é a soma das outras duas | Por coerência (circuito em série) | Correta |
| Rastreabilidade | Por coerência | Fichas, travas T1–T15, memória de cálculo nas telas e testes com valor de referência |

---

## 6. Conferências numéricas feitas nesta auditoria

| # | Conta | Entradas | Resultado |
|---|---|---|---|
| N1 | SA alvo em °C × conversão da fórmula em °F | (TBU, TBS) = (19, 30), (21, 24), (16, 32) | 9,056 / 15,056 / 3,556 K pelas duas, iguais até a 3ª casa |
| N2 | COP implícito nos fatores THR × Carnot (condensação a 43 °C) | f = 1,47 a −34,4 °C; f = 1,14 a +10 °C | 2,13 contra 3,08 (69%); 7,14 contra 8,58 (83%) |
| N3 | Atmosfera ISA | 0, 785, 850, 1.061, 2.134 m | 101,33 / 92,24 / 91,52 / 89,21 / 78,18 kPa |
| N4 | Glide por mistura, pela tabela do app | Orvalho a 0 °C e bolha a 45 °C | Tabela no ACH-04 (R-455A: 12,9 K na evaporação) |
| N5 | Respiração | 1 mW/kg × 1 dia | 0,0864 kJ/kg·dia |
| N6 | Garrafa de 750 mL | Vinho a 3,80 kJ/kg·K e vidro a 0,84 kJ/kg·K | ≈ 3,27 kJ/K |
| N7 | Erro da ida e volta manométrica | 850 m | 9,8 kPa |
| N8 | Suíte de testes | `npx vitest run` | 70 arquivos, 838 testes passando |

---

## 7. Estado da governança do conhecimento

| Aspecto | Situação | Comentário |
|---|---|---|
| Regra de ouro (aprovação + ficha + teste) | Existe e é seguida no código novo | Boa prática; manter |
| Fichas | F-001, F-002 e F-007 na `main`; F-002 (×2), F-003 e F-004 nos PRs | Numeração a corrigir (ACH-23) |
| Fontes | `fontes.md` com códigos curtos | Faltam edição, página, ano e grau de confiança por fonte (ver o [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md)) |
| Regras em uso | `regras-em-uso.md`, completo e atualizado até o Bloco 6 | É o melhor ponto de partida para o inventário |
| Pendências | `pendencias.md`, 19 itens | Boa; falta prioridade e ligação com as perguntas de pesquisa |
| Rastreio de código → fonte | Por comentário no código e citação de ficha | Não há registro legível por máquina: ver o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) |
| Dados de catálogo | Campo `conferido` nos compressores (0/42) e `situacao` nos controladores (11/19) | Bom modelo; estender para produtos e fluidos |
| Validação de campo | Inexistente | Maior lacuna de método (LAC-02) |

---

## 8. Recomendações prioritárias

1. **Registrar a causa real de cada atendimento** (E1 do PR #33). Sem isso nenhuma heurística do diagnóstico pode ser calibrada (ACH-17).
2. **Separar evaporação absoluta e DTD** na matriz e corrigir o padrão de `carga_termica` (ACH-01).
3. **Decidir a convenção para misturas**, com o sentido do erro do DTD corrigido na ficha (ACH-04).
4. **Tratar a incerteza**: ± por índice e zona limítrofe (ACH-03).
5. **Unificar o motor**: o simulador passa a ilustrar a hipótese da matriz (ACH-02).
6. **Polinômios AHRI 540 / EN 12900** para os compressores do catálogo, conferindo os 42 modelos (ACH-05, ACH-11).
7. **Conferir as tabelas THR e de derating** na fonte original (ACH-06, ACH-07).
8. **Fonte única para a adega** (ACH-08) e revisão das heurísticas de solo e pessoas (ACH-13).
9. **Conferir os 15 fluidos sem validação externa** com REFPROP ou tabelas de fabricante (ACH-15).
10. **Ligar a IA à BCCT**, com citação de IDs e um conjunto de avaliação (ACH-20).

A ordem de pesquisa correspondente está no [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md).

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): nota de aprovação como diagnóstico inicial; “Projeto 3 PhDs” retirado do cabeçalho; documentos 00 e 09 a 12 na lista de irmãos. Nenhum achado foi alterado |
| 1.2 | 2026-12-23 | ACH-27 acrescentado ao resumo (§4.2) e ao detalhe (§4.3), por decisão do Júlio sobre o alerta AL-03 do Observatório ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5). Os achados ACH-01 a ACH-26 não mudaram |
| 1.3 | 2026-12-23 | ACH-27: correção da apresentação aprovada e feita. Item “Situação” acrescentado ao detalhe. Saiu da recomendação a linha “Enquanto isso, o Observatório mostra as três linhas como erro de legado, e uma ocorrência nova faz o teste falhar.” O título no resumo agora diz que a apresentação foi corrigida. ACH-17 e PQ-05 continuam abertos |
