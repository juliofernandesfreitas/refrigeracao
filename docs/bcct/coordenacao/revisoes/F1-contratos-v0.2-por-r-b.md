# Segunda revisão cruzada F1 · Contratos entre as frentes (v0.2)

| Campo | Valor |
|---|---|
| Tarefa | `F1-segunda-revisao-dos-contratos.md` (F1-RB-2) |
| Frente revisora | R-B (Antigravity) |
| Ferramenta e modelo | Antigravity · modelo: não exposto pelo ambiente |
| Data | 2026-12-25 |
| PR revisado | PR #155 (`bcct/r-a-bancada`) |
| Commit exato revisado | `6d7729d` (`6d7729d` incorporado em `bcct/r-b-oraculos` via `git merge origin/bcct/r-a-bancada`, sem rebase nem `--force`) |
| Documentos conferidos | `docs/bcct/coordenacao/contratos.md` (v0.2), `docs/bcct/coordenacao/revisoes/F1-resposta-r-a.md`, `tools/bcct/bancada/contratos.ts`, `tools/bcct/bancada/medidas.ts`, esquemas C2–C7 e `comum.schema.json` |
| Parecer | **Aceitar com ajustes** |

> **Nota sobre validação:** esta revisão é conferência técnica entre agentes de IA. Concordância entre IAs **não** é validação científica nem substitui revisão humana (BCCT-16 §4, §6.1 e §6.3).

---

## 1. Reexecução após o merge de `6d7729d`

1. Logo após `git merge origin/bcct/r-a-bancada` (confirmado commit `6d7729d`), a execução de `npx vitest run tests/bcct/adversariais-r/contratos.test.ts` acusou exatamente **8 dos 9 `it.fails`** (P1–P5, P6b, P7 e P8), mantendo apenas P6a como falha esperada — exatamente como previsto pela R-A.
2. Após a promoção de P1–P8 (com P6a ajustado) para `it` no formato 0.2 e inclusão dos 7 novos probes adversariais (N1–N7) como `it.fails`, a suíte completa terminou verde:

| Comando | Resultado |
|---|---|
| `npm test` | **107 arquivos passaram · 1579 passed \| 7 expected fail (1586)** |
| `npm run bcct` | **18 arquivos passaram · 471 passed \| 7 expected fail (478)** |
| `npx tsc --noEmit -p .` | **Passou sem erros** |

---

## 2. Situação dos 11 achados da primeira revisão (B1–B11)

| Achado | Situação na v0.2 | Motivo |
|---|---|---|
| **B1** Saída igual ao script | **Resolvido** | `saida-igual-ao-script` bloqueia mesmo caminho e mesmo hash (cópia renomeada). Probe P1 promovido a `it`. |
| **B2** Resultado sem vínculo com oráculo | **Resolvido em parte** | Vínculo completo com manifesto C2, dois hashes, congelamento, independência, domínio e categorias em documentos `proposto`/`congelado`. **Ressalva (N1):** quando `situacao === 'superado'`, `contratos.ts:442` pula todo `vinculo()` e `reserva()`. |
| **B3** CoolProp no script; autoria e modelo | **Resolvido** | Script lido para `CoolProp` (máx. `implementacao`) e `REFPROP` (máx. `dados`); `autor.modelo` obrigatório para IA (aceita `não exposto pelo ambiente`, recusa palpite); `DONOS` enforçado em documentos reais. |
| **B4** Duas classes e experimento simulado | **Resolvido** | Seis classes alinhadas ao BCCT-12 §7.9, bloqueio de `empirico-com-simulado`, `solucao-analitica` só com `matematica`, `regressao` sem oráculo. Probe P7 promovido a `it`. |
| **B5** Domínio em texto livre | **Resolvido em parte** | Domínio estruturado reutilizado de `comum.schema.json`, saída do C2 conferida ponto a ponto e comparação exata com `dominios.ts` (incluindo categorias e exclusões). **Ressalva (N5):** coluna de resposta em escala deslocada (`°C`) ainda aceita `tolerancia.forma: 'relativa'`. |
| **B6** Só proporção com Wilson | **Resolvido em parte** | Suporte a `proporcao`, `continua` e `calibracao`, guarda de `heuristica-nao-e-probabilidade`, `probabilidade-em-avaliacao`, `grade-deterministica`, `dependencia_entre_casos`, `estimativa_fora_justificativa` e limites de métricas. **Ressalvas (N2 e N3):** `RE_DERIVADA` desarma limite de `rmse-diferenca-ar-evaporacao` e prefixos como `indice-brier` escapam de `LIMITES_DA_METRICA`. |
| **B7** Metrologia em C4 | **Resolvido em parte** | Modelos constante/relativo/combinado, `t-student` e `em-u`, Tipo A com graus finitos, conferência de `k` e `abrangencia`, correlação por `referencia_de_calibracao`, unidades via `grz`. Concordamos com as ponderações da R-A em **P5** (retangular expandida com $k \le \sqrt{3}$) e **P6a** (farad/coulomb testados em grandeza compatível, não em pressão). **Ressalva (N6):** passagem de unidades no modelo `combinada` aceita `unidade: 'Pa'` com `unidade_da_leitura: 'kPa'` (fator $10^3$ diferente). |
| **B8** Lacunas em C3 | **Resolvido** | `sem-mudanca-incoerente` exige magnitude nula, zero ou dentro de tolerância com fonte; `magnitude` em ponto ou faixa; `substitui` em todos os contratos. Probe P3 promovido a `it`. |
| **B9** Lacre C7 do conjunto reservado | **Resolvido em parte** | C7 bem estruturado (transições `vazio`→`lacrado`→`aberto`, abertura exclusiva por autor humano `julio`, oráculos lacrados com grau e contagem, sem sal nem hash sem sal). **Ressalvas (N1, N4 e N7):** `acesso_aos_casos: []` aceito em lacre `lacrado`/`aberto`; `regressao` reservada não limita `total_de_casos <= l.quantidade`; C6 `superado` pula `reserva()`. |
| **B10** Rastreabilidade de fontes | **Resolvido** | `RE_PENDENCIA` cobre `a-confirmar`, `pendente`, `TBD`, `p. ?` sem falso positivo em títulos; acesso direto exigido em congelado; fonte não vigente exige nota; `direitos` exigido em `dado-publicado`. Probe P2 promovido a `it`. |
| **B11** Travas de escopo (BCCT-16 §9) | **Resolvido** | Indicadores declarados no documento, condições ampliadas com `extras`, frentes extensíveis com `DONOS`, unidades abertas com `grz` ou `grz_justificativa`. |

---

## 3. Novos achados na v0.2 (reproduzidos em `tests/bcct/adversariais-r/contratos.test.ts` como `it.fails`)

| ID | Gravidade | Contrato | Local no código | Reprodução e impacto | Proposta objetiva |
|---|---|---|---|---|---|
| **N1** | **Alta** | C6 / C7 | `contratos.ts:442–445` | `if (d.situacao !== 'superado')` pula completamente `vinculo()` e `reserva()`. Um C6 `superado` com `conjunto: 'reservado'`, `lacre: null` e `sha256_manifesto` inválido retorna `[]`. | Executar `reserva()` sempre (lacre e `autor-viu-o-reservado` não expiram com superação) e manter em `vinculo()` a checagem de existência, hashes, independência e domínio mesmo em `superado` (dispensando apenas `c2.situacao === 'congelado'` se o oráculo também foi superado). |
| **N2** | **Média** | C6 | `medidas.ts:166` | `RE_DERIVADA` contém `-diferenca-` e `-variacao-` em qualquer posição. A métrica `rmse-diferenca-ar-evaporacao` (nome literal de indicador da C3!) perde o limite $\ge 0$ e aceita `valor: -5` (`[]`). | Restringir marcadores de derivada a sufixos/posições específicas de comparação de métrica (ex.: `brier-skill`, `rmse-ganho`, `mae-reducao`) ou separar explicitamente o modificador da grandeza medida, para que indicadores como `diferenca-ar-evaporacao` não desativem os limites matemáticos. |
| **N3** | **Média** | C6 | `medidas.ts:161–164` vs `contratos.ts:422` | `RE_CALIBRACAO` aceita `brier`/`ece` após hífen (`indice-brier`), mas `LIMITES_DA_METRICA` ancora em `^`. Assim, `indice-brier` com `valor: 5.0` é aceito (`[]`). | Alinhar o casamento de `LIMITES_DA_METRICA` com `RE_CALIBRACAO` (`(?:^|-)(?:brier|ece)(?:-|$)` etc.), mantendo a exceção para derivadas. |
| **N4** | **Média** | C7 | `contratos.ts:564` | Lacre em estado `lacrado` (ou `aberto`) com `acesso_aos_casos: []` retorna `[]`. Como esse campo alimenta `autor-viu-o-reservado`, aceitar lista vazia em lacre não vazio permite omitir quem montou/lacrou os casos. | Exigir `acesso_aos_casos.length >= 1` quando `estado !== 'vazio'` (no mínimo quem montou ou guarda os casos). |
| **N5** | **Média** | C2 | `contratos.ts:243–249` | Coluna de resposta em escala deslocada (`GRZ-0002`, `unidade: '°C'`) com `tolerancia: { forma: 'relativa', valor: '0.01' }` retorna `[]`. Tolerância relativa em °C não é fisicamente invariante (1 % de 0 °C = 0 K; 1 % de 20 °C $\ne$ 1 % de 293,15 K). | Recusar `tolerancia.forma === 'relativa'` quando a unidade da coluna tiver `deslocamento !== 0` (`tolerancia-invalida`). |
| **N6** | **Alta** | C4 | `contratos.ts:349–350, 408–410` | Entrada `combinada` com `unidade: 'Pa'` e `unidade_da_leitura: 'kPa'` (fator $10^3$ diferente), `absoluto: '10'` e `relativo_a_leitura: '0.01'`, retorna `[]`. Na propagação $u = u_{\text{abs}} + u_{\text{rel}}|x|$, somar $u_{\text{abs}}$ em Pa com $u_{\text{rel}}|x|$ em kPa gera erro silencioso de $10^3\times$. | Quando `unidade_da_leitura` diferir de `unidade`, exigir que tenham o mesmo fator de escala em SI (admitindo apenas deslocamento, como `K` e `°C`, onde a razão de escala é 1) ou exigir declaração explícita da conversão. |
| **N7** | **Média** | C6 / C7 | `contratos.ts:498–500` | Em `classe: 'regressao'` sobre `conjunto: 'reservado'`, `versoes.oraculos` é `[]`, então `citados.length === 0` e `total_de_casos: 9999` (acima de `l.quantidade`) retorna `[]`. | Quando `d.classe === 'regressao'` em conjunto reservado, exigir `d.total_de_casos <= l.quantidade` (e manter `d.total_de_casos <= casos` para os demais). |

*(Nota: testamos também `abrangencia('t-student', 1.96, 1e6)` em `medidas.ts:204–205` — retornou `0.9502`, dentro da folga de `0.01`, sem falha prática.)*

---

## 4. Conferência das fontes citadas em `contratos.md`

- **Conferidos no registro existente (`bcct/fontes/JCGM-100-2008.yaml`):** 4.3.7 (distribuição retangular, eqs. 6 e 7, p. 13), 5.1.2 (eq. 10, p. 19), 5.1.3 (eqs. 11a–11b, p. 19) e 5.2.2 (eq. 13, p. 21).
- **Locais citados em `contratos.md` (v0.2) não abertos pela R-B nesta sessão — permanecem “a confirmar na fonte primária” pela R-B (antes de atualizar `bcct/fontes/JCGM-100-2008.yaml` na Fase 2):**
  - JCGM 100:2008: 4.2.6 (p. 11), 4.3.3–4.3.4 (p. 12), 4.3.7 exemplo 2 (p. 13), 4.3.9 eq. (9b) (p. 14), 5.2.4 (p. 22), 6.3.3 (p. 24), G.1.3 nota (p. 70), G.4.1–G.4.2 eq. (G.2b) (pp. 73–74) e H.1.3.4 (p. 82).
- **Wilson (1927):** continua **a confirmar na fonte primária** (não aberto por nenhuma frente).

---

## 5. Opinião da R-B sobre as 4 decisões para o Júlio (`F1-resposta-r-a.md`)

1. **Documento com domínio sem GRZ pode ser proposto, mas não congelado:** **De acordo.** Protege a identidade semântica antes do congelamento sem travar rascunhos. Convém priorizar a criação das GRZ pendentes antes da Fase 3.
2. **C7 vazio/lacrado gravado pelo Júlio ou integração; aberto só pela frente `julio` (humano):** **De acordo.** Garante que a abertura do conjunto reservado é ato exclusivamente humano.
3. **Fonte não vigente aceita em documento congelado com nota explicativa:** **De acordo.** Alinhado à diretriz 5 do `CLAUDE.md` (*“a fonte mais recente não é automaticamente a melhor”*).
4. **Resultado e oráculo declaram os mesmos eixos e categorias:** **De acordo com ressalva operacional.** A regra fecha uma brecha real de omissão silenciosa. Como ressalva para o Júlio avaliar: se na Fase 2 houver oráculos puramente matemáticos válidos para qualquer fluido, listar manualmente cada fluido exigiria versionar o oráculo congelado a cada fluido novo; se isso ocorrer, pode-se admitir futuramente um marcador explícito de universalidade (com justificativa) em vez de relaxar a regra.

---

## 6. Parecer

**Parecer: `aceitar com ajustes`**

A versão 0.2 representa um avanço sólido e respondeu integralmente aos 11 achados da primeira revisão (7 resolvidos e 4 resolvidos em parte), além de incorporar a correção das 6 brechas da sessão integradora. As 7 lacunas novas (**N1–N7**, destacando-se **N1** e **N6** como de gravidade alta) são ajustes localizados em `tools/bcct/bancada/contratos.ts` e `medidas.ts` que não alteram a estrutura dos contratos, mas convém corrigi-las antes do aceite final dos contratos e da abertura da Fase 2.
