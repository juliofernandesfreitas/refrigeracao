# BCCT-14 · Relatório de execução da Fase 1

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 2 · 2026-12-10

| Campo | Valor |
|---|---|
| Situação | Etapas J e K executadas e apresentadas ao Júlio; etapas L e R não iniciadas |
| Origem | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): autorização da Fase 1 do [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3 |
| Código alterado | Nenhum código do app. Etapa J: `bcct/`, `tools/bcct/`, `tests/bcct/`, `tests/fixtures/bcct/`; `yaml` nas devDependencies; script `npm run bcct`. Etapa K: entradas em `bcct/`, compilador e implementações de referência em `tools/bcct/`, testes em `tests/bcct/` |

---

## 0. Como ler

A Fase 1 tem quatro etapas, executadas uma por vez: **J** (esquemas e infraestrutura do registro), **K** (piloto com conhecimento real), **L** (taxonomia estruturada e Observatório) e **R** (bancada independente de validação). Ao fim de cada uma, o Júlio recebe:

- os arquivos criados;
- os testes executados e os resultados;
- as limitações;
- os critérios de aceitação atendidos.

A etapa seguinte só começa depois dessa apresentação ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.8). Este documento guarda essas apresentações, uma seção por etapa: seção 2 (etapa J) e seção 3 (etapa K).

Este relatório foi escrito por IA (Claude Code), revisão R0, e não é fonte científica. A etapa J não registrou conhecimento: criou a estrutura que vai recebê-lo. A etapa K registrou as primeiras entradas reais, todas em R0 e A0. Um arquivo aceito pelo validador está **bem formado**, o que não quer dizer **conhecimento validado** (diretriz, item 9; [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §1).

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

## 3. Etapa K · Piloto científico

### 3.1 O que a etapa pedia

Autorização do Júlio de 2026-12-10, “BCCT — Autorização da Etapa K: Piloto Científico”. Pedidos:

1. Conferir a etapa J (esquemas, validador, IDs, relações, estados, autorização, testes, compatibilidade com a arquitetura) e reexecutar os testes, sem refazer a auditoria.
2. Criar o primeiro núcleo de conhecimento real, rastreável e legível por máquina:
   - Clausius-Clapeyron (`EQ-0001`), um conceito, um modelo físico e uma propriedade termofísica;
   - duas grandezas e uma constante;
   - uma `RIN`, uma `CAU`, um `CV` e uma `OPO`;
   - as fontes, priorizando PB-006, PB-066 e PB-001.
3. Ir ao nível de profundidade do BCCT-06, separando com rigor a forma geral de Clapeyron das aproximações de Clausius-Clapeyron.
4. Consultar as fontes de fato. O que não foi consultado fica como alvo de pesquisa.
5. Fazer um compilador que reaproveita a J, com testes de conformidade em cinco níveis separados: estrutural, matemático, computacional, científico e autorização.
6. Representar causa, efeito, evidência a favor e contra e hipóteses concorrentes, sem motor de inferência e sem peso apresentado como probabilidade.
7. Analisar uma `OPO` sem implementá-la.
8. Relatório aqui, documentos de governança atualizados e o pacote `BCCT-ETAPA-K.zip` para auditoria externa.

Restrições: só a etapa K; nada de L ou R; nenhuma funcionalidade, interface, algoritmo, fórmula ou regra do app alterada; nenhum motor de inferência; Adegas pausado e PR #92 intacto; nada autorizado automaticamente.

### 3.2 Conferência da etapa J

| Item | Como foi conferido | Resultado |
|---|---|---|
| Testes da J | `npm install` (faltava o pacote `yaml` no contêiner) e `npm run bcct` antes de qualquer mudança | 4 arquivos, 65 testes passando. `npm test` de linha de base: 74 arquivos, 903 testes passando |
| Esquemas JSON e `relacoes.json` | As 40 entradas reais passam pelo validador da J sem mudança nos esquemas | Nenhum erro. Nenhum esquema foi alterado |
| Validador | É chamado sem mudança como primeira passada do compilador (`criarValidador().validarRegistro`) | `tools/bcct/validador.ts` não foi alterado |
| IDs | Largura mínima e forma normal | O esquema já recusa a mesma identidade com outra largura (`GRZ-00012`); o compilador confirma com `id-colisao` (teste) |
| Relações semânticas | As 20 do vocabulário, com inversas e simétricas | O compilador gera as inversas; nenhuma relação nova foi necessária |
| Estados e autorização | Portas do `comum.schema.json` (A1 exige R2 ou R3, classe e decisão do Júlio; AL; P-07) | Preservadas. Todo o piloto ficou em A0 |
| Compatibilidade com a arquitetura | BCCT-12 §5 (pastas, formato, marcadores), §7.9 (independência) | Tudo coube no layout do §5.1. Nada da base entra no bundle (conferido no `dist/`) |

Dois testes da J mudaram, porque descreviam um estado que deixou de valer:

- `tests/bcct/registro.test.ts`: esperava zero entradas em `bcct/`. Agora espera ao menos uma; a contagem por tipo está no teste do compilador.
- `tests/bcct/exemplos.test.ts`: três títulos citavam `EQ-0001` e `CAU-0001` dos exemplos ilustrativos do BCCT-12. Com o compilador, um ID no título gera `testado_por`, e o `CAU-0001` real é outra relação (não condensáveis → pressão de condensação, não falta de fluido → superaquecimento). Os títulos passaram a dizer “exemplo ilustrativo”; o corpo dos testes não mudou.

**Impedimento técnico:** nenhum. Nenhum componente da J foi recriado.

### 3.3 Entradas reais criadas

Todas foram escritas com a fonte aberta, salvo onde a própria entrada diz “a confirmar”. Revisão R0 (autor IA, sem revisão humana) e autorização A0 em todas.

| ID | O que é | Natureza | E | VC | Papel no piloto |
|---|---|---|---|---|---|
| `EQ-0001` | Equação de Clapeyron e aproximações de Clausius-Clapeyron, quatro formas, dedução em `deducoes/EQ-0001.md` | consolidado (forma geral); modelo aproximado (formas de Clausius-Clapeyron) | E3 | VC0 | Equação pedida |
| `CPT-0001` | Equilíbrio líquido-vapor de substância pura, com as 10 facetas do perfil | consolidado | E3 | VC0 | Conceito |
| `MOD-0001` | Pressão de vapor de Clausius-Clapeyron com h_lv constante (ln P linear em 1/T) | modelo aproximado | E3 | VC0 | Modelo físico; `usado_por TER-002` |
| `PRP-0001` | Saturação da água pela IAPWS SR1-86(1992), com implementação de referência | correlação empírica | E3 | **VC1** | Propriedade termofísica |
| `GRZ-0001`, `GRZ-0002` | Pressão absoluta, temperatura termodinâmica | consolidado | E2 | VC0 | As duas grandezas pedidas |
| `CST-0001` | Constante molar dos gases, exata no SI de 2019 | consolidado | E2 | VC0 | Constante |
| `RIN-0001` | Subresfriamento e pressão de condensação acima do esperado sugerem não condensáveis; força **fraca** | correlação empírica | E3 | VC0 | Regra |
| `CAU-0001` | Não condensáveis aumentam a pressão de condensação | modelo aproximado | E3 | VC0 | Relação causal |
| `CV-0001` a `CV-0004` | Três verificações e uma validação (seção 3.7) | consolidado | E3 | VC0 | Casos |
| `OPO-0001` | Faixa de incerteza junto de SA, SR, DTD e CTOA, **analisada** com os 11 campos | — | — | — | Oportunidade |

Entradas auxiliares, cada uma necessária a uma entrada pedida:

| ID | Por que é necessária |
|---|---|
| `EQ-0002` (gás ideal, R_esp = R/M) | É a hipótese que separa Clausius-Clapeyron de Clapeyron; o `CV-0002` a verifica pelo fator Z'' |
| `GRZ-0003`, `GRZ-0004`, `GRZ-0005`, `GRZ-0010`, `GRZ-0011`, `GRZ-0012` | Grandezas das variáveis das equações (massa molar, grandeza molar por temperatura, massa específica, entalpia específica, volume específico, constante específica). Sem elas a checagem dimensional não roda. A numeração segue o exemplo do BCCT-12 §5.3 |
| `CAU-0002` a `CAU-0005` | Representam a evidência discriminante e as hipóteses concorrentes da `RIN-0001` (sobrecarga de fluido, baixa vazão de ar no condensador). `CAU-0003` a `CAU-0005` ficam em E1, só para isso |

Ao todo, 25 entradas de conhecimento e 15 fontes: mais que as “cerca de 10” do BCCT-13 §6.3, pelas auxiliares acima.

### 3.4 Clapeyron × Clausius-Clapeyron

Resumo do que está na `EQ-0001` e na dedução (`bcct/disciplinas/TX-07/deducoes/EQ-0001.md`):

| Forma | Hipóteses | Validade | Consequência computacional | Erro medido na água (`CV-0002`) |
|---|---|---|---|---|
| Clapeyron, geral: dP/dT = h_lv / (T·(v_v − v_l)) | Equilíbrio de fases de substância pura (critério de Maxwell), deslocamento ao longo da coexistência | Do ponto triplo ao crítico; no crítico, 0/0 com dP/dT finita | Precisa de h_lv, v_v e v_l; a forma resolvida para h_lv vale até no ponto crítico (h_lv = 0) | Nenhum erro de modelo; o `CV-0001` confere a implementação dentro do arredondamento da tabela |
| Clausius-Clapeyron, diferencial | + v_l ≪ v_v e vapor ideal (`EQ-0002`) | Longe do ponto crítico | Só P, T e h_lv. A razão exata para a forma geral é Z''·(1 − v_l/v_v) | −0,054 % (273,16 K) e −1,59 % (373,1243 K), por falta |
| Clausius-Clapeyron, integrada (`MOD-0001`) | + h_lv constante | Intervalos curtos | Duas constantes por intervalo e uma exponencial: boa para interpolar entre nós próximos, ruim para extrapolar | De 273,16 K a 373,1243 K: +22,6 % (h_lv em T1), −27,0 % (h_lv em T2), −5,4 % (média) |

A interpolação ln P × 1/T do app (`TER-002`, em `src/core/saturacao.ts`) usa a forma funcional da integrada entre nós de 1 K. O piloto só registra essa ligação (`MOD-0001 usado_por TER-002`); nenhum código foi alterado, e o erro dessa interpolação por fluido é pendência do Programa A (seção 3.11).

### 3.5 Registro das fontes

| Chave | Tipo | Ano | Acesso | F | DOI ou ISBN | Hash do arquivo |
|---|---|---|---|---|---|---|
| `IAPWS-SR1-86-1992` | norma | 1992 | direto | F4 | — | sim |
| `IAPWS-R6-95-2018` | norma | 2018 | direto | F4 | — | sim |
| `IAPWS-G5-01-2026` | norma | 2026 | direto | F4 | — | sim |
| `SAUL-WAGNER-1987` | artigo | 1987 | direto | F5 | 10.1063/1.555787 | sim |
| `WAGNER-PRUSS-1993` | artigo | 1993 | direto | F5 | 10.1063/1.555926 | sim |
| `OSBORNE-STIMSON-GINNINGS-1939` | artigo | 1939 | direto | F5 | 10.6028/jres.023.008 | sim |
| `OSBORNE-STIMSON-GINNINGS-1939-B` | artigo | 1939 | direto | F5 | — | sim |
| `NIST-IR-7350-2006` | relatório técnico (tipo `artigo` no esquema) | 2006 | direto | F5 | 10.6028/NIST.IR.7350 | sim |
| `BIPM-SI-2019` | norma | 2019 | direto | F4 | 10.59161/AUEZ1291; ISBN 978-92-822-2272-0 | sim |
| `CODATA-2022` | base de dados | 2022 | direto | F5 | — | sim |
| `JCGM-100-2008` | norma | 2008 | direto | F4 | — | sim |
| `GUILDNER-JOHNSON-JONES-1976` | artigo | 1976 | por citação (IAPWS G5, ref. [17]) | F4 | — | não |
| `CALLEN-1985` | livro | 1985 | **alvo** | — | — | não |
| `ASHRAE-SE-2004` | handbook | 2004 | **alvo** | — | — | não |
| `JCGM-101` | norma | a confirmar | **alvo** | — | — | não |

Cada arquivo em `bcct/fontes/` registra autor, título, edição, URL, local das citações, metodologia, domínio, evidência, independência e licença. As páginas citadas nas entradas foram conferidas no PDF. Um local que não foi conferido aparece como “a confirmar”, e o compilador recusa entrada além de E0 apoiada só nesses (`sem-fonte-conferida`).

Prioridades pedidas:

- **PB-006** (Clausius-Clapeyron com dedução completa): atendido com fontes primárias (IAPWS, Saul e Wagner, Osborne e colegas). Callen, Moran e Shapiro e Çengel e Boles, que o BCCT-11 lista, não foram consultados; Callen ficou como alvo.
- **PB-066** (estrutura matemática): premissas da dedução (critério de Maxwell, dg = −s dT + v dP, transformada de Legendre) citadas da IAPWS-95, pp. 12 e 15. O tratamento de livro-texto (Callen) fica como alvo.
- **PB-001** (propagação de incerteza): GUM consultado (JCGM 100, eq. 10, usada na `OPO-0001`). JCGM 101 (Monte Carlo, PB-068) ficou como alvo, sem ano conferido.

Nenhuma resposta de IA foi usada como fonte nem como validação.

### 3.6 Compilador

| Arquivo | Função |
|---|---|
| `tools/bcct/compilador.ts` | Compila o registro inteiro e gera o relatório em Markdown |
| `tools/bcct/unidades.ts` | Leitor de unidades (SI, prefixos, °C afim, expoentes) e conversão em decimal exato |
| `tools/bcct/dimensoes.ts` | Checagem dimensional das expressões por um analisador recursivo, sem `eval` |
| `tools/bcct/catalogo.ts` | Catálogo dos IDs definidos nos documentos de governança: nós TX do BCCT-09, itens `TER`… do BCCT-04, `PQ`, `LAC`, `ACH`, `PB`, `FB`, `OPO` e fichas `F-nnn` |
| `tools/bcct/referencia/executores.ts` | Registro explícito das funções que os casos `CV` podem chamar, com unidades das entradas e das saídas |
| `tools/bcct/referencia/clapeyron.ts` | Implementação de referência da `EQ-0001` e do `MOD-0001` |
| `tools/bcct/referencia/iapws-sr1-86.ts` | Implementação de referência da `PRP-0001`; recusa T fora de 273,16 K a 647,096 K |
| `tools/bcct/oraculos/clapeyron_iapws.py` | Gerador independente dos valores esperados (Python, `decimal` com 40 dígitos), que não importa nada de `referencia/` |

O que o compilador confere, por camada:

| Camada | Checagens |
|---|---|
| 1. Estrutural | Validador da J; ID duplicado e colisão de forma; referência inexistente (relação, fonte, campo, texto); inversas e simétricas; relação repetida; ciclos proibidos em `depende_de`, `deriva_de`, `caso_particular_de`, `e_um`, `parte_de`, `substitui`, `aproxima` e na família de dependência; arquivo de dedução, script gerador e hash; `RIN` coerente com as `CAU` de que deriva; título da `OPO` igual ao do BCCT-10 |
| 2. Matemática | Unidade SI e fatores das grandezas; unidade das variáveis, da constante e dos casos contra a grandeza; homogeneidade das formas (soma, `ln` e `exp` de argumento adimensional, expoente numérico). Toda mensagem diz que consistência dimensional não prova validade física |
| 3. Computacional | Execução dos casos `CV` com tolerância declarada; recusa fora do domínio; independência do oráculo (circular ou dependente do módulo testado); marcadores `// BCCT:` (`implementado_em`) e IDs nos títulos de teste (`testado_por`); casos listados × relações dos `CV` |
| 4. Científica | `VC1` ou mais exige um `CV` de validação, de independência experimento ou campo, que passe; `VC3` exige campo; R2 ou mais exige revisor humano no histórico; fonte conferida; `CAU` sem evidência contrária (erro em E2 ou mais, aviso em E0 e E1); índice estático de hipóteses concorrentes; ciclos causais informados como realimentação possível, não como erro |
| 5. Autorização | X e U gerados; código do app marcado com entrada em A0 é erro; `usado_por` com A0 é aviso para o Júlio; AL sem uso é erro; A1 que depende de A0 é aviso; X1 exige E3 |

Segurança: nenhuma expressão é avaliada; os casos chamam só funções do registro de executores, e nomes de executor, entrada e saída só alcançam chaves próprias (nunca `constructor` ou `__proto__`); nenhum caminho lido de YAML é importado ou executado, e caminho de oráculo com `..` é recusado; os valores dos casos são literais decimais conferidos por expressão regular antes da conversão.

### 3.7 Testes executados e resultados

| Comando | Resultado |
|---|---|
| `npm run bcct` | 6 arquivos, **112 testes passando** (65 da J e 47 novos) |
| `npm test` | 76 arquivos, **950 testes passando** (903 da linha de base e 47 novos) |
| `npm run build` | Passa. O aviso de bloco maior que 500 kB é do bundle do app, que não mudou. Nenhuma referência à BCCT no `dist/` |
| Compilador sobre `bcct/` | 40 entradas, **0 erros, 5 avisos** (seção 3.10); 179 arestas (15 explícitas, 68 implícitas, 83 inversas, 13 geradas) |
| `python3 -I tools/bcct/oraculos/clapeyron_iapws.py` | Reproduz as diferenças, os limites e as faixas gravados nos `CV-0001` e `CV-0002` |

Casos `CV`, todos executados pelo compilador:

| Caso | Propósito e independência | O que compara | Resultado |
|---|---|---|---|
| `CV-0001` | verificação · implementação | h_lv = T·dP/dT·(v'' − v') contra h'' − h' da Tabela 1 do SR1-86 | 3 de 3 passam: +40 J/kg (limite 53), −278 J/kg (limite 369), 0 no ponto crítico |
| `CV-0002` | verificação · modelo | Formas de Clausius-Clapeyron contra a Tabela 1; a faixa da diferencial vem da identidade Z''·(1 − ρ''/ρ'), calculada com dados que o executor não usa | 5 de 5 passam, com os erros da seção 3.4 |
| `CV-0003` | verificação · implementação | Implementação de referência contra os 30 valores da Tabela 1, dentro de meio algarismo do último dígito; 273,15 K e 647,1 K recusados | 5 de 5 passam |
| `CV-0004` | **validação · experimento** | p(273,16 K) contra a medição de Guildner, Johnson e Jones, (611,657 ± 0,010) Pa | Passa. Sustenta a VC1 da `PRP-0001`, só para a pressão de vapor |

O que os 47 testes novos cobrem:

| Grupo | Testes | Pedido da etapa que atendem |
|---|---|---|
| Unidades e dimensões (`dimensoes.test.ts`) | 12 | Unidades compostas, °C afim, conversão exata, recusa de unidade inválida; homogeneidade das quatro formas; equação inconsistente; soma incompatível; `ln` de grandeza; variável não declarada; texto de código recusado sem execução |
| Registro real (`compilador.test.ts`) | 10 | Compila sem erro; avisos esperados; `CV` executados (comparação numérica com referência independente, contorno no ponto crítico, recusa fora do domínio); cinco níveis separados; relações geradas; inversas; hipóteses concorrentes; relatório determinístico |
| Utilidades | 2 | Forma normal de ID; meio algarismo |
| Casos inválidos, numa cópia alterada do registro | 23 | Controle sem mudança; ID duplicado; colisão; referência inexistente; dimensão errada; grandeza incompatível (variável, constante, caso); fator errado; `CAU` sem evidência contrária; conhecimento sem autorização; implementado sem verificação; marcador e teste com ID inexistente; fora do domínio; caso particular em °C; saída alterada; oráculo dependente e circular; VC sem evidência e com caso falhando; tolerância em prosa; executor inexistente e nomes de propriedade herdada (`constructor`, `toString`); R2 sem revisor; ciclo inválido × ciclo causal; regra incoerente; fonte só alvo |

### 3.8 Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| K-1 | Numeração das grandezas pelo exemplo do BCCT-12 §5.3 (`GRZ-0001`, `0002`, `0010`, `0011`, `0012`); auxiliares em `0003` a `0005` | Mantém o exemplo aprovado legível contra o registro real |
| K-2 | O `EQ-0001` real substitui o exemplo do §5.3, que continua lá como ilustração. O `CAU-0001` real é outra relação; nota no BCCT-12 §4.5 | O exemplo da §4.5 era ilustrativo; a primeira relação causal com fonte conferida foi a de não condensáveis (NISTIR) |
| K-3 | Natureza por forma na `EQ-0001` | A forma geral é consolidada; as formas de Clausius-Clapeyron são modelo aproximado. Uma só natureza esconderia a diferença pedida |
| K-4 | Implementações de referência ficam em `tools/bcct/referencia/`; seu `implementado_em` tem âmbito “referência” e **não** gera X1. X1 exige marcador em `src/` ou `netlify/` e verificação | X mede execução no app (BCCT-12 §4.6). Código de teste não é execução operacional |
| K-5 | Os casos `CV` chamam funções de um registro explícito de executores; valores como literal decimal com unidade, convertidos em decimal exato | Proibição de avaliar expressões. A conversão exata resolve o contorno de 0,01 °C (seção 3.11, item 6) |
| K-6 | Vocabulário de tolerância: `meio_ultimo_algarismo`, `absoluta` com unidade, `relativa`, `desvio_relativo_entre`; `por_caso` e `padrao`. Tolerância em prosa não executa e é avisada | O esquema da J aceita texto; a K precisa de tolerância legível por máquina sem mudar o esquema |
| K-7 | Independência do oráculo conferida por leitura das linhas de import, require e subprocesso do script citado | O BCCT-12 §7.9 exige oráculo independente; a checagem é sintática e está declarada como tal |
| K-8 | IDs externos ao registro (`TX`, `TER`, `PQ`, `PB`, `LAC`, `OPO`, `F-nnn`) resolvidos pelo catálogo dos documentos, sem criar `bcct/taxonomia/` | A taxonomia no registro é da etapa L |
| K-9 | `usado_por` com A0 é **aviso**, não erro; marcador no app com A0 é **erro** | O primeiro descreve um uso legado que o Júlio precisa decidir (A1 ou AL); o segundo seria código novo sem autorização |
| K-10 | VC1 ou mais exige caso de validação com independência experimento ou campo que passe; VC2 não é mecanizado | Decidir se a confirmação é independente dos dados de ajuste é julgamento científico (seção 3.10) |
| K-11 | Ciclos proibidos por tipo de relação e na família `depende_de` + `deriva_de`; ciclos causais só informados | Realimentação física é fenômeno legítimo; dependência circular é erro de registro |
| K-12 | Índice estático de hipóteses concorrentes: compatível, contrária ou sem relação registrada, por evidência; sem pesos | Representa a inferência sem implementar o motor; força continua ordinal |
| K-13 | Relatório do compilador gravado quando `BCCT_RELATORIO` está definido no teste; nenhum script novo no `package.json` | Evita dependência e comando novos |
| K-14 | `EQ-0001` sem `usado_por TER-002`; só o `MOD-0001` declara o uso | O app usa a forma integrada, não a equação geral |
| K-15 | `JCGM-101` sem ano na chave | O ano não foi conferido no documento |
| K-16 | `PRP-0001` em VC1, e não mais | Saul e Wagner publicam a comparação com dados experimentais; o `CV-0004` confere um ponto, mas esse dado entrou no ajuste |
| K-17 | Autor de histórico reconhecido como IA não conta como revisor para R2 | IA nunca é fonte nem validação (diretriz, item 6) |

### 3.9 Critérios de aceitação

| Critério | Situação | Evidência |
|---|---|---|
| Entradas reais pedidas, com fontes abertas e conferidas | **Atendido, com ressalva** | Todas as entradas pedidas existem (seção 3.3). 11 fontes consultadas diretamente, 1 por citação, 3 alvos. As ressalvas estão na seção 3.10 |
| Forma geral × Clausius-Clapeyron com hipóteses, validade, limitações e consequências | **Atendido** | `EQ-0001`, dedução e `CV-0002` (seção 3.4) |
| Profundidade do BCCT-06 | **Atendido em parte** | O `CPT-0001` tem as 10 facetas; história, condições transitórias e pesquisas emergentes estão como “a pesquisar” |
| O compilador recusa ID repetido, citação inexistente, dimensão errada e `CAU` sem evidência contrária | **Atendido** | Testes da seção 3.7. `CAU` sem evidência contrária é recusada a partir de E2; em E0 e E1 é aviso |
| Os casos `CV` rodam | **Atendido** | 14 execuções, todas passando |
| Cinco níveis separados; validação e revisão não elevadas | **Atendido** | Camadas no compilador e no relatório. R0 e A0 em tudo; VC1 só na `PRP-0001`, com caso de validação |
| `OPO` analisada, sem implementação | **Atendido** | `OPO-0001` com os 11 campos; nenhum código |
| Hipóteses concorrentes sem probabilidade | **Atendido** | `RIN-0001` força “fraca”; índice estático; nenhum peso numérico |
| Nada operacional alterado | **Atendido** | `git diff` limitado a `bcct/`, `tools/bcct/`, `tests/bcct/` e documentos |
| Revisão independente (R2) das entradas | **Não atendido** | Nenhuma revisão humana ainda; tudo em R0 |
| Validação científica da forma geral de Clapeyron | **Não atendido** | Falta conjunto com h_lv, dP/dT, ρ' e ρ'' medidos de forma independente (seção 3.11, item 1) |

### 3.10 Limitações

1. **Revisão R0.** Tudo foi escrito por IA, com a fonte aberta, sem revisão humana. Concordância entre IAs não valida nada.
2. **Fontes não consultadas.** Callen, ASHRAE SE 2004 (§35.6, citado pela NISTIR) e JCGM 101 são alvos. O artigo de Guildner, Johnson e Jones foi usado por citação, e a natureza da incerteza ±0,010 Pa (padrão ou expandida) não foi conferida.
3. **Água, não refrigerante.** Os números de erro do Clausius-Clapeyron são da água. Nenhum se transfere a refrigerantes sem caso próprio.
4. **Validação científica mínima.** Uma única VC1, num ponto da pressão de vapor, com dado que participou do ajuste. VC2 não é mecanizado (K-10).
5. **Causalidade de um só ensaio.** As `CAU` vêm de um equipamento de laboratório (R410A, válvula termostática), com variação entre níveis de falha e sem a referência sem falha extraída.
6. **Checagens sintáticas.** A independência do oráculo é conferida pelas linhas de import do script, não por análise de fluxo. O catálogo lê tabelas Markdown pela primeira coluna.
7. **Consistência dimensional não é prova física.** A forma integrada é homogênea e erra até 27 % no intervalo testado.
8. **Avisos que ficam abertos:**
   - `CAU-0003` a `CAU-0005` sem busca de evidência contrária (E1);
   - `RIN-0001` não separa não condensáveis de sobrecarga;
   - `MOD-0001` usado pelo app (`TER-002`) em A0.

### 3.11 Pendências científicas

Candidatos a achado (`ACH`) ou lacuna (`LAC`) do Programa A ou a investigação do Programa B. Os IDs são atribuídos quando o Júlio aprovar.

1. **Circularidade dos dados da água.** Os dados de referência (SR1-86, eqs. 6 e 7; Saul e Wagner, §3; Osborne e colegas, p. 255) foram reduzidos com a própria relação de Clapeyron e não servem para validá-la. Alvo: conjunto com ρ'' medido diretamente (Kell, 1985; Hanafusa, 1984, a confirmar).
2. **IAPS Skeleton Tables 1985.** É a origem das incertezas do SR1-86 (§7); não foram consultadas.
3. **NISTIR, p. 47.** O mesmo parágrafo diz que a sobrecarga afeta minimamente a temperatura de saturação na entrada do condensador e a inclui entre os resíduos positivos.
4. **NISTIR, p. 157.** O ponto da condição 08 a 10 % de não condensáveis é inconsistente com os vizinhos (provável erro de rótulo).
5. **`RIN-0001` não discrimina sobrecarga.** Teste discriminante proposto na regra (pressão parada e equalizada contra a saturação à temperatura ambiente), que é hipótese: falta fonte e caso.
6. **Conversão °C → K no limite do domínio.** Em ponto flutuante, 0,01 °C + 273,15 dá 273,159 999 999 999 97 K, abaixo do ponto triplo. O compilador converte em decimal exato. Fica para o Programa A conferir se as conversões do app nos limites das tabelas têm o mesmo efeito; o app não foi examinado nem alterado.
7. **Erro da interpolação do `TER-002` por fluido.** Medir o erro da forma integrada entre nós de 1 K contra a referência de cada fluido.
8. **Autorização do `MOD-0001`.** Decisão do Júlio: A1 ou AL para a forma usada pelo `TER-002`. Nenhum marcador `BCCT:` foi posto no app.
9. **Incertezas típicas dos instrumentos de campo.** Entrada da `OPO-0001` (PQ-01).
10. **Referência sem falha da NISTIR.** Não extraída; sem ela a magnitude das `CAU` é variação entre níveis, não efeito total.
11. **R da IAPWS-95.** Difere em 1,1 × 10⁻⁵ do valor com CODATA 2022 e a massa molar do G5. Para usar a formulação, vale o valor da formulação.

### 3.12 Parecer técnico sobre a preparação para a etapa L

A infraestrutura está pronta para a etapa L, sem impedimento:

- O compilador já resolve nós TX pelo catálogo do BCCT-09. Quando a taxonomia for para `bcct/taxonomia/` (J-9, um arquivo por disciplina), basta o registro passar a ter precedência sobre o catálogo.
- Os 22 nós TX usados no piloto (além da pasta da disciplina TX-07) precisam sobreviver à migração com os mesmos códigos. Um teste da L pode conferir isso.
- Os relatórios do Observatório podem sair do `ResultadoCompilacao` (estados por eixo, arestas, casos), sem novo motor.

Antes da L, recomenda-se:

1. decisão do Júlio sobre a autorização do `MOD-0001` (pendência 8);
2. decisão sobre os candidatos a `ACH` e `LAC` da seção 3.11;
3. revisão humana de ao menos uma entrada (`EQ-0001`), para exercitar o caminho R1 → R2 antes de a base crescer.

A etapa L **não foi iniciada**.

### 3.13 O que pedir a um revisor

Conferir, não concordar:

1. A dedução de `deducoes/EQ-0001.md`, em especial a identidade Z''·(1 − v'/v'') e o limite no ponto crítico.
2. Os números citados contra os PDFs: Tabela 1 do SR1-86, p. 7; G5 §4.2, p. 5; NISTIR, Tabela D.8 e pp. 154 a 158.
3. Se a VC1 da `PRP-0001` se sustenta (K-16) ou se deveria ser VC0.
4. Se a força “fraca” da `RIN-0001` e a “moderada” da `CAU-0001` refletem a evidência.
5. Se o compilador deixa passar algo que o BCCT-12 manda recusar.

---

## 4. Etapas L e R

| Etapa | Situação em 2026-12-10 |
|---|---|
| L · Taxonomia e Observatório | Não iniciada; espera a aprovação da etapa K pelo Júlio |
| R · Bancada de validação | Não iniciada |

---

## 5. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: relatório da etapa J |
| 2 | 2026-12-10 | Seção 3 nova: relatório da etapa K (piloto científico). A antiga seção 3, “Etapas K, L e R” (tabela de situação das três etapas, todas não iniciadas), virou a seção 4, só com L e R; o histórico passou a ser a seção 5. Cabeçalho e seção 0 atualizados |
