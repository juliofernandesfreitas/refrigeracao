# BCCT-10 · Matriz de cobertura científica

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 2.4 · 2026-12-17

| Campo | Valor |
|---|---|
| Situação | Proposta para avaliação do Júlio e do ChatGPT |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §8 da diretriz (Observatório de Conhecimento); seção 5 da segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4) |
| Base | Taxonomia do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md); inventário do [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md); lacunas do [BCCT-03](BCCT-03-MAPA-DE-LACUNAS.md); achados do [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md); perguntas do [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md); validação do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md) |
| Código alterado | Nenhum |

---

## 0. O que é

A matriz cruza **o que a ciência tem** (os nós da taxonomia) com **o que a BCCT já registrou** (itens, lacunas, achados, perguntas e validações). Ela responde, por disciplina:

- o que já existe na base e até onde chegou;
- o que falta, com o ID da lacuna ou da pergunta;
- que funcionalidade do app usa cada conhecimento;
- que conhecimento já foi pesquisado e ainda não é usado;
- onde há contradição registrada;
- em que **estado** está cada conhecimento: mapeado, pesquisado, documentado, formalizado, validado, executável, autorizado, usado ou ainda sem aplicação (seção 1, revisão 2).

O BCCT-08 olha para cada **item do app** e pergunta “está provado?”. Esta matriz olha para cada **disciplina** e pergunta “o que a base tem dela?”. As duas se complementam.

A seção 7 traz o plano do **Observatório de Conhecimento**, que vai gerar esta matriz automaticamente quando o registro de entradas existir ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §11).

---

## 1. Estados do conhecimento e escala de cobertura

Na versão 1, um só número (o nível C) tentava dizer tudo sobre um conhecimento: se estava mapeado, escrito, formalizado, em uso e validado. A segunda diretriz pediu para separar nove estados ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4, item 5). A revisão 2 faz isso com **seis eixos independentes**, e o nível C passa a ser só um resumo por disciplina (seção 1.5).

### 1.1 Os seis eixos

| Eixo | Pergunta | Valores | Medido em |
|---|---|---|---|
| **Mapa (D)** | Até onde a taxonomia desdobrou o assunto? | D1, D2, D3… sem máximo ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.5) | Nó `TX` |
| **Conteúdo (E)** | O que já foi pesquisado e escrito? | **E0** alvo: só a âncora existe · **E1** pesquisado: fonte primária localizada e lida, conclusão anotada · **E2** documentado: entrada no perfil do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11, com fonte e local · **E3** formalizado: variáveis, unidades, domínio de validade e forma legível por máquina, com checagem dimensional | Entrada |
| **Validação científica (VC)** | Há evidência de que o conhecimento descreve a realidade no seu domínio? | VC0 a VC3 (seção 1.3) | Entrada |
| **Execução (X)** | O app implementa e o teste confirma que implementa certo? | **X0** sem código · **X1** implementado, com verificação V1 a V3 ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) | Entrada e item do app |
| **Autorização (A)** | O Júlio autorizou o uso no app? | **A0** não · **A1** sim, com ficha e o mínimo da classe · **AL** legado: em uso antes desta governança ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6) | Entrada e item do app |
| **Uso (U)** | Alguma funcionalidade usa? | **U0** sem uso · **U1** usado por funcionalidade | Entrada |

### 1.2 Os nove estados pedidos pela diretriz

| Estado da diretriz | Definição na BCCT | Condição nos eixos | Como se conta |
|---|---|---|---|
| Profundidade do mapeamento | Quanto a taxonomia desdobrou o assunto | Grau D do nó | Nós por grau, por disciplina |
| Conhecimento pesquisado | Fonte primária localizada e lida | E ≥ E1 | Entradas e investigações (`PB`, `PQ`) por estado |
| Conhecimento documentado | Escrito no padrão, com fonte e local | E ≥ E2 | Entradas por tipo e por nó |
| Conhecimento formalizado | Legível por máquina, com unidades e domínio, dimensões conferidas | E = E3 | Entradas `EQ`, `MOD`, `RIN`, `CAU` em E3 |
| Conhecimento cientificamente validado | Evidência independente de que descreve a realidade | VC ≥ VC1 | Entradas por nível VC e por grau de independência da evidência |
| Conhecimento executável | Implementado e verificado | X = X1 | Entradas e itens com X1, por nível V |
| Conhecimento autorizado para utilização | Aprovado pelo Júlio para o app | A = A1 (ou AL, contado à parte como dívida) | Entradas e itens por A1 e AL |
| Conhecimento utilizado pelas funcionalidades | Lido por alguma tela ou cálculo | U = U1 | Entradas por funcionalidade (`FUN`) |
| Conhecimento ainda sem aplicação prática | Documentado, sem uso | E ≥ E2 e U = U0 | Lista; cada um é candidato a oportunidade (`OPO`) |

**Exemplos que mostram por que os eixos são independentes:**

- a primeira lei da termodinâmica pode estar em E3 e VC3 e não ter nenhum uso direto (U0);
- o limiar de oscilação da VET do simulador está em uso (U1) e é legado (AL), mas tem confiabilidade baixa e duas versões em conflito (ACH-19): executável não quer dizer validado;
- a tabela de saturação está verificada contra o REFPROP (V3), mas isso é **verificação** da implementação; a validação da equação de estado (VC) vem dos dados experimentais dos autores dela ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6).

### 1.3 Escala de validação científica (VC)

| Nível | Critério | Exemplo |
|---|---|---|
| **VC0** | Nenhuma evidência de validação registrada (pode estar correto; não foi mostrado) | Heurística de campo sem estudo |
| **VC1** | A fonte publica a comparação com dados experimentais, e a BCCT conferiu essa comparação e o domínio em que ela vale | Correlação com o desvio declarado contra o banco de dados que a gerou |
| **VC2** | Confirmação **independente** por evidência experimental ou de campo que não participou do ajuste (outro grupo, outra medição, dados novos), dentro do domínio. Concordância com outra formulação ou outra base de referência é verificação cruzada e, sozinha, não sobe a VC | Correlação testada por terceiros contra dados novos |
| **VC3** | Confirmação **nas condições de uso do app**: fluidos, faixas e equipamentos do campo, com dados experimentais ou casos de campo com causa confirmada | Regra de diagnóstico conferida em casos reais com o reparo confirmado |

Regras: VC só sobe com evidência de grau “experimento” ou “campo” ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.9); revisão só por IA nunca muda VC; concordância entre IAs não conta como evidência; uma lei física consolidada pode ser registrada direto em VC2 com a fonte que documenta a confirmação experimental, e não “por ser óbvia”.

*Classes de comparação* *(complementação final da K+, 2026-12-13; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5)*. Toda comparação de um caso CV tem uma classe, pelo grau de independência declarado:

| Comparação | Classe | Grau (`independencia`) | Sobe a VC? |
|---|---|---|---|
| Com o resultado matemático (solução analítica, identidade, limite) | Verificação matemática | `matematica` | Não |
| Entre algoritmos ou implementações da mesma fonte | Verificação computacional | `implementacao` | Não |
| Entre formulações científicas ou bases de referência | Verificação cruzada | `modelo`, `dados` | Não |
| Com evidência experimental ou de campo | Validação científica empírica | `experimento`, `campo` | Sim, pelos critérios acima |

Concordância entre modelos, por mais estreita, é verificação cruzada: não promove nenhum nível de VC sozinha. O compilador recusa caso de verificação com grau experimento ou campo (é validação, e precisa de escopo e domínio investigado) e caso de validação com outro grau.

*Como o compilador aplica a escala* *(etapa K+, 2026-12-10; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3, K-AUD-03 e K-AUD-09)*. Os critérios são cumulativos:

- **VC1:** caso CV de validação, de grau experimento ou campo, que passe.
- **VC2:** VC1 e um caso aprovado que declara dados independentes do ajuste da entrada.
- **VC3:** VC2 e um caso aprovado nas condições de uso do app.

Regras de aplicação:

- **Declarações.** A independência e as condições de uso são declaradas no escopo do caso; o compilador exige a declaração, e o revisor R2 a confere.
- **Escopo.** A VC aparece com o escopo da evidência: abrangência calculada, grandezas, pontos testados e regiões de interpolação declarada. Uma medição num ponto não valida a faixa inteira, e dois pontos testados não validam a região entre eles: a região só conta com espaçamento máximo declarado e justificado, entre pontos vizinhos testados, sem extrapolação (complementação da K+, KP-03).
- **Domínios.** Domínio de validade declarado (onde a entrada diz valer), investigado (o que cada caso examinou), verificado (cobertura dos casos de verificação aprovados) e validado (cobertura dos casos de validação empírica aprovados) são quatro coisas diferentes e aparecem separadas no estado compilado (K-AUD-09). “Abrangente” só quando a cobertura validada contém todo o domínio declarado.
- **Lei consolidada.** A regra acima sobre lei consolidada em VC2 exige, no compilador, um caso que reproduza a comparação publicada.
- **Harmonização com o BCCT-12 §7.9** *(complementação final da K+)*. A divergência registrada na versão 2.2 (o exemplo “outra formulação” da linha VC2 contra a regra 3 do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.9) foi resolvida pelo Júlio pela distinção das classes de comparação acima: a linha VC2 passou a exigir evidência experimental ou de campo independente do ajuste, como a regra 3 já dizia. Texto anterior no histórico.

### 1.4 Regras entre os eixos

1. **X1 pede E3**, exceto no legado. Código em uso sem entrada formalizada é **dívida** (era a regra “C5 sem C4” da versão 1) e aparece no Observatório.
2. **A1 pede o mínimo da classe** S, C ou I ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6). AL não é aprovação retroativa e não vale para nada criado depois da revisão 2.
3. **U1 pede A1 ou AL.** Uma funcionalidade que use entrada A0 faz o compilador falhar.
4. **Maturidade documental não é conhecimento validado.** Indicadores do eixo E (quanto foi escrito) e do eixo VC (quanto foi mostrado contra a realidade) aparecem lado a lado e **nunca** são somados num índice único.
5. Nenhum eixo vira percentual de disciplina (seção 2).

### 1.5 Escala de cobertura (C): resumo por disciplina

A escala C continua, como **resumo** do estágio mais avançado que alguma entrada da disciplina alcançou, para comparar com a versão 1. Quando o registro existir, ela é calculada a partir dos eixos.

| Nível | Nome | Critério | Exemplo de hoje |
|---|---|---|---|
| **C0** | Não mapeado | O assunto ainda não tem nó na taxonomia | Um assunto que alguém descobrir amanhã |
| **C1** | Mapeado | O nó existe com nome e pai (D1 ou D2) | Capítulos que só aparecem como nome numa lista |
| **C2** | Desdobrado | O nó tem capítulos e âncoras de pesquisa (D3 ou mais) | `TX-08` Termodinâmica estatística |
| **C3** | Documentado | Há texto no repositório que explica o conhecimento e cita a fonte, mesmo fora do código (E2, ou documento equivalente fora do registro) | Acústica de adegas na especificação do Bloco 6 (`TX-18`) |
| **C4** | Formalizado | Há equação, modelo ou regra com variáveis, unidades, domínio de validade e fonte (E3) | Uma entrada no modelo do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11 |
| **C5** | Executável | O conhecimento é usado pelo app (X1 e U1) | Densidade do líquido saturado (`TER-006`) |
| **C6** | Verificado contra referência independente | Além de executável, conferido contra referência independente (V3 no [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) | Psicrometria (`PSI-001` a `PSI-006`) |

**Correção da revisão 2.** Na versão 1, C6 se chamava “Validado”. O critério sempre foi V3, que é **verificação** (o código concorda com outra referência), não validação científica. O nome mudou para não sugerir o que o nível não mede; o critério e o código C6 continuam os mesmos. A validação científica agora tem eixo próprio (VC).

### 1.6 Regras da escala C

1. **O nível de uma disciplina é o nível mais alto entre as entradas cujo nó principal está nela.** As entradas que só usam a disciplina como nó secundário aparecem na seção 5, não no nível.
2. **C5 sem C4 é dívida, não mérito.** Hoje muitos itens do app são executáveis sem ter a ficha formal completa: a fórmula está no código, mas o domínio de validade e a fonte com página não estão registrados. Esses itens contam como C5 porque o conhecimento está em uso, com autorização AL. A dívida aparece em duas colunas da seção 4: itens com confiabilidade **D** ou **E** e itens com fundamentação **F0 a F2** (escalas do [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3).
3. **O nível nunca vira percentual.** Uma disciplina em C6 tem *pelo menos uma* entrada verificada. Isso não diz nada sobre quanto da disciplina a base conhece.
4. **Nenhuma disciplina é “esgotada”.** Mesmo com todas as entradas atuais em C6, o nó continua aberto a capítulos novos ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §13).
5. **Quando o registro existir**, a cobertura passa a ser medida por entrada e pelos eixos da seção 1.1, e não só pelos 130 itens do app.

---

## 2. Por que não há percentual de completude

O universo do conhecimento científico de uma disciplina não é enumerável: não existe um denominador honesto para “quanto da termodinâmica a base já tem”. Qualquer percentual desse tipo seria inventado, e a diretriz o proíbe (§8). A segunda diretriz repete a proibição e acrescenta outra: não confundir **maturidade documental** (quanto está escrito) com **conhecimento científico adquirido** (quanto foi mostrado contra a realidade). Por isso os indicadores da seção 7.7 vêm em famílias separadas que nunca se somam.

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

**Leitura.** 19 das 58 disciplinas são nó principal de algum item. As outras 39 não têm nenhum item principal: o app não usa diretamente nada delas, ou usa só como apoio (seção 5). Isso não é falha do app. Mostra onde o Programa B tem campo aberto ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)).

`TX-30` concentra 50 dos 130 itens, e `TX-46`, outros 15. Os achados mais graves do [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md) estão justamente nessas duas disciplinas.

---

## 4. Matriz por disciplina

Colunas:

- **D**: grau de desdobramento da taxonomia ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.5).
- **Itens**: quantidade de itens do inventário com nó principal na disciplina.
- **C**: nível de cobertura (seção 1).
- **Verificados (V3+)**: itens conferidos contra referência independente. Na versão 1 a coluna se chamava “Validados (V3+)”; o critério não mudou, mas V3 é **verificação**, não validação científica (seção 1.5).
- **Dívida**: itens com confiabilidade D ou E; entre parênteses, quantos itens têm fundamentação F0 a F2.
- **LAC, ACH, PQ**: lacunas, achados e perguntas de pesquisa cujo assunto principal está na disciplina.

A frente de pesquisa do Programa B de cada disciplina é `FB-nn`, com o mesmo número da disciplina (`FB-30` para `TX-30`; [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §6).

### 4.1 Área I · Fundamentos formais

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-01 Matemática | D4 | 0 | C2 | — | — | — | — | — |
| TX-02 Probabilidade e estatística | D4 | 0 | C2 | — | — | — | — | — |
| TX-03 Métodos numéricos | D4 | 0 | C2 | — | — | — | — | — |
| TX-04 Modelagem | D4 | 0 | C2 | — | — | — | — | — |

### 4.2 Área II · Ciências físicas e químicas

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-05 Física clássica | D3 | 0 | C2 | — | — | — | — | — |
| TX-06 Física moderna | D3 | 0 | C2 | — | — | — | — | — |
| TX-07 Termodinâmica clássica | D4 (D5 em TX-07.5) | 4 | C5 | — | TER-005 (2) | — | — | — |
| TX-08 Termodinâmica estatística | D4 | 0 | C2 | — | — | — | — | — |
| TX-09 Não equilíbrio | D4 | 0 | C2 | — | — | — | — | — |
| TX-10 Química física | D3 | 0 | C2 | — | — | — | — | — |
| TX-11 Propriedades termofísicas | D4 | 7 | C6 | TER-001, TER-002, TER-006 | — (2) | LAC-29 | ACH-15 | PQ-14 |

### 4.3 Área III · Ciências térmicas e dos fluidos

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-12 Mecânica dos fluidos | D4 | 5 | C6 | EQU-006, CTE-009 | — (0) | LAC-10, LAC-16 | — | — |
| TX-13 Escoamento multifásico | D4 | 0 | C2 | — | — | — | — | — |
| TX-14 Transferência de calor | D4 | 7 | C5 | — | — (1) | LAC-11, LAC-15 | ACH-13 | PQ-13, PQ-23 |
| TX-15 Transferência de massa | D4 | 1 | C5 | — | — (0) | LAC-19 | — | PQ-24 |
| TX-16 Psicrometria | D4 | 8 | C6 | PSI-001 a PSI-006 | — (0) | LAC-20 | — | PQ-25 |
| TX-17 CFD | D4 | 0 | C2 | — | — | — | — | — |
| TX-18 Acústica e vibrações | D3 | 0 | C3 | — | — | LAC-32 | — | — |
| TX-51 Física das edificações *(nova)* | D3 | 0 | C2 | — | — | — | — | — |

### 4.4 Área IV · Materiais e mecânica

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-19 Materiais | D4 | 1 | C5 | — | — (0) | — | — | — |
| TX-20 Tribologia | D4 | 1 | C5 | — | — (1) | LAC-28 | — | — |
| TX-21 Engenharia mecânica | D4 | 0 | C2 | — | — | — | — | — |

### 4.5 Área V · Eletricidade, eletrônica, controle e medição

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-22 Engenharia elétrica | D4 | 3 | C5 | — | — (2) | LAC-13 | ACH-11 | PQ-08, PQ-22 |
| TX-23 Eletrônica | D4 | 0 | C2 | — | — | — | — | — |
| TX-24 Eletrônica de potência | D4 | 0 | C2 | — | — | — | — | — |
| TX-25 Teoria de controle | D4 | 3 | C5 | — | — (1) | LAC-26 | ACH-19 | PQ-15 |
| TX-26 Automação | D4 | 0 | C2 | — | — | — | — | — |
| TX-27 Metrologia | D4 (D5 em TX-27.2) | 8 | C6 | MET-001, MET-002, MET-008 | MET-004 (3) | LAC-03, LAC-12 | ACH-03, ACH-10 | PQ-01 |
| TX-28 Instrumentação | D4 | 0 | C2 | — | — | — | — | — |

### 4.6 Área VI · Energia, refrigeração e climatização

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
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
| TX-52 Hidráulica e fluidos secundários *(nova)* | D3 | 0 | C2 | — | — | — | — | — |
| TX-56 Refrigeração para transporte *(nova)* | D3 | 0 | C2 | — | — | — | — | — |
| TX-57 Gerenciamento térmico de sistemas *(nova)* | D3 | 0 | C2 | — | — | — | — | — |

### 4.7 Área VII · Conservação, ambiente e energia

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-39 Alimentos | D4 | 3 | C5 | — | CTE-016 (0) | LAC-17, LAC-18 | ACH-14 | PQ-10, PQ-11 |
| TX-40 Outros perecíveis | D3 | 4 | C5 | — | — (3) | — | ACH-08 | PQ-12 |
| TX-41 Ambiental e clima | D3 | 2 | C5 | — | — (0) | — | ACH-24 | — |
| TX-42 Eficiência energética | D3 | 0 | C2 | — | — | LAC-33 | — | — |
| TX-43 Meteorologia | D3 | 2 | C5 | — | MET-006, ADG-010 (2) | LAC-21 | ACH-21 | PQ-26 |

### 4.8 Área VIII · Sistemas, confiabilidade, segurança e conhecimento

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-44 Confiabilidade | D3 | 0 | C2 | — | — | — | — | — |
| TX-45 Segurança | D3 | 0 | C2 | — | — | LAC-01 | — | PQ-17 |
| TX-46 Diagnóstico de falhas | D4 (D5 em TX-46.2) | 15 | C5 | — | DIA-003, DIA-004, DIA-006, SIM-001, SIM-002 (14) | LAC-02, LAC-30, LAC-31 | ACH-01, ACH-02, ACH-09, ACH-17, ACH-27 | PQ-03, PQ-04, PQ-05, PQ-29 |
| TX-47 IA aplicada | D4 | 4 | C5 | — | — (4) | LAC-27 | ACH-20 | PQ-28 |
| TX-48 Engenharia do conhecimento | D4 | 0 | C3 | — | — | LAC-34 | ACH-23, ACH-26 | — |
| TX-49 Normalização | D3 | 0 | C3 | — | — | LAC-24 | — | PQ-27 |
| TX-50 Simulação de sistemas | D4 | 0 | C3 | — | — | — | — | — |

### 4.9 Área IX · Ciências da vida, humanas e históricas *(nova na revisão 2)*

| TX | D | Itens | C | Verificados (V3+) | Dívida | LAC | ACH | PQ |
|---|---|---|---|---|---|---|---|---|
| TX-53 Microbiologia aplicada | D3 | 0 | C2 | — | — | — | — | — |
| TX-54 Fisiologia térmica humana | D3 | 0 | C2 | — | — | — | — | — |
| TX-55 Fatores humanos e ergonomia | D3 | 0 | C2 | — | — | — | — | — |
| TX-58 História da ciência e da tecnologia do frio | D3 | 0 | C2 | — | — | — | — | — |

**Conferência das atribuições:** as 34 lacunas, os 27 achados (26 da auditoria inicial e o ACH-27, de 2026-12-23) e as 30 perguntas aparecem cada um uma única vez nas tabelas acima, na disciplina do seu assunto principal. Muitos tocam outras disciplinas também; as ligações secundárias estão no BCCT-09, na linha *No app* de cada subdisciplina.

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

### 5.3 Oportunidades registradas (`OPO`)

Ideias que a cobertura atual sugere. Cada uma depende de pesquisa (Programa A ou B) e de aprovação antes de virar funcionalidade. Na revisão 2 elas ganharam ID `OPO` ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §11.4), na mesma ordem da versão 1, e o processo de descoberta ficou no [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15, com os 11 campos que a diretriz pede. Todas estão no estado **registrada**: os 11 campos são preenchidos quando cada uma for analisada.

| ID | Disciplina | Oportunidade | Depende de | Estado |
|---|---|---|---|---|
| OPO-0001 | TX-27 | Mostrar a faixa de incerteza junto de SA, SR, DTD e CTOA | PQ-01 | analisada (etapa K; `bcct/oportunidades/`, com os 11 campos; não implementada) |
| OPO-0002 | TX-46 | Diagnóstico calibrado com casos de campo e acurácia medida | LAC-02, PQ-05 | registrada |
| OPO-0003 | TX-30.3 | Corrente, capacidade e potência esperadas pelo polinômio do compressor | PQ-06, PQ-08 | registrada |
| OPO-0004 | TX-45 | Orientação de carga máxima e de ventilação para A2L e A3 (segurança do Programa A, mantida) | PQ-17 | registrada |
| OPO-0005 | TX-34 | Diagnóstico de CO₂ transcrítico | PQ-19 | registrada |
| OPO-0006 | TX-35 | Carga térmica de climatização | PQ-20 | registrada |
| OPO-0007 | TX-23, TX-24 | Guia de códigos de erro e de diagnóstico de inverter | PQ-18 | registrada |
| OPO-0008 | TX-39 | Catálogo ampliado de produtos com propriedades por composição | PQ-10 | registrada |
| OPO-0009 | TX-18 | Verificação acústica da condensadora em adegas e residências | LAC-32 | registrada |
| OPO-0010 | TX-42 | Comparação de eficiência sazonal entre equipamentos | LAC-33 | registrada |
| OPO-0011 | TX-44 | Plano de manutenção preventiva com periodicidades com fonte | FB-44 | registrada |
| OPO-0012 | TX-47, TX-48 | IA que consulta a base e cita a entrada | PQ-28, [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §8 | registrada |
| OPO-0013 | Todas | Enciclopédia ao usuário (aprovada como conceito) | [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) §12 | registrada |
| OPO-0014 | TX-28.4, TX-22.10 | *(revisão 2)* Vazão de refrigerante e capacidade por sensor virtual, a partir de pressões, temperaturas e do mapa do compressor | PQ-06, PQ-08, PB-017, PB-094 | registrada |
| OPO-0015 | TX-46.2, TX-27.7 | *(revisão 2)* Detector de regime permanente antes de registrar as leituras do diagnóstico | PB-017, PB-065 | registrada |
| OPO-0016 | TX-51.1, TX-51.2 | *(revisão 2)* Risco de condensação e de gelo na envoltória de câmaras (barreira de vapor, pontes térmicas) | LAC-15, PB-095 | registrada |
| OPO-0017 | TX-56.3, TX-56.4 | *(revisão 2)* Carga térmica de transporte e coeficiente K de carrocerias isotérmicas | PB-100 | registrada |
| OPO-0018 | TX-15.4, TX-46.8 | *(revisão 2)* Prognóstico do crescimento de geada e do momento de degelo | PQ-24, PB-031 | registrada |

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
| TX-46 (falhas simultâneas) *(revisão 2)* | TX-46.13 e TX-02.12 (diagnóstico por consistência; inferência causal), PB-014, PB-067, PB-069 | Sem estudo de interações, o motor só pode supor efeitos independentes ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.8) |
| Validação científica de qualquer regra (VC ≥ VC1) *(revisão 2)* | Casos experimentais e de campo com causa confirmada (BCCT-08, §5.3) | Sem eles, o motor só pode ser verificado, não validado |

---

## 7. Observatório de Conhecimento: plano

### 7.1 Objetivo

Dar ao Júlio, aos revisores e às IAs uma visão sempre atual do estado da base: o que existe, o que falta, o que está em conflito e o que mudou. O Observatório **não produz conhecimento**: ele lê o registro e mostra.

### 7.2 O que ele acompanha

Os 17 pontos do §8 da diretriz e os da seção 5 da segunda diretriz, com a forma honesta de medir cada um:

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
| Oportunidades de novas funcionalidades | Registro `OPO` e busca de candidatos no build ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §11.4) | Lista por estado (seção 5.3) |
| *Revisão 2:* estados do conhecimento | Eixos D, E, VC, X, A e U (seção 1) | Contagem por eixo, nunca somada |
| *Revisão 2:* maturidade e confiabilidade | Estado E e confiabilidade A a E por entrada | Distribuição por nível |
| *Revisão 2:* validações | Casos por grau de independência; VC por entrada | Lista + contagem |
| *Revisão 2:* referências verificadas | Fontes com local conferido × fontes-alvo | Contagem com o universo |

Os tipos de entrada (`CPT`, `EQ`, `MOD`, `PRP`, `RIN`, `CV`) e as relações (`contradiz`, `usado_por`…) estão definidos no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.

### 7.3 Relatórios gerados

Quando o registro existir, um script do build (`tools/bcct/observatorio`, proposto) vai gerar:

1. **Página por disciplina**: nível, entradas por tipo, lacunas, contradições, dependências e usos.
2. **Resumo geral**: esta matriz, gerada e não mais escrita à mão.
3. **Diferenças entre versões**: o que entrou, saiu ou mudou de nível desde a última versão do registro.
4. **Fila de pesquisa**: perguntas abertas ordenadas pelas regras do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4.

Os relatórios saem em Markdown, em `docs/bcct/observatorio/`, e em JSON para uma futura tela no app.

*Etapa L (2026-12-17; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5).* Implementado em `tools/bcct/observatorio.ts`, com o painel HTML em `tools/bcct/painel.ts`; tudo se regenera com `npm run bcct:gerar`, e um teste confere que o que está no repositório é o que o gerador produz. Os quatro relatórios existem ([`resumo.md`](observatorio/resumo.md), [`disciplinas/`](observatorio/disciplinas/), [`diferencas.md`](observatorio/diferencas.md) e [`fila-de-pesquisa.md`](observatorio/fila-de-pesquisa.md)), mais o [`observatorio.json`](observatorio/observatorio.json) e o [`painel.html`](observatorio/painel.html). Os 12 alertas da seção 7.4 estão implementados; o que não dá para conferir automaticamente (pontuação exibida como probabilidade, trecho reproduzido além do permitido) aparece como “não verificável automaticamente” ou, no primeiro caso, com uma varredura textual de apoio.

### 7.4 Alertas

O gerador falha ou avisa quando encontrar:

| Alerta | Gravidade |
|---|---|
| Entrada usada por um cálculo do app com confiabilidade D ou E | Erro para entrada nova; aviso para item legado (AL), que já é dívida conhecida. *Revisão 2: na versão 1 era erro para todos, o que faria o CI falhar desde o primeiro dia com os 19 itens D ou E já existentes* |
| Entrada A1 sem o mínimo da sua classe; funcionalidade usando entrada A0 *(revisão 2)* | Erro |
| Pontuação heurística exibida como probabilidade *(revisão 2)* | Erro ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2.5) |
| Relação causal sem o campo de evidências contrárias *(revisão 2)* | Aviso |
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
| 2 | Relatórios gerados do registro em `docs/bcct/observatorio/` | **Feita na etapa L** (2026-12-17; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5) |
| 3 | Tela de consulta para o Júlio (modo avançado do app ou página separada) | Depois da fase 2, se o Júlio aprovar. O `painel.html` da fase 2 é um arquivo gerado no repositório, não uma tela do app |

### 7.7 Indicadores objetivos (revisão 2)

Os indicadores se dividem em **três famílias que nunca se somam**: o **mapa** (o que se planeja conhecer), o **documental** (o que está escrito) e o **científico** (o que foi mostrado contra a realidade). Toda contagem traz o universo. Os valores abaixo foram contados por script nos documentos em 2026-12-09; os que dependem do registro ficam “não computável” até a etapa L ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16).

| # | Família | Indicador | Universo | Valor em 2026-12-09 | Fonte da contagem |
|---|---|---|---|---|---|
| I-01 | Mapa | Disciplinas por grau D | 58 disciplinas | 31 em D4, 27 em D3 | [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §2 |
| I-02 | Mapa | Subdisciplinas com código | Nós `TX-nn.m` | 542 | BCCT-09 |
| I-03 | Mapa | Subdisciplinas em D5 ou mais | 542 subdisciplinas | 3 (TX-07.5, TX-27.2, TX-46.2) | BCCT-09 |
| I-04 | Mapa | Lacunas da taxonomia: âncoras sem entrada | Âncoras do BCCT-09 | Não computável (o registro não existe) | — |
| I-05 | Documental | Entradas por tipo (`CPT`, `EQ`, `MOD`, `PRP`, `GRZ`, `CST`, `RIN`, `CAU`, `CV`, `EXP`) e por estado E | Registro | 0 (o registro não existe) | — |
| I-06 | Documental | Equações registradas com checagem dimensional aprovada | Entradas `EQ` | 0 | — |
| I-07 | Documental | Modelos catalogados com domínio de validade | Entradas `MOD` | 0 | — |
| I-08 | Documental | Fichas de teoria | `docs/teoria/fichas/` | 3 (F-001, F-002, F-007) | Pasta |
| I-09 | Documental | Itens do app por fundamentação F | 130 itens | F0: 3 · F1: 26 · F2: 25 · F3: 17 · F4: 51 · F5: 8 | [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) |
| I-10 | Documental | Referências verificadas no registro de fontes | Fontes registradas | Não computável (o registro de fontes não existe; nesta revisão nenhuma fonte nova foi aberta) | — |
| I-11 | Científico | Itens do app por nível de verificação V | 130 itens | V0: 14 · V1: 68 · V2: 34 · V3: 14 | BCCT-02 |
| I-12 | Científico | Itens do app com validação V4 ou V5 | 130 itens | 0 | BCCT-02 |
| I-13 | Científico | Itens do app por confiabilidade | 130 itens | A: 30 · B: 40 · C: 41 · D: 17 · E: 2 | BCCT-02 |
| I-14 | Científico | Entradas por nível VC e casos de validação por grau de independência | Registro | 0 | — |
| I-15 | Governança | Itens do app com autorização AL e com A1 | Itens em uso | AL: todos os que estão no app · A1: 0 (a porta ainda não existe) | [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6 |
| I-16 | Pesquisa | Lacunas, achados e perguntas do Programa A | — | 34 `LAC` · 26 `ACH` · 30 `PQ`; nenhuma `PQ` registrada como respondida | BCCT-01, 03, 07 |
| I-17 | Pesquisa | Investigações do Programa B por situação | `PB` registradas | 104 propostas (64 da versão 1 e 40 novas: PB-065 a PB-104), em 5 ciclos; concluídas: 0 | [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §7 |
| I-18 | Pesquisa | Contradições abertas | Seção 6.1 | 7 | Esta matriz |
| I-19 | Aplicação | Oportunidades por estado | `OPO` registradas | 18 registradas; 0 analisadas, priorizadas ou descartadas ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15.3) | Seção 5.3 |
| I-20 | Aplicação | Conhecimento sem aplicação prática | Entradas com E ≥ E2 | Não computável até o registro; hoje, lista manual na seção 5.2 | — |
| I-21 | Evolução | Diferença entre versões: entradas criadas, retiradas, que mudaram de estado | Versões do registro | Não computável; hoje, os históricos de cada documento | Git |

**Como ler.** I-09 e I-11 a I-13 medem a qualidade do que o app usa, com o universo dos 130 itens. Eles não dizem nada sobre quanto da ciência a base cobre. I-01 a I-03 medem o tamanho do mapa, que pode crescer sem que nada tenha sido pesquisado. Um avanço real de conhecimento aparece em I-05, I-06, I-07, I-10 e I-14, que hoje estão em zero porque o registro ainda não existe: isso é o retrato honesto desta etapa, não uma falha.

*Etapa L (2026-12-17; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5).* Os 21 indicadores são calculados pelo Observatório a partir do registro, do compilador e destas tabelas, e ficam em [`observatorio/resumo.md`](observatorio/resumo.md), com o valor desta coluna ao lado. A coluna “Valor em 2026-12-09” desta tabela não muda: é o registro da contagem à mão, e o Observatório a lê para a comparação. Onde a fonte é documento, o cálculo bate com ela; I-04, I-10, I-20 e I-21 deixaram de ser “não computável”. A escala C calculada (seção 1.6) diverge da matriz da seção 4 em 5 de 58 disciplinas (TX-18, TX-34, TX-48, TX-49 e TX-50: C3 escrito, C2 calculado), porque o C3 dessas linhas vem de documento fora do registro, que o Observatório não enxerga.

---

## 8. Como esta matriz é atualizada

Enquanto estiver na fase 1:

- quando um item entrar no inventário, recebe nó principal na seção 3;
- quando uma lacuna, achado ou pergunta for criado, entra na linha da disciplina do seu assunto principal;
- quando a verificação de um item chegar a V3, a disciplina pode subir para C6;
- quando uma oportunidade for registrada, ela ganha o próximo `OPO` na seção 5.3;
- os indicadores da seção 7.7 são recontados por script a cada versão, com a data;
- toda mudança entra no histórico abaixo.

---

## 9. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: escala C0–C6; os 130 itens na taxonomia; matriz das 50 disciplinas; conhecimento parado e oportunidades; contradições; plano do Observatório |
| 2 | 2026-12-09 | Segunda diretriz. **Seção 1 reescrita**: seis eixos (D, E, VC, X, A, U), os nove estados da diretriz, escala VC0–VC3, regras entre eixos; a escala C virou resumo (seções 1.5 e 1.6). **C6 renomeado**: era “Validado”, com o mesmo critério V3; passou a “Verificado contra referência independente”, porque V3 é verificação. Coluna “Validados (V3+)” da seção 4 renomeada “Verificados (V3+)”, pelo mesmo motivo. Disciplinas novas TX-51 a TX-58 e área IX na matriz; 15 disciplinas em D4; D5 piloto. Oportunidades com ID `OPO-0001` a `OPO-0018` (as 13 da versão 1 na mesma ordem, mais 5). Dependências novas na seção 6.2. Alertas: o de confiabilidade D/E passou a distinguir entrada nova de legado; três alertas novos. **Seção 7.7** nova, com 21 indicadores em famílias que não se somam, contados por script |
| 2.1 | 2026-12-10 | Seção 5.3: `OPO-0001` passou de “registrada” a “analisada”, com o registro legível por máquina criado na etapa K ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3). Nada implementado |
| 2.2 | 2026-12-10 | Etapa K+ ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4): nota na seção 1.3 sobre como o compilador aplica a escala VC (critérios cumulativos, escopo da evidência, lei consolidada) e a divergência entre o exemplo “outra formulação” e a regra 3 do BCCT-12 §7.9, deixada para o Júlio. Nenhum nível ou critério foi redefinido |
| 2.3 | 2026-12-13 | Complementação final da K+ ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5), harmonização pedida pelo Júlio. **Linha VC2 da §1.3 reescrita**; texto anterior: “Confirmação **independente**: outro grupo, outros dados ou outra formulação concordam dentro do domínio”. Tabela nova das classes de comparação (verificação matemática, computacional e cruzada; validação científica empírica). Item “Escopo” ampliado (texto anterior: “A VC aparece com o escopo da evidência: abrangência, grandezas e faixa dos pontos executados. Uma medição num ponto não valida a faixa inteira.”) e item “Domínios” novo. O item “Divergência para o Júlio” (texto anterior: “O exemplo “outra formulação” da linha VC2 diverge da regra 3 do BCCT-12, §7.9, segundo a qual VC só sobe com experimento ou campo. O compilador segue a regra 3 até a decisão do Júlio.”) virou “Harmonização com o BCCT-12 §7.9”. Nenhuma entrada mudou de nível |
| 2.4 | 2026-12-17 | Etapa L ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6.5): nota da seção 7.3 sobre o Observatório implementado; seção 7.6, fase 2 marcada como feita (texto anterior da coluna “Quando”: “Depois do piloto do registro (BCCT-12, §16)”) e nota na fase 3 sobre o painel; nota na seção 7.7 sobre os valores calculados e as divergências da escala C. Nenhum valor das tabelas mudou |
| 2.5 | 2026-12-23 | §4, linha da TX-46: ACH-27 acrescentado (era “ACH-01, ACH-02, ACH-09, ACH-17”); conferência das atribuições com 27 achados (era “os 26 achados”). A tabela do §7.7 continua com os valores de 2026-12-09: o I-16 conta 26 achados naquela data e 27 a partir de 2026-12-23 |
