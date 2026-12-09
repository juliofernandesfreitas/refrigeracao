# BCCT-09 · Taxonomia científica enciclopédica

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1 da taxonomia · 2026-12-09

| Campo | Valor |
|---|---|
| Situação | Proposta para avaliação do Júlio e do ChatGPT |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §2 e §4 da diretriz |
| Código alterado | Nenhum |
| Usado por | [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) (cobertura por nó), [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) (frentes de pesquisa), [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) (organização dos registros e dos pacotes) |

---

## 0. O que é e o que não é

**É** o mapa de todo o conhecimento que a BCCT pretende abrigar, organizado como a ciência se organiza, e não como as telas do app se organizam. Cada disciplina é desdobrada em subdisciplinas e capítulos e, nos capítulos, nos conceitos, fenômenos, equações, modelos e aplicações que servem de âncora para a pesquisa.

**Não é** conteúdo validado. Um nome listado aqui (uma lei, uma correlação, um autor) indica **o que pesquisar e onde procurar**. Ele só vira conhecimento da base quando ganhar uma entrada com o perfil de profundidade do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11, com fonte primária conferida.

Esta taxonomia foi escrita por Claude Code a partir do conhecimento geral da área, sem consulta às fontes nesta etapa. Por isso:

- os autores, anos e nomes de modelos citados são **alvos de pesquisa**. Pela regra da diretriz, são “informação ainda não validada” até a conferência;
- quando houver dúvida sobre um nome, um ano ou uma norma, está escrito “a confirmar”;
- nenhum número de página ou de tabela foi citado.

A lista de disciplinas é um **ponto de partida, não um limite** (diretriz §4). Nenhuma disciplina, subdisciplina ou capítulo é considerado fechado: todo nó pode ganhar filhos novos a qualquer momento (seção 13).

---

## 1. Regras da taxonomia

### 1.1 Níveis

| Nível | Código | Exemplo |
|---|---|---|
| Grande área | I a VIII | III · Ciências térmicas e dos fluidos |
| Disciplina | `TX-nn` | `TX-14` Transferência de calor |
| Subdisciplina | `TX-nn.m` | `TX-14.6` Ebulição |
| Capítulo | `TX-nn.m.k` | `TX-14.6.3` Ebulição em escoamento *(código atribuído quando o capítulo ganhar a primeira entrada)* |
| Subcapítulo | `TX-nn.m.k.j` | sem limite de profundidade |
| Entidades | IDs próprios | Conceito, equação, modelo, propriedade, regra, caso de validação (tipos e prefixos no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4) |

Nesta versão, disciplinas e subdisciplinas têm código. Os capítulos aparecem como itens de lista e recebem código quando a primeira entrada for criada neles. Isso evita reservar milhares de códigos vazios.

### 1.2 Códigos estáveis

1. Um código `TX` nunca muda de significado nem é reaproveitado.
2. Nó novo entra **no fim** da numeração do pai. Não se renumera para “encaixar” em ordem alfabética ou lógica.
3. Nó movido de lugar ganha código novo. O antigo fica no registro como **apelido** (“movido para TX-…”), para que referências antigas continuem resolvendo.
4. Nó retirado continua no registro com a situação **Retirado**, a data e o motivo.

### 1.3 Poli-hierarquia

Cada entidade tem **um nó principal** e quantos **nós secundários** forem necessários. Exemplo: a equação de Clausius-Clapeyron tem nó principal `TX-07.5` (relações termodinâmicas) e nós secundários `TX-11.1`, `TX-16.2` e `TX-31.5`. A árvore serve para navegar e para medir cobertura. As outras ligações são relações tipadas no registro ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.3).

### 1.4 Dois eixos: ciência e aplicação

| Eixo | Pergunta | Códigos | Onde |
|---|---|---|---|
| **Científico** | Em que parte da ciência este conhecimento está? | `TX-nn.m` | Este documento |
| **De aplicação** | Que função do app usa este conhecimento? | Prefixos de domínio: `TER`, `CIC`, `DIA`, `CTE`… | [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md), §1.1 |

Os eixos são independentes. Um item aplicado (por exemplo `CTE-009`, Gosney-Olama) tem um nó `TX` principal (`TX-12.7`); um conceito sem nenhuma aplicação no app (por exemplo a relação de Onsager) tem nó `TX` e nenhum domínio de aplicação. A correspondência entre os dois eixos está na seção 11, e o mapa item a item no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §3.

### 1.5 Grau de desdobramento (D)

Mede **até onde a taxonomia foi desdobrada** num nó. Não mede quanto se sabe do assunto, e nunca chega a um “fim”.

| Grau | Significado |
|---|---|
| **D1** | Disciplina nomeada |
| **D2** | Subdisciplinas listadas |
| **D3** | Capítulos listados em cada subdisciplina |
| **D4** | Capítulos com conceitos, fenômenos, equações, modelos e fontes-alvo listados como âncoras |
| **D5** | Há entradas criadas no registro para parte dos capítulos |

Nesta versão todas as disciplinas chegam a **D3**, e 16 chegam a **D4**: os fundamentos formais de que a pesquisa e o diagnóstico dependem (TX-01 a TX-03) e as disciplinas centrais para os cálculos do app (tabela da seção 2). Outras disciplinas do núcleo, como a elétrica (TX-22) e a segurança (TX-45), ficaram em D3 e são as primeiras candidatas a D4 ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4). Nenhuma chegou a D5, porque o registro de entradas ainda não existe ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16).

### 1.6 Facetas transversais

Os 28 aspectos que a diretriz exige de cada conceito (§5) não viram ramos da árvore: eles se aplicam a **todos** os nós, como facetas. Para pesquisar e medir cobertura, foram agrupados assim:

| Faceta | Aspectos da diretriz que reúne |
|---|---|
| **Definição e fundamentos** | Definição · Fundamentação científica · Princípios físicos |
| **História** | Desenvolvimento histórico |
| **Formalização** | Equações fundamentais · Deduções matemáticas · Variáveis e constantes · Análise dimensional |
| **Alternativas** | Modelos alternativos |
| **Validade** | Hipóteses · Condições de validade · Limitações · Exceções · Casos particulares |
| **Regimes** | Condições de equilíbrio · Condições transitórias |
| **Relações** | Fenômenos associados · Interações multidisciplinares |
| **Evidência** | Métodos experimentais · Métodos de medição · Incertezas · Resultados experimentais publicados · Casos de validação |
| **Aplicação** | Aplicações de engenharia · Aplicações computacionais · Implicações diagnósticas |
| **Fontes e fronteira** | Referências científicas · Pesquisas emergentes |

O modelo de entrada que cobre os 28 aspectos está no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11.

### 1.7 Como ler as disciplinas

Cada subdisciplina aparece assim:

- **`TX-nn.m` Nome da subdisciplina.** Capítulos, separados por ponto e vírgula.
  - *Âncoras:* conceitos, leis, equações, modelos, correlações e autores de referência a pesquisar.
  - *Liga com:* outros nós da taxonomia.
  - *No app:* itens da BCCT que já usam este nó, achados (`ACH`), lacunas (`LAC`) e perguntas (`PQ`). Só aparece quando há ligação.

Nas disciplinas em D3, as subdisciplinas trazem só os capítulos.

---

## 2. Visão geral

| Área | Código | Disciplina | Núcleo RAC | D |
|---|---|---|---|---|
| I · Fundamentos formais | TX-01 | Matemática pura e aplicada | | D4 |
| | TX-02 | Probabilidade e estatística | | D4 |
| | TX-03 | Métodos numéricos e computação científica | | D4 |
| | TX-04 | Modelagem matemática e teoria de sistemas | | D3 |
| II · Ciências físicas e químicas | TX-05 | Física clássica | | D3 |
| | TX-06 | Física moderna e da matéria condensada | | D3 |
| | TX-07 | Termodinâmica clássica | ● | D4 |
| | TX-08 | Termodinâmica estatística e teoria cinética | | D3 |
| | TX-09 | Termodinâmica do não equilíbrio e da irreversibilidade | | D3 |
| | TX-10 | Química física | | D3 |
| | TX-11 | Propriedades termofísicas e equações de estado | ● | D4 |
| III · Ciências térmicas e dos fluidos | TX-12 | Mecânica dos fluidos | ● | D4 |
| | TX-13 | Escoamento multifásico | ● | D4 |
| | TX-14 | Transferência de calor | ● | D4 |
| | TX-15 | Transferência de massa | ● | D4 |
| | TX-16 | Psicrometria e ar úmido | ● | D4 |
| | TX-17 | Dinâmica dos fluidos computacional | | D3 |
| | TX-18 | Acústica e vibrações | | D3 |
| IV · Materiais e mecânica | TX-19 | Ciência dos materiais | | D3 |
| | TX-20 | Tribologia e lubrificação | ● | D3 |
| | TX-21 | Engenharia mecânica | | D3 |
| V · Eletricidade, eletrônica, controle e medição | TX-22 | Engenharia elétrica | ● | D3 |
| | TX-23 | Eletrônica analógica e digital | | D3 |
| | TX-24 | Eletrônica de potência | | D3 |
| | TX-25 | Teoria de controle | ● | D4 |
| | TX-26 | Automação industrial e sistemas conectados | | D3 |
| | TX-27 | Metrologia | ● | D4 |
| | TX-28 | Instrumentação e sensores | ● | D3 |
| VI · Energia, refrigeração e climatização | TX-29 | Engenharia térmica e de energia | | D3 |
| | TX-30 | Engenharia frigorífica: ciclos, componentes e sistemas | ● | D4 |
| | TX-31 | Fluidos refrigerantes | ● | D4 |
| | TX-32 | Refrigeração doméstica | ● | D3 |
| | TX-33 | Refrigeração comercial | ● | D3 |
| | TX-34 | Refrigeração industrial | ● | D3 |
| | TX-35 | Climatização e AVAC | ● | D3 |
| | TX-36 | Criogenia | | D3 |
| | TX-37 | Tecnologias emergentes e alternativas de refrigeração | | D3 |
| | TX-38 | Bombas de calor e recuperação de calor | | D3 |
| VII · Conservação, ambiente e energia | TX-39 | Ciência de alimentos e conservação pelo frio | ● | D4 |
| | TX-40 | Conservação de outros bens perecíveis | | D3 |
| | TX-41 | Engenharia ambiental e clima | | D3 |
| | TX-42 | Eficiência energética e gestão de energia | | D3 |
| | TX-43 | Meteorologia e climatologia aplicadas | | D3 |
| VIII · Sistemas, confiabilidade, segurança e conhecimento | TX-44 | Engenharia de confiabilidade e manutenção | | D3 |
| | TX-45 | Engenharia de segurança | ● | D3 |
| | TX-46 | Detecção e diagnóstico de falhas | ● | D4 |
| | TX-47 | Inteligência artificial aplicada à engenharia | | D3 |
| | TX-48 | Engenharia do conhecimento e informação científica | | D3 |
| | TX-49 | Normalização, regulação e legislação técnica | | D3 |
| | TX-50 | Simulação computacional de sistemas | | D3 |

**Núcleo RAC** (refrigeração, ar-condicionado e climatização) marca as disciplinas de que o técnico depende diretamente no campo. A marca só orienta a ordem do desdobramento; não limita a pesquisa das outras ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4).

Todas as 35 áreas da lista da diretriz (§4) estão cobertas. Foram acrescentadas disciplinas que a lista não nomeava, mas que o domínio exige: propriedades termofísicas (TX-11), acústica e vibrações (TX-18), fluidos refrigerantes (TX-31), bombas de calor (TX-38), outros perecíveis (TX-40), meteorologia (TX-43), diagnóstico de falhas (TX-46), engenharia do conhecimento (TX-48) e normalização (TX-49).

---

## 3. Grande área I · Fundamentos formais

### TX-01 · Matemática pura e aplicada · D4

- **TX-01.1 Cálculo e análise real.** Limites e continuidade; derivadas e diferenciais; integrais e integrais impróprias; séries de Taylor e linearização; funções de várias variáveis; diferenciais exatas e inexatas; funções homogêneas.
  - *Âncoras:* teorema de Euler para funções homogêneas (propriedades extensivas e intensivas); regra cíclica e de reciprocidade das derivadas parciais (base das relações de Maxwell); transformada de Legendre (potenciais termodinâmicos); multiplicadores de Lagrange (equilíbrio com restrições); teorema do valor médio (limites de erro de interpolação).
  - *Liga com:* TX-07.5, TX-02.5, TX-03.3.
- **TX-01.2 Álgebra linear.** Sistemas lineares; espaços vetoriais; autovalores e autovetores; decomposições LU, QR e em valores singulares; mínimos quadrados; condicionamento.
  - *Âncoras:* ajuste por mínimos quadrados de polinômios de compressor (forma de 10 coeficientes do AHRI 540); análise modal; estabilidade de sistemas lineares por autovalores.
  - *Liga com:* TX-03.7, TX-25.3. *No app:* LAC-04, PQ-06.
- **TX-01.3 Equações diferenciais ordinárias.** Primeira ordem e sistemas lineares; soluções analíticas; estabilidade (Lyapunov); sistemas rígidos; problemas de valor de contorno.
  - *Âncoras:* resposta de primeira ordem e constante de tempo (inércia térmica); oscilador amortecido; retrato de fase.
  - *No app:* ADG-005.
- **TX-01.4 Equações diferenciais parciais.** Classificação (parabólicas, elípticas, hiperbólicas); separação de variáveis; funções de Green; soluções de similaridade; problemas de fronteira móvel.
  - *Âncoras:* equação do calor; Laplace e Poisson; equação da onda; problema de Stefan e solução de Neumann (congelamento); solução de Blasius.
  - *Liga com:* TX-14.2, TX-14.3, TX-12.5.
- **TX-01.5 Transformadas e análise complexa.** Laplace; Fourier (série e transformada, FFT); transformada Z; wavelets; resíduos.
  - *Âncoras:* função de transferência; análise espectral de vibração; discretização de controladores.
  - *Liga com:* TX-25.1, TX-18.4.
- **TX-01.6 Análise vetorial e tensorial.** Gradiente, divergente, rotacional; teoremas de Gauss e de Stokes; teorema do transporte de Reynolds; tensores de tensão e de taxa de deformação.
  - *Liga com:* TX-12.3, TX-21.1.
- **TX-01.7 Análise dimensional e semelhança.** Grandezas de base e dimensões; homogeneidade dimensional; teorema Π de Buckingham; semelhança geométrica, cinemática e dinâmica; escalonamento.
  - *Âncoras:* números de Reynolds, Prandtl, Nusselt, Grashof, Rayleigh, Biot, Fourier, Péclet, Stanton, Sherwood, Schmidt, Lewis, Bond, Weber, Froude, Jakob, Mach, Eckert, Boiling (Bo), número de convecção (Co) e parâmetro de Martinelli (X_tt).
  - *Liga com:* todas as disciplinas da área III. É a base da conferência dimensional automática do registro de equações ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5.3).
- **TX-01.8 Otimização.** Linear; não linear com e sem restrições; condições de Karush-Kuhn-Tucker; otimização multiobjetivo e fronteira de Pareto; otimização global.
  - *Liga com:* TX-03.8, TX-29.7.
- **TX-01.9 Matemática discreta, lógica e grafos.** Lógica proposicional e de predicados; teoria dos conjuntos; conjuntos difusos; grafos e redes; combinatória.
  - *Âncoras:* regras de produção; lógica difusa (pertinência gradual na classificação de leituras); grafos dirigidos acíclicos (dependências do conhecimento); método de Hardy Cross (redes de tubulação).
  - *Liga com:* TX-46.5, TX-47.2, TX-48.1. *No app:* ACH-03.
- **TX-01.10 Teoria da aproximação e interpolação.** Interpolação polinomial e de Lagrange; splines (incluindo as monotônicas); aproximação de Chebyshev e racional; erro de interpolação; extrapolação.
  - *Âncoras:* interpolação ln P × 1/T entre nós de tabela; fenômeno de Runge.
  - *No app:* TER-002, TER-003.
- **TX-01.11 Sistemas dinâmicos não lineares.** Pontos de equilíbrio; bifurcações; ciclos-limite; caos determinístico.
  - *Âncoras:* oscilação sustentada de uma malha de controle como ciclo-limite (oscilação da VET).
  - *Liga com:* TX-25.3. *No app:* ACH-19, LAC-26.

### TX-02 · Probabilidade e estatística · D4

- **TX-02.1 Probabilidade.** Axiomas; probabilidade condicional; teorema de Bayes; variáveis aleatórias; distribuições (normal, log-normal, uniforme, triangular, t de Student, Weibull, exponencial, beta, binomial, Poisson); teorema central do limite.
  - *Liga com:* TX-46.5. *No app:* PQ-05.
- **TX-02.2 Inferência estatística.** Estimadores; intervalos de confiança (incluindo o intervalo de Wilson para proporções); testes de hipótese; poder estatístico e tamanho de amostra.
  - *No app:* [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md) §5.4.
- **TX-02.3 Regressão e ajuste de modelos.** Mínimos quadrados ordinários, ponderados e não lineares; análise de resíduos; validação cruzada; sobreajuste; seleção de modelos (critérios de Akaike e bayesiano).
  - *Âncoras:* dispersão das correlações empíricas de transferência de calor (faixas de ±20 a ±30% são comuns e precisam ser registradas por correlação).
- **TX-02.4 Estatística bayesiana.** Distribuição a priori, verossimilhança e a posteriori; modelos hierárquicos; redes bayesianas; Monte Carlo via cadeias de Markov; calibração bayesiana de modelos físicos.
  - *No app:* LAC-02, ACH-17.
- **TX-02.5 Análise de incerteza e de sensibilidade.** Propagação de primeira ordem (GUM); método de Monte Carlo (JCGM 101); sensibilidade local e global (índices de Sobol); incerteza aleatória e epistêmica; quantificação de incerteza de modelos.
  - *Liga com:* TX-27.2. *No app:* ACH-03, LAC-03, PQ-01.
- **TX-02.6 Planejamento de experimentos.** Fatoriais completos e fracionários; superfície de resposta; métodos de Taguchi; blocagem e aleatorização.
- **TX-02.7 Séries temporais.** Autocorrelação; filtragem e suavização; detecção de mudança de regime (CUSUM, testes de estacionariedade); modelos ARIMA; análise espectral.
  - *Âncoras:* critério de regime permanente para leituras de campo.
  - *No app:* gravação e datalog; LAC-12; VAC-004.
- **TX-02.8 Confiabilidade e sobrevivência.** Função de confiabilidade; taxa de falha; análise de Weibull; dados censurados; estimador de Kaplan-Meier.
  - *Liga com:* TX-44.2.
- **TX-02.9 Métricas de classificação e de diagnóstico.** Matriz de confusão; sensibilidade e especificidade; curva ROC; calibração de probabilidades (escore de Brier, diagrama de confiabilidade); métricas de protocolos de diagnóstico.
  - *No app:* [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md) §5.4.
- **TX-02.10 Estatística de extremos.** Distribuições de Gumbel e generalizadas; percentis de projeto (0,4%, 1%, 2%); períodos de retorno.
  - *Liga com:* TX-43.1. *No app:* LAC-21.

### TX-03 · Métodos numéricos e computação científica · D4

- **TX-03.1 Erros numéricos.** Representação em ponto flutuante (IEEE 754, precisão dupla do JavaScript); arredondamento e truncamento; condicionamento; estabilidade de algoritmos; cancelamento catastrófico.
- **TX-03.2 Raízes de equações.** Bisseção; Newton-Raphson; secante; método de Brent; sistemas não lineares (Newton multivariado, continuação).
  - *Âncoras:* inversão de funções de propriedade; solução simultânea de um ciclo (balanços acoplados de compressor, trocadores e válvula).
  - *No app:* PSI-006.
- **TX-03.3 Tabelas, interpolação e aproximação de propriedades.** Interpolação em tabelas 1D e 2D; bicúbica; splines; tabelas adaptativas; métodos de busca em tabelas.
  - *Âncoras:* tabelas bicúbicas e TTSE do CoolProp; método SBTL (*spline-based table look-up*, Kunick; diretriz da IAPWS, a confirmar).
  - *Liga com:* TX-11.12. *No app:* TER-002, TER-003, TER-007.
- **TX-03.4 Integração numérica.** Trapézio; Simpson; quadratura de Gauss; integração adaptativa.
- **TX-03.5 Equações diferenciais ordinárias numéricas.** Euler explícito e implícito; Runge-Kutta; passo adaptativo; métodos para sistemas rígidos (BDF); equações diferenciais-algébricas.
  - *Liga com:* TX-50.2 (modelos dinâmicos de ciclo).
- **TX-03.6 Equações diferenciais parciais numéricas.** Diferenças finitas; volumes finitos; elementos finitos; métodos espectrais; Crank-Nicolson; critérios de estabilidade (Courant, número de Fourier da malha).
  - *Liga com:* TX-14.2, TX-17.1.
- **TX-03.7 Álgebra linear numérica.** Métodos diretos; iterativos (Gauss-Seidel, gradiente conjugado, GMRES); pré-condicionamento; matrizes esparsas.
- **TX-03.8 Otimização numérica.** Gradiente; quase-Newton (BFGS); Nelder-Mead; Levenberg-Marquardt; algoritmos evolutivos e de enxame.
- **TX-03.9 Métodos estocásticos.** Monte Carlo; quase-Monte Carlo; hipercubo latino; amostragem por importância.
  - *Liga com:* TX-02.5.
- **TX-03.10 Verificação e validação de software científico.** Verificação de código e de solução; soluções manufaturadas; convergência de malha e índice GCI (Roache); ASME V&V 20; testes de propriedade e invariantes.
  - *No app:* VAL-10 do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md).
- **TX-03.11 Computação em dispositivos móveis.** Custo de operações em JavaScript; WebAssembly; Web Workers; memória e coleta de lixo; aproximações rápidas com erro controlado; orçamento de quadro a 120 Hz.
  - *Liga com:* [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §13.

### TX-04 · Modelagem matemática e teoria de sistemas · D3

- **TX-04.1 Princípios de modelagem.** Hipóteses e escalas; análise de ordem de grandeza; parcimônia; modelos de primeiros princípios, empíricos e de caixa cinza; domínio de validade.
- **TX-04.2 Parâmetros concentrados e distribuídos.** Modelos zero-dimensionais; discretização espacial; modelos de fronteira móvel (*moving boundary*) e de volumes finitos para trocadores com mudança de fase.
- **TX-04.3 Identificação de sistemas.** Modelos ARX e ARMAX; espaço de estados; identificação a partir de dados de campo e de gravações.
- **TX-04.4 Redução de ordem e modelos substitutos.** Decomposição ortogonal própria (POD); metamodelos (polinomiais, krigagem, redes neurais); emuladores de modelos caros.
- **TX-04.5 Modelagem orientada a equações.** Modelagem acausal (Modelica); grafos de ligação (*bond graphs*); modelagem de redes termofluidas.
- **TX-04.6 Sistemas híbridos e de eventos discretos.** Máquinas de estado; autômatos híbridos; ciclos liga-desliga; degelo como evento.
  - *Liga com:* TX-25.10.
- **TX-04.7 Validação de modelos.** Comparação com experimento; métricas de concordância; extrapolação e seus riscos.
  - *Liga com:* TX-03.10, TX-02.5.

---

## 4. Grande área II · Ciências físicas e químicas

### TX-05 · Física clássica · D3

- **TX-05.1 Mecânica newtoniana e analítica.** Cinemática; dinâmica; trabalho, energia e potência; quantidade de movimento; formulações de Lagrange e de Hamilton.
- **TX-05.2 Mecânica do contínuo.** Hipótese do contínuo; tensão e deformação; equações constitutivas. *Liga com:* TX-12, TX-21.
- **TX-05.3 Oscilações e ondas.** Oscilador livre, amortecido e forçado; ressonância; ondas mecânicas; pulsação de pressão. *Liga com:* TX-18.
- **TX-05.4 Eletromagnetismo.** Eletrostática; corrente e resistência; magnetostática; indução (Faraday); equações de Maxwell; circuitos magnéticos; perdas por histerese e por correntes parasitas. *Liga com:* TX-22.2, TX-06.4.
- **TX-05.5 Óptica e radiação eletromagnética.** Espectro; lei de Planck; Stefan-Boltzmann; deslocamento de Wien; emissividade e absorção; janela atmosférica de 8 a 13 µm; termografia infravermelha. *Liga com:* TX-14.9, TX-37.6.
- **TX-05.6 Hidrostática e gravitação.** Pressão hidrostática; empuxo; estratificação por densidade. *No app:* EQU-006.
- **TX-05.7 Física dos gases.** Leis empíricas dos gases; gás ideal; mistura de gases. *Liga com:* TX-08.

### TX-06 · Física moderna e da matéria condensada · D3

- **TX-06.1 Mecânica quântica elementar e estatísticas quânticas.** Níveis de energia; estatísticas de Fermi-Dirac e de Bose-Einstein.
- **TX-06.2 Física do estado sólido.** Bandas de energia; semicondutores; fônons; condução térmica em sólidos (fônons e elétrons); lei de Wiedemann-Franz; capacidade térmica (modelos de Einstein e de Debye).
- **TX-06.3 Termoeletricidade.** Efeitos Seebeck, Peltier e Thomson; relações de Kelvin; figura de mérito ZT; materiais (telureto de bismuto e outros); limites de COP do módulo termoelétrico. *Liga com:* TX-37.4, TX-32.5.
- **TX-06.4 Magnetismo da matéria e efeito magnetocalórico.** Ferro- e paramagnetismo; transição de Curie; variação adiabática de temperatura; histerese magnética; materiais (gadolínio, La(Fe,Si)₁₃, compostos MnFeP). *Liga com:* TX-37.4.
- **TX-06.5 Transições de fase e fenômenos críticos.** Transições de primeira e de segunda ordem; parâmetro de ordem; expoentes críticos; comportamento das propriedades perto do ponto crítico. *Liga com:* TX-11.3, TX-13.11 (CO₂ perto de 31 °C).
- **TX-06.6 Física de baixas temperaturas.** Terceira lei; superfluidez do hélio; supercondutividade. *Liga com:* TX-36.
- **TX-06.7 Superfícies e interfaces.** Tensão superficial; molhabilidade e ângulo de contato; nucleação heterogênea. *Liga com:* TX-14.6, TX-14.7, TX-15.4.
- **TX-06.8 Efeitos calóricos de estado sólido.** Elastocalórico (transformação martensítica, ligas NiTi); barocalórico (cristais plásticos); eletrocalórico (polímeros e cerâmicas ferroelétricas). *Liga com:* TX-37.4.

### TX-07 · Termodinâmica clássica · D4 · núcleo

- **TX-07.1 Conceitos fundamentais.** Sistema e volume de controle; propriedade, estado, processo e ciclo; equilíbrio; lei zero; temperatura e escalas (ITS-90).
- **TX-07.2 Primeira lei.** Energia interna, trabalho e calor; entalpia; balanço em sistema fechado; balanço em volume de controle em regime permanente e transiente; enchimento e esvaziamento de vasos; estrangulamento isentálpico.
  - *Âncoras:* coeficiente de Joule-Thomson; balanço de energia do condensador (rejeição = capacidade + potência de compressão); carga e recolhimento de fluido como processos transientes.
  - *No app:* EQU-007.
- **TX-07.3 Segunda lei e entropia.** Enunciados de Kelvin-Planck e de Clausius; máquinas reversíveis; ciclo de Carnot; temperatura termodinâmica; desigualdade de Clausius; geração de entropia; COP máximo de refrigerador e de bomba de calor; eficiência de segunda lei.
  - *Âncoras:* COP de Carnot = T_e/(T_c − T_e) em kelvin; fração do COP de Carnot como medida de qualidade de um equipamento.
  - *No app:* EQU-001, ACH-06, ACH-16.
- **TX-07.4 Exergia.** Exergia física, química e de fluxo; destruição de exergia (teorema de Gouy-Stodola); eficiência exergética por componente; análise exergética de ciclos de refrigeração; termoeconomia e exergoeconomia (método SPECO).
  - *Liga com:* TX-09.2, TX-29.7, TX-42.
- **TX-07.5 Relações termodinâmicas.** Potenciais (U, H, A, G); relações de Maxwell; cp − cv; coeficientes de expansão e de compressibilidade; equação de Clapeyron e de Clausius-Clapeyron; funções residuais e de partida; princípio dos estados correspondentes; fator de compressibilidade.
  - *No app:* TER-002 (interpolação ln P × 1/T vem de Clausius-Clapeyron).
- **TX-07.6 Substâncias puras e mudança de fase.** Superfície P-v-T; diagramas P-h, T-s e h-s; ponto triplo e ponto crítico; título; estados metaestáveis (líquido superaquecido, vapor sub-resfriado, espinodal); regra das fases de Gibbs.
- **TX-07.7 Misturas e equilíbrio líquido-vapor.** Gases ideais (Dalton, Amagat); propriedades parciais molares; potencial químico; fugacidade e atividade; leis de Raoult e de Henry; azeótropos e zeótropos; temperaturas de bolha e de orvalho; glide; destilação diferencial (Rayleigh) e fracionamento em vazamento.
  - *No app:* TER-004, TER-005, ACH-04, LAC-05, PQ-02.
- **TX-07.8 Equilíbrio químico e de fases.** Critérios de equilíbrio; equação de Gibbs-Duhem; constante de equilíbrio. *Liga com:* TX-10.
- **TX-07.9 Ciclos termodinâmicos de refrigeração.** Carnot reverso; ciclo padrão por compressão de vapor; ciclo de Lorenz (misturas com glide); multiestágio; cascata; economizador; ciclo transcrítico; Brayton e Stirling reversos; ciclos de absorção e de ejetor (ciclos termodinâmicos ideais; os equipamentos estão em TX-30 e TX-37).
  - *No app:* LAC-22, PQ-30.
- **TX-07.10 Processos transientes em sistemas abertos.** Rebaixamento de temperatura (pull-down); partida; acúmulo e migração de fluido no desligamento.
  - *No app:* CTE-013.
- **TX-07.11 Terceira lei.** Teorema de Nernst; inatingibilidade do zero absoluto. *Liga com:* TX-06.6.
- **TX-07.12 Termodinâmica de interfaces.** Equações de Laplace e de Kelvin; superaquecimento necessário para nucleação. *Liga com:* TX-06.7.

### TX-08 · Termodinâmica estatística e teoria cinética · D3

- **TX-08.1 Ensembles e função de partição.** Microcanônico, canônico e grande canônico; entropia de Boltzmann e de Gibbs.
- **TX-08.2 Gás ideal estatístico.** Graus de liberdade; equipartição; capacidade térmica translacional, rotacional e vibracional.
- **TX-08.3 Gases e líquidos reais.** Coeficientes do virial; potenciais intermoleculares (Lennard-Jones); bases moleculares de equações de estado (SAFT, PC-SAFT). *Liga com:* TX-11.2.
- **TX-08.4 Teoria cinética dos gases.** Distribuição de Maxwell-Boltzmann; livre caminho médio; viscosidade, condutividade e difusividade (Chapman-Enskog); gases rarefeitos e número de Knudsen; regime molecular no vácuo. *Liga com:* TX-30.10 (vácuo), TX-27.5.
- **TX-08.5 Simulação molecular.** Dinâmica molecular; Monte Carlo de Metropolis; previsão de propriedades de fluidos novos.
- **TX-08.6 Teoria clássica da nucleação.** Barreira de energia livre; taxa de nucleação; super-resfriamento da água e de alimentos. *Liga com:* TX-14.6, TX-39.5.

### TX-09 · Termodinâmica do não equilíbrio e da irreversibilidade · D3

- **TX-09.1 Termodinâmica irreversível linear.** Fluxos e forças; relações de reciprocidade de Onsager; produção local de entropia; efeitos acoplados (Soret, Dufour, termoeletricidade como caso particular).
- **TX-09.2 Minimização da geração de entropia.** Método de Bejan aplicado a trocadores, escoamentos e ciclos.
- **TX-09.3 Termodinâmica de tempo finito.** Modelos endorreversíveis; eficiência de Curzon-Ahlborn; limites de potência frigorífica com trocadores finitos.
- **TX-09.4 Teoria construtal.** Proposta de Bejan sobre a evolução de configurações de escoamento. *Classificar com cuidado:* há debate na literatura sobre o alcance da teoria ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6, categoria “controverso”).
- **TX-09.5 Sistemas longe do equilíbrio.** Metaestabilidade e relaxação; não equilíbrio térmico entre fases; atraso de vaporização em capilares e orifícios. *Liga com:* TX-13.6.
- **TX-09.6 Termodinâmica estocástica.** Flutuações e relações de flutuação. *Fronteira de pesquisa, aplicação remota ao campo.*

### TX-10 · Química física · D3

- **TX-10.1 Termoquímica e combustão.** Entalpias de formação e de combustão; limites de inflamabilidade (LFL, UFL); velocidade de queima; energia mínima de ignição; temperatura de autoignição. *Liga com:* TX-31.5, TX-45.1.
- **TX-10.2 Equilíbrio de fases de misturas.** Equilíbrio líquido-vapor e líquido-líquido-vapor; solubilidade de refrigerante em óleo; miscibilidade; solubilidade de gases não condensáveis. *Liga com:* TX-20.3.
- **TX-10.3 Soluções e eletrólitos.** Salmouras e glicóis (ponto de congelamento); pares de absorção LiBr-água e amônia-água; cristalização do LiBr. *Liga com:* TX-31.11, TX-37.1.
- **TX-10.4 Cinética química e estabilidade.** Decomposição térmica de refrigerantes e de óleos; formação de ácidos (HF, HCl); estabilidade das HFO; ensaio de tubo selado (ASHRAE 97). *Liga com:* TX-31.7.
- **TX-10.5 Eletroquímica e corrosão.** Corrosão galvânica; corrosão do cobre em ninho de formigas (formicária); corrosão de alumínio em microcanais; proteção catódica. *Liga com:* TX-19.7.
- **TX-10.6 Adsorção e química de superfície.** Isotermas de Langmuir, BET e Dubinin; dessecantes (peneiras moleculares 3A e 4A, sílica-gel, alumina ativada). *Liga com:* TX-30.7 (filtro secador), TX-37.1.
- **TX-10.7 Água e higroscopia.** Umidade em óleos POE e PAG; hidrólise do POE; teor de água admissível. *Liga com:* TX-20.6. *No app:* LAC-28.
- **TX-10.8 Química atmosférica.** Destruição do ozônio; tempo de vida atmosférico; produtos de degradação (ácido trifluoroacético das HFO). *Liga com:* TX-41.
- **TX-10.9 Química de alimentos.** Água ligada e atividade de água; escurecimento; oxidação lipídica. *Liga com:* TX-39.

### TX-11 · Propriedades termofísicas e equações de estado · D4 · núcleo

- **TX-11.1 Medição de propriedades.** Medidas P-v-T; pressão de vapor; densímetros de tubo vibrante; calorimetria; velocidade do som; condutividade pelo fio quente; viscosimetria.
- **TX-11.2 Equações de estado cúbicas.** Van der Waals; Redlich-Kwong; Soave; Peng-Robinson; translação de volume; regras de mistura; parâmetros de interação binária.
- **TX-11.3 Equações de estado de referência.** Formulações em energia livre de Helmholtz.
  - *Âncoras:* Span-Wagner (CO₂, 1996); IAPWS-95 (água); Tillner-Roth e Baehr (R-134a); equações de referência para R-32, R-125, R-1234yf, R-1234ze(E), amônia, propano e isobutano (autores e anos a confirmar por fluido); modelos de mistura de Lemmon-Jacobsen e de Kunz-Wagner (GERG).
  - *No app:* TER-001 (CoolProp HEOS usa formulações desse tipo).
- **TX-11.4 Modelos de mistura e parâmetros de interação.** Ajuste de parâmetros a dados experimentais; estimativa de parâmetros quando não há dados; efeito no glide e na pressão de bolha.
  - *Âncoras:* parâmetros publicados por Bell e colaboradores para misturas de refrigerantes (a confirmar a referência exata).
  - *No app:* ACH-15, PQ-14.
- **TX-11.5 Propriedades de transporte.** Viscosidade e condutividade térmica (estados correspondentes estendidos, Chapman-Enskog, esfera rígida); tensão superficial (Macleod-Sugden, estados correspondentes); difusividade.
- **TX-11.6 Misturas refrigerante-óleo.** Solubilidade; densidade e viscosidade da mistura; efeito na ebulição e na queda de pressão. *Liga com:* TX-20.3.
- **TX-11.7 Bases de dados e programas.** NIST REFPROP; CoolProp; TREND; NIST ThermoData Engine; DIPPR; NIST Chemistry WebBook; tabelas do ASHRAE Fundamentals; licenças e termos de uso de cada um ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §3.7).
- **TX-11.8 Água, gelo e ar úmido.** IAPWS-95 e IAPWS-IF97; gelo Ih (IAPWS, Feistel e Wagner); propriedades do ar úmido real (projeto de pesquisa ASHRAE RP-1485, a confirmar); Hyland-Wexler. *Liga com:* TX-16.2. *No app:* PSI-001, VAC-005.
- **TX-11.9 Propriedades de sólidos.** Condutividade, calor específico, densidade, difusividade térmica e emissividade de metais, isolantes, vidros e materiais de construção. *Liga com:* TX-19. *No app:* CTE-002.
- **TX-11.10 Propriedades de alimentos.** Modelos de composição (Choi-Okos); fração de gelo; entalpia e condutividade de alimentos congelados. *Liga com:* TX-39.4. *No app:* CTE-011.
- **TX-11.11 Fluidos secundários e materiais de mudança de fase.** Glicóis, salmouras, CO₂ volátil, pasta de gelo, PCM; propriedades em função da concentração e da temperatura.
- **TX-11.12 Representação computacional de propriedades.** Tabelas e nós; interpolação; splines bicúbicas; SBTL; aproximações racionais; erro máximo, memória e tempo de cálculo no celular; pontos estimados e marcação.
  - *No app:* TER-002, TER-003, TER-006, TER-007; [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §6.
- **TX-11.13 Incerteza de propriedades.** Incerteza declarada das equações de referência; diferenças entre programas; propagação até as grandezas de campo.
  - *No app:* tolerâncias do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md) §1.1.

---

## 5. Grande área III · Ciências térmicas e dos fluidos

### TX-12 · Mecânica dos fluidos · D4 · núcleo

- **TX-12.1 Estática dos fluidos e manometria.** Pressão; pressão absoluta, manométrica e diferencial; manômetros de coluna e de Bourdon; forças em superfícies; empuxo.
  - *No app:* MET-003, MET-004, EQU-006, ACH-10.
- **TX-12.2 Cinemática.** Descrições de Lagrange e de Euler; linhas de corrente e de trajetória; vorticidade; função de corrente.
- **TX-12.3 Equações de conservação.** Continuidade; quantidade de movimento (Navier-Stokes); energia; formas integral e diferencial; equação de Bernoulli e seus limites.
- **TX-12.4 Escoamento interno viscoso.** Laminar (Hagen-Poiseuille); turbulento; região de entrada; diâmetro hidráulico; microcanais.
  - *Âncoras:* equação de Darcy-Weisbach; fator de atrito de Colebrook-White, Haaland e Churchill; diagrama de Moody; perdas localizadas por coeficiente K e por comprimento equivalente.
  - *No app:* LAC-10, PQ-21.
- **TX-12.5 Camada limite.** Teoria de Prandtl; solução de Blasius; separação; camada limite térmica. *Liga com:* TX-14.4.
- **TX-12.6 Turbulência.** Médias de Reynolds; escalas de Kolmogorov; intensidade turbulenta; modelos de turbulência (detalhe em TX-17.3).
- **TX-12.7 Escoamento externo, jatos e trocas por portas.** Arrasto; escoamento sobre cilindros e bancos de tubos; jatos livres e de parede; plumas; cortinas de ar; troca de ar por diferença de densidade em aberturas.
  - *Âncoras:* modelo de Gosney e Olama (1975); trabalhos de Fritzsche e Lilienblum e de Hendrix e colaboradores sobre portas de câmara (a confirmar); efeito Coandă.
  - *No app:* CTE-006, CTE-007, CTE-009, CTE-010, LAC-16, PQ-13.
- **TX-12.8 Escoamento compressível.** Número de Mach; escoamento isentrópico; bocais; escoamento bloqueado em orifícios, válvulas e válvulas de alívio; ondas de choque (ejetores); escoamentos de Fanno e de Rayleigh.
- **TX-12.9 Escoamento transiente.** Golpe de aríete; golpe de líquido em linhas de amônia; pulsação de pressão de compressores alternativos. *Liga com:* TX-45.2, TX-18.2.
- **TX-12.10 Turbomáquinas e ventiladores.** Equação de Euler; leis de semelhança (afinidade); curva do ventilador × curva do sistema; ventiladores axiais e centrífugos; bombas e cavitação (NPSH); compressores centrífugos. *Liga com:* TX-30.3, TX-35.5.
- **TX-12.11 Meios porosos.** Leis de Darcy e de Forchheimer; filtros; leitos de adsorção; produto empilhado em câmaras.
- **TX-12.12 Escoamento de ar em ambientes.** Distribuição de ar; alcance de jatos; estratificação térmica; curto-circuito de ar. *Liga com:* TX-35.5, TX-40.2.
- **TX-12.13 Reologia.** Fluidos não newtonianos; pasta de gelo; alimentos fluidos; óleo com refrigerante dissolvido.
- **TX-12.14 Medição de vazão e de velocidade.** Tubo de Pitot; placa de orifício; anemômetros de fio quente e de hélice; medidores Coriolis. *Liga com:* TX-28.

### TX-13 · Escoamento multifásico · D4 · núcleo

- **TX-13.1 Fundamentos.** Título; fração de vazio; velocidades superficiais; fluxo mássico; deslizamento entre fases.
  - *Âncoras:* modelo homogêneo; correlações de fração de vazio de Zivi, Lockhart-Martinelli e Rouhani-Axelsson (forma de Steiner); modelo de deriva de Zuber-Findlay.
  - *Liga com:* TX-30.9 (inventário de carga de fluido depende da fração de vazio).
- **TX-13.2 Padrões de escoamento.** Estratificado, ondulado, intermitente, anular, névoa; transições; escoamento em microcanais.
  - *Âncoras:* mapas de Baker, Taitel-Dukler, Kattan-Thome-Favrat, Wojtan-Ursenbacher-Thome e Barnea (vertical).
- **TX-13.3 Queda de pressão bifásica.** Componentes de atrito, gravitacional e de aceleração; perdas em curvas e acessórios.
  - *Âncoras:* Lockhart-Martinelli; Chisholm; Friedel; Müller-Steinhagen e Heck; Grönnerud.
  - *Liga com:* TX-30.8 (dimensionamento de linhas em K equivalentes).
- **TX-13.4 Ebulição em escoamento.** Regimes nucleado e convectivo; secagem da parede (*dryout*); fluxo crítico. (Correlações em TX-14.6.)
- **TX-13.5 Condensação em escoamento.** Regimes; efeito do padrão de escoamento. (Correlações em TX-14.7.)
- **TX-13.6 Vaporização súbita e escoamento metaestável.** Expansão em capilares, orifícios e válvulas; atraso de vaporização; gás de vaporização súbita na linha de líquido; escoamento crítico bifásico.
  - *Âncoras:* modelo homogêneo em equilíbrio (HEM); modelos de Henry-Fauske e de Moody.
  - *No app:* EQU-006 (risco de vaporização súbita), LAC-10, LAC-14.
- **TX-13.7 Distribuição bifásica.** Distribuidores de evaporador; má distribuição em coletores de microcanal; efeitos na capacidade e no superaquecimento.
  - *No app:* LAC-31 (distribuidor entupido).
- **TX-13.8 Arraste e retorno de óleo.** Filme de óleo em subidas de sucção; velocidade mínima de arraste; acúmulo de óleo em evaporadores; escoamento refrigerante-óleo.
  - *Âncoras:* critérios de velocidade mínima de arraste usados no ASHRAE Refrigeration (trabalhos de Jacobs e colaboradores, a confirmar); número de Froude modificado (Wallis).
  - *No app:* LAC-09, PQ-21.
- **TX-13.9 Escoamentos com sólidos.** Pasta de gelo; partículas e contaminantes.
- **TX-13.10 Instabilidades bifásicas.** Instabilidade de Ledinegg; ondas de densidade; escoamento em golfadas; interação com o controle da VET. *Liga com:* TX-25.3. *No app:* LAC-26.
- **TX-13.11 Escoamento supercrítico e perto do ponto crítico.** Pseudoebulição; propriedades muito variáveis; resfriador de gás de CO₂. *No app:* LAC-07, PQ-19.
- **TX-13.12 Medição em escoamento bifásico.** Visor de líquido e sua interpretação; sensores capacitivos de título; métodos ópticos e tomográficos.

### TX-14 · Transferência de calor · D4 · núcleo

- **TX-14.1 Condução em regime permanente.** Lei de Fourier; resistência térmica; paredes compostas; cilindros e esferas; raio crítico de isolamento; resistência de contato; geração interna; aletas e eficiência de aleta; eficiência global da superfície aletada; pontes térmicas lineares e pontuais.
  - *Âncoras:* eficiência de aleta anular e aproximação de Schmidt (a confirmar); coeficientes ψ e χ (ISO 10211, ISO 14683).
  - *No app:* CTE-001, LAC-15.
- **TX-14.2 Condução transiente.** Capacitância concentrada e número de Biot; soluções analíticas (gráficos de Heisler e de Gröber); meio semi-infinito; soluções multidimensionais por produto; onda térmica anual no solo.
  - *No app:* ADG-005, ADG-010, ACH-13.
- **TX-14.3 Mudança de fase na condução.** Problema de Stefan; solução de Neumann; tempo de congelamento (Plank e suas extensões: Pham, Cleland); materiais de mudança de fase; formação de gelo em tubos.
  - *No app:* LAC-17, PQ-10.
- **TX-14.4 Convecção forçada.** Camadas limite; analogias de Reynolds e de Chilton-Colburn; escoamento interno laminar e turbulento; escoamento externo; bancos de tubos; superfícies aletadas de serpentinas; microcanais.
  - *Âncoras:* Dittus-Boelter; Gnielinski; Sieder-Tate; Shah e London (laminar); Churchill-Bernstein; Zukauskas; correlações de Wang, Chi e Chang para aletas planas e com persianas.
- **TX-14.5 Convecção natural.** Números de Grashof e de Rayleigh; placas e cilindros; cavidades; estratificação; condensadores estáticos de refrigeradores domésticos.
  - *Âncoras:* Churchill-Chu; Morgan.
  - *Liga com:* TX-32.1, TX-40.2.
- **TX-14.6 Ebulição.** Curva de ebulição (Nukiyama); nucleação; ebulição em piscina; fluxo crítico; ebulição em escoamento; secagem; efeito do óleo; ebulição de misturas zeotrópicas; superfícies intensificadoras (tubos com microaletas, superfícies porosas).
  - *Âncoras:* Rohsenow; Cooper; Gorenflo; Stephan-Abdelsalam; Zuber e Kutateladze (fluxo crítico); Chen; Shah; Gungor-Winterton; Liu-Winterton; Kandlikar; Kattan-Thome-Favrat; Wojtan-Ursenbacher-Thome; degradação de misturas por resistência de difusão (Thome; Schlünder).
- **TX-14.7 Condensação.** Filme laminar (Nusselt); condensação em tubos horizontais; condensação em gotas; efeito de gases não condensáveis; condensação de misturas zeotrópicas; dessuperaquecimento e sub-resfriamento no condensador; condensação em superfícies externas (vidros, carcaças).
  - *Âncoras:* Nusselt; Shah (1979, 2009 e revisões posteriores); Cavallini e colaboradores; Dobson-Chato; Thome-El Hajal-Cavallini; método de Silver-Bell-Ghaly para misturas.
  - *No app:* ADG-007, DIA-010 (gases não condensáveis).
- **TX-14.8 Trocadores de calor.** Tipos (tubo-aletado, microcanal, placas brasadas, casco e tubo, coaxial, tubo em tubo, arame sobre tubo); método da diferença média logarítmica e fator F; método ε-NTU; análise por zonas (dessuperaquecimento, condensação, sub-resfriamento; evaporação, superaquecimento); incrustação; serpentinas molhadas; serpentinas com geada; desempenho fora do ponto de projeto; dimensionamento e avaliação.
  - *Âncoras:* método da entalpia para serpentina molhada (Threlkeld; Braun, Klein e Mitchell, 1989); AHRI 410.
  - *No app:* EQU-002, SEL-007, LAC-11, PQ-23.
- **TX-14.9 Radiação térmica.** Corpo negro; superfícies cinzentas; fatores de forma; troca entre superfícies; radiação solar e acréscimo solar; temperatura efetiva do céu e resfriamento radiativo noturno; transmissividade espectral de vidros; termografia.
  - *No app:* CTE-004.
- **TX-14.10 Mecanismos combinados.** Coeficiente global U; resistências em série e em paralelo; coeficiente combinado de convecção e radiação; problemas conjugados sólido-fluido.
  - *No app:* CTE-003, ADG-007 (h_ext = 7,7 W/m²K = 1/0,13).
- **TX-14.11 Micro e nanoescala.** Microcanais; efeitos de rarefação; nanofluidos (*evidência controversa sobre ganhos*).
- **TX-14.12 Intensificação de transferência de calor.** Métodos passivos (aletas, inserções, superfícies) e ativos (vibração, eletro-hidrodinâmica); critérios de desempenho (ganho de troca × penalidade de bombeamento).
- **TX-14.13 Isolamento térmico.** Materiais; condutividade de projeto e envelhecimento; umidade em isolantes; barreira de vapor; condensação intersticial (método de Glaser); espessura mínima contra condensação em tubos frios; painéis isolantes a vácuo.
  - *No app:* CTE-002, LAC-15, PQ-13.
- **TX-14.14 Medição em transferência de calor.** Fluxímetros; termopares em superfícies; termografia; método da placa quente protegida. *Liga com:* TX-27.4.

### TX-15 · Transferência de massa · D4 · núcleo

- **TX-15.1 Difusão molecular.** Lei de Fick; difusividade; misturas multicomponentes (Maxwell-Stefan).
- **TX-15.2 Convecção de massa.** Coeficiente de transferência de massa; analogia entre calor e massa; número de Lewis e relação de Lewis para o sistema ar-água.
- **TX-15.3 Transferência simultânea de calor e massa.** Resfriamento evaporativo; desumidificação em serpentina; teoria do bulbo úmido; torres de resfriamento e condensadores evaporativos.
  - *Âncoras:* métodos de Merkel e de Poppe; ε-NTU para torres.
- **TX-15.4 Formação de geada e degelo.** Nucleação; densificação; crescimento; condutividade da geada; efeito na vazão de ar e na capacidade; fusão, sublimação e drenagem no degelo; fração do calor de degelo que fica na câmara.
  - *Âncoras:* modelos de Hayashi; Sami-Duong; Hermes e colaboradores; eficiência de degelo de Niederer (1976, a confirmar).
  - *No app:* CTE-008, CTE-022, CTE-023, LAC-19, PQ-24.
- **TX-15.5 Transpiração e perda de massa de produtos.** Coeficientes de transpiração (Becker e Fricke); desidratação de congelados; sublimação; liofilização.
  - *No app:* LAC-18, PQ-11.
- **TX-15.6 Permeação e difusão em sólidos.** Difusão de gases em espumas (envelhecimento de PIR e PUR); permeação de refrigerante em mangueiras e elastômeros; difusão de umidade em isolantes.
  - *No app:* LAC-15.
- **TX-15.7 Adsorção e absorção.** Ligação com TX-10.6 e TX-37.1.
- **TX-15.8 Transferência de massa na mudança de fase de misturas.** Resistência de difusão na interface; efeito no coeficiente de ebulição e de condensação. *Liga com:* TX-14.6, TX-14.7.
- **TX-15.9 Umidade em câmaras e edificações.** Balanço de umidade; fontes e sumidouros; migração de vapor.
  - *No app:* ADG-008, LAC-20, PQ-25.

### TX-16 · Psicrometria e ar úmido · D4 · núcleo

- **TX-16.1 Ar seco e ar úmido.** Composição do ar seco; ar úmido como mistura de gases; hipótese de gás ideal e seus limites.
- **TX-16.2 Pressão de saturação da água e do gelo.**
  - *Âncoras:* Hyland-Wexler (1983); formulações da IAPWS; aproximações de Magnus-Tetens e seus erros; Goff-Gratch (histórica).
  - *No app:* PSI-001.
- **TX-16.3 Grandezas psicrométricas.** Razão de umidade; umidade relativa; grau de saturação; umidade absoluta; ponto de orvalho e ponto de geada; entalpia; volume específico; fator de intensificação.
  - *No app:* PSI-002, PSI-004, PSI-005.
- **TX-16.4 Bulbo úmido.** Temperatura de saturação adiabática; bulbo úmido psicrométrico; psicrômetros aspirados e de giro; coeficiente psicrométrico.
  - *No app:* PSI-003, PSI-006.
- **TX-16.5 Ar úmido real e altitude.** Correções de não idealidade; cartas psicrométricas para outras pressões. *No app:* PSI-007.
- **TX-16.6 Processos psicrométricos.** Aquecimento e resfriamento sensível; resfriamento com desumidificação; ponto de orvalho do equipamento e fator de desvio; fator de calor sensível; mistura de correntes; umidificação adiabática e a vapor; resfriamento evaporativo direto e indireto; desumidificação por dessecante.
  - *No app:* ADG-008, CIC-007.
- **TX-16.7 Psicrometria em baixa temperatura.** Ar abaixo de 0 °C; geada; ponto de geada; infiltração em câmaras de congelados.
  - *No app:* CTE-008.
- **TX-16.8 Psicrometria aplicada à conservação.** Umidade de equilíbrio e atividade de água; umidade-alvo de câmaras e adegas; condensação em superfícies.
  - *No app:* ADG-001, ADG-007.
- **TX-16.9 Medição de umidade.** Higrômetros capacitivos e resistivos; espelho resfriado; psicrômetros; incerteza e deriva. *Liga com:* TX-27.6.

### TX-17 · Dinâmica dos fluidos computacional · D3

- **TX-17.1 Formulação e discretização.** Volumes finitos; acoplamento pressão-velocidade (SIMPLE, PISO); esquemas de interpolação.
- **TX-17.2 Malhas.** Estruturadas e não estruturadas; refinamento; qualidade; independência de malha.
- **TX-17.3 Turbulência em CFD.** RANS (k-ε, k-ω SST); LES; DES; funções de parede.
- **TX-17.4 Escoamento multifásico em CFD.** VOF; Euler-Euler; Euler-Lagrange; modelos de mudança de fase.
- **TX-17.5 Transferência de calor conjugada e radiação em CFD.**
- **TX-17.6 Aplicações.** Distribuição de ar em câmaras e salas; troca por portas e cortinas de ar; expositores abertos; estratificação em adegas; válvulas e ejetores; trocadores.
- **TX-17.7 Verificação e validação em CFD.** ASME V&V 20; incerteza numérica.
- **TX-17.8 Ferramentas e licenças.** OpenFOAM (GPL), SU2, programas comerciais. Nenhuma roda no celular: o app só consome resultados pré-calculados ou modelos reduzidos (TX-17.9).
- **TX-17.9 Modelos reduzidos derivados de CFD.** POD; metamodelos; redes neurais treinadas com CFD.

### TX-18 · Acústica e vibrações · D3

- **TX-18.1 Fundamentos de acústica.** Pressão, potência e intensidade sonora; decibel; ponderações; bandas de oitava.
- **TX-18.2 Fontes de ruído em sistemas frigoríficos.** Compressores (pulsação, válvulas); ventiladores (ruído tonal na frequência de passagem das pás); ruído de expansão; escoamento bifásico; golpe de solenoides.
- **TX-18.3 Controle de ruído.** Absorção; isolamento; barreiras; silenciadores; amortecedores de pulsação.
- **TX-18.4 Vibrações mecânicas.** Frequências naturais; ressonância; isolamento (coxins, transmissibilidade); vibração de tubulações e fadiga; desbalanceamento; análise espectral para diagnóstico. *Liga com:* TX-44.5, TX-21.2.
- **TX-18.5 Normas e limites.** ABNT NBR 10152; ISO 3744 e 3745; EN 12102; ISO 10816 e ISO 20816. *No app:* LAC-32.
- **TX-18.6 Termoacústica.** Motores e refrigeradores termoacústicos (Swift). *Liga com:* TX-37.5.
- **TX-18.7 Diagnóstico acústico.** Detecção de vazamento por ultrassom; ruído de rolamentos; ruídos característicos de falhas.

---

## 6. Grande área IV · Materiais e mecânica

### TX-19 · Ciência dos materiais · D3

- **TX-19.1 Estrutura e propriedades.** Ligações; cristais e defeitos; diagramas de fases (incluindo Cu-P das varetas de brasagem e Al-Si); tratamentos térmicos.
- **TX-19.2 Metais da refrigeração.** Cobre desoxidado com fósforo para tubos ACR; ligas de alumínio de aletas e microcanais; aços carbono e inoxidáveis; latão; incompatibilidade do cobre com a amônia; transição dúctil-frágil a baixa temperatura.
- **TX-19.3 Polímeros e elastômeros.** Compatibilidade com refrigerantes e óleos (inchamento, extração); mangueiras; vedações (HNBR, neoprene, EPDM); permeação.
- **TX-19.4 Materiais isolantes.** PIR, PUR, EPS, XPS, lã de rocha, lã de vidro, espuma elastomérica, aerogéis, painéis a vácuo; agentes de expansão; condutividade inicial e envelhecida; comportamento ao fogo. *No app:* CTE-002, LAC-15.
- **TX-19.5 Vidros.** Float; laminado; insulado; baixo emissivo; aquecido; propriedades ópticas e térmicas. *No app:* CTE-005, ADG-007.
- **TX-19.6 União de materiais.** Ligas de brasagem (Cu-P, Ag-Cu-Zn); fluxos; brasagem com purga de nitrogênio; união cobre-alumínio; uniões mecânicas (flange, prensagem).
- **TX-19.7 Corrosão e degradação.** Corrosão formicária; galvânica cobre-alumínio; ambientes marinhos e revestimentos de aletas; corrosão sob isolamento. *Liga com:* TX-10.5.
- **TX-19.8 Materiais funcionais.** Calóricos (magneto-, elasto-, baro-, eletrocalóricos) e termoelétricos. *Liga com:* TX-06.3, TX-06.4, TX-06.8.
- **TX-19.9 Materiais de mudança de fase.** Parafinas; sais hidratados; eutéticos; super-resfriamento e segregação.
- **TX-19.10 Compatibilidade com refrigerantes e óleos.** Ensaios de tubo selado; listas de compatibilidade dos fabricantes. *Liga com:* TX-31.7.
- **TX-19.11 Materiais a baixa temperatura.** Propriedades mecânicas e térmicas abaixo de −50 °C. *Liga com:* TX-36.5.
- **TX-19.12 Materiais em contato com alimentos.** Requisitos sanitários de superfícies e revestimentos.

### TX-20 · Tribologia e lubrificação · D3 · núcleo

- **TX-20.1 Atrito e desgaste.** Desgaste adesivo, abrasivo, por fadiga superficial e corrosivo; regimes de lubrificação limite, mista, elasto-hidrodinâmica e hidrodinâmica (curva de Stribeck).
- **TX-20.2 Lubrificantes de refrigeração.** Mineral, alquilbenzeno, POE, PVE, PAG, PAO; grau de viscosidade ISO; índice de viscosidade; ponto de fluidez; ponto de floculação; rigidez dielétrica. *No app:* FLU-005.
- **TX-20.3 Interação refrigerante-óleo.** Solubilidade e diluição; queda de viscosidade; espuma na partida; migração de refrigerante para o cárter e resistência de cárter; partida inundada. *Liga com:* TX-10.2, TX-11.6.
- **TX-20.4 Tribologia de compressores.** Mancais; pistão e cilindro; espirais; rotores de parafuso; palhetas e pistão rolante; perda de lubricidade sem cloro e aditivos; compressores sem óleo (mancais magnéticos e aerostáticos).
- **TX-20.5 Aditivos.** Antidesgaste; extrema pressão; antioxidantes; sequestrantes de ácido.
- **TX-20.6 Análise de óleo.** Acidez (TAN); umidade (Karl Fischer); metais de desgaste; cor e odor; testes de acidez de campo. *No app:* LAC-28.
- **TX-20.7 Gestão do óleo no sistema.** Separadores de óleo; retorno de óleo; equalização entre compressores em paralelo; troca de óleo em retrofit e resíduo admissível. *Liga com:* TX-13.8.

### TX-21 · Engenharia mecânica · D3

- **TX-21.1 Mecânica dos sólidos.** Tensão e deformação; critérios de escoamento (von Mises, Tresca); flambagem.
- **TX-21.2 Fadiga e fratura.** Curvas S-N; concentração de tensão; fadiga térmica; fadiga por vibração de tubos; fratura frágil a baixa temperatura.
- **TX-21.3 Vasos e tubulações sob pressão.** Pressão de projeto; espessura de parede (Barlow, Lamé); ensaios hidrostático e pneumático; dispositivos de alívio (válvula de segurança, plugue fusível, disco de ruptura) e seu dimensionamento (ISO 4126; EN 13136). *Liga com:* TX-45.2, TX-49.3 (NR-13).
- **TX-21.4 Elementos de máquinas.** Mancais; eixos; acoplamentos; correias; selos mecânicos.
- **TX-21.5 Máquinas de deslocamento positivo.** Cinemática de alternativos, scroll, parafuso, pistão rolante e palhetas; espaço morto e reexpansão; eficiência volumétrica; perdas em válvulas. *Liga com:* TX-30.3.
- **TX-21.6 Projeto mecânico de trocadores.** Expansão de tubos em aletas; juntas; dilatação térmica.
- **TX-21.7 Fabricação, montagem e ensaios.** Conformação e flangeamento de tubos; brasagem; limpeza; ensaios não destrutivos; detecção de vazamento por hélio.
- **TX-21.8 Dinâmica de rotores.** Balanceamento; velocidades críticas.
- **TX-21.9 Normas de tubos e conexões.** Tubos de cobre ACR (ASTM B280); medidas em polegadas e em milímetros; conexões de flange.

---

## 7. Grande área V · Eletricidade, eletrônica, controle e medição

### TX-22 · Engenharia elétrica · D3 · núcleo

- **TX-22.1 Circuitos.** Leis de Ohm e de Kirchhoff; corrente alternada monofásica e trifásica; fasores; potências ativa, reativa e aparente; fator de potência.
- **TX-22.2 Máquinas elétricas.** Motores de indução monofásicos (capacitor permanente, partida a capacitor, fase dividida; relés de partida e PTC); motores trifásicos; partida direta, estrela-triângulo e suave; motores síncronos de ímã permanente e BLDC; motores EC de ventiladores; motores de polos sombreados; circuito equivalente; escorregamento; classes de rendimento; classes de isolamento; protetor térmico interno.
  - *No app:* CTE-020 (motores) e a potência de ventiladores usada em CTE-025 (ACH-22).
- **TX-22.3 Diagnóstico elétrico de compressores e motores.** Resistência dos enrolamentos; isolamento (megômetro); corrente de rotor bloqueado; capacitores (IEC 60252); RLA, MCC e corrente de placa.
  - *No app:* CIC-012, ELE-001, ELE-002, DIA-006, ACH-11, LAC-13, PQ-08, PQ-22.
- **TX-22.4 Instalações elétricas.** ABNT NBR 5410; condutores; queda de tensão; disjuntores e curvas; dispositivos DR; aterramento; proteção contra surtos.
- **TX-22.5 Qualidade de energia.** Faixa de tensão (PRODIST, Módulo 8); desequilíbrio de tensão e redução de potência do motor (NEMA MG 1, a confirmar); harmônicos de inversores; afundamentos e transitórios.
- **TX-22.6 Proteção de motores.** Relés térmicos; falta e sequência de fase; monitores de fase (scroll trifásico girando ao contrário).
- **TX-22.7 Medições elétricas.** Alicate amperímetro (valor eficaz verdadeiro); multímetro; megômetro; analisador de energia; categorias de medição (CAT III e IV).
- **TX-22.8 Segurança elétrica.** NR-10; choque e arco elétrico; descarga de capacitores; bloqueio e etiquetagem. *Liga com:* TX-45.3.
- **TX-22.9 Tarifação e energia.** Estruturas tarifárias; demanda contratada. *Liga com:* TX-42.5.

### TX-23 · Eletrônica analógica e digital · D3

- **TX-23.1 Componentes.** Resistores, capacitores, indutores, diodos, transistores, amplificadores operacionais.
- **TX-23.2 Condicionamento de sinais de sensores.** Ponte de Wheatstone; amplificação; filtros anti-aliasing; linearização de NTC (Steinhart-Hart, modelo β); RTD (Callendar-Van Dusen); termopares e compensação de junta fria.
- **TX-23.3 Conversão analógico-digital.** Resolução; amostragem (Nyquist); ruído de quantização; número efetivo de bits.
- **TX-23.4 Eletrônica digital e microcontroladores.** Lógica; firmware de controladores digitais; memória; cão de guarda (*watchdog*).
- **TX-23.5 Comunicações.** UART; RS-485; Modbus RTU; CAN; I²C e SPI; Bluetooth Low Energy (GATT); Wi-Fi; LoRa. *No app:* leitura de manifold e vacuômetro por BLE.
- **TX-23.6 Compatibilidade eletromagnética.** Interferência de inversores em sensores; blindagem e aterramento.
- **TX-23.7 Falhas eletrônicas típicas.** Sensor aberto ou em curto e os códigos de erro dos controladores; deriva; umidade em conectores.
- **TX-23.8 Placas de controle de ar-condicionado inverter.** Arquitetura; termistores de descarga e de serpentina; códigos de erro por fabricante. *No app:* LAC-06, PQ-18.

### TX-24 · Eletrônica de potência · D3

- **TX-24.1 Dispositivos.** IGBT; MOSFET de silício, SiC e GaN; diodos rápidos; módulos IPM.
- **TX-24.2 Retificação e correção de fator de potência.** PFC ativo e passivo; barramento CC.
- **TX-24.3 Inversores.** PWM e modulação vetorial; controle V/f; controle orientado ao campo; controle sem sensor de motores BLDC e PMSM; enfraquecimento de campo.
- **TX-24.4 Acionamento de compressores, ventiladores e bombas de velocidade variável.**
- **TX-24.5 Perdas e térmica de semicondutores.** Dissipadores; resfriamento do inversor pelo próprio refrigerante.
- **TX-24.6 Harmônicos, interferência e filtros.** *Liga com:* TX-22.5.
- **TX-24.7 Diagnóstico de inversores.** Sobrecorrente; sobretensão no barramento; falha de módulo; sensores de corrente.
- **TX-24.8 Acionamento de válvulas eletrônicas.** Motor de passo; válvulas pulsadas (PWM). *Liga com:* TX-30.6.

### TX-25 · Teoria de controle · D4 · núcleo

- **TX-25.1 Modelagem de sistemas de controle.** Funções de transferência; espaço de estados; linearização; tempo morto; modelos de primeira ordem com atraso.
  - *Âncoras:* atraso de transporte do bulbo da VET; constante de tempo do sensor.
- **TX-25.2 Controle clássico.** Liga-desliga com histerese; P, PI, PID; sintonia (Ziegler-Nichols, SIMC de Skogestad, IMC); anti-windup.
  - *No app:* CTL-002, CTL-003.
- **TX-25.3 Estabilidade.** Critérios de Routh-Hurwitz e de Nyquist; margens de ganho e de fase; lugar das raízes; oscilação da VET como problema de estabilidade.
  - *Âncoras:* linha de superaquecimento mínimo estável (MSS, Huelle, 1972).
  - *No app:* SIM-002, ACH-19, LAC-26, PQ-15.
- **TX-25.4 Controle de superaquecimento.** VET (elemento termostático, cargas do bulbo líquida, gasosa e cruzada, MOP, equalização interna e externa); VEE com controle PID ou adaptativo; busca do superaquecimento mínimo estável.
  - *No app:* DIA-013, F-001.
- **TX-25.5 Controle de capacidade.** Liga-desliga; desvio de gás quente; descarregadores; velocidade variável; scroll modulado; centrais com vários compressores; pressão de sucção flutuante.
- **TX-25.6 Controle da pressão de condensação.** Ventiladores por pressão; inundação do condensador (*flooded head*); pressão de condensação flutuante.
- **TX-25.7 Controle de degelo.** Por tempo; por temperatura; sob demanda; detecção de geada (Δp do ar, ΔT, sensores capacitivos e ópticos). *Liga com:* TX-15.4.
- **TX-25.8 Controle avançado.** Controle preditivo (MPC); desacoplamento multivariável; controle robusto e adaptativo; lógica difusa; aprendizado por reforço (*pesquisa emergente*).
- **TX-25.9 Controle digital.** Discretização; amostragem; implementação em microcontrolador.
- **TX-25.10 Lógica dos controladores comerciais.** Máquinas de estado; parâmetros; atrasos de proteção; tempo mínimo desligado; alarmes.
  - *No app:* CTL-001, CTL-002, CTL-003.
- **TX-25.11 Controle de umidade.** Desumidificação com reaquecimento; controle de UR em câmaras e adegas.

### TX-26 · Automação industrial e sistemas conectados · D3

- **TX-26.1 CLPs e controladores dedicados.** IEC 61131-3.
- **TX-26.2 Redes e protocolos.** Modbus; BACnet; LonWorks; KNX; MQTT; OPC UA.
- **TX-26.3 Supervisão.** SCADA; sistemas de automação predial; telemetria; registro de dados. *No app:* gravação e datalog.
- **TX-26.4 Monitoramento remoto e gêmeos digitais.** Registradores de temperatura; alarmes; rastreio da cadeia do frio.
- **TX-26.5 Segurança cibernética de sistemas de controle.** IEC 62443.
- **TX-26.6 Semântica de dados de edificações.** Project Haystack; Brick Schema. *Liga com:* TX-48.1 (ontologia da BCCT).
- **TX-26.7 Instrumentação de campo conectada.** Manifolds e vacuômetros com BLE; protocolos proprietários; integridade e taxa de dados.

### TX-27 · Metrologia · D4 · núcleo

- **TX-27.1 Vocabulário e fundamentos.** VIM (JCGM 200); mensurando; exatidão, precisão e resolução; repetibilidade e reprodutibilidade; rastreabilidade; o SI revisado em 2019.
  - *No app:* MET-001.
- **TX-27.2 Incerteza de medição.** GUM (JCGM 100): avaliação tipo A e tipo B, incerteza combinada e expandida, fator de abrangência; Monte Carlo (JCGM 101); incerteza de grandezas calculadas (SA, SR, CTOA, DTD).
  - *No app:* ACH-03, LAC-03, PQ-01.
- **TX-27.3 Calibração.** Cadeia de rastreabilidade; laboratórios acreditados (Rede Brasileira de Calibração, ISO/IEC 17025); intervalos de calibração; verificação de campo (ponto de gelo, comparação entre pinças).
- **TX-27.4 Temperatura.** ITS-90; termopares; RTD; termistores NTC; infravermelho e emissividade; erros de instalação (contato com o tubo, condução pela haste, radiação, tempo de resposta).
  - *No app:* MET-005, LAC-12.
- **TX-27.5 Pressão e vácuo.** Manômetros de Bourdon e suas classes (EN 837-1); transdutores piezorresistivos e capacitivos; pressão absoluta pela altitude e pelo tempo; vacuômetros Pirani, de termistor e capacitivos; dependência do gás na leitura do Pirani.
  - *No app:* MET-002, MET-003, MET-004, MET-008, ACH-10.
- **TX-27.6 Outras grandezas.** Vazão; velocidade do ar; umidade; energia elétrica; massa (balança de carga de fluido).
- **TX-27.7 Regime e estabilidade da medição.** Critérios de regime; tempo de resposta; amostragem e média.
  - *No app:* MET-005, MET-007, VAC-004, LAC-12.
- **TX-27.8 Ensaios normalizados de equipamentos.** ASHRAE 37; ASHRAE 41.x; ISO 5151; ISO 13253; EN 14511; ISO 16358; AHRI 210/240; AHRI 540 e EN 13771 (compressores); ASHRAE 72 e ISO 23953 (expositores); IEC 62552 (refrigeradores domésticos).
- **TX-27.9 Metrologia legal no Brasil.** Inmetro e regulamentos de instrumentos.

### TX-28 · Instrumentação e sensores · D3 · núcleo

- **TX-28.1 Princípios de transdução e tipos de sensores.** Temperatura; pressão; umidade; vazão; nível; corrente; tensão; vibração; detecção de gases (infravermelho NDIR, semicondutor, eletroquímico para amônia); oxigênio.
- **TX-28.2 Instrumentos do técnico.** Manifold analógico e digital; vacuômetro; balança; detectores de vazamento (eletrônico, ultrassom, bolhas, corante UV, mistura de nitrogênio com hidrogênio); termômetros e pinças; alicate; câmera termográfica; anemômetro; psicrômetro; boroscópio.
- **TX-28.3 Dinâmica de sensores e aquisição de dados.** Resposta no tempo; filtragem; taxas de amostragem.
- **TX-28.4 Sensores virtuais.** Estimativa de vazão de refrigerante pelo mapa do compressor; capacidade pelo lado do ar; outras grandezas não medidas (Li e Braun). *Liga com:* TX-46.2.
- **TX-28.5 Instrumentos conectados.** BLE e integridade de dados. *Liga com:* TX-26.7.
- **TX-28.6 Detecção de refrigerante para segurança.** Limiares de alarme e posição dos detectores (ISO 5149, EN 378). *Liga com:* TX-45.1.

---

## 8. Grande área VI · Energia, refrigeração e climatização

### TX-29 · Engenharia térmica e de energia · D3

- **TX-29.1 Análise energética e exergética de sistemas.** Balanços; destruição de exergia por componente; eficiência de segunda lei. *Liga com:* TX-07.6.
- **TX-29.2 Termoeconomia.** Custo exergético; otimização de custo e desempenho.
- **TX-29.3 Ciclos de potência.** Rankine, Brayton, ciclo orgânico de Rankine (ORC); a base comum com os ciclos frigoríficos reversos.
- **TX-29.4 Cogeração e trigeração.** Calor rejeitado acionando chillers de absorção.
- **TX-29.5 Recuperação de calor.** Dessuperaquecedores para água quente; recuperação em centrais de supermercado.
- **TX-29.6 Armazenamento térmico.** Banco de gelo; água gelada; materiais de mudança de fase; gestão da demanda. *Liga com:* TX-19.9.
- **TX-29.7 Redes de distrito.** Resfriamento e aquecimento distrital; redes de baixa temperatura (*5ª geração*).
- **TX-29.8 Integração de processos.** Análise *pinch*.
- **TX-29.9 Solar térmico e resfriamento solar.**

### TX-30 · Engenharia frigorífica: ciclos, componentes e sistemas · D4 · núcleo

Disciplina central do app. Concentra cerca de 50 dos 130 itens inventariados em BCCT-02 (distribuição completa em BCCT-10 §3).

- **TX-30.1 Ciclo teórico e real.**
  - Ciclo de Carnot reverso; ciclo padrão de compressão de vapor; ciclo real com superaquecimento, subresfriamento e perdas de carga; efeito frigorífico; trabalho específico; COP e EER; trocador intermediário líquido-sucção.
  - *Âncoras:* superaquecimento total e útil; subresfriamento; temperatura de descarga.
  - *No app:* CIC-001 a CIC-011, CIC-013, ACH-04, ACH-09, LAC-22, LAC-30, PQ-04, PQ-30.
- **TX-30.2 Arquiteturas de sistema.**
  - Simples estágio; duplo estágio com resfriamento intermediário (tanque *flash* aberto ou fechado, economizador); cascata; sistemas multievaporadores com válvula de pressão de evaporação; centrais de supermercado (*rack*); recirculação de líquido por bomba; inundados; *multi-split* e VRF; sistemas transcríticos de CO₂ (*booster*, ejetor, compressão paralela); sistemas secundários (salmoura, glicol, CO₂ volátil).
  - *No app:* o simulador modela só o sistema simples (SIM-004 traz as faixas típicas por componente); arquiteturas como CO₂ transcrítico estão em LAC-07 e PQ-19.
- **TX-30.3 Compressores.**
  - Tipos: alternativo hermético, semi-hermético e aberto; rotativo de pistão rolante; scroll; parafuso simples e duplo; centrífugo; linear.
  - Desempenho: eficiências volumétrica, isentrópica e global; razão de compressão; mapas polinomiais de 10 coeficientes (AHRI 540, EN 12900).
  - Limites: envelope de operação; temperatura de descarga; superaquecimento mínimo; injeção de líquido e de vapor; óleo.
  - Seleção e falhas típicas: golpe de líquido; diluição do óleo; superaquecimento do motor; quebra de válvulas.
  - *No app:* SEL-004, SEL-005, SEL-006, SEL-008, CMP-001 a CMP-003, CIC-010, CIC-013, EQU-005, ACH-05, ACH-06, ACH-18, LAC-04, PQ-06, PQ-07.
- **TX-30.4 Condensadores.**
  - Tipos: ar (aletados, microcanais); água (casco-tubo, placas, coaxial); evaporativos; torres de resfriamento associadas.
  - Grandezas: diferença de temperatura de projeto; subresfriamento; incrustação; capacidade em função da temperatura do ar.
  - Falhas: sujeira; recirculação de ar quente; ventilador fraco; não condensáveis.
  - *No app:* SEL-009, EQU-007, CIC-004, ACH-07, PQ-07.
- **TX-30.5 Evaporadores.**
  - Tipos: aletados de convecção forçada e natural; placas; casco-tubo inundado e de expansão seca; *roll-bond*; tubos lisos.
  - Grandezas: diferença de temperatura (DT1, TD); passo de aletas e geada; distribuição de fluido (distribuidores tipo Venturi); fator de calor sensível.
  - Degelo: resistências elétricas; gás quente; ciclo reverso; água; ar.
  - *No app:* SEL-001, SEL-003, SEL-007, EQU-002, CIC-006, CIC-007, CTE-023, LAC-11, LAC-19, PQ-23, PQ-24.
- **TX-30.6 Dispositivos de expansão.**
  - Tubo capilar: dimensionamento; escoamento estrangulado; seleção por catálogo.
  - Orifício fixo; VET; VEE; válvula de pressão constante; boias de alta e de baixa; ejetores e expansores.
  - *No app:* SIM-003, EQU-004, CIC-011, DIA-013, ACH-12, LAC-14, LAC-26, PQ-09, PQ-15.
- **TX-30.7 Componentes auxiliares.**
  - Filtro secador (dessecantes: peneira molecular, alumina ativada; capacidade de água); visor de líquido com indicador de umidade; separador de óleo; acumulador de sucção; tanque de líquido; válvulas solenoide, de retenção, de quatro vias, reguladoras de pressão; pressostatos; termostatos; trocadores intermediários.
  - *No app:* CIC-008.
- **TX-30.8 Tubulação frigorífica.**
  - Dimensionamento de linhas de sucção, descarga, líquido e condensado; velocidades mínimas para arraste de óleo; sifões e linhas duplas de sucção; perda de carga em temperatura saturada equivalente; isolamento de linhas; suportes e dilatação.
  - *Liga com:* TX-12.6, TX-13.8. *No app:* EQU-006, LAC-09, LAC-10, PQ-21.
- **TX-30.9 Carga de fluido.**
  - Métodos: por massa (placa); por superaquecimento (gráfico de carga para orifício fixo); por subresfriamento (VET e VEE); por visor (método e limitações); carga adicional por metro de tubulação.
  - Inventário de fluido por componente; sobrecarga e falta de carga e seus sintomas; fluidos zeotrópicos carregados na fase líquida.
  - *No app:* CIC-003 e CIC-011 (base dos métodos por subresfriamento e por superaquecimento), ACH-12, LAC-14, PQ-09.
- **TX-30.10 Comissionamento, evacuação e testes.**
  - Teste de estanqueidade (nitrogênio, pressões de teste); evacuação (alvo em mícrons; teste de decaimento; triplo vácuo; vácuo com aquecimento); desidratação; quebra de vácuo com o fluido; verificação de partida; registros.
  - *No app:* VAC-001, VAC-002, VAC-003, VAC-006, MET-008, ACH-25, LAC-23, PQ-16.
- **TX-30.11 Operação em carga parcial e variável.**
  - Ciclagem liga-desliga e perdas de partida; coeficiente de degradação; velocidade variável; IPLV/NPLV; SEER e CSPF (ISO 16358); influência de temperatura externa.
  - *No app:* EQU-001, EQU-003, LAC-33, PQ-30.
- **TX-30.12 Modelagem de sistemas e componentes.**
  - Modelos de regime permanente (por componente, sistema acoplado); modelos dinâmicos (fronteira móvel, volumes finitos); modelos de carga de fluido; bibliotecas abertas (a confirmar: ACHP, Modelica TIL e outras).
  - *Liga com:* TX-04, TX-50. *No app:* EQU-001 a EQU-007 (equalização de componentes), SIM-001 a SIM-004, ACH-02, ACH-16.
- **TX-30.13 Física das falhas do sistema frigorífico.**
  - Assinaturas físicas de falta e excesso de carga, restrição, não condensáveis, condensador sujo, evaporador sujo ou com geada, compressor ineficiente, VET com defeito, umidade, óleo em excesso; superposição de falhas.
  - *Liga com:* TX-46 (o diagnóstico usa esta física). *No app:* DIA-007, DIA-012, DIA-010, ACH-01, LAC-31, PQ-29.
- **TX-30.14 Carga térmica de refrigeração (câmaras, túneis, adegas).**
  - Parcelas: transmissão; infiltração (abertura de portas, cortinas, antecâmaras); produto (resfriamento, congelamento, subresfriamento, calor de respiração); embalagem; pessoas; iluminação; motores de ventiladores; degelo; fatores de segurança; tempo de operação diário.
  - Métodos de referência: ASHRAE Refrigeration, capítulo de cargas térmicas (a confirmar o número na edição atual); métodos de fabricantes; métodos de infiltração (Gosney-Olama, ASHRAE).
  - *Liga com:* TX-14, TX-15, TX-16, TX-39.
  - *No app:* CTE-012 a CTE-014, CTE-017 a CTE-027, ADG-006, ADG-009, ADG-011, ACH-13, ACH-14, ACH-22, LAC-15 a LAC-20, PQ-10, PQ-11, PQ-13.

### TX-31 · Fluidos refrigerantes · D4 · núcleo

- **TX-31.1 Classificação e nomenclatura.** ASHRAE 34 e ISO 817: numeração (R-xxx, séries 400 e 500, 600 e 700), letras de isômeros, sufixos de misturas.
  - *No app:* FLU-001.
- **TX-31.2 Gerações históricas.** Naturais (século XIX) → CFC → HCFC → HFC → HFO e naturais de volta; as razões de cada transição.
- **TX-31.3 Famílias.**
  - HFC (R-134a, R-32, R-125, R-143a); HFO (R-1234yf, R-1234ze(E), R-1233zd(E), R-1336mzz(Z)).
  - Naturais: amônia (R-717), CO₂ (R-744), hidrocarbonetos (R-290, R-600a, R-1270), água (R-718), ar (R-729).
- **TX-31.4 Misturas.** Azeotrópicas, quase azeotrópicas e zeotrópicas; *glide*; temperaturas de bolha e de orvalho; fracionamento em vazamentos; recomposição da carga. *Liga com:* TX-10.2.
  - *No app:* FLU-001, TER-004, TER-005, ACH-04, LAC-05, PQ-02.
- **TX-31.5 Propriedades termofísicas para ciclos.** Fonte de referência e modelo de cada fluido. *Liga com:* TX-11. *No app:* TER-001 a TER-008, ACH-15, LAC-29, PQ-14.
- **TX-31.6 Segurança dos fluidos.** Toxicidade (A/B) e inflamabilidade (1, 2L, 2, 3); LFL; calor de combustão; velocidade de queima; limites de carga em espaços ocupados (ISO 5149, EN 378, IEC 60335-2-40 e -2-89); ATEL/ODL. *Liga com:* TX-45.1. *No app:* FLU-004, LAC-01, PQ-17.
- **TX-31.7 Compatibilidade química.** Com óleos, materiais e umidade; estabilidade térmica; formação de ácidos. *Liga com:* TX-19.10, TX-20.3. *No app:* FLU-005, LAC-28.
- **TX-31.8 Impacto ambiental.** ODP; GWP (horizonte de 100 anos; valores do IPCC AR4, AR5 e AR6 diferem e as regulamentações citam versões diferentes); TEWI e LCCP; produtos de degradação atmosférica (TFA). *Liga com:* TX-41.
  - *No app:* FLU-002, FLU-003, ACH-24.
- **TX-31.9 Regulamentação.** Protocolo de Montreal e Emenda de Kigali; programa brasileiro (PBH, cronograma de eliminação de HCFC); regulamento europeu de gases fluorados (*F-gas*); AIM Act (EUA). *No app:* LAC-25, PQ-27.
- **TX-31.10 Seleção de fluido.** Critérios termodinâmicos, de segurança, ambientais, econômicos e de disponibilidade; capacidade volumétrica; temperatura de descarga; pressões.
- **TX-31.11 Retrofit e substituição.** Procedimentos; *drop-in* versus retrofit; troca de óleo; ajuste de VET; rotulagem.
- **TX-31.12 Gestão do ciclo de vida.** Recolhimento; reciclagem; regeneração; destinação; contaminação de cilindros; fluidos falsificados (*pesquisa emergente* em detecção de campo).

### TX-32 · Refrigeração doméstica · D3 · núcleo

- **TX-32.1 Refrigeradores e congeladores.** Arquiteturas (*frost free*, degelo manual, duplex, inverter); circuito típico com capilar e trocador com a sucção; condensador de parede (*skin*) e de arame; *anti-sweat*.
- **TX-32.2 Compressores domésticos.** Alternativos de baixa capacidade; velocidade variável; compressores lineares.
- **TX-32.3 Isolamento e gabinete.** Espuma; painéis a vácuo; vedação de portas.
- **TX-32.4 Controle.** Termostatos eletromecânicos; placas eletrônicas; *damper*; degelo.
- **TX-32.5 Ensaios e eficiência.** IEC 62552; Programa Brasileiro de Etiquetagem (Inmetro, Procel).
- **TX-32.6 Fluidos.** R-600a; R-134a legado; R-12 histórico.
- **TX-32.7 Falhas típicas.** Capilar obstruído; vazamento no evaporador de alumínio; *thermal* do compressor; borracha da porta; dreno entupido.
- **TX-32.8 Bebedouros e máquinas de gelo.** Ciclos de colheita; incrustação.

### TX-33 · Refrigeração comercial · D3 · núcleo

- **TX-33.1 Expositores.** Plug-in e remotos; abertos e fechados; cortinas de ar; condições de ensaio (ISO 23953).
- **TX-33.2 Câmaras frigoríficas.** Resfriados e congelados; painéis; portas; antecâmaras; pressão negativa e válvulas de alívio de pressão do painel.
- **TX-33.3 Centrais de supermercado.** Racks; distribuição; recuperação de calor; CO₂ transcrítico; cascata.
- **TX-33.4 Unidades condensadoras.** Seleção casada com evaporador.
- **TX-33.5 Máquinas de gelo e de sorvete; chopeiras; vending.**
- **TX-33.6 Controle e monitoramento comercial.** Controladores digitais; registradores; alarmes.
  - *No app:* CTL-001 a CTL-003.
- **TX-33.7 Manutenção comercial.** Rotinas; limpeza; inspeção de degelo.
- **TX-33.8 Adegas climatizadas.** Necessidades do vinho; umidade; vibração; luz.
  - *Liga com:* TX-40.1. *No app:* ADG-001 a ADG-011, ACH-08, PQ-12 (implementação do ecossistema pausada, ver CLAUDE.md).

### TX-34 · Refrigeração industrial · D3 · núcleo

- **TX-34.1 Sistemas com amônia.** Recirculação por bomba; inundados; separadores de líquido; purga de não condensáveis; drenagem de óleo; tratamento de água no condensador evaporativo.
- **TX-34.2 Sistemas com CO₂.** Cascatas NH₃/CO₂; CO₂ como fluido secundário volátil. *No app:* TER-008, LAC-07, PQ-19.
- **TX-34.3 Túneis e congeladores contínuos.** Ar forçado; espirais; IQF; placas; criogênico. *Liga com:* TX-39.4.
- **TX-34.4 Armazéns frigoríficos.** Grandes câmaras; congelamento do solo e aquecimento do piso; atmosfera controlada.
- **TX-34.5 Resfriamento de processo.** Chillers industriais; água gelada; salmouras; refrigeração de bebidas e laticínios.
- **TX-34.6 Patinação e pistas de gelo.**
- **TX-34.7 Segurança de instalações de amônia.** ABNT NBR 16069; NR-36 (abate e processamento de carnes); ventilação; detecção; salas de máquinas; planos de emergência. *No app:* LAC-07, PQ-19.
- **TX-34.8 Compressores industriais.** Parafuso com válvula de corrediça; alternativos de grande porte; economizadores.

### TX-35 · Climatização e AVAC · D3 · núcleo

- **TX-35.1 Carga térmica de edificações.** Métodos: balanço térmico, séries temporais radiantes; ganho solar; ocupação; equipamentos; ventilação. *Liga com:* TX-14.10. *No app:* LAC-08, PQ-20.
- **TX-35.2 Sistemas.** Janela; split *hi-wall*, piso-teto, cassete, duto; multi-split; VRF; self-contained; *rooftop*; chillers com fan-coils; sistemas de água condensada.
- **TX-35.3 Distribuição de ar.** Dutos (método de igual atrito, recuperação estática); difusores; insuflamento e retorno; jatos.
- **TX-35.4 Qualidade do ar interior.** Taxas de ventilação (ABNT NBR 16401-3, ASHRAE 62.1); filtragem (ISO 16890, que substituiu as classes G, M e F da EN 779); CO₂ como indicador; manutenção (PMOC, Lei 13.589/2018). *No app:* LAC-24, PQ-27.
- **TX-35.5 Conforto térmico.** PMV/PPD (ISO 7730, ASHRAE 55); conforto adaptativo. *Liga com:* TX-16.8.
- **TX-35.6 Ambientes especiais.** Salas limpas; hospitais (ABNT NBR 7256); data centers (envelopes ASHRAE TC 9.9); laboratórios.
- **TX-35.7 Ar-condicionado inverter.** Princípios; diagnóstico de placas; ciclo reverso e degelo em bomba de calor. *No app:* LAC-06, PQ-18.
- **TX-35.8 Instalação de splits.** Distâncias máximas e desníveis; carga adicional; dreno; suporte; vácuo.
  - *No app:* VAC-001 a VAC-006.
- **TX-35.9 Desempenho sazonal e etiquetagem.** IDRS e CSPF; Inmetro; Procel. *No app:* LAC-33.
- **TX-35.10 Ar-condicionado automotivo.** R-134a e R-1234yf; compressores de deslocamento variável; veículos elétricos e bomba de calor.

### TX-36 · Criogenia · D3

- **TX-36.1 Ciclos de liquefação.** Linde-Hampson; Claude; Collins; cascata de misturas.
- **TX-36.2 Criorrefrigeradores.** Stirling; Gifford-McMahon; tubo de pulsação.
- **TX-36.3 Gases industriais.** Separação de ar; nitrogênio, oxigênio, argônio, hélio, hidrogênio (orto e para), GNL.
- **TX-36.4 Armazenamento criogênico.** Dewars; isolamento multicamadas; *boil-off*.
- **TX-36.5 Materiais e segurança em criogenia.** Fragilização; asfixia; sobrepressão.
- **TX-36.6 Aplicações.** Congelamento criogênico de alimentos (*Liga com:* TX-39.4); medicina; supercondutividade.
- **TX-36.7 Refrigeração a temperaturas ultra-baixas.** Diluição ³He-⁴He; desmagnetização adiabática.

### TX-37 · Tecnologias emergentes e alternativas de refrigeração · D3

- **TX-37.1 Absorção.** Pares brometo de lítio-água e água-amônia; simples, duplo e triplo efeito; cristalização. *Liga com:* TX-10.3.
- **TX-37.2 Adsorção.** Sílica gel e zeólitas com água; carvão ativado com metanol ou amônia.
- **TX-37.3 Ejetores.** Ciclos ejetores; ejetores em CO₂ transcrítico.
- **TX-37.4 Ciclos a gás.** Brayton reverso; ciclo de ar de aeronaves.
- **TX-37.5 Estado sólido.** Termoelétrico (Peltier; figura de mérito ZT); magnetocalórico; elastocalórico; barocalórico; eletrocalórico.
- **TX-37.6 Evaporativo direto e indireto.** Resfriamento evaporativo; ciclo Maisotsenko.
- **TX-37.7 Resfriamento radiativo diurno.**
- **TX-37.8 Tubo de vórtice.**
- **TX-37.9 Refrigeração termoacústica.** *Liga com:* TX-18.6.
- **TX-37.10 Dessecantes sólidos e líquidos.**

### TX-38 · Bombas de calor e recuperação de calor · D3

- **TX-38.1 Princípios.** COP de aquecimento; fonte e sumidouro; temperatura de equilíbrio.
- **TX-38.2 Fontes.** Ar; água; solo (geotérmica: trocadores verticais e horizontais); águas residuais.
- **TX-38.3 Aquecimento de água.** Bombas de calor de CO₂ para água sanitária; piscinas.
- **TX-38.4 Climas frios.** Injeção de vapor; degelo; capacidade a baixa temperatura.
- **TX-38.5 Bombas de calor industriais de alta temperatura.** Fluidos como R-1233zd(E) e R-1336mzz(Z); recompressão mecânica de vapor.
- **TX-38.6 Desempenho sazonal.** SCOP; normas de ensaio.
- **TX-38.7 Integração com fotovoltaica e armazenamento.**
- **TX-38.8 Recuperação de calor de sistemas frigoríficos.** Dessuperaquecimento para água quente; calor de condensação para aquecimento ambiente; bombas de calor acopladas a centrais. *Liga com:* TX-29.5, TX-33.3.

---

## 9. Grande área VII · Conservação, ambiente e energia

### TX-39 · Ciência de alimentos e conservação pelo frio · D4 · núcleo

- **TX-39.1 Composição e propriedades termofísicas de alimentos.**
  - Água, proteína, gordura, carboidrato, fibra e cinzas; massa específica, calor específico, condutividade e difusividade por composição (modelos de Choi e Okos); acima e abaixo do congelamento.
  - *Âncoras:* bases de dados de composição (USDA FoodData Central; Tabela Brasileira de Composição de Alimentos, TACO); ASHRAE Refrigeration, capítulo de propriedades térmicas de alimentos (número a confirmar).
  - *No app:* CTE-011, CTE-016, ACH-14, LAC-17, PQ-10.
- **TX-39.2 Ponto de congelamento inicial e água não congelada.**
  - Depressão crioscópica; fração de gelo em função da temperatura (Chen; Schwartzberg); água ligada; entalpia aparente no congelamento.
  - *No app:* CTE-011 (o modelo de Siebel não tem a fração de água não congelada; ACH-14).
- **TX-39.3 Resfriamento.** Tempo de meia e sete oitavos de resfriamento; fatores de forma; números de Biot; hidroresfriamento, ar forçado, vácuo, gelo.
  - *Liga com:* TX-14.3.
- **TX-39.4 Congelamento.** Equação de Plank e suas correções (Cleland e Earle; Pham); tempo de congelamento; congelamento rápido e cristalização; IQF; criogênico; placas. *Liga com:* TX-34.3, TX-36.6.
  - *No app:* CTE-013 (pull-down e regime), CTE-026 (túnel por lote).
- **TX-39.5 Descongelamento e têmpera.**
- **TX-39.6 Fisiologia pós-colheita.** Respiração (calor vital) em função da temperatura (Q₁₀); climatéricos e não climatéricos; etileno; injúria por frio; transpiração e perda de massa; atmosfera controlada e modificada.
  - *No app:* CTE-015, ACH-14, LAC-18, PQ-11.
- **TX-39.7 Condições de armazenamento.** Temperatura, UR e vida útil por produto; compatibilidade de armazenamento conjunto (odores, etileno).
  - *Âncoras:* tabelas do ASHRAE Refrigeration e do IIR (*Recommendations for the processing and handling of frozen foods*, a confirmar edição).
  - *No app:* CTE-024, CTE-016.
- **TX-39.8 Microbiologia e segurança dos alimentos.** Crescimento microbiano por temperatura; zona de perigo; *Listeria* a frio; legislação sanitária brasileira (RDC da ANVISA, a confirmar números vigentes); HACCP/APPCC.
- **TX-39.9 Cadeia do frio.** Logística; transporte refrigerado (acordo ATP para transporte internacional de perecíveis); rupturas e excursões de temperatura; indicadores tempo-temperatura.
- **TX-39.10 Qualidade e vida útil.** Cinética de degradação; modelos de Arrhenius; vida útil por temperatura (*TTT, time-temperature tolerance*).
- **TX-39.11 Embalagem.** Massa e calor específico de embalagens; barreira; influência no resfriamento.
  - *No app:* CTE-014.

### TX-40 · Conservação de outros bens perecíveis · D3

- **TX-40.1 Vinho.** Química do envelhecimento; temperatura e sua estabilidade; UR e rolha; luz; vibração; temperaturas de serviço por estilo; ponto de congelamento por teor alcoólico.
  - *No app:* ADG-001 a ADG-004, ACH-08, PQ-12.
- **TX-40.2 Bebidas.** Cerveja; chope; refrigerantes; carbonatação e temperatura.
- **TX-40.3 Flores e plantas.**
- **TX-40.4 Farmacêuticos e vacinas.** Faixa de 2 °C a 8 °C; ultracongelamento; boas práticas de armazenamento e distribuição; equipamentos qualificados (OMS PQS).
- **TX-40.5 Biológicos e biobancos.** Sangue e hemocomponentes; tecidos; criopreservação; refrigeradores de laboratório.
- **TX-40.6 Obras de arte, arquivos e acervos.** Climatização para conservação.
- **TX-40.7 Produtos químicos sensíveis à temperatura.**
- **TX-40.8 Charutos, chocolates e outros produtos de nicho.** Temperatura, UR e eflorescência.

### TX-41 · Engenharia ambiental e clima · D3

- **TX-41.1 Química atmosférica dos refrigerantes.** Ozônio estratosférico; tempo de vida atmosférico; radiação e forçamento radiativo; produtos de degradação (TFA, ácido trifluoroacético).
  - *No app:* FLU-002, FLU-003.
- **TX-41.2 Métricas climáticas.** GWP e GTP; horizontes de 20 e 100 anos; diferenças entre AR4, AR5 e AR6. *No app:* ACH-24.
- **TX-41.3 Emissões.** Vazamentos diretos; emissões indiretas (energia); TEWI e LCCP; fatores de emissão da rede elétrica brasileira.
- **TX-41.4 Análise de ciclo de vida.** ISO 14040 e 14044.
- **TX-41.5 Resíduos.** Recolhimento e destinação de fluidos; óleos usados; equipamentos (logística reversa, Política Nacional de Resíduos Sólidos).
- **TX-41.6 PFAS e regulação química emergente.** *Pesquisa emergente* e *controverso*: a classificação de certos HFO e HFC como PFAS em propostas regulatórias.
- **TX-41.7 Ruído ambiental e vizinhança.** *Liga com:* TX-18.5.
- **TX-41.8 Água.** Consumo de torres e condensadores evaporativos; legionela e tratamento de água.

### TX-42 · Eficiência energética e gestão de energia · D3

- **TX-42.1 Indicadores.** COP, EER, kW/TR, SEER, IDRS, CSPF, SCOP, SEPR, IPLV; conversões e armadilhas entre eles.
  - *No app:* EQU-001, LAC-33, PQ-30.
- **TX-42.2 Programas de etiquetagem.** PBE/Inmetro; Procel; requisitos mínimos de desempenho.
- **TX-42.3 Medidas de eficiência.** Velocidade variável; pressão de condensação flutuante; subresfriamento; recuperação de calor; manutenção (limpeza de trocadores); portas e cortinas.
- **TX-42.4 Medição e verificação.** IPMVP; linhas de base.
- **TX-42.5 Economia de engenharia.** Valor presente; *payback*; custo do ciclo de vida; tarifas.
- **TX-42.6 Gestão de energia.** ISO 50001.
- **TX-42.7 Eficiência de edificações.** Programas de etiquetagem de edificações (PBE Edifica, INI-C e INI-R).

### TX-43 · Meteorologia e climatologia aplicadas · D3

- **TX-43.1 Dados climáticos de projeto.** TBS e TBU coincidentes por percentil (0,4 %, 1 %, 2 %); ano meteorológico típico; extremos; ASHRAE Climatic Design Conditions; ABNT NBR 16401-1; normais climatológicas do INMET.
  - *No app:* LAC-21, PQ-26.
- **TX-43.2 Radiação solar.** Geometria solar; radiação direta e difusa; temperatura sol-ar.
  - *No app:* CTE-004.
- **TX-43.3 Temperatura do solo.** Amplitude amortecida com a profundidade (Kusuda-Achenbach).
  - *No app:* ADG-010, ACH-13.
- **TX-43.4 Microclima de instalação.** Recirculação; ilhas de calor; telhados; condensadoras em nichos.
- **TX-43.5 Previsão do tempo e reanálise como dado de entrada.** Incerteza da temperatura prevista versus medida; distância da estação.
  - *No app:* MET-006, ACH-21.
- **TX-43.6 Altitude e pressão atmosférica.** Atmosfera padrão; variação barométrica do dia.
  - *No app:* MET-002, SEL-002.
- **TX-43.7 Mudança climática.** Tendências de temperatura de projeto; consequências para dimensionamento.

---

## 10. Grande área VIII · Sistemas, confiabilidade, segurança e conhecimento

### TX-44 · Engenharia de confiabilidade e manutenção · D3

- **TX-44.1 Fundamentos.** Confiabilidade, disponibilidade, mantenabilidade; MTBF e MTTR; curva da banheira (e suas críticas). *Liga com:* TX-02.8.
- **TX-44.2 Análise de falhas.** FMEA e FMECA; árvore de falhas (FTA); árvore de eventos; análise de causa raiz (5 porquês, Ishikawa).
- **TX-44.3 Estratégias de manutenção.** Corretiva, preventiva, preditiva, baseada em condição; manutenção centrada em confiabilidade (RCM; SAE JA1011).
- **TX-44.4 Dados de falha de equipamentos de refrigeração.** Taxas de falha de compressores e componentes; causas dominantes (a confirmar fontes: estudos de fabricantes e bases como OREDA).
- **TX-44.5 Planos de manutenção.** PMOC; rotinas de fabricantes; periodicidades. *Liga com:* TX-35.4.
- **TX-44.6 Gestão de ativos.** ISO 55000.
- **TX-44.7 Vida útil e substituição.** Envelhecimento de isolamento elétrico; degradação de trocadores; decisão reparar ou trocar.

### TX-45 · Engenharia de segurança · D3 · núcleo

- **TX-45.1 Segurança dos fluidos.**
  - Limites de carga por classe e por ambiente; ventilação; detecção; zonas classificadas; LFL e fontes de ignição; amônia (toxicidade, IDLH); CO₂ (asfixia; limites de exposição).
  - *Âncoras:* ISO 5149; EN 378; ASHRAE 15 e 34; IEC 60335-2-24, -2-40 e -2-89; ABNT NBR 16069 (a confirmar a edição vigente); ABNT NBR IEC 60079 para atmosferas explosivas.
  - *No app:* FLU-004, LAC-01, PQ-17.
- **TX-45.2 Segurança de pressão.** Pressões de projeto; dispositivos de alívio; ensaios; NR-13 (vasos de pressão). *Liga com:* TX-21.3.
- **TX-45.3 Segurança elétrica.** NR-10. *Liga com:* TX-22.8.
- **TX-45.4 Segurança no trabalho do técnico.** Trabalho em altura (NR-35); espaços confinados (NR-33); queimaduras por frio e por brasagem; cilindros; manuseio de nitrogênio; recolhimento de fluidos inflamáveis; EPI.
- **TX-45.5 Segurança funcional.** IEC 61508 e 61511; níveis de integridade de segurança (SIL); intertravamentos.
- **TX-45.6 Gerenciamento de risco.** Matrizes de risco; HAZOP; análise de consequências de vazamento (dispersão de gases pesados e inflamáveis).
- **TX-45.7 Fogo.** Comportamento ao fogo de isolantes; painéis PIR e EPS; compartimentação.
- **TX-45.8 Segurança das orientações do app.** O que o app pode e não pode orientar; avisos obrigatórios; responsabilidade técnica (ART); limites de uma ferramenta de apoio.
  - *Liga com:* BCCT-08 §1.1.

### TX-46 · Detecção e diagnóstico de falhas · D4 · núcleo

- **TX-46.1 Fundamentos.** Falha, defeito e sintoma; detecção, isolamento e identificação; residuais; observabilidade e diagnosticabilidade; falhas múltiplas e simultâneas.
  - *Âncoras:* revisões de FDD em HVAC&R (Katipamula e Brambley, 2005, partes I e II; Kim e Katipamula, 2018).
- **TX-46.2 Métodos baseados em modelos físicos.** Modelos de referência sem falha; residuais desacoplados (Li e Braun, *decoupling-based FDD*); sensores virtuais.
  - *Liga com:* TX-28.4, TX-30.12.
- **TX-46.3 Métodos baseados em regras e conhecimento.** Tabelas de sintomas e causas; regras de especialista; árvores de decisão; a matriz de falhas do app como caso.
  - *Âncoras:* regras de diagnóstico de fabricantes (gráficos de carga por superaquecimento); protocolos de campo (ex.: ACCA Standard 5 / ANSI QI de instalação, a confirmar a aplicabilidade).
  - *No app:* DIA-001 a DIA-013, ACH-01, ACH-09, LAC-30, LAC-31, PQ-04, PQ-29.
- **TX-46.4 Métodos baseados em dados.** Classificadores; redes neurais; árvores e florestas; aprendizado não supervisionado; necessidade de dados rotulados; desequilíbrio de classes. *Liga com:* TX-47.3.
- **TX-46.5 Métodos probabilísticos.** Redes bayesianas; razão de verossimilhança; prioris por tipo de equipamento; atualização sequencial com testes; incerteza de medição como verossimilhança.
  - *Liga com:* TX-02.1, TX-02.3. *No app:* DIA-008, DIA-011, ACH-03, ACH-17, PQ-05.
- **TX-46.6 Avaliação de FDD.** Conjuntos de dados de referência (dados de falhas implantadas em laboratório; a confirmar acesso e licença); métricas (taxa de falsos alarmes, de não detecção, de diagnóstico errado); protocolos de avaliação (ex.: métodos propostos pelo NIST e por Yuill e Braun para FDD de equipamentos unitários); matriz de confusão.
  - *No app:* LAC-02, ACH-17.
- **TX-46.7 Diagnóstico interativo.** Testes de confirmação escolhidos pelo ganho de informação; diálogo com o técnico; contestação de hipóteses.
  - *No app:* DIA-011, DIA-013, IA-001.
- **TX-46.8 Prognóstico e vida remanescente.** Degradação lenta (sujeira, perda gradual de carga); tendências.
- **TX-46.9 Diagnóstico por domínio.** Ciclo frigorífico; elétrica; controle e sensores; ar e água; câmaras (portas, degelo); inverter. *Liga com:* TX-22.3, TX-23.7, TX-24.7.
- **TX-46.10 Simulação de falhas.** Geração de sintomas por modelo físico; consistência entre simulador e diagnóstico.
  - *No app:* SIM-001, SIM-002, ACH-02, ACH-19.
- **TX-46.11 Explicabilidade do diagnóstico.** Por que esta causa; que evidência mudaria a conclusão.

### TX-47 · Inteligência artificial aplicada à engenharia · D3

- **TX-47.1 Modelos de linguagem.** Capacidades e limites; alucinação; calibração da confiança; janelas de contexto.
- **TX-47.2 Recuperação aumentada (RAG) e ancoragem.** Busca lexical e semântica; citação obrigatória; resposta "fora da base"; avaliação da fidelidade às fontes. *Liga com:* TX-48.
  - *No app:* IA-001, IA-003, ACH-20, LAC-27, PQ-28.
- **TX-47.3 Aprendizado de máquina clássico.** Regressão; classificação; validação cruzada; sobreajuste. *Liga com:* TX-02.4, TX-46.4.
- **TX-47.4 Visão computacional.** Leitura de mostradores e visores (OCR); qualidade de imagem; verificação humana.
  - *No app:* MET-009, IA-002.
- **TX-47.5 Avaliação de sistemas de IA.** Conjuntos de perguntas de referência; métricas; avaliação humana; regressões.
- **TX-47.6 IA no dispositivo.** Modelos pequenos; quantização; restrições de memória e energia (*pesquisa emergente* para este uso).
- **TX-47.7 Governança e riscos.** Concordância entre IAs não é validação; vieses; privacidade (LGPD); transparência.
  - *Liga com:* BCCT-06 §4.5.

### TX-48 · Engenharia do conhecimento e informação científica · D3

- **TX-48.1 Ontologias e taxonomias.** Classes, relações e propriedades; poli-hierarquia; tesauros (SKOS); OWL e RDF como referência conceitual; ontologias de engenharia existentes (QUDT para unidades; Brick e Haystack para edificações).
  - *No app:* a própria BCCT; ver BCCT-12 §4.
- **TX-48.2 Representação de conhecimento.** Regras; quadros; grafos; lógica; incerteza.
- **TX-48.3 Proveniência e rastreabilidade.** Modelo W3C PROV como referência; citação com página; versões. *No app:* LAC-34.
- **TX-48.4 Qualidade da informação.** Níveis de evidência; revisão por pares; conflitos de fonte. *Liga com:* BCCT-06 §3.6.
- **TX-48.5 Recuperação da informação.** Índices invertidos; normalização de texto em português (acentos, plural, sinônimos técnicos); ranqueamento. *Liga com:* BCCT-12 §9.
- **TX-48.6 Terminologia técnica.** Glossários; equivalências português-inglês; siglas; termos regionais do Brasil ("gás" por fluido, "manifold" por conjunto manométrico).
- **TX-48.7 Direitos autorais e licenças.** Lei 9.610/1998; licenças abertas (CC, MIT); dados públicos; normas protegidas. *Liga com:* BCCT-11 §3.7.
- **TX-48.8 Bibliometria e revisão sistemática.** Estratégias de busca; PRISMA; avaliação de qualidade de estudos.

### TX-49 · Normalização, regulação e legislação técnica · D3

- **TX-49.1 Sistema de normalização.** ISO, IEC, CEN, ABNT, ASHRAE, AHRI, ANSI; diferença entre norma voluntária, regulamento técnico e lei; como as normas são citadas e licenciadas.
- **TX-49.2 Normas de projeto e segurança de sistemas frigoríficos.** ISO 5149; EN 378; ASHRAE 15; ABNT NBR 16069. *Liga com:* TX-45.1.
- **TX-49.3 Normas regulamentadoras brasileiras (NR).** NR-10, NR-12, NR-13, NR-33, NR-35, NR-36.
- **TX-49.4 Normas de climatização no Brasil.** ABNT NBR 16401 (partes 1 a 3); NBR 16655 (instalação de splits, a confirmar escopo e partes); NBR 13971 (manutenção); PMOC; ANVISA RE 9/2003.
  - *No app:* LAC-24, PQ-27.
- **TX-49.5 Normas de ensaio e desempenho.** *Liga com:* TX-27.8.
- **TX-49.6 Regulação ambiental de fluidos.** *Liga com:* TX-31.9.
- **TX-49.7 Certificação e etiquetagem.** Inmetro; portarias de conformidade.
- **TX-49.8 Normas de qualificação profissional.** Certificação de técnicos para manuseio de fluidos; programas de capacitação.
- **TX-49.9 Acompanhamento de revisões.** Normas canceladas e substituídas; vigência; impacto de mudança de edição em regras do app.

### TX-50 · Simulação computacional de sistemas · D3

- **TX-50.1 Simulação de componentes e ciclos.** *Liga com:* TX-30.12.
- **TX-50.2 Simulação energética de edificações.** EnergyPlus; TRNSYS; DOE-2 (histórico); validação (ASHRAE 140).
- **TX-50.3 Modelagem orientada a equações.** Modelica; bibliotecas térmicas.
- **TX-50.4 Co-simulação e FMI.**
- **TX-50.5 Gêmeos digitais.** Calibração com dados de campo; atualização de parâmetros.
- **TX-50.6 Simulação de cenários de falha.** *Liga com:* TX-46.10.
- **TX-50.7 Simulação em tempo real e interativa.** Passo de integração fixo; estabilidade numérica; orçamento de quadro de 8,33 ms a 120 Hz; *Worker* separado. *Liga com:* TX-03.5, TX-03.11, BCCT-12 §13.
  - *No app:* SIM-001 a SIM-004.
- **TX-50.8 Validação de simuladores.** Comparação com dados medidos; ASME V&V 20 como referência.

---

## 11. Correspondência entre os dois eixos

Domínios de aplicação do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md), §1.1, e os nós científicos de que dependem. O nó principal de cada item está no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §3.

| Domínio | O que é no app | Nós centrais | Nós de apoio mais frequentes |
|---|---|---|---|
| `TER` | Saturação, glide, densidade | TX-11, TX-07.5 | TX-31.4, TX-31.5, TX-03.3 (interpolação), TX-10.2 |
| `FLU` | Fichas dos fluidos | TX-31 | TX-41.1, TX-41.2, TX-20.2, TX-45.1 |
| `MET` | Unidades, pressão, protocolo de medição | TX-27 | TX-43.5, TX-43.6, TX-47.4, TX-02.7 |
| `CIC` | Grandezas do ciclo | TX-30.1 | TX-30.3, TX-30.6, TX-30.9, TX-22.3, TX-27.2 |
| `DIA` | Diagnóstico | TX-46 | TX-30.13, TX-02.1, TX-02.3, TX-27.2 |
| `EQU` | Equalização de componentes | TX-30.12 | TX-07.6, TX-14, TX-12.6 |
| `SIM` | Simulador | TX-46.10, TX-30.12 | TX-50.7, TX-25.3, TX-03.5 |
| `PSI` | Psicrometria | TX-16 | TX-11, TX-15 |
| `CTE` | Carga térmica de câmaras e túneis | TX-30.14 | TX-14, TX-12, TX-15, TX-39, TX-19.4 |
| `ADG` | Adegas | TX-40.1, TX-33.8 | TX-30.14, TX-16, TX-14, TX-43.3, TX-18 |
| `SEL` | Seleção de equipamentos | TX-30.3, TX-30.4, TX-30.5 | TX-43.6, TX-27.8 |
| `CMP` | Catálogo de compressores | TX-30.3 | TX-27.8, TX-01.2 |
| `CTL` | Controladores | TX-25.10, TX-33.6 | TX-25.2, TX-25.7 |
| `VAC` | Vácuo e estanqueidade | TX-30.10 | TX-27.5, TX-11, TX-10.7 |
| `ELE` | Elétrica | TX-22.3 | TX-22.2, TX-22.5 |
| `IA` | Assistente e leitura de fotos | TX-47 | TX-48, TX-46.7 |
| `NOR` *(reservado)* | Normas e regulação | TX-49 | TX-45, TX-31.9 |
| `CLI` *(reservado)* | Clima de projeto | TX-43.1 | TX-16 |
| `CON` *(reservado)* | Carga térmica de climatização | TX-35.1 | TX-14.10, TX-16, TX-43 |
| `TUB` *(reservado)* | Tubulação | TX-30.8 | TX-12.6, TX-13.8, TX-20.7 |
| `SEG` *(reservado)* | Segurança | TX-45 | TX-31.6, TX-49.2 |

Leitura inversa: das 50 disciplinas, só 19 aparecem como nó principal de algum item do app. As outras 31 são conhecimento que o app ainda não usa, e é esse conhecimento que o Programa B pesquisa sem esperar por uma funcionalidade ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)).

---

## 12. Camadas de dependência

As disciplinas se apoiam umas nas outras. A ordem abaixo não é uma fila rígida: serve para saber, antes de pesquisar um nó, de que nós mais básicos ele precisa.

| Camada | Conteúdo | Disciplinas |
|---|---|---|
| **0** · Fundamentos formais | Linguagem matemática, estatística, cálculo numérico, modelagem | TX-01, TX-02, TX-03, TX-04 |
| **1** · Ciências físicas e químicas | Leis gerais da matéria e da energia | TX-05, TX-06, TX-07, TX-08, TX-09, TX-10 |
| **2** · Ciências térmicas e dos fluidos | Propriedades e transporte de massa, calor e quantidade de movimento | TX-11 a TX-18 |
| **3** · Materiais, eletricidade, controle e medição | Os meios físicos e a medição | TX-19 a TX-28 |
| **4** · Engenharias de aplicação | Refrigeração, climatização, produto, ambiente e energia | TX-29 a TX-43 |
| **5** · Sistemas e conhecimento | Confiabilidade, segurança, diagnóstico, IA, conhecimento, normas, simulação | TX-44 a TX-50 |

Exemplos de dependência que atravessam as camadas:

- **Diagnóstico (TX-46, camada 5)** depende da física das falhas (TX-30.13, camada 4), da incerteza de medição (TX-27.2, camada 3) e da inferência bayesiana (TX-02.1, camada 0).
- **Carga térmica de câmaras (TX-30.14, camada 4)** depende de condução e convecção (TX-14, camada 2), de escoamento por portas (TX-12, camada 2), de propriedades de alimentos (TX-39, camada 4) e de psicrometria (TX-16, camada 2).
- **Metrologia (TX-27, camada 3)** é usada desde o início, porque toda faixa do app compara uma medição com um limite.

Como as camadas orientam a ordem da pesquisa, em espiral e não camada por camada, está no [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4.

---

## 13. Como a taxonomia cresce

1. **Gatilhos.** Um nó novo pode nascer de: pesquisa do Programa B; uma funcionalidade nova; um caso de campo que nenhum nó explica; uma norma nova; uma pergunta que a IA respondeu “fora da base” ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §8).
2. **Proposta.** Quem propõe indica o pai, o nome, a justificativa e ao menos uma âncora. Proposta feita por uma IA entra como proposta, nunca direto no registro.
3. **Numeração.** O código novo vai para o fim do pai (seção 1.2). Se o nó já existe com outro nome, ele ganha um sinônimo, não um código novo.
4. **Aprovação.** O Júlio aprova nós de disciplina e de subdisciplina. Capítulos podem ser criados por quem estiver redigindo a primeira entrada deles, e ficam visíveis na revisão do pull request.
5. **Grau de desdobramento.** Um nó sobe de grau (D) quando cumpre a definição da seção 1.5. O grau nunca diminui por falta de trabalho, mas um nó pode ser dividido.
6. **Fonte da verdade.** Enquanto o registro em `bcct/taxonomia/` não existir, este documento é a fonte. Quando existir ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5), o registro passa a ser a fonte, e este documento passa a ser gerado ou conferido a partir dele por um teste.
7. **Nada é esgotado.** Nenhum nó é marcado como completo. A cobertura é descrita por níveis e por listas de entradas ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)), nunca por percentual de completude da ciência.

---

## 14. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: 8 grandes áreas, 50 disciplinas, todas em D3 e 16 em D4; correspondência com os domínios do app; camadas de dependência; regras de crescimento. Escrita sem consulta às fontes: autores, anos e normas citados são alvos de pesquisa. |
