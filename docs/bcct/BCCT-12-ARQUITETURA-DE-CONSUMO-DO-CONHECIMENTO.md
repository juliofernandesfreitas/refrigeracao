# BCCT-12 · Arquitetura de consumo do conhecimento

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 2.6 · 2026-12-23

| Campo | Valor |
|---|---|
| Situação | Aprovada pelo Júlio em 2026-12-09 (D-15 a D-27, com as condições do [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7). Fase 1 autorizada; **etapas J, K e K+ executadas** (esquemas e infraestrutura do registro; piloto com entradas reais e compilador; consolidação do compilador depois de auditoria externa, e a complementação final dela, seção 16). Nenhuma funcionalidade do app foi alterada |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §6 da diretriz (v1); seções 7 a 10 da segunda diretriz (v2, [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4) |
| Relação | Amplia o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md). Os princípios, a governança, o ciclo de vida e o protocolo de revisão do BCCT-05 continuam valendo; as pastas e o formato do registro são substituídos pelos daqui (seção 5) |
| Código alterado | Nenhum código do app. Etapa J: esquemas em `bcct/esquemas/`, validador em `tools/bcct/`, testes em `tests/bcct/`. Etapa K: entradas em `bcct/`, compilador e implementações de referência em `tools/bcct/`, testes em `tests/bcct/`. Etapa K+ e a complementação final: os mesmos lugares |

---

## 0. Escopo

O BCCT-05 desenhou como o conhecimento é **registrado e rastreado** (fonte → item → ficha → código → teste). Este documento desenha como ele **cresce sem limite e é consumido** pelo app, pela IA e por uma futura enciclopédia, sem pesar no celular.

A ideia central: **a complexidade fica no build, não no aparelho.** O registro pode ter dezenas de milhares de entradas e relações. O que chega ao celular são pacotes compactos, já validados e indexados, carregados só quando alguma tela precisa deles.

### 0.1 Respostas às recomendações da auditoria (ARQ-01 a ARQ-10)

A segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4) pediu resposta individual a dez recomendações da revisão do ChatGPT. Cada uma foi avaliada, não só aceita. A justificativa completa e as alternativas descartadas estão no [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §2.

| ID | Recomendação | Decisão | O que muda em relação ao pedido | Onde |
|---|---|---|---|---|
| ARQ-01 | Identificadores escaláveis | **Aceita, com correção do diagnóstico** | O limite existia de fato: o BCCT-04 fixava o formato `PREFIXO-nnn` e este documento fixava quatro dígitos. Mas a solução não é aumentar dígitos nem usar UUID: a largura passa a ser **mínima**, a identidade é o **valor numérico** e a colisão entre ramos paralelos é resolvida no CI | §4.2 |
| ARQ-02 | Relações causais contextualizadas | **Aceita, modificada** | Contexto, condições e evidência a favor e contra **só nas relações causais**, que passam a ser entradas próprias (`CAU`). Pôr esses campos em toda relação incharia o esquema sem ganho | §4.5 |
| ARQ-03 | Separar documentado, validado e autorizado | **Aceita, ampliada** | Seis eixos independentes em vez de três estados; separação explícita entre **verificação** (o código faz o que a fonte diz) e **validação** (a fonte descreve a realidade); autorização por **classe de uso**, com o estado **legado** para o que já roda no app sem ter passado pela porta | §4.6; [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1 |
| ARQ-04 | Propagação de incertezas | **Aceita, com divisão de onde roda** | Primeira ordem (GUM) no aparelho, Monte Carlo no build para conferir a linearização; incerteza de modelo separada da de medição; resultado **inconclusivo** quando o intervalo cruza o limiar | §7.7 |
| ARQ-05 | Complexidade diagnóstica | **Aceita, com limites explícitos** | Falhas simultâneas com cardinalidade limitada e justificada; evidências da mesma medição agrupadas; “não observado” distinto de “normal” | §7.8 |
| ARQ-06 | Validação independente | **Aceita, ampliada** | Graus de independência (implementação, dados, modelo, revisor, experimento); **conjunto reservado** de casos que quem escreve regras não vê; CoolProp × REFPROP é verificação de implementação, não validação do modelo | §7.9 |
| ARQ-07 | Integridade dos pacotes | **Aceita, em duas fases** | Hash e versões já na primeira fase; **assinatura** quando houver atualização remota de pacotes. Achado no código: o canal de atualização atual do app usa um *checksum* publicado no mesmo servidor do pacote, o que protege contra corrupção mas não prova autenticidade | §12.1 |
| ARQ-08 | Verificação científica da IA | **Aceita, com mudança de papel** | Além de conferir IDs: afirmações estruturadas, número recalculado pelo motor, checagem de unidade, de domínio e de contradição com o motor. A alternativa que se propõe é a IA **redigir, não calcular nem concluir**; o texto livre que sobra fica marcado como não verificado | §8.1 |
| ARQ-09 | Reprodutibilidade | **Aceita, com limite declarado** | Registro de versões e hashes em cada resultado; reprodução no ambiente de build a partir do Git; reprodução **dentro de tolerância**, porque funções matemáticas do JavaScript não são garantidamente iguais entre motores; a resposta da IA é declarada não reproduzível | §10.1 |
| ARQ-10 | Descoberta de aplicações | **Aceita, com mecanismo computável** | Registro `OPO` com os 11 campos da diretriz e, além do registro manual, uma **busca automática no build**: modelos cujas entradas o técnico já mede viram candidatas a funcionalidade | §11.4; [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15 |

Nenhuma resposta implementa nada. Todas são proposta para a revisão do Júlio e do ChatGPT.

---

## 1. Requisitos

| # | Requisito da diretriz (§6) | Onde é atendido |
|---|---|---|
| 1 | Biblioteca de referências | Seção 5.5 (`bcct/fontes/`) |
| 2 | Taxonomia científica | [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md); seção 5.1 (`bcct/taxonomia/`) |
| 3 | Ontologia | Seção 4 |
| 4 | Relações semânticas | Seção 4.3 |
| 5 | Grafo de conhecimento, se justificado | Seção 4.4: sim como modelo, não como banco de grafos |
| 6 | Registro de equações | Seção 5.3 |
| 7 | Banco de propriedades | Seção 6 |
| 8 | Motores de cálculo, inferência universal, diagnóstico, recomendação e simulação | Seção 7 |
| 9 | Base de experiência de campo | Seção 7.6 |
| 10 | Integração com IA | Seção 8 |
| 11 | Busca e recuperação | Seção 9 |
| 12 | Versionamento científico | Seção 10 |
| 13 | Registros modulares por disciplina | Seção 11 |
| 14 | Índices gerados automaticamente | Seção 11 |
| 15 | Atualização independente do conhecimento | Seção 11.3 |
| 16 | Pacotes offline e carga sob demanda | Seção 12 |
| 17 | Escalar sem prejudicar o desempenho, em especial no Galaxy S25 Ultra | Seção 13 |
| 18 | Evitar complexidade desnecessária | Seção 14 |

Os pedidos da segunda diretriz (ARQ-01 a ARQ-10, motor universal, descoberta de aplicações e desempenho) estão mapeados na seção 0.1.

---

## 2. Linha de base medida

Medida no build de produção desta sessão (Vite, `npm run build`):

| O que | Tamanho |
|---|---|
| Bundle principal (JS) | 1.052,78 kB minificado · 298,74 kB gzip |
| Tela do simulador (carregada sob demanda) | 168,42 kB · 54,74 kB gzip |
| CSS | 134,29 kB |
| Worker de leitura de foto | 67,5 kB |
| Precache do PWA | 25 arquivos · 1.550,17 KiB |

Conhecimento que já está no app, e como ele é carregado hoje:

| Dado | Tamanho | Carga |
|---|---|---|
| `src/data/saturacao.json` | 48 kB | `import` estático: vai no bundle principal |
| `src/data/densidade-liquido.json` | 21 kB | idem |
| `src/data/fluidos-info.json` | 20 kB | idem |
| `src/data/compressores.json` | 15 kB | idem |
| `src/data/produtos.json` | 7,7 kB | idem |
| `assets/controladores/*/*.json` | 480 kB em disco | `import.meta.glob(..., { eager: true })`: tudo no bundle |

Conclusões:

1. O bundle principal já passa de 1 MB. **O crescimento da base não pode entrar nele.**
2. O padrão atual (JSON importado de forma estática) funciona para pouco dado, mas não escala para uma enciclopédia.
3. O PWA precacheia todo `**/*.json` (`vite.config.ts`, `globPatterns`). Pacotes de conhecimento precisam ficar **fora** do precache, ou todo usuário baixaria a enciclopédia inteira na instalação.
4. O app já tem um Worker (`src/foto/leitor.worker.ts`) e uma tela carregada sob demanda (`src/ui/simulador/adiado.tsx`): os dois padrões de que esta arquitetura precisa já existem no projeto.

---

## 3. Camadas

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ 1 AUTORIA       bcct/  (YAML, um arquivo por entrada; revisado no Git)    │
│                 fontes · taxonomia · conceitos · equações · modelos ·     │
│                 propriedades · regras · casos · campo · funcionalidades   │
├──────────────────────────────────────────────────────────────────────────┤
│ 2 COMPILAÇÃO    tools/bcct/  (só no build e no CI)                        │
│                 valida esquemas · resolve IDs e relações · checa          │
│                 dimensões · roda os casos · gera índices, relatórios      │
│                 e pacotes                                                 │
├──────────────────────────────────────────────────────────────────────────┤
│ 3 DISTRIBUIÇÃO  núcleo (vai com o app, carregado sob demanda)             │
│                 pacotes opcionais (baixados pelo usuário)                 │
│                 manifesto com versão, hash e motor mínimo                 │
├──────────────────────────────────────────────────────────────────────────┤
│ 4 EXECUÇÃO      src/bcct/  (runtime pequeno, sem dependências pesadas)    │
│                 carregador · índices · busca (Worker) · motores           │
├──────────────────────────────────────────────────────────────────────────┤
│ 5 CONSUMO       telas do app · memória de cálculo · IA · Observatório ·   │
│                 enciclopédia (futura)                                     │
└──────────────────────────────────────────────────────────────────────────┘
```

As camadas L0 a L5 do BCCT-05 (fontes, itens, decisões, implementação, validação, consumo) continuam como **visão de rastreabilidade**. As camadas acima são a **visão de engenharia**: onde cada coisa mora e quando roda. As fichas `F-nnn` de `docs/teoria/fichas/` continuam sendo a camada de decisão.

---

## 4. Modelo de entidades e ontologia

### 4.1 Tipos de entrada

| Prefixo | Tipo | O que registra | Exemplo |
|---|---|---|---|
| `TX` | Nó da taxonomia | Disciplina, subdisciplina, capítulo | `TX-14.6` Ebulição |
| `CPT` | Conceito | Definição, fenômeno, princípio, com o perfil de profundidade | Superaquecimento útil |
| `EQ` | Equação | Expressão com variáveis, unidades, dedução e domínio | Clausius-Clapeyron |
| `MOD` | Modelo | Conjunto de equações e hipóteses que descreve um sistema | Ciclo padrão; modelo de geada |
| `PRP` | Propriedade ou conjunto de dados | Tabela ou dado com fonte, faixa, incerteza e versão | Saturação do R-404A |
| `GRZ` | Grandeza | Grandeza física com dimensão no SI e unidades aceitas | Pressão absoluta |
| `CST` | Constante | Valor com fonte e incerteza | Constante universal dos gases |
| `RIN` | Regra de inferência | Relação entre evidência e hipótese, com força e condições | “SA alto e SR baixo indicam falta de fluido” |
| `CAU` | Relação causal contextualizada *(revisão 2)* | Causa, efeito, mecanismo, condições, contexto, evidências a favor e contra, interações (seção 4.5) | “Falta de fluido aumenta o SA com orifício fixo” |
| `CV` | Caso de validação | Entrada, saída esperada, fonte e tolerância | Exemplo do ASHRAE para Gosney-Olama |
| `EXP` | Experiência de campo | Caso real anonimizado, com causa confirmada | Atendimento com diagnóstico conferido no reparo |
| `FUN` | Funcionalidade do app | Tela ou função que consome entradas | Diagnóstico; carga térmica |
| `OPO` | Oportunidade de aplicação *(revisão 2)* | Aplicação possível revelada pelo conhecimento, com os 11 campos da diretriz (seção 11.4) | Capacidade pelo sensor virtual de vazão |
| `PB`, `FB` | Pesquisa | Investigação e frente do Programa B ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)) | `PB-021` |

Continuam valendo os IDs do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md): os itens de aplicação (`TER-001`, `CTE-009`…), `ACH`, `LAC`, `PQ`, `VAL`, `F-nnn`. Um item de aplicação passa a ser a **ponte** entre uma funcionalidade e as entradas científicas que ela usa: `CTE-009` usa `EQ` de Gosney-Olama, que deriva de conceitos de `TX-12.7`.

As fontes têm **chave mnemônica**, não número: `ASHRAE-R-2022`, `GOSNEY-OLAMA-1975`. A chave diz o que é, e não há risco de confundir com uma entrada.

### 4.2 Regras de ID (revisão 2: sem limite de quantidade)

1. O ID nasce **quando a entrada é criada**, nunca antes. Não se reservam faixas, e não existem IDs fantasmas. Exceção registrada: códigos `TX` de nós propostos podem constar no BCCT-09 com a situação “proposta” (BCCT-09, seção 2.1).
2. **A largura é mínima, não máxima.** Os itens de aplicação e os IDs de apoio mantêm a largura que já têm (`TER-001`, `ACH-01`, `PB-001`); os tipos novos usam no mínimo quatro dígitos (`EQ-0001`). Depois de `EQ-9999` vem `EQ-10000`, e depois de `ACH-99` vem `ACH-100`. Nada é renumerado nem preenchido de novo com zeros.
3. **A identidade é o prefixo mais o valor numérico.** `ACH-1`, `ACH-01` e `ACH-001` seriam o mesmo ID; o compilador aceita só a grafia registrada e recusa as outras. A ordenação é numérica (`EQ-10000` vem depois de `EQ-9999`), nunca alfabética.
4. **Colisão entre trabalhos paralelos.** O ID só é definitivo quando a entrada chega à `main`. Se dois ramos criarem o mesmo número, o CI falha no segundo, e o segundo renumera antes de entrar. Até lá, referências a ele ficam só no próprio ramo.
5. Códigos `TX`: o número da disciplina tem no mínimo dois dígitos (`TX-100` é válido); subdisciplinas, capítulos e subcapítulos não têm limite de número nem de profundidade ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.1).
6. Chaves de fonte são mnemônicas (`GOSNEY-OLAMA-1975`); se duas coincidirem, a segunda ganha sufixo (`-B`), como na citação autor-ano.
7. Um ID nunca é reaproveitado. Entrada retirada continua no registro com a situação “Retirada”.
8. Entradas duplicadas descobertas depois são fundidas: uma fica, a outra vira apelido.
9. O compilador falha se encontrar ID repetido (pelo valor numérico), ID citado que não existe, grafia diferente da registrada ou apelido em ciclo.
10. `RSV-nnnn`, cartão do Quadro de Ressalvas ([BCCT-15](BCCT-15-QUADRO-DE-RESSALVAS.md)), é reservado: nenhuma fonte usa a forma, o compilador confere que o cartão citado existe, e o registro **não cria relação** com cartão. O cartão não é entrada do registro e não tem eixo de validação, revisão ou autorização próprio do registro. *(Revisão 2.6, decisão do Júlio de 2026-12-23.)*

**Alternativas descartadas.** UUID ou ULID: sem limite, mas ilegíveis em texto, comentários `// BCCT:` e nomes de teste, onde os IDs aparecem o tempo todo. Prefixo por disciplina (`TX07-EQ-0001`): amarra o ID à classificação, e uma entrada que mudasse de nó principal teria de mudar de ID. Alocação central por servidor: exige rede e infraestrutura que o projeto não tem. Texto anterior desta seção no histórico (seção 18).

### 4.3 Relações

Toda ligação entre entradas é uma relação tipada, guardada na entrada de origem. O compilador gera a relação inversa.

| Relação | Significado | Inversa |
|---|---|---|
| `e_um` | Especialização | `generaliza` |
| `parte_de` | Composição | `tem_parte` |
| `depende_de` | Precisa da outra para fazer sentido | `base_de` |
| `deriva_de` | Foi deduzida da outra | `origina` |
| `caso_particular_de` | Vale sob hipóteses mais restritas | `generaliza_caso` |
| `aproxima` | É aproximação da outra, num domínio | `aproximada_por` |
| `alternativa_a` | Resolve o mesmo problema por outro caminho | simétrica |
| `substitui` | Torna a outra obsoleta | `substituida_por` |
| `contradiz` | Discorda; fica aberta até haver decisão | simétrica |
| `confirma` | Evidência independente a favor | `confirmada_por` |
| `usa_grandeza` | A equação ou modelo usa a grandeza | `usada_em` |
| `valida` | O caso mostra que a entrada descreve a realidade (dado experimental ou de campo) | `validada_por` |
| `verifica` *(revisão 2)* | O caso mostra que o código implementa a entrada corretamente | `verificada_por` |
| `implementado_em` | Caminho do código que implementa | gerada pelo marcador `BCCT:` |
| `testado_por` | Teste que cobre a entrada | gerada pelo ID no nome do teste |
| `usado_por` | Funcionalidade ou item de aplicação que usa | `usa` |
| `cita` | Fonte que fundamenta a entrada | `citada_por` |
| `mede` | Instrumento ou método que mede a grandeza | `medida_por` |
| `causa` | Relação causal física (falha → efeito); **na revisão 2, toda relação causal usada em inferência é uma entrada `CAU`** (seção 4.5), e `causa` fica só como ligação de navegação | `causada_por` |
| `indica` | Evidência que aponta para uma hipótese | `indicada_por` |

A lista é fechada: uma relação nova exige mudança no esquema e decisão registrada. Isso evita que cada autor invente o seu vocabulário.

### 4.4 Grafo: sim como modelo, não como banco

A base **é** um grafo: entradas ligadas por relações tipadas. A pergunta da diretriz é se isso justifica uma infraestrutura de grafo.

| Necessidade | Precisa de banco de grafos? | Solução |
|---|---|---|
| Saber que funcionalidades usam uma entrada (impacto) | Não | Índice gerado no build |
| Fechamento de dependências (o que uma entrada exige) | Não | Busca em largura no compilador |
| Detectar contradições abertas e ciclos | Não | Checagem no compilador |
| Mostrar “relacionados” numa tela | Não | Listas de adjacência compactas no pacote |
| Consultas arbitrárias em tempo de execução | Não há esse caso de uso | — |

**Decisão proposta:** o grafo vive como listas de adjacência nos arquivos YAML e é percorrido **no build**. No aparelho, só chegam índices já calculados. Sem banco de grafos, sem RDF ou SPARQL em execução, sem servidor. Se um dia surgir uma consulta que os índices não respondam, reavalia-se.

Vocabulários existentes (SKOS para tesauro, QUDT para grandezas e unidades) servem de **referência de modelagem** e podem ser exportados, mas não são dependência de execução ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), PB-056).

### 4.5 Relações causais contextualizadas (`CAU`)

Na versão 1, `causa` era uma relação simples entre duas entradas. Isso não basta para o diagnóstico: o mesmo efeito físico depende do tipo de expansão, do fluido, da carga térmica e de outras falhas presentes, e cada relação precisa de fontes e de evidência contra. Por isso a relação causal passa a ser uma **entrada própria**, com ID, fontes, casos e histórico.

| Campo | O que registra |
|---|---|
| `causa`, `efeito` | Entradas ligadas: uma falha, condição ou intervenção, e a grandeza ou o sintoma afetado |
| `mecanismo` | O `MOD` ou o `CPT` que explica o caminho físico; sem mecanismo, a relação é marcada como empírica |
| `sentido` | Aumenta, diminui ou sem efeito; e, quando houver, a magnitude esperada com incerteza (por modelo ou por dados) |
| `condicoes` | Onde vale: tipo de expansão, fluido, faixa de carga, regime permanente ou transiente, tipo de equipamento |
| `contexto_operacional` | Em que situação de campo a relação foi observada ou deduzida (laboratório com falha implantada, campo, simulação) |
| `evidencias_a_favor` | Fontes, `CV` e `EXP` que sustentam, cada uma com o grau de independência (§7.9) |
| `evidencias_contra` | Fontes, casos e condições em que a relação **não** se observou; campo obrigatório, mesmo que vazio |
| `interacoes` | Como a relação muda com outras falhas: soma, mascara, inverte ou cancela; com a fonte |
| `natureza` | Uma das oito categorias ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6) |
| `forca_da_evidencia` | Ordinal (forte, moderada, fraca, contestada), **não uma probabilidade** |

Regras:

1. A regra de diagnóstico (`RIN`) é a leitura **inversa** da relação causal (do efeito para a causa) e passa a declarar de que `CAU` deriva (`deriva_de`). O simulador usa as mesmas `CAU` no sentido direto. Assim, simulador e diagnóstico não podem divergir sem que o compilador perceba (ACH-02).
2. `evidencias_contra` vazio não quer dizer “não há”: quer dizer “não procurado ainda”, e o Observatório mostra a diferença.
3. As outras relações da seção 4.3 continuam simples. Só as causais ganham esse peso, porque só elas alimentam inferência.

```yaml
id: CAU-0001                         # ilustrativo; fontes a conferir
causa: falta-de-fluido
efeito: superaquecimento
mecanismo: MOD-0003                  # menos massa no evaporador → zona de vapor maior
sentido: aumenta
condicoes: {expansao: [orificio-fixo, capilar, VET-fora-de-controle]}
contexto_operacional: laboratorio-falha-implantada
evidencias_a_favor: [{ref: BREUKER-BRAUN-1998, local: "a confirmar", independencia: dados}]
evidencias_contra:
  - {nota: "com VET em controle, o SA tende a ser mantido até a válvula abrir toda", ref: "a confirmar"}
interacoes:
  - {com: excesso-de-oleo-no-evaporador, efeito: "a confirmar"}
natureza: modelo-aproximado
forca_da_evidencia: forte
```

O exemplo é um **trecho**: mostra só os campos próprios de `CAU`. Os campos comuns a toda entrada (seção 5.2: `versao`, `situacao`, `no_principal`, `revisao`, `estado`, `historico`) ficam omitidos, e o esquema `bcct/esquemas/cau.schema.json` exige os dois grupos. Enquanto não existir um vocabulário de falhas e sintomas no registro (a criar no piloto, etapa K), `causa`, `efeito` e `interacoes[].com` aceitam um ID do registro ou um nome curto em minúsculas com hífens (`falta-de-fluido`). Sem `mecanismo`, a relação é empírica, e o esquema recusa as naturezas “consolidado” e “modelo aproximado”.

**Etapa K (2026-12-10).** O `CAU-0001` do registro real é outra relação, com fonte conferida: gases não condensáveis aumentam a pressão de condensação (`bcct/causais/`). O exemplo acima continua só ilustrativo, e o ID dele não pertence ao registro. A regra 2 é conferida pelo compilador: `evidencias_contra` vazio é erro a partir de E2 e aviso em E0 e E1 ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3.6).

### 4.6 Estados do conhecimento e autorização

A versão 1 tinha um ciclo de vida linear (Proposto → … → Aplicado → Validado, [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), §5) que misturava três perguntas diferentes: *o conhecimento é verdadeiro?*, *o código o implementa certo?* e *o Júlio permitiu usá-lo?*. A revisão 2 separa as perguntas em **eixos independentes**, cada um com seu campo em toda entrada. As definições e a forma de contar estão no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1; aqui fica o que o registro e o compilador fazem com eles.

| Eixo | Campo | Valores | Quem muda |
|---|---|---|---|
| Mapa | (no nó `TX`) | D1, D2, D3… sem máximo | Quem desdobra a taxonomia |
| Conteúdo | `estado.conteudo` | E0 alvo · E1 pesquisado · E2 documentado · E3 formalizado | Autor, com revisão |
| Validação científica | `estado.validacao` | VC0 a VC3 | Autor propõe; revisor R2 confirma |
| Execução | `estado.execucao` | X0 sem código · X1 implementado e verificado (V1 a V3 do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) | Gerado pelo compilador a partir dos marcadores `BCCT:` e dos testes |
| Autorização | `estado.autorizacao` | A0 não autorizado · A1 autorizado (com ficha e decisão) · AL legado | **Só o Júlio** (regra de ouro) |
| Uso | (gerado) | U0 sem uso · U1 usado por funcionalidade | Gerado pelo compilador a partir de `usado_por` |

**Verificação não é validação.** Verificar é mostrar que o código calcula o que a fonte diz (o teste compara a função TypeScript com a fonte ou com outra implementação da mesma fonte). Validar é mostrar que a fonte descreve a realidade dentro do domínio (comparação com dados experimentais, casos de campo, fonte independente). A tabela de saturação conferida contra o REFPROP é **verificação**: as duas implementam, em geral, a mesma equação de estado. A validação dessa equação está nos dados experimentais que os autores dela usaram, e é isso que `estado.validacao` registra.

**Porta de autorização por classe de uso.** A autorização exige um mínimo que depende do que a entrada faz no app:

| Classe | Exemplo | Mínimo para A1 |
|---|---|---|
| **S** · segurança | Carga máxima de A2L, aviso de toxicidade | Requisitos de segurança que já existem: fonte F4 conferida com página e revisão R2 ([BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), §6, regra 1; [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.7, regra 3); mais E3, X1 e VC1 ou natureza “consolidado” com norma |
| **C** · cálculo ou diagnóstico exibido ao técnico | DTD, SA, carga térmica, regra de falha | E3, X1, R2, ficha `F-nnn` e VC1. Uma heurística de campo pode ser autorizada com VC0 **só** com autorização específica do Júlio, com a natureza “heurística de campo” explícita na tela e com os limites de aplicação registrados na decisão (P-07). O esquema recusa A1 com VC0 sem esses três |
| **I** · informativo | Texto da enciclopédia, explicação | R2 para aparecer ao usuário ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §12); natureza sempre visível. Não muda cálculo, então não precisa de X1 |

**Legado (AL).** Os itens do inventário que já rodam no app ([BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md); há itens só em PR, como VAC-006) não passaram por esta porta. Eles recebem AL: continuam em uso, aparecem como dívida no Observatório e, **na próxima mudança** de cada um, só passam a A1 se cumprirem o mínimo da classe. AL não é uma aprovação retroativa e não pode ser dado a nada novo.

**Legado com inconsistência conhecida** *(ajuste de 2026-12-09, [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7)*. Um item AL com achado, lacuna ou pergunta aberta que aponte inconsistência (`ACH`, `LAC`, `PQ`) **não é tratado como cientificamente confiável**. A entrada lista essas pendências em `estado.pendencias` e fica em VC0 enquanto houver pendência; a revisão vai para o Programa A. Onde houver risco operacional, o Programa A propõe ao Júlio uma medida proporcional ao risco (por exemplo, aviso visível, como na regra 2 do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), §6, ou prioridade maior para a pergunta); nenhuma medida muda o código sem a regra de ouro. Lista ausente ou vazia quer dizer “nenhuma pendência registrada”, não “conferido e sem pendências”.

**O acúmulo documental não depende de autorização** *(ajuste de 2026-12-09)*. Os eixos são independentes de verdade: uma entrada pode chegar a E3, R3 e VC3 com A0. A autorização só é exigida para o **uso** por uma funcionalidade. Nenhuma regra do esquema ou do compilador impede pesquisar, documentar, revisar ou formalizar por falta de A1.

**O compilador falha** se uma entrada com A1 não tiver o mínimo da classe, se uma funcionalidade usar entrada A0, ou se alguém marcar AL numa entrada criada depois desta revisão.

**Como o compilador aplica esta seção** *(etapa K+, 2026-12-10; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3)*:

- **Validação.** “Autor propõe; revisor R2 confirma”: VC 1 ou mais com revisão abaixo de R2 fica visível como proposta (aviso `vc-nao-confirmada`), sem rebaixar nem promover.
- **Execução.** X1 exige caso de verificação que passe executando um módulo **do app** com o marcador da entrada. Título de teste e implementação de referência não bastam.
- **Autorização e dependência.** A autorização se propaga só pelas dependências computacionais (`depende_de`, `deriva_de`), diretas ou transitivas. A1 com caminho até A0 é erro, e código do app que executa entrada com caminho até A0 também. AL com caminho até A0 é aviso. Referência conceitual (`usa_grandeza`, `aproxima`, `caso_particular_de`, `e_um`, `parte_de`) e bibliográfica não propagam, e nada disso impede a expansão documental.

---

## 5. Autoria: pastas e formatos

### 5.1 Pastas

Dados legíveis por máquina numa pasta própria na raiz; documentos de governança onde já estão.

```text
bcct/                              ← dados da base (criada na etapa J)
  esquemas/                        ← JSON Schema de cada tipo de entrada
  fontes/                          ← uma fonte por arquivo: ASHRAE-R-2022.yaml
  taxonomia/                       ← TX-01.yaml … TX-58.yaml (um arquivo por disciplina, com os nós)
  grandezas/                       ← GRZ e CST
  disciplinas/
    TX-07/
      conceitos/                   ← CPT-0001-entalpia.yaml
      equacoes/                    ← EQ-0001-clausius-clapeyron.yaml
      modelos/
      deducoes/                    ← texto longo em Markdown, ligado pelo ID
    TX-14/ …
  propriedades/                    ← metadados das tabelas (os números são gerados)
  regras/                          ← RIN por motor: diagnostico/, adega/ …
  causais/                         ← CAU (revisão 2)
  oportunidades/                   ← OPO (revisão 2)
  validacao/casos/                 ← CV
  campo/                           ← EXP curados e anonimizados
  itens/                           ← os itens de aplicação (TER-001.yaml …)
  funcionalidades/                 ← FUN
docs/bcct/                         ← governança: BCCT-00 a BCCT-14, observatório/
tools/bcct/                        ← compilador, verificador, gerador de relatórios
src/bcct/                          ← runtime (carregador, índices, motores)
```

Por que mudar a proposta do BCCT-05 (um `registro.yaml` único em `docs/bcct/`):

- um arquivo por entrada dá diferenças limpas no Git e evita conflito quando duas pessoas mexem em entradas diferentes;
- a pasta por disciplina é o “registro modular” da diretriz;
- separar dados (`bcct/`) de documentos (`docs/bcct/`) deixa claro o que o compilador lê.

### 5.2 Formato

- **YAML**, um arquivo por entrada, validado por **JSON Schema** no compilador.
- Campos de texto longo aceitam Markdown. Deduções e textos enciclopédicos longos podem ficar num `.md` ao lado, ligado pelo ID.
- O perfil de profundidade dos 28 aspectos ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11) vira campos opcionais do tipo `CPT`, agrupados nas 10 facetas do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.6. Faceta vazia é permitida; faceta inventada, não.
- Todo arquivo tem `versao`, `situacao`, `natureza` (as 8 categorias), `revisao` (R0 a R3), `estado` (os eixos da seção 4.6) e `historico`.
- *(Etapa J.)* O formato exato está nos esquemas de `bcct/esquemas/`. Em `estado`, escrevem-se à mão `conteudo`, `validacao` e `autorizacao`; com A1, também `classe` (S, C ou I) e `decisao` (data, ficha, limites de aplicação); com AL, `pendencias` (opcional: ausente ou vazia quer dizer “nenhuma pendência registrada”; com pendência, a validação fica em VC0). `execucao` e `uso` são gerados pelo compilador, e o esquema os recusa no arquivo. Os valores de `natureza` são escritos sem acento e com hífen (`modelo-aproximado`, `correlacao-empirica`, `heuristica-de-campo`, `nao-validado`).

### 5.3 Registro de equações

Exemplo de entrada (valores ilustrativos; fontes a conferir):

```yaml
id: EQ-0001
tipo: equacao
titulo: Equação de Clausius-Clapeyron
versao: 1
situacao: Proposta
no_principal: TX-07.5
nos_secundarios: [TX-11.1, TX-11.12, TX-16.2, TX-31.5]
natureza: consolidado            # a forma diferencial; a integrada é modelo aproximado
revisao: R0
estado: {conteudo: E3, validacao: VC0, autorizacao: AL}   # execucao e uso são gerados
incerteza_de_modelo: "forma integrada: a declarar por faixa"
formas:
  - nome: diferencial
    expressao: "dP/dT = h_lv / (T * (v_v - v_l))"
  - nome: integrada
    expressao: "ln(P2/P1) = -(h_lv/R_esp) * (1/T2 - 1/T1)"
    natureza: modelo-aproximado
    hipoteses:
      - volume do líquido desprezível diante do volume do vapor
      - vapor como gás ideal
      - h_lv constante no intervalo
variaveis:
  P:     {grandeza: GRZ-0001, unidade: Pa}       # pressão absoluta
  T:     {grandeza: GRZ-0002, unidade: K}
  h_lv:  {grandeza: GRZ-0010, unidade: J/kg}
  v_v:   {grandeza: GRZ-0011, unidade: m3/kg}
  v_l:   {grandeza: GRZ-0011, unidade: m3/kg}
  R_esp: {grandeza: GRZ-0012, unidade: J/(kg*K)}
validade: "Forma integrada: longe do ponto crítico e em intervalos curtos de temperatura"
deducao: deducoes/EQ-0001.md
fontes:
  - {ref: CALLEN-1985, local: "a confirmar"}
relacoes:
  - {tipo: usado_por, alvo: TER-002}             # interpolação ln P × 1/T
casos: [CV-0001]
historico:
  - {versao: 1, data: 2026-12-09, por: Claude Code, nota: "exemplo da arquitetura"}
```

O que o compilador faz com ela:

1. **Checagem dimensional automática.** Cada `GRZ` tem a dimensão em expoentes das grandezas de base do SI. O compilador lê a expressão com um analisador simples (só no build) e confere que os dois lados têm a mesma dimensão. Falha se não tiverem.
2. **Nenhuma avaliação de fórmula em execução.** A expressão em texto serve para documentar, conferir dimensões e exibir. O cálculo no app é sempre uma função TypeScript, ligada à equação pelo marcador `// BCCT: EQ-0001` e pela relação `implementado_em`.
3. **Casos rodam contra o código.** Um teste gerado chama a função TypeScript com a entrada de cada `CV` e compara com a saída esperada, dentro da tolerância.

**Etapa K (2026-12-10).** A entrada real `EQ-0001` está em `bcct/disciplinas/TX-07/equacoes/`, com a natureza separada por forma (Clapeyron geral, consolidada; Clausius-Clapeyron, modelo aproximado) e a dedução em `deducoes/EQ-0001.md`. O exemplo acima continua ilustrativo. O compilador (`tools/bcct/compilador.ts`) faz os itens 1 a 3: confere as expressões com um analisador recursivo, sem avaliação, e roda os casos chamando só funções de um registro explícito de executores (`tools/bcct/referencia/executores.ts`). As implementações de referência ficam em `tools/bcct/referencia/`, fora do app, e não geram execução X1 ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3.8, K-4).

**Etapa K+ (2026-12-10).** A linha `{tipo: usado_por, alvo: TER-002}` do exemplo acima associa uma interpolação a um modelo físico que ela não representa. O TER-002 interpola ln P linear em 1/T entre nós de uma tabela gerada por equação de estado, com a inclinação tirada dos nós. Ele compartilha só a forma funcional da integrada de Clausius-Clapeyron e não depende das hipóteses dela. Por isso o `MOD-0001` real não declara esse uso ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3, K-AUD-10). O exemplo fica como estava, por ser ilustrativo, e não deve ser copiado nesse ponto. O item 3 acima funciona assim desde a K+: cada caso tem identificador `CV-nnnn/<rótulo>`, a tolerância declara o tipo (computacional, erro de modelo ou incerteza experimental), e cada exceção recebe uma classe (domínio, entrada inválida, implementação, computacional, configuração ou inesperada). Só a violação de domínio conta como recusa correta.

### 5.4 Ligação com o código

Continua a proposta do BCCT-05 (§4.3), estendida aos tipos novos:

- comentário `// BCCT: <ID>` junto da função ou da constante;
- o ID no nome do teste;
- o compilador gera `implementado_em` e `testado_por` a partir desses marcadores, e falha se um marcador apontar para ID inexistente.

*Etapa K+ (2026-12-10).* `testado_por`, gerado do ID no título do teste, é **rastreabilidade, não evidência**. A evidência de verificação é estruturada: uma por par (entrada, caso), com:

- versão da entrada e do caso;
- módulo executado e SHA-256 do arquivo;
- marcador (arquivo e linha) e âmbito (app ou referência);
- oráculo;
- comparações e resultado.

Cada entrada que um caso declara verificar ou validar precisa de marcador num módulo que o caso executa ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3, K-AUD-05).

*Complementação final da K+ (2026-12-13; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5.3, KP-01).* A evidência registra também a função executada, o módulo em que o motor JavaScript diz que ela foi definida (que precisa ser igual ao módulo declarado no executor), a linha da declaração e a classe de comparação. O marcador que conta é o do bloco de comentário da declaração da função executada, não um marcador em qualquer lugar do módulo. O SHA-256 do arquivo executado é a versão da implementação e não cobre as dependências importadas.

### 5.5 Fontes

Um arquivo por fonte, com os campos do BCCT-05 (§4.2) e mais:

```yaml
id: ASHRAE-R-2022
tipo: handbook
licenca: "obra protegida; citar e parafrasear"      # BCCT-11 §3.7
avaliacao:                                          # BCCT-06 §4.4
  metodologia: compilação de referência
  dominio: refrigeração comercial e industrial
situacao: vigente                                   # vigente | substituida | cancelada
substituida_por: null
```

Também é um trecho: soma-se aos campos do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), §4.2. No esquema (`bcct/esquemas/fonte.schema.json`), `acesso` passa a ter valores fechados (`direto`, `transcricao`, `citacao`, `alvo`), com o detalhe em `acesso_nota`. `alvo` marca a fonte **ainda não consultada**: ela é alvo de pesquisa, e uma entrada que dependa só dela continua com natureza “não validado” ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6, regra 1). O tipo `tese` foi acrescentado à lista do BCCT-05.

---

## 6. Banco de propriedades

| Princípio | Como |
|---|---|
| Gerado fora do app | Como hoje: scripts em Python com o CoolProp (`tools/gerar_tabelas.py`, `tools/gerar_densidade.py`). A versão do CoolProp e a equação de estado de cada fluido ficam nos metadados |
| Metadados no registro, números no pacote | `bcct/propriedades/` guarda fonte, faixa, passo, equação de estado, incerteza declarada e hash. Os números saem do gerador |
| Formato pelo tamanho | Tabelas pequenas de uma dimensão: JSON. Tabelas grandes de duas dimensões: binário `Float32Array` com um cabeçalho JSON |
| Um pacote por fluido | O usuário baixa só os fluidos que usa |
| Integridade | Hash de cada pacote no manifesto; o carregador recusa pacote corrompido |
| Validação | Fixture independente (REFPROP, conforme a licença; [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), TER-001) |

Estimativa para uma tabela de vapor superaquecido (exemplo de dimensionamento, não decisão): 60 pressões × 80 temperaturas × 4 propriedades × 4 bytes ≈ **77 kB por fluido** antes de compressão. Para os 26 fluidos, cerca de 2 MB: inviável no bundle, tranquilo como pacote opcional por fluido.

As tabelas de saturação atuais (48 kB) podem continuar no núcleo. Só passam a pacote se a lista de fluidos crescer muito.

---

## 7. Motores

### 7.1 Motor de cálculo

Funções TypeScript puras, como hoje em `src/core/`. Muda só a rastreabilidade: cada função relevante ganha o marcador `BCCT:` e casos de validação. Nenhuma fórmula muda nesta etapa.

### 7.2 Motor universal de inferência (revisão 2)

Um único **núcleo de representação** e um conjunto de **módulos de raciocínio** que se encaixam nele. Não é um motor por abordagem: é um formato comum de dados e uma sequência de etapas, em que cada abordagem entra como módulo quando tiver fundamento, dados e necessidade.

#### 7.2.1 Núcleo de representação

| Elemento | O que é | De onde vem |
|---|---|---|
| Grandeza observada | Valor, unidade, incerteza padrão, instrumento, instante, estado (observada, não observada, inválida) | Medição ou entrada do técnico; incerteza pelo §7.7 |
| Grandeza derivada | Valor com incerteza propagada e a lista das grandezas de que depende | Motor de cálculo (§7.1) |
| Evidência | Comparação de uma grandeza com uma referência: acima, abaixo, dentro ou **inconclusiva** | Limiar com zona de indeterminação (§7.7) |
| Hipótese | Um **conjunto** de falhas ou condições (vazio = sistema normal) | Geração de candidatos (§7.8) |
| Relação causal | Entrada `CAU` (§4.5) | Registro |
| Regra | Entrada `RIN`, derivada de `CAU` | Registro |
| Modelo | Entrada `MOD`, usada para prever valores esperados | Registro + função TypeScript |
| Traço | Tudo o que cada etapa usou e produziu, com IDs | Gerado a cada rodada; base da explicação (§7.2.5) e da reprodutibilidade (§10.1) |

#### 7.2.2 Módulos

Cada módulo declara, num cabeçalho que o compilador confere:

- **entradas** que exige e **pré-condições** (por exemplo, “prioris calibradas com casos de campo”);
- **tipo epistêmico da saída**: dedução lógica, valor calculado com incerteza, ordenação heurística, probabilidade calibrada, intervalo, recomendação;
- **custo** estimado e **onde roda**: build, Worker ou thread principal;
- **situação**: núcleo, futuro, só no build, adiado ou não adotado.

Um módulo cuja pré-condição não está satisfeita **não roda**, e a tela não mostra o tipo de saída que ele daria. É assim que a arquitetura impede, por construção, que uma pontuação heurística apareça como probabilidade.

#### 7.2.3 Uma rodada

1. **Conferir as entradas:** unidades, faixas físicas, domínio de validade dos modelos que serão usados.
2. **Calcular** as grandezas derivadas com incerteza.
3. **Classificar as evidências** em acima, abaixo, dentro ou inconclusiva.
4. **Gerar candidatos**: hipóteses consistentes com as evidências, com cardinalidade limitada (§7.8).
5. **Ordenar** os candidatos com o melhor módulo disponível, com o rótulo do tipo de saída.
6. **Propor o próximo teste** que mais separa os candidatos, ponderado pelo custo e com a segurança primeiro (§7.4).
7. **Explicar**: evidências a favor e contra de cada candidato, regras e relações usadas, o que mudaria a conclusão.

#### 7.2.4 As 21 abordagens pedidas pela diretriz

Avaliação de cada abordagem pedida na seção 8 da segunda diretriz. As fontes são **alvos de pesquisa** (nenhuma foi aberta nesta revisão). “Núcleo” quer dizer: entra na primeira versão do motor (etapa N), quando aprovada.

| # | Abordagem | Para que serve na BCCT | Fundamentação (alvos) | Limitações | Depende de | Custo e onde roda | Decisão |
|---|---|---|---|---|---|---|---|
| 1 | Raciocínio lógico | Regras, consistência, restrições | Lógica proposicional e de predicados (TX-01.9) | Não lida sozinho com incerteza | `RIN` | Baixo; aparelho | **Núcleo** |
| 2 | Raciocínio matemático | Calcular grandezas e resolver equações | Funções do motor de cálculo; álgebra simbólica só no build (TX-03.14) | Sem álgebra simbólica no aparelho | `EQ`, `MOD` | Baixo; aparelho | **Núcleo** (numérico) · simbólico **só no build** |
| 3 | Raciocínio físico | Prever o valor esperado sem falha; gerar residuais | FDD por modelos (TX-46.2) | Qualidade do modelo; domínio de treino | `MOD`, propriedades | Médio; aparelho ou Worker | **Núcleo** |
| 4 | Raciocínio causal | Ligar falha, mecanismo e sintoma; testes como intervenção; explicação contrafactual | Pearl (2009); grafos com sinal na FDD de processos (Venkatasubramanian et al., 2003) | Estrutura causal vem dos modelos físicos; descoberta causal só por dados exige hipóteses fortes | `CAU` | Baixo; aparelho | **Núcleo** (estrutura e explicação) · descoberta causal por dados **adiada** |
| 5 | Raciocínio probabilístico | Graus de crença que se possa interpretar como frequência | Teoria da probabilidade (TX-02.1) | Sem dados calibrados, os números são opinião | Casos `EXP` com causa confirmada | Baixo a médio | **Futuro**: só com calibração (§7.2.6) |
| 6 | Raciocínio temporal | Tendências, regime permanente, transientes (vácuo, oscilação, geada) | Detecção de regime (TX-46.2); séries temporais (TX-02.7); detecção de mudança (CUSUM, Page, 1954, a confirmar) | Precisa de séries com carimbo de tempo | Gravações do app | Baixo a médio; Worker para séries longas | **Núcleo** para regime permanente · resto **futuro** |
| 7 | Inferência dedutiva | Do modelo e da lei para a consequência | Lógica + física (1 e 3) | Só tão boa quanto as premissas | 1, 3 | — | **Núcleo** (é o uso de 1 e 3) |
| 8 | Inferência indutiva | Generalizar de casos para regras ou parâmetros | Aprendizado estatístico (TX-47.3) | Exige volume de dados; risco de sobreajuste | Base de campo | Alto; **só no build** | **Futuro**, e o resultado entra como hipótese no Programa A, nunca direto no app |
| 9 | Inferência abdutiva | Achar as melhores explicações para os sintomas: é o próprio diagnóstico | Peng e Reggia (1990); Reiter (1987); de Kleer e Williams (1987) | Explosão combinatória com falhas múltiplas | `CAU`, `RIN` | Controlado pela cardinalidade (§7.8) | **Núcleo** |
| 10 | Inferência bayesiana | Atualizar crença com evidência; prioris por equipamento | Gelman et al.; Pearl (1988) | Prioris e verossimilhanças precisam de dados; inferência exata em redes bayesianas gerais é NP-difícil (Cooper, 1990), mas redes pequenas são tratáveis | Casos de campo calibrados | Baixo para redes pequenas | **Futuro**, condicionada à base de campo (PQ-05) |
| 11 | Lógica difusa | Pertinência gradual a “alto” e “baixo” | Zadeh (1965) | Funções de pertinência sem fonte são arbitrárias; resolve com parâmetros o que a metrologia resolve com incerteza | — | Baixo | **Não adotar agora.** A zona limítrofe vem da incerteza de medição (§7.7), que tem fundamento metrológico. Reavaliar se surgir fonte para funções de pertinência |
| 12 | Análise multivariável | Padrões em várias grandezas ao mesmo tempo (PCA, projeções) | Estatística multivariada (TX-02) | Exige dados de referência sem falha; difícil de explicar | Base de campo | Médio; build | **Futuro** |
| 13 | Análise de sensibilidade | Quanto cada entrada pesa no resultado; quais leituras importam | Local (derivadas) e global (Sobol; Saltelli et al., a confirmar) | Global é cara | `MOD`, `EQ` | Local barata no aparelho; global **só no build** | **Núcleo** (local) · global no build |
| 14 | Propagação de incertezas | Intervalo de cada grandeza e de cada conclusão | JCGM 100 e 101 | Correlações precisam ser modeladas | Incerteza dos instrumentos (PQ-01) | Baixo (primeira ordem) | **Núcleo** (§7.7) |
| 15 | Hipóteses concorrentes | Manter várias explicações abertas e dizer o que as separa | Diagnóstico diferencial; cobertura parcimoniosa | Pode mostrar candidatos demais | 9 | Baixo | **Núcleo** |
| 16 | Falhas simultâneas | Duas ou mais falhas ao mesmo tempo | de Kleer e Williams (1987); estudos de falhas múltiplas (PB-014) | Interações pouco estudadas; combinatória | `CAU` com `interacoes` | Controlado (§7.8) | **Núcleo** com limite de cardinalidade |
| 17 | Seleção de testes pelo ganho de informação | Qual teste fazer agora | Entropia (Shannon); seleção de medições no GDE (de Kleer e Williams, 1987) | Ganho de informação exige probabilidades | 10 | Baixo | **Núcleo** em versão não probabilística (poder de separação ÷ custo, rotulada como tal) · ganho de informação **futuro** |
| 18 | Prognóstico | Quando uma degradação vira falha | Modelos de degradação (TX-46.8); vida remanescente | Poucos dados de degradação de campo | Séries longas, modelos físicos | Médio | **Futuro**; primeiro caso candidato: crescimento de geada até o degelo (TX-15.4) |
| 19 | Otimização | Escolher equipamento, ajuste ou sequência de testes | TX-01.8, TX-03.8 | Objetivos conflitantes; modelo precisa valer na região ótima | `MOD` | Problemas pequenos no aparelho; grandes no build | **Módulo** para usos específicos (seleção já existe) |
| 20 | Explicabilidade científica | Dizer por que, com qual evidência e qual fonte; contrastar hipóteses | Explicações contrastivas e contrafactuais | Explicação boa depende de regras com fonte | Traço | Baixo | **Núcleo** |
| 21 | Integração neuro-simbólica | Modelo de linguagem conversando com o motor simbólico | TX-47.8 | Modelo de linguagem não é verificável por dentro; custo e rede | §8 | Servidor; nunca no laço do motor | **Acoplamento fraco já adotado** (§8): o motor conclui, a IA redige e é verificada (§8.1). Modelo neural no aparelho: **adiado** |

**Leitura.** Treze entram no núcleo, várias em versão restrita (2, 4, 6, 13, 16 e 17); cinco ficam como módulos futuros com pré-condição clara (5, 8, 10, 12 e 18); uma vira módulo para usos específicos (19); uma é adotada só como acoplamento fraco (21); e uma não é adotada agora (11). Na prática o núcleo é pequeno: 1, 7, 9, 15 e 16 são o mesmo mecanismo (gerar candidatos consistentes com as evidências); 13 e 14 são a mesma conta de derivadas; 2 e 3 são o motor de cálculo que já existe. Nenhuma abordagem virou motor separado nem dependência externa nova.

#### 7.2.5 Saídas e rótulos

| Tipo de saída | Como aparece | Quando pode aparecer |
|---|---|---|
| Valor calculado | Valor ± incerteza expandida, com k | Sempre que a incerteza das entradas for conhecida; senão, valor com “incerteza não avaliada” |
| Estado da hipótese | Suspeita, provável, confirmada, descartada | Confirmada **só** por teste físico; descartada só por evidência contrária forte |
| Ordenação heurística | Posição e “compatibilidade” em palavras (alta, média, baixa) | Sempre; **nunca** em porcentagem |
| Probabilidade | Número entre 0 e 1 ou porcentagem | **Só** com módulo calibrado, diagrama de confiabilidade publicado e o tamanho da amostra ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.4) |
| Inconclusivo | “Não dá para concluir com estas leituras” e o que medir | Quando o intervalo cruza o limiar ou faltam leituras |

#### 7.2.6 Migração em modo sombra: teste de regressão, não validação

1. O motor novo roda **ao lado** do `diagnostico.ts`, sem aparecer na tela.
2. As regras são escritas para reproduzir a matriz atual (`equivale_a`).
3. Um teste compara as duas saídas no banco sintético ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.2). Diferença é investigada e explicada.
4. A concordância completa prova **só** que o motor novo reproduz o antigo: é um **teste de regressão**. Ela não diz nada sobre o motor antigo estar certo. Os erros do diagnóstico atual (ACH-01, ACH-02, ACH-09) seriam reproduzidos com fidelidade.
5. A troca na tela, com aprovação do Júlio, é uma **refatoração**: a mesma resposta, com rastreabilidade melhor.
6. A **validade** do diagnóstico é avaliada à parte, pelo arranjo de validação independente (§7.9): fontes independentes, dados experimentais publicados e casos de campo com causa confirmada, com as métricas do [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.4. As correções que essa avaliação apontar seguem a regra de ouro, uma a uma.
7. A calibração (pesos e prioris com dados reais, PQ-05) é um passo posterior e separado.

**Por que um motor só.** Hoje há dois raciocínios diferentes, o da matriz de falhas e o do simulador, e eles podem dar respostas diferentes (ACH-02). Com relações causais (`CAU`) como dado, o simulador gera os sintomas a partir das mesmas relações que o diagnóstico usa para inferir as causas.

#### 7.2.7 Infraestrutura para os usos futuros

| Uso | O que usa do núcleo | Módulos a mais |
|---|---|---|
| Diagnóstico | Tudo | — |
| Prognóstico | Grandezas no tempo, `MOD` de degradação | Prognóstico (18) |
| Recomendação | Hipóteses, custo dos testes, regras de segurança | §7.4 |
| Simulação | `CAU` e `MOD` no sentido direto | §7.5 |
| Otimização | `MOD`, restrições | Otimização (19) |
| Análise de desempenho | Grandezas derivadas e modelo de referência (residuais) | — |
| Explicação científica | Traço, entradas e fontes | — |
| Engenharia assistida | `MOD`, `EQ`, propriedades | Otimização, sensibilidade global (build) |
| Descoberta de aplicações | Grafo de grandezas e modelos | Busca no build (§11.4) |

### 7.3 Motor de diagnóstico

Uma instância do motor universal com o conjunto de regras `regras/diagnostico/`. A contestação (`DIA-011`) vira evidência negativa explícita, e os testes de confirmação (`DIA-013`) viram evidências com custo.

### 7.4 Motor de recomendação

Recebe as hipóteses e o contexto e devolve ações: testes de confirmação, procedimentos e avisos. Ordem: **segurança primeiro** (por exemplo, fluido A2L ou A3), depois o teste mais barato que mais separa as hipóteses. Toda ação aponta para a entrada que a fundamenta.

### 7.5 Motor de simulação

O simulador atual continua como está. Duas mudanças futuras, com ficha:

- as constantes compartilhadas com o diagnóstico (limiar de *hunting*, ACH-19) passam a vir de um módulo gerado do registro, para que nunca mais divirjam;
- a árvore de cenários (`SIM-001`) passa a ser derivada das mesmas regras do motor universal.

A renderização continua na thread principal com o canvas, como medido em [`docs/simulador-120hz.md`](../simulador-120hz.md). Nada do conhecimento entra no laço de quadro.

### 7.6 Base de experiência de campo

| Aspecto | Proposta |
|---|---|
| O que registra | Equipamento, fluido, leituras e instrumentos, condições, diagnóstico exibido, **causa confirmada depois do reparo**, observações técnicas |
| Privacidade | Sem nome de cliente, endereço, telefone ou placa. Localização no máximo por cidade. Consentimento do técnico. Lei 13.709/2018 (LGPD) |
| Onde | Primeiro no aparelho (o app já tem histórico); exportação voluntária para curadoria |
| Curadoria | Caso revisado vira `EXP` no registro e pode virar `CV` de campo |
| Uso | Validação do diagnóstico ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.3) e, com volume suficiente, calibração das prioris |
| O que nunca faz | Mudar regra ou faixa automaticamente. Dado de campo vira evidência para o Programa A, que segue a regra de ouro |

### 7.7 Propagação de incertezas (ARQ-04)

A incerteza atravessa quatro camadas, e cada uma tem um tratamento:

| Camada | Fonte da incerteza | Tratamento |
|---|---|---|
| Medição | Classe e resolução do instrumento, instalação, regime | Avaliação tipo B pelas especificações (PB-002), tipo A quando houver repetição ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), TX-27.2) |
| Propriedades | Incerteza declarada da equação de estado e da tabela gerada | Campo `incerteza` do `PRP` (§6), tratado como avaliação tipo B |
| Cálculo | Propagação até as grandezas derivadas (SA, SR, DTD, CTOA, carga térmica) | Primeira ordem do GUM no aparelho, com coeficientes de sensibilidade por diferenças finitas nas funções TypeScript, e covariância entre grandezas que compartilham a mesma leitura |
| Modelo | Desvio da correlação ou do modelo em relação aos dados que o geraram | Campo `incerteza_de_modelo` de `EQ` e `MOD`, somado à parte e mostrado separado |
| Simulação | Parâmetros incertos do modelo | Sensibilidade local no aparelho; Monte Carlo e sensibilidade global no build **nesta fase**, com a arquitetura preparada para execução sob demanda (regra 5) |
| Diagnóstico | Evidência perto do limiar | Classificação tri-valorada: o valor só é “alto” ou “baixo” se o intervalo inteiro estiver do mesmo lado do limiar; senão, **inconclusivo** |

Regras:

1. **Monte Carlo no build confere a primeira ordem.** Para cada grandeza derivada, um teste do build compara a incerteza de primeira ordem com Monte Carlo (JCGM 101) em pontos de teste. Onde a diferença passar de uma tolerância a definir, a grandeza fica marcada como “linearização insuficiente” e o aparelho mostra a incerteza com essa ressalva.
2. **Correlações vêm da montagem real de medição** *(revisada em 2026-12-09)*. O SA usa a pressão do lado de baixa e a temperatura da linha de sucção; o SR usa a pressão do lado de alta (no ponto de líquido ou de descarga, conforme a montagem) e a temperatura da linha de líquido. Na montagem comum, são leituras diferentes. O que elas podem compartilhar, e de onde sai a correlação, depende de cada sistema e de cada atendimento: a mesma tabela ou equação de estado (erro sistemático de propriedade), o mesmo instrumento ou manifold (erro de calibração comum), a mesma pressão atmosférica de referência na conversão de pressão relativa para absoluta, o mesmo termômetro levado de um ponto a outro, ou o mesmo transitório. Por isso o núcleo **não presume** nem correlação nem independência: cada grandeza declara as leituras, os instrumentos e as propriedades de que depende, a partir da montagem de medição registrada (§7.2.1), e a covariância é calculada dessas dependências declaradas. Tratar como independentes grandezas que compartilham um efeito sistemático subestima ou superestima a incerteza da evidência combinada (JCGM 100, grandezas de entrada correlacionadas; seção a confirmar).
3. **Incerteza não avaliada não é zero.** Se o instrumento não tem incerteza registrada, a grandeza mostra “incerteza não avaliada” e a evidência que dela depende não pode ser classificada como forte.
4. **Limiares com fonte.** O limiar de diagnóstico é uma entrada do registro, com fonte; a incerteza decide a zona inconclusiva ao redor dele. Mudar qualquer limiar segue a regra de ouro.
5. **Monte Carlo sob demanda, quando justificado** *(ajuste de 2026-12-09)*. Monte Carlo e a propagação avançada não ficam presos ao build para sempre. A arquitetura se prepara assim: a propagação recebe a função, as entradas com a sua distribuição, o número de amostras e a semente, e devolve o resumo da distribuição de saída; o mesmo código roda no build e pode rodar num Worker no aparelho; a semente e o número de amostras entram no registro de reprodução (§10.1). A execução no aparelho só é ligada para uma grandeza quando houver justificativa técnica (por exemplo, a marca “linearização insuficiente” da regra 1) e o custo medido couber no orçamento (§13), com decisão do Júlio pela regra de ouro.

Custo: a primeira ordem precisa de uma avaliação da função por entrada incerta (diferenças finitas) a mais. Para as grandezas do ciclo, isso é da ordem de dezenas de avaliações por rodada: **estimativa a medir**, não medição.

### 7.8 Complexidade diagnóstica (ARQ-05)

| Problema | Tratamento proposto |
|---|---|
| **Falhas simultâneas** | Hipóteses são conjuntos de falhas. O motor gera primeiro os conjuntos mínimos que explicam as evidências (cobertura parcimoniosa) e para numa cardinalidade máxima **k**. Valor inicial: k = 2, como **limite computacional do piloto** (P-09), não como limite científico ou definitivo. Justificativa: com n falhas no catálogo, há n + n(n−1)/2 conjuntos de até duas falhas (13 falhas dão 91 conjuntos), o que cabe numa rodada; três falhas simultâneas sem nenhuma evidência a mais são raras (a confirmar com dados de campo) e explodem a lista |
| **Interações** | Quando duas falhas mascaram, somam ou invertem um sintoma, isso vem do campo `interacoes` das `CAU`. Sem dado de interação, o motor supõe efeitos independentes **e diz que supôs** |
| **Hipóteses concorrentes** | Candidatos que as evidências não separam ficam juntos, marcados como “não separados”, e o próximo teste é escolhido para separá-los |
| **Evidências correlacionadas** | Evidências que dependem da mesma leitura formam uma **família**. Dentro da família, a força não se soma como se fossem independentes (o erro clássico do classificador ingênuo); a família conta como uma evidência, com a força da mais informativa, até haver modelo conjunto |
| **Informação incompleta** | “Não observado” é um estado, diferente de “normal”. Uma hipótese que depende de uma leitura não feita fica “não avaliada” nesse ponto, e não “descartada” |
| **Evidência contraditória** | Duas evidências fortes em sentidos opostos não se anulam em silêncio: o motor mostra a contradição e sugere conferir as leituras (instrumento, regime) |
| **Fora do domínio** | Se as condições saem do domínio das `CAU` e dos `MOD` (fluido, tipo de expansão, regime transiente), o motor não conclui e diz por quê |

**Caminho para mais de duas falhas** *(ajuste de 2026-12-09)*. A hipótese é um conjunto de qualquer tamanho; k é parâmetro da rodada, não do formato. Para investigar k > 2 sem explodir a lista (com 13 falhas, os conjuntos de até três já são 377):

1. **Evidência primeiro.** Só entram na geração as falhas com ao menos uma `CAU` que explique alguma evidência observada.
2. **Conjuntos mínimos, não combinações.** Gerar apenas os conjuntos mínimos que explicam as evidências anormais, pelos métodos de conflitos e de cobertura (alvos de pesquisa listados abaixo), em vez de enumerar todas as combinações.
3. **Aprofundamento progressivo.** k + 1 só é tentado quando nenhum conjunto de até k falhas explica as evidências, ou quando sobra evidência sem explicação.
4. **Interações próprias.** Conjuntos em que uma falha mascara, inverte ou cancela o efeito de outra (campo `interacoes` das `CAU`) são avaliados como caso próprio, e não como soma.
5. **Orçamento medido.** A busca para no limite de tempo da rodada (§13), e o resultado diz até que cardinalidade foi examinada (“busca interrompida em k = n”); nunca omite isso.
6. **Dados.** O k padrão é revisto com casos de laboratório e de campo (PB-014, PB-069) e com a medição de desempenho da etapa N.

Fundamentos a pesquisar: Reiter (1987); de Kleer e Williams (1987); Peng e Reggia (1990); Li e Braun (residuais desacoplados); estudos de falhas múltiplas em equipamentos de refrigeração (PB-014). Nada disso foi conferido nesta revisão.

### 7.9 Validação independente (ARQ-06)

Validar o motor com o próprio motor é circular. O arranjo de validação usa **oráculos** que não dependem do código que está sendo testado.

| Grau de independência | O que é diferente | Exemplo | Mostra |
|---|---|---|---|
| **Matemática** *(complementação da K+)* | Resultado matemático, não outra implementação | Solução analítica, identidade, limite conhecido | Que a forma matemática está certa (verificação matemática) |
| **Implementação** | Outro código, mesma fonte | CoolProp em Python no build × função TypeScript no app | Que o app implementa certo a fonte (verificação) |
| **Dados** | Outra base de referência | REFPROP × CoolProp; tabelas do ASHRAE | Pouco além da implementação, se as duas usam a mesma equação de estado. Registrar isso |
| **Modelo** | Outra formulação física | Duas correlações independentes para o mesmo fenômeno | Sensibilidade à escolha do modelo |
| **Experimento** | Dados medidos publicados | Ensaios de falha implantada; dados de propriedades medidas | Validação dentro do domínio do ensaio |
| **Campo** | Casos reais com causa confirmada no reparo | `EXP` curados ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.3) | Validação no uso real |
| **Revisor** | Pessoa competente que não escreveu a entrada | Revisão R2 ou R3 | Erros de leitura da fonte e de raciocínio |

Regras:

1. **Conjunto reservado.** Parte dos casos de validação (sintéticos, experimentais e de campo) fica num conjunto que quem escreve as regras não consulta. As métricas finais saem só dele. Sem isso, as regras se ajustam aos casos e a métrica perde o sentido.
2. **Oráculos congelados.** As saídas esperadas são geradas fora do motor, guardadas com a origem e a versão, e não mudam quando o motor muda. Uma diferença é investigada, nunca “corrigida” no oráculo para o teste passar.
3. **Cada caso declara o grau de independência.** O Observatório conta os casos por grau, e a validação científica (VC, §4.6) só sobe com graus “experimento” ou “campo”.
4. **Modo sombra fica fora daqui.** Comparar com o `diagnostico.ts` é regressão (§7.2.6), não oráculo.
5. **Concordância entre IAs não é oráculo.** Uma resposta de IA nunca é saída esperada de caso de validação.
6. Métricas com o denominador sempre escrito e com intervalo de confiança ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.4).

*Etapa K+ (2026-12-10).* Regras que o compilador já aplica ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3):

- **Escopo.** O caso de validação declara um `escopo`: abrangência pontual, regional ou abrangente; grandezas; fluido; composição; estado físico; hipóteses; condições experimentais; versão do modelo; relação com o ajuste; condições de uso do app. O estado compilado mostra a VC com esse escopo e com a cobertura demonstrada (pontos testados e regiões de interpolação declarada; a “faixa dos pontos executados” da K+ saiu na complementação, ver abaixo).
- **Critérios de VC.** VC2 exige caso aprovado com dados independentes do ajuste, e VC3, também nas condições de uso do app.

*Complementação final da K+ (2026-12-13; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5):*

- **Classes de comparação (harmonização com o [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1.3).** Matemática: verificação matemática. Implementação: verificação computacional. Dados e modelo: verificação cruzada. Experimento e campo: validação científica empírica, a única que sobe a VC (regra 3). Concordância entre modelos, sozinha, não promove nenhum nível. Revisor não é comparação de caso CV: a revisão fica nos registros de revisão (§4.6). A divergência que a versão 2.3 deixava para o Júlio foi resolvida assim.
- **Domínios e cobertura.** Domínio de validade declarado (campo `dominio` da entrada), investigado (`dominio_investigado` do caso), verificado e validado ficam separados. A cobertura demonstrada sai só dos pontos testados; uma região entre pontos só conta com espaçamento máximo declarado e justificado (`cobertura.espacamento_maximo`), entre pontos vizinhos testados, e extrapolação nunca conta. O compilador calcula a abrangência (nenhuma, pontual, regional, abrangente) e recusa a declarada que passe dela. “Abrangente” passou a ser representável, quando a cobertura contém todo o domínio declarado; nenhum registro tem essa classificação.
- **Procedência da evidência.** A evidência liga a função que rodou ao arquivo em que o motor JavaScript diz que ela foi definida e ao marcador BCCT da declaração dela; trocar só o caminho declarado do executor não produz evidência (X1).
- **Identidade das grandezas.** Portas de executor, eixos de domínio e escopo usam a identidade da grandeza (GRZ, `e_um`, unidades aceitas, reservadas e proibidas), não só a dimensão.

---

## 8. Integração da IA com a BCCT

| Passo | Quem faz | Como |
|---|---|---|
| 1. Escolher o conhecimento | **O app**, não a IA | A partir das hipóteses em debate, o motor seleciona as regras ligadas e as entradas que elas citam |
| 2. Montar o contexto | O app | Resumos compactos: ID, título, enunciado, valor, domínio, natureza, confiança. Limite de tamanho por pedido |
| 3. Instruir | Função em `netlify/ia/` | Citar o ID entre colchetes ao afirmar número ou regra; marcar como “fora da base” o que não vier do contexto; nunca recomendar ação insegura |
| 4. Conferir a resposta | O app | Extrai os IDs citados; confere que existem e que estavam no contexto; marca número sem ID |
| 5. Aprender com as faltas | Curadoria | Temas “fora da base” (sem dado pessoal) viram candidatos a lacuna ou a nó da taxonomia ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §13) |
| 6. Avaliar | CI separado, com custo | Conjunto fixo de perguntas e casos (PQ-28; [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §6) |

Quando a IA discordar da base, a tela continua mostrando a conclusão do motor, e a discordância aparece como tal. A IA nunca altera o registro.

Funciona sem internet? A escolha e o contexto, sim; a resposta da IA, não. Sem rede, o app mostra as entradas selecionadas no passo 1, que já são uma explicação com fonte.

### 8.1 Verificação científica das respostas da IA (ARQ-08)

Conferir que os IDs citados existem (passo 4 da tabela acima) é necessário, mas não basta: a IA pode citar um ID real para sustentar uma afirmação que ele não sustenta. A revisão 2 propõe mudar o **papel** da IA e verificar o que sobra.

**Papel.** O motor calcula, conclui e escolhe as entradas. A IA **redige** a explicação a partir do que recebeu e responde a perguntas abertas do técnico. Números, conclusões de diagnóstico e avisos de segurança vêm do motor, não da IA.

**Verificações sobre a resposta**, em ordem:

| # | Verificação | Como | Se falhar |
|---|---|---|---|
| 1 | Formato | A IA devolve afirmações estruturadas (texto, IDs citados, números com unidade) além do texto corrido | Resposta recusada e refeita uma vez; depois, só as entradas do passo 1 |
| 2 | Existência e contexto | Cada ID existe e estava no contexto enviado | Afirmação marcada “fonte inválida” |
| 3 | Número | Todo número com unidade é recalculado ou procurado no contexto; deve coincidir dentro da tolerância | Número marcado “não verificado” |
| 4 | Unidade e dimensão | A unidade é compatível com a grandeza citada | Marcado “unidade incompatível” |
| 5 | Domínio | A entrada citada vale nas condições do caso (fluido, expansão, faixa) | Marcado “fora do domínio da fonte” |
| 6 | Contradição com o motor | A causa ou ação afirmada não contraria hipóteses descartadas nem a ordem de segurança | A tela mostra a conclusão do motor e a discordância |
| 7 | Segurança | Nenhuma ação contraria uma entrada de classe S | Trecho bloqueado; aviso da entrada S no lugar |

**O que continua sem verificação.** Se a fonte citada *sustenta* a afirmação em linguagem natural (implicação textual) não é verificável por regra com segurança. Esse texto aparece marcado como **não verificado**, e o Observatório acompanha a fração de afirmações que chegam a esse estado, sempre com o denominador. Pedir a outra IA para julgar a implicação pode servir de **triagem**, nunca de validação (diretriz §7).

---

## 9. Busca e recuperação offline

| Aspecto | Proposta |
|---|---|
| Índice | Invertido, gerado no build, um por pacote |
| Normalização | Minúsculas, sem acentos (“pressão” = “pressao”), plural simples, siglas expandidas |
| Sinônimos | Dicionário próprio de termos técnicos e regionais: “gás” → fluido refrigerante; “manifold” → conjunto manométrico ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), TX-48.6) |
| Ordenação | Título acima do corpo; entradas com revisão mais alta primeiro; nó principal acima de secundário |
| Onde roda | Em Worker quando o índice passar de um limite a medir (ponto de partida: 200 kB); na thread principal abaixo disso |
| Busca semântica | Não nesta arquitetura. Pode ser estudada depois (TX-47.6), sem ser requisito |

---

## 10. Versionamento científico

| O que tem versão | Regra |
|---|---|
| Registro inteiro | `MAIOR.MENOR.CORREÇÃO`, com as regras do BCCT-05, §6. A versão aparece no “Sobre” do app |
| Cada entrada | Número inteiro; o `historico` diz o que mudou, quando, por quem e por qual decisão |
| Cada pacote | Versão própria + hash; o manifesto lista os pacotes e as versões |
| Esquemas | Versão do esquema em cada arquivo; o compilador migra ou recusa |
| Compatibilidade | Cada pacote declara a versão mínima do runtime (`motor_minimo`), como o app já faz com `apkMinimo` nas atualizações |
| Fontes | Edição usada registrada; norma substituída gera alerta no Observatório |

Um resultado salvo no histórico do técnico guarda a versão do registro que o produziu. Assim dá para saber, depois, se uma correção mudaria aquele diagnóstico.

### 10.1 Reprodutibilidade (ARQ-09)

Cada resultado salvo (cálculo, diagnóstico, carga térmica) guarda um **registro de reprodução**:

| Campo | Exemplo |
|---|---|
| Versão do app e commit do build | `0.1.N`, hash do commit |
| Versão do registro e hash de cada pacote usado | `registro 1.4.0`; `nucleo-sha256:…` |
| Versão do motor e do conjunto de regras | `motor 1`; `regras/diagnostico 7` |
| Entradas brutas | Leituras com unidade, instrumento, instante; escolhas do técnico |
| Traço do motor | IDs das entradas, regras e relações usadas (§7.2.1) |
| Saída | Valores, hipóteses e estados |

Regras:

1. **Onde se reproduz.** No ambiente de build, a partir do Git (o commit e as versões do registro), e não no aparelho, que não guarda versões antigas dos pacotes.
2. **Reproduzir dentro de tolerância.** Operações básicas de ponto flutuante são determinísticas (IEEE 754), mas `Math.exp`, `Math.log` e `Math.pow` são aproximadas pela implementação de cada motor JavaScript ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), TX-03.12). A reprodução é declarada igual dentro de uma tolerância registrada, não bit a bit.
3. **Reavaliação.** O mesmo registro permite rodar entradas antigas com regras novas e listar os resultados que uma correção mudaria. Isso responde “essa correção teria mudado aquele diagnóstico?” sem mexer no histórico do técnico.
4. **A IA não é reproduzível.** A resposta da IA é guardada como texto, com o modelo usado e os IDs do contexto, e declarada não reproduzível.
5. Tamanho: o registro de reprodução é pequeno (entradas e IDs, sem os pacotes). **Estimativa a medir.**
6. Privacidade: o registro segue as regras da base de campo (§7.6) e da LGPD.

---

## 11. Registros modulares, índices e atualização

### 11.1 Registros modulares

Cada disciplina é uma pasta (`bcct/disciplinas/TX-nn/`). Uma frente de pesquisa trabalha numa pasta sem tocar nas outras, e um pacote enciclopédico corresponde a uma ou mais pastas.

### 11.2 Índices gerados

O compilador gera, a cada build:

- índice por nó da taxonomia, por tipo, por fonte, por funcionalidade e por situação;
- os relatórios do Observatório ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.3);
- as tabelas que hoje são escritas à mão (inventário do BCCT-02, índice do BCCT-04), quando o Júlio aprovar essa troca (etapa D do BCCT-05).

Ninguém edita um índice gerado.

### 11.3 Atualização independente

| Tipo de pacote | Pode atualizar sem nova versão do app? | Regra |
|---|---|---|
| Texto enciclopédico (conceitos, explicações, referências) | Sim | Manifesto remoto com versão e hash, consultado quando houver internet |
| Propriedades usadas só para consulta | Sim | idem, com validação no CI antes de publicar |
| Qualquer coisa que **mude um cálculo, uma faixa, um limite ou uma regra de diagnóstico** | **Não** | Vai no núcleo, junto com o código, pela regra de ouro e com teste. Atualização pelo canal normal do app |

Essa separação impede que uma atualização de “texto” mude, sem aprovação, o que o app calcula.

### 11.4 Descoberta de aplicações (ARQ-10)

Duas vias, as duas só **registram** oportunidades; nenhuma implementa nada.

1. **Registro manual `OPO`.** Toda investigação do Programa B e toda pergunta do Programa A terminam com a pergunta “isto abre alguma aplicação?”. A resposta vira uma entrada `OPO` com os 11 campos da diretriz ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15).
2. **Busca automática no build.** O compilador cruza as grandezas que o técnico já mede (relação `mede`, instrumentos de TX-28.2) com as `EQ` e os `MOD` do registro. Todo modelo cujas entradas são todas mensuráveis em campo, e cujo resultado nenhuma funcionalidade usa, aparece no Observatório como **candidato**. Exemplo esperado: com pressões, temperaturas e o polinômio do compressor, a vazão de refrigerante e a capacidade viram calculáveis (sensor virtual, TX-28.4).

O Observatório lista as `OPO` pelos estados do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15.3 (registrada, analisada, priorizada, descartada, em desenvolvimento, entregue) e por benefício para o técnico. Só a aprovação do Júlio transforma uma `OPO` em trabalho de desenvolvimento, e só nas etapas que ele liberar.

---

## 12. Pacotes offline e carga sob demanda

| Pacote | Conteúdo | Como chega | Onde fica |
|---|---|---|---|
| **Núcleo** | O que os cálculos e o diagnóstico precisam: regras, constantes, tabelas de saturação, entradas citadas pelas telas | Dentro do app, carregado sob demanda pela tela que o usa (`import()` dinâmico) | Bundle de rota, fora do principal |
| **Fluidos extras** | Tabelas de propriedades por fluido | Download quando o usuário escolhe o fluido | Cache Storage |
| **Enciclopédia por área** | Conceitos, equações e textos de uma ou mais disciplinas | Download pelo usuário | Cache Storage + índice em IndexedDB |
| **Experiência de campo** | Casos do próprio técnico | Gerados no aparelho | IndexedDB |

Regras:

1. Pacotes opcionais ficam **fora do precache** do PWA (ajuste em `globIgnores` do `vite.config.ts`, quando a etapa chegar).
2. O carregador confere o hash antes de usar um pacote.
3. Sem rede, o app funciona com o núcleo e com os pacotes já baixados; uma tela que precise de pacote ausente diz qual é e quanto pesa.
4. O usuário vê o espaço ocupado e pode remover pacotes (tela futura).
5. Os dados JSON que hoje são importados de forma estática podem migrar para o núcleo sob demanda, um de cada vez, com medição antes e depois. Isso é otimização opcional, não requisito desta etapa.

### 12.1 Integridade, autenticidade e compatibilidade dos pacotes (ARQ-07)

| Proteção | Contra o quê | Como | Fase |
|---|---|---|---|
| Hash SHA-256 por pacote no manifesto | Corrupção no download ou no armazenamento | O carregador recalcula e recusa se não bater | 1 (com o runtime, etapa M) |
| Versão do esquema, do conteúdo e do runtime mínimo | Pacote novo em app velho, ou o contrário | `esquema`, `versao` e `motor_minimo` no manifesto; o carregador recusa o que não sabe ler | 1 |
| Recusa de regressão de versão | Servidor ou espelho servindo um pacote mais antigo | O carregador não troca um pacote por versão menor, salvo pedido explícito | 1 |
| Troca atômica | Pacote pela metade quando a rede cai | O novo só substitui o antigo depois de verificado | 1 |
| **Assinatura digital** do manifesto | Pacote adulterado num servidor ou espelho | Chave privada fora do repositório; chave pública dentro do app; verificação com WebCrypto (ECDSA P-256 ou Ed25519, conforme o suporte confirmado no WebView das versões mínimas do app) | 2: quando existir atualização remota de pacotes (seção 11.3) |

**Por que assinatura só na fase 2.** Pacotes que vão dentro do app herdam a autenticidade da assinatura do próprio APK. A assinatura de pacote só acrescenta proteção quando o pacote chega por fora do APK.

**Achado no código existente.** O app já tem atualização remota do próprio código web (`src/atualizacao/`, com `@capgo/capacitor-updater`). O `versao.json` traz o SHA-256 do pacote, mas o `versao.json` e o pacote vêm da mesma origem, e há várias origens possíveis (o site, um ramo do GitHub e uma prévia de deploy). Isso protege contra corrupção, não contra um pacote adulterado numa dessas origens. Como esse canal atualiza também os cálculos, o risco não é só da BCCT. **Nenhuma mudança foi feita.** Registrado para decisão do Júlio no [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §4. Se o atualizador oferece assinatura ou criptografia de pacote, isso está **a confirmar** na documentação dele.

**Decisão de 2026-12-09 (P-02).** O estudo da autenticação criptográfica das atualizações remotas está aprovado e ainda não começou. Toda distribuição remota de pacotes científicos terá mecanismos de autenticidade e de integridade (assinatura do manifesto e hash de cada pacote); pacote que chega por fora do APK sem assinatura válida é recusado. O canal atual de atualização do app não foi alterado.

---

## 13. Orçamento de desempenho

Referência: **Samsung Galaxy S25 Ultra**, com tela de até 120 Hz (processador e memória a confirmar na especificação do fabricante; na versão 1 vieram de conhecimento geral, sem consulta). A 120 Hz, cada quadro tem **8,33 ms** (1000 ms ÷ 120). O app também precisa rodar bem em aparelhos mais simples, que serão o limite real. *(P-05, 2026-12-09: o S25 Ultra continua como referência de alto desempenho; o aparelho intermediário de referência será definido depois.)*

| Regra | Limite proposto |
|---|---|
| Crescimento do bundle principal por causa da BCCT | **Zero.** Conhecimento entra por `import()` dinâmico ou por pacote |
| Tarefa da BCCT na thread principal | Nenhuma acima de 50 ms (limite de “tarefa longa”); alvo abaixo de 8 ms em telas com animação |
| Leitura de pacote e montagem de índice | Em Worker quando o pacote passar do limite medido (seção 9) |
| Busca | Resposta em até 50 ms no S25 Ultra para um índice de 10 mil entradas (meta a medir) |
| Motor de inferência | Uma rodada de diagnóstico em até 16 ms na thread principal; se passar, vai para Worker |
| Simulador | Nenhum acesso à BCCT dentro do laço de quadro; constantes lidas uma vez na abertura |
| Memória | Pacotes descarregados quando a tela fecha, exceto o núcleo |
| Inicialização *(revisão 2)* | Nenhum pacote da BCCT carregado na abertura do app; nenhum trabalho da BCCT antes da primeira tela |
| Bateria *(revisão 2)* | Nenhum trabalho da BCCT em segundo plano; Workers só enquanto a tela precisa; a consulta a manifestos remotos aproveita a verificação de atualização que o app já faz, sem criar outra periódica |
| Incerteza *(revisão 2)* | Primeira ordem dentro do orçamento da rodada de diagnóstico; Monte Carlo no build nesta fase; sob demanda no aparelho só com justificativa técnica e custo medido (§7.7, regra 5) |
| Falhas simultâneas *(revisão 2)* | Cardinalidade k = 2 no piloto, como limite computacional; k maior pelo caminho do §7.8, dentro do orçamento medido. Ordem de grandeza **estimada**: algumas centenas de candidatos, cada um comparado com dezenas de evidências, dentro dos 16 ms da rodada. A medir na etapa N |

Como medir: o projeto já tem `tools/medir-simulador/` (Chromium com limitação de CPU). A etapa de runtime deve criar uma medição equivalente para carga de pacote, busca e inferência, e repetir a medição no S25 Ultra real antes de qualquer mudança visível ao usuário.

**Medido × estimado.** Os únicos números medidos deste documento estão na seção 2 (build de produção de 2026-12-09, versão 1). A revisão 2 não fez medição nova. Todo o resto desta seção é **meta** (o limite proposto) ou **estimativa** (conta para dimensionar), e cada um está escrito como tal. Para aparelhos mais simples, a referência continua sendo a medição com CPU limitada (`tools/medir-simulador/`); o aparelho intermediário de referência será definido pelo Júlio (D-27, P-05).

Estimativa de tamanho, para dimensionar (não é medição): uma entrada de conceito com cerca de 2 a 4 kB de YAML vira 1,5 a 3 kB de JSON e cerca de 1 kB comprimida. Dez mil entradas dariam de 15 a 30 MB sem compressão. Por isso a enciclopédia **precisa** ser dividida em pacotes por área.

---

## 14. Simplicidade: o que não fazer

| Não fazer | Por quê | No lugar |
|---|---|---|
| Banco de grafos, RDF ou SPARQL em execução | Nenhuma consulta do app precisa disso; peso e complexidade | Listas de adjacência e índices gerados no build (seção 4.4) |
| Servidor obrigatório para consultar a base | O app é de campo e precisa funcionar sem rede | Pacotes offline |
| Avaliar fórmula em texto no aparelho | Risco de erro e de segurança; difícil de testar | Funções TypeScript ligadas por ID (seção 5.3) |
| Um arquivo gigante de registro | Conflitos e diferenças ilegíveis no Git | Um arquivo por entrada |
| Formato binário para tudo | Ilegível e desnecessário para texto | Binário só em tabelas grandes de propriedades |
| Microsserviços, ORM, banco remoto | Não há problema que eles resolvam aqui | YAML + JSON Schema + um compilador |
| Generalizar antes de ter casos | Abstrações erradas | Piloto com cerca de 10 entradas (seção 16) |
| Migrar o diagnóstico de uma vez | Risco de mudar resultados sem perceber | Modo sombra (seção 7.2.6) |
| Um motor ou uma dependência por abordagem de raciocínio *(revisão 2)* | As 21 abordagens se sobrepõem; muitos motores divergiriam entre si, como já divergem dois hoje (ACH-02) | Núcleo comum + módulos com pré-condição (seção 7.2) |
| Mostrar probabilidade sem calibração | O técnico leria confiança que não existe | Rótulos de saída (seção 7.2.5) |
| Lógica difusa para a zona limítrofe | Funções de pertinência sem fonte | Incerteza de medição (seção 7.7) |
| Monte Carlo no aparelho | Custo de processamento e de bateria sem ganho no campo | Primeira ordem no aparelho; Monte Carlo no build |
| Assinatura de pacotes antes de haver atualização remota de pacotes | Infraestrutura de chaves sem nada a proteger | Fase 2 (seção 12.1) |

Dependências novas, quando a implementação chegar, devem ser só de build (por exemplo um validador de JSON Schema e um leitor de YAML em `devDependencies`). O runtime em `src/bcct/` não deve trazer biblioteca pesada.

---

## 15. Compatibilidade com o Ecossistema de Adegas

A diretriz mantém a implementação das adegas **pausada** e o plano do [PR #92](https://github.com/juliofernandesfreitas/refrigeracao/pull/92) **intacto** (§10). Esta arquitetura foi desenhada para receber esse plano quando ele for retomado:

| No plano das adegas | Nesta arquitetura |
|---|---|
| Pasta `src/core/adega/conhecimento/` com espelho próprio das fontes | Passa a **consumir** as entradas e fontes da BCCT (pacote do núcleo ou de área), em vez de manter um espelho separado |
| Motor de adega com estados suspeita, provável, confirmada e descartada | Vira uma **instância do motor universal** (seção 7.2), com o conjunto `regras/adega/`. Os quatro estados são os mesmos do motor universal |
| Conhecimento sobre vinho, microclima e acústica | Entradas em `TX-40.1`, `TX-33.8`, `TX-16` e `TX-18`, pesquisadas pelo Programa B (PB-058, PB-060) |

**Condição para retomar** (diretriz §10): existirem o núcleo da arquitetura (etapas J, K e M da seção 16) e o motor universal de inferência (etapa N). A pesquisa enciclopédica não precisa estar concluída.

Nenhuma linha do plano do PR #92 foi alterada por este documento.

---

## 16. Etapas

As etapas A a I do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), §9, continuam, com dois ajustes: a etapa B grava as fontes em `bcct/fontes/` e a etapa C cria os itens em `bcct/itens/`, um arquivo por item. As etapas novas:

| Etapa | O que | Toca o app? | Depende de |
|---|---|---|---|
| **J** | Esquemas JSON dos tipos de entrada e das relações; pasta `bcct/` | Não | Decisões da seção 17 |
| **K** | **Piloto**: cerca de 10 entradas reais (uma equação, um conceito, um modelo, uma propriedade, duas grandezas, uma constante, uma regra de diagnóstico, um caso, as fontes), o compilador e os testes de conformidade | Só ferramentas e testes | J |
| **L** | Taxonomia no registro (`bcct/taxonomia/`) e relatórios do Observatório gerados (fase 2 do [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)) | Não | K |
| **M** | Runtime: carregador de pacotes, verificação de hash, índices, busca em Worker, com medição de desempenho; sem tela nova | Sim (código novo isolado) | K |
| **N** | Motor universal de inferência em modo sombra, comparado com o `diagnostico.ts` no banco sintético. **Teste de regressão, não validação** (§7.2.6) | Sim (código novo isolado) | K, banco sintético do BCCT-08 |
| **O** | IA com recuperação por ID e verificação de citação (refina a etapa H) | Sim | M, N |
| **P** | Base de experiência de campo (refina a etapa I) | Sim | M |
| **Q** | Enciclopédia ao usuário ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §12) | Sim | L, M e decisão do Júlio |
| **R** *(revisão 2)* | Arranjo de validação independente: oráculos congelados, conjunto reservado, graus de independência, métricas com denominador (§7.9) | Só testes e ferramentas | K; casos experimentais e de campo |
| **S** *(revisão 2)* | Registro de reprodução nos resultados salvos e reavaliação no build (§10.1) | Sim | M, N |
| — | Retomada do Ecossistema de Adegas | Sim | J, K, M, N |

**Autorização de 2026-12-09.** A Fase 1 do [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3, foi autorizada na ordem J, K, L, R, uma etapa por vez, com os resultados de cada uma apresentados antes da seguinte. A etapa **J** foi executada em 2026-12-09 (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §2; guia do registro em [`bcct/README.md`](../../bcct/README.md)). A etapa **K** foi executada em 2026-12-10 (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §3), e a consolidação **K+**, pedida pelo Júlio depois de uma auditoria externa da K, no mesmo dia (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4), com a complementação final autorizada pelo Júlio antes da L e executada em 2026-12-13 (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5). A etapa **L** foi executada em 2026-12-17, depois da aprovação da direção arquitetural pelo Júlio, junto com as correções da auditoria final da K+ (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6; taxonomia em `bcct/taxonomia/`, gerada do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md); Observatório em [`docs/bcct/observatorio/`](observatorio/resumo.md)). R ainda não começou. As demais etapas (M, N, O, P, Q, S) continuam sem aprovação, e as que tocam cálculo seguem a regra de ouro.

---

## 17. Decisões para o Júlio e o ChatGPT

| # | Decisão | Proposta | Decisão do Júlio (2026-12-09) |
|---|---|---|---|
| D-01 | Aceitar a taxonomia em dois eixos (ciência `TX` × aplicação) | Sim | — |
| D-02 | Aceitar a escala de cobertura C0–C6, sem percentuais | Sim | — |
| D-03 | Pasta `bcct/` na raiz para dados; `docs/bcct/` para governança | Sim | Sem decisão específica; a etapa J, autorizada ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3), usa esta proposta |
| D-04 | YAML com um arquivo por entrada, validado por JSON Schema | Sim | Sem decisão específica; a etapa J, autorizada ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3), usa esta proposta |
| D-05 | Novos tipos com quatro dígitos (`EQ-0001`); fontes com chave mnemônica | Sim | Sem decisão específica; a etapa J, autorizada ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3), usa esta proposta |
| D-06 | Grafo só no build; nenhum banco de grafos | Sim | — |
| D-07 | Motor universal de inferência, migrado em modo sombra | Sim, como etapa futura | — |
| D-08 | Pacotes de texto atualizáveis sem nova versão do app; nada que mude cálculo | Sim | — |
| D-09 | Escopo do piloto (etapa K) | As cerca de 10 entradas da seção 16 | — |
| D-10 | Enciclopédia: seção dentro do app ou aplicativo separado | A decidir | Dentro do próprio app (P-04) |
| D-11 | Licença do conteúdo da própria BCCT | A decidir | Direitos sobre o conteúdo original da BCCT preservados; licenças das fontes externas respeitadas (P-04) |
| D-12 | Uso de valores calculados no REFPROP como fixture publicada no repositório | Conferir os termos da licença antes | Nenhum dado derivado do REFPROP publicado antes da conferência das condições de licença (P-04) |
| D-13 | Proporção de tempo entre Programa A e Programa B em cada ciclo | A decidir pelo Júlio | — |
| D-14 | Ordem dos ciclos B1 a B4 do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4 | Revista na versão 2 do BCCT-11 pelas prioridades da segunda diretriz | Aprovada (P-06) |
| D-15 | IDs com largura mínima, identidade pelo valor numérico, colisão resolvida no CI (ARQ-01, §4.2) | Sim | Aprovada (P-03) |
| D-16 | Relação causal como entrada `CAU`, com evidência a favor e contra (ARQ-02, §4.5) | Sim | Aprovada (P-03) |
| D-17 | Seis eixos de estado; verificação separada de validação; autorização por classe S, C e I; estado legado AL (ARQ-03, §4.6) | Sim | Aprovada (P-03), com os ajustes do §4.6 (legado com pendências; acúmulo documental sem depender de A1) |
| D-18 | Incerteza: primeira ordem no aparelho, Monte Carlo no build, resultado inconclusivo (ARQ-04, §7.7) | Sim | Aprovada com ajuste: Monte Carlo no build nesta fase, arquitetura preparada para execução sob demanda (§7.7, regra 5) |
| D-19 | Cardinalidade inicial k = 2 para falhas simultâneas (ARQ-05, §7.8) | Sim, revisável com dados | Aprovada como limite computacional do piloto, não científico (P-09); caminho para k > 2 no §7.8 |
| D-20 | Arranjo de validação independente com conjunto reservado (ARQ-06, §7.9; etapa R) | Sim | Aprovada (P-03) |
| D-21 | Assinatura de pacotes só na fase 2; decidir sobre o canal de atualização atual do app (ARQ-07, §12.1) | Fase 2 sim; canal atual: a decidir | Aprovada (P-03). Estudo da autenticação criptográfica das atualizações remotas aprovado (P-02); distribuição remota de pacotes científicos sempre com autenticidade e integridade (§12.1) |
| D-22 | IA redige, motor calcula; verificação em sete passos (ARQ-08, §8.1) | Sim | Aprovada (P-03) |
| D-23 | Registro de reprodução em cada resultado salvo (ARQ-09, §10.1; etapa S) | Sim | Aprovada (P-03) |
| D-24 | Registro `OPO` e busca de candidatos no build (ARQ-10, §11.4) | Sim | Aprovada (P-03) |
| D-25 | Núcleo do motor com as abordagens marcadas “núcleo” na seção 7.2.4; as outras como módulos futuros | Sim | Aprovada (P-03) |
| D-26 | Não adotar lógica difusa no núcleo | Sim, reavaliável | Aprovada: fora do núcleo inicial, com implementação futura possível (P-10) |
| D-27 | Aparelho de entrada que serve de piso para o orçamento de desempenho | A decidir pelo Júlio | S25 Ultra como referência de alto desempenho; aparelho intermediário de referência a definir (P-05) |

“—”: sem decisão específica na mensagem de 2026-12-09. Nessa mensagem o Júlio aprovou a direção geral da BCCT e da arquitetura ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7); D-13 (proporção entre os Programas A e B) continua a decidir.

---

## 18. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: camadas de autoria a consumo; tipos de entrada e relações; grafo só no build; pastas e formatos; registro de equações; propriedades; motores; IA; busca; versões; pacotes; orçamento de desempenho; compatibilidade com as adegas; etapas J a Q; decisões |
| 2 | 2026-12-09 | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4). Respostas ARQ-01 a ARQ-10 (seção 0.1). **§4.2** reescrita: largura mínima, identidade numérica, colisão no CI; texto anterior: “Os novos tipos usam quatro dígitos (`EQ-0001`), para comportar milhares de entradas sem mudar de formato. Os itens de aplicação mantêm três dígitos.” **Tipos novos** `CAU` (§4.5) e `OPO` (§11.4); relação nova `verifica`; `valida` redefinida como validação contra a realidade. **§4.6** estados e autorização. **§7.2** reescrita: núcleo e módulos, rodada, avaliação das 21 abordagens, rótulos de saída; o passo 4 do modo sombra dizia “Só depois de concordância completa, e com a aprovação do Júlio, a tela passa a usar o motor novo”, e agora o modo sombra é declarado teste de regressão, com a validade avaliada à parte (§7.2.6, §7.9). **§7.7 a §7.9, §8.1, §10.1, §11.4, §12.1** novas. **§13**: especificação do S25 Ultra marcada a confirmar (vinha de conhecimento geral); metas de inicialização, bateria, incerteza e falhas simultâneas; separação entre medido e estimado. **§14** novas linhas; **§16** etapas R e S; **§17** decisões D-15 a D-27. Exemplo `EQ-0001`: nó secundário TX-11.12 acrescentado. Nada foi implementado |
| 2.1 | 2026-12-09 | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): decisões e ajustes pontuais, sem reformulação geral. **§7.7 regra 2** reescrita; texto anterior: “**Correlações não são esquecidas.** SA e SR usam a mesma leitura de pressão e a mesma tabela; tratá-las como independentes subestima ou superestima a incerteza da evidência combinada. O núcleo guarda de que leituras cada grandeza depende (§7.2.1).” **§7.7** linha Simulação (era “Sensibilidade local no aparelho; Monte Carlo e sensibilidade global **no build**”) e regra 5 nova. **§7.8**: “Proposta inicial: k = 2, revisável” passou a limite computacional do piloto; caminho para k > 2. **§4.6**: classe C com P-07; legado com pendências; acúmulo documental independente de A1. **§4.5 e §5.5**: notas de que os exemplos são trechos. **§5.2**: formato dos campos de estado. **§11.4**: estados das `OPO` alinhados ao BCCT-11, §15.3; texto anterior: “(registrada, analisada, priorizada, proposta ao Júlio, aprovada para desenvolvimento, arquivada)”. **§12.1**: decisão P-02. **§13**: P-05; linha Incerteza (era “Primeira ordem dentro do orçamento da rodada de diagnóstico; Monte Carlo só no build (§7.7)”) e linha Falhas simultâneas. **§16**: autorização da Fase 1 e etapa J executada; texto anterior: “Nenhuma etapa foi iniciada, inclusive R e S. Cada uma precisa de aprovação, e as que tocam cálculo seguem a regra de ouro. A ordem proposta para a próxima etapa está no BCCT-13, §6.” **§17**: coluna com as decisões do Júlio. **§5.1**, no desenho das pastas: `bcct/` deixou de ser “(proposto)”; taxonomia “TX-01.yaml … TX-50.yaml (nós e capítulos)” passou a TX-58, um arquivo por disciplina; governança “BCCT-00 a BCCT-12” passou a BCCT-14. Cabeçalho: situação e código alterado |
| 2.2 | 2026-12-10 | Etapa K executada. Nota na §4.5 (o `CAU-0001` real é outra relação; o exemplo segue ilustrativo) e na §5.3 (entrada real `EQ-0001`, compilador e executores). §16: “K, L e R ainda não começaram” passou a “A etapa K foi executada em 2026-12-10 … L e R ainda não começaram”. Cabeçalho atualizado |
| 2.3 | 2026-12-10 | Etapa K+ (consolidação e robustez; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4). Notas novas, sem mudar o texto anterior: §4.6 (como o compilador aplica validação, execução e dependência de autorização), §5.3 (o `usado_por TER-002` do exemplo associa interpolação a modelo; identificadores, tipos de tolerância e classes de exceção dos casos), §5.4 (`testado_por` é rastreabilidade; evidência estruturada), §7.9 (escopo da validação, critérios de VC2 e VC3, divergência com o BCCT-10 §1.3). §16: “A etapa K foi executada em 2026-12-10 (relatório no BCCT-14, §3). L e R ainda não começaram.” passou a citar também a K+. Cabeçalho atualizado |
| 2.4 | 2026-12-13 | Complementação final da K+ ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §5). §5.4: nota nova sobre o conteúdo da evidência e o marcador da declaração (o texto da K+ ficou como estava). §7.9: linha **Matemática** na tabela dos graus de independência; notas novas sobre classes de comparação, domínios e cobertura, procedência da evidência e identidade das grandezas. §16: “e a consolidação K+ … no mesmo dia (relatório no BCCT-14, §4). L e R ainda não começaram.” passou a citar também a complementação final (§5). Na nota da K+ da §7.9, o item “Escopo” terminava em “O estado compilado mostra a VC com esse escopo e com a faixa dos pontos executados.”; os itens “Abrangência” (“‘Abrangente’ ainda é recusado: as entradas não têm domínio estruturado contra o qual conferir a cobertura.”) e “Divergência para o Júlio” (“A regra 3 desta seção não aceita VC2 só por ‘outra formulação’, que o BCCT-10, §1.3, cita. A divergência ficou registrada para decisão do Júlio.”) foram substituídos pela nota da complementação. §16 e cabeçalho atualizados. Nenhuma regra da §7.9 mudou |
| 2.5 | 2026-12-17 | Etapa L ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §6). §16, parágrafo da autorização: texto anterior “L e R ainda não começaram.” passou a registrar a execução da L e “R ainda não começou.” |
| 2.6 | 2026-12-23 | §4.2: regra 10, o prefixo `RSV` dos cartões do Quadro de Ressalvas (RSV-0073, opção B) |
