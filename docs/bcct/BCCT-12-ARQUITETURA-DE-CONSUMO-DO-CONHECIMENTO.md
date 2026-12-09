# BCCT-12 · Arquitetura de consumo do conhecimento

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1 · 2026-12-09

| Campo | Valor |
|---|---|
| Situação | Proposta para avaliação do Júlio e do ChatGPT. **Nada foi implementado** |
| Origem | [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §6 da diretriz |
| Relação | Amplia o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md). Os princípios, a governança, o ciclo de vida e o protocolo de revisão do BCCT-05 continuam valendo; as pastas e o formato do registro são substituídos pelos daqui (seção 5) |
| Código alterado | Nenhum |

---

## 0. Escopo

O BCCT-05 desenhou como o conhecimento é **registrado e rastreado** (fonte → item → ficha → código → teste). Este documento desenha como ele **cresce sem limite e é consumido** pelo app, pela IA e por uma futura enciclopédia, sem pesar no celular.

A ideia central: **a complexidade fica no build, não no aparelho.** O registro pode ter dezenas de milhares de entradas e relações. O que chega ao celular são pacotes compactos, já validados e indexados, carregados só quando alguma tela precisa deles.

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
| `CV` | Caso de validação | Entrada, saída esperada, fonte e tolerância | Exemplo do ASHRAE para Gosney-Olama |
| `EXP` | Experiência de campo | Caso real anonimizado, com causa confirmada | Atendimento com diagnóstico conferido no reparo |
| `FUN` | Funcionalidade do app | Tela ou função que consome entradas | Diagnóstico; carga térmica |
| `PB`, `FB` | Pesquisa | Investigação e frente do Programa B ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)) | `PB-021` |

Continuam valendo os IDs do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md): os itens de aplicação (`TER-001`, `CTE-009`…), `ACH`, `LAC`, `PQ`, `VAL`, `F-nnn`. Um item de aplicação passa a ser a **ponte** entre uma funcionalidade e as entradas científicas que ela usa: `CTE-009` usa `EQ` de Gosney-Olama, que deriva de conceitos de `TX-12.7`.

As fontes têm **chave mnemônica**, não número: `ASHRAE-R-2022`, `GOSNEY-OLAMA-1975`. A chave diz o que é, e não há risco de confundir com uma entrada.

### 4.2 Regras de ID

1. O ID nasce **quando a entrada é criada**, nunca antes. Não se reservam faixas, e não existem IDs fantasmas.
2. Os novos tipos usam quatro dígitos (`EQ-0001`), para comportar milhares de entradas sem mudar de formato. Os itens de aplicação mantêm três dígitos.
3. Um ID nunca é reaproveitado. Entrada retirada continua no registro com a situação “Retirada”.
4. Entradas duplicadas descobertas depois são fundidas: uma fica, a outra vira apelido.
5. O compilador falha se encontrar ID repetido, ID citado que não existe ou apelido em ciclo.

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
| `valida` | O caso valida a entrada | `validada_por` |
| `implementado_em` | Caminho do código que implementa | gerada pelo marcador `BCCT:` |
| `testado_por` | Teste que cobre a entrada | gerada pelo ID no nome do teste |
| `usado_por` | Funcionalidade ou item de aplicação que usa | `usa` |
| `cita` | Fonte que fundamenta a entrada | `citada_por` |
| `mede` | Instrumento ou método que mede a grandeza | `medida_por` |
| `causa` | Relação causal física (falha → efeito) | `causada_por` |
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

---

## 5. Autoria: pastas e formatos

### 5.1 Pastas

Dados legíveis por máquina numa pasta própria na raiz; documentos de governança onde já estão.

```text
bcct/                              ← dados da base (proposto)
  esquemas/                        ← JSON Schema de cada tipo de entrada
  fontes/                          ← uma fonte por arquivo: ASHRAE-R-2022.yaml
  taxonomia/                       ← TX-01.yaml … TX-50.yaml (nós e capítulos)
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
  validacao/casos/                 ← CV
  campo/                           ← EXP curados e anonimizados
  itens/                           ← os itens de aplicação (TER-001.yaml …)
  funcionalidades/                 ← FUN
docs/bcct/                         ← governança: BCCT-00 a BCCT-12, observatório/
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
- Todo arquivo tem `versao`, `situacao`, `natureza` (as 8 categorias), `revisao` (R0 a R3) e `historico`.

### 5.3 Registro de equações

Exemplo de entrada (valores ilustrativos; fontes a conferir):

```yaml
id: EQ-0001
tipo: equacao
titulo: Equação de Clausius-Clapeyron
versao: 1
situacao: Proposta
no_principal: TX-07.5
nos_secundarios: [TX-11.1, TX-16.2, TX-31.5]
natureza: consolidado            # a forma diferencial; a integrada é modelo aproximado
revisao: R0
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

### 5.4 Ligação com o código

Continua a proposta do BCCT-05 (§4.3), estendida aos tipos novos:

- comentário `// BCCT: <ID>` junto da função ou da constante;
- o ID no nome do teste;
- o compilador gera `implementado_em` e `testado_por` a partir desses marcadores, e falha se um marcador apontar para ID inexistente.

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

### 7.2 Motor universal de inferência

Um único motor de raciocínio sob incerteza, usado pelo diagnóstico, pelo simulador, pela recomendação e, no futuro, pelas adegas.

| Elemento | Proposta |
|---|---|
| Hipóteses | Estados do equipamento (falhas, condições normais), definidos no registro |
| Evidências | Leituras com incerteza (vindas da metrologia, PQ-01), sintomas relatados, resultados de testes |
| Regras (`RIN`) | Dados, não código: para cada par hipótese-evidência, o sentido esperado, a força e as condições de aplicação, com fonte e casos |
| Prioris | Por tipo de equipamento e aplicação; começam uniformes e só mudam com dados de campo (seção 7.6) |
| Saída | Hipóteses ordenadas, estado de cada uma (suspeita, provável, confirmada, descartada) e o próximo teste que mais separa as hipóteses |
| Explicação | Cada conclusão lista as evidências e as regras que pesaram, com os IDs |

Exemplo de regra como dado (ilustrativo):

```yaml
id: RIN-0001
motor: diagnostico
hipotese: falta-de-fluido
evidencias:
  - {grandeza: superaquecimento, sentido: alto, forca: forte}
  - {grandeza: subresfriamento, sentido: baixo, forca: forte}
condicoes: {expansao: [VET, VEE]}
fontes: [{ref: BREUKER-BRAUN-1998, local: "a confirmar"}]
casos: [CV-0101, CV-0102]
equivale_a: "DIA-007, linha 'falta'"      # para a migração em modo sombra
```

**Por que um motor só.** Hoje há dois raciocínios diferentes, o da matriz de falhas e o do simulador, e eles podem dar respostas diferentes (ACH-02). Com regras como dado, o simulador gera os sintomas a partir das mesmas relações que o diagnóstico usa para inferir as causas.

**Migração em modo sombra** (etapa futura, com ficha e aprovação):

1. O motor novo roda **ao lado** do `diagnostico.ts`, sem aparecer na tela.
2. As regras são escritas para reproduzir a matriz atual (`equivale_a`).
3. Um teste compara as duas saídas no banco sintético ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5.2). Diferença é investigada e explicada.
4. Só depois de concordância completa, e com a aprovação do Júlio, a tela passa a usar o motor novo.
5. A calibração (pesos e prioris com dados reais, PQ-05) é um passo posterior e separado.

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

---

## 13. Orçamento de desempenho

Referência: **Samsung Galaxy S25 Ultra** (Snapdragon 8 Elite for Galaxy, 12 GB de RAM, tela até 120 Hz). A 120 Hz, cada quadro tem **8,33 ms**. O app também precisa rodar bem em aparelhos mais simples, que serão o limite real.

| Regra | Limite proposto |
|---|---|
| Crescimento do bundle principal por causa da BCCT | **Zero.** Conhecimento entra por `import()` dinâmico ou por pacote |
| Tarefa da BCCT na thread principal | Nenhuma acima de 50 ms (limite de “tarefa longa”); alvo abaixo de 8 ms em telas com animação |
| Leitura de pacote e montagem de índice | Em Worker quando o pacote passar do limite medido (seção 9) |
| Busca | Resposta em até 50 ms no S25 Ultra para um índice de 10 mil entradas (meta a medir) |
| Motor de inferência | Uma rodada de diagnóstico em até 16 ms na thread principal; se passar, vai para Worker |
| Simulador | Nenhum acesso à BCCT dentro do laço de quadro; constantes lidas uma vez na abertura |
| Memória | Pacotes descarregados quando a tela fecha, exceto o núcleo |

Como medir: o projeto já tem `tools/medir-simulador/` (Chromium com limitação de CPU). A etapa de runtime deve criar uma medição equivalente para carga de pacote, busca e inferência, e repetir a medição no S25 Ultra real antes de qualquer mudança visível ao usuário.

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
| Migrar o diagnóstico de uma vez | Risco de mudar resultados sem perceber | Modo sombra (seção 7.2) |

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
| **N** | Motor universal de inferência em modo sombra, comparado com o `diagnostico.ts` no banco sintético | Sim (código novo isolado) | K, banco sintético do BCCT-08 |
| **O** | IA com recuperação por ID e verificação de citação (refina a etapa H) | Sim | M, N |
| **P** | Base de experiência de campo (refina a etapa I) | Sim | M |
| **Q** | Enciclopédia ao usuário ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §12) | Sim | L, M e decisão do Júlio |
| — | Retomada do Ecossistema de Adegas | Sim | J, K, M, N |

Nenhuma etapa foi iniciada. Cada uma precisa de aprovação, e as que tocam cálculo seguem a regra de ouro.

---

## 17. Decisões para o Júlio e o ChatGPT

| # | Decisão | Proposta |
|---|---|---|
| D-01 | Aceitar a taxonomia em dois eixos (ciência `TX` × aplicação) | Sim |
| D-02 | Aceitar a escala de cobertura C0–C6, sem percentuais | Sim |
| D-03 | Pasta `bcct/` na raiz para dados; `docs/bcct/` para governança | Sim |
| D-04 | YAML com um arquivo por entrada, validado por JSON Schema | Sim |
| D-05 | Novos tipos com quatro dígitos (`EQ-0001`); fontes com chave mnemônica | Sim |
| D-06 | Grafo só no build; nenhum banco de grafos | Sim |
| D-07 | Motor universal de inferência, migrado em modo sombra | Sim, como etapa futura |
| D-08 | Pacotes de texto atualizáveis sem nova versão do app; nada que mude cálculo | Sim |
| D-09 | Escopo do piloto (etapa K) | As cerca de 10 entradas da seção 16 |
| D-10 | Enciclopédia: seção dentro do app ou aplicativo separado | A decidir |
| D-11 | Licença do conteúdo da própria BCCT | A decidir |
| D-12 | Uso de valores calculados no REFPROP como fixture publicada no repositório | Conferir os termos da licença antes |
| D-13 | Proporção de tempo entre Programa A e Programa B em cada ciclo | A decidir pelo Júlio |
| D-14 | Ordem dos ciclos B1 a B4 do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4 | Como proposta |

---

## 18. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: camadas de autoria a consumo; tipos de entrada e relações; grafo só no build; pastas e formatos; registro de equações; propriedades; motores; IA; busca; versões; pacotes; orçamento de desempenho; compatibilidade com as adegas; etapas J a Q; decisões |
