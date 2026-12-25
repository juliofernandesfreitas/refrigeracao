# Fase 2 · Conferência dos contratos 0.3, RSV-0087 e GRZ-0013 a GRZ-0015

| Campo | Valor |
|---|---|
| Tarefa | `F2-rb-1-conferencia-e-fontes.md` (Parte 1) |
| Frente revisora | R-B (Antigravity) |
| Ferramenta e modelo | Antigravity · modelo: não exposto pelo ambiente |
| Data | 2026-12-25 |
| PR conferido | PR #160 (`bcct/r-a-bancada`, commits `71e4bc2` e `2ad5e96`) |
| Commit exato conferido | `2ad5e96604b9ff78e338fd9e01dd7a619423119c` (`2ad5e96`, incorporado em `bcct/r-b-oraculos` sem rebase nem `--force`) |
| Documentos lidos | `docs/bcct/coordenacao/revisoes/F2-casos-de-borda-r-a.md`, `docs/bcct/coordenacao/contratos.md` (v0.3), `tools/bcct/bancada/contratos.ts`, `tools/bcct/bancada/medidas.ts`, `tools/bcct/bancada/contratos/resultado.schema.json`, `tools/bcct/medicao.mjs`, `bcct/grandezas/GRZ-0013` a `GRZ-0015` |
| Parecer sobre a 0.3 | **Aceitar** (com os casos de borda V1–V6 propostos como ressalvas no quadro; nenhum impede o aceite da 0.3 nem o merge do PR #160) |

> **Nota sobre validação:** esta conferência é revisão técnica entre agentes de IA. Concordância entre IAs **não** é validação científica nem substitui revisão humana (BCCT-16 §4, §6.1 e §6.3).

---

## 1. Reexecução dos testes no commit `2ad5e96`

### Antes da atualização de `tests/bcct/adversariais-r/contratos.test.ts`

- `npm test`: **3 arquivos falharam | 108 passaram (111); 8 testes falharam | 1642 passaram | 3 expected fail (1653)**.
  - Exatamente as **8 falhas previstas**:
    - 6 em `tests/bcct/adversariais-r/contratos.test.ts` (A2, A3, A6 e A7 passaram inesperadamente por serem `it.fails`; N2 e N3 falharam por não declararem `familia_da_metrica`, campo novo da v0.3);
    - 2 da integração (`tests/bcct/compilador.test.ts` com contagem fixa de GRZ 8 → 11 e `tests/bcct/observatorio.test.ts` aguardando `npm run bcct:gerar`).

### Depois da atualização de `tests/bcct/adversariais-r/contratos.test.ts`

| Comando | Resultado |
|---|---|
| `npx vitest run tests/bcct/adversariais-r/contratos.test.ts` | **1 arquivo passou · 23 passed \| 7 expected fail (30)** (0 falhas) |
| `npx tsc --noEmit -p .` | **Passou sem erros** |
| `npm run bcct` | **20 arquivos passaram \| 2 falharam (22) · 543 passed \| 2 failed \| 7 expected fail (552)** |

**Falhas que restam na branch (2, ambas de escopo exclusivo da integração — nenhum teste foi pulado ou apagado):**
1. `tests/bcct/compilador.test.ts` (`compila sem erro, com as entradas reais esperadas por tipo`): contagem fixa de GRZ (8 → 11 com `GRZ-0013` a `GRZ-0015` vindas do commit `2ad5e96`).
2. `tests/bcct/observatorio.test.ts` (`cada relatório no repositório é igual ao que o gerador produz hoje`): os relatórios do Observatório precisam ser regenerados com `npm run bcct:gerar` na integração (BCCT-16 §5.3 e §5.4).

---

## 2. Situação de A1 a A7 e RSV-0087 na v0.3

| Caso | Ressalva | Situação | Motivo |
|---|---|---|---|
| **A1** Fonte substituída no 2.º nível | RSV-0083 | **Resolvido** | `x.passado = superado || citadoPorSuperado` propaga em `abrirContrato()` para qualquer profundidade; `proposto`/`congelado` continuam recusando fonte substituída. Promovido a `it`. |
| **A2** Arquivo `-v1.yaml` sem nome-base | RSV-0084 | **Resolvido** | `/(?:^|\/)[a-z0-9][^/]*-v${d.versao}\.yaml$/i` recusa `-v1.yaml`, `--v1.yaml` e `.-v1.yaml`. Promovido a `it`. |
| **A3** `superado` com pendências | RSV-0083 | **Resolvido** | `x.firme = superado || d.situacao === 'congelado'` aplica exigências de congelado (domínio, fontes, direitos e evidência contrária) também a `superado`. Promovido a `it`. |
| **A4** e **A5** Limites da métrica pelo nome | RSV-0085 | **Resolvidos em parte** | A substituição de regex por `familia_da_metrica` + `transformacao` é a arquitetura certa e resolve A4 e A5 originais (promovidos a `it`). Novos casos de borda na tabela/cheque de tipo: **V1, V2, V3, V4 e V6** (abaixo). |
| **A6** `g/cm3` com `kg/L` em `mesmaEscala` | RSV-0086 | **Resolvido** | Comparação com tolerância relativa `1e-12 * u.fator` aceita unidades compostas equivalentes e continua recusando escalas diferentes (`Pa`/`kPa`, `m3/h`/`m3/s`). Promovido a `it`. |
| **A7** `°C` em leitura sem GRZ | RSV-0086 | **Resolvido em parte** | Aceita `temperatura de bulbo úmido` em `°C` (promovido a `it`) e recusa `°C` na incerteza e em `diferença/queda/aumento/variação`. Novos casos de borda em `ehValorDeTemperatura`: **V5a e V5b** (abaixo). |
| **RSV-0087** `it.fails` no Observatório | RSV-0087 | **Resolvido** | `tools/bcct/medicao.mjs` separa `expected fail` de `passed`, falha se surgir rótulo desconhecido ou soma divergente, e `resumoMarkdown` exibe a nota das falhas esperadas. |

---

## 3. Conferência direta das páginas da brochura do SI (`GRZ-0013` a `GRZ-0015`)

O PDF oficial em inglês da 9.ª edição da Brochura do SI (`SI-Brochure-9-EN.pdf`) foi baixado diretamente de `https://www.bipm.org/en/publications/si-brochure` em 2026-12-25.

- **SHA-256 conferido:** `5442eea2c680caf77a9d96879205a97f57c7c270b98a0bd0126c18fefe47e02c` — **idêntico** ao `hash_original` registrado em `bcct/fontes/BIPM-SI-2019.yaml`.

| Grandeza | Citação em `bcct/grandezas/` | Conferência página por página no PDF aberto | Situação |
|---|---|---|---|
| **GRZ-0013** Diferença de temperatura (`K`) | p. 129 (diferença ou intervalo em K ou °C com mesmo valor numérico) e §2.3.4, p. 136 (cuidado temperatura × diferença) | **p. 129** (PDF p. 19): confirma literalmente que diferença/intervalo de temperatura pode ser expresso em K ou °C com mesmo valor numérico. **p. 136** (PDF p. 26, §2.3.4): confirma o alerta explícito de que $1\,\text{K} = 1\,^\circ\text{C}$ para diferença, enquanto temperatura absoluta exige 273,15 K, e que °C só é coerente para diferenças. (Nota (f) da Tabela 4, p. 134, reforça o mesmo.) Convenção do repositório de restringir GRZ-0013 a `K` está justificada na nota. | **Conferida e aprovada** |
| **GRZ-0014** Corrente elétrica (`A`, `mA`) | Tabela 2, p. 126; definição do ampere, p. 128 | **p. 126** (PDF p. 16, Tabela 2): confirma `electric current`, símbolos `I, i`, unidade `ampere`, símbolo `A`. **p. 128** (PDF p. 18): confirma definição oficial do ampere via carga elementar $e = 1{,}602\,176\,634 \times 10^{-19}\,\text{C}$. | **Conferida e aprovada** |
| **GRZ-0015** Tensão elétrica (`V`, `mV`) | Tabela 4, p. 133 (`V = kg m² s⁻³ A⁻¹`); nota (e), p. 134 (`voltage` e `tension`) | **p. 133** (PDF p. 23, Tabela 4): confirma `electric potential difference (e)`, `volt`, `V`, `kg m^2 s^-3 A^-1`, `W/A`. **p. 134** (PDF p. 24, nota (e)): confirma literalmente que é chamada de *“voltage”* em muitos países e *“electric tension”* ou *“tension”* em alguns países. Dimensão (`M L² T⁻³ I⁻¹`) correta. | **Conferida e aprovada** |

---

## 4. Achados novos na conferência da v0.3 (V1 a V6)

Todos reproduzidos em [`tests/bcct/adversariais-r/contratos.test.ts`](../../../../tests/bcct/adversariais-r/contratos.test.ts) como `it.fails`. **Nenhum impede o aceite da v0.3 nem o merge do PR #160; todos podem virar ressalvas no quadro.**

| ID | Tipo | Local | Reprodução | Impede o aceite? | Proposta (ressalva / versão futura) |
|---|---|---|---|---|---|
| **V1** | Documento correto recusado | `medidas.ts:189–191` | `metrica: 'brier-por-falha-multiclasse'` com `familia_da_metrica: 'brier-multiclasse'` é recusado por `metrica-incoerente` porque `familiasNoNome` só casa o literal contíguo `brier-multiclasse` e devolve `['brier']`. | **Não — pode virar ressalva.** Basta escrever `brier-multiclasse-por-falha` na v0.3. | Quando o nome contiver `brier` e `multiclasse` (mesmo separados), incluir `brier-multiclasse` em `familiasNoNome`. |
| **V2** | Documento errado que passa | `contratos.ts:466` | `tipo_de_metrica: 'proporcao'` com `familia_da_metrica: 'rmse'` (`metrica: 'rmse-de-acerto'`, `numerador: 8`, `denominador: 10`) retorna `[]`. | **Não — pode virar ressalva.** | Exigir `familia_da_metrica === 'outra'` em `proporcao` e recusar famílias contínuas (`rmse`, `mse`, `mae`) fora de `continua`. |
| **V3** | Documento errado que passa | `contratos.ts:466, 469` | `tipo_de_metrica: 'calibracao'` com `familia_da_metrica: 'rmse'` (`valor: 5.0`) retorna `[]`. Além disso, `evidencia_de_calibracao` não exige `transformacao === 'nenhuma'` nem `FAMILIAS_DE_CALIBRACAO`. | **Não — pode virar ressalva.** | Restringir `tipo_de_metrica: 'calibracao'` a `FAMILIAS_DE_CALIBRACAO` ou `outra`, e exigir `transformacao === 'nenhuma'` em `evidencia_de_calibracao`. |
| **V4** | Documento errado que passa | `medidas.ts:181` | `limitesDaMetrica('brier', 'logaritmo')` retorna `(-∞, +∞)` e aceita `valor: +5.0`, embora $a \in [0, 1] \implies \ln(a) \le 0$ (e para `brier-multiclasse`, $\ln(a) \le \ln 2$). | **Não — pode virar ressalva.** | Quando `transformacao === 'logaritmo'` e `Number.isFinite(max)`, fixar `max: Math.log(max)`. |
| **V5a / V5b** | Dois lados em `ehValorDeTemperatura` | `medidas.ts:47` | **V5a (errado passa):** `"intervalo de temperatura"`, `"desvio de temperatura"`, `"erro de temperatura"`, `"amplitude de temperatura"` e `"superaquecimento (temperatura...)"` sem GRZ aceitam `°C` em `unidade_da_leitura` (`[]`). **V5b (correto recusado):** `"temperatura de descarga com aumento de carga"`, `"temperatura apos queda de pressao"` e `"ponto de orvalho"` sem GRZ têm `°C` recusado (`unidade-da-incerteza`). | **Não — pode virar ressalva.** Limitação inerente a inferir espécie semântica pelo nome quando `grz === null`; com `GRZ-0002` e `GRZ-0013` o problema não existe. | Ampliar lista de exclusão (`intervalo`, `desvio`, `erro`, `amplitude`, `superaquecimento`, `subresfriamento`) ou usar campo booleano explícito quando `grz === null`, enquanto se completam as GRZ (RSV-0080). |
| **V6** | Documento errado que passa | `contratos.ts:518` | `tipo_de_metrica: 'continua'`, `familia_da_metrica: 'rmse'`, `transformacao: 'reducao-relativa'` (adimensional) aceita `grz: 'GRZ-0001'`, `unidade: 'kPa'` (`[]`). | **Não — pode virar ressalva.** | Quando `transformacao` for `'razao'`, `'reducao-relativa'` ou `'logaritmo'`, exigir `unidade === '1'` e `grz === null`. |

---

## 5. Parecer sobre a versão 0.3

**Parecer: `Aceitar`**

A versão 0.3 corrige adequadamente os casos de borda A1 a A7 (com a adoção limpa de `familia_da_metrica` + `transformacao` no C6), corrige a contagem de `it.fails` no Observatório (RSV-0087) e traz **GRZ-0013, GRZ-0014 e GRZ-0015** conferidas página por página na Brochura do SI (`5442eea2...`). Os seis casos de borda novos (**V1 a V6**) são bem delimitados, ficam registrados como `it.fails` e podem virar ressalvas no quadro sem impedir o aceite da 0.3 nem o merge do PR #160.
