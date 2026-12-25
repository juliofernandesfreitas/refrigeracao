# BCCT-14 · Relatório de execução da Fase 1

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1 · 2026-12-09

| Campo | Valor |
|---|---|
| Situação | Etapa J executada e apresentada ao Júlio; etapas K, L e R não iniciadas |
| Origem | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): autorização da Fase 1 do [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3 |
| Código alterado | Nenhum código do app. Etapa J: `bcct/`, `tools/bcct/`, `tests/bcct/`, `tests/fixtures/bcct/`; `yaml` nas devDependencies; script `npm run bcct` |

---

## 0. Como ler

A Fase 1 tem quatro etapas, executadas uma por vez: **J** (esquemas e infraestrutura do registro), **K** (piloto com conhecimento real), **L** (taxonomia estruturada e Observatório) e **R** (bancada independente de validação). Ao fim de cada uma, o Júlio recebe:

- os arquivos criados;
- os testes executados e os resultados;
- as limitações;
- os critérios de aceitação atendidos.

A etapa seguinte só começa depois dessa apresentação ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.8). Este documento guarda essas apresentações, uma seção por etapa. Nesta versão só a seção 2 (etapa J) está preenchida.

Este relatório foi escrito por IA (Claude Code), revisão R0, e não é fonte científica. A etapa J não registrou conhecimento: criou a estrutura que vai recebê-lo. Um arquivo aceito pelo validador está **bem formado**, o que não quer dizer **conhecimento validado** (diretriz, item 9; [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1).

---

## 1. Autorização e condições

O Júlio aprovou a segunda revisão em 2026-12-09 (decisões P-01 a P-10 e ajustes pontuais, registrados no [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7 e §8) e autorizou a Fase 1 com estas condições:

1. Começar exclusivamente pela etapa J.
2. Infraestrutura mínima, escalável e extensível, sem alterar as funcionalidades operacionais existentes.
3. Não recriar componentes desnecessariamente.
4. Não avançar para a etapa K sem apresentar os resultados da J.
5. Ecossistema de Adegas pausado; plano do [PR #92](https://github.com/juliofernandesfreitas/refrigeracao/pull/92) intacto.
6. Nenhuma nova reformulação geral do planejamento, salvo impedimento arquitetural real.

---

## 2. Etapa J · Esquemas e infraestrutura do registro

### 2.1 O que a etapa pedia

Linha J da Fase 1 ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3):

| Entregável | Critério de aceitação | Não toca |
|---|---|---|
| Esquemas JSON de todos os tipos, inclusive `CAU`, `OPO` e os campos de estado; pasta `bcct/` | Os esquemas validam os exemplos do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) (§4.5, §5.3) | App, telas, cálculos |

### 2.2 Arquivos criados

| Caminho | O que é |
|---|---|
| `bcct/esquemas/comum.schema.json` | Definições comuns a todos os tipos (ver a lista logo abaixo) |
| `bcct/esquemas/relacoes.json` | As 20 relações do BCCT-12 §4.3, com inversas, simétricas, geradas, origem e alvo |
| `bcct/esquemas/<tipo>.schema.json` (14 arquivos) | Um esquema por tipo: `cpt`, `eq`, `mod`, `prp`, `grz`, `cst`, `rin`, `cau`, `cv`, `exp`, `fun`, `opo`, `tx`, `fonte` |
| `bcct/README.md` | Guia do registro: pastas, como validar, regras principais, o que fica para a K |
| `tools/bcct/validador.ts` | Validador do registro, arquivo por arquivo (seção 2.3) |
| `tests/bcct/esquemas.test.ts` | Esquemas contra as tabelas do BCCT-12 (8 testes) |
| `tests/bcct/exemplos.test.ts` | Exemplos do BCCT-12 §4.5, §5.3 e §5.5 (4 testes) |
| `tests/bcct/regras.test.ts` | O que cada regra aceita e recusa, por tipo (43 testes) |
| `tests/bcct/registro.test.ts` | Validação de uma árvore inteira e das quebras de layout (10 testes) |
| `tests/bcct/amostras.ts` | Amostras mínimas sintéticas, uma por tipo |
| `tests/fixtures/bcct/registro-exemplo/` | Uma entrada **sintética** de cada tipo (14 arquivos YAML e um README), nas pastas do BCCT-12 §5.1 |

O `comum.schema.json` define:

- os padrões de ID ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.2);
- a natureza do conhecimento ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6);
- a revisão (R0 a R3) e a situação;
- os eixos de estado e as portas de autorização ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6), inclusive P-04, P-07 e o legado com pendências;
- o histórico, as relações e a referência a fonte.

Arquivos de configuração alterados: `package.json` e `package-lock.json`. Entraram a devDependency `yaml` e o script `"bcct": "vitest run tests/bcct"`.

Componentes reaproveitados, sem recriar: o `ajv`, que o projeto já usa para validar JSON Schema nos testes, e o `vitest`. O único pacote novo é o `yaml`, porque o registro é escrito em YAML (decisão D-04) e o projeto não tinha leitor de YAML.

### 2.3 Como o validador funciona

Para cada arquivo da pasta `bcct/` (ou de outra raiz passada a ele), o validador:

1. **Lê o YAML 1.2.** Recusa chave repetida, e datas continuam texto, sem virar objeto de data.
2. **Confere a pasta e o nome** pelo BCCT-12 §5.1:
   - o tipo do ID tem de ser o da pasta;
   - o nome do arquivo começa pelo ID;
   - em `disciplinas/TX-nn/`, o `no_principal` é da mesma disciplina;
   - em `regras/<motor>/`, o campo `motor` é o nome da pasta.
3. **Aplica o esquema JSON do tipo** com o Ajv em modo estrito.
4. **Aplica as regras que o esquema não expressa bem:**
   - relações fora da lista fechada são recusadas, e também a inversa ou a gerada escrita à mão; origem e alvo são conferidos onde o §4.3 os define;
   - o histórico tem versões crescentes, e a última é a versão da entrada;
   - uma `RIN` formalizada (E3) declara `deriva_de` uma `CAU`;
   - num `CV`, o propósito (verificação ou validação) concorda com a relação usada (`verifica` ou `valida`);
   - na taxonomia, o código de cada nó estende o do pai em exatamente um nível.

Cada erro traz o arquivo, o ID, o ponteiro do campo e uma mensagem em português. Arquivos Markdown e a pasta `esquemas/` não são tratados como entradas.

O validador roda nos testes (`npm test`, `npm run bcct`). Nada dele entra no app. O `dist/` do build não tem nenhuma referência à BCCT.

### 2.4 Decisões de projeto tomadas na etapa

Escolhas que os documentos não fixavam, ou fixavam só por exemplo. Cada uma pode ser revista.

| # | Decisão | Por quê |
|---|---|---|
| J-1 | JSON Schema draft 2020-12, um arquivo por tipo, com um esquema comum | É o padrão que o projeto já valida com o Ajv. Um tipo novo é um arquivo novo, sem mexer nos outros |
| J-2 | `$id` dos esquemas em `https://bcct.invalid/esquemas/` | O domínio `.invalid` é reservado (RFC 2606) e nunca resolve. Os esquemas não dependem de rede |
| J-3 | Os eixos de estado ficam em `estado`. À mão: `conteudo` (E0–E3), `validacao` (VC0–VC3), `autorizacao` (A0, A1, AL). `execucao` e `uso` são recusados no arquivo | Os documentos definem execução e uso como gerados pelo compilador ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6). Escritos à mão, iam divergir do código |
| J-4 | Com A1, são obrigatórias a `classe` (S, C ou I) e a `decisao`, com `por: Júlio`, data e, conforme a classe, ficha e limites de aplicação. Sem A1, as duas são recusadas | Regra de ouro e P-07: só o Júlio autoriza, e a autorização fica rastreável no próprio arquivo |
| J-5 | A natureza é escrita sem acento e com hífen (`heuristica-de-campo`, `nao-validado`) | Valor de máquina estável; o rótulo com acento fica na interface |
| J-6 | `estado.pendencias` (`ACH`, `LAC`, `PQ`) só com AL. É opcional, e com pendência a validação fica em VC0. Ausente ou vazia quer dizer “nenhuma pendência registrada” | Ajuste pontual da terceira mensagem: o legado com inconsistência conhecida não é tratado como confiável |
| J-7 | `FUN`, `OPO` e `TX` não têm natureza, revisão nem eixos de estado | Não são afirmações científicas: uma é função do app, outra é oportunidade, a terceira é o mapa |
| J-8 | `acesso` da fonte com valores fechados (`direto`, `transcricao`, `citacao`, `alvo`), detalhe em `acesso_nota`; tipo `tese` acrescentado | O BCCT-05 §4.2 usava texto livre. `alvo` marca a fonte ainda não consultada (alvo de pesquisa). A diretriz pede teses entre as fontes prioritárias |
| J-9 | Taxonomia com um arquivo por disciplina e os nós aninhados, sem limite de profundidade | O BCCT-09 tem escala D aberta. Um arquivo por nó daria milhares de arquivos pequenos |
| J-10 | `causa`, `efeito` e `interacoes[].com` da `CAU` aceitam ID ou nome curto | Ainda não existe vocabulário de falhas e sintomas no registro; ele nasce no piloto (K) |
| J-11 | `PB` e `FB` ficam fora do registro | O BCCT-12 §5.1 não prevê pasta para eles. Continuam nas tabelas do [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) |
| J-12 | Os itens de aplicação (`itens/`) ainda não têm esquema. O validador **avisa** quando encontra um | O esquema deles é da etapa C do BCCT-05, que não foi autorizada. Avisar é melhor que aceitar calado |
| J-13 | `PRP` derivada do REFPROP sem `licenca_dos_dados.situacao: conferida` não pode apontar `arquivo` | P-04: nada derivado do REFPROP é publicado antes da conferência da licença |
| J-14 | `EXP` sem nenhum campo pessoal; local no máximo até cidade e UF; `consentimento: true` obrigatório | Privacidade por construção ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §7.6; LGPD) |
| J-15 | Fixtures com IDs da faixa 9000, títulos “sintético” e fontes inventadas, fora de `bcct/` | Nunca podem ser confundidas com entradas reais, que nascem na K |
| J-16 | Os nomes dos campos do cabeçalho ficam também numa lista que nunca falha (`camposBase`, `camposConhecimento`) | Quando um campo do cabeçalho falta, o Ajv descarta o resultado do cabeçalho inteiro e passaria a acusar os outros campos como “não permitidos”. A lista evita esse falso erro. Um teste mantém a lista igual aos campos declarados |
| J-17 | A lista de prefixos reservados fica em dois lugares: no esquema (a chave de fonte não pode ter forma de ID) e no validador (para classificar o alvo das relações) | Cada lado precisa dela. Um teste falha se as duas listas divergirem |

### 2.5 Testes executados e resultados

| Comando | Resultado |
|---|---|
| `npm run bcct` | 4 arquivos, **65 testes, todos passando** |
| `npm test` | 74 arquivos, **903 testes, todos passando** (838 que já existiam e 65 novos) |
| `npm run build` | Passa. O aviso de bloco maior que 500 kB vem do bundle do app, que esta etapa não alterou. Nenhuma referência à BCCT no `dist/` |
| Conferência dos links relativos de `docs/bcct/`, `bcct/README.md`, `CLAUDE.md` e `README.md` | Nenhum link quebrado |
| `git diff --name-only origin/main...HEAD` | Só documentos, `bcct/`, `tools/bcct/`, `tests/bcct/`, `tests/fixtures/bcct/`, `package.json` e `package-lock.json` |
| Verificação automática do GitHub e do Netlify no commit `001fc22` | Sem falha; as duas prévias do Netlify geradas |

O que os 65 testes cobrem:

| Grupo | Testes | O que protegem |
|---|---|---|
| Esquemas × documentos | 8 | Todos compilam em modo estrito. Cada prefixo da tabela do §4.1 tem esquema ou está na lista explícita de fora do registro. As 20 relações e as inversas batem com a tabela do §4.3. As listas auxiliares (J-16, J-17) não divergem |
| Exemplos do BCCT-12 | 4 | §5.3 `EQ-0001` aceito como está; §4.5 `CAU-0001` e §5.5 `ASHRAE-R-2022` (seção 2.6) |
| IDs | 4 | Largura mínima e números maiores; grafias recusadas; chave de fonte sem forma de ID; erro limpo quando falta campo do cabeçalho |
| Estados e autorização | 13 | Execução e uso recusados no arquivo; A1, classes S, C e I; só o Júlio autoriza; P-07; legado com pendência; acúmulo documental com A0; natureza; situação coerente com os eixos; histórico |
| Relações | 3 | Lista fechada; inversa e gerada recusadas; origem e alvo; relação consigo mesma |
| Conceito (`CPT`) | 4 | 10 facetas e 27 aspectos (o 27º, referências, é o campo comum `fontes`); aspecto inventado recusado; mínimos de E2 e E3 |
| Equação e modelo | 2 | Mínimos de E3; variável aponta para grandeza |
| Causal (`CAU`) | 5 | Evidências contrárias obrigatórias; independência de cada evidência; sem mecanismo não é “consolidado”; força ordinal, nunca probabilidade; tipos de interação |
| `RIN`, `CV`, `PRP`, `EXP`, `GRZ`/`CST`, `OPO`, `TX`, fonte | 12 | Ver as regras na seção 2.4 e no [`bcct/README.md`](../../bcct/README.md) |
| Registro inteiro | 10 | `bcct/` real sem erro; árvore de exemplo sem erro, com os 14 tipos; pasta, nome, tipo, disciplina e motor errados são acusados; YAML inválido ou com chave repetida; item sem esquema avisado; Markdown ignorado |

### 2.6 Critérios de aceitação

| Critério | Situação | Evidência |
|---|---|---|
| Os esquemas validam os exemplos do BCCT-12 §4.5 e §5.3 | **Atendido, com ressalva** | O `EQ-0001` do §5.3 é aceito exatamente como está no documento. O `CAU-0001` do §4.5 é um trecho que mostra só os campos próprios da `CAU`. Sozinho, faltam apenas os 7 campos comuns do §5.2, sem nenhum outro erro. Com eles, é aceito. O exemplo de fonte do §5.5, também um trecho, é aceito com os campos do BCCT-05 §4.2. Notas no §4.5 e no §5.5 do BCCT-12 avisam que os exemplos são trechos |
| Esquemas de todos os tipos, inclusive `CAU`, `OPO` e os campos de estado | **Atendido** | 14 esquemas de tipo e o comum. O teste do §4.1 falha se aparecer um tipo sem esquema |
| Pasta `bcct/` | **Atendido** | Criada com `esquemas/` e o guia. Sem entradas reais, como previsto |
| Não toca app, telas, cálculos | **Atendido** | Nenhum arquivo em `src/`, `netlify/`, `assets/` ou nos dados mudou; `src/atualizacao/` intacto |
| Infraestrutura mínima, escalável e extensível | **Atendido** | Um tipo novo é um esquema e uma linha no validador. O registro é um arquivo por entrada, e a largura do ID é mínima, não máxima, sem limite de quantidade |
| Sem recriar componentes | **Atendido** | `ajv` e `vitest` reaproveitados; só o leitor de YAML é novo |
| Adegas pausado | **Atendido** | PR #92 não foi tocado |

### 2.7 Limitações identificadas

1. **Um arquivo por vez.** As checagens que precisam do registro inteiro ficam para o compilador da etapa K:
   - ID repetido;
   - ID citado que não existe;
   - geração das relações inversas;
   - checagem dimensional das equações;
   - casos `CV` rodados contra o código;
   - relações geradas (`implementado_em`, `testado_por`).
2. **Sem entradas reais.** A pasta `bcct/` tem só os esquemas. A primeira entrada real, com fonte verificável, é da etapa K.
3. **Itens de aplicação sem esquema** (J-12), até a etapa C do BCCT-05.
4. **`CAU` com nomes curtos** (J-10), até existir o vocabulário de falhas e sintomas.
5. **Regras fora do esquema.** Quem abre os esquemas num editor de YAML vê só as regras do JSON Schema. As da seção 2.3, item 4, rodam só no validador.
6. **Forma, não conteúdo.** O validador não confere se uma equação está certa, se uma fonte diz o que a entrada afirma ou se uma página existe. Isso é revisão (R1 a R3) e validação (VC, etapa R).
7. **O conjunto reservado de casos `CV`.** O esquema marca `conjunto: reservado`, mas onde esses casos ficam guardados, para que quem escreve as regras não os veja, é decisão da etapa R.
8. **Desempenho do celular fora do escopo.** O validador roda só no computador de desenvolvimento. A suíte `npm run bcct` levou cerca de 1 s neste contêiner, medido pelo vitest. Isso não diz nada sobre o celular, que não roda o validador.

### 2.8 Inconsistências encontradas e corrigidas durante a etapa

| Onde | O que estava | Correção |
|---|---|---|
| [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §11.4 × [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) §15.3 | Estados das `OPO` diferentes nos dois documentos | §11.4 alinhado ao BCCT-11; o esquema `opo` usa os estados do BCCT-11. Texto anterior no histórico 2.1 do BCCT-12 |
| BCCT-12 §5.1 | `bcct/` “(proposto)”; taxonomia “TX-01 … TX-50”; governança “BCCT-00 a BCCT-12” | Pasta criada; TX-58, um arquivo por disciplina; BCCT-14 no índice |
| BCCT-12 §4.6 e §5.2 | Não dizia o que significa a lista de pendências ausente | “Ausente ou vazia quer dizer nenhuma pendência registrada” |
| [BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) §8, linha P-07 | “o esquema recusa A1 com VC0 sem esses três”, sem dizer a classe | “A1 de classe C (cálculo ou diagnóstico)”, que é o que o esquema faz. A classe I (informativa) não orienta decisão operacional |
| Teste do perfil do `CPT` | O nome do teste chamava as referências de 28º aspecto | São o 27º ([BCCT-06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11); o 28º é “pesquisas emergentes”. Nome corrigido e asserção acrescentada |

### 2.9 Impedimento arquitetural

Nenhum. A arquitetura do BCCT-12 coube nos esquemas sem reformulação. As escolhas da seção 2.4 completam o que os documentos deixavam em aberto, sem contrariar nenhuma decisão aprovada.

### 2.10 O que a etapa K recebe

- Um lugar e um formato para cada tipo de entrada, com o validador como primeira passada do compilador.
- A árvore sintética, que serve de molde de arquivo para cada tipo.
- A lista de checagens entre arquivos que a K precisa implementar (seção 2.7, item 1).

A etapa K **não foi iniciada**. Começa quando o Júlio liberar.

### 2.11 O que pedir a um revisor

Conferir, não concordar ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), item 6):

1. Os esquemas em `bcct/esquemas/` traduzem fielmente o BCCT-12 §4 e §5, o BCCT-06 §3.6, §3.8, §11 e §12 e o BCCT-11 §15?
2. As portas de autorização do `comum.schema.json` (classes S, C, I; P-07; AL) fazem o que o BCCT-12 §4.6 descreve, e só isso?
3. Alguma decisão da seção 2.4 contraria um documento aprovado?
4. Há regra documentada que nem o esquema nem o validador conferem, sem estar listada na seção 2.7?

---

## 3. Etapas K, L e R

| Etapa | Situação em 2026-12-09 |
|---|---|
| K · Piloto | Não iniciada; espera a liberação do Júlio |
| L · Taxonomia e Observatório | Não iniciada |
| R · Bancada de validação | Não iniciada |

---

## 4. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: relatório da etapa J |
