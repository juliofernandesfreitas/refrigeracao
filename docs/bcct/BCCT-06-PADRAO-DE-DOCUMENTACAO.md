# BCCT-06 · Padrão de documentação científica

**Base de Conhecimento Científico e Técnico (BCCT)** · 2026-12-09 · revisado em 2026-12-10

> Revisado pela [diretriz científica estratégica](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md): regra de conflito entre fontes corrigida (§3.2), natureza epistêmica (§3.6), níveis de revisão (§3.7), avaliação de fontes (§4.4), IA não é fonte (§4.5) e perfil de profundidade (§11). Revisão 2 (segunda diretriz): verificação separada de validação (§3.5), campos de estado (§3.8), relação causal contextualizada (§12) e níveis do perfil ligados aos estados E2 e E3 (§11). O que mudou está no histórico de revisões, no fim.

Regras para escrever um item de conhecimento, classificá-lo, citar fontes e ligá-lo a fichas, código, dados e testes. Valem para:

- os documentos da BCCT;
- as fichas (`docs/teoria/fichas/`);
- os dados (`src/data/`, `assets/`);
- os testes e as fixtures;
- e, numa etapa futura, os comentários no código.

---

## 1. Regras gerais

1. **Português técnico simples**, como no resto do repositório. Siglas do campo (SA, SR, CTOA, DTD) definidas no [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md), seção 1.1, e no glossário do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md).
2. **Um item, uma afirmação verificável.** Se duas partes podem estar certas ou erradas de forma independente, são dois itens.
3. **Número sempre com unidade, fonte e domínio de validade.** Um número sem fonte é F0 e precisa aparecer assim.
4. **Separar fato, decisão e heurística.** O item diz o que a fonte afirma. A decisão de uso fica na ficha. A heurística de campo é identificada como tal (F1).
5. **Não esconder incerteza.** Se o valor tem faixa, tolerância ou dispersão na fonte, ela vai no item.
6. **Rastreável dos dois lados.** O item aponta para o código e o teste; o código e o teste apontam para o ID.

---

## 2. Modelo de item de conhecimento

Copie este modelo para `docs/bcct/itens/<DOM>/<ID>.md` quando o item precisar de texto longo, ou preencha os mesmos campos em `registro.yaml` (ver o [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md), seção 4).

```markdown
# <ID> · <Título curto>

| Campo | Valor |
|---|---|
| Domínio | <prefixo e nome> |
| Versão | <n> (AAAA-MM-DD) |
| Situação | Proposto · Em pesquisa · Analisado · Aprovado · Aplicado · Validado · Revisado · Retirado |
| Ficha | F-nnn (seção) |
| Classificação | P_ · F_ · C_ · Ab_ · V_ (seção 3) |

## Enunciado
Uma ou duas frases: o que o item afirma, sem ambiguidade.

## Expressão ou valor
Fórmula em texto simples, com o mesmo símbolo do código quando possível.
Tabela, se for o caso, com unidades no cabeçalho.

| Símbolo | Descrição | Unidade (SI) | Faixa usada no app |
|---|---|---|---|

## Domínio de validade
Faixas de temperatura, pressão, fluido, geometria, regime em que a fonte garante o resultado.
O que o app faz fora do domínio (bloqueia, avisa, extrapola).

## Hipóteses e simplificações
O que o modelo ignora e o erro típico disso, se a fonte disser.

## Incerteza
Tolerância ou dispersão segundo a fonte; incerteza da implementação (interpolação, arredondamento).

## Fontes
- Primária: <referência completa> — <local exato: capítulo, tabela, equação, página> — acesso: direto | transcrição | citação.
- Secundária: ...
- Conferência: o que foi conferido, por quem, quando, como (numérico, por referência, por coerência).

## Implementação
- Código: `caminho/arquivo.ts#Lx-Ly` (constante ou função).
- Dados: `src/data/...json` (campo).
- Tela onde aparece: ...

## Validação
- Testes: `tests/...test.ts › nome do teste` (tipo V_).
- Fixture: `tests/fixtures/...` (fonte e tolerância).
- Validação pendente: ver BCCT-08 (VAL-nn).

## Relações
- Depende de: <IDs>
- Usado por: <IDs>
- Achados: ACH-nn · Lacunas: LAC-nn · Pesquisa: PQ-nn

## Histórico
| Versão | Data | Mudança | Motivo | Decisão |
|---|---|---|---|---|
```

---

## 3. Escalas de classificação

Os níveis são **independentes**. Um item pode ser F5 (fonte excelente) e ter confiabilidade D, se foi mal transcrito ou mal aplicado.

### 3.1 Profundidade (P): quanto de física o item carrega

| Nível | Definição | Exemplo no app |
|---|---|---|
| **P1** | Número ou limiar isolado, sem modelo | Limiar de 0,4 da pontuação (DIA-008); 500 µ (VAC-001) |
| **P2** | Tabela ou regra empírica, sem lei física explícita | Matriz de falhas (DIA-007); fatores de altitude (SEL-002) |
| **P3** | Correlação semiempírica com domínio de validade | Siebel (CTE-011); SA alvo da Carrier (CIC-011) |
| **P4** | Modelo físico simplificado (balanço, lei física com hipóteses) | Gosney-Olama (CTE-009); ρgΔz (EQU-006); inércia (ADG-005) |
| **P5** | Modelo físico de referência (equação de estado, formulação padrão internacional) | CoolProp HEOS (TER-001); Hyland-Wexler (PSI-001) |

A profundidade não é nota de qualidade: um limiar P1 bem calibrado pode ser melhor que um modelo P4 mal aplicado. Ela indica **o que pode dar errado** (P1/P2: falta calibração; P4/P5: hipóteses e domínio).

### 3.2 Fundamentação (F): em que fonte o item se apoia

| Nível | Definição | Exemplos |
|---|---|---|
| **F0** | Nenhuma fonte registrada | `ComponentInfoCatalog.ts` (SIM-004) |
| **F1** | Experiência de campo, pedido ou decisão do Júlio [J], sem fonte escrita | Corrente 60%/100% (DIA-006); solo = TBU (ADG-010) |
| **F2** | Fonte secundária: apostila, transcrição, texto técnico sem autoria ou edição conferida | PDF [T]; “via Bloco 6” |
| **F3** | Documento de fabricante identificado (catálogo, manual, boletim, software de seleção) | Manuais Full Gauge (CTL-001); Heatcraft (SEL-001) |
| **F4** | Norma técnica ou handbook de referência, com edição | ASHRAE Handbook; ABNT NBR; ISO; EN; AHRI |
| **F5** | Literatura primária revisada por pares ou base de referência metrológica | Gosney & Olama (1975); NIST REFPROP; equações publicadas no CoolProp |

Regras:

- **Acesso por transcrição** (o valor veio de um texto que cita a fonte, e a fonte não foi aberta) **reduz um nível** até a conferência direta. Por exemplo, ASHRAE via Bloco 5 = F3 efetivo até conferir a página. Nos documentos 01 a 04 desta primeira auditoria, a classificação registra a **fonte declarada**; a redução por transcrição será aplicada quando o registro for criado (etapa C do BCCT-05).
- Quando há conflito entre fontes, a escolha segue a avaliação da seção 4.4: metodologia, qualidade da evidência, domínio de validade, condições experimentais e aplicabilidade. O nível F mais alto e a data mais recente **não decidem sozinhos**. O conflito, a escolha e o motivo são registrados no item. *(Regra corrigida na revisão 1.1; ver o histórico.)*
- Norma substituída ou cancelada vale como F3, a não ser que a ficha justifique.

### 3.3 Confiabilidade (C): confiança de que o valor implementado está certo para o uso que o app faz

| Nível | Critério |
|---|---|
| **A** | Conferido contra fonte independente (numérico ou tabela), sem divergência acima da tolerância |
| **B** | Fonte F4/F5 transcrita corretamente; conferência parcial ou só por referência |
| **C** | Plausível e coerente, mas não conferido |
| **D** | Inconsistência interna, conflito entre fontes ou divergência conhecida ainda não resolvida |
| **E** | Erro provável, por evidência numérica ou física |

Mudança de nível:

- C → B ou A exige conferência registrada (quem, quando, como, resultado).
- Qualquer nível vai para D quando surge um achado de inconsistência, até ele ser resolvido.
- E exige ação: corrigir, retirar ou exibir aviso na tela.

### 3.4 Abrangência (Ab): quanto do escopo do app o item cobre

| Nível | Critério |
|---|---|
| **Am** (ampla) | Vale para todos os fluidos, aplicações e faixas que o app oferece naquela função |
| **Pa** (parcial) | Vale só para parte dos fluidos, das aplicações ou das faixas; o resto é extrapolação ou falta |
| **Re** (restrita) | Caso único, um fluido, uma aplicação ou uma faixa estreita |

### 3.5 Validação (V): que prova existe hoje

| Nível | Critério |
|---|---|
| **V0** | Nenhum teste |
| **V1** | Teste de regressão: fixa o valor que o próprio código produz ou um caso sintético inventado |
| **V2** | Teste contra exemplo numérico da **mesma** fonte do item (exemplo do [T], caso da ficha) |
| **V3** | Teste contra referência **independente**: outra fonte, outro software, recálculo independente |
| **V4** | Comparação com dados de campo ou de laboratório registrados |
| **V5** | Desempenho estatístico medido (por exemplo acurácia do diagnóstico em N casos reais, com intervalo de confiança) |

V2 prova que o código implementa a fonte; V3 prova que a fonte (e o código) concordam com outra referência; V4 e V5 provam que funciona no mundo real.

**Verificação e validação (revisão 2).** V1, V2 e V3 são **verificação**: mostram que o código faz o que a fonte diz, ou que duas referências concordam. V4 e V5 são **validação**: mostram que o resultado corresponde à realidade. Na escrita da BCCT, “validado” fica reservado para V4, V5 e para o eixo VC das entradas ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1.3). Comparar CoolProp com REFPROP é V3, verificação; comparar um motor novo com o diagnóstico atual em modo sombra é V1, regressão ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.2.6).

### 3.6 Natureza epistêmica: que tipo de conhecimento é

Exigida pela diretriz (§7). É independente das escalas anteriores: diz **o que** a entrada é, não quanto ela é confiável no app. Toda entrada tem exatamente uma natureza; uma entrada com partes de naturezas diferentes (por exemplo uma equação exata com uma forma aproximada) declara a natureza de cada parte.

| Natureza | Critério | Exemplo |
|---|---|---|
| **Consolidado** | Lei, definição ou resultado com ampla confirmação experimental independente e aceito nos livros-texto de referência | Primeira lei da termodinâmica; definição de superaquecimento |
| **Modelo aproximado** | Modelo físico derivado de princípios, com simplificações declaradas | Ciclo padrão de compressão de vapor; forma integrada de Clausius-Clapeyron |
| **Correlação empírica** | Ajuste a dados experimentais; vale só no domínio dos dados | Correlação de ebulição de Shah; polinômio do AHRI 540 |
| **Heurística de campo** | Regra prática de técnicos ou fabricantes, sem dedução nem ensaio sistemático publicado | “Subresfriamento de 5 a 7 K com VET” |
| **Hipótese** | Explicação ou relação proposta e ainda não testada | Uma assinatura de falha deduzida, sem ensaio |
| **Controverso** | Fontes qualificadas discordam, e a discordância não foi resolvida | Classificação de certos HFO como PFAS |
| **Pesquisa emergente** | Resultado recente, com pouca replicação independente | Refrigeração elastocalórica |
| **Não validado** | O conteúdo ainda não foi conferido contra fonte | Âncoras do BCCT-09 antes da pesquisa |

Regras:

1. **Não validado** é a natureza padrão de toda entrada criada sem a fonte aberta e conferida.
2. **Controverso** exige registrar as posições, as fontes de cada uma e o que decidiria a questão.
3. **Pesquisa emergente** exige a data da avaliação e uma nova revisão quando houver replicação.
4. Uma heurística de campo não é rebaixada por ser heurística. O erro é apresentá-la como lei, na tela, na IA ou num documento.
5. Telas e IA exibem a natureza quando mostram a entrada a alguém (BCCT-11, §12).

### 3.7 Revisão (R): quem conferiu

| Nível | Critério |
|---|---|
| **R0** | Sem revisão além do autor |
| **R1** | Revisão por IA, ou autorrevisão com a fonte aberta e conferida |
| **R2** | Revisão por pessoa identificada com competência técnica no assunto (por exemplo o Júlio, em assuntos de campo), conferindo a fonte |
| **R3** | Revisão independente por especialista da área (engenheiro, professor, pesquisador), ou o conteúdo específico publicado com revisão por pares |

Regras:

1. **Revisão só por IA não passa de R1**, quantas IAs concordem. Concordância entre IAs não é validação independente (diretriz §7).
2. Revisão (R) e validação (V) são coisas diferentes: R diz quem leu e conferiu a fonte; V diz que teste numérico existe.
3. Item de segurança aplicado no app exige R2 ou mais, além da fonte F4 conferida (BCCT-05, §6).

**Registro de revisão** *(etapa K+, 2026-12-10; [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4.3, K-AUD-07)*. No registro legível por máquina, cada revisão é um item da lista `revisoes` da entrada, com:

- nível (R1 a R3);
- revisor: nome, qualificação e vínculo;
- data, escopo e versão revisada;
- evidências conferidas (fontes ou casos CV), ao menos uma;
- decisão: aprovada, aprovada com ressalvas ou rejeitada;
- limitações e independência.

O compilador exige, para R2 e R3, registro da versão atual cujo último item não seja rejeição nem de IA; para R3, também revisor independente, que não seja autor da entrada. Um nome no histórico não é registro de revisão. A lista é o histórico das revisões: nada é apagado. A identificação é documental: o compilador não autentica o revisor.

### 3.8 Campos de estado de uma entrada (revisão 2)

Toda entrada do registro declara o seu estado em seis eixos independentes, definidos no [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1:

| Campo | Valores | Quem muda |
|---|---|---|
| `estado.conteudo` | E0 alvo · E1 pesquisado · E2 documentado · E3 formalizado | Autor, com a checagem do compilador para E3 (unidades, dimensões, domínio) |
| `estado.validacao` | VC0 a VC3 | Só com evidência de experimento ou de campo registrada; revisão por IA nunca muda |
| `estado.execucao` | X0 · X1 (com o nível V do teste) | O compilador, pelo vínculo com código e teste |
| `estado.autorizacao` | A0 · A1 (com a classe S, C ou I e a data da decisão) · AL (legado) | Só o Júlio |
| `estado.uso` | U0 · U1 (com as funcionalidades) | O compilador, pelos vínculos `FUN` |

O eixo D (mapa) é do nó `TX`, não da entrada ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.5). Os eixos são independentes das escalas P, F, C, Ab, V, R e da natureza epistêmica: uma entrada pode estar em E3 e VC0 (bem escrita, sem evidência), ou em U1 e AL com confiabilidade D (em uso, com dívida). O formato exato dos campos está no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5.2.

---

## 4. Citação de fontes

### 4.1 Hierarquia

Quando houver escolha, use a fonte mais alta desta lista:

1. Norma técnica vigente (ABNT, ISO, IEC, EN, ASHRAE Standard, AHRI), com ano.
2. Handbook de referência (ASHRAE Handbook, com volume, edição e ano).
3. Artigo revisado por pares ou relatório técnico de instituição (NIST, IIR, universidades).
4. Base de dados de referência (NIST REFPROP, CoolProp com a versão, INMET).
5. Documento de fabricante identificado (código, revisão, data).
6. Livro-texto (com edição).
7. Apostila, curso ou texto técnico sem revisão.
8. Experiência de campo [J], com data e contexto.

### 4.2 Formato

Referência completa uma vez em `fontes.yaml` (ou na tabela de fontes), e no item só o ID da fonte mais o local exato.

| Tipo | Como citar | Exemplo |
|---|---|---|
| Norma | Entidade, número, parte, ano, título; local = seção, tabela, equação | ABNT NBR 15220-2:2022, Tabela A.1 |
| Handbook | Editor, título, volume, edição, ano; local = capítulo, equação, tabela, página | ASHRAE Handbook — Refrigeration (SI), 2022, Cap. 24, Tab. 1, p. 24.x |
| Artigo | Autores, ano, título, revista, volume, páginas, DOI | Gosney, W. B.; Olama, H. A. L. (1975). Heat and enthalpy gains through cold room doorways. *Proc. Inst. Refrig.* 72, 31–41 (a conferir) |
| Software | Nome, versão, modelo usado, data da geração | CoolProp 8.1.0, backend HEOS, gerado em AAAA-MM-DD por `tools/gerar_tabelas.py` |
| Fabricante | Empresa, título, código do documento, revisão, data; local = página, tabela | Danfoss, *Thermostatic expansion valves TE 2*, código e revisão, tabela de capacidades |
| Base de dados | Nome, versão do conjunto, data de acesso | ASHRAE Climatic Design Conditions 2009, estação nnn |
| GWP | Relatório e horizonte | IPCC AR4, 100 anos |
| Campo [J] | Data, contexto, número de casos observados se houver | [J] 2026-12-06, experiência em câmaras de supermercado |

### 4.3 Regras

1. **Local exato é obrigatório** para F3 a F5. Sem local, a fundamentação cai um nível.
2. **Edição e ano são obrigatórios.** O ASHRAE muda valores entre edições.
3. **Dizer o acesso:** direto (a fonte foi aberta), transcrição (veio por outro texto) ou citação (outro autor cita).
4. **Fonte em outra língua:** citar a original e, se houver, a tradução usada.
5. **Conversão de unidades** feita pelo projeto (por exemplo °F → °C) é registrada no item, com a conta.
6. **Nunca inventar** página, tabela ou número de norma. Escreva “local a confirmar” e mantenha o nível baixo até conferir.

### 4.4 Avaliação de fontes e conflitos

A hierarquia da seção 4.1 ordena **tipos** de fonte para itens aplicados, em que a norma vigente define o requisito (por exemplo um limite de segurança ou uma condição de ensaio). Para o conhecimento científico em geral, a ordem de busca é a da diretriz ([BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §3.2), e a escolha entre fontes concretas segue esta avaliação:

| Critério | Pergunta |
|---|---|
| Metodologia | Como o resultado foi obtido (experimento, simulação, dedução, compilação)? |
| Qualidade da evidência | Quantidade de dados, incerteza, repetição independente |
| Domínio de validade | Fluidos, faixas, geometrias e regimes cobertos |
| Condições experimentais | O ensaio representa o uso em campo? |
| Aplicabilidade | Responde à pergunta que o app ou o técnico faz? |
| Atualidade | Foi substituída, corrigida ou contestada? |
| Independência | Depende de outra fonte já usada? Duas fontes que copiam a mesma não somam evidência |

Regras:

1. **A fonte mais recente não é automaticamente a mais adequada.** Data só decide entre fontes equivalentes nos outros critérios, ou quando a mais nova corrige explicitamente a mais antiga.
2. Norma vigente prevalece sobre a substituída **como requisito**. Como conhecimento científico, a edição antiga pode continuar sendo a melhor descrição de um fenômeno, e isso se registra.
3. A avaliação fica registrada na fonte (campo `avaliacao`, [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5.5) e, quando houver conflito, no item.

### 4.5 Inteligência artificial não é fonte

1. Resposta de IA (ChatGPT, Claude, Gemini ou outra) **nunca** é fonte, primária ou secundária, de nenhuma entrada.
2. A IA pode sugerir onde procurar, resumir uma fonte que foi aberta e redigir a entrada. O que vale é a fonte citada, conferida por quem registra.
3. Valor numérico, página, número de norma ou DOI vindo de IA só entra depois de conferido na fonte. Até lá, a entrada fica “não validado” e com fundamentação F0.
4. Texto redigido com auxílio de IA é marcado no histórico da entrada.
5. Concordância entre duas ou mais IAs não muda F, C, V nem eleva a revisão acima de R1.

---

## 5. Unidades, notação e números

| Regra | Detalhe |
|---|---|
| Sistema | SI. Pressão interna em **kPa absoluto**; diferenças de temperatura em **K**; temperaturas em **°C**; potência em **kW** ou **W**; energia em **kJ** |
| Unidades de campo | psig, bar(g), kgf/cm², °F, BTU/h, TR: só na tela, convertidas com os fatores de MET-001 |
| Decimal | Vírgula nos documentos em português; ponto no código e no YAML |
| Símbolos | Os do glossário do [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md); índice “bolha” e “orvalho” explícito em mistura |
| Algarismos | Os da fonte. Não acrescentar precisão: 272 − 6·t, não 272,0 − 6,00·t |
| Conversões exatas | Guardar o fator exato (6,894757 kPa/psi; 1,8 K/°F) e mostrar arredondado |
| Faixas | Intervalo fechado [a; b], dizendo se os extremos contam como “normal” |
| Tolerância de teste | Sempre justificada: incerteza da fonte, arredondamento da tabela ou precisão do método |

---

## 6. Conhecimento em textos de interface e da IA

Números e regras técnicas aparecem também em textos de tela e nas instruções da IA. Eles seguem a mesma regra.

| Lugar | Exemplo | Regra |
|---|---|---|
| `src/ui/comoMedir.ts` | Sondas a 15 cm; regime de 10–20 min | O texto cita o ID (MET-005) num comentário; o número vem do item |
| `src/ui/dicas.ts`, `AjudaVet.tsx` | Bulbo às 4 ou 8 h; ¼ de volta e 15 min | DIA-013 |
| `ComponentInfoCatalog.ts` | SH do parafuso 5–10 K; descarga 70–95 °C | Hoje F0 (SIM-004): cada faixa precisa de fonte ou de rótulo “valor típico, sem fonte” |
| `netlify/ia/*.ts` | Instruções e regras de segurança | Números citados na instrução precisam de ID; a resposta da IA segue a seção 7 do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) |
| `src/ui/novidades.ts` e similares | Anúncios de funções | Sem número técnico novo que não esteja na BCCT |

---

## 7. Padrão para testes e fixtures

1. **Nome do teste** com o ID e o caso. Exemplo: `CTE-009 · Gosney & Olama: porta 1,2 × 2,2 m`. Adotar na etapa E do [BCCT-05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md).
2. **Valor de referência com origem.** No teste ou na fixture: de onde veio (fonte e local) e quem recalculou.
3. **Tolerância justificada** (seção 5).
4. **Fixture com cabeçalho**, como já fazem `psicrometria-estados.json` e `gosney-olama-porta.json`:

   ```json
   {
     "descricao": "...",
     "bcct": ["CTE-009"],
     "fonte": "Gosney & Olama (1975); ASHRAE Refrigeration 2022, Cap. 24 (local a confirmar)",
     "acesso": "transcrição (Bloco 4) + recálculo independente em Python",
     "unidades": { "...": "..." },
     "tolerancia": { "...": "..." },
     "casos": [ ... ]
   }
   ```

5. **Separar o tipo de validação.** Teste V1 (regressão) e teste V3 (referência independente) em `describe` diferentes, para a matriz de validação poder contar.
6. **Casos de borda** do domínio de validade: dentro, no limite e fora (o que o app faz).

---

## 8. Padrão para dados de catálogo

Todo registro de catálogo (compressor, produto, controlador, fluido) deve ter:

| Campo | Conteúdo |
|---|---|
| `fonte` | ID da fonte (documento do fabricante, tabela ASHRAE) |
| `documento` | Código e revisão do documento, quando for de fabricante |
| `local` | Página ou tabela |
| `conferido` | `true` / `false` (os compressores já têm) |
| `conferidoPor`, `conferidoEm` | Quem e quando |
| `situacao` | `pendente` · `a_conferir` · `conferido` · `aprovado` (os controladores e produtos já usam parte disso) |
| `bcct` | ID do item que define o significado dos campos (por exemplo CMP-002 para a condição de capacidade) |

Variante copiada de outro modelo (como os 8 controladores “a conferir”) é marcada `derivadoDe: <id do modelo base>` até a conferência.

---

## 9. Padrão para fichas

Acrescentar ao modelo atual (`docs/teoria/fichas/_modelo.md`), sem mudar o que já existe:

```markdown
## Itens BCCT
| ID | Ação (cria · altera · retira) | Versão | Classificação depois da ficha |
|---|---|---|---|

## Validação
Testes novos ou alterados, com o tipo (V1–V5) e a tolerância.

## Revisão externa
PQ-nn respondidas que embasam a ficha; o que foi conferido na fonte primária.
```

---

## 10. Checklist antes de aprovar um item

- [ ] Enunciado sem ambiguidade, uma afirmação só.
- [ ] Expressão com unidades SI e símbolos do glossário.
- [ ] Domínio de validade escrito, e o comportamento do app fora dele definido.
- [ ] Fonte primária com edição, ano e local exato, ou o motivo de não haver.
- [ ] Acesso declarado (direto, transcrição ou citação).
- [ ] Classificação P/F/C/Ab/V justificada.
- [ ] Incerteza ou tolerância registrada.
- [ ] Conflitos com outros itens ou fontes resolvidos ou registrados.
- [ ] Código e teste identificados (para “Aplicado”).
- [ ] Para itens de segurança: fonte F4 conferida diretamente.
- [ ] Decisão do Júlio com data (regra de ouro).
- [ ] Natureza epistêmica atribuída (seção 3.6) e nível de revisão (seção 3.7).
- [ ] Nenhuma informação apoiada só em resposta de IA (seção 4.5).

---

## 11. Perfil de profundidade de uma entrada de conceito

A diretriz (§5) exige que cada conceito contemple, **quando aplicável**, 28 aspectos. Eles formam o modelo da entrada `CPT` e estão agrupados nas 10 facetas do [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §1.6. No registro, cada aspecto é um campo ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5.2).

```markdown
# <ID> · <Nome do conceito>

Nó principal: TX-nn.m · Nós secundários: … · Natureza: … · Revisão: R0–R3 · Versão: n

## Definição e fundamentos
1. Definição
2. Fundamentação científica
3. Princípios físicos

## História
4. Desenvolvimento histórico

## Formalização
5. Equações fundamentais            (lista de EQ-nnnn)
6. Deduções matemáticas
7. Variáveis e constantes           (GRZ e CST)
8. Análise dimensional

## Alternativas
9. Modelos alternativos             (MOD-nnnn, com quando usar cada um)

## Validade
10. Hipóteses
11. Condições de validade
12. Limitações
13. Exceções
14. Casos particulares

## Regimes
15. Condições de equilíbrio
16. Condições transitórias

## Relações
17. Fenômenos associados
18. Interações multidisciplinares   (nós TX de outras disciplinas)

## Evidência
19. Métodos experimentais
20. Métodos de medição
21. Incertezas
22. Resultados experimentais publicados
23. Casos de validação              (CV-nnnn)

## Aplicação
24. Aplicações de engenharia
25. Aplicações computacionais       (FUN, itens de aplicação, código)
26. Implicações diagnósticas        (RIN)

## Fontes e fronteira
27. Referências científicas         (chaves de fonte, com local exato)
28. Pesquisas emergentes
```

Regras:

1. **Aspecto não aplicável** é marcado “não se aplica”, com o motivo em uma linha. **Aspecto ainda não pesquisado** é marcado “a pesquisar”. Os dois são diferentes, e o Observatório conta só os pesquisados ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.2).
2. **Mínimo para registrar (estado E2; nível C3 no resumo por disciplina):** definição, natureza epistêmica, ao menos uma referência com local e o nó TX.
3. **Mínimo para formalizar (estado E3; nível C4):** além do E2, equações ou regra com variáveis e unidades, condições de validade, limitações e um caso de validação proposto.
4. Resumo superficial não substitui o perfil. Um aspecto curto e com fonte vale mais que um longo e sem fonte.
5. As equações, os modelos e os casos são entradas próprias, ligadas ao conceito pelo ID. O conceito não repete o conteúdo delas.

---

## 12. Relação causal contextualizada (`CAU`) (revisão 2)

A segunda diretriz (ARQ-02) pediu relações causais com condições de validade, contexto operacional e evidências a favor e contra. O formato de máquina está no [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.5. Em texto, uma entrada `CAU` segue este modelo:

```markdown
# CAU-nnnn · <causa> → <efeito>

Nó principal: TX-nn.m · Natureza: … · Revisão: R0–R3 · Estado: E…, VC…

## Relação
Causa · efeito · sentido (aumenta, diminui) · mecanismo físico (ligado a CPT/EQ/MOD)

## Condições de validade
Faixas, tipos de equipamento e de dispositivo de expansão, regime (permanente, transiente)

## Contexto operacional
Carga, condições externas, estado de outros componentes

## Evidências a favor
Cada uma com fonte e local, ou caso (CV, EXP), e o grau de independência

## Evidências contrárias e exceções
Casos em que a relação não aparece ou se inverte; obrigatório, mesmo que seja “nenhuma encontrada até <data>”

## Interações
Outras causas que somam, mascaram ou cancelam o efeito (falhas simultâneas)

## Força
Qualitativa (forte, moderada, fraca), com a justificativa. Probabilidade só quando calibrada em casos reais
```

Regras:

1. Sem o campo de evidências contrárias, o Observatório dá aviso ([BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.4).
2. Correlação observada não vira `CAU` sem mecanismo físico ou sem estudo que identifique a causa ([BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), TX-02.12).
3. Uma `RIN` de diagnóstico pode citar uma ou mais `CAU` como fundamento; a `CAU` descreve o mundo, a `RIN` diz como concluir a partir das evidências.

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Versão da auditoria inicial |
| 1.1 | 2026-12-09 | Revisão pela diretriz científica estratégica ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md)). Retirado “Projeto 3 PhDs” do cabeçalho. §3.2: a regra “vale a mais alta e mais recente” foi substituída pela avaliação do §4.4. Novos: §3.6 natureza epistêmica, §3.7 níveis de revisão, §4.4 avaliação de fontes, §4.5 IA não é fonte, §11 perfil de profundidade; dois itens no checklist do §10 |
| 2 | 2026-12-09 | Segunda diretriz ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §4): parágrafo sobre verificação e validação no §3.5; novo §3.8 com os campos de estado; §11 regras 2 e 3 ligadas a E2 e E3 (texto anterior: “Mínimo para registrar (nível C3)” e “Mínimo para formalizar (nível C4)”); novo §12, modelo da relação causal `CAU` |
| 2.1 | 2026-12-10 | Etapa K+ ([BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md), §4): no §3.7, parágrafo novo sobre o registro estruturado de revisão (`revisoes`) e o que o compilador exige para R2 e R3. Níveis e regras anteriores sem mudança |
