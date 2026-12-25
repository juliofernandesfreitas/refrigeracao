# `bcct/` · registro científico da BCCT

Dados legíveis por máquina da Base de Conhecimento Científico e Técnico. A governança (diretriz, taxonomia, planos, arquitetura) fica em [`docs/bcct/`](../docs/bcct/README.md). Este registro é o que o validador lê e, a partir da etapa K, também o compilador ([BCCT-12](../docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5).

Nada desta pasta entra no app. O validador e o compilador rodam só nos testes e no build.

## O que existe hoje (etapas J, K e K+, com a complementação final da K+, e L)

| Caminho | Conteúdo |
|---|---|
| `esquemas/comum.schema.json` | Definições comuns: padrões de ID (BCCT-12 §4.2), natureza (BCCT-06 §3.6), revisão, situação, estado do conhecimento e portas de autorização (BCCT-12 §4.6), histórico, relações, referência a fonte |
| `esquemas/relacoes.json` | Vocabulário fechado das 20 relações do BCCT-12 §4.3, com as inversas, as simétricas, as geradas pelo compilador e as restrições de origem e alvo |
| `esquemas/<tipo>.schema.json` | Um esquema por tipo: `cpt`, `eq`, `mod`, `prp`, `grz`, `cst`, `rin`, `cau`, `cv`, `exp`, `fun`, `opo`, `tx`, `fonte` |

**Entradas reais (etapa K, piloto).** 25 entradas de conhecimento e 15 fontes, todas em revisão R0 e autorização A0. Relatório no [BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §3. Na etapa K+ ([BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §4), `CV-0001` a `CV-0004` e `MOD-0001` passaram à versão 2 (tolerâncias com tipo, escopo da validação, `MOD-0001` sem `usado_por TER-002`). Na complementação final da K+ ([BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §5), as oito `GRZ` passaram à versão 2 com a `especie` (`GRZ-0004` é classe dimensional), `PRP-0001` à versão 2 com o domínio de validade estruturado e `CV-0004` à versão 3 com o domínio investigado. Nenhum estado mudou: tudo em R0 e A0, `PRP-0001` em VC1 pontual.

| Pasta | Entradas |
|---|---|
| `fontes/` | 25 fontes: 21 consultadas diretamente (com hash do arquivo), 1 por citação e 3 alvos de pesquisa |
| `grandezas/` | `GRZ-0001` a `GRZ-0005` e `GRZ-0010` a `GRZ-0015`; `CST-0001` (constante molar dos gases) |
| `disciplinas/TX-07/` | `EQ-0001` (Clapeyron e Clausius-Clapeyron, com dedução em `deducoes/EQ-0001.md`), `EQ-0002` (gás ideal), `MOD-0001` (pressão de vapor com h_lv constante), `CPT-0001` (equilíbrio líquido-vapor) |
| `propriedades/` | `PRP-0001` (saturação da água, IAPWS SR1-86) |
| `causais/` | `CAU-0001` a `CAU-0005` (não condensáveis e as hipóteses concorrentes) |
| `regras/diagnostico/` | `RIN-0001` (não condensáveis; força fraca, sem peso numérico) |
| `validacao/casos/` | `CV-0001` a `CV-0003` (verificação) e `CV-0004` (validação, experimento) |
| `oportunidades/` | `OPO-0001` (analisada, não implementada) |

**Etapa L** ([BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §6). A taxonomia do [BCCT-09](../docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) entrou no registro como dado gerado: `taxonomia/TX-01.yaml` a `TX-58.yaml`, com 58 disciplinas e 542 nós, gerados por [`tools/bcct/taxonomia.ts`](../tools/bcct/taxonomia.ts) a partir do documento (nunca editar à mão; `npm run bcct:gerar` regenera, e o teste falha se o gerado e o commitado divergirem). O Observatório ([`tools/bcct/observatorio.ts`](../tools/bcct/observatorio.ts) e [`tools/bcct/painel.ts`](../tools/bcct/painel.ts)) lê o registro compilado e os documentos de governança e gera os 21 indicadores do BCCT-10 §7.7, os 12 alertas, as 58 páginas de disciplina, a fila de pesquisa, o histórico J → L e o painel HTML em [`docs/bcct/observatorio/`](../docs/bcct/observatorio/resumo.md). `fontes/WAGNER-PRUSS-1993.yaml` passou à versão 2, com a avaliação completa. Nenhum estado de revisão, validação ou autorização mudou: tudo continua em R0 e A0.

Para testar o validador há também uma árvore **sintética** em [`tests/fixtures/bcct/registro-exemplo/`](../tests/fixtures/bcct/registro-exemplo/README.md), com uma entrada de cada tipo e IDs da faixa 9000. Ela não é conhecimento.

## Onde cada entrada vai (BCCT-12 §5.1)

```text
bcct/
  esquemas/                          ← esta etapa
  fontes/<CHAVE>.yaml                ← ASHRAE-R-2022.yaml (nome = chave)
  taxonomia/TX-nn.yaml               ← uma disciplina por arquivo, com os nós aninhados
  grandezas/GRZ-nnnn-*.yaml, CST-nnnn-*.yaml
  disciplinas/TX-nn/conceitos/       ← CPT
  disciplinas/TX-nn/equacoes/        ← EQ
  disciplinas/TX-nn/modelos/         ← MOD
  disciplinas/TX-nn/deducoes/        ← texto longo em Markdown (não é entrada)
  propriedades/                      ← PRP (metadados; os números são gerados)
  regras/<motor>/                    ← RIN, uma pasta por motor (diagnostico/ …)
  causais/                           ← CAU
  oportunidades/                     ← OPO
  validacao/casos/                   ← CV
  campo/                             ← EXP, curadas e anônimas
  funcionalidades/                   ← FUN
  itens/                             ← itens de aplicação: sem esquema até a etapa C do BCCT-05
```

O nome do arquivo começa pelo ID (`EQ-0001-clausius-clapeyron.yaml`). Fontes e taxonomia usam exatamente `<ID>.yaml`. Nas pastas `disciplinas/TX-nn/`, o `no_principal` da entrada é da mesma disciplina. Nas pastas `regras/<motor>/`, o campo `motor` é o nome da pasta.

`PB` (investigações) e `FB` (frentes) do Programa B não têm pasta: continuam nas tabelas do [BCCT-11](../docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md).

## Como validar

```bash
npm run bcct
```

O comando roda os testes de `tests/bcct/`. Eles também rodam em `npm test`. O validador fica em [`tools/bcct/validador.ts`](../tools/bcct/validador.ts) e faz, arquivo por arquivo:

1. leitura do YAML 1.2, recusando chave repetida (datas continuam texto);
2. pasta e nome do arquivo segundo o §5.1;
3. esquema JSON do tipo (Ajv, draft 2020-12, modo estrito);
4. regras que o esquema não expressa bem:
   - relação fora da lista fechada, relação inversa ou gerada escrita à mão, origem e alvo de cada relação;
   - histórico com versões crescentes, a última igual a `versao`;
   - regra `RIN` formalizada (E3) que declara `deriva_de` uma `CAU`;
   - caso `CV` cujo propósito (verificação ou validação) bate com a relação (`verifica` ou `valida`);
   - código dos nós da taxonomia que estende o do pai em um nível.

Cada erro traz o arquivo, o ID, o ponteiro JSON do campo e uma mensagem em português.

## Regras principais dos esquemas

- **IDs** (BCCT-12 §4.2): largura mínima, não máxima (`EQ-0001`, `EQ-10000`), sem zero à esquerda além da largura. A chave de fonte é mnemônica (`GOSNEY-OLAMA-1975`) e não pode ter forma de ID.
- **Estado do conhecimento** (BCCT-12 §4.6), em eixos separados que não se somam:
  - escritos à mão:
    - conteúdo (E0 a E3);
    - validação científica (VC0 a VC3);
    - autorização (A0, A1, AL);
  - gerados pelo compilador e recusados no arquivo: execução e uso.
- **Portas de autorização:**
  - A1 exige revisão R2 ou R3, classe (S, C ou I) e decisão do Júlio (data, ficha, limites de aplicação).
  - Classe S exige E3, e também VC1 ou natureza consolidada.
  - Classe C exige E3, ficha, e VC1 ou mais; a alternativa é heurística de campo com limites de aplicação explícitos (P-07).
  - Natureza `nao-validado` ou `hipotese` implica VC0.
  - Situação “Aprovada” exige A1; “Validada” exige VC1 ou mais.
- **Legado com inconsistência conhecida** (AL): as pendências (`ACH`, `LAC`, `PQ`) ficam em `estado.pendencias`, e com pendência a validação fica em VC0. Lista ausente ou vazia quer dizer “nenhuma pendência registrada”, não “conferido”.
- **Acúmulo documental**: uma entrada pode chegar a E3 sem A1. A autorização para uso operacional não limita o registro do conhecimento.
- **Regras por tipo:**
  - **conceito** `CPT`: perfil de 28 aspectos em 10 facetas (BCCT-06 §11); o aspecto 27, fontes, é o campo comum `fontes`.
  - **equação** `EQ` e **modelo** `MOD`: em E3, formas, variáveis com grandeza e unidade, e domínio de validade.
  - **causa** `CAU`: `evidencias_contra` é obrigatório, mesmo vazio; sem mecanismo, a natureza não pode ser consolidada.
  - **caso de validação** `CV` com propósito de validação: exige independência experimental ou de campo.
  - **propriedade** `PRP` derivada do REFPROP: sem licença conferida, não pode apontar arquivo de dados (P-04).
  - **experiência de campo** `EXP`: não tem campos pessoais e exige consentimento.
  - **oportunidade** `OPO`: segue os estados do BCCT-11 §15.3 e exige os 11 campos a partir de “analisada”.

## Compilador (etapas K e K+, com a complementação final)

O validador vê um arquivo por vez. O compilador, em [`tools/bcct/compilador.ts`](../tools/bcct/compilador.ts), usa o validador como primeira passada e confere o registro inteiro. Cada diagnóstico tem nível (erro, aviso, informação) e camada:

1. **estrutural:** ID repetido ou com a mesma identidade numérica; referência inexistente; inversas geradas; ciclos proibidos;
2. **matemática:** unidades e homogeneidade das expressões; identidade semântica das grandezas (a mesma dimensão não basta: espécie, unidades aceitas, unidades reservadas e proibidas, escala afim só em temperatura; [`grandezas.ts`](../tools/bcct/grandezas.ts));
3. **computacional:** casos `CV` executados, com identificador `CV-nnnn/<rótulo>` por caso e `CV-nnnn/<rótulo>/<saída>` por comparação; falhas classificadas (domínio, entrada inválida, implementação, computacional, configuração, inesperada); tolerâncias com tipo; independência do oráculo; evidências estruturadas (entrada, caso, função executada, módulo em que o motor JavaScript diz que ela foi definida, declaração, marcador da declaração, SHA-256 do arquivo, âmbito, oráculo, comparações; [`procedencia.ts`](../tools/bcct/procedencia.ts)); marcadores `// BCCT:` e IDs nos títulos de teste (estes, só rastreabilidade);
4. **científica:** classe de comparação de cada caso (verificação matemática, computacional ou cruzada; validação científica empírica, a única que sobe a VC); VC1, VC2 e VC3 pelos critérios cumulativos do BCCT-10 §1.3, com o escopo da evidência; domínios declarado, investigado, verificado e validado, e cobertura demonstrada só pelos pontos testados e pela interpolação declarada ([`dominios.ts`](../tools/bcct/dominios.ts)); registro de revisão para R2 e R3; fonte conferida; evidência contrária das `CAU`; hipóteses concorrentes;
5. **autorização:** execução e uso gerados; uso sem autorização; dependência computacional (`depende_de`, `deriva_de`) direta ou transitiva até entrada A0.

Passar numa camada não diz nada sobre a seguinte. Os IDs que não estão no registro (nós `TX`, itens `TER`…, `PQ`, `LAC`, `ACH`, `PB`, `FB`, `OPO`, fichas `F-nnn`) são resolvidos pelos documentos de governança ([`tools/bcct/catalogo.ts`](../tools/bcct/catalogo.ts)).

Para gravar o relatório em Markdown:

```bash
BCCT_RELATORIO=relatorio.md npx vitest run tests/bcct/compilador.test.ts
```

### Como escrever um caso `CV` que roda

- `entrada.executor` (ou `executor` em cada caso) é o nome de um executor registrado em [`tools/bcct/referencia/executores.ts`](../tools/bcct/referencia/executores.ts): a função de implementação, o módulo em que ela está, os argumentos na ordem da função e as portas de entrada e saída, cada uma com grandeza (`GRZ` com espécie, ou `null` quando a grandeza ainda não está registrada) e unidade. Nenhuma expressão é avaliada.
- Cada valor é `{valor: "<literal decimal>", unidade: <unidade>}`. O compilador confere a dimensão e a identidade (a unidade precisa ser uma das declaradas pela grandeza da porta: J/m³ não serve para pressão) e converte para SI em decimal exato.
- `rotulo`: letras sem acento, algarismos e hífens (`[A-Za-z0-9]+(-[A-Za-z0-9]+)*`), único no CV sem distinguir maiúscula. Rótulo repetido ou fora do formato impede a execução do CV inteiro.
- `saida_esperada.casos[]` tem o mesmo `rotulo`, e cada caso declara ao menos uma saída ou `recusa: true` (nunca os dois). A recusa só passa se o executor lançar `ErroDeDominio` ([`tools/bcct/referencia/erros.ts`](../tools/bcct/referencia/erros.ts)); outra exceção é falha, com a classe registrada.
- `tolerancia` tem só `padrao`, `por_caso: {<rotulo>: …}` e `justificativa`. Cada critério declara o `tipo`:
  - `computacional` (verificação): `{absoluta: n, unidade: u}`, `{relativa: r}`, os dois juntos (limite a + r·|esperado|) ou `{meio_ultimo_algarismo: true}`;
  - `erro-de-modelo` (verificação de aproximação): os mesmos, ou `{desvio_relativo_entre: [mín, máx]}`;
  - `incerteza-experimental` (validação): `{incerteza_da_referencia: {valor, unidade, natureza: padrao | expandida | a-confirmar, k}}`, com `k` obrigatório se a natureza for padrão.

  Valores finitos e não negativos; unidade da mesma grandeza da saída; com valor esperado zero, critério só relativo é recusado. Tolerância sem tipo, em prosa ou com chave desconhecida é erro.
- `independencia` dá a classe da comparação: `matematica` (verificação matemática), `implementacao` (verificação computacional), `modelo` ou `dados` (verificação cruzada), `experimento` ou `campo` (validação científica empírica). Caso de verificação com `experimento` ou `campo`, ou de validação com outro grau, é erro.
- Caso de validação em E2 ou E3 declara `escopo` (abrangência pontual, regional ou abrangente; grandezas; fluido; composição; estado físico; hipóteses; condições experimentais; versão do modelo; relação com o ajuste; condições de uso do app) e `dominio_investigado` (eixos com o nome das entradas e categorias, um valor por chave). Todo ponto executado precisa caber no domínio investigado. O compilador calcula a abrangência demonstrada e recusa a declarada que passe dela. Caso de verificação não tem escopo.
- Sem `cobertura`, a cobertura demonstrada são só os pontos testados. Com `cobertura.espacamento_maximo: {<entrada>: {valor, unidade, justificativa}}`, a região entre pontos vizinhos testados do mesmo caso conta quando a distância não passa do espaçamento (e, em mais de um eixo, todos os cantos da célula foram testados). Extrapolação nunca conta; ponto fora do domínio declarado da entrada fica listado à parte e não conta.
- O oráculo cita o script que gerou o esperado; o compilador confere que ele não importa o módulo testado.
- `// BCCT: <ID>` em `tools/bcct/referencia/` gera `implementado_em` de âmbito referência, que não conta como execução no app (X1). Cada entrada que o caso declara verificar ou validar precisa do marcador no bloco de comentário imediatamente acima da declaração da função executada; marcador em outro lugar do arquivo não liga a função à entrada. O módulo declarado no executor precisa ser o arquivo em que a função foi de fato definida (lido do motor JavaScript); se não for, o caso roda, mas não produz evidência.

### Regras acrescentadas na etapa L (correções da auditoria final da K+)

- **Cobertura com interpolação (AF-06):** a região entre pontos testados só conta como demonstrada se o caso `CV` estiver em revisão R1 ou acima; em R0 o compilador avisa (`cobertura-interpolacao-nao-revisada`) e conta só os pontos. Espaçamento máximo maior ou igual à largura do domínio declarado é erro (`cobertura-espacamento-sem-resolucao`); célula de interpolação mais larga que metade do domínio no eixo gera aviso (`cobertura-celula-ampla`).
- **`e_um` (AF-04 e AF-05):** a especialização entre grandezas exige a mesma dimensão (`e_um-dimensao-incompativel`) e espécies compatíveis (`e_um-especie-incompativel`).
- **Vocabulário de espécies (AF-03):** `especie` de `GRZ` é conferida contra o vocabulário de [`tools/bcct/grandezas.ts`](../tools/bcct/grandezas.ts), com sinônimos normalizados; espécie fora dele gera aviso (`especie-fora-do-vocabulario`).
- **Procedência (AF-01 e AF-02):** a função que rodou precisa ser a da declaração, conferida pela posição no código executado e não só pelo nome; declaração que diverge do executor é erro (`executor-declaracao-divergente`). A versão registrada da implementação cobre o fecho transitivo das importações locais (`fecho`), não só o arquivo da função.
- **Abrangência (AF-07 e AF-09):** a abrangência pontual, regional ou abrangente é calculada pelo compilador a partir das regiões cobertas e não só declarada; as regiões são enumeradas a partir dos pontos testados.

### Como declarar o domínio de validade de uma entrada

`dominio` (em `EQ`, `MOD` e `PRP`) é o domínio declarado: `variaveis` (eixos com nome, grandeza, unidade aceita e `intervalos` com limites abertos ou fechados, ou `valores` discretos; incerteza opcional), `categorias` (fluido, composição, região de fase, estado físico, condição operacional), `excluidas` (regiões onde a entrada não vale, com o motivo), `restricoes`, `condicoes_de_contorno` e `hipoteses` (texto, não mecanizado) e `fontes`. Declarar um domínio não demonstra nada: o estado compilado mostra à parte o domínio investigado pelos casos, o verificado e o validado ([`dominios.ts`](../tools/bcct/dominios.ts)).

### Como registrar uma revisão

R2 e R3 exigem um item em `revisoes` para a versão atual da entrada, com nível, revisor (nome, qualificação, vínculo), data, escopo, `versao_revisada`, evidências (fontes ou casos CV), decisão e, se houver, limitações e `independente`. O último registro da versão decide. Registro de IA não passa de R1. A identificação é documental, sem autenticação ([BCCT-06](../docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.7).

## Histórico de revisões

| Versão | Data | Mudança |
|---|---|---|
| 1 | 2026-12-09 | Etapa J: esquemas, vocabulário de relações, validador, testes e árvore sintética de exemplo. Relatório da etapa no [BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §2 |
| 2 | 2026-12-10 | Etapa K: entradas reais do piloto e seção do compilador, que substituiu “O que fica para a etapa K” (lista: ID repetido; ID citado que não existe; inversas; checagem dimensional; casos `CV`; relações geradas, tudo feito agora). Relatório no [BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §3 |
| 3 | 2026-12-10 | Etapa K+: títulos das seções passaram a citar a K+; camadas 3 a 5 do compilador reescritas (texto anterior: “3. computacional: casos `CV` executados; independência do oráculo; marcadores `// BCCT:` e IDs nos títulos de teste; 4. científica: evidência para VC; revisor humano para R2; fonte conferida; evidência contrária das `CAU`; hipóteses concorrentes; 5. autorização: execução e uso gerados; uso sem autorização”). Em “Como escrever um caso `CV`”, o vocabulário de tolerância sem tipo (`meio_ultimo_algarismo`, `absoluta`, `relativa` ou um número, `desvio_relativo_entre`; prosa avisada) foi substituído pelos tipos e regras da K+; rótulo, recusa e escopo novos. Seção nova “Como registrar uma revisão”. Relatório no [BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §4 |
| 4 | 2026-12-13 | Complementação final da K+ ([BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §5): títulos das seções citam a complementação; versões novas das `GRZ`, `PRP-0001` e `CV-0004`. Camadas 2 a 4 do compilador ampliadas (identidade das grandezas, procedência da evidência, classe de comparação, domínios e cobertura). Em “Como escrever um caso `CV`”: o executor passou a ter função, argumentos e portas com grandeza (texto anterior: “é o nome de uma função registrada em tools/bcct/referencia/executores.ts”; “O compilador confere a grandeza contra a do executor e converte para SI em decimal exato.”); o escopo admite “abrangente” calculado (texto anterior: “abrangência pontual ou regional”); itens novos sobre classe de comparação e cobertura; o marcador passou a ser o da declaração da função (texto anterior: “Cada entrada que o caso declara verificar ou validar precisa de marcador num módulo que ele executa.”). Seção nova “Como declarar o domínio de validade de uma entrada” |
| 5 | 2026-12-17 | Etapa L ([BCCT-14](../docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §6): título de “O que existe hoje” passou a citar a L (antes: “etapas J, K e K+, com a complementação final da K+”); parágrafo da etapa L (taxonomia gerada, Observatório, `WAGNER-PRUSS-1993` v2); nova seção “Regras acrescentadas na etapa L” com as correções AF-01 a AF-07 e AF-09 |
