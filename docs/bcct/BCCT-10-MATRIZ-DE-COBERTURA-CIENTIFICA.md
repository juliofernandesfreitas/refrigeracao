# BCCT-10 · Matriz de cobertura científica

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1 · 2026-12-09

| Campo | Valor |
|---|---|
| Situação | Proposta para avaliação do Júlio e do ChatGPT |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §8 da diretriz (Observatório de Conhecimento) |
| Base | Taxonomia do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md); inventário do [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md); lacunas do [BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md); achados do [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md); perguntas do [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md); validação do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md) |
| Código alterado | Nenhum |

---

## 0. O que é

A matriz cruza **o que a ciência tem** (os nós da taxonomia) com **o que a BCCT já registrou** (itens, lacunas, achados, perguntas e validações). Ela responde, por disciplina:

- o que já existe na base e até onde chegou;
- o que falta, com o ID da lacuna ou da pergunta;
- que funcionalidade do app usa cada conhecimento;
- que conhecimento já foi pesquisado e ainda não é usado;
- onde há contradição registrada.

O BCCT-08 olha para cada **item do app** e pergunta “está provado?”. Esta matriz olha para cada **disciplina** e pergunta “o que a base tem dela?”. As duas se complementam.

A seção 7 traz o plano do **Observatório de Conhecimento**, que vai gerar esta matriz automaticamente quando o registro de entradas existir ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §11).

---

## 1. Escala de cobertura (C)

A cobertura de um nó é descrita pelo **estágio mais avançado** que alguma entrada dele alcançou, e pela **lista** das entradas em cada estágio. Não existe estágio “completo”.

| Nível | Nome | Critério | Exemplo de hoje |
|---|---|---|---|
| **C0** | Não mapeado | O assunto ainda não tem nó na taxonomia | Um assunto que alguém descobrir amanhã |
| **C1** | Mapeado | O nó existe com nome e pai | Capítulos que só aparecem como nome numa lista |
| **C2** | Desdobrado | O nó tem capítulos e âncoras de pesquisa (grau D3 ou D4 no BCCT-09) | `TX-08` Termodinâmica estatística |
| **C3** | Documentado | Há texto no repositório que explica o conhecimento e cita a fonte, mesmo fora do código (ficha, especificação, pesquisa de um PR) | Acústica de adegas na especificação do Bloco 6 (`TX-18`) |
| **C4** | Formalizado | Há equação, modelo ou regra escrita com variáveis, unidades, domínio de validade e fonte | Uma entrada no modelo do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11 |
| **C5** | Executável | O conhecimento é usado pelo app: um cálculo, uma regra, um dado exibido | Densidade do líquido saturado (`TER-006`) |
| **C6** | Validado | Além de executável, foi conferido contra referência independente (validação V3 ou mais no [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) | Psicrometria (`PSI-001` a `PSI-006`) |

### 1.1 Regras da escala

1. **O nível de uma disciplina é o nível mais alto entre as entradas cujo nó principal está nela.** As entradas que só usam a disciplina como nó secundário aparecem na seção 5, não no nível.
2. **C5 sem C4 é dívida, não mérito.** Hoje muitos itens do app são executáveis sem ter a ficha formal completa: a fórmula está no código, mas o domínio de validade e a fonte com página não estão registrados. Nesta versão, esses itens contam como C5, porque o conhecimento está em uso. A dívida aparece em duas colunas da seção 4: itens com confiabilidade **D** ou **E** e itens com fundamentação **F0 a F2** (escalas do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3).
3. **O nível nunca vira percentual.** Uma disciplina em C6 tem *pelo menos uma* entrada validada. Isso não diz nada sobre quanto da disciplina a base conhece.
4. **Nenhuma disciplina é “esgotada”.** Mesmo com todas as entradas atuais em C6, o nó continua aberto a capítulos novos (BCCT-09, §13).
5. **Quando o registro existir**, a cobertura passa a ser medida por entrada (conceito, equação, modelo, propriedade, regra), e não só pelos 130 itens do app.

---

## 2. Por que não há percentual de completude

O universo do conhecimento científico de uma disciplina não é enumerável: não existe um denominador honesto para “quanto da termodinâmica a base já tem”. Qualquer percentual desse tipo seria inventado, e a diretriz o proíbe (§8).

O que se pode contar com honestidade:

- **listas** (as entradas de um nó, as lacunas abertas, as contradições);
- **contagens absolutas** (12 equações registradas em `TX-14`);
- **razões sobre conjuntos finitos e explícitos do próprio app**, sempre com o denominador escrito. É o caso dos indicadores do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §7, como “14 de 130 itens do inventário com validação V3”. Eles medem a qualidade do que o app usa, não a cobertura da ciência, e devem sempre ser lidos assim.

---

## 3. Os 130 itens do inventário na taxonomia

Cada item do [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) recebe um nó principal. A distribuição foi conferida por script: os 130 itens aparecem uma única vez.

| Nó principal | Disciplina | Itens | Qtde |
|---|---|---|---|
| `TX-07` | Termodinâmica clássica | TER-004, TER-005, EQU-001, EQU-007 | 4 |
| `TX-11` | Propriedades termofísicas | TER-001, TER-002, TER-003, TER-006, TER-007, TER-008, VAC-005 | 7 |
| `TX-12` | Mecânica dos fluidos | EQU-006, CTE-006, CTE-007, CTE-009, CTE-010 | 5 |
| `TX-14` | Transferência de calor | EQU-002, CTE-001, CTE-003, CTE-004, CTE-005, ADG-005, ADG-007 | 7 |
| `TX-15` | Transferência de massa | CTE-008 | 1 |
| `TX-16` | Psicrometria | PSI-001 a PSI-007, ADG-008 | 8 |
| `TX-19` | Ciência dos materiais | CTE-002 | 1 |
| `TX-20` | Tribologia e lubrificação | FLU-005 | 1 |
| `TX-22` | Engenharia elétrica | CIC-012, ELE-001, ELE-002 | 3 |
| `TX-25` | Teoria de controle | CTL-001, CTL-002, CTL-003 | 3 |
| `TX-27` | Metrologia | MET-001 a MET-005, MET-007, MET-008, VAC-004 | 8 |
| `TX-30` | Engenharia frigorífica | detalhado abaixo | 50 |
| `TX-31` | Fluidos refrigerantes | FLU-001, FLU-004 | 2 |
| `TX-39` | Alimentos e conservação pelo frio | CTE-011, CTE-015, CTE-016 | 3 |
| `TX-40` | Outros bens perecíveis | ADG-001 a ADG-004 | 4 |
| `TX-41` | Engenharia ambiental e clima | FLU-002, FLU-003 | 2 |
| `TX-43` | Meteorologia e climatologia | MET-006, ADG-010 | 2 |
| `TX-46` | Detecção e diagnóstico de falhas | DIA-001 a DIA-013, SIM-001, SIM-002 | 15 |
| `TX-47` | IA aplicada | MET-009, IA-001 a IA-003 | 4 |
| | | **Total** | **130** |

Os 50 itens de `TX-30`, por subdisciplina:

| Nó | Subdisciplina | Itens | Qtde |
|---|---|---|---|
| `TX-30.1` | Ciclo teórico e real | CIC-001 a CIC-007, CIC-009, CIC-010, CIC-013 | 10 |
| `TX-30.3` | Compressores | SEL-004, SEL-005, SEL-006, SEL-008, CMP-001 a CMP-003, EQU-005 | 8 |
| `TX-30.4` | Condensadores | SEL-003, SEL-009 | 2 |
| `TX-30.5` | Evaporadores | SEL-001, SEL-002, SEL-007 | 3 |
| `TX-30.6` | Dispositivos de expansão | EQU-004, SIM-003 | 2 |
| `TX-30.7` | Componentes auxiliares | CIC-008 | 1 |
| `TX-30.9` | Carga de fluido | CIC-011 | 1 |
| `TX-30.10` | Comissionamento e vácuo | VAC-001, VAC-002, VAC-003, VAC-006 | 4 |
| `TX-30.12` | Modelagem de sistemas | EQU-003, SIM-004 | 2 |
| `TX-30.14` | Carga térmica de refrigeração | CTE-012 a CTE-014, CTE-017 a CTE-027, ADG-006, ADG-009, ADG-011 | 17 |

**Leitura.** 19 das 50 disciplinas são nó principal de algum item. As outras 31 não têm nenhum item principal: o app não usa diretamente nada delas, ou usa só como apoio (seção 5). Isso não é falha do app. Mostra onde o Programa B tem campo aberto ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)).

`TX-30` concentra 50 dos 130 itens, e `TX-46`, outros 15. Os achados mais graves do [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md) estão justamente nessas duas disciplinas.

---

## 4. Matriz por disciplina

Colunas:

- **D**: grau de desdobramento da taxonomia ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.5).
- **Itens**: quantidade de itens do inventário com nó principal na disciplina.
- **C**: nível de cobertura (seção 1).
- **Validados (V3+)**: itens conferidos contra referência independente.
- **Dívida**: itens com confiabilidade D ou E; entre parênteses, quantos itens têm fundamentação F0 a F2.
- **LAC, ACH, PQ**: lacunas, achados e perguntas de pesquisa cujo assunto principal está na disciplina.

A frente de pesquisa do Programa B de cada disciplina é `FB-nn`, com o mesmo número da disciplina (`FB-30` para `TX-30`; [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §6).

### 4.1 Área I · Fundamentos formais

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-01 Matemática | D4 | 0 | C2 | — | — | — | — | — |
| TX-02 Probabilidade e estatística | D4 | 0 | C2 | — | — | — | — | — |
| TX-03 Métodos numéricos | D4 | 0 | C2 | — | — | — | — | — |
| TX-04 Modelagem | D3 | 0 | C2 | — | — | — | — | — |

### 4.2 Área II · Ciências físicas e químicas

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-05 Física clássica | D3 | 0 | C2 | — | — | — | — | — |
| TX-06 Física moderna | D3 | 0 | C2 | — | — | — | — | — |
| TX-07 Termodinâmica clássica | D4 | 4 | C5 | — | TER-005 (2) | — | — | — |
| TX-08 Termodinâmica estatística | D3 | 0 | C2 | — | — | — | — | — |
| TX-09 Não equilíbrio | D3 | 0 | C2 | — | — | — | — | — |
| TX-10 Química física | D3 | 0 | C2 | — | — | — | — | — |
| TX-11 Propriedades termofísicas | D4 | 7 | C6 | TER-001, TER-002, TER-006 | — (2) | LAC-29 | ACH-15 | PQ-14 |

### 4.3 Área III · Ciências térmicas e dos fluidos

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-12 Mecânica dos fluidos | D4 | 5 | C6 | EQU-006, CTE-009 | — (0) | LAC-10, LAC-16 | — | — |
| TX-13 Escoamento multifásico | D4 | 0 | C2 | — | — | — | — | — |
| TX-14 Transferência de calor | D4 | 7 | C5 | — | — (1) | LAC-11, LAC-15 | ACH-13 | PQ-13, PQ-23 |
| TX-15 Transferência de massa | D4 | 1 | C5 | — | — (0) | LAC-19 | — | PQ-24 |
| TX-16 Psicrometria | D4 | 8 | C6 | PSI-001 a PSI-006 | — (0) | LAC-20 | — | PQ-25 |
| TX-17 CFD | D3 | 0 | C2 | — | — | — | — | — |
| TX-18 Acústica e vibrações | D3 | 0 | C3 | — | — | LAC-32 | — | — |

### 4.4 Área IV · Materiais e mecânica

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-19 Materiais | D3 | 1 | C5 | — | — (0) | — | — | — |
| TX-20 Tribologia | D3 | 1 | C5 | — | — (1) | LAC-28 | — | — |
| TX-21 Engenharia mecânica | D3 | 0 | C2 | — | — | — | — | — |

### 4.5 Área V · Eletricidade, eletrônica, controle e medição

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-22 Engenharia elétrica | D3 | 3 | C5 | — | — (2) | LAC-13 | ACH-11 | PQ-08, PQ-22 |
| TX-23 Eletrônica | D3 | 0 | C2 | — | — | — | — | — |
| TX-24 Eletrônica de potência | D3 | 0 | C2 | — | — | — | — | — |
| TX-25 Teoria de controle | D4 | 3 | C5 | — | — (1) | LAC-26 | ACH-19 | PQ-15 |
| TX-26 Automação | D3 | 0 | C2 | — | — | — | — | — |
| TX-27 Metrologia | D4 | 8 | C6 | MET-001, MET-002, MET-008 | MET-004 (3) | LAC-03, LAC-12 | ACH-03, ACH-10 | PQ-01 |
| TX-28 Instrumentação | D3 | 0 | C2 | — | — | — | — | — |

### 4.6 Área VI · Energia, refrigeração e climatização

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-29 Engenharia térmica | D3 | 0 | C2 | — | — | — | — | — |
| TX-30 Engenharia frigorífica | D4 | 50 | C5 | — | CIC-004, CIC-006, SEL-003, SEL-004, SEL-005, SEL-008, SEL-009, CMP-001, CTE-018 (19) | LAC-04, LAC-09, LAC-14, LAC-22, LAC-23 | ACH-05, ACH-06, ACH-07, ACH-12, ACH-16, ACH-18, ACH-22, ACH-25 | PQ-06, PQ-07, PQ-09, PQ-16, PQ-21, PQ-30 |
| TX-31 Fluidos refrigerantes | D4 | 2 | C5 | — | — (0) | LAC-05, LAC-25 | ACH-04 | PQ-02 |
| TX-32 Refrigeração doméstica | D3 | 0 | C2 | — | — | — | — | — |
| TX-33 Refrigeração comercial | D3 | 0 | C2 | — | — | — | — | — |
| TX-34 Refrigeração industrial | D3 | 0 | C3 | — | — | LAC-07 | — | PQ-19 |
| TX-35 Climatização | D3 | 0 | C2 | — | — | LAC-06, LAC-08 | — | PQ-18, PQ-20 |
| TX-36 Criogenia | D3 | 0 | C2 | — | — | — | — | — |
| TX-37 Tecnologias emergentes | D3 | 0 | C2 | — | — | — | — | — |
| TX-38 Bombas de calor | D3 | 0 | C2 | — | — | — | — | — |

### 4.7 Área VII · Conservação, ambiente e energia

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-39 Alimentos | D4 | 3 | C5 | — | CTE-016 (0) | LAC-17, LAC-18 | ACH-14 | PQ-10, PQ-11 |
| TX-40 Outros perecíveis | D3 | 4 | C5 | — | — (3) | — | ACH-08 | PQ-12 |
| TX-41 Ambiental e clima | D3 | 2 | C5 | — | — (0) | — | ACH-24 | — |
| TX-42 Eficiência energética | D3 | 0 | C2 | — | — | LAC-33 | — | — |
| TX-43 Meteorologia | D3 | 2 | C5 | — | MET-006, ADG-010 (2) | LAC-21 | ACH-21 | PQ-26 |

### 4.8 Área VIII · Sistemas, confiabilidade, segurança e conhecimento

| TX | D | Itens | C | Validados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-44 Confiabilidade | D3 | 0 | C2 | — | — | — | — | — |
| TX-45 Segurança | D3 | 0 | C2 | — | — | LAC-01 | — | PQ-17 |
| TX-46 Diagnóstico de falhas | D4 | 15 | C5 | — | DIA-003, DIA-004, DIA-006, SIM-001, SIM-002 (14) | LAC-02, LAC-30, LAC-31 | ACH-01, ACH-02, ACH-09, ACH-17 | PQ-03, PQ-04, PQ-05, PQ-29 |
| TX-47 IA aplicada | D3 | 4 | C5 | — | — (4) | LAC-27 | ACH-20 | PQ-28 |
| TX-48 Engenharia do conhecimento | D3 | 0 | C3 | — | — | LAC-34 | ACH-23, ACH-26 | — |
| TX-49 Normalização | D3 | 0 | C3 | — | — | LAC-24 | — | PQ-27 |
| TX-50 Simulação de sistemas | D3 | 0 | C3 | — | — | — | — | — |

**Conferência das atribuições:** as 34 lacunas, os 26 achados e as 30 perguntas aparecem cada um uma única vez nas tabelas acima, na disciplina do seu assunto principal. Muitos tocam outras disciplinas também; as ligações secundárias estão no BCCT-09, na linha *No app* de cada subdisciplina.

**Totais conferidos com o BCCT-08:** 14 itens validados (V3+) e 19 itens com confiabilidade D ou E, os mesmos números do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §7.

---

## 5. Uso, conhecimento parado e oportunidades

Esta seção cobre três pontos que a diretriz pede ao Observatório: **funcionalidades que usam cada conhecimento**, **conhecimento pesquisado ainda não usado** e **oportunidades de novas funcionalidades**. As oportunidades são só registro: nada aqui está autorizado para implementação. Toda mudança em cálculo segue a regra de ouro ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §2.1).

### 5.1 Disciplinas usadas só como apoio

Não têm item principal, mas o app depende delas:

| Disciplina | Onde o app usa | Por meio de |
|---|---|---|
| TX-02 Estatística | Pontuação e classificação do diagnóstico; estabilidade das leituras durante o vácuo | DIA-003, DIA-008, VAC-004 |
| TX-03 Métodos numéricos | Interpolação das tabelas de saturação; integração do simulador | TER-002, TER-003, SIM-* |
| TX-13 Multifásico | Risco de vaporização na linha de líquido; queda no filtro | EQU-006, CIC-008 |
| TX-28 Instrumentação | Leitura do vacuômetro por Bluetooth; protocolo de medição | MET-005, MET-008, VAC-004 |
| TX-26 Automação | Comunicação com instrumentos por BLE | `src/bluetooth/` |
| TX-33 Refrigeração comercial | Catálogo de controladores; perfis de câmaras e de adegas | CTL-*, CTE-024, ADG-* |
| TX-35 Climatização | Perfil de ar-condicionado do diagnóstico | DIA-001 |
| TX-45 Segurança | Classe de segurança dos fluidos; avisos da IA | FLU-004, IA-001 |
| TX-50 Simulação | Simulador interativo a 120 Hz | SIM-*, [`docs/simulador-120hz.md`](../simulador-120hz.md) |

### 5.2 Conhecimento pesquisado e ainda não usado (C3 sem C5)

| Origem | Conteúdo | Nó principal | Situação |
|---|---|---|---|
| PR #33, F-002 (Bloco 1) | Erro de instrumento (EN 837-1), casos de borda B-1 a B-13, validações V-01 a V-09 | TX-27.2, TX-27.5 | Analisado no BCCT-02, §19; não implementado |
| PR #33, F-003 (Bloco 2) | Expansão, VEE, CO₂ transcrítico, envelope do compressor, óleo POE | TX-30.6, TX-34.2, TX-30.3, TX-20.2 | Analisado; não implementado |
| PR #33, F-004 (Bloco 3) | Matriz de 9 falhas, gases não condensáveis, protocolo de campo de 8 passos, normas | TX-46.3, TX-49 | Parte aplicada (A1); o resto não |
| PR #33, propostas de diagnóstico | Propostas A1 a G9 | TX-46 | Lista de propostas |
| PR #37, clima, envoltória e infiltração | Clima ASHRAE, piso, infiltração | TX-43.1, TX-14, TX-12.7 | As fixtures estão na `main`; o texto, não |
| PR #52, `vacuo.ts` | Critérios de vácuo e de nitrogênio | TX-30.10 | Código em PR (VAC-006) |
| Especificação do Bloco 6 (F-007) | Acústica e vibração de adegas | TX-18 | Nada implementado (LAC-32) |
| PR #92, plano do Ecossistema de Adegas | Plano completo | TX-40.1, TX-33.8 | **Pausado** pela diretriz (§10); preservado intacto |
| BCCT-01 a 08 e esta série | Arquitetura e padrão da própria base | TX-48 | Proposta |

### 5.3 Oportunidades registradas

Ideias que a cobertura atual sugere. Cada uma depende de pesquisa (Programa A ou B) e de aprovação antes de virar funcionalidade.

| Disciplina | Oportunidade | Depende de |
|---|---|---|
| TX-27 | Mostrar a faixa de incerteza junto de SA, SR, DTD e CTOA | PQ-01 |
| TX-46 | Diagnóstico calibrado com casos de campo e acurácia medida | LAC-02, PQ-05 |
| TX-30.3 | Corrente, capacidade e potência esperadas pelo polinômio do compressor | PQ-06, PQ-08 |
| TX-45 | Orientação de carga máxima e de ventilação para A2L e A3 | PQ-17 |
| TX-34 | Diagnóstico de CO₂ transcrítico | PQ-19 |
| TX-35 | Carga térmica de climatização | PQ-20 |
| TX-23, TX-24 | Guia de códigos de erro e de diagnóstico de inverter | PQ-18 |
| TX-39 | Catálogo ampliado de produtos com propriedades por composição | PQ-10 |
| TX-18 | Verificação acústica da condensadora em adegas e residências | LAC-32 |
| TX-42 | Comparação de eficiência sazonal entre equipamentos | LAC-33 |
| TX-44 | Plano de manutenção preventiva com periodicidades com fonte | FB-44 |
| TX-47, TX-48 | IA que consulta a base e cita a entrada | PQ-28, [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §8 |
| Todas | Enciclopédia ao usuário (aprovada como conceito) | [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) §12 |

---

## 6. Contradições e dependências registradas

### 6.1 Contradições

O Observatório lista toda contradição aberta até que uma decisão registrada a resolva.

| ID | Contradição | Disciplina | Onde |
|---|---|---|---|
| ACH-02 | Dois motores de diagnóstico com lógicas diferentes | TX-46 | `diagnostico.ts` × simulador |
| ACH-08 | Quatro definições da temperatura da adega | TX-40 | `perfis.ts`, `degelo.ts`, `microclima.ts`, controladores |
| ACH-18 | Duas versões da margem do compressor | TX-30.3 | `selecao/index.ts` |
| ACH-19 | Limiar de *hunting*: 70% no simulador, 50% na F-001 | TX-25.3 | Simulador × ficha |
| ACH-04 | O texto do PR #33 inverte o sentido do erro do DTD em misturas | TX-31.4 | PR #33, decisão D-3 |
| F-007, P2 | DTD de congelados: 3,9 a 7,3 K no app, 6 a 8 K no Bloco 6 | TX-30.5 | [`pendencias.md`](../teoria/pendencias.md), item 9 |
| ACH-24 | GWP pelo AR4 sem a versão na tela; AR5 e AR6 dão outros valores | TX-41.2 | `fluidos-info.json` |

### 6.2 Dependências críticas

Dependências em que uma lacuna numa disciplina de base bloqueia outra disciplina:

| Bloqueado | Depende de | Por quê |
|---|---|---|
| TX-46 (calibrar o diagnóstico) | TX-27.2 (incerteza, PQ-01) | A zona limítrofe depende da incerteza de cada grandeza |
| TX-46 (faixas por aplicação) | TX-31.4 (convenção de mistura, PQ-02) | DTD e CTOA mudam com a convenção |
| TX-30.3 (seleção no ponto de projeto) | TX-01.2 e TX-27.8 (polinômio AHRI 540, PQ-06) | O catálogo precisa dos coeficientes |
| TX-30.14 (carga de produto) | TX-39.1, TX-39.2 (PQ-10) | Propriedades e fração de água não congelada |
| TX-47 (IA ancorada) | TX-48 e o registro ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md)) | Sem registro não há o que citar |
| Ecossistema de Adegas | Núcleo da arquitetura e motor universal ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §15) | Condição da diretriz para retomar |

---

## 7. Observatório de Conhecimento: plano

### 7.1 Objetivo

Dar ao Júlio, aos revisores e às IAs uma visão sempre atual do estado da base: o que existe, o que falta, o que está em conflito e o que mudou. O Observatório **não produz conhecimento**: ele lê o registro e mostra.

### 7.2 O que ele acompanha

Os 17 pontos do §8 da diretriz, com a forma honesta de medir cada um:

| Ponto da diretriz | Como se mede | Forma |
|---|---|---|
| Cobertura por disciplina | Nível C e grau D de cada nó (seção 1) | Nível + lista |
| Conceitos existentes | Entradas `CPT` por nó | Lista + contagem absoluta |
| Conceitos ausentes | Âncoras do BCCT-09 sem entrada; perguntas abertas | Lista |
| Profundidade científica | Aspectos do perfil de 28 preenchidos por entrada, agrupados nas 10 facetas | Facetas preenchidas por entrada, nunca média por disciplina |
| Equações catalogadas | Entradas `EQ`, com o resultado da checagem dimensional | Lista + contagem |
| Modelos físicos | Entradas `MOD` com domínio de validade | Lista |
| Propriedades | Conjuntos `PRP` com fonte, faixa e versão | Lista |
| Referências | Fontes registradas, com tipo, licença e entradas que citam cada uma | Lista |
| Regras de inferência | Entradas `RIN` com a evidência e os casos que as testam | Lista |
| Validações | Casos `CV` e nível V de cada entrada | Lista + níveis |
| Lacunas | `LAC` abertas e âncoras sem entrada | Lista |
| Contradições | Relações `contradiz` sem decisão registrada | Lista (seção 6.1) |
| Dependências | Relações `depende_de` e `usa_grandeza` | Grafo de dependências de cada entrada |
| Histórico de alterações | Versões das entradas e do registro (Git) | Linha do tempo |
| Funcionalidades que usam cada conhecimento | Relações `usado_por` e `implementado_em` | Lista por entrada e por funcionalidade |
| Conhecimento pesquisado ainda não usado | Entradas C3 ou C4 sem `usado_por` | Lista (seção 5.2) |
| Oportunidades de novas funcionalidades | Registro manual de oportunidades ligadas a entradas | Lista (seção 5.3) |

Os tipos de entrada (`CPT`, `EQ`, `MOD`, `PRP`, `RIN`, `CV`) e as relações (`contradiz`, `usado_por`…) estão definidos no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.

### 7.3 Relatórios gerados

Quando o registro existir, um script do build (`tools/bcct/observatorio`, proposto) vai gerar:

1. **Página por disciplina**: nível, entradas por tipo, lacunas, contradições, dependências e usos.
2. **Resumo geral**: esta matriz, gerada e não mais escrita à mão.
3. **Diferenças entre versões**: o que entrou, saiu ou mudou de nível desde a última versão do registro.
4. **Fila de pesquisa**: perguntas abertas ordenadas pelas regras do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4.

Os relatórios saem em Markdown, em `docs/bcct/observatorio/`, e em JSON para uma futura tela no app.

### 7.4 Alertas

O gerador falha ou avisa quando encontrar:

| Alerta | Gravidade |
|---|---|
| Entrada usada por um cálculo do app com confiabilidade D ou E | Erro (aparece no relatório e no CI) |
| Regra de diagnóstico sem caso de validação | Aviso |
| Entrada cuja única fonte é uma resposta de IA | Erro (a diretriz proíbe, §7) |
| Fonte sem licença registrada, ou com trecho reproduzido além do permitido | Erro |
| Norma citada que foi cancelada ou substituída | Aviso |
| Contradição aberta há mais de 90 dias | Aviso |
| ID citado que não existe; ID duplicado | Erro |
| Código com comentário `BCCT:` apontando para entrada inexistente | Erro |
| Qualquer texto do relatório com “% da disciplina”, “completo” ou “esgotado” aplicado à ciência | Erro |

### 7.5 Regras do Observatório

1. Nunca calcular percentual de completude de uma disciplina ou da ciência.
2. Toda contagem vem com o universo explícito (“de 130 itens do inventário”, “de 26 fluidos da tabela”).
3. Nenhuma disciplina recebe o rótulo “esgotada”, “completa” ou “concluída”.
4. Os relatórios são gerados do registro. Ninguém edita um relatório gerado à mão.
5. O histórico dos relatórios fica no Git, para comparar a evolução.

### 7.6 Fases

| Fase | O que existe | Quando |
|---|---|---|
| 1 | Esta matriz, escrita à mão | Agora |
| 2 | Relatórios gerados do registro em `docs/bcct/observatorio/` | Depois do piloto do registro ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16) |
| 3 | Tela de consulta para o Júlio (modo avançado do app ou página separada) | Depois da fase 2, se o Júlio aprovar |

---

## 8. Como esta matriz é atualizada

Enquanto estiver na fase 1:

- quando um item entrar no inventário, recebe nó principal na seção 3;
- quando uma lacuna, achado ou pergunta for criado, entra na linha da disciplina do seu assunto principal;
- quando a validação de um item chegar a V3, a disciplina pode subir para C6;
- toda mudança entra no histórico abaixo.

---

## 9. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: escala C0–C6; os 130 itens na taxonomia; matriz das 50 disciplinas; conhecimento parado e oportunidades; contradições; plano do Observatório |
