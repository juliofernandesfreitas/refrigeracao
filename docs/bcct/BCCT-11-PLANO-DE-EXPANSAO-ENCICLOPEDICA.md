# BCCT-11 · Plano de expansão enciclopédica (Programa B)

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1 · 2026-12-09

| Campo | Valor |
|---|---|
| Situação | Proposta para avaliação do Júlio e do ChatGPT |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §2, §3 e §7 da diretriz |
| Relação | O Programa A continua no [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md). Este documento cria o Programa B |
| Código alterado | Nenhum |

---

## 0. Objetivo

Construir, de forma permanente e sem limite artificial, a camada enciclopédica da BCCT: o conhecimento científico e técnico de todas as disciplinas da [taxonomia](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), **independentemente de haver hoje uma funcionalidade que o use**.

O Programa B não termina. Ele tem ciclos, e cada ciclo aprofunda o anterior.

---

## 1. Dois programas, um registro

| | Programa A · Consolidação | Programa B · Expansão enciclopédica |
|---|---|---|
| Pergunta | O que o app já calcula está certo? | O que a ciência sabe que a base ainda não tem? |
| Ponto de partida | Achados, lacunas e as 30 perguntas (BCCT-01, 03, 07) | Taxonomia (BCCT-09) e matriz de cobertura (BCCT-10) |
| Fila | `PQ-01` a `PQ-30` e as que vierem | Investigações `PB-nnn`, agrupadas em frentes `FB-nn` |
| Prioridade | Segurança primeiro; depois o que afeta o diagnóstico | Ordem das camadas e dos ciclos (seção 4) |
| Saída | Correções propostas para o código, com teste | Entradas no registro: conceitos, equações, modelos, propriedades, regras, casos |
| Toca no código? | Sim, pela regra de ouro (ficha, aprovação do Júlio, teste) | **Não.** O que o Programa B encontra só chega ao código passando pelo Programa A |

Os dois escrevem no **mesmo registro**, com os **mesmos IDs** e o **mesmo padrão** ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md)). Uma entrada criada pelo Programa B pode responder a uma pergunta do Programa A, e vice-versa.

---

## 2. Princípios

1. **Conhecimento antes da funcionalidade.** Uma disciplina sem uso no app tem o mesmo direito de ser pesquisada que uma em uso.
2. **Sem limite artificial.** Nenhuma disciplina é “suficiente” e nenhuma é “esgotada”. O que limita um ciclo é o tempo, não o assunto.
3. **Profundidade por camadas.** Antes de aprofundar um nó, garantir os nós de que ele depende ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §12).
4. **Rigor acima de volume.** Uma entrada bem fundamentada vale mais que dez resumos sem fonte. Nenhuma meta de quantidade se sobrepõe ao padrão.
5. **A base cresce sem mexer no app.** A expansão não altera nenhum cálculo, faixa, limite ou regra. Só o Programa A faz isso, pela regra de ouro.
6. **Natureza declarada.** Toda entrada diz se é consolidada, aproximada, empírica, heurística, hipótese, controversa, emergente ou não validada (seção 3.3).
7. **Transparência sobre a IA.** O que a IA redigiu, resumiu ou sugeriu fica marcado, e nunca conta como fonte.

---

## 3. Método de pesquisa

### 3.1 Fluxo de uma investigação

```text
1. Escolher   → investigação PB-nnn de uma frente FB-nn (seção 6)
2. Delimitar  → nós TX, pergunta, o que fica fora
3. Levantar   → fontes primárias candidatas (seção 3.2)
4. Avaliar    → método, evidência, domínio, condições, aplicabilidade
5. Extrair    → o conhecimento, com o local exato na fonte
6. Redigir    → entradas no perfil de profundidade (BCCT-06 §11)
7. Classificar→ natureza epistêmica (3.3), P, F, C, nível de revisão R
8. Conferir   → dimensões, limites, exemplo da própria fonte, casos de validação
9. Revisar    → revisão cruzada; nível R sobe só com revisão humana (3.4)
10. Registrar → entrada no registro, ligada aos nós TX e às outras entradas
11. Ligar     → o que isso muda no Programa A? Abre LAC/ACH/PQ se for o caso
```

O passo 11 é obrigatório: se a investigação encontrar algo que contradiz um item do código, isso vira achado ou lacuna e vai para a fila do Programa A. **Não se corrige o código a partir do Programa B.**

### 3.2 Fontes: hierarquia e avaliação

**Prioridade de busca** (diretriz §7):

1. Literatura acadêmica: livros-texto de referência, monografias, teses e dissertações.
2. Artigos científicos revisados por pares.
3. Normas técnicas (ISO, IEC, EN, ABNT, ASHRAE, AHRI).
4. Bases científicas e de dados de referência (NIST, IAPWS, bancos de propriedades).
5. Resultados experimentais publicados (relatórios técnicos de laboratório, NIST Technical Notes, relatórios de projetos de pesquisa).
6. Manuais e boletins técnicos de fabricantes.

**A fonte mais recente não é automaticamente a melhor.** Uma correlação de 1976 com base experimental ampla pode ser mais adequada que uma de 2024 ajustada a um só fluido. A escolha segue a avaliação abaixo, e a regra completa está no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §4.4.

| Critério | Pergunta |
|---|---|
| Metodologia | Como o resultado foi obtido? Experimento, simulação, dedução, compilação? |
| Qualidade da evidência | Quantos dados? Que incerteza? Houve repetição independente? |
| Domínio de validade | Para que fluidos, faixas, geometrias e regimes vale? |
| Condições experimentais | O ensaio representa o uso em campo? |
| Aplicabilidade | Serve para a pergunta que o app ou o técnico faz? |
| Atualidade | Foi substituída, corrigida ou contestada? Há edição mais nova da norma? |
| Independência | A fonte depende de outra já usada? Duas fontes que copiam a mesma não somam evidência |

### 3.3 Natureza epistêmica

Toda entrada recebe uma das oito categorias da diretriz. A definição e os critérios estão no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6. Resumo para o pesquisador:

| Categoria | Use quando | Exemplo |
|---|---|---|
| **Consolidado** | Lei física ou resultado com ampla confirmação independente | Primeira lei da termodinâmica |
| **Modelo aproximado** | Modelo físico com simplificações declaradas | Ciclo padrão de compressão de vapor |
| **Correlação empírica** | Ajuste a dados, com domínio de validade | Correlação de ebulição de Shah |
| **Heurística de campo** | Regra prática usada por técnicos, sem dedução formal | “Subresfriamento de 5 a 7 K em sistema com VET” |
| **Hipótese** | Explicação proposta e ainda não testada | Uma assinatura de falha deduzida, sem ensaio |
| **Controverso** | Fontes sérias discordam | Classificação de certos HFO como PFAS |
| **Pesquisa emergente** | Resultado recente, pouco replicado | Refrigeração elastocalórica |
| **Não validado** | Ainda não foi conferido contra fonte | Toda âncora do BCCT-09 antes da pesquisa |

Uma heurística de campo não é rebaixada por ser heurística: ela é registrada como tal, com a origem e os limites conhecidos. O erro é apresentá-la como lei.

### 3.4 IA no processo

| A IA pode | A IA não pode |
|---|---|
| Sugerir fontes a procurar | Ser citada como fonte |
| Resumir uma fonte que foi aberta e conferida | Fornecer valor numérico sem a fonte e o local |
| Redigir a entrada a partir da fonte | Elevar sozinha o nível de revisão acima de R1 |
| Propor equações, deduções e casos de teste | Validar uma entrada (concordância entre IAs não é validação) |
| Revisar o texto de outra IA | Criar código `TX` ou ID sem passar pelo registro |

A escala de revisão R0 a R3 está no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.7. Em resumo: R0 sem revisão; R1 revisão por IA ou pelo próprio autor, com a fonte conferida; R2 revisão por pessoa com competência técnica, conferindo a fonte; R3 revisão independente por especialista da área ou publicação revisada por pares.

### 3.5 Regras contra invenção

1. **Nenhuma citação sem a fonte aberta.** Se ninguém abriu o documento, a referência é “alvo”, não “fonte”.
2. **Local exato ou “local não confirmado”.** Capítulo, seção, tabela, equação ou página. Nunca inventar página.
3. **Número sempre com origem.** Valor de memória, de IA ou de site sem autoria não entra como dado.
4. **DOI e ISBN conferidos.** Quando existirem, conferir que levam à obra citada.
5. **Edição registrada.** Handbooks e normas mudam a numeração de capítulos entre edições.
6. **Dedução refeita.** Toda dedução copiada de fonte é refeita passo a passo; divergência vira nota.
7. **“A confirmar” é permitido; inventar não é.**

### 3.6 Conferência antes de registrar

- [ ] Dimensões e unidades conferidas (automática quando o registro existir, [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5.3).
- [ ] Limites físicos: sinais, monotonicidade, casos-limite conhecidos.
- [ ] Exemplo numérico da própria fonte reproduzido.
- [ ] Domínio de validade escrito.
- [ ] Natureza epistêmica atribuída.
- [ ] Ligações com nós `TX` e com outras entradas.
- [ ] Impacto no Programa A avaliado (passo 11).
- [ ] Licença da fonte compatível com o que foi registrado (seção 3.7).

### 3.7 Direitos autorais e licenças

| Situação | Regra |
|---|---|
| Citação de trecho | Permitida “na medida justificada para o fim a atingir”, com autor e origem (Lei 9.610/1998, art. 46, III). Na base: trechos curtos, só quando a redação exata importa |
| Ideias, leis físicas, métodos e fatos | Não são protegidos. Registrar com redação própria e citar a fonte |
| Tabelas e figuras | Não reproduzir tabelas inteiras de normas, handbooks ou livros. Registrar só os valores necessários, com o local, e redesenhar figuras |
| Normas (ABNT, ISO, IEC, EN, ASHRAE) | São obras protegidas e vendidas. Citar número, edição e item; parafrasear o requisito; nunca anexar o texto |
| CoolProp | Licença MIT: uso livre com o aviso de copyright. Registrar a versão usada |
| NIST REFPROP | Produto licenciado (NIST SRD 23). Usar como referência de validação conforme os termos da licença; não redistribuir o programa nem os arquivos de fluidos. Conferir nos termos se os valores calculados podem ser publicados como fixture |
| Dados públicos (INMET, IPCC, USDA) | Verificar e registrar os termos de uso de cada conjunto |
| Manuais de fabricante | Citar e parafrasear; não copiar tabelas inteiras nem imagens |
| Texto gerado por IA | Não é fonte. Se a redação for aproveitada, a entrada registra que foi redigida com auxílio de IA |
| Licença da própria BCCT | A definir pelo Júlio ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §17) |

Este quadro é orientação de trabalho, não parecer jurídico. Em dúvida sobre uma obra específica, a entrada fica só com a referência até a dúvida ser resolvida.

---

## 4. Ordem da pesquisa: camadas e ciclos

A pesquisa segue uma **espiral**. Cada ciclo atravessa todas as camadas de dependência ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §12), mas só no que é preciso para os nós escolhidos. O ciclo seguinte volta às mesmas camadas com mais profundidade.

### 4.1 Critérios de prioridade

Na ordem:

1. **Segurança** de pessoas e instalações.
2. **Base do Programa A**: o que as 30 perguntas precisam.
3. **Uso no campo**: o que o técnico enfrenta toda semana.
4. **Dependência**: o que muitas outras disciplinas usam.
5. **Fontes acessíveis**: o que dá para pesquisar com fontes abertas ou já disponíveis.

### 4.2 Ciclos

| Ciclo | Foco | Disciplinas | Meta do ciclo |
|---|---|---|---|
| **B1** · Fundação comum | O que o Programa A e a segurança exigem | TX-02, TX-07, TX-11, TX-27, TX-30, TX-31, TX-45, TX-46 | Primeiras entradas C4 nessas disciplinas; TX-45 sobe para D4 |
| **B2** · Núcleo de refrigeração e climatização | As ciências térmicas e as engenharias de que o técnico depende | TX-12, TX-13, TX-14, TX-15, TX-16, TX-20, TX-22, TX-25, TX-28, TX-39, TX-43 | Entradas C4 em todas; TX-22 sobe para D4 |
| **B3** · Aplicações e sistemas | Setores, eletrônica, eficiência, normas, IA e conhecimento | TX-23, TX-24, TX-32, TX-33, TX-34, TX-35, TX-38, TX-40, TX-41, TX-42, TX-44, TX-47, TX-48, TX-49, TX-50 | Entradas C4 em todas; registro de normas vigentes |
| **B4** · Horizonte | Fundamentos profundos e tecnologias de fronteira | TX-01, TX-03, TX-04, TX-05, TX-06, TX-08, TX-09, TX-10, TX-17, TX-18, TX-19, TX-21, TX-26, TX-29, TX-36, TX-37 | Entradas C4 em todas |
| **B5 em diante** | Volta ao B1 com mais profundidade | Todas | Capítulos novos (D5), mais casos de validação, revisões R2 e R3 |

Um ciclo não espera o anterior acabar por inteiro: uma investigação do B2 pode começar quando as entradas de que ela depende existirem. Também não há percentual de “ciclo concluído”: o ciclo fecha quando o Júlio decide, com base na lista de entradas e de lacunas do Observatório ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7).

---

## 5. Relação com o Programa A

| Situação | O que acontece |
|---|---|
| Uma entrada do Programa B responde a uma `PQ` | A resposta passa a citar a entrada; a decisão sobre o código continua no Programa A |
| O Programa B encontra erro num item do código | Abre achado (`ACH`) ou lacuna (`LAC`) e entra na fila do Programa A |
| O Programa A precisa de um fundamento | Pede uma investigação `PB` com prioridade |
| Os dois disputam tempo | Segurança e achados S2 do Programa A vêm primeiro. Fora disso, o Júlio decide a proporção de cada ciclo |

As 30 perguntas e o texto do BCCT-07 continuam valendo como estão. O BCCT-07 ganhou uma seção com as regras complementares da diretriz (§6.1).

---

## 6. Frentes de pesquisa (FB)

Cada disciplina da taxonomia tem uma frente permanente com o mesmo número: `FB-07` é a frente de `TX-07`. A frente reúne as investigações, as fontes e o histórico da disciplina.

| Frente | Disciplina | Ciclo de entrada | Primeiro foco |
|---|---|---|---|
| FB-01 | Matemática | B4 | Derivadas parciais e transformada de Legendre aplicadas à termodinâmica |
| FB-02 | Probabilidade e estatística | B1 | Inferência bayesiana e métricas para o diagnóstico |
| FB-03 | Métodos numéricos | B4 | Interpolação de tabelas de propriedades e erro |
| FB-04 | Modelagem | B4 | Análise de sensibilidade e incerteza de modelos |
| FB-05 | Física clássica | B4 | Mecânica e eletromagnetismo de motores e sensores |
| FB-06 | Física moderna | B4 | Bases físicas dos efeitos calóricos e termoelétricos |
| FB-07 | Termodinâmica clássica | B1 | Relações termodinâmicas e exergia do ciclo |
| FB-08 | Termodinâmica estatística | B4 | Propriedades de transporte pela teoria cinética |
| FB-09 | Não equilíbrio | B4 | Produção de entropia em trocadores e escoamentos |
| FB-10 | Química física | B4 | Equilíbrio líquido-vapor de misturas e de óleo com refrigerante |
| FB-11 | Propriedades termofísicas | B1 | Equações de estado de referência e sua incerteza |
| FB-12 | Mecânica dos fluidos | B2 | Perda de carga e escoamento por portas |
| FB-13 | Escoamento multifásico | B2 | Padrões, fração de vazio, queda de pressão, escoamento estrangulado |
| FB-14 | Transferência de calor | B2 | Convecção, ebulição, condensação e trocadores aletados |
| FB-15 | Transferência de massa | B2 | Geada e analogia calor-massa |
| FB-16 | Psicrometria | B2 | Formulações de referência e processos |
| FB-17 | CFD | B4 | Quando a CFD é necessária e quando não é |
| FB-18 | Acústica e vibrações | B4 | Ruído de condensadoras e limites |
| FB-19 | Materiais | B4 | Isolantes e compatibilidade |
| FB-20 | Tribologia | B2 | Óleo e refrigerante: solubilidade e viscosidade |
| FB-21 | Engenharia mecânica | B4 | Alívio de pressão e fadiga de tubos |
| FB-22 | Engenharia elétrica | B2 | Motores monofásicos e qualidade de energia |
| FB-23 | Eletrônica | B3 | Condicionamento de sensores e falhas de placa |
| FB-24 | Eletrônica de potência | B3 | Inversores e acionamento de compressores |
| FB-25 | Teoria de controle | B2 | Estabilidade da VET e lógica de degelo |
| FB-26 | Automação | B4 | Protocolos e dados de instrumentos conectados |
| FB-27 | Metrologia | B1 | Incerteza das grandezas derivadas e dos instrumentos de campo |
| FB-28 | Instrumentação | B2 | Vacuômetros e sensores de temperatura de tubo |
| FB-29 | Engenharia térmica | B4 | Exergia e recuperação de calor |
| FB-30 | Engenharia frigorífica | B1 | Física das falhas e ciclo real de referência |
| FB-31 | Fluidos refrigerantes | B1 | Segurança e classificação dos fluidos |
| FB-32 | Refrigeração doméstica | B3 | Circuitos, falhas e ensaios |
| FB-33 | Refrigeração comercial | B3 | Expositores, câmaras e cortinas de ar |
| FB-34 | Refrigeração industrial | B3 | Amônia e CO₂ transcrítico |
| FB-35 | Climatização | B3 | Carga térmica e sistemas |
| FB-36 | Criogenia | B4 | Ciclos de liquefação e aplicações em alimentos |
| FB-37 | Tecnologias emergentes | B4 | Maturidade das tecnologias calóricas |
| FB-38 | Bombas de calor | B3 | Desempenho sazonal e degelo |
| FB-39 | Alimentos | B2 | Propriedades, congelamento e respiração |
| FB-40 | Outros perecíveis | B3 | Vinho e farmacêuticos |
| FB-41 | Ambiental e clima | B3 | Métricas de clima por versão do IPCC |
| FB-42 | Eficiência energética | B3 | Indicadores e conversões |
| FB-43 | Meteorologia | B2 | Dados climáticos de projeto no Brasil |
| FB-44 | Confiabilidade | B3 | Dados de falha e estratégias de manutenção |
| FB-45 | Segurança | B1 | Limites de carga de inflamáveis; amônia e CO₂ |
| FB-46 | Diagnóstico de falhas | B1 | Métodos e avaliação de FDD |
| FB-47 | IA aplicada | B3 | Recuperação com citação e avaliação |
| FB-48 | Engenharia do conhecimento | B3 | Ontologias reaproveitáveis no registro |
| FB-49 | Normalização | B3 | Registro de normas vigentes |
| FB-50 | Simulação de sistemas | B3 | Integração em tempo real e validação de simuladores |

---

## 7. Primeiro lote de investigações

Saídas esperadas, pelos tipos de entrada do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4: **CPT** conceito, **EQ** equação, **MOD** modelo, **PRP** propriedade ou conjunto de dados, **RIN** regra de inferência, **CV** caso de validação.

As fontes da última coluna são **alvos**: nomes a procurar e conferir, não referências já verificadas. Quando a investigação complementa uma pergunta do Programa A, a `PQ` aparece entre parênteses.

### 7.1 Ciclo B1

| PB | Frente | Investigação | Saída | Fontes-alvo |
|---|---|---|---|---|
| PB-001 | FB-27 | Propagação de incerteza até SA, SR, DTD e CTOA: modelo, coeficientes de sensibilidade, correlação entre leituras (PQ-01) | EQ, MOD, CV | JCGM 100; JCGM 101 |
| PB-002 | FB-27 | Incerteza típica dos instrumentos de campo por classe: manômetros, transdutores, pinças, termopares, vacuômetros | PRP | EN 837-1; IEC 60584-1; manuais de fabricantes |
| PB-003 | FB-27 | Erros na medição de temperatura de tubo: contato, isolamento, condução, tempo de resposta | CPT, MOD | ASHRAE 41.1; literatura de medição de temperatura de superfície |
| PB-004 | FB-02 | Inferência bayesiana para diagnóstico: verossimilhança, prioris, atualização sequencial (PQ-05) | CPT, EQ | Livros-texto de estatística bayesiana (por exemplo Gelman et al.) |
| PB-005 | FB-02 | Métricas de classificadores com intervalo de confiança; calibração de probabilidades | CPT, EQ | Literatura de avaliação de classificadores; intervalo de Wilson |
| PB-006 | FB-07 | Relações de Maxwell e Clausius-Clapeyron com dedução completa (piloto do formato de equação) | EQ | Callen; Moran e Shapiro; Çengel e Boles |
| PB-007 | FB-07 | Exergia do ciclo de compressão de vapor por componente | MOD | Bejan; Kotas |
| PB-008 | FB-11 | Equação de estado usada para cada um dos 26 fluidos do app, com a incerteza declarada pelos autores (PQ-14) | PRP, CPT | Artigos originais das equações; documentação do CoolProp e do REFPROP |
| PB-009 | FB-11 | Modelos e parâmetros de mistura; incerteza para misturas com HFO (ACH-15) | CPT, PRP | Lemmon e Jacobsen; Kunz e Wagner; publicações do NIST |
| PB-010 | FB-31 | Classes de segurança: LFL, velocidade de queima, classe 2L, toxicidade; métodos de ensaio | CPT, PRP | ASHRAE 34; ISO 817 |
| PB-011 | FB-45 | Lógica dos limites de carga de inflamáveis em ambientes ocupados (PQ-17) | EQ, RIN | IEC 60335-2-40; IEC 60335-2-89; ISO 5149-1; EN 378 |
| PB-012 | FB-45 | Toxicidade da amônia e asfixia pelo CO₂: limites de exposição e de concentração | CPT, PRP | ISO 5149; EN 378; ASHRAE 15; IIAR 2 |
| PB-013 | FB-30 | Física das falhas: assinatura de cada falha nas grandezas medidas, a partir de estudos de falha implantada (PQ-03, PQ-29) | MOD, RIN, CV | Breuker e Braun (1998); Kim et al. (NIST); Yuill e Braun |
| PB-014 | FB-30 | Falhas simultâneas e efeitos que se somam ou se cancelam | CPT, CV | Mesmas, e estudos de falhas múltiplas |
| PB-015 | FB-46 | Panorama dos métodos de FDD em HVAC&R | CPT | Katipamula e Brambley (2005); Kim e Katipamula (2018) |
| PB-016 | FB-46 | Protocolos e métricas de avaliação de FDD de equipamentos unitários | CPT, CV | Yuill e Braun; ANSI/ASHRAE 207 |
| PB-017 | FB-46 | Residuais desacoplados e sensores virtuais | MOD | Li e Braun |
| PB-018 | FB-30 | Ciclo real de referência por entalpias, com perdas de carga e superaquecimento (PQ-30) | MOD, CV | ASHRAE Fundamentals; Stoecker e Jones; Dossat |

### 7.2 Ciclo B2

| PB | Frente | Investigação | Saída | Fontes-alvo |
|---|---|---|---|---|
| PB-019 | FB-12 | Fator de atrito: Colebrook, Churchill, Haaland, Swamee-Jain; comparação e domínio | EQ | White; Fox e McDonald; artigos originais |
| PB-020 | FB-12 | Coeficientes de perda em acessórios | PRP | Idelchik; Crane TP-410 (atenção à licença) |
| PB-021 | FB-12 | Escoamento por portas: Gosney-Olama, Fritzsche-Lilienblum, Tamm e comparações (LAC-16) | EQ, MOD, CV | Gosney e Olama (1975); Foster et al.; ASHRAE Refrigeration |
| PB-022 | FB-13 | Padrões de escoamento bifásico em tubos | MOD | Taitel e Dukler; Wojtan, Ursenbacher e Thome |
| PB-023 | FB-13 | Fração de vazio e inventário de fluido | EQ, MOD | Zivi; Rouhani e Axelsson; Premoli |
| PB-024 | FB-13 | Queda de pressão bifásica | EQ | Lockhart e Martinelli; Friedel; Müller-Steinhagen e Heck |
| PB-025 | FB-13 | Escoamento estrangulado em capilares e orifícios | MOD | ASHRAE Refrigeration (capilares); literatura de metaestabilidade |
| PB-026 | FB-14 | Convecção forçada interna | EQ | Incropera; Gnielinski |
| PB-027 | FB-14 | Ebulição em escoamento | EQ | Shah; Kandlikar; Gungor e Winterton; Chen |
| PB-028 | FB-14 | Condensação em tubos | EQ | Shah; Cavallini et al. |
| PB-029 | FB-14 | Trocadores aletados: eficiência de aleta, lado do ar, ε-NTU seco e molhado (PQ-23) | EQ, MOD | Schmidt; Wang, Chi e Chang; Braun, Klein e Mitchell (1989) |
| PB-030 | FB-14 | Condução transiente e tempo de resfriamento de produtos | EQ | Incropera; ASHRAE Refrigeration |
| PB-031 | FB-15 | Formação e densificação de geada (PQ-24) | MOD | Hayashi et al.; revisões sobre geada em evaporadores |
| PB-032 | FB-15 | Analogia de Chilton-Colburn e relação de Lewis | EQ | Incropera; Threlkeld |
| PB-033 | FB-16 | Formulações de referência do ar úmido e da pressão de saturação | EQ | Hyland e Wexler (1983); IAPWS; ASHRAE Fundamentals |
| PB-034 | FB-16 | Processos psicrométricos: SHR, fator de bypass, ponto de orvalho do aparelho | MOD | ASHRAE Fundamentals; Kuehn, Ramsey e Threlkeld |
| PB-035 | FB-22 | Motor monofásico: circuito equivalente, capacitor, corrente com a condição de operação (PQ-08, PQ-22) | MOD | Livros de máquinas elétricas (Fitzgerald; Chapman); IEC 60252 |
| PB-036 | FB-22 | Desequilíbrio de tensão e redução de potência do motor | EQ | NEMA MG 1; IEC 60034-26 |
| PB-037 | FB-25 | Dinâmica e estabilidade da VET (PQ-15) | MOD | Huelle (1972); literatura de modelagem de VET |
| PB-038 | FB-25 | Degelo sob demanda e detecção de geada | CPT, RIN | ASHRAE Refrigeration; artigos sobre detecção de geada |
| PB-039 | FB-39 | Propriedades de alimentos pela composição e fração de gelo (PQ-10) | EQ, PRP | Choi e Okos (1986); Chen; Schwartzberg; ASHRAE Refrigeration |
| PB-040 | FB-39 | Tempo de congelamento | EQ, CV | Plank; Cleland e Earle; Pham |
| PB-041 | FB-39 | Respiração em função da temperatura (PQ-11) | PRP | ASHRAE Refrigeration; USDA Handbook 66 |
| PB-042 | FB-20 | Solubilidade e viscosidade de misturas de óleo e refrigerante | PRP, CPT | Literatura de pares óleo-refrigerante; boletins de fabricantes de óleo |
| PB-043 | FB-28 | Vacuômetros: princípio, erro por tipo de gás, calibração (PQ-16) | CPT, PRP | Manuais de vacuômetros; literatura de tecnologia de vácuo |
| PB-044 | FB-43 | Dados climáticos de projeto para o Brasil (PQ-26) | PRP | INMET; ASHRAE Climatic Design Conditions; NBR 16401-1 |

### 7.3 Ciclo B3

| PB | Frente | Investigação | Saída | Fontes-alvo |
|---|---|---|---|---|
| PB-045 | FB-23 | Placas de ar-condicionado inverter: sensores, proteções e classes de defeito (PQ-18) | CPT, RIN | Manuais de serviço de fabricantes (citar, não copiar) |
| PB-046 | FB-24 | Acionamento de compressores BLDC e PMSM e falhas do inversor | CPT | Livros de eletrônica de potência; notas de aplicação |
| PB-047 | FB-32 | Refrigeração doméstica: circuitos, falhas típicas, ensaios | CPT | IEC 62552; literatura de refrigeradores domésticos |
| PB-048 | FB-33 | Expositores e cortinas de ar | CPT, MOD | ISO 23953; literatura de cortinas de ar |
| PB-049 | FB-34 | Amônia e CO₂ transcrítico: arquiteturas e pressão ótima do resfriador de gás (PQ-19) | MOD | Kauf; Liao et al.; IIAR; ASHRAE Refrigeration |
| PB-050 | FB-35 | Métodos de carga térmica de climatização (PQ-20) | MOD | ASHRAE Fundamentals (RTS, balanço térmico); NBR 16401-1 |
| PB-051 | FB-38 | Bombas de calor: desempenho sazonal e degelo | CPT | EN 14825; literatura de bombas de calor |
| PB-052 | FB-42 | Indicadores de eficiência e conversões (LAC-33) | EQ | ISO 16358; AHRI 210/240; regulamentos do Inmetro |
| PB-053 | FB-44 | Dados de falha de equipamentos e estratégias de manutenção | PRP, CPT | Estudos de confiabilidade de compressores; RCM |
| PB-054 | FB-49 | Registro das normas que a base cita, com edição e situação (vigente, cancelada, substituída) (PQ-27) | Registro de fontes | Catálogos ABNT, ISO, IEC, CEN, ASHRAE |
| PB-055 | FB-47 | Recuperação com citação e medida de fidelidade (PQ-28) | CPT | Literatura de RAG e avaliação |
| PB-056 | FB-48 | Ontologias que o registro pode reaproveitar | CPT, decisão | QUDT; SKOS; Brick; Project Haystack |
| PB-057 | FB-50 | Integração numérica em tempo real e estabilidade | CPT, MOD | Livros de métodos numéricos para EDO |
| PB-058 | FB-40 | Vinho: temperatura, UR, luz e vibração (PQ-12). **Não retoma a implementação das adegas** | PRP | Jackson, *Wine Science*; Ribéreau-Gayon; OIV |
| PB-059 | FB-41 | GWP por versão do IPCC e produtos de degradação (ACH-24) | PRP | IPCC AR4, AR5, AR6; WMO |

### 7.4 Ciclo B4 (início)

| PB | Frente | Investigação | Saída | Fontes-alvo |
|---|---|---|---|---|
| PB-060 | FB-18 | Ruído de condensadoras: potência sonora, propagação, limites (LAC-32) | EQ, PRP | ISO 3744; NBR 10151; NBR 10152 |
| PB-061 | FB-37 | Maturidade das tecnologias calóricas e termoelétricas | CPT | Revisões recentes da literatura |
| PB-062 | FB-08 | Propriedades de transporte pela teoria cinética | CPT, EQ | Chapman e Cowling; Hirschfelder, Curtiss e Bird |
| PB-063 | FB-19 | Isolantes: condutividade envelhecida e normas de produto (LAC-15) | PRP | EN 13165; EN 13164; NBR 15220-2 |
| PB-064 | FB-21 | Dispositivos de alívio de pressão e dimensionamento | EQ | EN 13136; ISO 4126 |

O lote não é fechado: o Júlio pode reordenar, trocar ou acrescentar investigações a qualquer momento, e cada investigação concluída tende a abrir outras.

---

## 8. Semente do registro de equações

Equações que o registro deve receber cedo, porque o app ou muitas investigações dependem delas. **Ainda não têm ID**: o ID nasce quando a entrada for criada ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.2).

| Nó | Equações |
|---|---|
| TX-02 | Teorema de Bayes; razão de verossimilhança; intervalo de Wilson |
| TX-07 | Primeira e segunda leis para volume de controle; COP de Carnot; relações de Maxwell; Clausius-Clapeyron; exergia de fluxo |
| TX-11 | Forma da equação de estado em energia de Helmholtz; regras de mistura; equação de Antoine (como aproximação) |
| TX-12 | Darcy-Weisbach; Colebrook; Churchill; Bernoulli com perdas; Gosney-Olama |
| TX-13 | Fração de vazio (Zivi; Rouhani-Axelsson); multiplicador bifásico (Lockhart-Martinelli; Friedel) |
| TX-14 | Lei de Fourier; resistências em série; coeficiente U; Dittus-Boelter; Gnielinski; Churchill-Chu; condensação de Nusselt; ebulição de Shah; ε-NTU; eficiência de aleta; Stefan-Boltzmann |
| TX-15 | Lei de Fick; analogia de Chilton-Colburn; relação de Lewis |
| TX-16 | Razão de umidade; entalpia do ar úmido; pressão de saturação (Hyland-Wexler) |
| TX-22 | Potência trifásica; fator de potência; desequilíbrio de tensão |
| TX-25 | Resposta de primeira ordem com atraso; PID; critério de estabilidade de Nyquist |
| TX-27 | Propagação de incerteza do GUM; Steinhart-Hart; Callendar-Van Dusen; atmosfera padrão |
| TX-30 | Eficiências volumétrica e isentrópica; polinômio de 10 coeficientes do AHRI 540; efeito frigorífico; balanço de carga térmica por parcelas |
| TX-39 | Choi-Okos; fração de gelo; Plank; Q₁₀; Arrhenius |
| TX-43 | Kusuda-Achenbach (temperatura do solo); temperatura sol-ar |

Cada equação entra com variáveis, unidades, dedução ou origem, domínio de validade e um caso de validação.

---

## 9. Papéis e cadência

| Quem | Papel no Programa B |
|---|---|
| **Júlio** | Escolhe o ciclo e as investigações; aprova nós novos de disciplina e subdisciplina; faz revisão R2 nos assuntos de campo; decide quando um ciclo fecha |
| **ChatGPT** | Pesquisa e redige respostas no formato da seção 10; revisa entradas redigidas pelo Claude Code |
| **Claude Code** | Organiza o registro; redige entradas a partir das fontes; confere dimensões, casos e ligações; mantém os documentos e, quando autorizado, o código do registro |
| **Especialistas humanos** | Revisão R3: professores, engenheiros e pesquisadores da área, quando disponíveis |

A revisão cruzada entre ChatGPT e Claude Code melhora o texto, mas **não valida**: as duas IAs podem errar do mesmo jeito. Uma entrada só passa de R1 com revisão humana.

**Cadência sugerida:** um lote de três a cinco investigações por rodada. Cada rodada termina com as entradas registradas, a atualização da matriz ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)) e a lista do que mudou para o Programa A.

---

## 10. Texto pronto para o ChatGPT (Programa B)

```text
Você vai atuar como pesquisador científico da Base de Conhecimento Científico e Técnico
(BCCT) de um aplicativo brasileiro de campo para técnicos de refrigeração e
ar-condicionado. Os documentos BCCT-00 a BCCT-12 anexos descrevem a diretriz, a
taxonomia (BCCT-09), o padrão de entrada (BCCT-06) e este programa de pesquisa (BCCT-11).

Nesta rodada, conduza as investigações: <PB-xxx, PB-yyy, ...>.

Regras obrigatórias:
1. Você não é fonte. Toda afirmação técnica precisa de fonte primária identificada:
   livro, tese, artigo revisado por pares, norma, base de dados de referência,
   resultado experimental publicado ou manual de fabricante.
2. Para cada fonte, dê autor, título, edição ou ano e o local exato (capítulo, seção,
   tabela, equação). Se não tiver certeza do local, escreva "local não confirmado".
   Nunca invente página, número de norma, DOI ou valor de tabela.
3. Não escolha a fonte só por ser a mais recente. Justifique a escolha pela
   metodologia, pela evidência, pelo domínio de validade e pela aplicabilidade.
4. Classifique cada resultado numa destas categorias: consolidado, modelo aproximado,
   correlação empírica, heurística de campo, hipótese, controverso, pesquisa emergente,
   não validado.
5. Separe: (a) o que você cita de fonte identificada, (b) conhecimento geral sem
   referência exata, (c) inferência sua.
6. Não reproduza tabelas inteiras nem trechos longos de normas, handbooks ou livros.
   Parafraseie, cite o local e traga só os valores necessários.
7. Escreva equações com todas as variáveis, unidades SI e domínio de validade.
   Mostre a dedução quando ela existir na fonte.
8. Para cada equação ou modelo, proponha um caso de validação: entrada, saída esperada
   com a fonte, tolerância.
9. Se o resultado contradisser algo do app (itens do BCCT-02) ou dos documentos BCCT,
   aponte com a justificativa.
10. Concordar com outra IA não valida nada. Se você revisar texto de outra IA, confira
    as fontes, não o raciocínio.
11. Responda em português, com vírgula decimal, no formato abaixo.

## PB-nnn · <título>
- Nós da taxonomia (TX):
- Resumo (até 5 linhas):
- Entradas propostas (tipo CPT, EQ, MOD, PRP, RIN ou CV; uma seção por entrada):
  - Definição:
  - Fundamentação e princípios físicos:
  - Equações (variáveis, unidades, dedução):
  - Hipóteses, condições de validade, limitações, exceções:
  - Modelos alternativos:
  - Métodos de medição e incertezas:
  - Resultados experimentais e casos de validação:
  - Aplicações de engenharia, computacionais e diagnósticas:
  - Pesquisas emergentes:
  - Categoria epistêmica:
  - Fontes primárias (com local exato):
  - Grau de certeza: alto | médio | baixo
- Impacto no app (itens BCCT afetados, contradições):
- Investigações que esta abre:
- Pontos em aberto:
```

---

## 11. Como medir o avanço sem percentual

| Medida | Exemplo |
|---|---|
| Entradas por tipo e por disciplina | “TX-14: 9 equações, 3 modelos” |
| Nível de cobertura das disciplinas | “TX-45 passou de C2 para C4” |
| Grau de desdobramento | “TX-22 passou de D3 para D4” |
| Níveis de revisão | “12 entradas em R2” |
| Investigações concluídas e abertas | Lista de `PB` com situação |
| Perguntas do Programa A respondidas com ajuda do B | Lista de `PQ` |
| Contradições abertas e resolvidas | Lista |

Nunca “a BCCT cobre 40% da transferência de calor”.

---

## 12. Enciclopédia ao usuário

A diretriz aprova o conceito de uma enciclopédia consultável pelo usuário, como **aplicação complementar** (§2). Este plano registra o que ela deve ser, para que a arquitetura já a comporte. **Ela não será construída nesta etapa.**

| Aspecto | Proposta |
|---|---|
| Público | Técnicos de campo, estudantes e projetistas |
| Conteúdo | Gerado do registro, nunca escrito à parte. O app e a enciclopédia leem as mesmas entradas |
| O que aparece | Só entradas com revisão R2 ou mais, salvo decisão do Júlio. A categoria epistêmica aparece sempre: uma heurística de campo é mostrada como heurística |
| Navegação | Pela taxonomia, por busca e pelas ligações entre entradas |
| Ligação com o app | De um resultado do app (“por que este DTD?”) para a entrada que o explica, e da entrada para as funcionalidades que a usam |
| Fontes | Referências completas em toda entrada, com respeito às licenças (seção 3.7) |
| Fora da internet | Por pacotes baixados sob demanda ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §12) |
| Versão | Cada entrada mostra a versão e a data da última revisão |
| Forma | Seção dentro do app ou aplicativo separado que lê os mesmos pacotes: decisão do Júlio ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §17) |
| Quando | Depois do piloto do registro e da camada de consumo ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16) |

---

## 13. Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| Volume sem qualidade | Base grande e pouco confiável | Padrão obrigatório; nenhuma meta de quantidade; checklist da seção 3.6 |
| Invenção por IA | Fontes, páginas e valores falsos na base | Regras da seção 3.5; nível R1 no máximo para revisão só de IA |
| Programa B tirando tempo do A | Erros do app continuam no ar | Segurança e achados S2 do A têm precedência (seção 5) |
| Direitos autorais | Reprodução indevida de normas e livros | Seção 3.7; parafrasear e citar |
| Desempenho do app | Base pesada no celular | Conhecimento fora do bundle principal, em pacotes ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §13) |
| Falsa sensação de completude | Decidir com base num número que não significa nada | Sem percentual de ciência ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §2) |
| Documentos e registro divergindo | Duas verdades | O registro vira a fonte, e os documentos passam a ser gerados ou conferidos por teste |
| Manutenção | Normas e fontes mudam | Registro de normas com situação; alerta do Observatório |

---

## 14. O que não fazer

- Não alterar cálculo, faixa, limite ou regra do app a partir do Programa B.
- Não implementar funcionalidades novas nesta etapa.
- Não retomar a implementação do Ecossistema de Adegas antes da condição da diretriz (§10).
- Não usar resposta de IA como fonte, nem tratar concordância entre IAs como validação.
- Não escolher fonte só por ser a mais recente.
- Não reproduzir tabelas e textos de normas e livros.
- Não publicar percentual de completude de disciplina ou da ciência.
- Não declarar nenhuma disciplina esgotada.

---

## 15. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: dois programas e um registro; método; fontes, natureza epistêmica, IA, direitos autorais; ciclos B1 a B5; 50 frentes; 64 investigações iniciais; semente de equações; papéis; texto para o ChatGPT; enciclopédia ao usuário; riscos |
