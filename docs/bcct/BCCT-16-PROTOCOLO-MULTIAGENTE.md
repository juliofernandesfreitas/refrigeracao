# BCCT-16 · Protocolo multiagente e plano da etapa R

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1.11 · 2026-12-31

| Campo | Valor |
|---|---|
| Situação | **Fase 0 aceita e Fase 1 encerrada em 2026-12-25**, com o aceite dos contratos 0.2 pelo Júlio (seção 8). **Fase 2 aberta pelo Júlio em 2026-12-25**, com os contratos 0.3 aceitos no mesmo dia. As fases 3 e 4 não foram liberadas e esperam decisão, uma por vez |
| Origem | Pedido do Júlio de 2026-12-25: Antigravity como segundo agente, ChatGPT na coordenação e auditoria |
| Fase 0 | Branch `bcct/r-integracao`, criada de `2640281`; `main` (`e2c1af1`) incorporada no commit `01c8ed4`. **B0 = `f72a7dc`**, aceito pelo Júlio |
| Estado corrente | [`coordenacao/ESTADO.md`](coordenacao/ESTADO.md) |
| Código do app alterado | Nenhuma mudança própria; só a junção da `main`, com um conflito resolvido em `src/ui/ResultadoDiagnostico.tsx` |

As seções 1 a 8 são o plano como foi apresentado. A seção 1 descreve o estado **antes** da Fase 0.

---

## 1. Estado dos PRs (consultado no GitHub em 2026-12-25)

| PR | Branch de origem | Último commit | Branch de destino | Commits | Situação |
|---|---|---|---|---:|---|
| #94 | `claude/affectionate-thompson-edakbc` | `0a85d93` | `main` | 8 | Aberto, rascunho |
| **#95** | `claude/festive-cerf-giel7g` | `e63e020f940523b8221b6747e0a49ea46648309f` | `claude/affectionate-thompson-edakbc` | 8 | Aberto, rascunho, sem conflito com o destino |
| **#115** | `claude/modest-tesla-dbdwk6` | `264028125fe1eb79659a73d559cf4e4465f2103f` | `claude/festive-cerf-giel7g` | 7 | Aberto, rascunho, sem conflito com o destino |

A dependência é uma pilha: `main` ← #94 ← #95 ← #115.

- **O #115 contém todo o #95**, que contém todo o #94. O #95 não tem nenhum commit que falte no #115.
- O #93 (`523b4d8`) também já está contido na pilha.
- O #115 traz os ajustes da auditoria externa: título “Hipóteses de diagnóstico” (RSV-0045), prefixo `RSV` reservado (RSV-0073) e testes do quadro sem estados congelados (RSV-0074, RSV-0075). Também abre a RSV-0076. O quadro passa a 76 cartões.
- **Nenhum dos dois PRs tem CI.** O fluxo `apk.yml` só roda na `main` e em alguns ramos. Os resultados de teste são locais.

### Distância até a `main`

A `main` está em `e2c1af1`. A pilha saiu de `93b4f69` (2026-12-09): a `main` tem 103 commits que a BCCT não tem, e a BCCT tem 23 que a `main` não tem.

Simulei a junção de `main` com o #115 em memória e numa cópia descartável, já apagada:

| Verificação | Resultado |
|---|---|
| Arquivos mudados nos dois lados | 4: `README.md`, `docs/teoria/regras-em-uso.md`, `src/estilo/telas.css`, `src/ui/ResultadoDiagnostico.tsx` |
| Conflito | 1, em `ResultadoDiagnostico.tsx`: a `main` mudou a condição do cartão; o #115 mudou o título. As duas mudanças cabem juntas |
| #115 sozinho | 1192 testes passam |
| #115 + `main`, com o conflito resolvido | 1446 testes passam; `tsc` passa |

Limites: o build não foi executado, e as cópias não tinham histórico do Git, então os testes não conferiram os commits citados nos cartões.

A `main` mudou algo que interessa à R: `saturacao.json` tem agora 240 fluidos, e `saturacao.ts` também mudou. O `diagnostico.ts` não mudou. Os documentos da BCCT que falam em 26 fluidos precisarão de atualização.

---

## 2. Base comum

**Hoje:** branch `claude/modest-tesla-dbdwk6`, commit `2640281`. É o único ponto com toda a BCCT aprovada.

**Recomendação:** não começar direto dele. Antes, criar uma branch de integração e trazer a `main` para ela:

1. Criar `bcct/r-integracao` a partir de `2640281`.
2. Mesclar `main` (`e2c1af1`) **nela**, com commit de mesclagem, resolvendo o conflito único.
3. Rodar testes, `tsc`, build e `npm run bcct:gerar`.
4. O commit resultante, **B0**, é a base das duas frentes. As duas registram o hash no primeiro relatório.

Por que trazer a `main` agora: senão os oráculos de propriedades seriam feitos contra uma tabela que já mudou.

Regras da base:

- **Nada vai para a `main` durante a R.** Um push na `main` monta e publica o APK e a atualização do app. Levar a BCCT para a `main` é uma decisão de publicação, à parte.
- **#94, #95 e #115 ficam congelados** e continuam abertos como registro. Quando forem mesclados: nessa ordem e com commit de mesclagem. *Squash* ou *rebase* apagariam commits que os cartões citam; o repositório hoje permite os três modos.
- **PR #92 (Adegas) e `feat/simulador-vulkan` não são tocados.** O simulador Vulkan não tem conflito próprio com a BCCT: a simulação deu o mesmo conflito único, que vem da `main`.

---

## 3. Branches e worktrees

| Branch | Dono | Sai de | Entrega em |
|---|---|---|---|
| `bcct/r-integracao` | Integrador (Claude Code), com o seu aceite | `2640281` + `main` = B0 | — |
| `bcct/r-a-bancada` | Claude Code | B0 | PR para `bcct/r-integracao` |
| `bcct/r-b-oraculos` | Antigravity | B0 | PR para `bcct/r-integracao` |

- PRs pequenos, um por entrega, em vez de um PR gigante por frente.
- Cada frente traz `bcct/r-integracao` para a sua branch depois de cada integração, por mesclagem. Ninguém reescreve histórico nem escreve na branch do outro.
- **Worktree só ajuda agentes na mesma máquina.** O Claude Code desta sessão roda na nuvem, com clone próprio, já isolado. No seu computador, o Antigravity deve usar uma worktree separada da pasta em que você trabalha, por exemplo `../refrigeracao-r-b`, com o seu próprio `npm install`. Uma branch não pode estar aberta em duas worktrees.
- Esta sessão só tem permissão para publicar em `claude/festive-cerf-giel7g`. Para publicar nas branches acima, preciso da sua autorização. Se o ambiente recusar, uso `claude/…` com o mesmo papel.

---

## 4. Análise da divisão R-A / R-B

**A divisão é boa, e melhora a ciência:** quem escreve a conta não escreve o gabarito. Isso dá independência de implementação de verdade. Recomendo seis ajustes:

| # | Ponto | Ajuste |
|---|---|---|
| 1 | **Domínios de validade** aparecem só em R-A | R-A faz o mecanismo; R-B fornece os limites, com fonte e página |
| 2 | **Propagação de incertezas** aparece só em R-A | R-A implementa o método (GUM e Monte Carlo). R-B fornece as incertezas dos instrumentos e os exemplos de referência publicados |
| 3 | **Verificação matemática** feita por quem escreveu o código é autoverificação | R-A escreve os testes de unidade; os casos de referência que contam são de R-B |
| 4 | **Integração com a BCCT** | Só R-A mexe em esquemas, validador e compilador. R-B pede mudanças por escrito |
| 5 | **“Expansão científica”** não tem limite | Restringir ao que a R precisa: PB-001, PB-013, PB-068, PB-070, PB-071, PQ-01 e PQ-03. O resto vai para a fila do Programa B. **Vale o §9:** a lista é prioridade inicial da tarefa, não limite |
| 6 | **“Dados experimentais”** | IA não faz experimentos. R-B levanta dados **publicados**, com condições, incerteza e licença |

**O que a divisão não resolve:** dois agentes de IA concordarem não valida nada. O Antigravity pode rodar modelos diferentes, inclusive Claude; por isso cada entrega declara a ferramenta e o modelo. Tudo continua R0 e A0 até haver revisão humana, e a VC só sobe com experimento ou campo.

### Divisão ajustada

| Entrega da R (BCCT-13 §6.3) | R-A · Claude Code | R-B · Antigravity |
|---|---|---|
| Oráculos congelados | Formato, manifesto com hash, conferência | Scripts independentes, saídas, fontes |
| Banco sintético (cerca de 600 casos) | Gerador e execução contra o `diagnostico.ts`, só leitura | Tabela de sentidos das falhas, pela literatura (PQ-03) |
| Graus de independência | Contagem e regras | Declaração justificada em cada caso |
| Métricas | Cálculo com denominador e intervalo de Wilson | Casos de referência das próprias métricas |
| Incerteza | Motor GUM e Monte Carlo | Incertezas de entrada e exemplos publicados |
| Conjunto reservado | Regra de sorteio e conferência do lacre | Casos candidatos |
| Testes adversariais | Corrige o que falhar | Escreve os ataques contra a bancada |

---

## 5. Dependências, conflitos e contratos

### 5.1 Dependências

```text
B0 ─► contratos C1–C7 ─┬─► R-A: bancada, com dados fictícios marcados ─┐
                       └─► R-B: fontes, oráculos, tabela PQ-03 ────────┴─► congelamento ─► execução ─► relatório
```

**Caminho crítico: a tabela de sentidos (PQ-03).** O critério de aceitação da R pede o banco sintético rodando, e ele depende dessa tabela. Se a literatura não sustentar uma falha, o caso fica fora, com o motivo. Não se preenche a lacuna copiando a tabela do próprio motor: seria circular.

### 5.2 O conjunto reservado não pode ficar neste repositório

**O repositório é público, e os dois agentes o leem inteiro.** Um caso “reservado” aqui não estaria reservado. Proposta:

- os casos ficam com você, fora do repositório (repositório privado ou arquivo seu), sem acesso para quem escreve regras;
- aqui fica só o lacre: identificador, data, quantidade e SHA-256 do arquivo com um segredo aleatório junto, para o hash não ser adivinhado por tentativa;
- a abertura é decisão sua, registrada; caso aberto passa a “aberto” e não volta;
- quem escreveu ou viu o caso não escreve regra do motor avaliado por ele. Se o Antigravity montar os casos, isso o exclui de escrever essas regras na etapa N.

*Formato aceito em 2026-12-25 (contrato C7):* o lacre passa por vazio, lacrado e aberto, uma versão para cada estado; ao lacrar, declara o grau e a quantidade de casos de cada oráculo e quem viu os casos. O resultado sobre conjunto reservado cita o lacre, e o oráculo vai sem caminho e sem hash. A integração grava o vazio e o lacrado; só o Júlio abre.

O critério da R aceita o conjunto reservado vazio, com a regra de sorteio. Recomendo **começar vazio**.

### 5.3 Arquivos

| Arquivos | Quem escreve |
|---|---|
| `tools/bcct/bancada/` (nova), com `resultados/`, e `tests/bcct/bancada/` (nova) | R-A |
| `tools/bcct/bancada/lacres/` (ainda não existe) | Júlio ou integrador; o lacre aberto, só o Júlio |
| `bcct/esquemas/`, `tools/bcct/*.ts`, `tools/bcct/referencia/` (com `executores.ts`), `gerar.mjs` | R-A |
| `tools/bcct/oraculos/`, `tests/bcct/adversariais-r/` (nova) | R-B |
| `bcct/fontes/`, `bcct/validacao/casos/`, `bcct/causais/`, `bcct/propriedades/` | R-B |
| `docs/bcct/observatorio/`, `docs/bcct/ressalvas/`, `bcct/taxonomia/` | **Só o integrador** |
| `CLAUDE.md`, BCCT-00 a BCCT-15, `package.json`, `tests/bcct/*.test.ts` existentes | **Só o integrador** |
| `src/`, `netlify/`, `android/`, `relogio/`, Adegas, simulador | **Ninguém**, nesta etapa |

### 5.4 Conflitos prováveis

| Conflito | Solução |
|---|---|
| **Numeração.** Duas frentes criariam o mesmo `CV-0005`. O BCCT-04 proíbe reservar faixas de números | Dono por **tipo**: R-B cria `CV`, `CAU`, `PRP` e fontes; R-A cria `EQ`, `MOD`, `GRZ` e `CST`. `RSV`, `ACH`, `LAC`, `PQ` e `OPO` recebem número só na integração; antes, ficam como proposta no relatório da frente |
| **Arquivos gerados** conflitam em quase todo PR | As frentes não os incluem no PR. O integrador roda `npm run bcct:gerar`. Consequência: o teste que compara o gerado pode falhar na branch da frente; é a **única** falha esperada, e o PR precisa mostrá-la |
| **Contagens fixas nos testes** (12 alertas, universo de 104 no I-17, 5 execuções do piloto) quebram com entradas novas | O integrador atualiza e justifica no commit. Nenhum teste é removido para passar |
| **`reverificacao-j.test.ts`** exige que nenhum caso real seja reservado | Continua valendo com o conjunto vazio; muda só por decisão sua |
| **Executor novo** pedido por R-B | R-B descreve entradas, saídas e unidades; R-A implementa sem ver o gabarito |

### 5.5 Contratos (primeira entrega, antes do trabalho paralelo)

| Contrato | Conteúdo | Existe? |
|---|---|---|
| C1 · Caso | `cv.schema.json`: propósito, independência, oráculo, conjunto, domínio, escopo | Sim; usar como está |
| C2 · Oráculo | Script, versão, origem, data, saída, SHA-256, domínio e tolerâncias; não importa nada da implementação | Formato 0.3 aceito; `clapeyron_iapws.py` ainda sem o documento |
| C3 · Tabela de sentidos | Falha × grandeza × sentido, tipo de expansão, condições, fonte com página, evidência contrária | Formato 0.3 aceito |
| C4 · Incerteza de entrada | Valor constante ou em função da leitura, incerteza-padrão, distribuição, fator k, correlação, unidade, fonte | Formato 0.3 aceito |
| C5 · Executor | Nome, portas com `GRZ` e unidade SI | Sim |
| C6 · Resultado | Métrica (proporção, contínua ou calibração), contagem, intervalo, classe, grau de independência, domínio, vínculo com o oráculo e o lacre | Formato 0.3 aceito |
| C7 · Lacre | Estado, quantidade, hash com sal, oráculos lacrados, quem viu os casos, autorização de abertura | Formato 0.3 aceito; nenhum lacre real |
| C8 · Máquina sem falha | Valores de partida do banco sintético: condições, prova de que não havia falha, ponto de operação, valor com a escrita da fonte, fonte com página | **Proposta**, sem conferência da R-B nem aceite; recusa documento real |

Guia: [`coordenacao/contratos.md`](coordenacao/contratos.md).

Contrato só muda com versão nova, aceite das duas frentes e registro. Oráculo congelado não muda para o teste passar: a diferença é investigada.

---

## 6. Protocolo permanente de coordenação

### 6.1 Papéis

| Quem | Faz | Não faz |
|---|---|---|
| **Júlio** | Aprova, decide, autoriza merges e etapas; guarda o conjunto reservado | — |
| **ChatGPT** | Coordenação, planejamento, auditoria | Não aprova no lugar do Júlio; a auditoria dele não conta como revisão humana |
| **Claude Code** | R-A e integração; desde 2026-12-31, também a R-B na Fase 2 | Não revisa a própria frente. A sessão que leu o diagnóstico não edita a tabela da PQ-03 |
| **Antigravity** | R-B até a F2-RB-2 (PR #175) | Sem tarefa em curso |
| **Codex** | Auditoria independente das correções, desde 2026-12-31 | Não conta como revisão humana nem como validação científica |

- Se o ChatGPT estiver indisponível, o trabalho já autorizado continua; o que depende de auditoria espera, ou você decide.
- Como quem planeja também audita, a auditoria deve reexecutar os testes, e não só ler os relatórios.

### 6.2 Ciclo de uma entrega

1. **Tarefa** com frente, objetivo, arquivos, contrato, critério de aceitação e limite.
2. **Execução** na branch da frente.
3. **PR** em rascunho para `bcct/r-integracao`.
4. **Revisão cruzada:** a outra frente reexecuta os testes a partir do commit exato, tenta quebrar a entrega e abre as fontes citadas.
5. **Resposta** a cada achado: corrigido, recusado com motivo, ou proposto como ressalva.
6. **Integração** com commit de mesclagem, geração e suíte completa, depois da sua autorização.
7. **Registro** no quadro, no relatório e no histórico.

As duas frentes publicam pela mesma conta do GitHub, então a aprovação formal de PR não funciona entre elas. A revisão cruzada fica num arquivo versionado: revisor, ferramenta e modelo, commit revisado, comandos, resultados, achados e parecer.

### 6.3 Divergências

O que for reproduzível decide-se com teste. O que for científico decide-se com fonte primária aberta. Se continuar, vira ressalva “A confirmar” e você decide. Votação entre IAs não vale.

### 6.4 Documentos

| Documento | Dono |
|---|---|
| BCCT-16 · Protocolo multiagente (este plano, depois de aprovado) | Integrador |
| `docs/bcct/coordenacao/ESTADO.md`: situação, próxima tarefa, bloqueios, último commit integrado | Integrador |
| `docs/bcct/coordenacao/r-a.md` e `r-b.md`: diário e passagem de bastão de cada frente | Cada frente |
| `docs/bcct/coordenacao/revisoes/`: revisões cruzadas | Quem revisa |
| BCCT-14 §7: relatório final da R | Integrador |

- **Commits e documentos em português.** O corpo do commit traz `Frente: R-A` ou `Frente: R-B`, a tarefa e os testes executados. Nome de modelo vai no arquivo de revisão, não no commit.
- **Nada essencial só na conversa.** Uma sessão nova precisa continuar lendo só o repositório.
- **Repositório público:** sem dados pessoais, chaves ou cópias de normas e artigos.
- O simulador Vulkan já tem protocolo próprio (`docs/simulador-vulkan/09` e `10`). O da BCCT segue a mesma ideia e não o substitui.

### 6.5 Testes obrigatórios

- **Em cada PR:** `npm test`, `npx tsc --noEmit -p .`, `npm run bcct`, e build quando houver código fora de `docs/`.
- **Na integração:** tudo isso, `npm run bcct:gerar` e conferência de que `src/` não mudou em relação a B0.
- **CI (recomendo, depende da sua autorização):** um fluxo só de validação para as branches `bcct/**`, sem APK nem publicação, com histórico completo para conferir os commits dos cartões.

---

## 7. Sequência proposta

| Fase | Conteúdo | Termina com |
|---|---|---|
| 0 · Base | `bcct/r-integracao`, `main` incorporada, B0, BCCT-16, `ESTADO.md` | Seu aceite de B0 |
| 1 · Contratos | C2, C3, C4, C6 e C7, escritos por R-A e revisados por R-B | Seu aceite dos contratos, dado em 2026-12-25 |
| 2 · Paralelo | R-A com dados fictícios marcados; R-B com fontes e oráculos | PRs revisados pela outra frente |
| 3 · Congelamento e execução | Oráculos com hash; execução; ataques adversariais | Resultados, inclusive os ruins |
| 4 · Encerramento | Quadro, Observatório, BCCT-14 §7, pacote de auditoria | Sua decisão; nenhuma etapa seguinte começa |

**Critério de aceitação (já aprovado no BCCT-13 §6.3):** o banco sintético roda contra oráculos fora do motor, e o conjunto reservado existe, mesmo vazio, com regra de sorteio. Um resultado ruim do diagnóstico **não** reprova a bancada: é achado. O motor não muda na R.

**Ressalvas que a R trata:** RSV-0067 (bancada reservada), RSV-0048 (incerteza), RSV-0052 (regra sem caso CV) e RSV-0055 (interpolação). RSV-0046 (calibração) continua aberta: depende de casos de campo. RSV-0076 (lista e simulador divergentes) pode ser medida, não corrigida.

### Riscos

| Risco | Resposta |
|---|---|
| Referência inventada por IA | Fonte só entra aberta, com página; a outra frente reabre. O que não for conferido fica “a confirmar” |
| Oráculo que copia a implementação | Script sem importar `tools/bcct/referencia/` nem `src/`; teste confere |
| CoolProp tratado como dado independente | A tabela do app vem dele: a comparação conta só como grau “implementação” |
| Expansão sem fim da R-B | Cada tarefa tem escopo e critério de aceitação; o que surgir fora dele entra na fila, sem limite ao objetivo científico (§9). Texto anterior: “Lista fechada de investigações (seção 4, item 5)” |
| Bancada boa lida como diagnóstico validado | Todo relatório separa verificação de validação |

---

## 8. Decisões que preciso de você

| # | Decisão | Recomendação |
|---|---|---|
| 1 | Base | Criar `bcct/r-integracao` de `2640281` e trazer a `main` antes de dividir |
| 2 | Commit auditado | Confirmar que a auditoria externa cobriu o `2640281` (#115), e não só o `e63e020` (#95) |
| 3 | Etapa L | Registrar a L como aprovada: o `CLAUDE.md` ainda condiciona a R a isso |
| 4 | Divisão | Aprovar com os seis ajustes da seção 4 |
| 5 | Conjunto reservado | Começar vazio; guarda sua, fora do repositório público |
| 6 | Arquivos fora do escopo atual da Fase 1 | Autorizar a CI `bcct/**` e um `AGENTS.md` curto que aponte para o `CLAUDE.md`. Falta confirmar qual arquivo o Antigravity lê. Em 2026-12-25 você deixou o `AGENTS.md` para análise à parte |
| 7 | Integrador | Claude Code integra; você autoriza cada merge em `bcct/r-integracao` |

Aprovar este plano libera a **Fase 0**. As fases seguintes esperam o seu aceite ao fim de cada uma.

*Situação em 2026-12-25.* A resposta do Júlio foi “Aprovar a Fase 0”. Ela decide o item 1. Os itens 2 a 7 não tiveram resposta própria e continuam **pendentes**; nenhum foi tratado como aprovado. A CI e o `AGENTS.md` não foram criados.

*Segunda resposta, em 2026-12-25: “Aceitar e abrir Fase 1”.* A pergunta era se ele aceitava `f72a7dc` como base comum e liberava a Fase 1 com as recomendações 3 a 7. Ficam **aprovados**: a etapa L (3); a divisão com os seis ajustes (4); o conjunto reservado vazio no início, com guarda do Júlio fora do repositório (5); a CI `bcct/**` e o `AGENTS.md` (6), criados no commit `4fa76ea`; e o Claude Code como integrador, com autorização do Júlio para cada merge (7). O item 2, sobre o commit coberto pela auditoria externa, continua **pendente**.

*Item 2 resolvido em 2026-12-25.* O Júlio confirmou, pela segunda vez: **a auditoria externa contemplou o commit `2640281` (PR #115), e não somente o `e63e020` (PR #95)**. A etapa L está **aprovada com ressalvas**. A questão está encerrada; o “pendente” acima é o registro da situação anterior e não deve ser perguntado de novo. A auditoria e a aprovação da etapa não reverificam cartões do quadro. **A suíte completa não foi reexecutada independentemente pelo ChatGPT**, segundo o Júlio; isso continua aberto na RSV-0072.

*Aceite dos contratos, em 2026-12-25: “Aceitar e juntar”.* O Júlio aceitou os contratos 0.2 (`981cdfb`), autorizou juntar os PRs #155 e #156 em `bcct/r-integracao` e decidiu:

1. documento com domínio sem GRZ pode ser proposto, mas não congelado;
2. o lacre vazio ou fechado pode ser gravado pelo Júlio ou pela integração; o aberto, só pelo Júlio;
3. fonte não vigente é aceita em documento congelado, com nota que diga por que serve;
4. resultado e oráculo declaram os mesmos eixos e as mesmas categorias. Ressalva da R-B: um oráculo que valha para qualquer fluido teria de listar todos. Se isso ocorrer, propõe-se um marcador explícito, sem relaxar a regra.

O aceite é do formato dos documentos. Não é validação científica e **não abre a Fase 2**, que é decisão à parte. Os casos de borda e as pendências estão nas RSV-0080 a RSV-0087.

*Abertura da Fase 2, em 2026-12-25: “Abrir a Fase 2”.* A pergunta era se ele abria a fase começando pela correção das RSV-0083 a RSV-0087. Ordem apresentada: correções, grandezas que faltam e, depois, as duas frentes em paralelo. Congelar oráculos e executar contra o diagnóstico são da Fase 3, que não foi aberta.

*Aceite da 0.3, em 2026-12-25: “Aceitar 0.3 e juntar”.* O Júlio aceitou os contratos 0.3 (`2ad5e96`, conferidos pela R-B) e autorizou juntar os PRs #160 e #161 em `bcct/r-integracao`. Antes, informou que o Antigravity acabou e mandou a sessão integradora corrigir a parte 2 da F2-RB-1. Essa ordem vale para aquela correção: **não passou a frente R-B ao Claude Code**. Quem assume a R-B, e com ela a tabela de sentidos, é decisão pendente do Júlio (RSV-0090).

*PR #162, em 2026-12-25: “Juntar o PR 162”.* O Júlio autorizou juntar em `bcct/r-integracao` as GRZ-0016 a GRZ-0024 e a propagação de incerteza. Naquele momento, quem assumiria a frente R-B seguia sem decisão.

*Frente R-B, em 2026-12-25.* O Júlio decidiu esperar o Antigravity: “se puder pular, pra quando o Antigravity voltar ele vem olhando tudo que tem que olhar, se puder acumular”. A R-A segue no que não depende da R-B, e a conferência se acumula na fila [F2-RB-2](coordenacao/tarefas/F2-rb-2-fila-acumulada.md). A decisão não dispensa a revisão cruzada: adia. O que está na fila não conta como revisado, e as fases 3 e 4 continuam fechadas.

*Contrato C8, em 2026-12-25.* O Júlio pediu a proposta e autorizou juntar o PR #171. Isso não é o aceite do contrato: o C8 só entra em vigor com a conferência da R-B e um aceite próprio (§5.5).

*Execução da Fase 2, em 2026-12-31.* O Júlio definiu que o Claude Code assume toda a execução da Fase 2, inclusive a F2-RB-3 e os ajustes dos testes da R-B, e que não incumbiu o Antigravity dessa tarefa. Os cinco ajustes da tabela vão para uma sessão separada do Claude Code, sem o histórico da integradora e sem acesso ao diagnóstico; se isso não puder ser garantido, o impedimento é informado antes de editar. O Codex faz a auditoria independente. A Fase 3 continua fechada.

*O que muda na independência.* A R-A e a R-B passam a ter o mesmo executor. O cegamento protege a tabela contra a cópia do diagnóstico, mas não cria duas ferramentas: a revisão cruzada das correções passa a ser a do Codex. Quando a R-A mudar um teste da R-B, o commit diz qual e por quê, para o Codex conferir.

*Os 14 achados no código da R-A, em 2026-12-31.* O Júlio aprovou corrigir os 11 confirmados (I3-3, I4-1 a I4-3, I9-1, C8-1 a C8-6) depois da integração do PR #175.

---

## 9. Objetivo científico permanente e escopo operacional (regra permanente)

Autorizada pelo Júlio em 2026-12-25. Onde as seções 1 a 8 sugerirem um limite à expansão, vale esta.

**A expansão científica da BCCT não possui limites artificiais de abrangência, de profundidade nem de quantidade de investigações.** As listas de pesquisas existentes são prioridades iniciais, não limites definitivos. A divisão de responsabilidades entre os agentes existe para acelerar o desenvolvimento, sem restringir a expansão científica.

| | Objetivo científico permanente | Escopo operacional |
|---|---|---|
| O que é | O que a BCCT busca | O que uma tarefa entrega agora |
| Limite | Nenhum | Frente, objetivo, arquivos, contrato, critério de aceitação e autorização (§6.2) |
| Muda | Só por decisão do Júlio | A cada tarefa |
| Terminar | Não termina | Termina quando o critério é atendido |

Novas investigações, disciplinas, subdisciplinas, modelos e oportunidades científicas podem ser incorporados continuamente, por qualquer frente, respeitando:

1. **Rastreabilidade:** recebem ID e registro, sem reaproveitar número; investigação nova entra no [BCCT-11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) ou no [BCCT-07](BCCT-07-PLANO-DE-PESQUISA.md), disciplina ou subdisciplina no [BCCT-09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), oportunidade como `OPO`.
2. **Validação:** entrar na base não valida nem autoriza uso; os estados continuam separados, e IA não é fonte.
3. **Coordenação:** a frente propõe, o integrador numera e registra (§5.3 e §5.4), e a proposta não amplia sozinha a tarefa em andamento. Executá-la depende de autorização.

Registrar uma ideia não exige esperar a etapa atual terminar.

---

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-25 | Primeira versão no repositório: plano apresentado ao Júlio, com o registro da Fase 0 |
| 1.1 | 2026-12-25 | Aceite da Fase 0 (B0 = `f72a7dc`) e abertura da Fase 1 com as recomendações 3 a 7. Situação anterior: “só a Fase 0 está aprovada” |
| 1.2 | 2026-12-25 | §8: item 2 resolvido (auditoria externa sobre `2640281`) e etapa L aprovada com ressalvas. Situação anterior do item 2: “continua pendente” |
| 1.3 | 2026-12-25 | §8: registrado que o ChatGPT não reexecutou a suíte completa de forma independente (RSV-0072) |
| 1.4 | 2026-12-25 | §9: expansão científica sem limites artificiais e separação entre objetivo permanente e escopo operacional; notas no §4 (ajuste 5) e no §7 (riscos) |
| 1.5 | 2026-12-25 | Contratos 0.2 aceitos pelo Júlio, com quatro decisões (§8), e Fase 1 encerrada. C7 em §5.1, §5.2, §5.3, §5.5 e §7. Antes: “contratos C1–C6”, “C2, C3, C4 e C6, escritos por R-A” e C3, C4 e C6 como “Novo” |
| 1.6 | 2026-12-25 | Fase 2 aberta pelo Júlio (§8). Situação anterior: “As fases 2 a 4 não foram liberadas” |
| 1.7 | 2026-12-25 | Contratos 0.3 aceitos e frente R-B sem executor (§8). No §5.5, antes: “Formato 0.2 aceito” |
| 1.8 | 2026-12-25 | Autorização do PR #162 (§8) |
| 1.9 | 2026-12-25 | Decisão sobre a frente R-B (§8). Antes: “Quem assume a frente R-B continua sem decisão” |
| 1.10 | 2026-12-25 | C8 em §5.5 e §8, como proposta |
| 1.11 | 2026-12-31 | Claude Code executa toda a Fase 2, sessão cega para a PQ-03, Codex na auditoria e aprovação dos 11 defeitos (§6.1 e §8). Antes: “Claude Code: R-A e integração” e “Antigravity: R-B” |
