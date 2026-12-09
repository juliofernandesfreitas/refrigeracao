# BCCT-05 · Arquitetura do conhecimento

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · revisado em 2026-12-09

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). Os princípios, o ciclo de vida, a governança e o protocolo de revisão continuam valendo. As pastas e o formato do registro (seções 3.2 e 4) foram substituídos pela proposta do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), que também acrescenta a camada de consumo, os motores, os pacotes offline e as etapas J a Q. Resumo na seção 10. Revisão 2 (segunda diretriz): o ciclo de vida da seção 5 passa a ser lido pelos eixos de estado do [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1, e “Validado” deixa de incluir V3; resumo na seção 11. Histórico no fim.

Como a BCCT se organiza, como o conhecimento entra, é decidido, implementado, validado e revisado, e como o app (incluindo a IA) o consome.

Este documento é uma **proposta**. A implementação das partes que tocam o código (registro legível por máquina, testes de conformidade, citação de ID no código) fica para uma etapa posterior, com a aprovação do Júlio. Nesta etapa nada no código muda.

---

## 1. Princípios

1. **Todo número tem dono.** Toda constante, faixa, tabela ou fórmula usada pelo app tem um ID na BCCT, com fonte, domínio de validade e nível de confiança.
2. **Fonte primária sempre que existir.** Fonte secundária (apostila, transcrição, texto de terceiros) é aceita como ponto de partida, mas o item fica com fundamentação F2 até a fonte primária ser conferida com edição e página.
3. **Separar o conhecimento da decisão e da implementação.** O item de conhecimento diz o que a ciência afirma. A ficha registra o que o Júlio decidiu usar. O código implementa a decisão.
4. **O teste é o contrato.** Um item só é considerado “aplicado” com um teste que o cite. Um item só é considerado “validado” com teste contra referência independente (V3) ou dado de campo (V4).
5. **Dizer o quanto se sabe.** O app e a IA mostram, quando importa, o nível de confiança e a incerteza. Uma heurística de campo não é apresentada como lei física.
6. **Versionar.** Toda mudança de valor tem data, versão, motivo e decisão. A BCCT tem número de versão próprio.
7. **Revisão externa como rotina.** A revisão por outro modelo de IA (ChatGPT) ou por especialista humano é uma etapa registrada, com entrada e saída arquivadas, e nunca substitui a decisão do Júlio.
8. **IA não é fonte, e concordância entre IAs não é validação.** *(Acrescentado na revisão 1.1.)* Revisão feita só por IA chega no máximo ao nível R1 ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.7).
9. **Conhecimento antes da funcionalidade.** *(Acrescentado na revisão 1.1.)* A base cresce também onde o app ainda não tem função (Programa B, [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)), sem alterar o que o app calcula.

---

## 2. Como está hoje

```
 Fontes originais (PDFs, catálogos, apostilas)      FORA do repositório (teoria/originais/)
              │
              ▼
 Blocos de teoria enviados pelo Júlio               (texto no thread)
              │
              ▼
 docs/teoria/fichas/F-nnn.md                         Recebida → Analisada → Aprovada → Aplicada
 docs/teoria/carga-termica/*.md (especificações)
 docs/teoria/pendencias.md, fontes.md, INDEX.md
              │  regra de ouro: aprovação + ficha + teste
              ▼
 src/core/**, src/data/*.json                        constantes com comentário citando a ficha
 docs/teoria/regras-em-uso.md                        lista feita à mão do que o código usa
              │
              ▼
 tests/*.test.ts + tests/fixtures/                   valores de referência
              │
              ▼
 Telas (memória de cálculo)  ·  IA (debate, leitura de visor)   a IA NÃO consulta as fichas
```

### 2.1 Pontos fortes

- A regra de ouro existe e está sendo seguida no código novo (carga térmica, adega).
- Travas T1–T15 tornam explícitas as regras de consistência.
- `regras-em-uso.md` é um inventário confiável do que o código faz.
- Catálogos com campo de conferência (`conferido`, `situacao`).
- Memória de cálculo nas telas: o técnico vê a conta.

### 2.2 Pontos fracos

| Fraqueza | Efeito | Achado |
|---|---|---|
| A ligação entre fonte, ficha, código e teste é feita à mão, por texto | Deriva: INDEX desatualizado, F-007 com situação errada, `fontes.md` com fontes “planejadas” que já estão em uso | ACH-23 |
| Fontes sem edição, página e ano | Não dá para reconferir; [T] sem origem | ACH-26 |
| Conhecimento antigo (anterior às fichas) sem ficha | Diagnóstico, equalização e simulador sem fundamentação registrada | ACH-16, ACH-17 |
| Conhecimento em textos de interface | `ComponentInfoCatalog.ts`, `dicas.ts`, `comoMedir.ts` e as instruções da IA têm números fora da regra de ouro | SIM-004 |
| Nenhum nível de confiança no item | Uma heurística aparece com a mesma autoridade de uma equação do ASHRAE | ACH-17 |
| A IA não consulta a base | Pode contradizer o app | ACH-20 |
| Sem dado de campo | Não há validação do diagnóstico | LAC-02 |

---

## 3. Arquitetura proposta

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ L0  FONTES                docs/bcct/fontes.yaml (metadados) · originais fora │
│                           do repo, com hash para identificar a versão         │
├──────────────────────────────────────────────────────────────────────────────┤
│ L1  ITENS DE CONHECIMENTO docs/bcct/registro.yaml (um registro por ID)       │
│                           + docs/bcct/itens/<DOM>/<ID>.md quando o item      │
│                           precisar de texto longo                            │
├──────────────────────────────────────────────────────────────────────────────┤
│ L2  DECISÕES              docs/teoria/fichas/F-nnn.md (mantém o fluxo atual) │
│                           cada ficha lista os IDs que cria ou altera         │
├──────────────────────────────────────────────────────────────────────────────┤
│ L3  IMPLEMENTAÇÃO         src/core/**, src/data/*.json                       │
│                           comentário `// BCCT: ID` junto da constante;       │
│                           dados JSON com campo `bcct` e `conferido`          │
├──────────────────────────────────────────────────────────────────────────────┤
│ L4  VALIDAÇÃO             tests/** com o ID no nome do teste;                │
│                           tests/fixtures/** com fonte e tolerância           │
│                           + docs/bcct/validacao/ (relatórios, casos de campo)│
├──────────────────────────────────────────────────────────────────────────────┤
│ L5  CONSUMO               telas (memória de cálculo com ID e confiança)      │
│                           IA (recebe trechos da BCCT por ID e cita)          │
└──────────────────────────────────────────────────────────────────────────────┘
   Transversal: regra de ouro (Júlio aprova) · revisão externa registrada ·
                testes de conformidade da BCCT · versão da BCCT
```

### 3.1 Relação com `docs/teoria/`

| Hoje | Na arquitetura proposta |
|---|---|
| `docs/teoria/fichas/` | **Continua** como a camada de decisão (L2). Cada ficha ganha a lista de IDs que cria ou altera |
| `docs/teoria/regras-em-uso.md` | Continua; no futuro pode ser **gerado** a partir de `registro.yaml` (itens com situação “Aplicada” ou “Em uso”) |
| `docs/teoria/fontes.md` | Migra para `docs/bcct/fontes.yaml`, com mais campos (seção 4); o `.md` pode virar uma tabela gerada |
| `docs/teoria/pendencias.md` | Continua; cada pendência ganha um `LAC-nn` ou um `PQ-nn` |
| `docs/teoria/INDEX.md` | É substituído pelo [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) (ou gerado) |
| `docs/teoria/carga-termica/*.md` | Continua como especificação longa; os itens apontam para as seções |

### 3.2 Estrutura de pastas proposta

```
docs/bcct/
  BCCT-01-AUDITORIA-CIENTIFICA.md        ← auditoria (refeita a cada ciclo)
  BCCT-02-INVENTARIO-DE-CONHECIMENTO.md  ← pode ser gerado do registro
  BCCT-03-MAPA-DE-LACUNAS.md
  BCCT-04-INDICE-MESTRE-CIENTIFICO.md    ← pode ser gerado do registro
  BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md
  BCCT-06-PADRAO-DE-DOCUMENTACAO.md
  BCCT-07-PLANO-DE-PESQUISA.md
  BCCT-08-MATRIZ-DE-VALIDACAO.md
  registro.yaml                          ← (proposto) um registro por ID
  fontes.yaml                            ← (proposto) uma entrada por fonte
  itens/<DOM>/<ID>.md                    ← (proposto) texto longo de um item
  pesquisa/PQ-nn-<assunto>.md            ← (proposto) resposta de pesquisa recebida
  revisoes/AAAA-MM-DD-<revisor>.md       ← (proposto) relatório de revisão externa
  validacao/                             ← (proposto) relatórios de conferência numérica
  CHANGELOG.md                           ← (proposto) versões da BCCT
```

---

## 4. Registro legível por máquina

### 4.1 Item (`registro.yaml`)

O formato completo está no [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), seção 2. Um exemplo resumido:

```yaml
- id: CTE-009
  titulo: Infiltração por abertura de porta (Gosney & Olama)
  dominio: CTE
  versao: 1
  enunciado: >
    Vazão de calor com a porta aberta pela diferença de densidade entre os ambientes.
  expressao: "q = 0.221·A·(h_i − h_r)·ρ_r·sqrt(1 − ρ_i/ρ_r)·sqrt(g·H)·F_m"
  variaveis:
    - {simbolo: A, unidade: m², descricao: área da porta}
    - {simbolo: F_m, unidade: "-", descricao: "fator de densidade [2/(1+(ρ_r/ρ_i)^(1/3))]^1.5"}
  validade: "portas verticais; ΔT entre −40 e +40 K (a confirmar na fonte)"
  fontes:
    - {id: GOSNEY-OLAMA-1975, local: "eq. (n), p. x"}
    - {id: ASHRAE-R-2022, local: "Cap. 24, eq. 18"}   # edição e página a confirmar
  classificacao: {P: P4, F: F5, C: A, Ab: Am, V: V3}
  codigo: ["src/core/cargaTermica/infiltracao.ts#L120-L130"]
  testes: ["tests/carga-adega.test.ts › Gosney & Olama: caso da porta 1,2 × 2,2 m"]
  fixtures: ["tests/fixtures/carga-termica/gosney-olama-porta.json"]
  ficha: F-006   # Bloco 4, renumerada
  situacao: Ficha em PR
  achados: []
  lacunas: [LAC-16]
  historico:
    - {versao: 1, data: 2026-12-06, decisao: "Bloco 4, valores do Júlio", por: Júlio}
```

### 4.2 Fonte (`fontes.yaml`)

```yaml
- id: ASHRAE-R-2022
  tipo: handbook            # norma | handbook | artigo | livro | catalogo | manual | apostila | software | base-de-dados | campo
  titulo: ASHRAE Handbook — Refrigeration
  edicao: "2022 (SI)"       # a confirmar qual edição foi usada nos Blocos 4 e 5
  autor_ou_editor: ASHRAE
  ano: 2022
  acesso: transcrição do Júlio (Bloco 5)   # direto | transcrição | citação em outra fonte
  original_em: "teoria/originais/… (fora do repo)"
  hash_original: null
  nivel_F: F4
  observacoes: "Valores chegaram por transcrição; conferir páginas."
```

### 4.3 Testes de conformidade propostos (etapa futura)

Testes que **leem o registro** e falham quando a BCCT e o código se separam:

| Teste | Regra |
|---|---|
| `bcct-ids-unicos` | Nenhum ID repetido; nenhum ID reaproveitado (os retirados continuam no registro) |
| `bcct-codigo-existe` | Todo caminho em `codigo` existe e as linhas citadas contêm o marcador `BCCT: ID` |
| `bcct-marcadores-registrados` | Todo `// BCCT: ID` no código tem um item no registro |
| `bcct-aplicado-tem-teste` | Item com situação “Aplicada” tem pelo menos um teste citado, e o nome do teste contém o ID |
| `bcct-fonte-existe` | Toda fonte citada existe em `fontes.yaml` |
| `bcct-confianca-baixa-sinalizada` | Item com confiabilidade D ou E usado numa tela tem aviso visível |
| `bcct-dados-conferidos` | Proporção de dados conferidos por catálogo (compressores, produtos, controladores) num relatório, sem falhar o build |

---

## 5. Ciclo de vida de um item

```
 Proposto ──► Em pesquisa ──► Analisado ──► Aprovado ──► Aplicado ──► Validado
    │             (PQ-nn)       (ficha)    (Júlio)     (código+teste)  (V3/V4/V5)
    │                                                       │
    └──────────────────────── Retirado ◄─────────── Revisado (periódico ou por achado)
```

| Situação | Corresponde na ficha | Critério de saída |
|---|---|---|
| Proposto | — | Tem enunciado e motivo |
| Em pesquisa | — | Pergunta registrada no [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md) e resposta com fonte primária |
| Analisado | Recebida / Analisada | Comparado com o app, impacto descrito |
| Aprovado | Aprovada | Decisão do Júlio com data |
| Aplicado | Aplicada | Código + teste com o ID |
| Validado | — | Teste V3 ou superior, ou caso de campo registrado |
| Revisado | — | Nova revisão externa ou achado tratado; pode gerar nova versão |
| Retirado | — | Motivo e data; o ID nunca é reaproveitado |

**Revisão 2.** Este ciclo de vida misturava numa linha só coisas independentes: o que foi pesquisado, o que foi escrito, o que está no código, o que foi autorizado e o que foi mostrado contra a realidade. A segunda diretriz pediu para separá-las, e o [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1, passou a usar seis eixos (D, E, VC, X, A, U). As situações acima continuam valendo como **etapas do trabalho** num item de aplicação, e correspondem assim aos eixos:

| Situação | Eixos |
|---|---|
| Proposto | E0 |
| Em pesquisa | E1 |
| Analisado | E2 (ficha escrita) ou E3 (formalizado) |
| Aprovado | A1, pela decisão do Júlio, com o mínimo da classe S, C ou I ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6) |
| Aplicado | X1 (código e teste) e U1 (em uso) |
| Validado | **Correção:** na versão 1, “teste V3 ou superior” contava como validado. V3 é **verificação** contra referência independente; validação é V4 e V5 ([BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md)) e, no registro, VC1 ou mais. A linha passa a ler: “Validado: caso de campo ou de laboratório registrado (V4/V5), ou VC ≥ VC1” |

Os itens que já estão no app sem passar por essa porta ficam com autorização **AL** (legado): continuam funcionando e aparecem como dívida no Observatório.

---

## 6. Governança

| Papel | Quem | Responsabilidade |
|---|---|---|
| Dono científico | Júlio | Aprova itens, versões e retiradas (regra de ouro) |
| Mantenedor da BCCT | Claude Code, nas sessões de desenvolvimento | Mantém registro, índices e testes de conformidade; prepara fichas e propostas |
| Pesquisador externo | ChatGPT (e outros, quando houver) | Responde às perguntas `PQ-nn` com fontes primárias, seguindo o protocolo da seção 8 |
| Revisor humano (opcional) | Engenheiro ou professor convidado | Revisa itens de confiabilidade D/E ou de segurança antes da aplicação |

Regras:

1. Nenhum item de segurança (domínio SEG ou classe A2L/A3/B2L) é aplicado sem fonte F4 conferida com página. *Revisão 2:* a regra continua igual e passa a ser o mínimo da classe **S** de autorização ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6), que acrescenta E3, X1, revisão R2 e VC1 ou conhecimento consolidado com norma. A segunda diretriz tirou a expansão de TX-45 das prioridades do Programa B, mas manteve os requisitos de segurança e o tratamento das falhas críticas do Programa A.
2. Itens com confiabilidade E não ficam em produção sem aviso visível ao técnico.
3. Toda auditoria (como esta) é refeita a cada ciclo de 6 blocos de teoria ou a cada 6 meses, o que vier primeiro.
4. A versão da BCCT segue `MAIOR.MENOR.CORREÇÃO`:
   - **MAIOR** quando um item muda o resultado de um cálculo ou diagnóstico já em uso;
   - **MENOR** quando entram itens novos;
   - **CORREÇÃO** para texto e fontes.

   A versão aparece no “Sobre” do app (etapa futura).

---

## 7. A IA dentro da arquitetura

Situação de hoje: a IA debate as hipóteses com as leituras e os cálculos, mas sem a BCCT (ACH-20, LAC-27).

Proposta (etapa futura, com ficha própria):

1. **Recuperação por ID.** Para cada hipótese em debate, o contexto enviado à IA inclui os itens da BCCT ligados a ela, com enunciado, valor, fonte e confiança. Exemplo: para `falta`, os itens DIA-007, CIC-001, CIC-003 e DIA-013.
2. **Citação obrigatória.** A instrução da IA exige citar o ID quando afirmar um número ou uma regra. Afirmação fora da base sai marcada como “fora da base do app”.
3. **Hierarquia.** Quando a IA discordar da BCCT, ela diz que discorda e por quê, mas a decisão exibida continua a do motor. A discordância vira candidata a achado.
4. **Avaliação.** Um conjunto fixo de perguntas e casos (50 a 100), com respostas de referência escritas a partir da BCCT. Mede:
   - acerto factual;
   - citação correta do ID;
   - segurança (não recomendar ação perigosa);
   - concordância com o motor.

   Roda a cada mudança de instrução ou de modelo. Ver o [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), VAL-09.
5. **Registro.** Debates em que a IA marcou algo “fora da base” podem alimentar a lista de lacunas, sem dado pessoal do cliente.

---

## 8. Protocolo de revisão científica externa (ChatGPT)

Objetivo: usar outro modelo como **pesquisador e revisor**, com controle de alucinação e de qualidade.

### 8.1 Pacote de entrada

Para cada rodada:

- os documentos BCCT-01 a BCCT-08;
- as perguntas `PQ-nn` escolhidas para a rodada;
- os trechos de código ou dados que as perguntas citam (copiados, não por link privado);
- as fichas citadas.

### 8.2 O que se pede ao revisor

1. Para cada pergunta, responder com:
   - o valor ou a regra;
   - o domínio de validade;
   - a **fonte primária com edição, ano, capítulo, tabela ou equação e página**;
   - o nível de certeza da própria resposta.
2. Separar com clareza:
   - **(a)** o que vem de fonte que o revisor consegue citar com precisão;
   - **(b)** o que é conhecimento geral sem referência exata;
   - **(c)** o que é opinião ou inferência.
3. Nunca inventar número de página, número de norma ou valor de tabela. Se não souber, dizer “não localizado”.
4. Apontar erros nos documentos BCCT, inclusive nesta auditoria.
5. Devolver no formato da seção 8.3.

### 8.3 Formato de retorno (por pergunta)

```markdown
## PQ-nn · <título>
- Resposta curta:
- Valor / expressão / regra:
- Domínio de validade:
- Fontes primárias (com edição, ano, local exato):
- Fontes secundárias:
- Grau de certeza do revisor: alto | médio | baixo
- Itens BCCT afetados e mudança proposta (de → para):
- Teste sugerido (entrada, saída esperada, tolerância):
- Pontos em aberto:
```

### 8.4 Depois do retorno

1. A resposta é arquivada em `docs/bcct/pesquisa/PQ-nn-<assunto>.md`, como recebida.
2. Uma sessão de desenvolvimento confere:
   - os números contra a fonte, quando ela estiver disponível;
   - a coerência física e a consistência com o resto da BCCT;
   - se a citação é verificável.
3. Se a proposta mudar algo, nasce uma ficha (`F-nnn`), e segue a regra de ouro.
4. Uma afirmação sem fonte verificável recebe fundamentação **F0** e natureza “não validado” até a fonte ser conferida, por mais plausível que pareça. *(Na versão 1 dizia “F2 no máximo”; mudou na revisão 1.1 para seguir o [BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §4.5.)*
5. A concordância do revisor com o autor, quando os dois são IAs, não conta como validação e não eleva a revisão acima de R1.

---

## 9. Etapas de implementação da arquitetura

Todas exigem aprovação. Nenhuma foi feita nesta etapa.

| Etapa | O que | Toca o código? | Depende de |
|---|---|---|---|
| A | Corrigir a deriva da documentação: README (F-007), INDEX, `fontes.md`, renumeração das fichas | Não | — |
| B | Criar `fontes.yaml` com edição, página e acesso das fontes atuais | Não | A |
| C | Criar `registro.yaml` a partir do [BCCT-02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) e do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) | Não | B |
| D | Gerar o BCCT-02 e o BCCT-04 a partir do registro (script em `tools/`) | Só ferramentas | C |
| E | Comentários `// BCCT: ID` no código e o ID nos nomes dos testes | Sim (só comentários e nomes) | C |
| F | Testes de conformidade da seção 4.3 | Sim (testes) | E |
| G | Confiança e ID na memória de cálculo das telas | Sim | E |
| H | IA com recuperação por ID e conjunto de avaliação | Sim | C, F |
| I | Campo “causa real” no atendimento e relatório de acerto | Sim | — (pode andar em paralelo) |

As etapas J a Q, que complementam estas, estão no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16. As etapas B e C passam a gravar em `bcct/fontes/` e `bcct/itens/`, um arquivo por entrada, em vez de `fontes.yaml` e `registro.yaml` únicos.

---

## 10. Revisão 1.1: o que muda com a diretriz científica estratégica

| Ponto | Antes | Agora |
|---|---|---|
| Programas | Um plano de pesquisa ([BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md)) | **Programa A** (consolidação, BCCT-07) e **Programa B** (expansão enciclopédica, [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)), com um registro só |
| Organização do conhecimento | Por domínio do app (`TER`, `CIC`, `DIA`…) | Dois eixos: ciência (`TX`, [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md)) e aplicação (domínios do app) |
| Registro | `docs/bcct/registro.yaml` e `fontes.yaml` únicos (seções 3.2 e 4) | Pasta `bcct/` na raiz, um arquivo por entrada, separada por disciplina ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5) |
| Tipos de entrada | Item de aplicação | Mais conceito, equação, modelo, propriedade, grandeza, constante, regra, caso, experiência de campo e funcionalidade ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4) |
| Consumo | Telas e IA (camada L5) | Pacotes offline, carga sob demanda, busca, motores e enciclopédia futura, com orçamento de desempenho |
| Cobertura | Indicadores sobre os 130 itens (BCCT-08, §7) | Mais a escala C0–C6 por disciplina, sem percentual de ciência ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)) |
| IA no protocolo | Afirmação sem fonte: F2 no máximo | F0 e “não validado”; concordância entre IAs não valida (seção 8.4) |

O exemplo de `registro.yaml` da seção 4.1 continua útil como ilustração dos campos de um item de aplicação. A regra de ouro não muda.

---

## 11. Revisão 2: o que muda com a segunda diretriz

| Ponto | Antes | Agora |
|---|---|---|
| Estado de um item | Uma situação no ciclo de vida (seção 5) | Seis eixos independentes ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1); a situação fica como etapa de trabalho |
| “Validado” | V3 ou superior | V4, V5 ou VC ≥ VC1; V1 a V3 são verificação |
| Autorização | Implícita na aprovação da ficha | Eixo A explícito, com classes S, C e I e legado AL ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6) |
| Relações causais | Regras de inferência (`RIN`) | Mais `CAU`, com condições, contexto e evidências a favor e contra ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.5) |
| Oportunidades | Lista no BCCT-10 | Registro `OPO` com 11 campos ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15) |
| Prioridade da pesquisa | Segurança primeiro, nos dois programas | Segurança primeiro no Programa A; o Programa B segue as prioridades científicas da segunda diretriz ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §4.1) |
| Etapas de implementação | J a Q | J a Q, mais R (bancada de validação) e S (registro de reprodução); nenhuma começou ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16) |

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)): “Projeto 3 PhDs” retirado do cabeçalho; princípios 8 e 9; §8.4 regra 4 alterada (F2 → F0) e regra 5 nova; nota sobre as etapas J a Q; nova seção 10 |
| 2 | 2026-12-09 | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4): seção 5 com a correspondência entre situações e eixos e a correção de “Validado” (texto anterior: “Validado — Teste V3 ou superior, ou caso de campo registrado”); regra 1 da seção 6 ligada à classe S; nova seção 11 |
