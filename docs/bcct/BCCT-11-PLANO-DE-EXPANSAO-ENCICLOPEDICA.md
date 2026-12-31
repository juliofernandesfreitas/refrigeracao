# BCCT-11 · Plano de expansão enciclopédica (Programa B)

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 2.2 · 2026-12-10

| Campo | Valor |
|---|---|
| Situação | Aprovado pelo Júlio em 2026-12-09: ordem dos ciclos e das investigações (P-06); frentes FB-51 a FB-58 (P-01) |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §2, §3 e §7 da diretriz; seção 6 da segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4) |
| Relação | O Programa A continua no [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md). Este documento cria o Programa B |
| Código alterado | Nenhum |

---

## 0. Objetivo

Construir, de forma permanente e sem limite artificial, a camada enciclopédica da BCCT: o conhecimento científico e técnico de todas as disciplinas da [taxonomia](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), **independentemente de haver hoje uma funcionalidade que o use**.

O Programa B não termina. Ele tem ciclos, e cada ciclo aprofunda o anterior.

Na revisão 2, a ordem dos ciclos passou a seguir as prioridades científicas da segunda diretriz (seção 4), o programa ganhou tipos de pesquisa (fundamental, avançada, interdisciplinar, matemática, experimental, computacional, emergente e de fronteira; seção 4.3), 40 investigações novas (PB-065 a PB-104), as frentes das disciplinas novas (FB-51 a FB-58) e um processo permanente de descoberta de aplicações (seção 15). As investigações não se restringem às funcionalidades existentes ou planejadas.

---

## 1. Dois programas, um registro

| | Programa A · Consolidação | Programa B · Expansão enciclopédica |
|---|---|---|
| Pergunta | O que o app já calcula está certo? | O que a ciência sabe que a base ainda não tem? |
| Ponto de partida | Achados, lacunas e as 30 perguntas (BCCT-01, 03, 07) | Taxonomia (BCCT-09) e matriz de cobertura (BCCT-10) |
| Fila | `PQ-01` a `PQ-30` e as que vierem | Investigações `PB-nnn`, agrupadas em frentes `FB-nn` |
| Prioridade | Segurança primeiro; depois o que afeta o diagnóstico | Prioridades científicas da segunda diretriz, camadas e ciclos (seção 4); cede à segurança do Programa A |
| Saída | Correções propostas para o código, com teste | Entradas no registro: conceitos, equações, modelos, propriedades, regras, casos |
| Toca no código? | Sim, pela regra de ouro (ficha, aprovação do Júlio, teste) | **Não.** O que o Programa B encontra só chega ao código passando pelo Programa A |

Os dois escrevem no **mesmo registro**, com os **mesmos IDs** e o **mesmo padrão** ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md)). Uma entrada criada pelo Programa B pode responder a uma pergunta do Programa A, e vice-versa.

**O Programa A fica inteiro na revisão 2.** As 30 perguntas (`PQ-01` a `PQ-30`), os achados (`ACH`), as lacunas (`LAC`), as prioridades P1 a P5 e as ondas do [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md) não mudaram. Os objetivos continuam separados: o A corrige e consolida o que o app usa; o B expande o conhecimento.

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

Na ordem (revisão 2):

1. **Precedência do Programa A em segurança.** Achados de segurança e falhas críticas do Programa A (LAC-01, PQ-17, achados de severidade S2) passam à frente de qualquer investigação do Programa B (seção 5). É assim que a segurança continua garantida sem que a expansão de TX-45 seja prioridade do Programa B.
2. **Prioridades científicas da segunda diretriz.** As 30 disciplinas marcadas no [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §2, que correspondem às 22 áreas pedidas ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4).
3. **Base do Programa A.** O que as 30 perguntas precisam. Uma investigação que responde a uma `PQ` segue a prioridade da `PQ`, mesmo que a sua frente esteja num ciclo posterior (seção 5).
4. **Dependência.** O que muitas outras disciplinas usam, pelas camadas do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §12.
5. **Uso no campo.** O que o técnico enfrenta toda semana.
6. **Fontes acessíveis.** O que dá para pesquisar com fontes abertas ou já disponíveis.

*Versão 1:* 1. segurança; 2. base do Programa A; 3. uso no campo; 4. dependência; 5. fontes acessíveis. A segurança saiu do primeiro critério do Programa B e virou precedência do Programa A, que é onde ela já era tratada (LAC-01, PQ-17); o efeito prático para a segurança do app é o mesmo.

### 4.2 Ciclos

| Ciclo | Foco | Disciplinas | Meta do ciclo |
|---|---|---|---|
| **B1** · Fundação científica | Matemática, estatística, termodinâmica, propriedades, metrologia, ciclo frigorífico, fluidos e diagnóstico: a base de que o Programa A e o motor de inferência dependem | TX-01, TX-02, TX-07, TX-11, TX-27, TX-30, TX-31, TX-46 | Primeiras entradas documentadas (E2) e formalizadas (E3) nessas disciplinas ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1); piloto do formato de equação (PB-006); inventário de dados experimentais (PB-070) e protocolo de casos de campo (PB-071) |
| **B2** · Termodinâmica avançada e ciências térmicas e dos fluidos | Termodinâmica estatística e do não equilíbrio; fluidos, multifásico, calor, massa, psicrometria, lubrificação | TX-08, TX-09, TX-12, TX-13, TX-14, TX-15, TX-16, TX-20 | Entradas E2 em todas; equações centrais formalizadas (seção 8) |
| **B3** · Computação, modelagem, conhecimento e IA | Métodos numéricos, modelagem, CFD, IA aplicada, engenharia do conhecimento, simulação | TX-03, TX-04, TX-17, TX-47, TX-48, TX-50 | Entradas E2 em todas; fundamentos de verificação, reprodutibilidade e calibração que a arquitetura usa ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7 e §10) |
| **B4** · Engenharias elétrica, eletrônica, de controle, mecânica e de materiais | Elétrica, eletrônica, potência, controle, automação, instrumentação, materiais, mecânica | TX-19, TX-21, TX-22, TX-23, TX-24, TX-25, TX-26, TX-28 | Entradas E2 em todas |
| **B5** · Aplicações, disciplinas novas e fronteira | As outras 28 disciplinas: setores (domésticos, comerciais, industriais, transporte), climatização, alimentos e perecíveis, ambiente, eficiência, confiabilidade, segurança, normas, criogenia, tecnologias emergentes, as disciplinas novas TX-51 a TX-58, e as investigações de fronteira que não servem à base dos ciclos anteriores | TX-05, TX-06, TX-10, TX-18, TX-29, TX-32 a TX-45, TX-49, TX-51 a TX-58 | Entradas E2 em todas; registro de normas vigentes |
| **B6 em diante** | Volta ao B1 com mais profundidade | Todas | Subcapítulos (D5 e além), mais casos de validação, revisões R2 e R3 |

Regras dos ciclos:

- Um ciclo não espera o anterior acabar por inteiro: uma investigação pode começar quando as entradas de que ela depende existirem. Os ciclos B2 a B4 podem correr em paralelo, se houver quem pesquise.
- Uma investigação que responde a uma `PQ` do Programa A segue a prioridade da `PQ` (critério 3). Exemplos: PB-011 (TX-45, PQ-17) fica no B1; PB-039 (PQ-10), PB-041 (PQ-11), PB-044 (PQ-26) e PB-054 (PQ-27) estão no B5 pela disciplina, mas podem ser puxadas quando o Programa A pedir.
- Não há percentual de “ciclo concluído”: o ciclo fecha quando o Júlio decide, com base na lista de entradas e de lacunas do Observatório ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7).
- Estar no B5 não é “menos importante”: é só a ordem desta etapa, fixada pelas prioridades que o Júlio deu. A ordem muda quando ele mudar as prioridades.

*Versão 1:* B1 (TX-02, 07, 11, 27, 30, 31, 45, 46), com a meta “TX-45 sobe para D4”; B2 (TX-12 a 16, 20, 22, 25, 28, 39, 43); B3 (TX-23, 24, 32 a 35, 38, 40 a 42, 44, 47 a 50); B4 (TX-01, 03 a 06, 08 a 10, 17 a 19, 21, 26, 29, 36, 37); B5 em diante, volta ao B1. A tabela da seção 6 mostra o ciclo da versão 1 de cada frente.

### 4.3 Tipos de pesquisa

A segunda diretriz pede que o Programa B inclua pesquisas fundamentais, avançadas, interdisciplinares, matemáticas, experimentais, computacionais, emergentes e de fronteira. O tipo é uma **etiqueta** (uma investigação pode ter várias), não uma hierarquia e não um ciclo.

| Sigla | Tipo | O que é | Exemplos |
|---|---|---|---|
| FUN | Fundamental | Princípios, leis e deduções, independentemente de aplicação | PB-006, PB-066, PB-074 |
| AVA | Avançada | Além do livro-texto de graduação: modelos e literatura especializados | PB-008, PB-022, PB-076 |
| INT | Interdisciplinar | Junta duas ou mais grandes áreas da taxonomia | PB-039, PB-067, PB-097 |
| MAT | Matemática | Estrutura matemática, dedução, métodos, prova | PB-001, PB-069, PB-082 |
| EXP | Experimental | Dados experimentais publicados, bancos de ensaios, protocolos de ensaio e de coleta em campo. **A IA não faz experimentos**: ela levanta e organiza dados publicados e redige protocolos que pessoas executam | PB-013, PB-070, PB-071 |
| COM | Computacional | Algoritmos, verificação numérica, simulação, reprodutibilidade | PB-057, PB-081, PB-088 |
| APL | Aplicada | Engenharia de equipamentos e de campo. Era o tipo implícito da maior parte do lote da versão 1 | PB-015, PB-034, PB-045 |
| EME | Emergente | Tema com literatura recente e crescente, ainda sem consenso | PB-055, PB-072, PB-077 |
| FRO | Fronteira | Pergunta aberta na ciência; pode nunca virar funcionalidade, e isso não a desqualifica | PB-061, PB-103, PB-104 |

A classificação das 64 investigações da versão 1 é inicial e pode ser revista. A categoria epistêmica (seção 3.3) é outra coisa: o tipo diz que pesquisa é; a categoria diz quão firme é o conhecimento que ela produz.

---

## 5. Relação com o Programa A

| Situação | O que acontece |
|---|---|
| Uma entrada do Programa B responde a uma `PQ` | A resposta passa a citar a entrada; a decisão sobre o código continua no Programa A |
| O Programa B encontra erro num item do código | Abre achado (`ACH`) ou lacuna (`LAC`) e entra na fila do Programa A |
| O Programa A precisa de um fundamento | Pede uma investigação `PB` com prioridade |
| Os dois disputam tempo | Segurança e achados S2 do Programa A vêm primeiro. Fora disso, o Júlio decide a proporção de cada ciclo |
| Uma investigação do B responde a uma `PQ` *(revisão 2)* | Segue a prioridade da `PQ` no Programa A, mesmo que a sua frente esteja num ciclo posterior do B (seção 4.2) |
| Uma investigação do B revela uma aplicação *(revisão 2)* | Vira oportunidade `OPO` (seção 15); não vira funcionalidade sem aprovação |

As 30 perguntas e o texto do BCCT-07 continuam valendo como estão. O BCCT-07 ganhou uma seção com as regras complementares da diretriz (§6.1).

---

## 6. Frentes de pesquisa (FB)

Cada disciplina da taxonomia tem uma frente permanente com o mesmo número: `FB-07` é a frente de `TX-07`. A frente reúne as investigações, as fontes e o histórico da disciplina.

Na revisão 2, a coluna “Ciclo de entrada” segue a seção 4.2, e a coluna “v1” guarda o ciclo da versão 1. As frentes FB-51 a FB-58 acompanham as disciplinas novas e têm a mesma situação delas: aprovadas pelo Júlio em 2026-12-09 (P-01; [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §2.1).

| Frente | Disciplina | Ciclo de entrada | v1 | Primeiro foco |
|---|---|---|---|---|
| FB-01 | Matemática | B1 | B4 | Derivadas parciais e transformada de Legendre aplicadas à termodinâmica |
| FB-02 | Probabilidade e estatística | B1 | B1 | Inferência bayesiana e métricas para o diagnóstico |
| FB-03 | Métodos numéricos | B3 | B4 | Interpolação de tabelas de propriedades e erro |
| FB-04 | Modelagem | B3 | B4 | Análise de sensibilidade e incerteza de modelos |
| FB-05 | Física clássica | B5 | B4 | Mecânica e eletromagnetismo de motores e sensores |
| FB-06 | Física moderna | B5 | B4 | Bases físicas dos efeitos calóricos e termoelétricos |
| FB-07 | Termodinâmica clássica | B1 | B1 | Relações termodinâmicas e exergia do ciclo |
| FB-08 | Termodinâmica estatística | B2 | B4 | Propriedades de transporte pela teoria cinética |
| FB-09 | Não equilíbrio | B2 | B4 | Produção de entropia em trocadores e escoamentos |
| FB-10 | Química física | B5 | B4 | Equilíbrio líquido-vapor de misturas e de óleo com refrigerante |
| FB-11 | Propriedades termofísicas | B1 | B1 | Equações de estado de referência e sua incerteza |
| FB-12 | Mecânica dos fluidos | B2 | B2 | Perda de carga e escoamento por portas |
| FB-13 | Escoamento multifásico | B2 | B2 | Padrões, fração de vazio, queda de pressão, escoamento estrangulado |
| FB-14 | Transferência de calor | B2 | B2 | Convecção, ebulição, condensação e trocadores aletados |
| FB-15 | Transferência de massa | B2 | B2 | Geada e analogia calor-massa |
| FB-16 | Psicrometria | B2 | B2 | Formulações de referência e processos |
| FB-17 | CFD | B3 | B4 | Quando a CFD é necessária e quando não é |
| FB-18 | Acústica e vibrações | B5 | B4 | Ruído de condensadoras e limites |
| FB-19 | Materiais | B4 | B4 | Isolantes e compatibilidade |
| FB-20 | Tribologia | B2 | B2 | Óleo e refrigerante: solubilidade e viscosidade |
| FB-21 | Engenharia mecânica | B4 | B4 | Alívio de pressão e fadiga de tubos |
| FB-22 | Engenharia elétrica | B4 | B2 | Motores monofásicos e qualidade de energia |
| FB-23 | Eletrônica | B4 | B3 | Condicionamento de sensores e falhas de placa |
| FB-24 | Eletrônica de potência | B4 | B3 | Inversores e acionamento de compressores |
| FB-25 | Teoria de controle | B4 | B2 | Estabilidade da VET e lógica de degelo |
| FB-26 | Automação | B4 | B4 | Protocolos e dados de instrumentos conectados |
| FB-27 | Metrologia | B1 | B1 | Incerteza das grandezas derivadas e dos instrumentos de campo |
| FB-28 | Instrumentação | B4 | B2 | Vacuômetros e sensores de temperatura de tubo |
| FB-29 | Engenharia térmica | B5 | B4 | Exergia e recuperação de calor |
| FB-30 | Engenharia frigorífica | B1 | B1 | Física das falhas e ciclo real de referência |
| FB-31 | Fluidos refrigerantes | B1 | B1 | Segurança e classificação dos fluidos |
| FB-32 | Refrigeração doméstica | B5 | B3 | Circuitos, falhas e ensaios |
| FB-33 | Refrigeração comercial | B5 | B3 | Expositores, câmaras e cortinas de ar |
| FB-34 | Refrigeração industrial | B5 | B3 | Amônia e CO₂ transcrítico |
| FB-35 | Climatização | B5 | B3 | Carga térmica e sistemas |
| FB-36 | Criogenia | B5 | B4 | Ciclos de liquefação e aplicações em alimentos |
| FB-37 | Tecnologias emergentes | B5 | B4 | Maturidade das tecnologias calóricas |
| FB-38 | Bombas de calor | B5 | B3 | Desempenho sazonal e degelo |
| FB-39 | Alimentos | B5 | B2 | Propriedades, congelamento e respiração |
| FB-40 | Outros perecíveis | B5 | B3 | Vinho e farmacêuticos |
| FB-41 | Ambiental e clima | B5 | B3 | Métricas de clima por versão do IPCC |
| FB-42 | Eficiência energética | B5 | B3 | Indicadores e conversões |
| FB-43 | Meteorologia | B5 | B2 | Dados climáticos de projeto no Brasil |
| FB-44 | Confiabilidade | B5 | B3 | Dados de falha e estratégias de manutenção |
| FB-45 | Segurança | B5 | B1 | Limites de carga de inflamáveis; amônia e CO₂. *PB-011 fica no B1 porque responde à PQ-17 do Programa A* |
| FB-46 | Diagnóstico de falhas | B1 | B1 | Métodos e avaliação de FDD |
| FB-47 | IA aplicada | B3 | B3 | Recuperação com citação e avaliação |
| FB-48 | Engenharia do conhecimento | B3 | B3 | Ontologias reaproveitáveis no registro |
| FB-49 | Normalização | B5 | B3 | Registro de normas vigentes |
| FB-50 | Simulação de sistemas | B3 | B3 | Integração em tempo real e validação de simuladores |
| FB-51 | Física das edificações *(nova)* | B5 | — | Calor, ar e umidade em envoltórias de câmaras |
| FB-52 | Hidráulica e fluidos secundários *(nova)* | B5 | — | Circuitos de água gelada e fluidos secundários |
| FB-53 | Microbiologia aplicada *(nova)* | B5 | — | Legionella e higiene de sistemas |
| FB-54 | Fisiologia térmica humana *(nova)* | B5 | — | Estresse por frio em câmaras |
| FB-55 | Fatores humanos e ergonomia *(nova)* | B5 | — | Vieses no diagnóstico e confiança na automação |
| FB-56 | Refrigeração para transporte *(nova)* | B5 | — | Carrocerias isotérmicas e carga térmica |
| FB-57 | Gerenciamento térmico de sistemas *(nova)* | B5 | — | Tubos de calor e termossifões |
| FB-58 | História do frio *(nova)* | B5 | — | História do diagnóstico e dos fluidos |

---

## 7. Lote de investigações

Saídas esperadas, pelos tipos de entrada do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4: **CPT** conceito, **EQ** equação, **MOD** modelo, **PRP** propriedade ou conjunto de dados, **RIN** regra de inferência, **CV** caso de validação, **CAU** relação causal contextualizada.

As fontes da última coluna são **alvos**: nomes a procurar e conferir, não referências já verificadas. “A confirmar” e “a levantar” marcam o que nem como alvo está firme. Quando a investigação complementa uma pergunta do Programa A, a `PQ` aparece entre parênteses.

**Revisão 2.** As tabelas foram reorganizadas pelos ciclos novos (seção 4.2) e ganharam duas colunas: **Tipo** (seção 4.3) e **v1** (o ciclo da investigação na versão 1; “—” para as novas). Os IDs, os textos, as saídas e as fontes-alvo das 64 investigações da versão 1 não mudaram. As investigações PB-065 a PB-104 são novas.

### 7.1 Ciclo B1 · Fundação científica

| PB | Frente | Investigação | Tipo | Saída | Fontes-alvo | v1 |
|---|---|---|---|---|---|---|
| PB-001 | FB-27 | Propagação de incerteza até SA, SR, DTD e CTOA: modelo, coeficientes de sensibilidade, correlação entre leituras (PQ-01) | MAT · APL | EQ, MOD, CV | JCGM 100; JCGM 101 | B1 |
| PB-002 | FB-27 | Incerteza típica dos instrumentos de campo por classe: manômetros, transdutores, pinças, termopares, vacuômetros | EXP · APL | PRP | EN 837-1; IEC 60584-1; manuais de fabricantes | B1 |
| PB-003 | FB-27 | Erros na medição de temperatura de tubo: contato, isolamento, condução, tempo de resposta | EXP · APL | CPT, MOD | ASHRAE 41.1; literatura de medição de temperatura de superfície | B1 |
| PB-004 | FB-02 | Inferência bayesiana para diagnóstico: verossimilhança, prioris, atualização sequencial (PQ-05) | MAT · COM | CPT, EQ | Livros-texto de estatística bayesiana (por exemplo Gelman et al.) | B1 |
| PB-005 | FB-02 | Métricas de classificadores com intervalo de confiança; calibração de probabilidades | MAT | CPT, EQ | Literatura de avaliação de classificadores; intervalo de Wilson | B1 |
| PB-006 | FB-07 | Relações de Maxwell e Clausius-Clapeyron com dedução completa (piloto do formato de equação) | FUN · MAT | EQ | Callen; Moran e Shapiro; Çengel e Boles | B1 |
| PB-007 | FB-07 | Exergia do ciclo de compressão de vapor por componente | FUN · AVA | MOD | Bejan; Kotas | B1 |
| PB-008 | FB-11 | Equação de estado usada para cada um dos 26 fluidos do app, com a incerteza declarada pelos autores (PQ-14) | AVA · COM | PRP, CPT | Artigos originais das equações; documentação do CoolProp e do REFPROP | B1 |
| PB-009 | FB-11 | Modelos e parâmetros de mistura; incerteza para misturas com HFO (ACH-15) | AVA | CPT, PRP | Lemmon e Jacobsen; Kunz e Wagner; publicações do NIST | B1 |
| PB-010 | FB-31 | Classes de segurança: LFL, velocidade de queima, classe 2L, toxicidade; métodos de ensaio | EXP · APL | CPT, PRP | ASHRAE 34; ISO 817 | B1 |
| PB-011 | FB-45 | Lógica dos limites de carga de inflamáveis em ambientes ocupados (PQ-17) | APL | EQ, RIN | IEC 60335-2-40; IEC 60335-2-89; ISO 5149-1; EN 378 | B1 |
| PB-013 | FB-30 | Física das falhas: assinatura de cada falha nas grandezas medidas, a partir de estudos de falha implantada (PQ-03, PQ-29) | EXP · APL | MOD, RIN, CV | Breuker e Braun (1998); Kim et al. (NIST); Yuill e Braun | B1 |
| PB-014 | FB-30 | Falhas simultâneas e efeitos que se somam ou se cancelam | EXP · AVA | CPT, CV | Mesmas, e estudos de falhas múltiplas | B1 |
| PB-015 | FB-46 | Panorama dos métodos de FDD em HVAC&R | APL | CPT | Katipamula e Brambley (2005); Kim e Katipamula (2018) | B1 |
| PB-016 | FB-46 | Protocolos e métricas de avaliação de FDD de equipamentos unitários | EXP · APL | CPT, CV | Yuill e Braun; ANSI/ASHRAE 207 | B1 |
| PB-017 | FB-46 | Residuais desacoplados e sensores virtuais | AVA · COM | MOD | Li e Braun | B1 |
| PB-018 | FB-30 | Ciclo real de referência por entalpias, com perdas de carga e superaquecimento (PQ-30) | FUN · APL | MOD, CV | ASHRAE Fundamentals; Stoecker e Jones; Dossat | B1 |
| PB-065 | FB-46 | Detecção de regime permanente antes do diagnóstico: detectores por média móvel e variância, janela, limiares e efeito nos falsos alarmes (TX-46.2; MET-005) | EXP · COM | RIN, MOD, CV | Trabalhos do NIST sobre regime permanente em FDD (autores e ano a confirmar); ANSI/ASHRAE 207 | — |
| PB-066 | FB-01 | Estrutura matemática da termodinâmica: formas diferenciais exatas, transformada de Legendre, funções homogêneas de Euler, convexidade e estabilidade (TX-01.1, TX-07.5) | FUN · MAT | CPT, EQ | Callen, *Thermodynamics and an Introduction to Thermostatistics* (2.ª ed.); Zemansky e Dittman | — |
| PB-067 | FB-02 | Inferência causal: modelos causais estruturais, intervenção, contrafactuais e identificabilidade, como base das relações `CAU` (TX-02.12, TX-46.12; ARQ-02) | MAT · INT · AVA | CPT, EQ | Pearl, *Causality* (2.ª ed., 2009); Peters, Janzing e Schölkopf, *Elements of Causal Inference* (2017); Hernán e Robins (edição a confirmar) | — |
| PB-068 | FB-27 | Incerteza por Monte Carlo, incerteza de modelo e leituras correlacionadas: quando a primeira ordem do GUM não basta (TX-27.2; ARQ-04) | MAT · COM | EQ, MOD, CV | JCGM 101:2008; JCGM 102:2011 | — |
| PB-069 | FB-46 | Diagnóstico por consistência e falhas múltiplas: conflitos, diagnósticos mínimos, seleção da próxima medição pela entropia esperada (TX-46.13, TX-46.14; ARQ-05) | MAT · COM · AVA | CPT, EQ, RIN | Reiter (1987); de Kleer e Williams (1987); Peng e Reggia (1990) | — |
| PB-070 | FB-30 | Inventário de bases públicas de dados experimentais com falhas implantadas: equipamento, condições, instrumentos, incerteza e licença de uso (ARQ-06) | EXP | PRP, CV | Relatórios do NIST sobre falhas em bombas de calor (Kim et al.); projeto ASHRAE RP-1043, resfriadores de líquido (autores e disponibilidade a confirmar); outras bases a levantar | — |
| PB-071 | FB-46 | Protocolo de coleta de casos de campo com causa confirmada: dados mínimos, instrumentos, confirmação da causa, anonimização e consentimento (ARQ-06; [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) | EXP | Protocolo, CV | ANSI/ASHRAE 207; Yuill e Braun; ABNT NBR ISO/IEC 17025 (parte metrológica); Lei 13.709/2018 (LGPD), para dados pessoais | — |
| PB-072 | FB-11 | Equações de estado de nova geração para HFO e misturas: formulações multiparamétricas recentes, SAFT, lacunas de dados experimentais e incerteza (TX-11.3, TX-11.4, TX-11.13; ACH-15) | EME · AVA | CPT, PRP | Gross e Sadowski (2001), PC-SAFT; Span, *Multiparameter Equations of State* (2000); publicações recentes do NIST (a levantar) | — |

PB-011 é de TX-45, mas fica no B1 porque responde à PQ-17 do Programa A (segurança de inflamáveis). Não é expansão de TX-45.

### 7.2 Ciclo B2 · Termodinâmica avançada e ciências térmicas e dos fluidos

| PB | Frente | Investigação | Tipo | Saída | Fontes-alvo | v1 |
|---|---|---|---|---|---|---|
| PB-019 | FB-12 | Fator de atrito: Colebrook, Churchill, Haaland, Swamee-Jain; comparação e domínio | FUN · APL | EQ | White; Fox e McDonald; artigos originais | B2 |
| PB-020 | FB-12 | Coeficientes de perda em acessórios | EXP · APL | PRP | Idelchik; Crane TP-410 (atenção à licença) | B2 |
| PB-021 | FB-12 | Escoamento por portas: Gosney-Olama, Fritzsche-Lilienblum, Tamm e comparações (LAC-16) | AVA · EXP | EQ, MOD, CV | Gosney e Olama (1975); Foster et al.; ASHRAE Refrigeration | B2 |
| PB-022 | FB-13 | Padrões de escoamento bifásico em tubos | AVA | MOD | Taitel e Dukler; Wojtan, Ursenbacher e Thome | B2 |
| PB-023 | FB-13 | Fração de vazio e inventário de fluido | AVA | EQ, MOD | Zivi; Rouhani e Axelsson; Premoli | B2 |
| PB-024 | FB-13 | Queda de pressão bifásica | AVA | EQ | Lockhart e Martinelli; Friedel; Müller-Steinhagen e Heck | B2 |
| PB-025 | FB-13 | Escoamento estrangulado em capilares e orifícios | AVA | MOD | ASHRAE Refrigeration (capilares); literatura de metaestabilidade | B2 |
| PB-026 | FB-14 | Convecção forçada interna | FUN | EQ | Incropera; Gnielinski | B2 |
| PB-027 | FB-14 | Ebulição em escoamento | AVA | EQ | Shah; Kandlikar; Gungor e Winterton; Chen | B2 |
| PB-028 | FB-14 | Condensação em tubos | AVA | EQ | Shah; Cavallini et al. | B2 |
| PB-029 | FB-14 | Trocadores aletados: eficiência de aleta, lado do ar, ε-NTU seco e molhado (PQ-23) | AVA · APL | EQ, MOD | Schmidt; Wang, Chi e Chang; Braun, Klein e Mitchell (1989) | B2 |
| PB-030 | FB-14 | Condução transiente e tempo de resfriamento de produtos | FUN · MAT | EQ | Incropera; ASHRAE Refrigeration | B2 |
| PB-031 | FB-15 | Formação e densificação de geada (PQ-24) | AVA · EXP | MOD | Hayashi et al.; revisões sobre geada em evaporadores | B2 |
| PB-032 | FB-15 | Analogia de Chilton-Colburn e relação de Lewis | FUN | EQ | Incropera; Threlkeld | B2 |
| PB-033 | FB-16 | Formulações de referência do ar úmido e da pressão de saturação | FUN · MAT | EQ | Hyland e Wexler (1983); IAPWS; ASHRAE Fundamentals | B2 |
| PB-034 | FB-16 | Processos psicrométricos: SHR, fator de bypass, ponto de orvalho do aparelho | APL | MOD | ASHRAE Fundamentals; Kuehn, Ramsey e Threlkeld | B2 |
| PB-042 | FB-20 | Solubilidade e viscosidade de misturas de óleo e refrigerante | EXP · INT | PRP, CPT | Literatura de pares óleo-refrigerante; boletins de fabricantes de óleo | B2 |
| PB-062 | FB-08 | Propriedades de transporte pela teoria cinética | FUN · AVA | CPT, EQ | Chapman e Cowling; Hirschfelder, Curtiss e Bird | B4 |
| PB-073 | FB-08 | Simulação molecular (dinâmica molecular e Monte Carlo) para propriedades de fluidos novos e de misturas com óleo (TX-08.5) | COM · FRO | CPT | Allen e Tildesley, *Computer Simulation of Liquids*; Frenkel e Smit, *Understanding Molecular Simulation* | — |
| PB-074 | FB-09 | Minimização da geração de entropia em trocadores e no ciclo; compromisso entre ΔT e Δp (TX-09.2) | FUN · AVA | EQ, MOD | Bejan, *Entropy Generation Minimization* (1996) | — |
| PB-075 | FB-09 | Termodinâmica de tempo finito: limites de COP com trocadores finitos e críticas aos modelos endorreversíveis (TX-09.3) | AVA · FRO | EQ, CPT | Curzon e Ahlborn (1975); revisões críticas (a levantar) | — |
| PB-076 | FB-13 | Escoamento bifásico e transferência de calor em minicanais e microcanais (trocadores de microcanal) | AVA · EME | EQ, MOD | Kandlikar et al., *Heat Transfer and Fluid Flow in Minichannels and Microchannels* (2006); trabalhos de Thome e colaboradores | — |
| PB-077 | FB-14 | Ebulição e condensação de fluidos de baixo GWP (HFO, misturas zeotrópicas, R-290): domínio das correlações e bases de dados experimentais | EME · EXP | EQ, CV | Revisões e bancos de dados em periódicos de refrigeração (a levantar); Shah; Cavallini et al. | — |
| PB-078 | FB-15 | Calor e massa simultâneos em serpentinas molhadas; potencial de entalpia e seus limites (PQ-23) | AVA | EQ, MOD | Threlkeld, *Thermal Environmental Engineering*; Braun, Klein e Mitchell (1989) | — |
| PB-079 | FB-16 | Ar úmido real: fatores de intensificação, coeficientes viriais e formulações de referência (TX-11.8, TX-16) | FUN · AVA | EQ, PRP | Hyland e Wexler (1983); Herrmann, Kretzschmar e Gatley (2009, projeto ASHRAE RP-1485, a confirmar) | — |
| PB-080 | FB-20 | Lubrificação de compressores com fluidos de baixo GWP: estabilidade química, desgaste e miscibilidade | INT · EME | CPT, PRP | Literatura de tribologia de compressores (a levantar); boletins de fabricantes de óleo | — |

### 7.3 Ciclo B3 · Computação, modelagem, conhecimento e IA

| PB | Frente | Investigação | Tipo | Saída | Fontes-alvo | v1 |
|---|---|---|---|---|---|---|
| PB-055 | FB-47 | Recuperação com citação e medida de fidelidade (PQ-28) | COM · EME | CPT | Literatura de RAG e avaliação | B3 |
| PB-056 | FB-48 | Ontologias que o registro pode reaproveitar | COM · INT | CPT, decisão | QUDT; SKOS; Brick; Project Haystack | B3 |
| PB-057 | FB-50 | Integração numérica em tempo real e estabilidade | MAT · COM | CPT, MOD | Livros de métodos numéricos para EDO | B3 |
| PB-081 | FB-03 | Verificação de código científico: soluções manufaturadas, ordem de convergência, reprodutibilidade em ponto flutuante (TX-03.10, TX-03.12; ARQ-09) | COM · MAT | CPT | Roache, *Verification and Validation in Computational Science and Engineering* (1998); Oberkampf e Roy, *Verification and Validation in Scientific Computing* (2010); Goldberg (1991) | — |
| PB-082 | FB-04 | Análise de sensibilidade global (Sobol, Morris) e quantificação de incerteza de modelos (TX-02.5) | MAT · COM | EQ, MOD | Saltelli et al., *Global Sensitivity Analysis: The Primer* (2008); Smith, *Uncertainty Quantification* (2014) | — |
| PB-083 | FB-04 | Sistemas complexos e engenharia de sistemas aplicados a instalações frigoríficas: requisitos, interfaces, comportamento emergente (TX-04.8, TX-04.9) | INT · AVA | CPT | INCOSE, *Systems Engineering Handbook* (edição a confirmar); literatura de sistemas complexos (a levantar) | — |
| PB-084 | FB-17 | Quando a CFD é necessária: verificação e validação de CFD em câmaras, expositores e cortinas de ar | COM · EXP | CPT, CV | Oberkampf e Roy (2010); estudos de CFD com validação experimental em armazenagem frigorífica (a levantar) | — |
| PB-085 | FB-47 | Integração neuro-simbólica e verificação de afirmações de modelos de linguagem contra a base (TX-47.8; ARQ-08) | EME · FRO · COM | CPT | Revisões de IA neuro-simbólica (Garcez e Lamb, a confirmar); literatura de verificação de fatos e de inferência textual (a levantar) | — |
| PB-086 | FB-47 | Calibração de probabilidades de classificadores e incerteza em aprendizado de máquina ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2.5) | MAT · COM | CPT, EQ | Niculescu-Mizil e Caruana (2005); Guo et al. (2017) | — |
| PB-087 | FB-48 | Proveniência e dados científicos FAIR para o registro (TX-48.3, TX-48.9; ARQ-09) | COM · INT | CPT, decisão | W3C PROV-O (2013); Wilkinson et al. (2016) | — |
| PB-088 | FB-50 | Gêmeos digitais e modelos substitutos: domínio, identificabilidade e validação | COM · EME | CPT, MOD | Forrester, Sóbester e Keane, *Engineering Design via Surrogate Modelling* (2008); Kritzinger et al. (2018, a confirmar) | — |

### 7.4 Ciclo B4 · Engenharias elétrica, eletrônica, de controle, mecânica e de materiais

| PB | Frente | Investigação | Tipo | Saída | Fontes-alvo | v1 |
|---|---|---|---|---|---|---|
| PB-035 | FB-22 | Motor monofásico: circuito equivalente, capacitor, corrente com a condição de operação (PQ-08, PQ-22) | APL | MOD | Livros de máquinas elétricas (Fitzgerald; Chapman); IEC 60252 | B2 |
| PB-036 | FB-22 | Desequilíbrio de tensão e redução de potência do motor | APL | EQ | NEMA MG 1; IEC 60034-26 | B2 |
| PB-037 | FB-25 | Dinâmica e estabilidade da VET (PQ-15) | AVA · MAT | MOD | Huelle (1972); literatura de modelagem de VET | B2 |
| PB-038 | FB-25 | Degelo sob demanda e detecção de geada | APL · EME | CPT, RIN | ASHRAE Refrigeration; artigos sobre detecção de geada | B2 |
| PB-043 | FB-28 | Vacuômetros: princípio, erro por tipo de gás, calibração (PQ-16) | EXP · APL | CPT, PRP | Manuais de vacuômetros; literatura de tecnologia de vácuo | B2 |
| PB-045 | FB-23 | Placas de ar-condicionado inverter: sensores, proteções e classes de defeito (PQ-18) | APL | CPT, RIN | Manuais de serviço de fabricantes (citar, não copiar) | B3 |
| PB-046 | FB-24 | Acionamento de compressores BLDC e PMSM e falhas do inversor | AVA · APL | CPT | Livros de eletrônica de potência; notas de aplicação | B3 |
| PB-063 | FB-19 | Isolantes: condutividade envelhecida e normas de produto (LAC-15) | EXP · APL | PRP | EN 13165; EN 13164; NBR 15220-2 | B4 |
| PB-064 | FB-21 | Dispositivos de alívio de pressão e dimensionamento | APL | EQ | EN 13136; ISO 4126 | B4 |
| PB-089 | FB-19 | Materiais calóricos: termodinâmica da transição de fase, histerese e fadiga (TX-37.5) | FRO · INT | CPT | Revisões recentes sobre materiais magnetocalóricos, elastocalóricos e barocalóricos (a levantar) | — |
| PB-090 | FB-21 | Fabricação e união de tubos e trocadores: brasagem, expansão mecânica, defeitos de fabricação e vazamentos (TX-21.10) | APL · INT | CPT | Obras de referência em brasagem (a confirmar); literatura de juntas cobre-alumínio (a levantar) | — |
| PB-091 | FB-22 | Motores de ímãs permanentes em compressores: perdas, eficiência em carga parcial, desmagnetização | AVA · APL | CPT, MOD | Livros de máquinas de ímãs permanentes (a levantar); IEC 60034-30-1 (aplicabilidade a confirmar) | — |
| PB-092 | FB-25 | Controle de capacidade e de superaquecimento com compressor de velocidade variável e válvula eletrônica: interação das malhas e estabilidade | AVA · MAT | MOD | Åström e Murray, *Feedback Systems*; literatura de controle de sistemas de compressão de vapor (a levantar) | — |
| PB-093 | FB-26 | Instrumentos conectados: protocolos, sincronismo de tempo, qualidade e integridade dos dados de campo (TX-26.8) | COM · APL | CPT | Especificações dos protocolos usados por instrumentos de campo (a levantar) | — |
| PB-094 | FB-28 | Estimação de estado e fusão de sensores para sensores virtuais: filtro de Kalman e variantes (TX-28.4) | MAT · COM | EQ, MOD | Kalman (1960); Simon, *Optimal State Estimation* (2006) | — |

### 7.5 Ciclo B5 · Aplicações, disciplinas novas e fronteira

| PB | Frente | Investigação | Tipo | Saída | Fontes-alvo | v1 |
|---|---|---|---|---|---|---|
| PB-012 | FB-45 | Toxicidade da amônia e asfixia pelo CO₂: limites de exposição e de concentração | INT · APL | CPT, PRP | ISO 5149; EN 378; ASHRAE 15; IIAR 2 | B1 |
| PB-039 | FB-39 | Propriedades de alimentos pela composição e fração de gelo (PQ-10) | INT · EXP | EQ, PRP | Choi e Okos (1986); Chen; Schwartzberg; ASHRAE Refrigeration | B2 |
| PB-040 | FB-39 | Tempo de congelamento | MAT · EXP | EQ, CV | Plank; Cleland e Earle; Pham | B2 |
| PB-041 | FB-39 | Respiração em função da temperatura (PQ-11) | INT · EXP | PRP | ASHRAE Refrigeration; USDA Handbook 66 | B2 |
| PB-044 | FB-43 | Dados climáticos de projeto para o Brasil (PQ-26) | EXP · APL | PRP | INMET; ASHRAE Climatic Design Conditions; NBR 16401-1 | B2 |
| PB-047 | FB-32 | Refrigeração doméstica: circuitos, falhas típicas, ensaios | APL | CPT | IEC 62552; literatura de refrigeradores domésticos | B3 |
| PB-048 | FB-33 | Expositores e cortinas de ar | AVA · APL | CPT, MOD | ISO 23953; literatura de cortinas de ar | B3 |
| PB-049 | FB-34 | Amônia e CO₂ transcrítico: arquiteturas e pressão ótima do resfriador de gás (PQ-19) | AVA · APL | MOD | Kauf; Liao et al.; IIAR; ASHRAE Refrigeration | B3 |
| PB-050 | FB-35 | Métodos de carga térmica de climatização (PQ-20) | APL · COM | MOD | ASHRAE Fundamentals (RTS, balanço térmico); NBR 16401-1 | B3 |
| PB-051 | FB-38 | Bombas de calor: desempenho sazonal e degelo | APL | CPT | EN 14825; literatura de bombas de calor | B3 |
| PB-052 | FB-42 | Indicadores de eficiência e conversões (LAC-33) | APL | EQ | ISO 16358; AHRI 210/240; regulamentos do Inmetro | B3 |
| PB-053 | FB-44 | Dados de falha de equipamentos e estratégias de manutenção | EXP · APL | PRP, CPT | Estudos de confiabilidade de compressores; RCM | B3 |
| PB-054 | FB-49 | Registro das normas que a base cita, com edição e situação (vigente, cancelada, substituída) (PQ-27) | APL | Registro de fontes | Catálogos ABNT, ISO, IEC, CEN, ASHRAE | B3 |
| PB-058 | FB-40 | Vinho: temperatura, UR, luz e vibração (PQ-12). **Não retoma a implementação das adegas** | INT | PRP | Jackson, *Wine Science*; Ribéreau-Gayon; OIV | B3 |
| PB-059 | FB-41 | GWP por versão do IPCC e produtos de degradação (ACH-24) | INT | PRP | IPCC AR4, AR5, AR6; WMO | B3 |
| PB-060 | FB-18 | Ruído de condensadoras: potência sonora, propagação, limites (LAC-32) | APL · EXP | EQ, PRP | ISO 3744; NBR 10151; NBR 10152 | B4 |
| PB-061 | FB-37 | Maturidade das tecnologias calóricas e termoelétricas | EME · FRO | CPT | Revisões recentes da literatura | B4 |
| PB-095 | FB-51 | Calor, ar e umidade em envoltórias de câmaras: condensação intersticial, limites do método de Glaser, simulação higrotérmica (TX-51.1, TX-51.2; LAC-15) | FUN · INT | EQ, MOD | ISO 13788; EN 15026; Künzel (1995, a confirmar) | — |
| PB-096 | FB-52 | Circuitos secundários: curvas de bomba e do sistema, NPSH, baixo ΔT em água gelada, fluidos secundários (TX-52.1 a TX-52.4) | APL · AVA | EQ, MOD | Karassik et al., *Pump Handbook*; ASHRAE Handbook, sistemas hidrônicos (volume e capítulo a confirmar) | — |
| PB-097 | FB-53 | Legionella em torres e condensadores evaporativos: ecologia, fatores de crescimento e programas de controle (TX-53.2) | INT | CPT | ANSI/ASHRAE 188; OMS, *Legionella and the prevention of legionellosis* (2007) | — |
| PB-098 | FB-54 | Estresse por frio no trabalho em câmaras: isolamento de vestimenta requerido e pausas de recuperação (TX-54.3) | INT | CPT, EQ | ISO 11079; legislação trabalhista brasileira (dispositivo a confirmar) | — |
| PB-099 | FB-55 | Vieses cognitivos no diagnóstico técnico e confiança calibrada na automação (TX-55.3, TX-55.6) | INT | CPT | Reason, *Human Error* (1990); Parasuraman e Riley (1997, a confirmar) | — |
| PB-100 | FB-56 | Carrocerias isotérmicas: coeficiente K, ensaio e envelhecimento; carga térmica na distribuição (TX-56.3, TX-56.4) | APL · EXP | EQ, PRP | Acordo ATP (UNECE); publicações do IIR sobre transporte refrigerado (a levantar) | — |
| PB-101 | FB-57 | Tubos de calor e termossifões: limites de operação (capilar, sônico, de arrasto, de ebulição) (TX-57.2) | AVA · FUN | EQ, MOD | Faghri, *Heat Pipe Science and Technology*; Reay, Kew e McGlen, *Heat Pipes* | — |
| PB-102 | FB-58 | História dos métodos de diagnóstico e dos fluidos refrigerantes, com fontes primárias (TX-58.4, TX-58.7) | INT | CPT | Protocolo de Montreal (1987); Emenda de Kigali (2016); arquivos e patentes (a levantar) | — |
| PB-103 | FB-06 | Termodinâmica quântica e de sistemas pequenos: refrigeradores quânticos e limites fundamentais (TX-06.1, TX-09) | FRO | CPT | Revisões de termodinâmica quântica (Vinjanampathy e Anders, 2016, a confirmar) | — |
| PB-104 | FB-01 | Geometria da termodinâmica: métricas de Weinhold e Ruppeiner e o custo mínimo de processos em tempo finito (TX-09.3) | FRO · MAT | CPT | Weinhold (1975); Ruppeiner (1995, a confirmar) | — |

PB-012 (toxicidade da amônia e asfixia pelo CO₂) passou do B1 para o B5, junto da frente FB-34 (amônia e CO₂). Os limites de exposição que o app eventualmente use continuam pelo Programa A (LAC-01). PB-103 e PB-104 são de fronteira e não servem à base dos ciclos anteriores; por isso ficam aqui, mesmo PB-104 sendo de TX-01.

O lote não é fechado: o Júlio pode reordenar, trocar ou acrescentar investigações a qualquer momento, e cada investigação concluída tende a abrir outras. A numeração segue a ordem de criação, não a de ciclo: um ID nunca muda quando a investigação troca de ciclo.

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
| TX-02 *(revisão 2)* | Ajuste pela porta dos fundos (*back-door*) de Pearl; regra de Bayes sequencial |
| TX-08 *(revisão 2)* | Distribuição de Boltzmann; função de partição; viscosidade de Chapman-Enskog |
| TX-09 *(revisão 2)* | Geração de entropia em trocadores; eficiência de Curzon-Ahlborn (com as hipóteses) |
| TX-28 *(revisão 2)* | Filtro de Kalman discreto |
| TX-46 *(revisão 2)* | Diagnósticos mínimos como conjuntos que interceptam todos os conflitos (Reiter); entropia esperada de uma medição |
| TX-51 *(revisão 2)* | Fluxo de vapor por difusão (Fick com permeabilidade); método de Glaser |
| TX-52 *(revisão 2)* | Curva do sistema; NPSH disponível; leis de afinidade de bombas |
| TX-54 *(revisão 2)* | Balanço térmico do corpo humano; isolamento de vestimenta requerido (ISO 11079) |
| TX-56 *(revisão 2)* | Coeficiente global K de carrocerias |
| TX-57 *(revisão 2)* | Resistência térmica de junção a ambiente; limite capilar de tubos de calor |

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
12. Indique o tipo de pesquisa (fundamental, avançada, interdisciplinar, matemática,
    experimental, computacional, aplicada, emergente, de fronteira). Você não realiza
    experimentos: em pesquisa experimental, traga dados publicados ou proponha protocolos.
13. Termine dizendo se o conhecimento abre alguma aplicação para o técnico (campos da
    seção 15), mesmo que a resposta seja "nenhuma". Não proponha implementação.

## PB-nnn · <título>
- Nós da taxonomia (TX):
- Tipo de pesquisa:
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
- Oportunidades de aplicação (campos da seção 15, ou "nenhuma"):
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
| *Revisão 2:* entradas por estado | “TX-14: 9 entradas E2, 3 em E3, 1 em VC1” ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1) |
| *Revisão 2:* investigações por tipo | “B1: 4 experimentais abertas” |
| *Revisão 2:* oportunidades por estado | “OPO: 18 registradas, 2 analisadas” |
| *Revisão 2:* indicadores do Observatório | Os 21 indicadores do [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.7 |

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
| Expansão diluindo as prioridades *(revisão 2)* | Muitas disciplinas novas abertas ao mesmo tempo, pouca profundidade nas prioritárias | Ciclos B1 a B4 só com as 30 disciplinas prioritárias; disciplinas novas no B5 |
| Segurança perdendo espaço com TX-45 fora das prioridades *(revisão 2)* | Requisito de segurança esquecido | Precedência do Programa A em segurança (seção 4.1, critério 1); LAC-01 e PQ-17 intactos; alertas do Observatório |
| Pesquisa “experimental” sem experimento *(revisão 2)* | Dado de IA tratado como dado medido | Tipo EXP só com dado publicado identificado ou protocolo executado por pessoas (seção 4.3) |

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
- Não implementar oportunidades registradas (seção 15) sem aprovação.
- Não tratar o tipo de pesquisa (seção 4.3) como hierarquia de importância.

---

## 15. Descoberta permanente de aplicações

A diretriz quer que a expansão científica revele aplicações que ainda não foram imaginadas, sem implementá-las automaticamente. Este processo é **transversal** (vale para o Programa A e para o B) e **permanente**.

### 15.1 Quando uma oportunidade nasce

1. **Ao fim de cada investigação** `PB` e de cada resposta a uma `PQ`, a pergunta “isto abre alguma aplicação para o técnico?” é obrigatória. A resposta vai no campo “Oportunidades de aplicação” do formato da seção 10, mesmo que seja “nenhuma”.
2. **Pela busca automática no build** ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §11.4): modelos e equações cujas entradas são todas grandezas que o técnico já mede ou o app já calcula aparecem como candidatos.
3. **Pelo Observatório** ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §5.2): conhecimento pesquisado e ainda sem uso.
4. **Pelo campo**: o Júlio e outros técnicos trazem problemas sem ferramenta.

### 15.2 Os 11 campos de uma oportunidade (`OPO`)

| # | Campo | O que registrar |
|---|---|---|
| 1 | Conhecimento científico de origem | IDs das entradas e nós TX que a sustentam |
| 2 | Fenômenos envolvidos | Os fenômenos físicos, químicos, biológicos ou humanos |
| 3 | Equações e modelos necessários | IDs `EQ` e `MOD`; os que ainda não existem viram investigação `PB` |
| 4 | Dados de entrada | O que o técnico mede ou informa, com o instrumento e a incerteza típica |
| 5 | Resultados esperados | O que sai, com unidade, faixa e incerteza |
| 6 | Possíveis funcionalidades | Formas de entregar ao técnico (tela, alerta, relatório, explicação) |
| 7 | Dependências científicas e computacionais | Entradas que faltam; módulos do motor ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2); pacotes |
| 8 | Limitações | Domínio de validade; hipóteses; onde o resultado engana |
| 9 | Viabilidade técnica | Custo computacional no celular; dados disponíveis; esforço de validação. Qualitativa (alta, média, baixa) com a justificativa, nunca percentual |
| 10 | Requisitos de validação | Casos necessários e grau de independência ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)); classe de autorização S, C ou I ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6) |
| 11 | Benefícios para o técnico de campo | O problema real que resolve, o tempo ou o erro que evita |

### 15.3 Estados de uma oportunidade

| Estado | Significado |
|---|---|
| **registrada** | Ideia com ID e origem; os 11 campos podem estar incompletos |
| **analisada** | Os 11 campos preenchidos, com as dependências listadas |
| **priorizada** | O Júlio decidiu que ela entra numa etapa futura |
| **descartada** | O Júlio decidiu que não entra; o motivo fica registrado e o ID não é reaproveitado |
| **em desenvolvimento** | Só depois de aprovada e quando a etapa permitir código |
| **entregue** | Funcionalidade no app, com as entradas em U1 ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1) |

Nenhuma oportunidade passa de **priorizada** para **em desenvolvimento** sem aprovação do Júlio e sem a regra de ouro. O registro das oportunidades está no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §5.3 (OPO-0001 a OPO-0018: a OPO-0001 foi analisada na etapa K, em `bcct/oportunidades/`; as demais continuam registradas).

### 15.4 O que este processo não faz

- Não implementa nada: registra.
- Não restringe a pesquisa ao que vira funcionalidade. Uma investigação sem oportunidade nenhuma tem o mesmo valor (seção 2, princípio 1).
- Não conta oportunidades como meta. Muitas oportunidades fracas valem menos que uma bem analisada.

---

## 16. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: dois programas e um registro; método; fontes, natureza epistêmica, IA, direitos autorais; ciclos B1 a B5; 50 frentes; 64 investigações iniciais; semente de equações; papéis; texto para o ChatGPT; enciclopédia ao usuário; riscos |
| 2 | 2026-12-09 | Segunda diretriz. **Critérios de prioridade** (4.1): a segurança deixou de ser o primeiro critério do Programa B e virou precedência do Programa A; entraram as prioridades da segunda diretriz. **Ciclos** (4.2) reordenados: B1 fundação científica, B2 termodinâmica avançada e ciências térmicas, B3 computação e conhecimento, B4 engenharias, B5 aplicações, disciplinas novas e fronteira; a meta “TX-45 sobe para D4” saiu do B1. **Tipos de pesquisa** (4.3). Frentes com ciclo novo e coluna v1; FB-51 a FB-58. Seção 7 renomeada (“Primeiro lote” → “Lote de investigações”), reorganizada por ciclo, com colunas Tipo e v1; PB-012 passou para o B5; PB-011 ficou no B1 (PQ-17); 40 investigações novas (PB-065 a PB-104). Semente de equações ampliada. Texto para o ChatGPT com regras 12 e 13. **Seção 15 nova**, descoberta permanente de aplicações, com os 11 campos; histórico passou a seção 16. O Programa A não mudou |
| 2.1 | 2026-12-09 | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): ordem dos ciclos e das investigações aprovada (P-06); FB-51 a FB-58 aprovadas (P-01). Seção 6, texto anterior: “ficam com a mesma situação delas: propostas até a aprovação do Júlio”. Cabeçalho atualizado. Nenhuma investigação mudou |
| 2.2 | 2026-12-10 | Seção 15: a OPO-0001 foi analisada na etapa K; texto anterior: “(OPO-0001 a OPO-0018, todas registradas)”. Fontes consultadas no piloto para PB-001, PB-006 e PB-066 listadas no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3.5 |
