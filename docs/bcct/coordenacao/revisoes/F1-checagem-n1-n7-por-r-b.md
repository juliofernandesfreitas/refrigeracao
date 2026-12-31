# Checagem das lacunas N1 a N7 · Contratos v0.2 (commit `981cdfb`)

| Campo | Valor |
|---|---|
| Tarefa | `F1-checagem-n1-n7.md` (F1-RB-3) |
| Frente revisora | R-B (Antigravity) |
| Ferramenta e modelo | Antigravity · modelo: não exposto pelo ambiente |
| Data | 2026-12-25 |
| PR conferido | PR #155 (`bcct/r-a-bancada`) |
| Commit exato conferido | `981cdfb85ef4da59d72a21ab6630db57ee666aee` (`981cdfb`, incorporado em `bcct/r-b-oraculos` por `git merge origin/bcct/r-a-bancada`, sem rebase nem `--force`) |
| Documentos lidos | `docs/bcct/coordenacao/contratos.md` (“Como as versões são guardadas” e “Estimativa, intervalo e limites da métrica”), `docs/bcct/coordenacao/revisoes/F1-resposta-r-a.md` (“Sete lacunas”), `tools/bcct/bancada/contratos.ts`, `tools/bcct/bancada/medidas.ts` e `tests/bcct/bancada/lacunas-n1-n7.test.ts` |
| Parecer | **Aceitar** (com 7 achados novos de casos de borda — A1 a A7 — propostos como ressalvas no quadro; nenhum impede o aceite da v0.2 nem a abertura da Fase 2) |

> **Nota sobre validação:** esta checagem é uma conferência técnica independente feita por outra ferramenta de IA. Concordância entre agentes de IA **não** é validação científica nem substitui revisão humana (BCCT-16 §4, §6.1 e §6.3).

---

## 1. Reexecução após o merge de `981cdfb`

1. Imediatamente após `git merge origin/bcct/r-a-bancada` (commit `981cdfb` confirmado), `npx vitest run tests/bcct/adversariais-r/contratos.test.ts` acusou erro exatamente nos **7 `it.fails` (N1 a N7)**, mantendo os 9 `it` de P1–P8 verdes — confirmando que as 7 lacunas reproduzidas na v0.2 anterior foram interceptadas.
2. Após promover N1–N7 a `it` (exigindo a regra específica de cada uma) e registrar os 7 novos casos de borda (A1–A7) como `it.fails`, a suíte completa terminou verde:

| Comando | Resultado |
|---|---|
| `npm test` | **108 arquivos passaram · 1617 passed \| 7 expected fail (1624)** |
| `npm run bcct` | **19 arquivos passaram · 509 passed \| 7 expected fail (516)** |
| `npx tsc --noEmit -p .` | **Passou sem erros** |

---

## 2. Situação das sete lacunas (N1 a N7)

| Lacuna | Situação | Motivo | Teste promovido |
|---|---|---|---|
| **N1** Resultado `superado` pulava lacre e vínculo | **Resolvida em parte** | `resultado()` agora executa `vinculo()` e `reserva()` também em `superado`, e documentos reais exigem `-v<versao>.yaml` (mantendo versões antigas imutáveis). **Casos de borda novos:** A1 (`superado` com `evidencia_de_calibracao` congelada cujo C2 teve fonte `substituida` quebra), A2 (`-v1.yaml` sem nome-base passa) e A3 (`superado` aceita `dominio_avaliado: null` com `dominio_pendencias`). | `N1` promovido a `it` (`lacre-ausente`, `hash-diferente`) |
| **N2** `rmse-diferenca-ar-evaporacao` perdia limite | **Resolvida em parte** | `rmse-diferenca-ar-evaporacao` e `rmse-variacao-da-pressao` agora mantêm limite $\ge 0$ (`metrica-fora-do-limite`). **Casos de borda novos:** A4 e A5 (limitação da heurística por regex no nome da métrica). | `N2` promovido a `it` (`metrica-fora-do-limite`) |
| **N3** `indice-brier` escapava do limite | **Resolvida em parte** | `LIMITES_DA_METRICA` reconhece a métrica em qualquer posição e recusa `indice-brier = 5.0`. **Casos de borda novos:** A4 e A5 (mesma heurística de `RE_DERIVADA`, incluindo `brier-multiclasse < 0`). | `N3` promovido a `it` (`metrica-fora-do-limite`) |
| **N4** Lacre `lacrado`/`aberto` com `acesso_aos_casos: []` | **Resolvida** | `lacre()` recusa `acesso_aos_casos` vazio em lacre não vazio com `acesso-nao-declarado` e mantém vazio no estado `vazio`. | `N4` promovido a `it` (`acesso-nao-declarado`) |
| **N5** Tolerância relativa em coluna `°C` no C2 | **Resolvida** | `oraculo()` recusa `forma === 'relativa'` quando `tentarUnidade(g.unidade)?.deslocamento` é diferente de zero (`tolerancia-invalida`), aceitando `absoluta` em `°C` e ambas em `K`. | `N5` promovido a `it` (`tolerancia-invalida`) |
| **N6** Incerteza em `Pa` com leitura em `kPa` no C4 | **Resolvida em parte** | `mesmaEscala` bloqueia `Pa` com `kPa` e `mA` com `A` (`unidade-da-incerteza`), aceitando `K` com `°C`. **Casos de borda novos:** A6 (erro de ponto flutuante em `g/cm3` vs `kg/L` e `kg/dm3` vs `g/cm3` por `u.fator === v.fator`) e A7 (`°C` em `unidade_da_leitura` recusado quando `grz: null`). | `N6` promovido a `it` (`unidade-da-incerteza`) |
| **N7** Regressão reservada acima de `l.quantidade` | **Resolvida** | `reserva()` limita `total_de_casos` a `l.quantidade` quando `versoes.oraculos` é vazio (`contagem`), mantendo o limite por oráculos citados nas demais classes. | `N7` promovido a `it` (`contagem`) |

---

## 3. Atualização dos achados B2, B5, B6, B7 e B9 (que estavam “em parte”)

| Achado | Situação anterior (`6d7729d`) | Situação atual (`981cdfb`) | Observação |
|---|---|---|---|
| **B2** Resultado sem vínculo com oráculo | Resolvido em parte | **Resolvido** | Vínculo e imutabilidade por versão (`-v<n>.yaml`) valem inclusive em `superado`. Casos de borda A1 e A3 vão como ressalvas. |
| **B5** Domínio em texto livre / C2 | Resolvido em parte | **Resolvido** | N5 fechada; tolerância relativa em `°C` recusada. |
| **B6** Só proporção com Wilson / limites | Resolvido em parte | **Resolvido** | N2 e N3 fechadas para os padrões da Fase 2; fragilidades de regex em nomes compostos (A4, A5) vão como ressalvas. |
| **B7** Metrologia em C4 | Resolvido em parte | **Resolvido** | N6 fechada para escalas distintas; ponto flutuante em unidades compostas (A6) e `°C` em `unidade_da_leitura` sem GRZ (A7) vão como ressalvas. |
| **B9** Lacre C7 do conjunto reservado | Resolvido em parte | **Resolvido** | N1, N4 e N7 fechadas; A2 e A3 vão como ressalvas. |

Com isso, os **11 achados originais (B1 a B11)** estão **resolvidos** para fins de congelamento da v0.2.

---

## 4. Achados novos na checagem de `981cdfb` (A1 a A7)

Todos os 7 casos abaixo foram reproduzidos diretamente contra `981cdfb` e versionados como `it.fails` em [`tests/bcct/adversariais-r/contratos.test.ts`](../../../../tests/bcct/adversariais-r/contratos.test.ts). **Nenhum deles impede o aceite da v0.2 nem a abertura da Fase 2; todos podem virar ressalvas no quadro.**

| ID | Tipo | Local | Reprodução | Impede o aceite? | Proposta para ressalva / versão futura |
|---|---|---|---|---|---|
| **A1** | Documento correto recusado | `contratos.ts:206` | C6 `superado` com `natureza_do_escore: 'probabilidade-calibrada'` aponta para `evidencia_de_calibracao` (C6 `congelado`, imutável) que aponta para C2 `congelado`. Quando a fonte do C2 muda para `situacao: 'substituida'`, `passou` só atua no primeiro nível e o C6 `superado` falha com `calibracao-sem-evidencia` (`oraculo-sem-vinculo`). | **Não — pode virar ressalva no quadro.** Só ocorre quando houver calibração empírica congelada e depois superada (etapas futuras, RSV-0046). | Propagar um contexto `tolerarFonteNaoVigente` recursivamente em `abrirContrato` quando a raiz for `superado`. |
| **A2** | Documento errado que passa | `contratos.ts:141` | `relativo(caminho).endsWith('-v1.yaml')` aceita `tools/bcct/oraculos/-v1.yaml` (sem nome-base antes de `-v1.yaml`), retornando `[]`. | **Não — pode virar ressalva no quadro.** Baixa gravidade; higiene de nomenclatura facilmente vista em revisão. | Exigir nome-base não vazio antes de `-v<versao>.yaml` (ex.: `/(?:^|\/)[a-z0-9][a-z0-9-]*-v${d.versao}\.yaml$/`). |
| **A3** | Documento errado que passa | `contratos.ts:183` | `dominio-pendente` só dispara em `d.situacao === 'congelado'`. Um C6 `superado` com `dominio_avaliado: null` e `dominio_pendencias` não vazio retorna `[]`, pulando toda comparação de domínio contra o oráculo (o mesmo ocorre para `fonte-a-confirmar` em `superado`). | **Não — pode virar ressalva no quadro.** Documentos `superado` não sustentam evidência vigente e decorrem de documentos já congelados. | Aplicar `dominio-pendente` e `fonte-a-confirmar` também quando `d.situacao === 'superado'`. |
| **A4** | Documento correto recusado | `medidas.ts:177` | `RE_DERIVADA` exige a palavra de conta colada imediatamente antes da métrica ou no fim do nome. Contas derivadas legítimas com complemento ou outra preposição — `brier-reducao-por-falha` (`-0.2`), `rmse-reducao-relativa`, `ece-variacao-relativa`, `soma-dos-brier`, `ganho-em-rmse`, `diferenca-entre-mae`, `delta-do-indice-brier` — são recusadas por `metrica-fora-do-limite`. | **Não — pode virar ressalva no quadro.** Nomes padrão da Fase 2 passam; fragilidade inerente a inferir conta por regex em texto livre. | Em vez de expandir regex indefinidamente, considerar campo explícito opcional (ex.: `derivada` ou `limites`) numa versão futura caso surjam métricas derivadas compostas. |
| **A5** | Documento errado que passa | `medidas.ts:177` | Por causa de `-(?:${CONTAS})$`, qualquer métrica não negativa cuja grandeza medida termine numa palavra de `CONTAS` — ex.: `rmse-razao` (`-5`), `mae-diferenca`, `rmse-delta`, `mae-ganho` — perde o limite $\ge 0$ e retorna `[]`. Além disso, `brier-multiclasse` perde o limite inferior $\ge 0$ e aceita valores negativos. | **Não — pode virar ressalva no quadro.** Evitável na Fase 2 nomeando a grandeza por extenso (`rmse-razao-de-compressao`); resolvível junto com A4. | Resolver em conjunto com A4 (campo explícito ou limite inferior `[0, 2]` específico para `brier-multiclasse`). |
| **A6** | Documento correto recusado | `medidas.ts:41` | `mesmaEscala` usa igualdade estrita `u.fator === v.fator` em IEEE 754. Em unidades compostas equivalentes, `g/cm3` produz `fator = 999.9999999999999`, `kg/dm3` produz `999.9999999999998` e `kg/L` produz `1000` (`diff = 1,14e-13`). Assim, C4 combinada com `unidade: 'g/cm3'` e `unidade_da_leitura: 'kg/L'` falha com `unidade-da-incerteza`. | **Não — pode virar ressalva no quadro.** `GRZ-0005` só aceita `kg/m3` e `g/cm3` hoje, e em `grz: null` basta usar a mesma escrita nos dois campos na Fase 2. | Trocar `u.fator === v.fator` por comparação com tolerância relativa (ex.: `Math.abs(u.fator - v.fator) <= 1e-12 * Math.max(u.fator, v.fator)`). |
| **A7** | Documento correto recusado | `medidas.ts:51` | Quando `grz === null` (ex.: temperatura de bulbo úmido, pendente de GRZ), `problemaDaUnidade` aplica `RE_ESCRITA_RECUSADA` mesmo com `variacao === false`, recusando `unidade: 'K'` com `unidade_da_leitura: '°C'` por `unidade-da-incerteza` (enquanto com `GRZ-0002`, `K` + `°C` passa). | **Não — pode virar ressalva no quadro.** `GRZ-0002` já atende temperatura termodinâmica, e congelar eixos sem GRZ já depende da criação das GRZ pendentes. | Quando `m.grz === null` e `variacao === false`, permitir `°C` em leituras (mantendo a recusa de `°C` quando `variacao === true`, e de `%`/`°F` sempre). |

---

## 5. Parecer

**Parecer: `aceitar`**

As sete lacunas N1 a N7 foram corrigidas no commit `981cdfb` e todos os 11 achados da revisão inicial (B1 a B11) estão encerrados para o congelamento da versão 0.2. Os sete novos casos de borda achados nesta checagem (A1 a A7) são bem delimitados, estão documentados como `it.fails` e **podem virar ressalvas no quadro** sem impedir o aceite dos contratos v0.2 pelo Júlio nem a abertura da Fase 2.
