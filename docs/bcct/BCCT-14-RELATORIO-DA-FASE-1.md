# BCCT-14 · Relatório de execução da Fase 1

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 5.17 · 2026-12-31

| Campo | Valor |
|---|---|
| Situação | Etapas J, K, K+ (com a complementação final) e L executadas e apresentadas ao Júlio; etapa R com a Fase 0 (base e protocolo) e a Fase 1 (contratos) encerradas, sem bancada nem oráculos novos |
| Origem | Terceira mensagem do Júlio ([BCCT-00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md), §7): autorização da Fase 1 do [BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.3 |
| Código alterado | Na Fase 1, o código do app mudou na correção do ACH-27, aprovada pelo Júlio em 2026-12-23 (§6.10): `src/core/indiceHeuristico.ts` (novo), `src/core/debate.ts`, `src/ui/ResultadoDiagnostico.tsx`, `src/ui/Contestar.tsx`, `src/estilo/telas.css` e `netlify/ia/debate.ts`, só a apresentação, sem mudar o motor. Depois da auditoria externa do quadro, também mudou o título do cartão de resultado em `src/ui/ResultadoDiagnostico.tsx` (RSV-0045, §6.13). Etapa J: `bcct/`, `tools/bcct/`, `tests/bcct/`, `tests/fixtures/bcct/`; `yaml` nas devDependencies; script `npm run bcct`. Etapa K: entradas em `bcct/`, compilador e implementações de referência em `tools/bcct/`, testes em `tests/bcct/`. Etapa K+: compilador, implementações de referência e classes de erro em `tools/bcct/`; esquemas `cv` e `comum`, `CV-0001` a `CV-0004` e `MOD-0001` em `bcct/`; testes adversariais em `tests/bcct/`. Complementação final da K+: compilador, procedência, grandezas e domínios em `tools/bcct/`; esquemas `comum`, `grz`, `cv`, `prp`, `eq` e `mod`; as oito GRZ, `PRP-0001` e `CV-0004` em `bcct/`; testes em `tests/bcct/`. Etapa L: compilador, grandezas, domínios e procedência (correções AF), taxonomia, Observatório, painel e `gerar.mjs` em `tools/bcct/`; `bcct/taxonomia/`, esquema `tx` e `WAGNER-PRUSS-1993` em `bcct/`; `docs/bcct/observatorio/`; testes em `tests/bcct/`; script `bcct:gerar` |

---

## 0. Como ler

A Fase 1 tem quatro etapas, executadas uma por vez: **J** (esquemas e infraestrutura do registro), **K** (piloto com conhecimento real), **L** (taxonomia estruturada e Observatório) e **R** (bancada independente de validação). Ao fim de cada uma, o Júlio recebe:

- os arquivos criados;
- os testes executados e os resultados;
- as limitações;
- os critérios de aceitação atendidos.

A etapa seguinte só começa depois dessa apresentação ([BCCT-13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md), §6.8). Este documento guarda essas apresentações, uma seção por etapa: seção 2 (etapa J), seção 3 (etapa K) e seção 4 (etapa K+, consolidação da K pedida pelo Júlio depois de uma auditoria externa; não é uma das quatro etapas da Fase 1) e seção 5 (complementação final da K+, intervenção corretiva pontual pedida pelo Júlio antes da L).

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

> Seção mantida como foi apresentada em 2026-12-10. A etapa K+ corrigiu parte do que está aqui; a lista do que foi superado está na seção 4.7.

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

## 4. Etapa K+ · Consolidação e robustez

> Seção mantida como foi apresentada em 2026-12-10. A complementação final da K+ corrigiu parte do que está aqui; a lista do que foi superado está na seção 5.10.

### 4.1 O que a etapa pedia

Autorização do Júlio de 2026-12-10, “BCCT — Etapa K+: Consolidação e Robustez Científica e Computacional”. Uma auditoria externa da etapa K, feita pelo ChatGPT, apontou dez possíveis fragilidades, de K-AUD-01 a K-AUD-10. O pedido foi tratar cada uma em oito passos:

1. investigar;
2. confirmar ou refutar, com evidência técnica;
3. reproduzir com teste automatizado;
4. achar a causa raiz;
5. corrigir;
6. mostrar o teste passando;
7. verificar regressões;
8. documentar a solução e as limitações.

A auditoria não devia ser aceita automaticamente, nem refeita como auditoria geral do projeto.

Restrições:

- nada de L, R, motor de inferência, funcionalidade, interface, fórmula ou algoritmo do app;
- taxonomia sem nova expansão e sem repetir pesquisa;
- Adegas pausado e PR #92 intacto;
- nenhuma promoção automática de validação, revisão ou autorização;
- mudanças limitadas à infraestrutura científica e aos documentos diretamente afetados.

A auditoria é de IA. Ela foi usada como lista de hipóteses a testar, não como fonte nem como validação (diretriz, item 6).

### 4.2 Método

1. **Reprodução antes da correção.** O arquivo `tests/bcct/adversariais.test.ts` foi escrito primeiro. Cada teste age de um destes dois jeitos:
   - altera uma cópia do registro e das ferramentas numa pasta temporária (`compilarCopia`, em `tests/bcct/ajudantes.ts`);
   - troca um executor só naquela compilação.

   Os testes nunca alteram o registro real.
2. **Resultado antes das correções:** 67 testes, 54 falhando e 13 passando. O log está no pacote (`resultados/adversariais-antes.txt`).
3. **Dois tipos de falha, separados abaixo.**
   - Uma parte das 54 reproduz um defeito: o compilador da K dava um resultado errado (caso aprovado, X1, aviso no lugar de erro).
   - A outra falha só porque a estrutura pedida ainda não existia (campo de escopo, registro de revisão, tipo de tolerância).

   Só a primeira parte confirma um achado.
4. **Os 13 que já passavam:**
   - 6 controles: o compilador aceita o que está bem estruturado;
   - 7 testes que mostram partes da auditoria já atendidas na K. Eles são a evidência das partes refutadas (seção 4.3).
5. **Ordem:** primeiro a correção, depois a suíte inteira, e só então os documentos. Um teste foi acrescentado durante a correção (rótulos que só diferem em maiúscula), e o arquivo ficou com 68.

### 4.3 Resultado por achado

| Achado | Veredito | Situação |
|---|---|---|
| K-AUD-01 · aprovação sem comparação | Confirmado em parte | Corrigido |
| K-AUD-02 · rótulos duplicados | Confirmado em parte | Corrigido |
| K-AUD-03 · VC1 × VC2 | Confirmado | Corrigido, com uma divergência entre documentos para o Júlio decidir (seção 4.10) |
| K-AUD-04 · exceções | Confirmado | Corrigido |
| K-AUD-05 · evidência de verificação | Confirmado | Corrigido |
| K-AUD-06 · autorização e dependências | Confirmado em parte | Corrigido |
| K-AUD-07 · revisores | Confirmado | Corrigido, com identificação documental, sem autenticação |
| K-AUD-08 · tolerâncias | Confirmado | Corrigido |
| K-AUD-09 · escopo da validação | Confirmado | Parcialmente corrigido: “abrangente” ainda não pode ser conferido |
| K-AUD-10 · MOD-0001 × TER-002 | Confirmado | Corrigido no registro; a entrada própria do método de interpolação fica pendente |

Nenhum achado foi refutado por inteiro. Partes de três deles (01, 02 e 06) já estavam atendidas na K, com teste que passava antes das correções.

#### K-AUD-01 · Aprovação sem comparação efetiva

**Evidência do defeito.** **Caso sem saída esperada:** saía “passou” (`expected 'passou' not to be 'passou'`). **Executor que devolvia texto** (`"611.657"`): também passava, porque a subtração do JavaScript converte texto em número. **Caso CV sem nenhum caso:** não dava erro (já não sustentava VC, porque `passouCV` exigia ao menos um caso).

**Parte refutada.** Três pontos já estavam certos na K, e os testes deles passavam antes das correções. **Saída ausente e saída NaN ou Infinity:** já reprovavam o caso; faltava classificar a falha. **Valor esperado não finito** (`NaN`, `Infinity`, `.nan`, `.inf`): já era recusado na leitura pela regra do literal decimal. **Resultado parcialmente certo** (uma saída errada entre dez): já derrubava o caso.

**Causa raiz.** A K aprovava o caso em que nenhuma comparação falhasse, sem exigir que houvesse comparação. A forma do resultado (objeto, número, finito) não era conferida antes da conta.

**Correção.** **Aprovação:** só com ao menos uma comparação executada e aprovada, ou com recusa por violação de domínio (`caso-sem-comparacao`, `cv-sem-casos`). **Forma do resultado:** um objeto com um número finito para cada saída que o executor declara (`executor-saida-invalida`, classe implementação ou computacional). **Recusa e saída no mesmo caso:** erro (`recusa-com-saida`).

**Arquivos.** `tools/bcct/compilador.ts` (`executarCV`, `passouCV`).

**Testes.** 8, no bloco K-AUD-01 de `adversariais.test.ts`.

**Resultado.** 8 de 8 passam. No registro real, os 14 casos somam 39 comparações aprovadas e 2 recusas por domínio.

**Limitações.** O compilador confere que o número existe e é finito, não que foi calculado: um executor que devolva uma constante dentro da tolerância passa. Essa defesa cabe ao oráculo independente e à revisão do código.

**Situação.** Corrigido.

#### K-AUD-02 · Identificadores inequívocos

**Evidência do defeito.** **Saída esperada repetida com o mesmo rótulo:** a última sobrescrevia a primeira, e o caso era julgado contra o valor que sobrava. **Ignorados em silêncio:** caso de entrada repetido, saída sem caso de entrada e tolerância de caso inexistente. **Rótulo com barra, espaço ou vazio:** aceito, e o identificador `CV/rótulo` ficava ambíguo.

**Parte refutada.** A mesma saída escrita duas vezes no mesmo caso já era recusada pelo leitor YAML (`uniqueKeys`), e o teste passava antes das correções.

**Causa raiz.** Os casos eram ligados por rótulo num mapa, sem conferir unicidade nem formato antes de executar.

**Correção.** **Conferências antes de executar qualquer caso:**.

- rótulo no formato `[A-Za-z0-9]+(-[A-Za-z0-9]+)*`;
- unicidade sem distinguir maiúscula;
- toda saída e toda tolerância `por_caso` com caso de entrada;
- na tolerância, só `padrao`, `por_caso` e `justificativa`.

**Com qualquer erro:** nenhum caso do CV roda (“não executado”, classe configuração). **Identificadores:** cada caso é `CV-nnnn/<rótulo>` e cada comparação, `CV-nnnn/<rótulo>/<saída>`.

**Arquivos.** `tools/bcct/compilador.ts`.

**Testes.** 7.

**Resultado.** 7 de 7 passam. No registro real, 14 identificadores de caso e 39 de comparação, todos únicos.

**Limitações.** O rótulo é um identificador local do CV: renomeá-lo muda o identificador do caso, e a mudança fica no histórico do CV.

**Situação.** Corrigido.

#### K-AUD-03 · VC1, VC2 e VC3

**Evidência do defeito.** **VC2:** aceito com a mesma evidência de VC1; o teste com dados que participaram do ajuste não gerou erro. **VC3:** exigia caso de campo, critério mais restrito que o do BCCT-10 §1.3 (dados experimentais **ou** casos de campo, nas condições de uso do app). As duas regras redefiniam os níveis. A K declarava a VC2 não mecanizada (K-10), mas o estado compilado não mostrava que a VC2 não fora conferida.

**Causa raiz.** Uma só regra para todos os níveis acima de VC0 (caso de validação, grau experimento ou campo, que passe) e um atalho para VC3.

**Correção.** Critérios cumulativos, pelo texto do BCCT-10 §1.3:

- **VC1:** caso de validação, grau experimento ou campo, que passe (como na K);
- **VC2:** VC1 e ao menos um caso aprovado com dados que não participaram do ajuste da entrada (`escopo.relacao_com_o_ajuste: independente-do-ajuste`); senão, `vc2-sem-evidencia-independente`;
- **VC3:** VC2 e ao menos um caso aprovado nas condições de uso do app (`escopo.condicoes_de_uso_do_app: true`); senão, `vc3-sem-condicoes-de-uso`.

VC 1 ou mais com revisão abaixo de R2 gera o aviso `vc-nao-confirmada` (BCCT-12 §4.6: “autor propõe; revisor R2 confirma”). A VC continua proposta, e o aviso a deixa visível.

**Arquivos.** `tools/bcct/compilador.ts`; `bcct/esquemas/cv.schema.json` (escopo).

**Testes.** 4.

**Resultado.** 4 de 4 passam. A `PRP-0001` continua em VC1, sem promoção nem rebaixamento: o `CV-0004` declara `participou-do-ajuste` e não sustenta VC2.

**Limitações.** **(a) Declarações:** a independência dos dados e as condições de uso são declaradas pelo autor. O compilador exige a declaração, mas não a julga; quem confirma é o revisor R2. **(b) Divergência entre documentos:** o BCCT-10 §1.3 cita “outra formulação” como confirmação independente, e o BCCT-12 §7.9, regra 3, diz que a VC só sobe com grau experimento ou campo. Formulação diferente sem dado medido é grau “modelo”. O compilador segue a regra 3 e não aceita VC2 só por concordância entre formulações. A divergência fica para o Júlio (seção 4.10) e não foi resolvida por redefinição. **(c) Lei consolidada:** o BCCT-10 admite lei consolidada em VC2 com a fonte que documenta a confirmação. O compilador exige um CV que reproduza a comparação publicada, como já era na K.

**Situação.** Corrigido.

#### K-AUD-04 · Exceção não é recusa correta

**Evidência do defeito.** Num caso que esperava recusa, qualquer exceção contava como recusa correta. Um `TypeError`, que é erro de programação, passava como “recusado fora do domínio” (`situacao: 'passou'`). Uma entrada não finita também passava.

**Causa raiz.** O `try/catch` não distinguia o tipo da exceção.

**Correção.** **Classes de erro:** `tools/bcct/referencia/erros.ts` (novo) define `ErroDeDominio` e `ErroDeEntrada`, subclasses de `RangeError`. As implementações de referência usam:

- `ErroDeDominio` só fora do domínio declarado (SR1-86 fora de 273,16 K a 647,096 K; ponto crítico em `inclinacaoClapeyron`);
- `ErroDeEntrada` para entrada não finita ou fisicamente impossível.

**Classificação pelo compilador:**.

- `dominio`;
- `entrada-invalida`;
- `implementacao` (`TypeError`, `ReferenceError`, `SyntaxError`, saída mal formada);
- `computacional` (outro `RangeError`, saída não finita);
- `configuracao` (executor ou módulo inexistente, entrada ou saída desconhecida, tolerância inválida, estrutura do CV);
- `inesperada` (outro `Error`, ou valor lançado que não é `Error`).

**Efeito:** só `dominio` aprova um caso que espera recusa. Um caso que espera valor e recebe recusa falha, com a classe registrada. Divergência numérica é falha sem classe de exceção.

**Arquivos.** `tools/bcct/referencia/erros.ts`, `clapeyron.ts`, `iapws-sr1-86.ts`; `tools/bcct/compilador.ts`.

**Testes.** 6.

**Resultado.** 6 de 6 passam. No registro real, as duas recusas aceitas (`CV-0003`, 273,15 K e 647,1 K) são `ErroDeDominio`.

**Limitações.** A classe depende de a implementação lançar a exceção certa. Um executor que lance `ErroDeDominio` dentro do domínio seria aceito como recusa. O compilador não confere a recusa contra o domínio da entrada, que ainda não é estruturado (K-AUD-09).

**Situação.** Corrigido.

#### K-AUD-05 · Evidência de verificação estruturada

**Evidência do defeito.** **Título de teste:** um ID no título dava X1 (`expected 'X1' to be 'X0'`). **Implementação de referência:** um CV de verificação que executava só a implementação de referência dava X1 a uma entrada marcada no app. **Marcador parcial:** um CV que verificava várias entradas, com marcador de só uma delas no módulo executado, gerava no máximo o aviso `executor-sem-marcador`.

**Causa raiz.** X1 vinha de `testado_por` **ou** de um CV de verificação do alvo que passasse, sem ligar o caso ao código executado.

**Correção.** **Evidência estruturada:** uma `EvidenciaDeVerificacao` por par (entrada, caso), com:

- entrada e versão; CV e versão;
- propósito e grau de independência; relação (`verifica` ou `valida`);
- caso e executor;
- módulo executado, com o SHA-256 do arquivo;
- marcador `BCCT:` (arquivo e linha) e âmbito (app ou referência);
- oráculo (origem e versão);
- comparações, classe e situação.

**X1:** exige CV de verificação aprovado, com evidência de âmbito app e marcador da entrada. **Marcador obrigatório:** cada alvo de `verifica` ou `valida` precisa de marcador num módulo executado pelo caso. Sem ele, erro `evidencia-sem-implementacao`, que substitui o aviso antigo. **`testado_por`:** continua gerado, como rastreabilidade, e o relatório diz que não é evidência. **Marcador novo:** `// BCCT: EQ-0002` em `clapeyron.ts`, na forma diferencial, que usa p·v = R_esp·T. O `CV-0002` verifica a `EQ-0002`, e a falta do marcador era real.

**Arquivos.** `tools/bcct/compilador.ts` (evidências, X1, relatório); `tools/bcct/referencia/clapeyron.ts` (marcador).

**Testes.** 5.

**Resultado.** 5 de 5 passam. No registro real, 24 evidências, todas de âmbito referência, e nenhuma entrada em X1, como na K.

**Limitações.** **(a)** O campo `modulo` de cada executor é declarado em `executores.ts`. O compilador confere que o arquivo existe e calcula o hash, mas não prova que a função executada está nele. **(b)** O hash identifica a versão do arquivo, não a da função. **(c)** Hash é integridade, não autenticação.

**Situação.** Corrigido.

#### K-AUD-06 · Autorização e dependências

**Evidência do defeito.** **Dependência direta:** entrada A1 que dependia de entrada A0 dava aviso, não erro. **Dependência transitiva:** não dava nada. **Código do app:** executar entrada autorizada com dependência em A0 também não dava nada.

**Parte refutada.** A K já separava dependência computacional de referência conceitual ou bibliográfica: só `depende_de` e `deriva_de` eram considerados (linha 614 do compilador da K). Faltava documentar e testar.

**Causa raiz.** A checagem era direta, de um passo, com nível aviso.

**Correção.** **Grafo:** dependências computacionais (`depende_de` e `deriva_de`, explícitas ou implícitas). **Busca:** em largura, até toda entrada A0 alcançável, com o caminho mais curto (“X → Y → Z”). **Resultados:**.

- A1 com caminho até A0: erro `autorizacao-dependencia`;
- código do app que executa entrada com caminho até A0: erro `execucao-dependencia-sem-autorizacao`;
- AL com caminho até A0: aviso `autorizacao-dependencia-legado` (pendência do Júlio; o legado continua em uso).

**O que não propaga:** referência conceitual (`usa_grandeza`, `aproxima`, `caso_particular_de`, `e_um`, `parte_de`) e bibliográfica (fontes). **Expansão documental:** pesquisar, documentar, revisar e formalizar continuam sem depender de autorização (BCCT-12 §4.6). **Aviso novo:** `uso-sem-marcador`, para `usado_por` sem marcador no app.

**Arquivos.** `tools/bcct/compilador.ts`.

**Testes.** 6.

**Resultado.** 6 de 6 passam. No registro real (tudo em A0), nenhum erro de autorização.

**Limitações.** Só dependências declaradas são vistas. Uma que exista no código e não esteja no registro escapa; as defesas são o marcador no app e a revisão.

**Situação.** Corrigido.

#### K-AUD-07 · Registro de revisão

**Evidência do defeito.** R2 era aceito com qualquer nome no histórico que não parecesse de IA. Não havia lugar para qualificação, escopo, versão revisada, evidências nem decisão.

**Causa raiz.** O esquema não tinha registro de revisão; o compilador deduzia o revisor do campo `por` do histórico.

**Correção.** **Esquema:** `registroDeRevisao` novo no `comum.schema.json` e campo `revisoes` em toda entrada de conhecimento. O registro tem nível (R1 a R3), revisor (nome, qualificação, vínculo), data, escopo, versão revisada, evidências (fonte ou CV, ao menos uma), decisão (aprovada, aprovada com ressalvas, rejeitada), limitações, independência e nota. **R2 e R3:** exigem registro da versão atual cujo último item não seja rejeição, não seja de IA e tenha nível suficiente. **R3:** exige também revisor independente (`independente: true`), fora dos autores do histórico. **Erros:** registro R2 ou R3 de IA (`revisao-por-ia`); registro de versão posterior à atual. **Histórico:** a própria lista, de que nada é apagado.

**Arquivos.** `bcct/esquemas/comum.schema.json`; `tools/bcct/compilador.ts`.

**Testes.** 8.

**Resultado.** 8 de 8 passam. Nenhuma entrada real tem revisão humana: todas continuam em R0, sem registro inventado. Os testes que aceitam R2 usam uma pessoa sintética, só dentro da cópia temporária.

**Limitações.** **Identificação documental:** o compilador não autentica revisor nem data; nome e qualificação são o que o registro diz. **Detecção de IA:** por lista de nomes (`claude`, `chatgpt`, `gpt`, `gemini`, `copilot`, IA, AI, LLM); um nome fora da lista passaria. **Autenticidade:** fica com o histórico do git e com o Júlio.

**Situação.** Corrigido.

#### K-AUD-08 · Tolerâncias

**Evidência do defeito.** **Tolerância infinita** (`absoluta: .inf`): aprovava qualquer valor; o teste com h_lv errado passou. **Combinada:** `absoluta` + `relativa` aplicava só a absoluta e ignorava a relativa em silêncio (achado pelo teste da tolerância combinada). **Inválida** (NaN, negativa, faixa invertida): reprovava sem dizer que a tolerância era inválida. **Só relativa com esperado zero:** exigia igualdade exata em silêncio. **Tipo e incerteza:** não havia tipo (computacional, erro de modelo, incerteza experimental) nem incerteza da referência, e a tolerância de uma validação podia ser computacional.

**Causa raiz.** A função `comparar` aceitava qualquer número e usava o primeiro critério que encontrasse.

**Correção.** **Tipos:** `lerCriterio` exige que cada tolerância declare o `tipo`:

- `computacional` (verificação: arredondamento, precisão): `absoluta` com unidade, `relativa`, as duas (limite a + r·|esperado|) ou `meio_ultimo_algarismo`;
- `erro-de-modelo` (verificação de aproximação contra referência): os mesmos critérios, ou `desvio_relativo_entre: [mín, máx]`, para erro de sinal e tamanho conhecidos;
- `incerteza-experimental` (validação): `incerteza_da_referencia: {valor, unidade, natureza, k}`, com natureza padrão (k > 0, limite k·u), expandida ou a confirmar (aviso).

**Regras:**.

- tipo coerente com o propósito (validação só com incerteza experimental);
- valor finito e não negativo;
- unidade obrigatória, da mesma dimensão da saída (só o fator, sem o deslocamento do °C);
- chave desconhecida é erro.

**Perto de zero:** relativa sem absoluta com esperado zero, e desvio relativo com esperado zero, dão erro `tolerancia-indefinida-em-zero`. **Abaixo da precisão:** limite menor que ε·|esperado| dá erro `tolerancia-abaixo-da-precisao`. **Número solto:** `tolerancia-sem-tipo`. Toda tolerância inválida é erro de configuração, não “não executado”.

**Arquivos.** `tools/bcct/compilador.ts`; `CV-0001` a `CV-0004` (versão 2).

**Testes.** 10.

**Resultado.** 10 de 10 passam. No registro real: `CV-0001` e `CV-0003` computacionais, `CV-0002` erro de modelo, `CV-0004` incerteza experimental de natureza a confirmar.

**Limitações.** **Sem incerteza combinada:** cada comparação usa um critério; o compilador não soma tolerância computacional, erro de modelo e incerteza da referência num orçamento do GUM. **CV-0004:** a natureza da incerteza continua a confirmar, porque o artigo original não foi aberto. **Sem tolerância universal:** cada caso justifica a sua, e o compilador não julga se o valor é razoável.

**Situação.** Corrigido.

#### K-AUD-09 · Escopo da validação

**Evidência do defeito.** O estado compilado da `PRP-0001` dizia VC1 sem dizer de quê. Uma medição de pressão num ponto (273,16 K) parecia validar a saturação inteira (pressão, temperatura, massas específicas, entalpias) de 273,16 K a 647,096 K.

**Causa raiz.** A VC era um rótulo por entrada, sem escopo.

**Correção.** **Campo `escopo`:** obrigatório no CV de validação em E2 e E3, proibido nos de verificação. Campos: abrangência (pontual, regional, abrangente), grandezas validadas, fluido, composição, estado físico, hipóteses, condições experimentais, versão do modelo, relação com o ajuste, condições de uso do app e nota. **Conferências do compilador:**.

- grandeza declarada × saída comparada (`escopo-grandeza-nao-comparada`);
- pontual com casos que variam, regional com um ponto só, e abrangente (`escopo-abrangencia-incoerente`).

**Estado compilado:** ganha `escopoValidacao` (abrangência, grandezas, CVs e faixas das entradas executadas), e o relatório, a coluna “Escopo da VC”. **Validação parcial:** se não cobre todas as grandezas da entrada, gera a informação `vc-parcial`.

**Arquivos.** `bcct/esquemas/cv.schema.json`; `tools/bcct/compilador.ts`; `CV-0004` (versão 2).

**Testes.** 5.

**Resultado.** 5 de 5 passam. `PRP-0001`: “VC1 · pontual: GRZ-0001; T = 273,16 K (CV-0004)”. As outras grandezas declaradas (`GRZ-0002`, `GRZ-0005`, `GRZ-0010`) ficam sem caso de validação.

**Limitações.** **(a) Abrangente:** recusado enquanto as entradas não tiverem domínio estruturado contra o qual conferir a cobertura. **(b) Campos em texto:** fluido, composição, estado físico, hipóteses e condições; o compilador confere que existem, não o conteúdo. **(c) Grandeza pela dimensão:** a grandeza do escopo é ligada à saída pela dimensão, então duas grandezas de mesma dimensão não se distinguem. **(d) Faixa executada:** a faixa vem só dos pontos executados. Uma validação publicada mais ampla (Saul e Wagner comparam com muitos conjuntos de dados) só conta quando um CV a reproduzir. A regra é estrita de propósito e pode subcontar validação.

**Situação.** Parcialmente corrigido.

#### K-AUD-10 · Modelo científico × implementação

**Evidência do defeito.** **A associação:** o `MOD-0001` declarava `usado_por TER-002`, o que dava U1 ao modelo e gerava o aviso `uso-sem-autorizacao`. **O que o TER-002 faz:** interpola ln P linear em 1/T entre nós de 1 K da tabela `TER-001`. A tabela é gerada pelo CoolProp 8.1.0, com equação de estado de Helmholtz, para bolha e orvalho, inclusive de misturas zeotrópicas. A inclinação vem dos nós, não de h_lv/R_esp. **O teste:** replica a conta do app sobre a água, com a SR1-86 como referência, no meio do intervalo de 1 K (tabela abaixo). A razão entre as inclinações coincide com 1/(Z''·(1 − ρ''/ρ')). A interpolação acerta onde o modelo erra, e o erro não depende das hipóteses do modelo. Ela compartilha só a forma funcional.

**Causa raiz.** A forma funcional comum (ln P linear em 1/T) foi tomada como identidade de modelo. A mesma leitura está no BCCT-02 (“Clausius-Clapeyron local”), no exemplo do BCCT-12 §5.3 e no BCCT-13 (B-23). O BCCT-09 (TX-07.5) diz que a interpolação “vem de Clausius-Clapeyron”, o que é certo quanto à origem da forma funcional; ele não foi alterado.

**Correção.** **`MOD-0001` versão 2:** sem a relação, com o texto anterior citado no histórico. As notas separam o modelo da interpolação, da tabela e da equação de estado que gera a tabela. O modelo fica em U0. A distinção entre os seis conceitos pedidos está na segunda tabela abaixo. Notas no BCCT-02 e no BCCT-12 §5.3; o BCCT-13 é relatório fechado e só é citado aqui. Nenhum código do app foi alterado.

**Arquivos.** `MOD-0001-pressao-de-vapor-clausius-clapeyron.yaml`; `docs/bcct/BCCT-02` e `BCCT-12` (notas).

**Testes.** 3.

**Resultado.** 3 de 3 passam. O aviso `uso-sem-autorizacao MOD-0001` deixou de existir porque a associação era falsa, não porque foi escondido.

**Limitações.** O TER-002 continua sem entrada própria. O método numérico de interpolação, com o erro por fluido e por faixa, inclusive nas misturas, fica como candidato a pendência do Programa A (seção 4.11), em vez de entrada nova criada aqui, porque criá-la seria pesquisa e expansão.

**Situação.** Corrigido.

Medição do teste K-AUD-10 (água, SR1-86 como referência, meio do intervalo de 1 K):

| T (K) | Razão das inclinações | Erro da interpolação | Erro do modelo (h_lv físico, gás ideal) |
|---|---|---|---|
| 300 | 1,0018 | −6,6 × 10⁻⁶ | −6,0 × 10⁻⁵ |
| 600 | 1,849 | 9,3 × 10⁻⁷ | −3,0 × 10⁻³ |

Os seis conceitos que o pedido da K+ manda separar (K-AUD-10):

| Conceito | O que é | Onde está | Do que depende o resultado |
|---|---|---|---|
| Clapeyron | Relação exata dP/dT = h_lv / (T·(v_v − v_l)) ao longo da coexistência de uma substância pura | `EQ-0001`, forma geral (consolidado); `CV-0001` | Só do equilíbrio de fases; vale até o ponto crítico |
| Clausius-Clapeyron | Aproximação da anterior: v_l desprezível e vapor ideal (forma diferencial); mais h_lv constante (forma integrada) | `EQ-0001`, formas aproximadas; `MOD-0001` (integrada); `EQ-0002` (gás ideal) | Das hipóteses H1 a H3; erra perto do ponto crítico e em intervalos longos (`CV-0002`) |
| Equação de estado | Função termodinâmica fundamental, ajustada a dados medidos, da qual saem todas as propriedades | CoolProp 8.1.0 (equações explícitas na energia de Helmholtz), que gera a tabela do `TER-001` | Da formulação de cada fluido e do domínio do ajuste |
| Correlação empírica | Equação ajustada a dados para uma propriedade, por exemplo a pressão de vapor | `PRP-0001` (IAPWS SR1-86, eq. 1) | Dos dados e da faixa do ajuste (273,16 K a 647,096 K) |
| Tabela de propriedades | Valores calculados por uma das anteriores em nós discretos | `TER-001`: nós de 1 K, bolha e orvalho | Da formulação que a gerou; herda a natureza dela |
| Interpolação | Método numérico para obter valores entre os nós | `TER-002`: ln P linear em 1/T entre nós vizinhos | Do espaçamento dos nós e da curvatura de ln P em 1/T, não das hipóteses de Clausius-Clapeyron |

### 4.4 Mudanças nos registros

Nenhuma entrada foi apagada ou renumerada, e nenhum estado foi promovido. Cinco entradas passaram à versão 2, cada uma com linha no histórico:

| Entrada | Mudança | Motivo |
|---|---|---|
| `CV-0001` | `tipo: computacional` nas três tolerâncias | K-AUD-08 |
| `CV-0002` | `tipo: erro-de-modelo` nas cinco faixas | K-AUD-08 |
| `CV-0003` | Tolerância padrão `{tipo: computacional, meio_ultimo_algarismo: true}` | K-AUD-08 |
| `CV-0004` | Tolerância `incerteza-experimental` com `incerteza_da_referencia: {valor: "0.010", unidade: Pa, natureza: a-confirmar}`. Escopo pontual: GRZ-0001, água ordinária, ponto triplo, `participou-do-ajuste`, fora das condições de uso do app | K-AUD-08 e K-AUD-09 |
| `MOD-0001` | Retirada de `usado_por TER-002` (texto anterior no histórico); notas sobre a diferença entre modelo e interpolação | K-AUD-10 |

Estados: tudo continua em R0 e A0. A `PRP-0001` continua em VC1. A única mudança de estado gerado é o `MOD-0001`, que passou de U1 a U0, por correção.

### 4.5 Verificação final, comparada com a etapa K

| Verificação | Etapa K | Etapa K+ |
|---|---|---|
| `npm run bcct` | 6 arquivos, 112 testes | 7 arquivos, **180 testes** (112 + 68 adversariais) |
| Testes adversariais | — | Antes das correções: 67 testes, 54 falhando. Depois: **68 de 68** |
| `npm test` | 76 arquivos, 950 testes | 77 arquivos, **1018 testes** |
| `tsc --noEmit` | Passa | Passa |
| `npm run build` | Passa | Passa (EXIT 0). Os avisos de importação dinâmica do Capacitor e de bloco maior que 500 kB são do bundle do app, que não mudou. Nada da BCCT no `dist/` |
| Compilador sobre `bcct/` | 40 entradas, 0 erros, 5 avisos; 179 arestas (15 explícitas, 68 implícitas, 83 inversas, 13 geradas) | 40 entradas, **0 erros, 6 avisos, 1 informação**; 182 arestas (14 explícitas, 68 implícitas, 82 inversas, 18 geradas) |
| Casos CV | 14 execuções passando | 14 casos: 39 comparações aprovadas e 2 recusas por domínio; 24 evidências |
| Código do app | Inalterado | Inalterado (`git diff` vazio em `src/`, `netlify/`, `public/` e `android/` desde a K) |

Diferença nas arestas:

- −1 explícita e −1 inversa: o `usado_por TER-002` retirado e a inversa dele;
- +5 geradas: o `implementado_em` da `EQ-0002` e quatro `testado_por` dos títulos dos testes adversariais, que são rastreabilidade e não evidência.

Os 68 testes novos estão todos em `adversariais.test.ts`. Os testes da K em `compilador.test.ts` foram ajustados, sem mudar o número deles:

- avisos esperados;
- `MOD-0001` em U0;
- marcador da `EQ-0002`;
- códigos novos de tolerância e de revisão.

Cada ajuste tem comentário no teste.

### 4.6 Os avisos do compilador

A K terminou com 5 avisos. Cada um foi investigado; nenhum foi suprimido, e nenhuma checagem foi rebaixada para esconder pendência. Duas foram endurecidas: `executor-sem-marcador` (aviso) virou `evidencia-sem-implementacao` (erro), e tolerância em prosa passou de aviso a erro.

| Aviso | Investigação | Classificação | Situação |
|---|---|---|---|
| `uso-sem-autorizacao` `MOD-0001` (K) | A relação `usado_por TER-002` era falsa (K-AUD-10) | Real: apontava uma associação incorreta, não uma autorização faltante | Corrigido; o aviso não aparece mais |
| `cau-sem-evidencia-contra` `CAU-0003`, `CAU-0004`, `CAU-0005` (K) | As três estão em E1 e existem só como hipóteses concorrentes da `RIN-0001`. Lista vazia quer dizer “não procurado” (BCCT-12 §4.5). Em E2 vira erro | Legítimos: pendência de pesquisa | Mantidos. Procurar evidência contrária seria pesquisa nova, fora da K+ |
| `rin-nao-discrimina` `RIN-0001` (K) | As evidências da regra (subresfriamento e pressão de condensação acima) não separam não condensáveis de sobrecarga: há relação causal de sobrecarga com o subresfriamento, e nenhuma registrada com a pressão de condensação | Legítimo: limitação científica real da regra, de força fraca (seção 3.11, item 5) | Mantido |
| `incerteza-da-referencia-a-confirmar` `CV-0004` (novo) | A fonte consultada (IAPWS G5) dá ±0,010 Pa sem dizer se é padrão ou expandida; o artigo original não foi aberto | Legítimo. A K já registrava a limitação em prosa (seção 3.10, item 2); agora é aviso | Mantido |
| `vc-nao-confirmada` `PRP-0001` (novo) | VC1 proposta por IA, em R0, sem revisor R2 (BCCT-12 §4.6) | Legítimo: estado permitido, com pendência visível | Mantido, sem rebaixar nem promover |

A informação `vc-parcial` da `PRP-0001` não é aviso: descreve o escopo da VC1 (K-AUD-09).

### 4.7 O que da seção 3 foi superado

A seção 3 fica como foi apresentada. O que a K+ mudou:

| Onde | O que dizia | O que vale agora |
|---|---|---|
| §3.3, linha do `MOD-0001` | Papel: “Modelo físico; `usado_por TER-002`” | Sem `usado_por`; U0 (K-AUD-10) |
| §3.4, último parágrafo | “A interpolação ln P × 1/T do app (`TER-002`…) usa a forma funcional da integrada entre nós de 1 K. O piloto só registra essa ligação (`MOD-0001 usado_por TER-002`)” | A interpolação compartilha só a forma funcional e não representa o modelo; a ligação foi retirada |
| §3.6, camada 3 | IDs nos títulos de teste (`testado_por`) entre as checagens | `testado_por` é rastreabilidade; a evidência é a estruturada (K-AUD-05) |
| §3.6, camada 4 | “`VC3` exige campo; R2 ou mais exige revisor humano no histórico” | VC2 e VC3 pelo BCCT-10 §1.3 (K-AUD-03); R2 e R3 por registro de revisão (K-AUD-07) |
| §3.6, camada 5 | “A1 que depende de A0 é aviso” | Erro, direto ou transitivo; AL é aviso (K-AUD-06) |
| §3.8, K-6 | Vocabulário de tolerância sem tipo; “Tolerância em prosa não executa e é avisada” | Tipo obrigatório; prosa é erro (K-AUD-08) |
| §3.8, K-10 e §3.10, item 4 | “VC2 não é mecanizado” | A exigência de VC2 é mecanizada como declaração conferida pelo revisor (K-AUD-03) |
| §3.8, K-14 | “só o `MOD-0001` declara o uso” | Nenhuma entrada declara uso do TER-002 |
| §3.8, K-17 | Autor de histórico reconhecido como IA não conta como revisor | O histórico não é registro de revisão; R2 exige `revisoes` (K-AUD-07) |
| §3.10, item 8 | Aviso “`MOD-0001` usado pelo app (`TER-002`) em A0” | Corrigido (seção 4.6) |
| §3.11, item 7 | Erro da interpolação do TER-002 “da forma integrada” | Continua, agora como erro de um método numérico em tabela (seção 4.11, item 1) |
| §3.11, item 8, e §3.12, recomendação 1 | Decisão do Júlio sobre a autorização do `MOD-0001` para o TER-002 | Deixa de valer: o app não usa o `MOD-0001`. A decisão futura é sobre a entrada do método de interpolação, que ainda não existe |

Fora deste documento:

- BCCT-02 (linha do TER-002) e BCCT-12 (§5.3) ganharam nota;
- o BCCT-09 (TX-07.5) não foi alterado: “vem de Clausius-Clapeyron” é certo quanto à origem da forma funcional, e a K+ não mexe na taxonomia;
- o BCCT-13 (B-23) não foi alterado, por ser relatório fechado.

### 4.8 Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| KP-1 | Classes `ErroDeDominio` e `ErroDeEntrada` como subclasses de `RangeError` | O código que já captura `RangeError` continua funcionando; o compilador distingue as classes |
| KP-2 | Rótulo aceita maiúscula; a duplicidade é conferida sem distinguir maiúscula | Os rótulos reais `integrada-hlv-em-T1` e `-T2` seguem válidos, e `T1` e `t1` não convivem |
| KP-3 | O escopo fica no CV de validação, não na entrada | O escopo é da evidência; a entrada recebe a soma no estado compilado |
| KP-4 | `relacao_com_o_ajuste` e `condicoes_de_uso_do_app` são declarações exigidas, confirmadas por R2 | Decidir se dados são independentes do ajuste é julgamento científico; o compilador mecaniza a exigência, não o julgamento |
| KP-5 | “Abrangente” recusado até existir domínio estruturado | Sem domínio, o compilador não tem contra o que conferir a cobertura |
| KP-6 | Tipo de tolerância amarrado ao propósito do CV | Validação compara com a incerteza da medição; verificação compara implementações ou formulações |
| KP-7 | `vc-nao-confirmada` é aviso, não erro | VC proposta pelo autor é estado previsto no BCCT-12 §4.6; errar aqui obrigaria a rebaixar a PRP-0001 sem evidência nova |
| KP-8 | Só `depende_de` e `deriva_de` propagam autorização | São as relações de uso computacional; as outras são conceituais ou bibliográficas |
| KP-9 | Retirar a relação do `MOD-0001` em vez de criar entrada para a interpolação | Criar a entrada é pesquisa e expansão; a K+ só corrige a associação |
| KP-10 | `testado_por` continua gerado | Rastreabilidade útil para o Observatório; o relatório diz que não é evidência |
| KP-11 | `revisoes` é opcional no esquema e exigido pelo compilador só para R2 e R3; `escopo` é exigido só no CV de validação em E2 e E3 | As entradas em R0 e os CV de verificação continuam válidos, sem campo vazio inventado |

### 4.9 Critérios de aceitação

| Critério | Situação | Evidência |
|---|---|---|
| Os dez achados investigados nos oito passos pedidos | **Atendido** | Seção 4.3 |
| Cada achado reproduzido por teste que falhava antes e passa depois | **Atendido** | 54 falhas antes (log no pacote); 68 de 68 depois. As partes refutadas têm teste que já passava |
| Testes adversariais da lista pedida | **Atendido** | Ver a lista abaixo da tabela |
| Aceitar o que está bem estruturado | **Atendido** | Controles positivos (lista abaixo da tabela) |
| Preservar os 24 registros científicos, as fontes e a `OPO-0001` | **Atendido** | Nenhuma entrada apagada. Cinco mudaram de versão, com histórico; fontes e `OPO-0001` sem mudança |
| Separação dos eixos; nenhuma promoção automática | **Atendido** | Nenhum nível subiu. A única mudança de estado gerado (`MOD-0001`, U1 → U0) é correção |
| Nada operacional alterado | **Atendido** | `git diff` restrito a `bcct/`, `tools/bcct/`, `tests/bcct/` e documentos |
| Avisos investigados, nenhum suprimido | **Atendido** | Seção 4.6 |
| Funcionamento offline, modularidade, nenhuma dependência nova | **Atendido** | Nada novo no bundle; nenhum pacote novo no `package.json` |
| Revisão humana dos resultados | **Não atendido** | Tudo em R0, inclusive este relatório |

Testes adversariais da lista pedida:

| Pedido | Testes |
|---|---|
| Registros incompletos | CV sem escopo, sem saída, sem casos |
| Referências inexistentes | CV que valida entrada inexistente |
| IDs duplicados | CV duplicado; rótulos repetidos |
| Dependências transitivas | A1 → A0 por cadeia |
| Saídas ausentes, NaN e Infinity | Saída ausente; NaN e Infinity no resultado e no esperado |
| Exceções | `TypeError`, `Error`, valor lançado, `RangeError` |
| Tolerâncias inadequadas | Infinita, NaN, negativa, invertida, zero, sem tipo, abaixo da precisão |
| Unidades incompatíveis | Unidade de outra grandeza |
| Resultados parciais | Uma saída errada entre dez |
| Evidência insuficiente | Título de teste; implementação de referência no lugar do app |
| Promoções indevidas | VC2, VC3, R2, R3; estado gerado escrito à mão |
| Associações incorretas | `MOD-0001` × TER-002; uso sem marcador |

Controles positivos (o que está bem estruturado é aceito):

- cópia sem mudança;
- VC2 com dados independentes;
- R2 com registro completo;
- tolerância combinada;
- incerteza padrão com k;
- validação regional sintética;
- X1 com módulo do app marcado;
- referência conceitual que não bloqueia.

### 4.10 Limitações e questões para o Júlio

1. **Revisão R0.** A K+ foi feita por IA, sem revisão humana. A auditoria que a motivou também é de IA, e concordância entre IAs não valida nada.
2. **Divergência entre o BCCT-10 §1.3 e o BCCT-12 §7.9, regra 3.** O primeiro admite VC2 por “outra formulação”; o segundo só deixa a VC subir com experimento ou campo. O compilador segue a regra 3. **Decisão do Júlio:** manter a regra 3 e ajustar o exemplo do BCCT-10, ou admitir VC2 por formulação independente com critério próprio.
3. **Declarações não julgadas.** Relação com o ajuste, condições de uso e independência do revisor são declaradas; o compilador exige, o revisor confere.
4. **Identificação documental do revisor**, sem autenticação criptográfica (K-AUD-07).
5. **Escopo.** “Abrangente” é inviável até existir domínio estruturado; a regra estrita pode subcontar validação publicada (K-AUD-09).
6. **Incerteza.** Não há orçamento combinado; a natureza da incerteza do `CV-0004` está a confirmar (K-AUD-08).
7. **Declarações do registro de executores.** O campo `modulo` é declarado, e o hash é por arquivo (K-AUD-05).
8. **Checagens sintáticas da K continuam:** independência do oráculo por leitura de imports; IA reconhecida por lista de nomes.

### 4.11 Pendências

Candidatas a `ACH`, `LAC` ou `PQ` do Programa A. Os IDs só são atribuídos quando o Júlio aprovar.

1. **Entrada própria do método de interpolação do TER-002.** Natureza de método numérico em tabela de propriedades, com o erro por fluido e por faixa, inclusive nas tabelas de bolha e de orvalho das misturas. Substitui os itens 7 e 8 da seção 3.11. O TER-003 usa a mesma forma para extrapolar até 6 K perto do ponto crítico (BCCT-02), onde a inclinação local cresce depressa (na água, 1,85 vez −h_lv/R_esp a 600 K e 4,2 vezes a 640 K, pela mesma conta do teste do K-AUD-10; o script auxiliar e a saída estão no pacote da etapa, em `resultados/`). O erro dessa extrapolação não foi medido e entra na mesma pendência.
2. **Divergência sobre VC2** (seção 4.10, item 2).
3. **Domínio estruturado nas entradas.** Habilita “abrangente” e permite conferir a recusa por domínio contra a entrada.
4. **Natureza da incerteza de Guildner, Johnson e Jones**, no artigo original.
5. **Orçamento de incerteza combinada** para comparações de validação (GUM; PB-001).

### 4.12 Parecer técnico sobre a etapa L

Não há impedimento técnico. A K+ reforçou o que a L vai consumir:

- estados por eixo, com o escopo da validação;
- evidências estruturadas, com hash do módulo;
- casos e comparações com identificadores únicos;
- falhas classificadas;
- grafo de dependência computacional.

O Observatório pode contar evidências por grau de independência e por âmbito, e mostrar a VC com o escopo, sem motor novo. A migração da taxonomia para `bcct/taxonomia/` não toca nada do que a K+ mudou, e os 22 nós TX usados no piloto continuam valendo.

Antes da L, recomenda-se ao Júlio:

1. decidir a divergência sobre VC2 (seção 4.10, item 2), porque ela muda o que o Observatório conta como VC2;
2. decidir os candidatos das seções 3.11 e 4.11;
3. fazer a revisão humana de ao menos uma entrada (`EQ-0001`), agora com o registro estruturado, para exercitar o caminho de R0 a R2 antes de a base crescer.

A etapa L **não foi iniciada**.

### 4.13 O que pedir a um revisor

Conferir, não concordar:

1. Se as seis classes de falha cobrem o que importa e se a fronteira entre domínio e entrada inválida nas implementações de referência está certa.
2. Se a leitura dos critérios de VC do BCCT-10 está fiel (K-AUD-03), inclusive na divergência sobre “outra formulação”.
3. Se os tipos de tolerância e o tratamento perto de zero têm sentido metrológico (GUM).
4. A conta do K-AUD-10: a razão das inclinações igual a 1/(Z''·(1 − ρ''/ρ')).
5. Se algo que deveria ser recusado ainda passa. O pacote traz os testes adversariais para novas tentativas.

---

## 5. Complementação final da K+

Pedido do Júlio em 2026-12-13, antes da etapa L: uma “intervenção corretiva pontual para solucionar integralmente as limitações de infraestrutura remanescentes”. Compreende quatro correções (K-AUD-09, KP-01, KP-02 e KP-03) e a harmonização entre o BCCT-10 e o BCCT-12 sobre os níveis de validação. Não é uma das quatro etapas da Fase 1, e a etapa L não foi iniciada.

KP-01, KP-02 e KP-03 são os nomes do pedido e não têm relação com as decisões KP-1 a KP-11 da seção 4.8. As decisões desta seção levam o prefixo KF.

### 5.1 O pedido

| Item | Pedido (resumo) |
|---|---|
| K-AUD-09 | Concluir a estrutura de domínios de validação, com estes aspectos: domínios uni e multidimensionais; intervalos contínuos e discretos; limites abertos e fechados; temperatura e pressão; fluido e composição; estados físicos e regiões de fase; condições operacionais; hipóteses; unidades e grandezas; restrições matemáticas; condições de contorno; regiões excluídas; incertezas experimentais; evidências independentes; cobertura demonstrada. Distinguir domínio declarado, investigado, verificado e validado. Pontos experimentais não validam sozinhos a região entre eles. Suportar validação pontual, regional e abrangente sem classificar acima da evidência |
| KP-01 | Correspondência inequívoca entre função executada, módulo declarado, código-fonte, ID científico, versão, hash, caso de teste e evidência. Trocar só o caminho declarado do módulo não pode produzir X1 |
| KP-02 | Compatibilidade entre grandezas por identidade semântica, e não só por igualdade dimensional: energia × torque; frequência × atividade; pressão × densidade volumétrica de energia; calor específico × entropia específica; temperatura absoluta × diferença de temperatura |
| KP-03 | Distinguir pontos testados, conjuntos discretos, intervalos investigados, regiões com cobertura demonstrada, regiões sem evidência, interpolação e extrapolação. O mínimo e o máximo dos pontos testados não bastam para declarar validada uma região contínua |
| Harmonização | Comparação matemática é verificação matemática. Comparação entre algoritmos é verificação computacional. Comparação entre formulações é verificação cruzada. Comparação com evidência experimental ou de campo é validação científica empírica. Concordância entre modelos não promove a VC sozinha |

Condições do pedido:

- confirmar ou refutar cada fragilidade antes de corrigir;
- testes adversariais e nenhuma regressão;
- nenhuma promoção: R0 e A0 ficam onde estão;
- não iniciar a L;
- não reformular a arquitetura, não repetir pesquisa e não alterar app, fórmulas ou taxonomia;
- Adegas pausado e PR #92 intacto.

### 5.2 Método: confirmar ou refutar antes de corrigir

Antes de qualquer correção foram escritos 20 testes adversariais, a primeira versão de `tests/bcct/complementacao.test.ts`, e rodados contra o código da K+ (commit `be76973`). **19 falharam e 1 passou.** Uma sonda guardou o estado compilado de cada cenário. O teste inicial, o log e a sonda estão no pacote da etapa, em `resultados/antes/`.

| Fragilidade | O que a K+ fazia (sonda) | Veredito |
|---|---|---|
| KP-01: trocar só o `modulo` do executor por `src/core/exemplo.ts`, arquivo do app com o marcador `PRP-0001`, mantendo a função de referência | `PRP-0001` ia para **X1**, com evidências atribuídas a `src/core/exemplo.ts:1`, arquivo que não rodou | Confirmada |
| KP-01: no lugar da implementação, uma função constante que devolve 611,657 Pa sem calcular | Caso aprovado; a `PRP-0001` mantinha a VC1 com essa “evidência” | Confirmada |
| KP-01: marcador de arquivo | O marcador `EQ-0001, MOD-0001` no topo de `clapeyron.ts` ligava ao `MOD-0001` os dois casos da forma diferencial do `CV-0002`, que não implementa o modelo | Confirmada |
| KP-02: pressão esperada em J/m³; saída do executor em J/m³ | Aceitas, com o caso aprovado | Confirmada |
| KP-02: escopo que declara densidade volumétrica de energia; entropia específica no lugar de calor específico e de constante específica do gás | Aceitos, por terem a mesma dimensão | Confirmada |
| KP-02: J para torque, Hz para atividade, °C para diferença de temperatura | Aceitos: o registro não tinha como distinguir | Confirmada |
| KP-03: dois pontos, 273,16 K e 300 K | Escopo **“regional” de 273,16 K a 300 K**: a envoltória mínimo–máximo virava região validada | Confirmada |
| K-AUD-09: escopo “abrangente” | Sempre recusado, por falta de domínio estruturado: não era representável | Confirmada (limitação) |
| Harmonização: caso de verificação com independência `experimento` | Aceito | Confirmada |
| Harmonização: comparação matemática | `matematica` recusado pelo esquema: a classe não existia | Confirmada |
| Harmonização: concordância entre formulações sustentando VC1 | Já recusada (`vc-sem-evidencia`), pela regra 3 do BCCT-12 §7.9 | **Refutada.** Era o teste que passou; ficou como teste de regressão |

Depois das correções, o arquivo tem **44 testes, todos passando**. Os 24 testes novos são controles positivos, testes de unidade de `tools/bcct/dominios.ts` e variantes das fragilidades:

| Grupo | Testes |
|---|---|
| KP-01 | 8 |
| KP-02 | 11 |
| KP-03 | 7 |
| K-AUD-09 | 4 |
| Domínios e cobertura (unidade) | 7 |
| Harmonização | 7 |

### 5.3 Resultado individual das correções

#### KP-01 · Integridade da implementação verificada

**Correção.** Cada executor de `tools/bcct/referencia/executores.ts` declara agora a função (`funcao`), o `modulo` e as portas tipadas (grandeza e unidade). Para cada executor, o compilador faz cinco passos:

1. **Arquivo real.** Lê do motor JavaScript em que arquivo a função executada foi definida (inspetor do V8, `[[FunctionLocation]]`; `tools/bcct/procedencia.ts`).
2. **Comparação com o declarado.** Confere esse arquivo com o `modulo` declarado:
   - se diferem: `executor-modulo-divergente`;
   - sem localização (função nativa ou ligada por `bind`): `executor-sem-procedencia`;
   - definida fora do repositório: `executor-fora-do-repositorio`.
3. **Declaração e marcador.** Acha a declaração da função pelo nome, nesse arquivo, e lê os marcadores `// BCCT:` só no bloco de comentário contíguo acima dela. Se não achar a declaração: `executor-sem-declaracao`. Os quatro diagnósticos são erros. O caso roda, mas não produz evidência.
4. **Condição da evidência.** A evidência só nasce de executor íntegro cujo marcador, na declaração, cite o ID do alvo. Caso que declara `verifica` ou `valida` sem isso dá `evidencia-sem-implementacao`, também erro.
5. **Conteúdo da evidência.** Cada evidência registra:
   - entrada e versão;
   - CV e versão;
   - caso (CV/rótulo) e classe de comparação;
   - função executada;
   - módulo real e módulo declarado;
   - declaração e marcador (arquivo:linha);
   - SHA-256 do arquivo executado, que serve de versão da implementação.

Em `clapeyron.ts` e `iapws-sr1-86.ts`, o marcador de arquivo virou marcador por função (KF-2).

**Teste adversarial → resultado:**

| Teste | Resultado |
|---|---|
| Módulo trocado para um arquivo do app com marcador | X0, `executor-modulo-divergente` |
| Arquivo do app que só reexporta a função de referência | X0 e `executor-modulo-divergente`: o motor aponta o arquivo de referência |
| Função constante no lugar da implementação | Sem evidência e sem VC |
| Função ligada por `bind` | `executor-sem-procedencia` |
| Marcador no topo do arquivo, separado da declaração | `evidencia-sem-implementacao` |

**Controle positivo.** Numa cópia temporária do repositório, uma função do app declarada com o marcador e de fato executada dá X1. A falta de autorização continua erro.

**No registro real:**

- todos os casos têm executor íntegro;
- evidências: **22**, contra 24 na K+. Saíram as duas do `MOD-0001` vindas da forma diferencial do `CV-0002`; as do `MOD-0001` vêm agora só de `pressaoIntegrada`;
- nenhum estado mudou.

**Limitação.** O hash cobre o arquivo em que a função foi definida, e não as dependências que ela importa (seção 5.7).

#### KP-02 · Identidade semântica das grandezas

**Correção.** A GRZ ganhou o campo `especie`, obrigatório em E2 e E3. As regras ficam em `tools/bcct/grandezas.ts`, todas explícitas e com fonte no BIPM-SI-2019, já registrado:

| Regra | Conteúdo | Fonte |
|---|---|---|
| Identidade | Duas grandezas são compatíveis só quando são a mesma GRZ ou quando uma é caso da outra por `e_um` declarado. A direção importa: a específica demonstra a geral, nunca o contrário | — |
| Unidade aceita | Comparada pela forma simbólica com `unidade_si` e `unidades_aceitas` da GRZ. J/m³ tem a dimensão do Pa e não é unidade de pressão | — |
| Unidades reservadas | Hz só para frequência; Bq só para atividade; Gy só para dose absorvida e kerma; Sv só para equivalente de dose | Tabela 4, nota (d), p. 134; §2.3.4, p. 136 |
| Unidade proibida | J nunca para torque | §2.3.4, p. 136 |
| Escala afim | °C com deslocamento só em temperatura; nunca em diferença de temperatura | §2.3.4, p. 136; Tabela 4, nota (f), p. 134 |
| Classe dimensional | Uma GRZ que reúne grandezas diferentes de mesma dimensão é marcada `classe-dimensional`. Serve à checagem dimensional e não dá identidade a porta de executor, eixo de domínio nem escopo | — |

Essas regras valem em todos os pontos de comparação:

- portas do executor (`executor-porta-invalida`, `grandeza-incompativel`, `unidade-nao-aceita`);
- valores esperados e tolerâncias (`unidade-nao-aceita`);
- eixos de domínio (`dominio-grandeza-sem-identidade`, `dominio-eixo-incompativel`);
- escopo de validação (`escopo-grandeza-sem-identidade`, `escopo-grandeza-nao-comparada`).

**Teste adversarial → resultado:**

| Teste | Resultado |
|---|---|
| Pressão esperada em J/m³ | Recusada |
| Saída do executor em J/m³ | Recusada |
| Tolerância em J/m³ | Recusada |
| Escopo que declara densidade volumétrica de energia | Recusado |
| Entropia específica comparada como calor específico ou constante do gás | Recusada |
| `e_um` na direção contrária | Recusado |
| J em torque | Recusado |
| Hz em atividade e Bq em frequência | Recusados |
| °C em diferença de temperatura | Recusado |
| Porta de executor com grandeza de classe dimensional | Recusada |

**No registro real:**

- as oito GRZ passaram à versão 2, com espécie;
- `GRZ-0004` (energia molar por unidade de temperatura) é classe dimensional: reúne a constante molar dos gases, a entropia molar e a capacidade térmica molar. As notas foram reescritas, com o texto anterior no histórico;
- o uso dela aparece como aviso `grandeza-classe-dimensional` em `CST-0001` e `EQ-0002`, em vez de ser escondido (KF-5).

#### KP-03 · Cobertura efetiva da validação

**Correção.** A cobertura demonstrada sai só dos pontos executados com evidência aprovada (`tools/bcct/dominios.ts`).

Pontos testados não formam região. Uma região só conta com três condições:

- o caso declara `cobertura.espacamento_maximo` num eixo, com valor, unidade e justificativa;
- dois pontos vizinhos **do mesmo caso** ficam a uma distância que não passa desse espaçamento;
- em mais de um eixo, todos os cantos da célula foram testados.

O que fica fora:

- extrapolação nunca conta;
- ponto fora do domínio declarado vai para `foraDoDeclarado` (aviso `cobertura-fora-do-dominio-declarado`) e não cobre nada;
- ponto fora do domínio que o próprio caso diz ter investigado é erro (`ponto-fora-do-dominio-investigado`);
- entrada do caso que não é eixo do domínio dá erro (`dominio-entrada-sem-eixo`): projetar o ponto ignorando a variável cobriria valores dela que não foram testados.

O escopo de validação compilado deixou de ter “faixa” (mínimo e máximo). Agora traz a abrangência calculada, as grandezas, os pontos e as regiões de interpolação declarada.

| Categoria pedida | Como aparece |
|---|---|
| Pontos testados | `pontos`: coordenadas, caso e categorias de cada ponto aprovado |
| Conjuntos discretos | Eixo com `valores`: coberto ponto a ponto pelos valores testados |
| Intervalos investigados | `dominio_investigado` do caso |
| Regiões com cobertura demonstrada | `regioes`: só a interpolação declarada, entre pontos vizinhos testados |
| Regiões sem evidência | Tudo o que o domínio declarado tem fora de pontos e regiões. A abrangência fica abaixo de “abrangente” e o relatório mostra o que foi coberto |
| Interpolação | Só com espaçamento máximo justificado |
| Extrapolação | Nunca conta |

**Teste adversarial → resultado:**

| Teste | Resultado |
|---|---|
| Dois pontos distantes | Pontual, não regional |
| Com espaçamento de 20 K | Só a região entre vizinhos |
| Lacuna maior que o espaçamento | Fica sem cobertura |
| Ponto fora do investigado | Erro |
| Ponto de outro fluido (`agua-pesada`) | Fora do declarado; `vc-fora-do-dominio-declarado` se for o único |
| Extrapolação | Não conta |
| Entrada sem eixo | Erro |

**No registro real:** a VC1 da `PRP-0001` continua **pontual**, só em T = 273,16 K (`CV-0004`).

#### K-AUD-09 · Validação científica abrangente

**Correção.** A entrada pode declarar `dominio`, que é o domínio de validade declarado. Valem para PRP, EQ e MOD, sempre com fonte. O caso CV declara `dominio_investigado`, exigido no CV de validação em E2 e E3. O estado compilado guarda os quatro domínios separados:

| Domínio | O que é |
|---|---|
| Declarado | Onde a entrada diz valer |
| Investigado | O que cada caso examinou |
| Verificado | Cobertura dos casos de verificação aprovados com evidência |
| Validado | Cobertura dos casos de validação empírica aprovados. A VC1 usa todos esses casos; a VC2, só os de dados independentes do ajuste |

| Aspecto pedido | Representação | Conferido pelo compilador? |
|---|---|---|
| Uni e multidimensional | `variaveis`: um ou mais eixos (produto cartesiano) | Sim. Em mais de um eixo, a célula exige todos os cantos testados |
| Contínuo e discreto | Eixo com `intervalos` (união) ou `valores` | Sim |
| Limites abertos e fechados | `min_incluso`, `max_incluso` | Sim, por comparação exata |
| Temperatura e pressão | Eixos com GRZ e unidade aceita | Sim |
| Fluido e composição | `categorias.fluido`, `categorias.composicao` | Sim. Cada combinação de categorias precisa da própria cobertura |
| Estados físicos e regiões de fase | `categorias.estado_fisico`, `categorias.regiao_de_fase` | Sim |
| Condições operacionais | `categorias.condicao_operacional` | Sim |
| Hipóteses científicas | `hipoteses` | Não: texto (KF-9) |
| Unidades e grandezas | Eixo com GRZ de identidade e unidade aceita (KP-02) | Sim |
| Restrições matemáticas | `restricoes` | Não: texto (KF-9) |
| Condições de contorno | `condicoes_de_contorno` | Não: texto (KF-9) |
| Regiões excluídas | `excluidas`, com motivo | Sim. Saem do que precisa ser coberto, e ponto nelas fica fora do domínio |
| Incertezas experimentais | `incerteza` do eixo (valor, unidade, natureza, k) | Registrada. Não amplia nem reduz a cobertura (KF-12) |
| Evidências independentes | O domínio validado da VC2 usa só casos `independente-do-ajuste` | Sim |
| Cobertura demonstrada | `dominios.verificado`, `dominios.validado.vc1`, `dominios.validado.vc2` | Sim |

A abrangência é calculada por contenção exata e segue a ordem nenhuma < pontual < regional < abrangente. “Abrangente” exige que a cobertura contenha todo o domínio declarado, descontadas as regiões excluídas.

Quando o escopo declarado no caso difere da abrangência calculada:

- declarado acima do calculado: erro `escopo-abrangencia-incoerente`;
- declarado abaixo: aviso `escopo-abrangencia-subdeclarada`, e vale o declarado.

Grade acima de `LIMITE_GRADE` (200 000 células): a cobertura não é calculada e o relatório diz “não conferida”. Nunca é concedida (KF-10).

**Teste adversarial → resultado:**

| Teste | Resultado |
|---|---|
| Domínio declarado e quatro domínios no estado | Separados |
| “Abrangente” com cobertura completa (cenário sintético) | Representável e aceito |
| “Abrangente” com lacuna, ou sem chegar ao limite superior | Recusado |
| Capacidade de representar “abrangente” | Nada é promovido: tudo em R0 e A0, VC1 pontual |

**No registro real:**

- só a `PRP-0001` ganhou domínio declarado, com fonte: IAPWS-SR1-86-1992, eq. (10), p. 6. O conteúdo: T ∈ [273,16; 647,096] K, fechado; fluido água ordinária; região de saturação líquido–vapor;
- o `CV-0004` ganhou domínio investigado: T = 273,16 K, mesmas categorias. A composição isotópica da amostra medida ficou “a confirmar” na nota;
- nenhuma outra entrada ganhou domínio, porque declarar um domínio sem pesquisa seria inventar (KF-6).

Resultado compilado da `PRP-0001`:

| Domínio | Conteúdo |
|---|---|
| Verificado | Pontual: 273,16 K; 373,1243 K; 647,096 K (`CV-0003`) |
| Validado VC1 | Pontual: 273,16 K (`CV-0004`) |
| Validado VC2 | Nenhuma |

#### Harmonização · Níveis de validação (BCCT-10 × BCCT-12)

**Correção.** A classe de comparação de cada caso sai do grau de independência declarado:

| Grau (`independencia`) | Classe de comparação | Sobe a VC? |
|---|---|---|
| `matematica` (novo) | Verificação matemática | Não |
| `implementacao` | Verificação computacional | Não |
| `modelo`, `dados` | Verificação cruzada | Não |
| `experimento`, `campo` | Validação científica empírica | Sim, pelos critérios do BCCT-10 §1.3 |
| `revisor` | Não é comparação | Não |

O erro `classe-de-comparacao-incoerente` cobre três situações:

- caso de verificação com grau experimento ou campo, porque comparar com medição é validação e precisa de escopo e domínio investigado;
- caso de validação com outro grau;
- caso com grau `revisor`, que não é comparação: a revisão humana fica em `revisoes` (K-AUD-07).

A evidência e o relatório mostram a classe.

**Documentos:**

- BCCT-10, versão 2.3:
  - a linha VC2 da §1.3 exige evidência experimental ou de campo que não participou do ajuste. A concordância com outra formulação passou a ser verificação cruzada;
  - tabela nova das classes de comparação;
  - o item “Divergência” virou “Harmonização”;
  - texto anterior no histórico.
- BCCT-12, versão 2.4: linha **Matemática** na tabela dos graus de independência da §7.9 e nota da complementação.
- A regra 3 do BCCT-12 §7.9, que só deixa a VC subir com experimento ou campo, já estava certa e não mudou.

**Teste adversarial → resultado:**

| Teste | Resultado |
|---|---|
| Verificação com experimento | Recusada |
| Validação com modelo | Recusada e não sobe a VC |
| `matematica` | Aceita como verificação matemática |
| `MOD-0001` declarado em VC1 só com verificação cruzada | `vc-sem-evidencia` |

**No registro real:**

- `CV-0001` e `CV-0003`: verificação computacional;
- `CV-0002`: verificação cruzada;
- `CV-0004`: validação empírica.

Nada mudou de nível.

### 5.4 Registros alterados

Nenhuma entrada foi apagada nem promovida. Cada mudança de versão tem linha de histórico datada de 2026-12-13.

| Registro | Versão | Mudança |
|---|---|---|
| `GRZ-0001`, `0002`, `0003`, `0005`, `0010`, `0011`, `0012` | 1 → 2 | `especie` (pressão, temperatura termodinâmica, massa molar, massa específica, entalpia específica, volume específico, constante específica do gás) |
| `GRZ-0004` | 1 → 2 | `especie: classe-dimensional`; notas reescritas, com o texto anterior no histórico |
| `PRP-0001` | 1 → 2 | `dominio` declarado, com fonte |
| `CV-0004` | 2 → 3 | `dominio_investigado` |
| Esquemas `comum`, `grz`, `cv`, `prp`, `eq`, `mod` | — | Independência `matematica`; `especie`; `dominio`, `dominio_investigado` e `cobertura` |

Fontes, `OPO-0001`, CAU, RIN, CPT, CST, EQ e MOD não mudaram de conteúdo. A procedência das evidências mudou nos marcadores de `tools/bcct/referencia/`, sem mudar nenhum cálculo: as funções de referência são as mesmas.

### 5.5 Verificação final, comparada com a K+

| Verificação | Etapa K+ | Complementação final |
|---|---|---|
| `npm run bcct` | 7 arquivos, 180 testes | 8 arquivos, **225 testes**: 180 + 44 da complementação + 1 de esquema em `regras.test.ts` |
| Testes da complementação | — | Antes das correções: 20 testes, 19 falhando. Depois: **44 de 44** |
| `npm test` | 77 arquivos, 1018 testes | **78 arquivos, 1063 testes, todos passando** |
| `tsc --noEmit` | Passa | Passa (EXIT 0) |
| `npm run build` | Passa | Passa (EXIT 0). Os avisos de importação dinâmica do Capacitor e de bloco maior que 500 kB são do bundle do app, que não mudou. Nada da BCCT no `dist/` |
| Compilador sobre `bcct/` | 40 entradas, 0 erros, 6 avisos, 1 informação; 182 arestas (14 explícitas, 68 implícitas, 82 inversas, 18 geradas) | 40 entradas, **0 erros, 8 avisos, 1 informação**; 187 arestas (14 explícitas, 68 implícitas, 82 inversas, 23 geradas) |
| Casos CV | 14 casos; 24 evidências | 14 casos, todos com executor íntegro; 39 comparações aprovadas e 2 recusas por domínio; **22 evidências** |
| Código do app | Inalterado | Inalterado: `git diff` vazio em `src/`, `netlify/`, `public/` e `android/` desde a K+ |

Diferenças:

- **Arestas:** +5 geradas, todas `implementado_em`. O marcador por função dá 9 dessas relações, onde o marcador de arquivo dava 4.
- **Evidências:** −2, as do `MOD-0001` vindas da forma diferencial (KP-01).

Testes da K+ ajustados, cada um com comentário:

- `adversariais.test.ts`: o teste do módulo trocado esperava X1 e agora espera X0 e `executor-modulo-divergente`. O texto anterior foi citado no comentário. O teste “regional” sintético virou “dois pontos distantes não validam a região”;
- `compilador.test.ts`: dois avisos novos na lista esperada;
- `regras.test.ts`: espécie na amostra de GRZ e um teste novo de espécie obrigatória.

### 5.6 Os avisos do compilador

Os seis avisos da K+ continuam, pelas razões da seção 4.6. Nenhum foi suprimido. Entraram dois:

| Aviso | Investigação | Classificação | Situação |
|---|---|---|---|
| `grandeza-classe-dimensional` `CST-0001` | A constante molar dos gases usa a `GRZ-0004`, que reúne grandezas de mesma dimensão (KP-02) | Legítimo: falta uma GRZ específica. Criá-la seria expansão do registro | Mantido |
| `grandeza-classe-dimensional` `EQ-0002` | A variável R da equação do gás ideal usa a `GRZ-0004` | Legítimo, pelo mesmo motivo | Mantido |

A informação `vc-parcial` da `PRP-0001` agora descreve a cobertura pelos pontos: “pontos T = 273.16 K; nenhuma região de interpolação”.

### 5.7 Decisões técnicas

| # | Decisão | Por quê |
|---|---|---|
| KF-1 | A procedência vem do motor JavaScript, não do registro | O `modulo` do registro é declaração; só o motor sabe onde a função foi definida. Um hash do módulo declarado continuaria aceitando a troca de caminho |
| KF-2 | Marcador por declaração, não por arquivo | Um arquivo implementa várias entradas. O marcador de arquivo ligava a forma diferencial ao `MOD-0001` |
| KF-3 | A versão da implementação é o SHA-256 do arquivo da função | É determinístico e simples. Cobrir o grafo de imports traria complexidade que o piloto não pede. A limitação está registrada |
| KF-4 | Identidade por `especie`, `e_um` dirigido e unidades aceitas; regras de unidade em tabelas explícitas com fonte | São regras auditáveis, sem inferência |
| KF-5 | `GRZ-0004` marcada como classe dimensional, com aviso, em vez de criar GRZ novas | Criar grandezas seria expansão do registro. O aviso deixa a pendência visível |
| KF-6 | Domínio declarado opcional na entrada; domínio investigado exigido só no CV de validação em E2 e E3 | Não inventar domínio para entradas cujo domínio não foi pesquisado |
| KF-7 | Região só por espaçamento máximo justificado, entre vizinhos do mesmo caso, com todos os cantos testados | Atende ao KP-03 sem inventar evidência. A justificativa é declaração conferida pelo revisor |
| KF-8 | Abrangência calculada; declarar acima é erro, abaixo é aviso | Nunca classificar acima da evidência; declarar abaixo é conservador |
| KF-9 | Hipóteses, restrições matemáticas e condições de contorno ficam em texto | Mecanizá-las exigiria avaliar expressões, o que a etapa K proíbe |
| KF-10 | Grade acima de 200 000 células não é calculada e aparece como não conferida | Limita o custo no build sem conceder nada |
| KF-11 | A classe de comparação deriva de `independencia`, sem campo novo | Duas declarações poderiam divergir |
| KF-12 | A incerteza da coordenada é registrada e não muda a cobertura | Sem orçamento de incerteza (GUM), ampliar a cobertura pela incerteza seria inventar |

### 5.8 Critérios de aceitação

| Critério | Situação | Evidência |
|---|---|---|
| Cada fragilidade confirmada ou refutada antes da correção | **Atendido** | Seção 5.2; log e sonda em `resultados/antes/` |
| Testes adversariais; verificações existentes rodadas; nenhuma regressão | **Atendido** | 1063 de 1063; os ajustes de teste da K+ estão comentados (seção 5.5) |
| Trocar só o caminho do módulo não dá X1 | **Atendido** | `executor-modulo-divergente`; X0 |
| Identidade semântica nos cinco pares pedidos | **Atendido** | Seção 5.3, KP-02 |
| Mínimo e máximo não declaram região validada | **Atendido** | Escopo sem faixa; dois pontos ficam pontuais |
| Quatro domínios distintos; validação pontual, regional e abrangente representáveis | **Atendido** | Seção 5.3, K-AUD-09 |
| Nenhuma classificação acima da evidência | **Atendido** | `escopo-abrangencia-incoerente`; testes de abrangente com lacuna |
| Harmonização BCCT-10 × BCCT-12 | **Atendido** | BCCT-10 2.3; BCCT-12 2.4 |
| Representar abrangente não promove registros; R0 e A0 preservados | **Atendido** | Todos os estados iguais aos da K+; VC1 da `PRP-0001` pontual |
| Nada operacional alterado; taxonomia e fórmulas intactas | **Atendido** | `git diff` vazio no app; nenhum nó TX mudou; as funções de referência calculam o mesmo |
| Revisão humana | **Não atendido** | Tudo em R0, inclusive este relatório |

### 5.9 Limitações

1. **Revisão R0.** A complementação foi feita por IA, sem revisão humana.
2. **Hash por arquivo.** O SHA-256 cobre o arquivo da função, não as dependências importadas. Uma mudança só numa dependência não muda o hash registrado; o caso, porém, roda de novo a cada compilação.
3. **Inspetor do V8.** A procedência depende do inspetor do Node. Isso só acontece no build e nos testes, nunca no celular; sem inspetor, não há evidência (`executor-sem-procedencia`).
4. **Declaração pelo nome.** A declaração é achada pelo nome da função no arquivo real. Duas declarações com o mesmo nome no mesmo arquivo dão erro (“declaração ambígua”); o compilador não escolhe uma.
5. **Restrições, condições de contorno e hipóteses em texto** (KF-9).
6. **Interpolação declarada.** O espaçamento máximo e a justificativa são declarações. O compilador confere a geometria; a física da interpolação fica com o revisor.
7. **`LIMITE_GRADE`.** Domínios com muitas células ficam como não conferidos (KF-10).
8. **Classe dimensional.** Faltam as GRZ específicas para constante molar, entropia molar e capacidade térmica molar.
9. **Composição isotópica** da amostra do `CV-0004`: a confirmar.
10. **Incerteza.** Não há orçamento combinado (seção 4.10, item 6, que continua valendo).

### 5.10 O que da seção 4 foi superado

A seção 4 fica como foi apresentada. A complementação mudou isto:

| Onde | O que dizia | O que vale agora |
|---|---|---|
| §4.10, item 2, e §4.11, item 2 | Divergência sobre VC2 à espera de decisão | Resolvida pelo Júlio com as classes de comparação (seção 5.3, harmonização) |
| §4.10, item 5 | “Abrangente” inviável sem domínio estruturado | Representável; nenhum registro tem essa classificação |
| §4.10, item 7 | Campo `modulo` declarado; hash por arquivo | O módulo é conferido contra o motor; o hash continua por arquivo (seção 5.9, item 2) |
| §4.11, item 3 | Domínio estruturado pendente | Implementado. Só a `PRP-0001` declara domínio |
| §4.12, recomendação 1 | Decidir a divergência sobre VC2 antes da L | Atendida |
| §4.5 e §4.9 | Escopo com “faixa” mínimo–máximo; controle positivo “validação regional sintética” | Escopo com pontos e regiões; o controle regional agora exige espaçamento justificado |

### 5.11 Parecer sobre a etapa L

Não há impedimento técnico. O Observatório pode mostrar o que a complementação acrescentou sem motor novo:

- os quatro domínios por entrada;
- a classe de comparação de cada evidência;
- a procedência (função, módulo, declaração, hash).

Antes da L, recomenda-se ao Júlio:

1. decidir os candidatos das seções 3.11 e 4.11;
2. fazer a revisão humana de ao menos uma entrada, para exercitar o caminho de R0 a R2.

A etapa L **não foi iniciada** e espera a autorização do Júlio.

---

## 6. Etapa L · Correções da auditoria final, taxonomia no registro e Observatório

### 6.1 O pedido

Depois da revisão independente da auditoria final da K+ (a revisão foi feita com outra IA, o que não conta como validação científica), o Júlio aprovou a direção arquitetural e autorizou:

1. corrigir primeiro o AF-06 e o AF-05, e reverificar os achados originais da etapa J;
2. tratar os demais achados mecanicamente corrigíveis, sem reformulação arquitetural desnecessária;
3. executar a etapa L inteira: os 21 indicadores do [BCCT-10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md), §7.7, e o painel HTML do Observatório, com dados extraídos automaticamente do registro.

Restrições do pedido:

- não repetir a auditoria geral da K+;
- não reconstruir a arquitetura;
- não avançar para a etapa R;
- manter pausados o Ecossistema de Adegas e o novo simulador científico.

O app não mudou. Arquivos tocados:

- `tools/bcct/`
- `tests/bcct/`
- `bcct/`
- `docs/`
- o script `bcct:gerar` no `package.json`.

### 6.2 Correções da auditoria (AF-01 a AF-10)

**Método:** a mesma regra da K+. Cada achado ganhou primeiro um teste que reproduz o defeito e falha contra o compilador de `1530c7c` (`tests/bcct/correcoes-l.test.ts`, 20 testes). Só depois veio a correção. Os controles positivos mostram que o que era válido continua aceito.

| Medição | Falharam | Passaram |
|---|---|---|
| Antes, contra o compilador de `1530c7c` | 15 testes | os 5 controles positivos |
| Depois das correções | 0 | os 20 |

As sondas da auditoria foram rodadas de novo depois das correções. Os dois resultados estão no pacote da etapa.

| Achado | Antes | Correção | Depois |
|---|---|---|---|
| **AF-06** · espaçamento que reproduz a envoltória (prioritário) | S20: dois pontos nos extremos e `espacamento_maximo` de 1000 K davam VC1 “abrangente”, sem erro | **Erro** `cobertura-espacamento-sem-resolucao` quando o espaçamento é maior ou igual à menor largura do domínio (investigado ou declarado) naquele eixo; o eixo é descartado. Região por interpolação só conta com o caso em **R1 ou mais**; em R0 fica listada em `regioesNaoContadas`, com o aviso `cobertura-interpolacao-nao-revisada`. Célula com mais da metade da largura vira o aviso `cobertura-celula-ampla`, medido par a par. O espaçamento, a revisão e a conta aparecem no estado (`interpolacao`) e no relatório | S20 e S21: erro e cobertura pontual. S22 e S26 (R0): aviso e cobertura pontual |
| **AF-05** · `e_um` entre dimensões diferentes (prioritário) | S13: pressão `e_um` frequência, aceito | **Erro** `e_um-dimensao-incompativel`; a aresta recusada não entra na herança | S13: erro |
| AF-04 · `e_um` sem checagem de espécie | S12: pressão `e_um` densidade volumétrica de energia, aceito; o escopo herdava a GRZ | **Erro** `e_um-especie-incompativel`, salvo quando o alvo é classe dimensional; a herança não vale | S12: erro |
| AF-03 · vocabulário de espécie aberto | S10: “torque” com joule, aceito | Vocabulário fechado de 20 espécies com sinônimos (`grandezas.ts`): “torque” vira “momento-de-forca”, e a proibição do joule vale para os dois. Espécie fora do vocabulário dá o aviso `especie-fora-do-vocabulario` (o vocabulário cresce por decisão explícita, não por erro) | S10: `unidade-reservada` |
| AF-07 · “vale o declarado” × estado | S21: o aviso dizia “vale o declarado”, e o estado mostrava “abrangente” | O estado mostra o declarado quando ele fica abaixo do demonstrado e guarda o demonstrado em `abrangenciaDemonstrada`; o relatório mostra os dois | coerente |
| AF-09 · limite de grade | Grade 400 × 400 ficava “não calculada”: contavam-se cerca de (2n − 1)^k células | `regioesCobertas` enumera a partir dos pontos testados: o custo é pontos × (2^k − 1); fusão com mapa | 250 × 250 calculada; mesmo resultado numa grade pequena com lacunas |
| AF-01 · procedência por (arquivo, nome) | S01: um método homônimo recebia a declaração. S02: uma função renomeada chegava a X1 | O inspetor do V8 dá a linha e a coluna da função executada. A declaração tem de estar **nessa posição** (`declaradaNoPontoExecutado`); senão, erro de integridade `executor-declaracao-divergente` | S01 e S02: erro; S02 cai de X1 para X0; S04 (delegação legítima) continua X1 |
| AF-02 · hash só do arquivo da função | A dependência mudava, e o hash da evidência não | A evidência guarda também o **fecho de importações locais** (`fecho.arquivos` e `fecho.sha256`) | mudar a dependência muda o hash do fecho |
| AF-08 · classe e independência declaradas | — | Sem correção no compilador, por desenho: só um revisor humano confere de onde vem o número (R2, aviso `vc-nao-confirmada`) | continua (limitação) |
| AF-10 · “participou do ajuste” inferido da legenda | — | Documental. A direção é conservadora: tratar como dependente nunca infla a VC | continua: confirmar na ref. 30 de Saul e Wagner |

Pendências documentais da auditoria, resolvidas:

- `WAGNER-PRUSS-1993` ganhou o campo `avaliacao` completo, tirado do texto do PDF (§1 e §2, pp. 783–784), em `versao: 2`;
- os testes de controle positivo agora dizem isso no título.

**Interpolação exige R1.** R1 é autorrevisão documental, um portão fraco: ele impede que um caso recém-escrito sustente “regional” ou “abrangente” sem nenhuma releitura, mas não substitui o revisor humano. Nenhum caso real do registro usa interpolação, e nenhum estado real mudou com as correções: os mesmos 0 erros, 8 avisos e 1 informação.

### 6.3 Reverificação da etapa J

Feita em `tests/bcct/reverificacao-j.test.ts` (12 testes), contra as limitações do §2.7 e as correções do §2.8.

**Limitações do §2.7**

| # | Limitação | Situação |
|---|---|---|
| 1 | Checagens entre arquivos | Resolvida na K: o compilador as faz, e elas disparam |
| 2 | Registro sem entradas reais | Resolvida na K: toda entrada tem fonte verificável ou é fonte registrada |
| 3 | Itens de aplicação sem esquema (J-12) | Continua, até a etapa C do BCCT-05 |
| 4 | CAU com nomes curtos (J-10) | Continua, até existir vocabulário de falhas e sintomas |
| 5 e 6 | Regras fora do JSON Schema; forma não é conteúdo | Por desenho |
| 7 | Conjunto reservado de casos CV | Continua: decisão da etapa R |
| 8 | Nada da BCCT no celular | Continua, e conferido |

**Correções do §2.8:** as cinco continuam valendo.

**ACH-J01 a ACH-J07:** continuam sem lista no repositório. Para reverificar esses achados, o Júlio precisa enviar a lista. Nenhum foi inventado.

### 6.4 Taxonomia no registro

`tools/bcct/taxonomia.ts` lê o [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) e gera `bcct/taxonomia/TX-01.yaml` a `TX-58.yaml`. O teste confere que o gerado é igual ao que está no repositório. Nada foi decidido aqui: o conteúdo é o aprovado pelo Júlio em 2026-12-09 (P-01).

**Números da taxonomia gerada:**

- 58 disciplinas: 31 em D4 e 27 em D3;
- 542 subdisciplinas, três delas em D5 (TX-07.5, TX-27.2 e TX-46.2);
- 486 âncoras de pesquisa;
- 422 referências `liga_com`, todas resolvidas;
- nenhuma divergência entre os cabeçalhos e a tabela do §2.

**Mudanças no compilador e no esquema:**

- Com a taxonomia no registro, um TX citado só existe se for disciplina ou nó dela; o catálogo dos documentos deixa de valer para TX. Um nó repetido é `id-duplicado`.
- O esquema `tx` ganhou os campos que o BCCT-09 já usava: `nucleo`, `capitulos`, `no_app`, `escopo`, `subcapitulos` e `notas`.

### 6.5 Observatório

**Arquivos**

| Arquivo | Conteúdo |
|---|---|
| `tools/bcct/observatorio.ts` | Leitores das tabelas, 21 indicadores, alertas, escala C, fila de pesquisa e relatórios Markdown |
| `tools/bcct/painel.ts` | Painel HTML |
| `tools/bcct/gerar.mjs` | Script `npm run bcct:gerar` |
| `tests/bcct/observatorio.test.ts` | 31 testes |
| `docs/bcct/observatorio/` | Saídas geradas |

Saídas em `docs/bcct/observatorio/`, todas geradas e nunca editadas à mão:

- `resumo.md`;
- 58 páginas em `disciplinas/`;
- `diferencas.md`;
- `fila-de-pesquisa.md`;
- `observatorio.json`;
- `painel.html`.

**Dados de entrada**

- `historico.json`: medições de J, K, K+ e K+ final. O compilador de cada commit rodou no worktree daquele commit; os documentos do commit foram lidos pelos leitores de hoje; os testes foram medidos na auditoria.
- `medicao-testes.json`: a medição atual, gravada por `gerar.mjs`.

**Indicadores.** Os 21 são calculados; os que o plano marcava “não computável” (I-04, I-10, I-20, I-21) agora têm valor. Cada um traz o universo e, ao lado, o valor contado à mão em 2026-12-09.

Onde há documento comum, o cálculo bate com o plano:

- I-01: 31 em D4 e 27 em D3;
- I-02: 542 subdisciplinas;
- I-03: 3 subdisciplinas em D5;
- I-08: 3 fichas;
- I-09: F0 3, F1 26, F2 25, F3 17, F4 51, F5 8;
- I-11: V0 14, V1 68, V2 34, V3 14;
- I-12: nenhum item em V4 ou V5;
- I-13: A 30, B 40, C 41, D 17, E 2;
- I-16: 34 LAC, 26 ACH, 30 PQ (27 ACH desde 2026-12-23, com o ACH-27; ver o achado AL-03 abaixo);
- I-17: 104 investigações;
- I-18: 7 contradições;
- I-19: 18 oportunidades.

Os documentos do commit da J, lidos pelos mesmos leitores, dão esses mesmos valores.

Quando o leitor de tabela falhou, o defeito foi achado assim:

- a barra escapada `\|` no VAC-003 deslocava as colunas de uma linha;
- I-09, I-11 e I-13 saíam com uma categoria espúria;
- o teste que compara com o plano pegou a diferença.

**O registro, pelos indicadores:**

| Medida | Valor |
|---|---|
| Entradas de conhecimento | 24: E3 12, E2 9, E1 3 |
| Validação científica | VC1 1 (PRP-0001), VC0 23 |
| Autorização | A1 0 |
| Revisão | R0 nas 24 |
| Fontes | 15: 11 de acesso direto, 1 por citação, 3 alvo |
| Fontes com avaliação nos sete critérios | 2 |
| Casos CV | 14, todos passaram: 8 de verificação computacional, 5 de verificação cruzada, 1 de validação empírica |
| Âncoras sem entrada | 464 de 486 |
| Documentadas sem uso | as 21 entradas com E ≥ E2 estão em U0 |

**Escala C.** É calculada por disciplina pelas regras do BCCT-10 §1.6. Ela diverge do nível escrito à mão no BCCT-10 §4 em 5 de 58 disciplinas: TX-18, TX-34, TX-48, TX-49 e TX-50, que dão C2 no cálculo e C3 no documento.

A causa é a mesma nas cinco. O BCCT-10 conta texto fora do registro (especificações, fichas, documentos de bloco) como “documento equivalente”, e o Observatório só enxerga o registro. As divergências ficam visíveis até essas fontes virarem entradas.

**Alertas do §7.4.** São 12, cada um com gravidade, situação e o modo de conferir. O que não dá para conferir automaticamente vem marcado assim, e nunca como zero.

| Alerta | Situação |
|---|---|
| AL-01 · confiabilidade D ou E | 19 itens, como aviso de legado, um por um |
| AL-03 · pontuação exibida como probabilidade | 3 ocorrências legadas (ACH-27), corrigidas em 2026-12-23 (§6.10); hoje sem ocorrência |
| AL-04 · CAU sem evidência contrária | 3 |
| AL-05 · RIN sem caso CV | 1 |
| Os demais | Sem ocorrência |

**Achado novo: AL-03.** A varredura textual de apoio encontrou a pontuação heurística do diagnóstico escrita com o sinal de porcentagem na interface, em três lugares:

- `src/ui/ResultadoDiagnostico.tsx:137`
- `src/ui/Contestar.tsx:72`
- `src/core/debate.ts:79`

O [BCCT-08](BCCT-08-MATRIZ-DE-VALIDACAO.md), §5 (revisão 2), diz que a pontuação não calibrada não pode ser apresentada como probabilidade. O plano trata isso como erro.

O que foi feito:

- **Interface intacta.** Corrigir mexe na tela e depende da aprovação do Júlio.
- **Alerta visível.** Ele aparece como erro de legado, com as três linhas, na mesma lógica que o §7.4 aplica aos itens D e E.
- **Ocorrência nova falha o teste.** Fora da lista `LEGADO_PONTUACAO_PERCENTUAL`, ela faz o teste do Observatório falhar.

**Decisão do Júlio (2026-12-23): registrar como achado.** O achado é o **ACH-27** (S3), no [BCCT-01](BCCT-01-AUDITORIA-CIENTIFICA.md), §4.2 e §4.3. Ele também foi ligado ao BCCT-04 (§3.6: DIA-008, DIA-011 e IA-003), à PQ-05 no BCCT-07 e à linha da TX-46 no BCCT-10.

O que continua igual:

- o alerta segue como erro de legado e agora cita o ACH-27;
- a correção da tela e do contexto enviado à IA continua sem implementar: depende de aprovação, pela regra de ouro;
- o código já era assim no commit da auditoria inicial (`93b4f69`), e a auditoria não o tinha apontado.

**Fila de pesquisa.** Segue os critérios 1 a 4 do BCCT-11 §4.1:

1. segurança do Programa A: LAC-01, PQ-17, achados S2 e as PQ ligadas a eles;
2. disciplina prioritária;
3. onda da PQ;
4. camada do BCCT-09 §12.

Os critérios 5 (uso no campo) e 6 (fontes acessíveis) não são computáveis e ficam para o Júlio.

| Programa | Abre com |
|---|---|
| A | PQ-01, PQ-02, PQ-03, PQ-05, PQ-17, PQ-06 e PQ-07 |
| B | PB-004, PB-001, PB-013 e PB-011 |

**Painel.** Arquivo autocontido, sem nenhum recurso externo. Tem:

- 16 cartões, um por indicador de cada família, sem soma entre famílias;
- linha do tempo J → K → K+ → K+ final → L;
- 8 gráficos históricos em pequenos múltiplos;
- comparação com o app original: escalas F, V e confiabilidade dos 130 itens ao lado de E, VC e R das 24 entradas, e itens × entradas por disciplina;
- mapa das 58 disciplinas pelo nível C;
- alertas com ícone e texto;
- as dez primeiras da fila de cada programa;
- tabela dos 21 indicadores com filtro por família;
- modo claro e escuro e dicas no mouse e no teclado.

Foi renderizado no Chromium nos dois modos, sem erro de console.

As cores seguem a paleta de referência de visualização. A rampa ordinal de seis passos foi conferida pelo validador da paleta. No modo claro, foi preciso um passo mais escuro que o 700: com só os passos da paleta, dois vizinhos ficavam perto demais.

### 6.6 Verificação

| Verificação | Resultado |
|---|---|
| `npm run bcct` | 298 testes, todos passando (eram 225 no fim da K+) |
| `npm test` | 1136 testes em 82 arquivos, todos passando (eram 1063) |
| Adversariais (adversariais, complementação e correções da L) | 132 (eram 112) |
| `tsc --noEmit` | sem erro |
| `npm run build` | sem erro |
| Compilador no registro real | 0 erros, 8 avisos e 1 informação, os mesmos da K+ final |
| Código do app (`src/`, `netlify/`, `public/`, `android/`) | sem mudança; nenhum arquivo de `src/` importa `tools/bcct`; nada da BCCT no `dist/` |

A duração medida dos testes é a deste contêiner de nuvem, com dois relatórios do vitest ao mesmo tempo. Ela não descreve o celular e não é comparável à das medições anteriores.

### 6.7 Limitações

- **Declarações sem conferência automática (AF-08).** Classe de comparação e independência são declaradas; só o revisor humano confere.
- **“Participou do ajuste” (AF-10).** É inferência pela legenda da Fig. 1 de Saul e Wagner; falta conferir na ref. 30.
- **R1 é portão fraco.** É autorrevisão documental; interpolação com R1 ainda não é revisão independente.
- **Espaçamento no limite.** Um espaçamento logo abaixo da largura do domínio ainda passa; fica visível pelo aviso de célula ampla e pela exigência de R1.
- **Fecho de importações (AF-02).** Inclui `import type` e não inclui pacotes de `node_modules`.
- **Posição da função (AF-01).** Depende do inspetor do V8: é procedência documental, não autenticação criptográfica.
- **Situação de PQ, PB, LAC e ACH.** Os documentos não têm o campo. “Respondida” e “concluída” não são computáveis, e o Observatório não as infere da citação.
- **Varredura do AL-03.** É só textual, mesmo com os três padrões do §6.10. Uma probabilidade exibida sem esses padrões escapa dela; a conferência completa é a revisão humana da tela.
- **Escala C.** C3 por “documento equivalente” fora do registro não é computável.
- **Âncoras (I-04).** O valor é limite superior: uma âncora num nó com entrada pode não ter sido pesquisada.
- **ACH-J01 a ACH-J07.** Continuam sem lista no repositório.

### 6.8 Critérios de aceitação

| Pedido | Atendido |
|---|---|
| AF-06 e AF-05 primeiro, com teste que falha antes | Sim (§6.2) |
| Reverificar a etapa J | Sim, menos os ACH-J, que precisam da lista (§6.3) |
| Demais achados mecanicamente corrigíveis | AF-01, AF-02, AF-03, AF-04, AF-07 e AF-09 corrigidos; AF-08 e AF-10 não são mecânicos (§6.2) |
| 21 indicadores, com dados extraídos do registro | Sim, todos computáveis e com o universo (§6.5) |
| Painel com cartões, gráficos, linha do tempo, indicadores históricos e comparação com o app original | Sim (§6.5) |
| Não repetir a auditoria, não reconstruir a arquitetura, não avançar para a R | Sim |
| Adegas e simulador pausados | Sim; o PR #92 está intacto |

### 6.9 O que pedir a um revisor

- Abrir o `painel.html` e conferir três números contra o registro: o I-05, o I-14 e o I-10.
- Conferir na tela a correção do ACH-27 (§6.10): o índice, a barra e a explicação, também com uma falha confirmada de índice negativo.
- Conferir uma página de disciplina com entrada (TX-07 ou TX-27) e uma sem entrada.
- Fazer a revisão humana de uma entrada, para exercitar o caminho de R0 a R2.

### 6.10 Correção do ACH-27 (aprovada pelo Júlio em 2026-12-23)

O Júlio aprovou a correção da apresentação da pontuação heurística, com oito requisitos. É a única mudança no código do app em toda a Fase 1, e ela fica só na apresentação. Antes de mexer nas telas, os testes de apresentação foram escritos e rodados contra o código antigo, onde falharam.

**Domínio efetivo da pontuação (requisito 4), conferido antes de escolher a representação.** A conferência foi por enumeração exaustiva, em `tests/indice-heuristico.test.ts`: as 4⁶ combinações de indicadores (nulo, baixo, normal, alto), nos dois tipos de expansão e com queda no filtro nula, de 1 K e de 3 K, num total de 24.576 combinações.

- O motor dá **64 valores distintos, de −1 a +1, com os dois extremos atingidos**.
- O corte de 0,40 é atingido exatamente. Os vizinhos são 0,3846 e 0,4286, e há 22 valores maiores ou iguais ao corte.
- Na contestação, ±0,3 por conferência, limitado a [−1, +1]. Uma falha confirmada em campo aparece **com qualquer valor, inclusive negativo**. Antes, ela aparecia como “−56%”, com a barra vazia.
- Duas casas decimais distinguem os 64 valores.
- Nenhuma soma de ajustes cruza o corte por arredondamento de ponto flutuante com as 22 conferências atuais. O teste também confere isso.

Conclusão: a pontuação é um índice em [−1, +1], não uma fração de 0 a 1. A porcentagem também estava errada como escala, e não só como nome.

**O que mudou na apresentação (requisitos 1 e 2)**

| Lugar | Antes | Depois |
|---|---|---|
| Lista do diagnóstico (`ResultadoDiagnostico.tsx`) | “100%”, “64%”, “−56%” | “índice 1,00”, “índice 0,64”, “índice −0,56” |
| Barra da hipótese | de 0 a 100%; índice negativo dava barra vazia | divergente sobre [−1, +1], com o zero no meio |
| Cartão do diagnóstico | sem explicação | nota: índice heurístico não calibrado, de −1 a +1, que serve só para ordenar; não é probabilidade, taxa de acerto nem nível de confiança |
| Folha Contestar (`Contestar.tsx`) | “1ª da lista, 100%”; “Saiu da lista (nota abaixo de 40%)” | “1ª da lista, índice 1,00”; “Saiu da lista (índice abaixo de 0,40 ou fora das primeiras)”, mais a explicação curta |
| Contexto da IA (`debate.ts`) | “Hipóteses do app agora (nota de 0 a 100%)”, “Falta de fluido: 100%” | cabeçalho com a explicação; “Falta de fluido: índice heurístico 1,00” |
| Instruções da IA (`netlify/ia/debate.ts`) | nada sobre o número | regra nova: não tratar nem apresentar o índice como probabilidade, porcentagem, chance, taxa de acerto ou nível de confiança |

A formatação fica num módulo só, `src/core/indiceHeuristico.ts`, que formata e não calcula nada.

O texto antigo “nota abaixo de 40%” estava incompleto: uma falha também sai da lista quando não cabe entre as primeiras. O texto novo diz os dois motivos.

**Motor preservado (requisito 3)**
- `diagnostico.ts` e `contestacao.ts` não mudaram.
- O teste calcula uma impressão digital SHA-256 das saídas do motor. Ela cobre:
  - as 221.078 hipóteses das 24.576 combinações, com falha, pontuação exata e indicadores;
  - 1.566 contestações de três casos em dois perfis (nenhuma conferência, cada uma sozinha, cada par e cada leitura duvidosa), com ordem, pontuação, confirmação, descartes e rebates.
- O valor é igual nos commits `64f27f2` e depois da correção: `8e3789c4…f83bf5c1`.

**Varredura do AL-03 (requisito 5)**
- *Antes:* a lista `LEGADO_PONTUACAO_PERCENTUAL` aceitava o arquivo inteiro, e uma ocorrência nova num desses arquivos passava por legado.
- *Agora:* `EXCECOES_PONTUACAO_PERCENTUAL` vale por **linha exata**, com arquivo, trecho e motivo. Mudar a linha, ou repetir o trecho em outro arquivo, volta a dar erro. A lista está vazia.
- A varredura ganhou dois padrões:
  - a pontuação multiplicada por 100, também em largura de barra;
  - uma linha que fala da pontuação e tem o sinal de porcentagem;
  - texto de nota, índice ou hipótese com número seguido do sinal de porcentagem.
- *Em `64f27f2`:* a varredura nova acha 5 linhas, enquanto a antiga achava 3. As duas a mais são a largura da barra e o cabeçalho do contexto da IA.
- *Depois da correção:* 0 linhas. O AL-03 está sem ocorrência.

**Testes (requisito 6)**

| Teste | Antes da correção | Depois |
|---|---|---|
| `tests/indice-heuristico.test.ts`: domínio, motor e formatação (9 testes) | passam | passam |
| `tests/indice-heuristico.test.ts`: tela do diagnóstico, folha Contestar, contexto da IA, índice negativo no contexto e instruções da IA (5 testes) | **falham** | passam |
| `tests/bcct/observatorio.test.ts`: AL-03 sem ocorrência; código de `64f27f2` achado; exceção por linha; variações e controles negativos (corrente em porcentagem da placa) | não existiam | passam |

As telas também foram abertas no Chromium, num HTML temporário com os componentes reais e o CSS do app, nos três casos: lista, falha confirmada com índice negativo e folha Contestar. Não houve erro de console. As fotos de antes e depois estão no pacote da etapa.

**Verificação**
- `npm test`: 1153 testes em 83 arquivos, todos passando; 301 deles da BCCT.
- `tsc --noEmit` e `npm run build` passam, e nada da BCCT vai para o `dist/`.
- `git diff` não mostra mudança em `diagnostico.ts`, `contestacao.ts` nem `perfis.ts`.
- O compilador do registro continua com 0 erros, 8 avisos e 1 informação.

**O que não muda (requisito 7)**
- A calibração continua sendo a PQ-05.
- O índice segue heurístico, sem validade estatística demonstrada.
- O ACH-17 (pesos sem calibração) continua aberto.
- O título do cartão, “Diagnóstico provável”, ficou como estava: ele não traz número, e mudá-lo sai do escopo aprovado. Fica como observação para o Júlio. *(2026-12-23: o Júlio aprovou a troca para “Hipóteses de diagnóstico” na auditoria externa do quadro; RSV-0045, §6.13.)*

**Limitações**
- A varredura continua textual (§6.7).
- O projeto não tem biblioteca de renderização em teste. A interface é conferida pelas funções de apresentação, pelo código-fonte das telas e pela renderização no Chromium, que não roda no `npm test`.

### 6.11 Quadro de Ressalvas (2026-12-23)

O Júlio pediu um quadro permanente das ressalvas, separado do quadro de ideias. O pedido veio com o documento “BCCT — Quadro de Ressalvas Científicas e Técnicas”, rev. 01. O quadro está no [BCCT-15](BCCT-15-QUADRO-DE-RESSALVAS.md):

- 73 cartões, `RSV-0001` a `RSV-0073`, com os IDs originais preservados;
- esquema, regras entre cartões e testes adversariais em `tests/bcct/ressalvas.test.ts`;
- quadro em Markdown, JSON e painel HTML com filtros, regenerados pelo `npm run bcct:gerar`.

A conciliação com o documento está no BCCT-15 §6. Os ACH-J01 a ACH-J07 entraram como “A confirmar”, recuperados da conversa: a pendência do §6.3 continua até as sondas originais serem reexecutadas.

O pedido autorizou só criar, estruturar e preencher o quadro. Nenhuma correção listada nele foi feita, e o código do app não mudou. Nas ferramentas, entraram um módulo novo (`tools/bcct/ressalvas.ts`) e um passo no `gerar.mjs`. O validador e o compilador do registro não mudaram.

O Júlio aprovou o quadro e as prioridades propostas em 2026-12-23 (BCCT-15, versão 1.1). Nenhum estado de cartão mudou, e nada foi corrigido.

### 6.12 Pacote para a auditoria externa e proposta da RSV-0073 (2026-12-23)

O Júlio pediu o pacote `BCCT-QUADRO-DE-RESSALVAS.zip`, com a [proposta técnica da RSV-0073](BCCT-15-PROPOSTA-RSV-0073.md), e determinou que a etapa R não comece antes da auditoria externa do pacote.

A proposta mediu o efeito de reservar o prefixo `RSV` numa cópia isolada. Reservar só no validador e no esquema passa nos testes atuais, mas faz o compilador tratar como inexistente um cartão citado em título de teste (erro) ou em texto do registro (aviso). A opção recomendada também ensina o catálogo a ler os cartões. **Nada foi implementado**: o validador, o esquema e o catálogo continuam como no `e63e020`, e a RSV-0073 continua Aberta.

**Aguarda:** a auditoria externa do pacote. A conferência por IA não conta como reverificação nem como revisão humana (BCCT-15 §3.3).

### 6.13 Ajustes aprovados depois da auditoria externa do quadro (2026-12-23)

**O pedido.** A auditoria externa do quadro foi concluída, com aprovação condicionada: trocar o título “Diagnóstico provável” (RSV-0045) sem mudar o motor; aplicar a opção B da RSV-0073, com CA-1 a CA-9; registrar e corrigir a ressalva dos testes que congelam estados; preservar os critérios de revisão, validação, autorização, rastreabilidade e reverificação; testar, documentar e entregar as evidências. Sem iniciar a etapa R.

**Feito:**

| Item | Commit | Prova |
|---|---|---|
| RSV-0074 e RSV-0075 registradas | `91d3786` | cartões |
| Testes do quadro: regras permanentes separadas da evidência histórica; clone raso | `3de1e9f` | 7 mudanças legítimas quebravam o teste antigo e passam no novo; 6 testes das regras novas falhavam antes |
| Título “Hipóteses de diagnóstico” | `6858e60` | 2 testes falhavam antes; impressão digital do motor igual |
| Prefixo `RSV` reservado (opção B) | `4423f9f` | [proposta](BCCT-15-PROPOSTA-RSV-0073.md), §8; registro real igual antes e depois |

**Verificação:** `npm test` com 1.192 testes em 86 arquivos, `npx tsc --noEmit -p .` e `npm run build` passam; nada da BCCT em `dist/`.

**Arquivos criados:** `tests/titulo-do-diagnostico.test.ts`, `tests/bcct/prefixo-rsv.test.ts`, `tests/bcct/fixtures/ressalvas-entregues-a-auditoria.json` e os cartões RSV-0074, RSV-0075 e RSV-0076.

**Encontrado na conferência da tela (RSV-0076, ACH-02):** com leituras de exemplo, a lista de hipóteses começa em “Pouco ar no condensador” e o simulador, na mesma tela, mostra “Falta de gás”. Já estava no BCCT-01; não foi alterado.

**Critérios de aceitação:** CA-1 a CA-9 (proposta, §8). Os quatro cartões estão em “Corrigida — aguardando reverificação”.

**Limitações:**

- ninguém independente refez os cenários;
- a nota “Resultado provável” no fim da mesma tela, a dica “até três causas prováveis”, a ajuda, “Falha provável” no histórico de atendimentos e “Análise provável” na equalização ficaram como estavam, porque só o título foi aprovado;
- falta a nota de versão em `src/ui/novidades.ts`: a versão é o número da montagem do APK, que ainda não existe;
- na montagem do APK (clone raso), os commits dos cartões não são conferidos;
- mesclar a cadeia de PRs com *squash* apagaria commits que os cartões citam.

---

## 7. Etapa R

| Etapa | Situação em 2026-12-17 |
|---|---|
| L · Taxonomia e Observatório | Executada e apresentada (seção 6); espera a aprovação do Júlio |
| R · Bancada de validação | Não iniciada; não começa sem a aprovação da L |

*Atualização de 2026-12-25.* O Júlio informou que a auditoria externa do pacote do quadro foi concluída, com aprovação para avançar à etapa R, e aprovou a **Fase 0** do [BCCT-16](BCCT-16-PROTOCOLO-MULTIAGENTE.md). A Fase 0 criou `bcct/r-integracao` a partir de `2640281`, incorporou a `main` (`e2c1af1`) no commit `01c8ed4` e registrou o protocolo. A bancada não foi iniciada.

No mesmo dia, o Júlio aceitou `f72a7dc` como base comum, **aprovou a etapa L** e abriu a Fase 1 (contratos). A tabela acima fica como registro da situação em 2026-12-17.

*Confirmação do Júlio, também em 2026-12-25.* A auditoria externa contemplou o commit `2640281` (PR #115), e não somente o `e63e020` (PR #95). A etapa L está **aprovada com ressalvas**. A suíte completa **não foi reexecutada independentemente pelo ChatGPT**: os resultados de teste deste relatório são da execução do Claude Code (RSV-0072).

*Fase 1 da etapa R encerrada em 2026-12-25.* O Júlio aceitou os contratos 0.2 (C2, C3, C4, C6 e C7), depois de três rodadas de revisão da R-B: 11 achados na 0.1, 7 lacunas (N1 a N7) e uma checagem com parecer “aceitar”. Seis brechas foram achadas pela sessão integradora no meio do caminho. Os casos de borda que ficaram estão nas RSV-0083 a RSV-0086. Guia em [`coordenacao/contratos.md`](coordenacao/contratos.md). As revisões são entre agentes de IA: não são validação científica nem revisão humana.

A **Fase 2 foi aberta pelo Júlio** no mesmo dia, começando pela correção das RSV-0083 a RSV-0087. O estado corrente fica em [`coordenacao/ESTADO.md`](coordenacao/ESTADO.md).

*Primeira parte da Fase 2 integrada em 2026-12-25.* O Júlio aceitou os contratos 0.3, conferidos pela R-B, e autorizou juntar os PRs #160 e #161. Entraram a correção das RSV-0083 a RSV-0087, as GRZ-0013 a GRZ-0015 e dez fontes, entre elas Wilson (1927). Seis casos de borda novos (V1 a V6) ficaram nas RSV-0088 e RSV-0089. O Antigravity ficou indisponível antes da tabela de sentidos: a frente R-B está sem executor (RSV-0090). A bancada ainda não foi construída.

*PR #162 integrado em 2026-12-25, com autorização do Júlio.* Entraram as GRZ-0016 a GRZ-0024 (RSV-0080) e a primeira parte da bancada: propagação de incerteza pelo GUM e por Monte Carlo, com sorteio repetível por semente. Os testes reproduzem exemplos publicados do JCGM 100:2008 e do JCGM 101:2008; é verificação feita por quem escreveu o código, sem revisão cruzada (RSV-0090). Só dados fictícios foram usados, e nada rodou contra o diagnóstico. Um limite do método ficou na RSV-0091.

*PR #164 integrado em 2026-12-25, com autorização do Júlio.* Entraram o gerador do banco sintético e duas métricas: acerto entre os k primeiros e alarme falso. O gerador só cria caso onde a tabela de sentidos dá magnitude, e lista o que ficou de fora, com o motivo. É verificação feita por quem escreveu o código, só com dados fictícios, e nada rodou contra o diagnóstico. O Júlio decidiu esperar o Antigravity na frente R-B; a conferência se acumula na fila [F2-RB-2](coordenacao/tarefas/F2-rb-2-fila-acumulada.md). A falta de contrato para a máquina sem falha ficou na RSV-0092.

*PR #171 integrado em 2026-12-25, com autorização do Júlio.* Entrou a proposta do contrato C8, que diz de onde saem os valores da máquina sem falha (RSV-0092). Ele não está em vigor: recusa documento real até a conferência da R-B e o aceite do Júlio. Nenhum valor real foi escrito. A falta do ponto de operação na tabela de sentidos ficou na RSV-0093.

*Situação em 2026-12-31.* A `main` foi incorporada (`d3e7fc1`). A fila F2-RB-2, do Antigravity, está no PR #175, conferida e não integrada: faltam cinco ajustes na tabela da PQ-03 (F2-RB-3). Dos 14 achados no código da R-A, 11 são defeitos com correção aprovada (RSV-0094 a RSV-0097), dois seguem o JCGM 100 e um fica para a 0.4 (RSV-0098). O Claude Code passou a executar toda a Fase 2, e o Codex, a auditar. A PQ-03 não está congelada, e a Fase 3 não foi aberta.

---

## 8. Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-09 | Primeira versão: relatório da etapa J |
| 2 | 2026-12-10 | Seção 3 nova: relatório da etapa K (piloto científico). A antiga seção 3, “Etapas K, L e R” (tabela de situação das três etapas, todas não iniciadas), virou a seção 4, só com L e R; o histórico passou a ser a seção 5. Cabeçalho e seção 0 atualizados |
| 3 | 2026-12-10 | Seção 4 nova: relatório da etapa K+ (consolidação e robustez, achados K-AUD-01 a K-AUD-10). A antiga seção 4, “Etapas L e R”, virou a seção 5; na linha da etapa L, “espera a aprovação da etapa K pelo Júlio” passou a “espera a aprovação das etapas K e K+ pelo Júlio”. O histórico passou a ser a seção 6. Seção 3 sem mudança de texto, com nota que remete à 4.7 (o que foi superado). Cabeçalho e seção 0 atualizados |
| 4 | 2026-12-13 | Seção 5 nova: complementação final da K+ (K-AUD-09, KP-01, KP-02, KP-03 e harmonização dos níveis de validação entre o BCCT-10 e o BCCT-12; decisões KF-1 a KF-12). A antiga seção 5, “Etapas L e R”, virou a seção 6; na tabela, “Situação em 2026-12-10” passou a “Situação em 2026-12-13”, e na linha da etapa L, “espera a aprovação das etapas K e K+ pelo Júlio” passou a “espera a aprovação das etapas K e K+, com a complementação final, pelo Júlio”. O histórico passou a ser a seção 7. Seção 4 sem mudança de texto, com nota que remete à 5.10 (o que foi superado). Cabeçalho, linha “Código alterado” e seção 0 atualizados; situação anterior: “Etapas J, K e K+ executadas e apresentadas ao Júlio; etapas L e R não iniciadas” |
| 5 | 2026-12-17 | Seção 6 nova: etapa L (correções AF-01 a AF-10 da auditoria final da K+, reverificação da etapa J, taxonomia no registro, Observatório com os 21 indicadores e o painel). A antiga seção 6, “Etapas L e R”, virou a seção 7, “Etapa R”; texto anterior da tabela: “L · Taxonomia e Observatório: Não iniciada; espera a aprovação das etapas K e K+, com a complementação final, pelo Júlio” e “R · Bancada de validação: Não iniciada”. O histórico passou a ser a seção 8. Cabeçalho atualizado |
| 5.1 | 2026-12-23 | §6.5: decisão do Júlio sobre o AL-03, registrado como ACH-27. O texto anterior era “Essa classificação como legado é escolha minha, não decisão do Júlio. Também cabe a ele decidir se o achado ganha ID ACH.” Também mudaram: a linha do I-16 (27 ACH desde 2026-12-23), a tabela de alertas e o §6.9 |
| 5.2 | 2026-12-23 | §6.10 nova: correção do ACH-27, aprovada pelo Júlio. Mudaram também o campo “Código alterado” (antes começava com “Nenhum código do app.”), a linha do AL-03 na tabela de alertas, a limitação da varredura (antes: “Uma probabilidade exibida sem o padrão “pontuação × 100 com %” escapa dela.”) e o §6.9 |
| 5.3 | 2026-12-23 | §6.11 nova: Quadro de Ressalvas ([BCCT-15](BCCT-15-QUADRO-DE-RESSALVAS.md)) |
| 5.4 | 2026-12-23 | §6.11: aprovação do Quadro de Ressalvas pelo Júlio |
| 5.5 | 2026-12-23 | §6.12 nova: pacote para a auditoria externa e proposta da RSV-0073, não implementada |
| 5.6 | 2026-12-23 | §6.13 nova: ajustes aprovados depois da auditoria externa do quadro. Nota na §6.10 sobre o título, e o campo “Código alterado” passa a citar a RSV-0045 |
| 5.7 | 2026-12-25 | §7: Fase 0 da etapa R. Situação anterior: “etapa R não iniciada” |
| 5.8 | 2026-12-25 | §7: etapa L aprovada pelo Júlio; Fase 1 da etapa R aberta |
| 5.9 | 2026-12-25 | §7: confirmado que a auditoria externa cobriu `2640281`; etapa L aprovada com ressalvas |
| 5.10 | 2026-12-25 | §7: registrado que o ChatGPT não reexecutou a suíte completa de forma independente |
| 5.11 | 2026-12-25 | §7: Fase 1 da etapa R encerrada com o aceite dos contratos 0.2. Situação anterior no cabeçalho: “etapa R só com a Fase 0 (base e protocolo), sem implementação” |
| 5.12 | 2026-12-25 | §7: Fase 2 da etapa R aberta. Texto anterior: “A Fase 2 não foi aberta” |
| 5.13 | 2026-12-25 | §7: contratos 0.3, GRZ-0013 a GRZ-0015 e dez fontes integrados; frente R-B sem executor |
| 5.14 | 2026-12-25 | §7: PR #162 integrado (GRZ-0016 a GRZ-0024 e propagação de incerteza); a frase “A bancada ainda não foi construída” fica como registro da situação anterior |
| 5.15 | 2026-12-25 | §7: PR #164 integrado (gerador do banco sintético e métricas); RSV-0092 aberta |
| 5.16 | 2026-12-25 | §7: PR #171 integrado (contrato C8 em proposta); RSV-0093 aberta |
| 5.17 | 2026-12-31 | §7: situação da Fase 2, execução pelo Claude Code, 11 defeitos aprovados (RSV-0094 a RSV-0098) |
