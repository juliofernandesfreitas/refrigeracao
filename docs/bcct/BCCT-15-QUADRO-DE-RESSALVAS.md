# BCCT-15 · Quadro de Ressalvas Científicas e Técnicas

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 1.15 · 2026-12-31

| Campo | Valor |
|---|---|
| Situação | **Aprovado pelo Júlio em 2026-12-23**, com as prioridades propostas. Auditoria externa concluída no mesmo dia, com aprovação condicionada aos ajustes da seção 8. Correções autorizadas: só as da seção 8 e, na etapa R, a RSV-0077 e a RSV-0079. Etapa R: Fase 2 aberta em 2026-12-25, com a correção das RSV-0080, RSV-0081 e RSV-0083 a RSV-0087 |
| Origem | Pedido do Júlio de 2026-12-23, com o documento “BCCT — Quadro de Ressalvas Científicas e Técnicas”, rev. 01 (consolidação das auditorias até a correção do ACH-27) |
| Onde fica | Cartões em [`ressalvas/cartoes/`](ressalvas/cartoes/); quadro gerado em [`ressalvas/quadro.md`](ressalvas/quadro.md), [`ressalvas/quadro.json`](ressalvas/quadro.json) e [`ressalvas/painel.html`](ressalvas/painel.html); esquema em [`ressalvas/ressalva.schema.json`](ressalvas/ressalva.schema.json); código em `tools/bcct/ressalvas.ts`; testes em `tests/bcct/ressalvas.test.ts`, com o retrato entregue à auditoria em `tests/bcct/fixtures/ressalvas-entregues-a-auditoria.json` |
| Código do app alterado | O quadro não entra no app. Na auditoria externa, mudou um título na tela do diagnóstico (RSV-0045, seção 8) |

---

## 1. Para que serve

O quadro é o registro **permanente e rastreável** das ressalvas que as auditorias, as revisões e as etapas deixam:

- achados e observações de auditoria;
- limitações conhecidas;
- riscos e dívidas técnicas;
- lacunas científicas;
- verificações independentes ainda pendentes;
- correções já feitas.

O que o quadro **não** é:

- **Não é o quadro de ideias.** As ideias e os erros relatados de dentro do app (Ajustes, “Relatar problema ou ideia”, `src/ui/relatos.ts`) viram chamados no GitHub, com os rótulos `bug` e `enhancement`. Esse fluxo é do técnico de campo e fica como está. O quadro de ressalvas é da governança da BCCT e não passa pelo app: usar o mesmo mecanismo misturaria os dois públicos e exigiria mexer na interface, o que não foi autorizado.
- **Não duplica o registro científico.** O cartão aponta para os IDs (`ACH`, `LAC`, `PQ`, `PB`, `OPO`, `CV`, `CAU`, `RIN`, `PRP`...) e para os relatórios. Não copia o conteúdo deles. Por isso os cartões ficam fora de `bcct/`, que só aceita entradas do registro (o validador recusa pastas fora do layout do [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §5.1).
- **Não é uma fila de trabalho autorizado.** Um cartão aberto não vira funcionalidade nem correção. Corrigir continua dependendo de aprovação do Júlio (regra de ouro do `CLAUDE.md`).
- **Não muda estado de conhecimento.** Mudar um cartão nunca altera a validação, a revisão ou a autorização de uma entrada do registro.

## 2. Como um cartão é feito

Um cartão é um arquivo YAML, `RSV-nnnn-<descrição>.yaml`, conferido pelo esquema e pelas regras da seção 4. Os campos seguem o documento de origem:

| Campo | O que guarda |
|---|---|
| `id` | ID permanente `RSV-nnnn`. A largura é mínima: depois de `RSV-9999` vem `RSV-10000`. Nunca é reaproveitado ([BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) §1) |
| `ids_relacionados` | IDs originais e históricos, escritos como foram criados: `ACH-J01`, `K-AUD-05`, `AF-06`, `OBS-L02`, `CV-0004`... |
| `titulo`, `descricao`, `impacto`, `condicoes` | O problema, o impacto científico ou técnico e as condições de ocorrência |
| `origem` | Fonte, data (ou “a confirmar”), etapa e procedência: repositório, conversa recuperada ou os dois |
| `categoria` | Ciência, metrologia, metodologia de validação, software/compilador, dados e fontes, diagnóstico, IA, observatório, documentação, interface, revisão/governança |
| `prioridade` e `prioridade_origem` | Crítica, alta, média ou baixa. Diz se veio do documento de ressalvas, se foi proposta na criação do quadro, se foi proposta na abertura de um cartão posterior ou se foi decidida pelo Júlio |
| `estado` | Um dos nove estados da seção 3 |
| `programa` | Programa A, Programa B, Fase 1 (registro e ferramentas) ou App |
| `evidencias` | Documento, código, teste, commit, pacote de entrega ou conversa. Os de documento, código e teste apontam para um arquivo do repositório |
| `correcao` | Commits, PR, testes e resultado. Obrigatório nos estados corrigidos |
| `criterio_de_encerramento`, `proxima_acao`, `etapa_prevista`, `responsavel`, `dependencias` | O que encerra o cartão, o que vem depois, quando e com quem |
| `verificacao` | Os eixos separados (seção 3.3) |
| `limitacoes_residuais` | O que sobrou depois de uma correção, com o cartão que acompanha o resto |
| `historico`, `atualizado` | Cada mudança de estado, com data. Nada é apagado |

## 3. Estados, prioridades e eixos

### 3.1 Estados

| Estado | Quando usar | Grupo no resumo |
|---|---|---|
| A confirmar | Faltam a condição, a prioridade ou a situação. O cartão diz o que falta | Pendências abertas |
| Aberta | Problema confirmado, sem trabalho em curso | Pendências abertas |
| Em investigação | Pesquisa ou reprodução autorizada e em andamento | Pendências abertas |
| Planejada | Já tem etapa definida (por exemplo, etapa R ou etapa C do BCCT-05) | Pendências abertas |
| Em correção | Correção autorizada e em andamento | Pendências abertas |
| Corrigida — aguardando reverificação | Correção feita, com commit e teste de regressão, mas os cenários originais não foram refeitos por ninguém independente | Aguardando reverificação |
| Corrigida e reverificada | Correção reverificada por revisor humano ou por procedimento independente aprovado pelo Júlio, com data | Histórico resolvido |
| Limitação aceita/documentada | Limite conhecido, documentado e aceito em etapa apresentada ao Júlio. Não é defeito a corrigir | Limitações aceitas |
| Superada/agrupada | O mesmo problema já tem um cartão principal (`agrupada_em`) | Fora da soma |

Um cartão resolvido **não sai do quadro**: vai para o histórico resolvido, com a prova da correção.

### 3.2 Prioridades

- **Crítica:** risco demonstrado que exige bloqueio. O campo `bloqueio` passa a ser obrigatório.
- **Alta:** afeta validade, cálculo ou interpretação.
- **Média:** robustez, rastreabilidade ou cobertura.
- **Baixa:** documentação ou usabilidade.

A prioridade é ordinal. **Não é probabilidade de ocorrência.** Na criação do quadro, a maioria das prioridades foi proposta por quem montou os cartões. O Júlio as aprovou com o quadro, em 2026-12-23, e `prioridade_origem` passou a “decisão do Júlio”, com o evento no histórico de cada cartão. Quatro continuam “documento de ressalvas”. Uma prioridade só muda por decisão do Júlio.

### 3.3 Eixos que não se somam

Cada cartão separa:

- **verificação computacional:** o código faz o que a fonte diz; testes passam;
- **validação empírica:** o resultado corresponde à realidade;
- **revisão humana:** R1 a R3 por pessoa identificada;
- **autorização de uso operacional:** A1 ou AL;
- **reverificação:** quem refez os cenários depois da correção, e quando;
- **conferência externa:** conferência por IA ou sem independência. Fica registrada, mas **nunca conta como reverificação** nem como revisão.

Teste passando não é validação, e compilação sem erro não é prova científica (`CLAUDE.md`, diretriz 12). O quadro não publica porcentagem de completude: conta cartões, e só isso.

## 4. Regras conferidas automaticamente

`tests/bcct/ressalvas.test.ts` roda no `npm test` e no `npm run bcct`. Desde a versão 1.3, ele separa duas coisas:

- **regras permanentes de integridade**, que valem para os cartões em qualquer estado. Mudar de estado, abrir ressalva nova ou fazer uma correção autorizada não quebra o teste;
- **evidência histórica**: o quadro como foi entregue à auditoria externa (73 cartões, commit `7b10283`), num arquivo que não se edita. O teste confere o SHA-256 dele.

As regras permanentes recusam (erro):

1. cartão fora do esquema: estado, prioridade, categoria ou campo desconhecido; correção sem commit; estado corrigido sem correção; prioridade crítica sem bloqueio; agrupado sem o cartão principal;
2. ID repetido, ou arquivo cujo nome não começa com o ID; achado de auditoria (`ACH-J`, `K-AUD`, `KP`, `AF`, `OBS-L`) como título de mais de um cartão;
3. referência a cartão inexistente, ao próprio cartão ou a um cartão também agrupado;
4. evidência de documento, código ou teste cujo arquivo não existe; teste de correção inexistente; commit de correção que não está no histórico do git;
5. “Corrigida e reverificada” sem reverificação registrada; **reverificação, revisão humana ou validação empírica** sem data ou atribuída a IA; **autorização de uso** sem a decisão do Júlio e a data;
6. “A confirmar” com correção declarada;
7. histórico fora de ordem, último estado do histórico diferente do estado do cartão, ou `atualizado` anterior ao último evento;
8. ID relacionado que não aparece em `docs/`, `bcct/` nem `tools/bcct/`, quando o cartão diz que veio do repositório. Se o cartão diz que veio da conversa recuperada, isso vira **informação** e aparece no quadro, porque a ausência no repositório é justamente o que precisa ficar visível;
9. cartão do retrato histórico apagado, ID original retirado ou evento do histórico apagado ou reescrito; ID original do documento de ressalvas que sumiu;
10. arquivo gerado (`quadro.md`, `quadro.json`, `painel.html`) diferente do que o gerador produz.

**Commits e clone raso.** Onde há o histórico completo, um commit inexistente é erro. Num clone raso (como o da montagem do APK) ou fora do git, o teste confirma os que tem e avisa os que não deu para conferir.

Os controles adversariais partem de um cartão sintético, numa cópia temporária, e não do estado de um cartão real. Há controle positivo: mudanças legítimas e registros com pessoa e data são aceitos.

O que o teste **não** confere: se a descrição está certa, se a prioridade é a adequada, se a evidência diz o que o cartão afirma e se a pessoa citada num eixo existe e fez o que o cartão diz. Isso é revisão humana.

## 5. Fluxo de atualização (permanente)

O quadro é atualizado **a cada auditoria, revisão e etapa**:

1. **Ressalva nova:** procure antes um cartão para o mesmo problema. Se houver, acrescente o ID e o evento no histórico. Se não houver, crie `RSV-<próximo número>`.
2. **Mudança de estado:** acrescente uma linha no `historico`, com data e evento, e mude `estado` e `atualizado`. Nunca apague linha de histórico.
3. **Correção:** só com aprovação do Júlio. Registre commits (o hash entre aspas: um como `6858e60`, sem aspas, é lido como número e o teste recusa), PR, testes e resultado, e passe o estado para “Corrigida — aguardando reverificação”.
4. **Reverificação:** só sobe para “Corrigida e reverificada” com reverificação humana ou procedimento independente aprovado, com data.
5. **Agrupamento:** quando dois cartões tratam do mesmo problema, um vira o principal e o outro passa a “Superada/agrupada”, com `agrupada_em`. O agrupado continua no quadro, mas fora da soma.
6. Rode `npm run bcct:gerar`, que regenera o quadro, e `npm test`.
7. O retrato histórico não se atualiza junto com os cartões. Um retrato novo só quando o quadro for entregue a outra auditoria, em arquivo novo ou com o SHA-256 trocado no mesmo commit, e com o motivo.

## 6. Relatório de conciliação (abertura do quadro, 2026-12-23)

Cada item do documento de origem foi conferido no repositório (BCCT-01, 03, 07, 11, 14; `bcct/`; `tools/bcct/`; relatórios do Observatório; código do app) e no pacote da auditoria final da K+ (`BCCT-AUDITORIA-FINAL-K-PLUS.zip`, que não está no git). O resultado: **73 cartões**. 72 vêm do documento de origem e 1 (RSV-0073) foi aberto na própria criação. Nenhum cartão está agrupado em outro, e há 82 IDs históricos distintos vinculados. Os números por estado e grupo estão no [quadro](ressalvas/quadro.md).

### 6.1 Encontrados no repositório

Os itens das seções 3, 4 e 7 do documento estão nos relatórios da Fase 1, salvo SR1-86 × IAPWS-95 (seção 6.2):

- K-AUD-01 a K-AUD-10: BCCT-14 §4.3; testes em `tests/bcct/adversariais.test.ts`;
- KP-01 a KP-03 e a harmonização: §5.3; `tests/bcct/complementacao.test.ts`;
- AF-01 a AF-10: §6.2; `tests/bcct/correcoes-l.test.ts`;
- limitações científicas: §3.10, §3.11, §4.10, §4.11, §5.9 e §6.7.

Os da seção 6 estão no BCCT-14 §6.10 e no BCCT-01 (ACH-17, ACH-27).

Conferências feitas no repositório na abertura do quadro:

| Item | O que foi conferido | Resultado |
|---|---|---|
| OBS-L01 | `docs/bcct/observatorio/diferencas.md` | Confirmado: “Entradas criadas (27)” em J → K, com 25 IDs, “+15 fonte” contado como um item e “+1 opo” além do `OPO-0001` já listado; “Entradas criadas (1): +58 tx.” em K+ final → L |
| 19 itens legados D/E | Alerta AL-01 em `resumo.md` | Confirmado: 19 itens |
| Título “Diagnóstico provável” | `src/ui/ResultadoDiagnostico.tsx` | Confirmado: continua no código |
| Exceção com trecho duplicado | `classificarPontuacao` em `tools/bcct/observatorio.ts` | Confirmado por leitura: a comparação é por arquivo e trecho, e duas linhas idênticas seriam ambas isentas. A lista de exceções está vazia. Não há teste adversarial |
| Métricas ausentes da J | `docs/bcct/observatorio/historico.json` | Já preservadas: compilador `false` e contagens `null`, com a procedência. O cartão fica como limitação documentada, para guardar a regra |
| PRP-0001 | Arquivo da entrada | E3, VC1, A0, R0 |
| AF-08, AF-10 | BCCT-14 §6.2 e §6.7 | Abertos, sem correção no compilador |
| ACH-J01 a ACH-J07 | Repositório | Os IDs continuam ausentes, salvo a menção “ACH-J01 a ACH-J07” no BCCT-14 §6.3 |

### 6.2 Recuperados da conversa (não estavam no repositório)

| Cartão | Item | Por que ficou assim |
|---|---|---|
| RSV-0001 a RSV-0007 | ACH-J01 a ACH-J07 | A lista veio da auditoria externa da J, recuperada no documento de ressalvas. Estado **A confirmar**: as sondas originais não foram reexecutadas, e nenhuma solução é atribuída. Os cartões apontam, como **indício, não reverificação**, os mecanismos do compilador que parecem relacionados. Uma observação de leitura: no esquema `exp`, o campo de como a causa foi confirmada não é obrigatório (ACH-J05) |
| RSV-0032, RSV-0033 | OBS-L01, OBS-L02 | IDs da auditoria externa da etapa L. O OBS-L01 foi confirmado no repositório (seção 6.1). O OBS-L02 consolida limitações já documentadas no BCCT-14 §6.7 |
| RSV-0039 | M02, M10 | As mutações estão no relatório da auditoria final da K+ (pacote fora do git). A situação atual delas está **a confirmar** |
| RSV-0042 | Trecho duplicado na exceção | Ressalva da auditoria externa do ACH-27, confirmada por leitura do código |
| RSV-0059 | Consistência SR1-86 × IAPWS-95 | Não há afirmação sobre isso no repositório. Estado **A confirmar** |
| RSV-0072 | Escopo da auditoria externa | Do documento de ressalvas (§8) |

Data de origem dos ACH-J e do SR1-86 × IAPWS-95: **a confirmar**.

### 6.3 Agrupados e vinculados

Nenhum cartão ficou no estado “Superada/agrupada”. Os temas do documento que tratavam do mesmo problema viraram um cartão principal, com os outros IDs vinculados:

| Tema do documento | Cartão principal | Vínculos |
|---|---|---|
| “Sem evidência experimental de desempenho do diagnóstico” (§6) | RSV-0046 (ACH-17 / PQ-05) | O ACH-17 já diz que “não há dado de acerto”; LAC-02 vinculada |
| “Independência de oráculos e revisão documental” (§8) | RSV-0066 (revisão humana e autorização) | K-AUD-07 (resíduo) e AF-08 |
| Resíduo do K-AUD-08 (orçamento de incerteza) | RSV-0048 | PQ-01, PB-001, OPO-0001, LAC-03 |
| Resíduo do K-AUD-10 e BCCT-14 §3.11, itens 7 e 8 | RSV-0055 (TER-002 e TER-003) | MOD-0001 |
| Resíduos de K-AUD-09, KP-03 e AF-06 | RSV-0033 (OBS-L02) | Pelas limitações residuais de cada um |
| BCCT-14 §3.11, itens 3, 4 e 10 (NISTIR) | RSV-0062 | CAU-0001 a CAU-0003 |
| BCCT-14 §3.10, item 6 (checagens sintáticas) | RSV-0066 e AF-08 | — |
| BCCT-14 §5.9, item 4 (declaração pelo nome), e KF-10 (`LIMITE_GRADE`) | AF-01 (RSV-0022) e AF-09 (RSV-0030) | Já tratados pelas correções da etapa L |

As correções históricas K-AUD, KP e AF ficaram com cartões próprios, porque cada uma tem commit, teste e resíduo próprios. Elas se ligam pelas limitações residuais, e não pela soma: o resumo conta cada problema uma vez.

### 6.4 Decisões tomadas na criação

- **Nenhuma correção aparece como reverificada.** Os relatórios informam as correções com teste de regressão, e os testes continuam passando. Mas ninguém independente refez os cenários: as auditorias finais da K+ e da L e a do ACH-27 foram feitas por IA. Por isso as 24 correções estão em “Corrigida — aguardando reverificação”. As conferências por IA ficam em `conferencia_externa`.
- **Limitação aceita** só onde a limitação foi documentada como desenho numa etapa apresentada ao Júlio: forma não é conteúdo, a BCCT fora do bundle e a regra das métricas ausentes.
- **Prioridades propostas.** Vieram do documento só as de OBS-L01, OBS-L02, ACH-17/PQ-05 e a da duplicação de trecho; as outras foram propostas na criação e aprovadas pelo Júlio com o quadro (versão 1.1).
- **IDs que não correspondiam.** Dois IDs foram descartados na montagem por não tratarem do mesmo assunto: `MET-001` (conversões de pressão, não de temperatura) para as conversões nos limites, e `I-08` (fichas de teoria) para a situação das PQ. Os cartões ficaram sem ID histórico nesses pontos.
- **AF-06 e OBS-L02.** O teste recusou o cartão do AF-06, que dizia ter vindo do repositório e citava o OBS-L02, que só existe na conversa. O vínculo ficou na limitação residual, e o ID saiu da lista. É a regra 7 da seção 4 funcionando.
- **Prefixo `RSV`.** Foi registrado no BCCT-04 §1, item 6. Ele **não** entrou na lista de prefixos reservados do validador do registro: para isso, seria preciso mudar o esquema comum das entradas científicas (`formaDeId`), o que sai do que foi autorizado. Fica como pendência de governança, no cartão RSV-0073, com a [proposta técnica](BCCT-15-PROPOSTA-RSV-0073.md). *(Versão 1.3: a auditoria externa aprovou a opção B, e o prefixo passou a ser reservado; seção 8.)*

### 6.5 O que ficou a confirmar

- As sondas originais da auditoria da J (ACH-J01 a ACH-J07) e a data dessa auditoria.
- A situação atual das mutações M02 e M10.
- A consistência SR1-86 × IAPWS-95 publicada.
- ~~A prioridade proposta de cada cartão~~: aprovada pelo Júlio em 2026-12-23 (versão 1.1).

## 7. Limitações do próprio quadro

- O teste confere a forma e as referências, não o conteúdo dos cartões. Um cartão bem formado pode descrever mal o problema.
- A conferência dos IDs relacionados é textual: o ID tem de aparecer nos documentos, no registro ou nas ferramentas. Ela não confere se ele trata do mesmo assunto, como mostraram os dois casos da seção 6.4.
- Os pacotes de entrega (`*.zip`) ficam fora do git. As evidências do tipo `pacote` não são conferidas automaticamente.
- O quadro foi montado por IA a partir do documento do Júlio e dos relatórios. O Júlio aprovou o quadro e as prioridades em 2026-12-23. A aprovação não é revisão de conteúdo cartão por cartão: o eixo `revisao_humana` de cada cartão continua “nenhuma (R0)”. A aprovação também não muda a validação, a revisão ou a autorização de nenhuma entrada do registro.

## 8. Auditoria externa e ajustes (2026-12-23)

O Júlio informou que a auditoria externa do quadro foi concluída, com aprovação condicionada a ajustes. Ele autorizou:

| Ajuste | Cartão | O que foi feito | Estado do cartão |
|---|---|---|---|
| “Diagnóstico provável” passa a “Hipóteses de diagnóstico”, sem mudar o motor | RSV-0045 | Uma linha em `src/ui/ResultadoDiagnostico.tsx`, com teste; a impressão digital das saídas do motor continua igual | Corrigida — aguardando reverificação |
| Opção B da proposta, com os critérios CA-1 a CA-9; o registro não cria relação com cartão | RSV-0073 | Prefixo reservado, catálogo lendo os cartões e recusa da relação ([proposta](BCCT-15-PROPOSTA-RSV-0073.md), §8) | Corrigida — aguardando reverificação |
| Registrar a ressalva dos testes que congelam estados e corrigi-los | RSV-0074 | Cartão aberto; testes separados em regras permanentes e evidência histórica (seção 4) | Corrigida — aguardando reverificação |

**Achado durante os ajustes (RSV-0075).** O teste do quadro falhava em clone raso, como o da montagem do APK: depois de mesclado na `main`, nenhum APK sairia. Foi corrigido junto, porque é o mesmo tipo de falha artificial.

**Achado na conferência da tela (RSV-0076).** A lista de hipóteses e o simulador podem apontar causas diferentes para as mesmas leituras. É o ACH-02 do BCCT-01, que não tinha cartão. Fica **Aberta**: corrigir não foi autorizado.

**Prova das falhas artificiais.** Sete mudanças legítimas, cada uma numa cópia isolada, quebravam o teste antigo: título corrigido no código, cartão em correção, achado da J reproduzido, reverificação humana, revisão humana, cartão agrupado e achado novo. Com o teste novo, as sete passam.

**O que a aprovação não é.** Ela autoriza as correções acima. Não é reverificação das correções feitas agora nem das antigas, não é revisão humana cartão por cartão e não muda validação, revisão ou autorização de nenhuma entrada do registro.

**Nova decorrência para a mesclagem.** Os cartões citam commits pelo hash. Mesclar a cadeia de PRs com *squash* apagaria esses commits do histórico da `main`, e o teste passaria a acusá-los: mesclar com commit de mesclagem.

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-23 | Criação do quadro: esquema, 73 cartões, gerador (Markdown, JSON e painel), testes e conciliação com o documento “BCCT — Quadro de Ressalvas Científicas e Técnicas”, rev. 01 |
| 1.1 | 2026-12-23 | Quadro aprovado pelo Júlio, com as prioridades propostas. 69 cartões passam de “proposta na criação do quadro” para “decisão do Júlio”, com o evento no histórico; nenhum estado mudou. Antes, a situação dizia “Quadro criado, estruturado e preenchido” e a §3.2 dizia que “O Júlio pode confirmá-las ou trocá-las” |
| 1.2 | 2026-12-23 | §6.4: ligação para a [proposta técnica da RSV-0073](BCCT-15-PROPOSTA-RSV-0073.md), escrita para a auditoria externa. Nenhum estado mudou |
| 1.3 | 2026-12-23 | Ajustes aprovados depois da auditoria externa: RSV-0045 e RSV-0073 corrigidas; RSV-0074 e RSV-0075 abertas e corrigidas; RSV-0076 (ACH-02) aberta; §4 reescrita (regras permanentes separadas da evidência histórica); §8 nova. A §4 anterior listava oito regras, a 5 era “‘Corrigida e reverificada’ sem reverificação registrada, sem data ou feita por IA; IA no lugar de revisor humano”, e o controle positivo era a reverificação humana com data. Cabeçalho: antes, “As correções listadas nele **não** foram autorizadas” e “Código do app alterado: Nenhum” |
| 1.4 | 2026-12-25 | Fase 0 da etapa R: RSV-0077 (PRs da BCCT sem CI), RSV-0078 (documentos citam 26 fluidos) e RSV-0079 (rótulo da etapa L no Observatório) abertas; evento na RSV-0067. Nenhum estado mudou |
| 1.5 | 2026-12-25 | Fase 1 da etapa R: RSV-0077 e RSV-0079 passam a “Corrigida — aguardando reverificação” |
| 1.6 | 2026-12-25 | RSV-0072: alcance da auditoria externa confirmado pelo Júlio (`2640281`), sem reexecução independente da suíte. Título e condições ampliados para o pacote do quadro; o título era “Escopo da auditoria externa por IA nos pacotes L e ACH-27”. Nenhum estado mudou |
| 1.7 | 2026-12-25 | Aceite dos contratos da etapa R: RSV-0080 a RSV-0087 abertas (GRZ que faltam, Wilson 1927, autoria e lacre declarados, casos de borda A1 a A7 da R-B, falhas esperadas no Observatório); evento na RSV-0067. Cabeçalho: antes, “A etapa R não foi iniciada” |
| 1.8 | 2026-12-25 | Fase 2 da etapa R aberta: RSV-0080 e RSV-0083 a RSV-0087 passam a “Em correção” (PR 160) |
| 1.9 | 2026-12-25 | Contratos 0.3 aceitos: RSV-0081 e RSV-0083 a RSV-0087 passam a “Corrigida — aguardando reverificação”; RSV-0080 continua em correção; RSV-0088 a RSV-0090 abertas (casos V1 a V6 e frente R-B sem executor) |
| 1.10 | 2026-12-25 | PR 162 integrado: RSV-0080 passa a “Corrigida — aguardando reverificação”; RSV-0091 aberta (correlação fora da normal no Monte Carlo); eventos nas RSV-0048 e RSV-0090 |
| 1.11 | 2026-12-25 | RSV-0090: decisão do Júlio de esperar o Antigravity, com fila acumulada. Critério de encerramento anterior: “Frente R-B com executor definido pelo Júlio, tabela de sentidos entregue e correções conferidas.” |
| 1.12 | 2026-12-25 | PR 164 integrado: RSV-0092 aberta (a máquina sem falha não tem contrato nem fonte) |
| 1.13 | 2026-12-25 | PR 171 integrado: evento e próxima ação na RSV-0092; RSV-0093 aberta (a tabela de sentidos não tem ponto de operação) |
| 1.14 | 2026-12-25 | RSV-0090: volta do Antigravity e próxima ação. Continua aberta |
| 1.15 | 2026-12-31 | RSV-0094 a RSV-0097 abertas como “Planejada” (11 defeitos no código da R-A, correção aprovada pelo Júlio) e RSV-0098 aberta (I3-4, versão 0.4). RSV-0090: título, próxima ação e evento; o título anterior está no histórico do cartão |
