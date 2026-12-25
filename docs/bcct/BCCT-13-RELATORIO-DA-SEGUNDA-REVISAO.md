# BCCT-13 · Relatório da segunda revisão científica e arquitetural

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1.2 · 2026-12-10

| Campo | Valor |
|---|---|
| Situação | Avaliado pelo Júlio em 2026-12-09: decisões na seção 4.1; Fase 1 autorizada (seção 6.8) |
| Origem | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4), item 13, entregáveis 7 a 10 |
| Código alterado | Nenhum |

---

## 0. Como ler

Este relatório reúne o que a segunda diretriz pediu como entregáveis 7 a 10:

- **seção 2**: cada recomendação da revisão do ChatGPT e cada pedido da segunda diretriz, com a decisão (aceita, modificada ou recusada) e a justificativa;
- **seção 3**: o registro das inconsistências encontradas e corrigidas;
- **seção 4**: as questões pendentes, com o que depende de aprovação;
- **seção 5**: as decisões tomadas nesta revisão;
- **seção 6**: a proposta detalhada da próxima etapa;
- **seção 7**: os arquivos modificados.

Nada deste relatório é fonte científica. Ele foi escrito por IA (Claude Code), revisão R0/R1, sem abrir nenhuma fonte primária nesta rodada. Todo autor, ano, norma ou valor citado nos documentos da revisão 2 é **alvo de pesquisa**, salvo quando o documento diz outra coisa.

---

## 1. Resumo

| Pedido da segunda diretriz | O que foi feito | Onde |
|---|---|---|
| Registrar a diretriz sem perder a original | Texto integral na seção 4 do BCCT-00, mapa na seção 5, mudanças de direcionamento na seção 6. A seção 1 (versão 1) não mudou | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) |
| Taxonomia | 58 disciplinas (8 novas, propostas); grande área IX; 5 frentes incorporadas; 15 disciplinas de D3 para D4; D5 piloto em 3 subdisciplinas; escala D aberta | [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) v2 |
| Inconsistências | As 5 apontadas confirmadas e corrigidas (6 nós); a auditoria das demais achou e corrigiu outras 27 (22 em nós, 5 em seções); 3 ligações conferidas e mantidas; 5 duplicações resolvidas por escopo; 7 contradições entre documentos | Seção 3 |
| Observatório | Seis eixos de estado, que cobrem os nove estados pedidos; escala VC de validação científica; C6 renomeado; 18 oportunidades com ID; 21 indicadores em famílias que não se somam | [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) v2 |
| Programa B | Ciclos reordenados pelas prioridades; tipos de pesquisa; 40 investigações novas (PB-065 a PB-104); frentes FB-51 a FB-58; processo de descoberta de aplicações. Programa A sem mudança | [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) v2 |
| Arquitetura | ARQ-01 a ARQ-10 respondidas uma a uma; tipos `CAU` e `OPO`; motor universal com núcleo e módulos e 21 abordagens avaliadas; etapas R e S novas; decisões D-15 a D-27 | [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) v2 |
| Governança | IDs sem limite (BCCT-04); ciclo de vida lido pelos eixos e correção de “Validado” (BCCT-05); campos de estado e modelo `CAU` (BCCT-06); verificação × validação, conjunto reservado, modo sombra como regressão (BCCT-08) | BCCT-04, 05, 06, 08 |
| Orientação permanente | CLAUDE.md e READMEs atualizados | Seção 7 |

**O que esta revisão não fez:** não abriu fontes primárias; não mediu desempenho; não mexeu em código, dados, fórmulas, regras de diagnóstico ou interface; não iniciou nenhuma etapa de J a S; não tocou no plano do PR #92. Esta revisão é um ciclo de aperfeiçoamento, não a conclusão da expansão científica.

---

## 2. Recomendações: aceitas, modificadas ou recusadas

### 2.1 Como as recomendações foram avaliadas

Cada recomendação foi conferida contra o texto dos documentos antes da decisão. As perguntas foram sempre as mesmas: o problema existe de fato nos documentos? a solução proposta resolve o problema sem criar outro? há alternativa mais simples ou mais rigorosa? Concordar com o ChatGPT não bastou para aceitar, e a concordância entre as duas IAs não conta como validação ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), seção 1, §7).

Legenda: **Aceita**, sem mudança de substância; **Modificada**, aceito o objetivo, com outra solução ou com limites; **Recusada**, com o motivo.

### 2.2 Arquitetura: ARQ-01 a ARQ-10

| ID | Avaliação crítica | Decisão | O que se adotou |
|---|---|---|---|
| ARQ-01 · IDs escaláveis | O problema existia: o BCCT-04 fixava `PREFIXO-nnn` e o BCCT-12 fixava quatro dígitos. Mas a raiz não era a quantidade de dígitos, e sim tratar a largura como formato fixo e ordenar por texto | **Modificada** | Largura mínima, identidade pelo valor numérico, ordenação numérica, colisão resolvida no CI. Recusados: UUID/ULID (ilegíveis em texto e em testes), prefixo por disciplina (amarra o ID à classificação), alocação central (exige servidor). BCCT-12 §4.2; BCCT-04 §1 |
| ARQ-02 · Relações causais contextualizadas | Correta para causalidade. Aplicada a toda relação (`define`, `usa`, `deriva_de`), incharia o esquema sem ganho | **Modificada** | Tipo próprio `CAU`, com condições, contexto, evidências a favor e **contra**, interações e força qualitativa. BCCT-12 §4.5; BCCT-06 §12 |
| ARQ-03 · Governança | Correta, mas três estados (documentado, validado, autorizado) misturam coisas que variam de forma independente; e faltava separar **verificação** de **validação**, erro que estava na própria versão 1 (C6 “Validado” com critério V3) | **Aceita, ampliada** | Seis eixos (D, E, VC, X, A, U); classes de autorização S, C e I; estado legado AL para o que já roda. BCCT-12 §4.6; BCCT-10 §1 |
| ARQ-04 · Incertezas | Correta. Pedir Monte Carlo no aparelho seria caro e desnecessário para as grandezas do ciclo | **Modificada** | Primeira ordem (GUM) no aparelho; Monte Carlo no build para conferir a linearização; incerteza de modelo separada; resultado **inconclusivo** perto do limiar. BCCT-12 §7.7 |
| ARQ-05 · Complexidade diagnóstica | Correta. Sem limite, o número de hipóteses cresce combinatoriamente | **Modificada** | Hipótese = conjunto de falhas, cardinalidade k = 2 (13 falhas → 91 pares), famílias de evidência correlacionada, “não observado” diferente de “normal”, saída “fora do domínio”. BCCT-12 §7.8 |
| ARQ-06 · Validação independente | Correta. Faltava dizer **independente de quê**: CoolProp × REFPROP, por exemplo, não é independência de modelo se as duas usam a mesma equação de estado | **Aceita, ampliada** | Graus de independência; conjunto reservado; oráculos congelados; IA nunca é oráculo. BCCT-12 §7.9; BCCT-08 §9 |
| ARQ-07 · Integridade dos pacotes | Correta. Exigir assinatura já na primeira fase seria complexidade sem ganho, porque os pacotes dentro do APK herdam a assinatura dele | **Modificada** | Fase 1: hash, versões, recusa de regressão, troca atômica. Fase 2: assinatura, quando houver atualização remota de pacotes. Achado no código do canal de atualização (seção 4, P-02). BCCT-12 §12.1 |
| ARQ-08 · Verificação da IA | Correta. Mas verificar a coerência científica de texto livre não é possível de forma completa | **Modificada** | A IA redige, o motor calcula e conclui; sete checagens (formato, existência e contexto, número, unidade, domínio, contradição com o motor, segurança); o que sobra de texto livre fica marcado “não verificado”. BCCT-12 §8.1 |
| ARQ-09 · Reprodutibilidade | Correta. A reprodução bit a bit não é garantida: `Math.exp`, `Math.log` e `Math.pow` são aproximadas por cada motor JavaScript | **Modificada** | Registro de reprodução em cada resultado salvo; reprodução no ambiente de build, dentro de tolerância; resposta de IA declarada não reproduzível. BCCT-12 §10.1; etapa S |
| ARQ-10 · Descoberta de aplicações | Correta | **Aceita, ampliada** | Registro `OPO` com os 11 campos e busca automática de candidatos no build. BCCT-12 §11.4; BCCT-11 §15 |

### 2.3 Referências cruzadas apontadas pelo ChatGPT

| # | Apontamento | Conferência | Decisão |
|---|---|---|---|
| 1 | Termoeletricidade: TX-37.4 → TX-37.5 | TX-37.4 é “Ciclos a gás”; TX-37.5 é “Estado sólido”, que inclui o termoelétrico. Confirmado em TX-06.3 | **Aceita** |
| 2 | Magnetocalórica: TX-37.4 → TX-37.5 | Confirmado em TX-06.4. O mesmo erro aparecia em TX-06.8 (calóricos de estado sólido), que o ChatGPT não apontou | **Aceita**, e estendida a TX-06.8 |
| 3 | Termoacústica: TX-37.5 → TX-37.9 | TX-37.9 é “Refrigeração termoacústica”. Confirmado em TX-18.6 | **Aceita** |
| 4 | Exergia em TX-29.1: TX-07.6 → TX-07.4 | TX-07.6 é “Substâncias puras”; TX-07.4 é a exergia. Confirmado. O recíproco (TX-07.4 apontava TX-29.7, redes de distrito) também estava errado | **Aceita**, e corrigido o recíproco |
| 5 | Distribuição de ar: TX-35.5 → TX-35.3 | TX-35.5 é conforto; TX-35.3 é distribuição de ar. Confirmado em TX-12.10 (ventiladores). Em TX-12.12 (escoamento de ar em ambientes) as duas ligações fazem sentido: distribuição (TX-35.3) e correntes de ar no conforto (TX-35.5) | **Aceita**; em TX-12.12, TX-35.5 mantido junto de TX-35.3, como a própria diretriz previu (“quando semanticamente aplicável”) |

Os cinco apontamentos estavam corretos. A auditoria das demais referências encontrou outras 27 (seção 3.2).

### 2.4 As 15 frentes da taxonomia

| Decisão | Frentes | Justificativa |
|---|---|---|
| **Disciplina nova** (8) | Física das edificações (TX-51); hidráulica e circuitos secundários (TX-52); microbiologia (TX-53); fisiologia térmica humana (TX-54); fatores humanos (TX-55); transporte frigorífico (TX-56); gerenciamento térmico de eletrônica (TX-57); história (TX-58) | Campo autônomo, com objeto, métodos e literatura próprios, sem pai natural na taxonomia (critério do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.8) |
| **Incorporada a disciplina nova** (2) | Engenharia civil aplicada → TX-51.5 e TX-51.6; engenharia térmica aeroespacial → TX-57.5 | Disciplinas próprias seriam estreitas ou trariam conteúdo sem ligação com o frio (geotecnia geral, hidrologia, transportes) |
| **Incorporada a disciplina existente** (5) | Sistemas complexos → TX-04.8, TX-04.9; computação científica → TX-03.12 a TX-03.14; dados experimentais → TX-02.11 e TX-48.9; inferência causal → TX-02.12 e TX-46.12; fabricação → TX-21.10 | Têm pai natural. Criar disciplina duplicaria nós e espalharia as mesmas fontes |

**Por que não 15 disciplinas novas.** Duplicaria TX-03 e TX-50 (computação), TX-02 (dados, causalidade) e TX-04 (sistemas). **Por que não incorporar tudo.** Microbiologia, fisiologia, fatores humanos e história não cabem em nenhuma disciplina física ou de engenharia sem deformá-la; por isso nasceu a área IX. Situação: **proposta**, até a aprovação do Júlio (seção 4, P-01).

### 2.5 Profundidade: D3 → D4 e “D5 não é limite”

| Pedido | Avaliação | Decisão |
|---|---|---|
| Aprofundar de D3 para D4 conforme as prioridades | 15 disciplinas prioritárias estavam em D3 | **Aceita**: TX-04, 08, 09, 17, 19, 20, 21, 22, 23, 24, 26, 28, 47, 48, 50 em D4 |
| D5 não é limite | Na versão 1, D5 era o último grau **e** queria dizer “há entradas no registro”. Eram dois erros: um teto artificial e a mistura do mapa com o conteúdo | **Modificada**: escala aberta (D6, D7… sem último grau); D mede só o mapa; o conteúdo passou para os estados do BCCT-10. D5 piloto em TX-07.5, TX-27.2 e TX-46.2 |
| Desdobrar recursivamente | Aceito como regra; o desdobramento completo de todas as disciplinas não cabe em uma rodada e não deve ser feito sem pesquisa, sob pena de virar lista de nomes sem fonte | **Aceita**, com a ressalva de que grau alto não é mérito científico ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.5, regra 3) |

### 2.6 Prioridades e segurança

| Pedido | Avaliação | Decisão |
|---|---|---|
| 22 áreas prioritárias | Correspondem a 30 disciplinas (algumas áreas cobrem duas, como “metrologia e instrumentação”) | **Aceita**: coluna de prioridade no BCCT-09 §2; ciclos B1 a B4 do Programa B só com essas disciplinas |
| TX-45 não prioritária, mas segurança preservada | Na versão 1, a segurança era o primeiro critério do Programa B e o ciclo B1 tinha a meta “TX-45 sobe para D4”. Tirar TX-45 sem mais nada deixaria a segurança sem dono | **Modificada**: a segurança virou **precedência do Programa A** (LAC-01, PQ-17, achados S2), que é onde ela já era tratada. PB-011 (cargas de inflamáveis, PQ-17) continua no B1. Requisitos do BCCT-05 §6, regra 1, intactos |

### 2.7 Observatório (BCCT-10)

| Pedido | Avaliação | Decisão |
|---|---|---|
| Nove estados | Uma lista de nove estados vira uma escala linear, mas eles não são lineares: uma lei física pode estar validada e sem uso; uma heurística pode estar em uso e sem validação | **Modificada**: seis eixos independentes; os nove estados são consultas sobre eles ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1.2) |
| Sem percentual | Mantido | **Aceita** |
| Acompanhar lacunas, contradições, dependências, maturidade, confiabilidade, validações, histórico, conceitos, equações, modelos, referências e oportunidades | Tudo tem forma de medir sem percentual; o que depende do registro fica “não computável” até a etapa L | **Aceita**: 21 indicadores em famílias (mapa, documental, científico, governança, pesquisa, aplicação, evolução) que nunca se somam |
| Não confundir maturidade documental com conhecimento | A própria versão 1 confundia: C6 “Validado” com critério V3 | **Aceita**, com a correção do nome de C6 |

### 2.8 Programa B (BCCT-11)

| Pedido | Decisão | Observação |
|---|---|---|
| Reordenar pelas prioridades | **Aceita** | B1 fundação; B2 termodinâmica avançada e ciências térmicas; B3 computação e conhecimento; B4 engenharias; B5 o restante |
| Preservar o Programa A | **Aceita** | BCCT-07 sem nenhuma mudança |
| Tipos de pesquisa | **Modificada** | Viraram etiquetas, não ciclos nem hierarquia. Acrescentado o tipo “aplicada”, que era o da maior parte do lote da versão 1. “Experimental” definido com honestidade: a IA não faz experimentos; levanta dados publicados e redige protocolos que pessoas executam |
| Não restringir às funcionalidades | **Aceita** | Investigações de fronteira (PB-103, PB-104) sem nenhuma ligação com funcionalidade |

### 2.9 Motor universal de inferência

| Pedido | Avaliação | Decisão |
|---|---|---|
| Contemplar 21 abordagens | Transformar cada uma em motor ou dependência seria exatamente o que a diretriz proíbe | **Modificada**: um núcleo de representação e módulos que declaram entradas, pré-condições, tipo de saída, custo e onde rodam. Resultado: 13 no núcleo (várias em versão restrita), 5 como módulos futuros com pré-condição, 1 como módulo, 1 como acoplamento fraco (neuro-simbólica), 1 não adotada |
| Lógica difusa | Funções de pertinência sem fonte são arbitrárias, e o problema que ela resolve (fronteira gradual entre “normal” e “alto”) já é resolvido com mais fundamento pela incerteza de medição (zona inconclusiva) | **Recusada no núcleo**, reavaliável se surgir fonte que justifique funções de pertinência (D-26) |
| Modo sombra = regressão | Correto. O texto da versão 1 tratava a concordância com o `diagnostico.ts` como critério de troca | **Aceita**; a troca de tela vira refatoração e a validade é avaliada à parte (BCCT-12 §7.2.6) |
| Pontuação ≠ probabilidade | Correto | **Aceita**; rótulos de saída sem percentual para heurística; alerta de erro no Observatório |

### 2.10 Descoberta de aplicações, desempenho e rigor

| Pedido | Decisão | Observação |
|---|---|---|
| Processo permanente de descoberta, 11 campos | **Aceita, ampliada** | Pergunta obrigatória no fim de cada investigação; busca automática no build; estados da oportunidade; nada implementado (BCCT-11 §15) |
| Desempenho com S25 Ultra e aparelhos simples | **Aceita, com correção** | As especificações do S25 Ultra da versão 1 vieram de conhecimento geral, sem consulta: agora estão “a confirmar”. O piso (aparelho de entrada) é decisão do Júlio (D-27). Orçamentos novos de inicialização, bateria, incerteza e falhas simultâneas, todos como metas |
| Rigor e fontes | **Aceita** | As regras da versão 1 continuam. Acrescentou-se a separação verificação × validação nos documentos de governança |

### 2.11 Recusas e alternativas, em resumo

| Proposta ou caminho possível | Por que não | Alternativa adotada |
|---|---|---|
| UUID, prefixo por disciplina ou alocação central de IDs | Ilegível; amarra classificação; exige servidor | Largura mínima e valor numérico |
| Campos de contexto em todas as relações | Esquema inchado sem ganho | Tipo `CAU` |
| Três estados de governança | Misturam eixos independentes | Seis eixos |
| Monte Carlo no aparelho | Custo sem ganho para as grandezas do ciclo | Monte Carlo no build |
| Assinatura de pacote já na fase 1 | Pacote dentro do APK já herda a assinatura | Assinatura na fase 2 |
| Verificação completa da coerência de texto livre da IA | Não é possível de forma completa | IA redige, motor calcula; texto livre marcado |
| Reprodução bit a bit | Funções matemáticas variam entre motores JavaScript | Reprodução dentro de tolerância |
| Um motor por abordagem de raciocínio | Complexidade e dependências desnecessárias | Núcleo e módulos |
| Lógica difusa no núcleo | Pertinência sem fonte é arbitrária | Zona inconclusiva pela incerteza |
| 15 disciplinas novas | Duplicação | 8 novas e 5 incorporações |
| Meta “TX-45 sobe para D4” no B1 | Contraria a segunda diretriz | Segurança como precedência do Programa A |

### 2.12 Erros da própria versão 1 encontrados nesta revisão

A diretriz pediu avaliação crítica. Ela vale também para o que o Claude Code escreveu na versão 1:

| Erro | Onde | Correção |
|---|---|---|
| C6 chamado “Validado” com critério V3, que é verificação | BCCT-10 §1 | Renomeado “Verificado contra referência independente”; a coluna “Validados (V3+)” da matriz virou “Verificados (V3+)” |
| “Validado” depois de “Aplicado”, com teste V3 | BCCT-05 §5 | Correspondência com os eixos e correção do critério |
| Indicador “validação V3 ou superior” | BCCT-08 §7 | “Verificação V3 ou superior” e linha nova para V4/V5 |
| D5 com dois sentidos (último grau e conteúdo no registro) | BCCT-09 §1.5 | Escala aberta; conteúdo nos estados |
| Largura fixa de ID | BCCT-04 §1; BCCT-12 §4.2 | Largura mínima |
| Alerta “confiabilidade D ou E é erro” faria o CI falhar desde o primeiro dia, com os 19 itens D ou E já existentes | BCCT-10 §7.4 | Erro para entrada nova; aviso para legado |
| Especificações do S25 Ultra sem consulta | BCCT-12 §13 | “A confirmar” |
| Modo sombra como critério de troca | BCCT-12 §7.2 | Teste de regressão; validade avaliada à parte |
| 27 referências cruzadas erradas além das 5 apontadas | BCCT-09 | Seção 3.2 |

Durante a própria revisão 2, o rascunho chegou a mudar o título de quatro subdisciplinas existentes (TX-21.7, TX-26.4, TX-48.4, TX-50.3). Isso feriria a regra de que um código nunca muda de significado. Os títulos originais foram restaurados, e a diferença de escopo virou nota de escopo.

---

## 3. Registro das inconsistências

Cada linha foi conferida no texto do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) versão 1 antes da correção, lendo o título e os capítulos dos dois nós ligados. Nenhum código `TX` foi renumerado nem mudou de significado. O texto anterior fica no Git (versão 1 do BCCT-09) e no histórico do documento.

### 3.1 Apontadas pelo ChatGPT (5 apontamentos, 6 nós)

| # | Onde | Antes | Depois | Evidência |
|---|---|---|---|---|
| A-1 | TX-06.3 Termoeletricidade | TX-37.4 | TX-37.5 | TX-37.4 é ciclos a gás; TX-37.5 (estado sólido) contém o termoelétrico |
| A-2 | TX-06.4 Magnetocalórico | TX-37.4 | TX-37.5 | TX-37.5 contém o magnetocalórico |
| A-3 | TX-18.6 Termoacústica | TX-37.5 | TX-37.9 | TX-37.9 é refrigeração termoacústica |
| A-4 | TX-29.1 Exergia | TX-07.6 | TX-07.4 | TX-07.6 é substâncias puras; TX-07.4 é a exergia |
| A-5a | TX-12.10 Ventiladores | TX-35.5 | TX-35.3 | TX-35.5 é conforto; TX-35.3 é distribuição de ar |
| A-5b | TX-12.12 Escoamento de ar em ambientes | TX-35.5 | TX-35.3 e TX-35.5 | As duas relações valem: distribuição e correntes de ar no conforto |

### 3.2 Encontradas na auditoria das demais referências (27: 22 em nós, 5 em seções)

| # | Onde | Antes | Depois | Evidência |
|---|---|---|---|---|
| B-01 | TX-06.8 Calóricos de estado sólido | TX-37.4 | TX-37.5 | Mesmo erro de A-1 e A-2 |
| B-02 | TX-06.3 Termoeletricidade | TX-32.5 | TX-32.1 | TX-32.5 é ensaio de refrigeradores domésticos; os refrigeradores termoelétricos estão nos circuitos (TX-32.1) |
| B-03 | TX-07.4 Exergia | TX-29.7 | TX-29.1, TX-29.2 | TX-29.7 é redes de distrito; exergia e termoeconomia são TX-29.1 e TX-29.2. Recíproco de A-4 |
| B-04 | TX-01.8 Otimização | TX-29.7 | TX-29.2, TX-29.8 | Otimização aparece em termoeconomia e em integração energética (pinch), não em redes de distrito |
| B-05 | TX-01.9 Lógica, conjuntos difusos e grafos | TX-47.2 | TX-48.2 | TX-47.2 é recuperação com citação; o uso de lógica e grafos é a representação de conhecimento (TX-48.2) |
| B-06 | TX-02.8 Confiabilidade estatística | TX-44.2 | TX-44.1, TX-44.2, TX-44.4 | Faltavam os fundamentos de confiabilidade e os dados de falha; TX-44.2 (FMEA) mantido |
| B-07 | TX-03.5 EDO numéricas | TX-50.2 | TX-50.1 | TX-50.2 é simulação de edificações; a integração de EDO é central em componentes e ciclos (TX-50.1) |
| B-08 | TX-05.5 Óptica e janela atmosférica | TX-37.6 | TX-37.7 | TX-37.6 é evaporativo; a janela de 8 a 13 µm é do resfriamento radiativo (TX-37.7) |
| B-09 | TX-08.6 Nucleação | TX-39.5 | TX-39.4, TX-07.12 | Nucleação é do congelamento (TX-39.4), não do descongelamento; acrescentada a termodinâmica de interfaces (TX-07.12: equações de Laplace e de Kelvin) |
| B-10 | TX-10.1 Combustão e limites de inflamabilidade | TX-31.5 | TX-31.6 | LFL é segurança dos fluidos (TX-31.6), não propriedades gerais |
| B-11 | TX-10.3 Salmouras e glicóis | TX-31.11 | TX-11.11 | TX-31.11 é retrofit; fluidos secundários são TX-11.11 |
| B-12 | TX-10.6 Adsorção | TX-37.1 | TX-37.2 | TX-37.1 é absorção; adsorção é TX-37.2 |
| B-13 | TX-11.10 Propriedades de alimentos | TX-39.4 | TX-39.1, TX-39.4 | Faltava a composição e as propriedades (TX-39.1); congelamento mantido |
| B-14 | TX-12.12 Escoamento de ar em ambientes | TX-40.2 | TX-33.8, TX-17.6 | TX-40.2 é bebidas; a estratificação em adegas está em TX-33.8 e a modelagem em TX-17.6 |
| B-15 | TX-15.7 Adsorção e absorção | TX-10.6, TX-37.1 | TX-10.6, TX-37.1, TX-37.2 | Faltava a adsorção |
| B-16 | TX-18.4 Vibrações | TX-44.5 | TX-44.3 | Análise de vibração é manutenção preditiva (TX-44.3), não planos de manutenção |
| B-17 | TX-30.8 Tubulação | TX-12.6 | TX-12.4 | TX-12.6 é turbulência; perda de carga em tubos (Darcy) é TX-12.4 |
| B-18 | TX-35.5 Conforto | TX-16.8 | TX-16.3, TX-12.12 | TX-16.8 é conservação de produtos; o conforto usa as grandezas de umidade (TX-16.3) e as correntes de ar (TX-12.12) |
| B-19 | TX-39.3 Resfriamento de produtos | TX-14.3 | TX-14.2 | Resfriamento usa condução transiente (TX-14.2), não mudança de fase |
| B-20 | TX-45.8 | “BCCT-08 §1.1” | BCCT-05 §6 (regras 1 e 2); BCCT-06 §3.7 (regra 3) e §6 | BCCT-08 §1.1 é tolerâncias numéricas; as regras de segurança estão no BCCT-05 e no BCCT-06 |
| B-21 | TX-46.5 Métodos probabilísticos | TX-02.3 | TX-02.4 | TX-02.3 é regressão; o diagnóstico probabilístico é bayesiano (TX-02.4) |
| B-22 | TX-47.3 Aprendizado clássico | TX-02.4 | TX-02.3 | O inverso de B-21: aprendizado clássico é regressão e validação cruzada |
| B-23 | Seção 1.3 (exemplo de Clausius-Clapeyron) | Secundários TX-11.1, TX-16.2, TX-31.5 | TX-11.1, TX-11.12, TX-16.2, TX-31.5 | O app usa a equação na representação computacional da tabela (TER-002, TX-11.12). TX-11.1 mantido (ver 3.3). O exemplo do BCCT-12 (`EQ-0001`) foi alinhado |
| B-24 | Seção 11, `DIA` | TX-30.13, TX-02.1, TX-02.3, TX-27.2 | TX-30.13, TX-02.1, TX-02.4, TX-02.9, TX-27.2 | Mesma razão de B-21; acrescentadas as métricas de diagnóstico (TX-02.9) |
| B-25 | Seção 11, `EQU` | TX-07.6, TX-14, TX-12.6 | TX-07.3, TX-07.6, TX-14.8, TX-12.1 | EQU-001 usa uma fração do COP de Carnot (TX-07.3); EQU-006 usa a hidrostática ΔP = ρ·g·Δz (TX-12.1); “TX-14” inteira era genérica demais e virou trocadores (TX-14.8) |
| B-26 | Seção 11, `TUB` | TX-12.6 | TX-12.4 | Mesma razão de B-17 |
| B-27 | Seção 12 (diagnóstico) | Inferência bayesiana em TX-02.1 | TX-02.4 | TX-02.1 é probabilidade; a inferência bayesiana é TX-02.4 |

### 3.3 Conferidas e mantidas

| Onde | Ligação | Por que fica |
|---|---|---|
| TX-14.5 Convecção natural | TX-40.2 (bebidas) | Parecia sem relação, mas a convecção natural governa o resfriamento de garrafas em expositores e adegas. Defensável |
| Seção 1.3 | TX-11.1 (medição de propriedades) | A equação de Clausius-Clapeyron é usada para conferir a consistência de dados medidos de pressão de vapor. Mantida, com TX-11.12 acrescentado (B-23) |
| [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) §6.2 | TX-30.3 depende de TX-01.2 | O ajuste do polinômio do compressor é mínimos quadrados, que é álgebra linear (TX-01.2). Correto |

### 3.4 Duplicações conceituais resolvidas sem fundir nós

| Nós | Sobreposição | Solução |
|---|---|---|
| TX-04.5 × TX-50.3 | Modelagem de sistemas dinâmicos | Nota de escopo: TX-04.5 é o formalismo; TX-50.3 são as ferramentas e linguagens. Ligação nos dois sentidos |
| TX-26.4 × TX-50.5 | Gêmeo digital e dados de campo | TX-26.4 é a infraestrutura de dados; TX-50.5 é o modelo calibrado |
| TX-04.7 × TX-03.10 × TX-17.7 × TX-50.8 | Verificação e validação de modelos | TX-04.7 é o conceito geral; os outros são a aplicação a software, CFD e simuladores |
| TX-19.6 × TX-21.7 × TX-21.10 | União de materiais, brasagem e fabricação | TX-19.6 é a metalurgia da união; TX-21.7 o projeto de juntas; TX-21.10 o processo de fabricação |
| TX-04.4 × TX-17.9 | Modelos de ordem reduzida | TX-04.4 é o método geral; TX-17.9 é a redução de modelos de CFD |

### 3.5 Contradições entre documentos

| # | Contradição | Documentos | Solução |
|---|---|---|---|
| C-1 | Formato de ID fixo × “sem limite de registros” | BCCT-04 §1; BCCT-12 §4.2 | Largura mínima (ARQ-01) |
| C-2 | “Validado” com critério V3 × V3 definido como concordância entre referências | BCCT-05 §5; BCCT-10 §1; BCCT-08 §7 × BCCT-06 §3.5 | Verificação e validação separadas |
| C-3 | Alerta de erro para confiabilidade D/E × 19 itens D/E já em uso | BCCT-10 §7.4 × BCCT-02 | Erro para entrada nova; aviso para legado AL |
| C-4 | “TX-45 sobe para D4” no B1 × segunda diretriz | BCCT-11 §4.2 v1; BCCT-09 §1.5 v1 | Ciclos e texto revistos; segurança como precedência do Programa A |
| C-5 | Modo sombra como critério de troca × modo sombra como regressão | BCCT-12 §7.2 v1 × segunda diretriz | §7.2.6 reescrita |
| C-6 | D5 = “entradas no registro” × D como grau de desdobramento | BCCT-09 §1.5 v1 | Escala aberta; conteúdo nos eixos do BCCT-10 |
| C-7 | Seção 16 do BCCT-11 citada por BCCT-10 e BCCT-12 × seção criada como 15 | Rascunho da revisão 2 | Citações corrigidas para a seção 15 antes da publicação |

---

## 4. Questões pendentes

Tudo nesta seção depende de decisão do Júlio, ou de pesquisa, antes de virar regra ou trabalho. As decisões de arquitetura têm o número da lista do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §17.

### 4.1 Dependem de aprovação do Júlio

*Decididas em 2026-12-09* ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7 e §8). A coluna da direita guarda a decisão; as colunas de proposta ficam como estavam.

| # | Questão | Proposta | Onde | Decisão do Júlio (2026-12-09) |
|---|---|---|---|---|
| P-01 | Aprovar as disciplinas TX-51 a TX-58, a área IX e as subdisciplinas novas da versão 2 | Aprovar; se alguma for recusada, o código fica “Retirado” | BCCT-09 §2.1 | **Aprovada.** TX-51 a TX-58, a área IX e as subdisciplinas novas |
| P-02 | **Canal de atualização remota do app.** O `versao.json` traz o SHA-256 do pacote, mas vem da mesma origem que o pacote, e há três origens (o site, um ramo do GitHub e uma prévia de deploy). A chave de acesso que o app envia ao site controla quem baixa; não prova a origem do pacote. Isso protege contra corrupção, não contra pacote adulterado numa origem. O canal atualiza também os cálculos. **Nada foi alterado** | Decidir se o canal ganha assinatura do manifesto (chave privada fora do repositório) e se a prévia de deploy continua como origem. Conferir na documentação do atualizador se ele oferece assinatura (a confirmar) | BCCT-12 §12.1; D-21 | **Estudo aprovado** da autenticação criptográfica das atualizações remotas; distribuição remota de pacotes científicos sempre com autenticidade e integridade. Estudo não iniciado; canal atual sem alteração |
| P-03 | Decisões D-15 a D-27 | As propostas da tabela do BCCT-12 §17 | BCCT-12 §17 | **Aprovadas**, com as condições da mensagem (D-18, D-19, D-21 e D-27 ajustadas; BCCT-12 §17) |
| P-04 | Decisões antigas ainda abertas: D-10 (forma da enciclopédia), D-11 (licença da BCCT), D-12 (fixtures do REFPROP), D-13 (proporção entre Programa A e B) | — | BCCT-12 §17 | D-10: enciclopédia **dentro do app**. D-11: direitos sobre o conteúdo original da BCCT preservados; licenças externas respeitadas. D-12: nada derivado do REFPROP publicado antes de conferir a licença. D-13: sem decisão |
| P-05 | Aparelho de entrada que serve de piso para o desempenho | Escolher um modelo real que o Júlio ou técnicos usem | D-27 | S25 Ultra continua referência de **alto desempenho**; o aparelho **intermediário** de referência será definido depois |
| P-06 | Ordem dos ciclos B1 a B5 e o primeiro lote | Seção 6.4 | BCCT-11 §4.2 e §7 | **Aprovada** a ordem inicial dos ciclos e das investigações |
| P-07 | Autorizar heurística em classe C com VC0 | Só caso a caso, com o rótulo “heurística” na tela | BCCT-12 §4.6 | Heurística não validada só orienta decisão operacional com **autorização específica, identificação explícita e limites de aplicação** |
| P-08 | Metas para itens com validação V4/V5 | Definir depois do protocolo de campo (PB-071) | BCCT-08 §7 | Metas de validação **com fundamentação científica**; as atuais ficam provisórias (BCCT-08 §5.4 e §7) |
| P-09 | Cardinalidade k = 2 para falhas simultâneas | Aceitar como ponto de partida, revisável com dados | D-19 | **Aprovada** como limite computacional do piloto, não científico nem definitivo; o motor deve poder evoluir para k > 2 (BCCT-12 §7.8) |
| P-10 | Lógica difusa fora do núcleo | Aceitar | D-26 | **Aprovada**: fora do núcleo inicial, com implementação futura possível |

### 4.2 Dependem de pesquisa (não de decisão)

| # | Questão | Investigação |
|---|---|---|
| P-11 | Especificações do Galaxy S25 Ultra (processador, memória) | Conferir na ficha do fabricante |
| P-12 | Todos os autores, anos e normas da revisão 2 (âncoras do BCCT-09, fontes-alvo do BCCT-11, fundamentos do BCCT-12 §7.2.4) | São alvos; nenhum foi conferido |
| P-13 | Dispositivos legais citados “a confirmar”: pausas de recuperação térmica em câmaras, anexo da NR-15 sobre calor | PB-098 |
| P-14 | Tolerância entre primeira ordem e Monte Carlo para declarar a linearização suficiente | PB-068 |
| P-15 | Existência, condições e licença de bases públicas de falhas implantadas | PB-070 |
| P-16 | Interações entre falhas simultâneas em equipamentos de refrigeração | PB-014, PB-069 |
| P-17 | Proporção e sorteio do conjunto reservado de casos | PB-071, etapa R |

### 4.3 Continuam como estavam

- **Programa A:** as 30 perguntas, as quatro ondas, os achados e as lacunas não mudaram. A onda 1 (PQ-17, PQ-05, PQ-01, PQ-02, PQ-03) continua a primeira.
- **Segurança:** LAC-01 e PQ-17 com prioridade P1; regra 1 do BCCT-05 §6 intacta.
- **Ecossistema de Adegas:** pausado; plano do PR #92 intacto; retomada depende de J, K, M e N.
- **Regra de ouro:** nenhuma fórmula, faixa ou limite muda sem ficha, aprovação e teste.

---

## 5. Decisões tomadas nesta revisão

As decisões abaixo foram **aplicadas nos documentos**, porque esta etapa é de documentação. Todas são revisáveis pelo Júlio e pela próxima revisão do ChatGPT, e nenhuma tocou no código.

| # | Decisão | Documento |
|---|---|---|
| 1 | Segunda diretriz registrada como versão 2, sem alterar a versão 1 | BCCT-00 §4 a §6 |
| 2 | Escala D aberta; D mede só o mapa | BCCT-09 §1.5 |
| 3 | 15 disciplinas prioritárias de D3 para D4; D5 piloto em 3 subdisciplinas | BCCT-09 |
| 4 | 8 disciplinas novas e 5 incorporações, como **propostas** | BCCT-09 §2.1 |
| 5 | 33 referências cruzadas corrigidas (6 apontadas, 27 da auditoria) | BCCT-09; seção 3 |
| 6 | Seis eixos de estado; escala VC; C6 renomeado | BCCT-10 §1 |
| 7 | Oportunidades com ID `OPO-0001` a `OPO-0018` | BCCT-10 §5.3 |
| 8 | 21 indicadores objetivos, contados por script | BCCT-10 §7.7 |
| 9 | Alerta de confiabilidade D/E dividido entre entrada nova e legado | BCCT-10 §7.4 |
| 10 | Segurança como precedência do Programa A; prioridades da segunda diretriz no Programa B | BCCT-11 §4.1 |
| 11 | Ciclos B1 a B5 reordenados; tipos de pesquisa; PB-065 a PB-104; FB-51 a FB-58 | BCCT-11 §4, §6, §7 |
| 12 | Processo de descoberta de aplicações com 11 campos e estados | BCCT-11 §15 |
| 13 | Respostas ARQ-01 a ARQ-10; tipos `CAU` e `OPO`; motor com núcleo e módulos; etapas R e S | BCCT-12 |
| 14 | Verificação separada de validação em toda a governança | BCCT-05, 06, 08 |
| 15 | IDs com largura mínima | BCCT-04, BCCT-12 §4.2 |

---

## 6. Proposta detalhada da próxima etapa

### 6.1 Princípio

A próxima etapa só começa com a liberação do Júlio. A proposta é começar pelo que **não toca o app** e cria a infraestrutura para medir conhecimento de verdade: os indicadores da seção 7.7 do BCCT-10 que hoje estão em zero (equações registradas, modelos catalogados, referências verificadas, entradas validadas) só se movem quando existir o registro.

### 6.2 Fase 0 · Decisões e revisão (sem código)

1. O ChatGPT revisa a versão 2 (BCCT-00, 04 a 06, 08 a 13), com o mesmo protocolo crítico: conferir, não concordar.
2. O Júlio decide as questões da seção 4.1, em especial P-01 (disciplinas novas), P-02 (canal de atualização), P-03 (D-15 a D-27) e P-06 (primeiro lote).
3. As correções que a revisão apontar entram como versão 2.1 dos documentos, com histórico.

### 6.3 Fase 1 · Registro, piloto e bancada de validação (sem mudar o app)

| Ordem | Etapa | Entrega | Pronto quando | Não toca |
|---|---|---|---|---|
| 1 | **J** · Esquemas | Esquemas JSON de todos os tipos, inclusive `CAU`, `OPO` e os campos de estado; pasta `bcct/` | Os esquemas validam os exemplos do BCCT-12 (§4.5, §5.3) | App, telas, cálculos |
| 2 | **K** · Piloto | Cerca de 10 entradas reais, com fontes **abertas e conferidas**: a equação de Clausius-Clapeyron (`EQ-0001`), um conceito, um modelo, uma propriedade, duas grandezas, uma constante, uma `RIN`, uma `CAU`, um `CV`, uma `OPO` analisada; compilador e testes de conformidade | O compilador recusa ID repetido, citação inexistente, dimensão errada e `CAU` sem evidência contrária; os casos `CV` rodam | App |
| 3 | **L** · Taxonomia e Observatório | Taxonomia no registro; script que recalcula os 21 indicadores | Os indicadores I-01 a I-21 saem do script, não de contagem manual | App |
| 4 | **R** · Bancada de validação | Oráculos congelados, conjunto reservado, graus de independência, métricas com denominador e intervalo | O banco sintético do BCCT-08 §5.2 roda contra oráculos fora do motor; o conjunto reservado existe, mesmo vazio, com a regra de sorteio | App |

**Por que R antes de N.** Se o motor for escrito antes da bancada, a tentação é validar o motor contra ele mesmo ou contra o diagnóstico atual, que é regressão. Com a bancada pronta, o modo sombra (N) mede regressão e a bancada mede validade, cada um no seu lugar.

### 6.4 Pesquisa em paralelo com a fase 1

**Programa A, onda 1** (sem mudança): PQ-17 (segurança de inflamáveis), PQ-05 (calibração do diagnóstico), PQ-01 (incerteza), PQ-02, PQ-03 (física das falhas).

**Programa B, primeiro lote do ciclo B1**, escolhido para servir ao piloto e à bancada, de três a cinco investigações por rodada:

| Rodada | Investigações | Por quê |
|---|---|---|
| 1 | PB-006 (Maxwell e Clausius-Clapeyron), PB-066 (estrutura matemática da termodinâmica), PB-001 (incerteza até SA, SR, DTD, CTOA) | Alimentam a entrada `EQ-0001` do piloto e a propagação de incerteza (ARQ-04) |
| 2 | PB-013 (física das falhas), PB-070 (bases de falhas implantadas), PB-071 (protocolo de casos de campo) | Alimentam a bancada (R) e a validação científica do diagnóstico |
| 3 | PB-065 (regime permanente), PB-069 (diagnóstico por consistência), PB-067 (inferência causal) | Fundamentam o motor (N) e as entradas `CAU` |
| 4 | PB-011 (cargas de inflamáveis, PQ-17), PB-008 (equações de estado dos 26 fluidos), PB-068 (Monte Carlo) | Segurança do Programa A; incerteza das propriedades; tolerância da linearização |

Cada rodada termina com as entradas registradas no padrão do BCCT-06, a atualização do Observatório, as oportunidades encontradas (`OPO`) e a lista do que mudou para o Programa A.

### 6.5 Fase 2 · Runtime e motor (toca o app em código novo isolado)

| Ordem | Etapa | Entrega | Pronto quando |
|---|---|---|---|
| 5 | **M** · Runtime | Carregador de pacotes com hash, versões, recusa de regressão e troca atômica; índices; busca em Worker | Medido no S25 Ultra e no aparelho de entrada (P-05) dentro do orçamento do BCCT-12 §13; bundle principal sem crescimento |
| 6 | **N** · Motor em modo sombra | Núcleo e módulos do núcleo; regras com `equivale_a` | Concordância com o `diagnostico.ts` no banco sintético, **declarada como regressão**; avaliação de validade separada, pela bancada R |
| 7 | **S** · Registro de reprodução | Versões em cada resultado salvo; reavaliação no build | Um resultado antigo é reproduzido no build dentro da tolerância registrada |

Depois disso: O (IA com verificação), P (base de campo), Q (enciclopédia) e a retomada do Ecossistema de Adegas, cada uma com aprovação própria.

### 6.6 Riscos da próxima etapa

| Risco | Mitigação |
|---|---|
| Piloto com fonte não conferida | Nenhuma entrada do piloto entra sem fonte aberta, com local; o que não for conferido fica E0 |
| Registro virar burocracia | Piloto pequeno; esquemas mínimos; nada de banco de grafos (BCCT-12 §14) |
| Motor novo herdar os erros do antigo sem ninguém notar | Modo sombra declarado como regressão; ACH-01, ACH-02 e ACH-09 listados como erros conhecidos que a regressão reproduz |
| Indicadores lidos como progresso científico | Famílias separadas; I-05 a I-07, I-10 e I-14 em zero até haver conteúdo real |
| Programa B tirando tempo do A | Onda 1 do A em paralelo; segurança com precedência |

### 6.7 O que fica fora da próxima etapa, salvo decisão em contrário

- Qualquer mudança de fórmula, faixa, limite ou regra de diagnóstico.
- Qualquer tela nova ou mudança de interface.
- Implementar oportunidades `OPO`.
- Retomar o Ecossistema de Adegas antes de J, K, M e N.

### 6.8 Autorização da Fase 1 (2026-12-09)

O Júlio autorizou a Fase 1 da seção 6.3, nesta ordem: **J**, **K**, **L**, **R** ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7). Condições:

1. Uma etapa por vez. Ao fim de cada uma, apresentar os arquivos criados, os testes executados, os resultados, as limitações e os critérios de aceitação atendidos, e **só então** passar à seguinte.
2. Infraestrutura mínima, escalável e extensível, sem alterar as funcionalidades operacionais e sem recriar componentes que já existem (por exemplo, o `ajv` e os testes de esquema que o projeto já usa).
3. O Ecossistema de Adegas continua pausado.
4. Nenhuma nova reformulação geral do planejamento, salvo impedimento arquitetural real.

| Etapa | Situação em 2026-12-10 |
|---|---|
| J · Esquemas e infraestrutura do registro | **Executada.** Relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §2; guia em [`bcct/README.md`](../../bcct/README.md); nenhum impedimento arquitetural encontrado |
| K · Piloto | **Executada** em 2026-12-10, depois da autorização do Júlio. Relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3: 25 entradas reais e 15 fontes, compilador com testes de conformidade em cinco camadas, 14 execuções de casos `CV`, todas passando; nenhum impedimento arquitetural |
| L · Taxonomia e Observatório | Não iniciada; espera a aprovação da etapa K |
| R · Bancada de validação | Não iniciada |

---

## 7. Arquivos modificados nesta revisão

| Arquivo | Versão | O que mudou |
|---|---|---|
| `docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md` | 2 | Seções 4 (texto da segunda diretriz), 5 (mapa) e 6 (mudanças de direcionamento); histórico |
| `docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md` | 2 | Regras de ID sem limite; `CAU`, `OPO`; contagens de `PB` e `FB` |
| `docs/bcct/BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md` | 2 | Ciclo de vida pelos eixos; correção de “Validado”; regra de segurança ligada à classe S; seção 11 |
| `docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md` | 2 | Verificação × validação; campos de estado (§3.8); modelo `CAU` (§12) |
| `docs/bcct/BCCT-08-MATRIZ-DE-VALIDACAO.md` | 2 | Notas nas seções 5.1, 5.3, 5.4, 7 e 8; seção 9 nova |
| `docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md` | 2 | Escala D aberta; 58 disciplinas; D4 e D5; referências corrigidas |
| `docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md` | 2 | Seis eixos; VC; matriz com as disciplinas novas; `OPO`; alertas; indicadores |
| `docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md` | 2 | Prioridades; ciclos; tipos; PB-065 a PB-104; FB-51 a FB-58; seção 15 |
| `docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md` | 2 | ARQ-01 a ARQ-10; motor universal; etapas R e S; D-15 a D-27 |
| `docs/bcct/BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md` | 1 | Este relatório (novo) |
| `docs/bcct/README.md` | — | Índice com o BCCT-13 e as situações novas |
| `CLAUDE.md` | — | 58 disciplinas e escala aberta; prioridades; verificação × validação; descoberta de aplicações; restrições da etapa |
| `README.md` | — | Parágrafo da base científica |

Não mudaram: BCCT-01, BCCT-02, BCCT-03, BCCT-07, `docs/teoria/`, e nenhum arquivo de código, dado, teste ou interface.

---

## 8. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: relatório da segunda revisão, com as recomendações avaliadas, o registro de inconsistências, as pendências, as decisões e a proposta da próxima etapa |
| 1.1 | 2026-12-09 | Decisões do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): coluna nova na tabela da seção 4.1; seção 6.8 nova (autorização da Fase 1 e situação das etapas, com o relatório da etapa J no BCCT-14). Cabeçalho atualizado. O resto do relatório não mudou |
| 1.2 | 2026-12-10 | Seção 6.8: etapa K executada (linha da K era “Não iniciada; espera a apresentação dos resultados da J”; linha da L era “Não iniciada”); data da tabela de situação |
