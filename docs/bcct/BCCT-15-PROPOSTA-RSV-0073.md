# BCCT-15 · Proposta técnica da RSV-0073: reservar o prefixo `RSV`

**Base de Conhecimento Científico e Técnico (BCCT)** · versão 2 · 2026-12-23

| Campo | Valor |
|---|---|
| Situação | **Opção B aprovada pelo Júlio em 2026-12-23, depois da auditoria externa, e implementada** (§8). As seções 1 a 7 ficam como foram auditadas |
| Cartão | [RSV-0073](ressalvas/quadro.md) · prioridade baixa · estado **Corrigida — aguardando reverificação** |
| Base medida | commit `e63e020`; experimento em cópia isolada do repositório, que não entra em nenhum commit |
| Etapa R | Não iniciada. Esta proposta não faz parte dela e não depende dela |

---

## 1. O problema

O prefixo `RSV-nnnn` identifica os cartões do Quadro de Ressalvas e está registrado no [BCCT-04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) §1, item 6. O registro científico não o conhece:

- `tools/bcct/validador.ts`: a lista `APOIO` (e, por ela, `PREFIXOS_RESERVADOS`) não tem `RSV`;
- `bcct/esquemas/comum.schema.json`: o padrão `formaDeId` não tem `RSV`.

Comportamento atual, medido:

| Caso | Hoje |
|---|---|
| Fonte com chave `RSV-0001` ou `RSV-10000` | **Aceita** como fonte |
| Texto de uma entrada que cita um cartão | Ignorado, sem conferir se o cartão existe |
| Título de teste que cita um cartão | Ignorado, sem conferir se o cartão existe |

Nenhuma entrada do registro e nenhum título de teste usam essa forma hoje.

## 2. Justificativa

1. **Identidade única.** O [BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) §4.2 manda que um ID seja um só e que um ID citado que não existe faça o compilador falhar. `RSV` é o único prefixo registrado no BCCT-04 que ficou fora dessa conferência.
2. **Colisão.** Uma chave de fonte com a forma de um ID de ressalva criaria dois significados para o mesmo texto. O risco é baixo: as chaves de fonte são mnemônicas, no formato autor e ano.
3. **Rastreabilidade das correções.** Os testes de correção tendem a citar no título o achado que corrigem. Sem a reserva, um número de cartão errado num título passa sem aviso.

## 3. Alternativas

| Opção | O que faz | Custo e efeito | Avaliação |
|---|---|---|---|
| A · Reservar só no validador e no esquema | Duas linhas; é o que o cartão descreve | Recusa a chave de fonte. **Cria dois efeitos colaterais:** o compilador passa a reconhecer `RSV-nnnn`, mas não sabe que os cartões existem (seção 4) | Não recomendada |
| **B · A mais o catálogo lendo os cartões** | Três arquivos, 10 linhas acrescentadas ou trocadas | Recusa a chave de fonte, e a citação de cartão existente não gera erro nem aviso | **Recomendada** |
| C · Conferir só no teste do quadro | O teste recusa fonte com chave `RSV-nnnn` | Não toca o registro científico, mas deixa duas listas de prefixos e não confere as citações | Alternativa, se o Júlio não quiser tocar o esquema |
| D · Aceitar a limitação | O cartão passa a “Limitação aceita/documentada” | Nenhuma mudança de código | Aceitável, pela prioridade baixa |

A opção C não foi medida.

## 4. Impactos

### 4.1 Medidos no experimento

| Caso | Hoje | Opção A | Opção B |
|---|---|---|---|
| Chave de fonte `RSV-0001` | aceita | recusada (`/id: not`) | recusada |
| Chave de fonte `RSV-10000` | aceita | recusada | recusada |
| Chaves `RSV-CAMPO-2020` e `CALLEN-1985` | aceitas | aceitas | aceitas |
| Título de teste que cita um cartão existente | nada | **erro** `teste-id-inexistente` | sem erro |
| Texto de uma entrada que cita um cartão existente | nada | **aviso** `referencia-em-texto-inexistente` | sem aviso |
| Testes da BCCT (`tests/bcct`, 327) | passam | passam | passam |

O segundo ponto merece atenção: na opção A os 327 testes passam, porque nenhum título cita um cartão hoje. O erro só apareceria no primeiro teste que citasse um.

O erro foi observado porque o título do próprio teste de sondagem citava `RSV-0073`.

### 4.2 Por área

- **Esquema do registro:** muda o padrão `formaDeId`. Só restringe chaves de fonte; nenhuma entrada atual deixa de ser válida.
- **Ferramentas:** `validador.ts` (lista `APOIO`) e `catalogo.ts` (leitura dos nomes em `docs/bcct/ressalvas/cartoes/`). O `compilador.ts` não muda: ele já usa essas duas listas.
- **Direção da dependência:** na opção B o compilador passa a ler os nomes dos cartões, só para saber se o ID existe. O cartão não vira entrada do registro e não ganha estado de validação, revisão ou autorização.
- **App:** nenhum. Nada de `tools/bcct/` ou `bcct/` vai para o bundle.
- **Documentos:** linha de histórico no BCCT-04, BCCT-12 §4.2, BCCT-14 e BCCT-15.
- **Observatório:** o `bcct:gerar` precisa ser rodado de novo, porque a medição dos testes muda.

### 4.3 Riscos e o que não foi medido

- A opção B confere que o cartão **existe**, não que trata do assunto citado.
- Um cartão com o nome de arquivo errado ficaria fora do catálogo. O teste do quadro já recusa esse nome.
- O experimento rodou `tests/bcct`, não o `npm test` inteiro, o `tsc` nem o `build` com a mudança.
- Não foi medido se a relação `cita` ou um campo de ID apontando para um cartão deve ser aceito. A proposta é que **não**: a relação é entre entradas do registro. Isso entra nos critérios (CA-6).

## 5. Implementação proposta (só com aprovação)

1. Escrever primeiro os testes dos critérios abaixo e vê-los falhar.
2. `tools/bcct/validador.ts`: acrescentar `'RSV'` a `APOIO` e ao comentário.
3. `bcct/esquemas/comum.schema.json`: acrescentar `|RSV` ao padrão `formaDeId`.
4. `tools/bcct/catalogo.ts`: incluir os IDs dos nomes `RSV-nnnn-*.yaml` da pasta dos cartões, sem falhar quando a pasta não existe (fixtures).
5. Atualizar os documentos e o cartão, rodar `npm run bcct:gerar`, `npm test`, `npx tsc --noEmit -p .` e `npm run build`.

O diff do experimento acompanha o pacote de entrega, como evidência. Ele não tem os testes e não deve ser aplicado sem os passos 1 e 5.

Para desfazer: reverter o commit. Não há migração de dados.

## 6. Critérios de aceitação

| Nº | Critério | Como conferir |
|---|---|---|
| CA-1 | Fonte com chave `RSV-0001` e `RSV-10000` é recusada | teste em `tests/bcct/esquemas.test.ts` |
| CA-2 | `CALLEN-1985` e `RSV-CAMPO-2020` continuam aceitas | mesmo teste (controle positivo) |
| CA-3 | O esquema e o validador têm a mesma lista de prefixos | teste que já existe |
| CA-4 | Citar um cartão existente em texto do registro ou em título de teste não gera erro nem aviso | teste com fixture e um cartão |
| CA-5 | Citar um cartão inexistente em título de teste gera `teste-id-inexistente`; em texto, o aviso | teste adversarial |
| CA-6 | Relação do registro apontando para um cartão é recusada | teste adversarial |
| CA-7 | Nenhuma entrada muda de validação, revisão ou autorização; o registro real compila sem erro novo | comparação dos diagnósticos antes e depois |
| CA-8 | `npm test`, `tsc` e `build` passam; nada da BCCT aparece em `dist/` | saída dos comandos |
| CA-9 | O cartão passa só a “Corrigida — aguardando reverificação”, com commit e testes | quadro regenerado |

## 7. Decisões pedidas

1. Qual opção: A, B, C ou D.
2. Se B: confirmar que o registro não pode ter **relação** apontando para um cartão (CA-6).

## 8. Implementação (2026-12-23)

**Decisão do Júlio:** opção B, com todos os critérios CA-1 a CA-9; os registros científicos não criam relações científicas apontando para cartões `RSV`.

**O que mudou** (commit `4423f9f`): `tools/bcct/validador.ts` (`RSV` em `APOIO`), `bcct/esquemas/comum.schema.json` (`formaDeId`), `tools/bcct/catalogo.ts` (nomes dos cartões) e `tools/bcct/compilador.ts`.

**Diferença em relação ao plano.** A §4.2 dizia que o `compilador.ts` não mudaria. Mudou em quatro linhas: a relação explícita com um cartão é recusada com o código `relacao-com-ressalva` e não entra no grafo. O esquema já a recusava, mas com uma mensagem genérica, e a aresta ainda entrava no grafo compilado. Os campos de ID continuam sem aceitar `RSV`, porque o prefixo **não** foi acrescentado aos padrões de ID (`idApoio`, `idEntrada`). Citação em texto livre continua permitida: não é relação.

| Nº | Resultado | Prova |
|---|---|---|
| CA-1 | Atendido | `tests/bcct/esquemas.test.ts`; falhava antes |
| CA-2 | Atendido | mesmo teste (controle positivo) |
| CA-3 | Atendido | teste que já existia |
| CA-4 | Atendido | `tests/bcct/prefixo-rsv.test.ts`; falha com a opção A, que foi aplicada antes da B para ver o efeito |
| CA-5 | Atendido | mesmo arquivo; o texto gera aviso, o título gera erro |
| CA-6 | Atendido | mesmo arquivo: relação explícita e campo de ID (`causa`). Acrescentando `RSV` aos IDs de entrada no esquema, o segundo teste falha |
| CA-7 | Atendido | diagnósticos, estados e arestas do registro real iguais antes e depois |
| CA-8 | Atendido | `npm test` (1.192 testes, 86 arquivos), `tsc` e `build`; nada da BCCT em `dist/` |
| CA-9 | Atendido | cartão “Corrigida — aguardando reverificação”, com commit e testes |

**Não é reverificação:** quem implementou também escreveu os testes.

## Histórico de revisões

| Versão | Data | Alteração |
|---|---|---|
| 1 | 2026-12-23 | Proposta escrita a pedido do Júlio, para a auditoria externa. Nada implementado |
| 2 | 2026-12-23 | Opção B aprovada e implementada: §8 nova e cabeçalho atualizado. Antes, a situação dizia “Proposta. Não implementada. Aguarda a auditoria externa do pacote e, depois, a decisão do Júlio” e o cartão “estado Aberta (não muda com esta proposta)” |
