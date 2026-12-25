# Parte 2 (F2-RB-1) · Fontes primárias para RSV-0080 e RSV-0081

- **Frente:** R-B (Antigravity)
- **Ferramenta / modelo:** Antigravity / não exposto pelo ambiente
- **Data da conferência:** 2026-12-25
- **Branch:** `bcct/r-b-oraculos`
- **Tarefa:** `docs/bcct/coordenacao/tarefas/F2-rb-1-conferencia-e-fontes.md` (Parte 2)
- **Correção de 2026-12-25, por Claude Code** (frente R-A e integração, por ordem do Júlio, porque o Antigravity ficou indisponível): §2.3 (eqs. 20 a 22) e §3 (Wilson). O texto anterior está citado na §4. Não é revisão independente: quem corrigiu a §3 escreveu a função comparada.
- **Escopo e limites:** apenas fontes abertas diretamente foram registradas em `bcct/fontes/`. Nenhum arquivo `GRZ-*.yaml` foi criado por R-B; abaixo seguem definição, unidade SI, dimensão, fonte e páginas conferidas para que a frente R-A crie as entradas de grandeza. Normas fechadas não abertas diretamente permanecem marcadas como **a confirmar**, sem número de página nem valor inventado.

---

## 1. Fontes abertas diretamente e registradas em `bcct/fontes/`

Foram adicionados **10 arquivos** em `bcct/fontes/` (somando-se às fontes já registradas `BIPM-SI-2019` e `NIST-IR-7350-2006`, também reabertas nesta frente):

| Chave em `bcct/fontes/` | Edição / publicação | SHA-256 conferido | Uso principal |
|---|---|---|---|
| `WILSON-1927` | JASA, Vol. 22, No. 158 (jun. 1927), pp. 209–212 | `c2fc82b5c7c3fca821d8451dcaae82a047310b32b5bcfb2a4268362a1a438735` | Intervalo de Wilson (RSV-0081) |
| `WMO-NO8-V1-2024` | WMO-No. 8, Vol. I, edição 2024 (ISBN 978-92-63-10008-5) | `b2b1bb995824bbc879849965c96d09f64b8a99cf08bc318754c928fcfcef1031` | Umidade relativa, umidade absoluta, razão de mistura (RSV-0080) |
| `OIML-D2-2007` | OIML D 2, Consolidated Edition 2007 (E) | `0a570fe5a4745ba9008a1f1b0e871fb777d37c46b5de850fd5a4cd88d9c2ecfb` | Vazão mássica, potência/fluxo de calor, pressão (RSV-0080) |
| `OIML-R109-1993` | OIML R 109, Edition 1993 (E) | `dd8c1b3af92cf325cb7ff1852c757863e2f3dc3f8cef634e6b1c5a195f599d60` | Pressão manométrica e pressão ambiente (RSV-0080) |
| `EURAMET-CG17-2022` | EURAMET Calibration Guide No. 17, v4.1 (09/2022) | `a8c9c6d561f1ef365c5da2ade1b484bf60ae09034e0ca6e844e881364400e457` | Pressão manométrica (±), pressão diferencial e pressão de linha (RSV-0080) |
| `BIPM-CCM-WGPV-2023` | BIPM CCM WG Pressure and Vacuum, 2023-05-16 | `7d8c1e10cd96074dc50894398960e9ae399e14bd1e01d1990ffc704180851dd5` | Relação entre pressão diferencial, manométrica e absoluta (RSV-0080) |
| `MARTINSONS-ET-AL-2013` | CIE x038:2013, OP41, pp. 290–299 (CSTB / NIST) | `8d3af1f7bc093a8f23dc32d9b92d982799da17add98e6e5ef381e53fea583786` | Potência elétrica ativa em CA (RSV-0080) |
| `NIST-NSRDS-49-2016` | NIST NSRDS 49, CYCLE_D v5.1 User's Guide (jun. 2016) | `3972c46063c4a17f6eef3d0ce7f8e94cefff8df1cb852f3a66f6af309dcec68c` | Capacidade frigorífica e COP em resfriamento/aquecimento (RSV-0080) |
| `BROWN-DOMANSKI-2014` | *Applied Thermal Engineering*, Vol. 64 (2014), pp. 252–262 | `3cd1bc4e330ea3560927cc639e09804b87d3a248da7a31cc82e56eb79fe98b4e` | COP termodinâmico e fronteira de sistema (RSV-0080) |
| `AHRI-210-240-2008` | ANSI/AHRI 210/240-2008 com Adendos 1 e 2 (ANSI dez. 2012) | `15942109e65f6f96a0fe6a2d9c5923e95de8ad95ae8edf207d3dad246f38d60a` | Convenção EUA de COP (aquecimento) vs EER (resfriamento) (RSV-0080) |

---

## 2. Proposta de definições, unidades e páginas para R-A criar as GRZ (RSV-0080)

### 2.1 Pressão manométrica (`p_g` ou `p_e`)
- **Definição proposta:** diferença entre a pressão absoluta de um fluido e a pressão atmosférica (ou pressão ambiente) local no instante e local da medição; é caso particular da pressão diferencial em que a pressão de linha de referência é a pressão atmosférica, admitindo sinal positivo (acima da pressão ambiente) ou negativo (vácuo relativo).
- **Unidade SI coerente:** pascal (`Pa` = `N/m²` = `kg m⁻¹ s⁻²`), dimensão `M¹ L⁻¹ T⁻²`.
- **Fontes abertas e páginas conferidas:**
  - `BIPM-CCM-WGPV-2023`, p. 2 (classifica pressão absoluta, manométrica e diferencial; explicita que pressões diferenciais com pressão de linha igual à atmosférica são categorizadas como pressões manométricas) e p. 3 (setor E: pressão manométrica negativa).
  - `EURAMET-CG17-2022`, §1 e §3, p. 2 (p. 7 do PDF: cobre pressão manométrica positiva e negativa); §5.3.2.2, p. 7 (p. 12 do PDF: a pressão absoluta é obtida pela soma da pressão manométrica com a pressão barométrica).
  - `OIML-R109-1993`, §2.1–§2.3, p. 4 (pressão acima da ambiente, vácuo e pressão ambiente); §3.1, p. 5 (unidade `Pa`).
  - `BIPM-SI-2019`, §2.3.4, Tabela 4, p. 133 (`Pa` = `kg m⁻¹ s⁻²` = `N/m²`); `OIML-D2-2007`, §2.3.7, p. 7 (`Pa`).
- **Observação de modelagem para R-A:** distinto de `GRZ-0001` (pressão absoluta, sempre `>= 0` e com zero físico no vácuo absoluto). Não adicionar automaticamente `101 325 Pa` sem declarar a pressão barométrica local e sua incerteza (relevante em altitude).
- **Normas complementares não abertas diretamente:** ISO 80000-4 e EN 472 — **a confirmar**.

### 2.2 Diferença de pressão (`Δp`)
- **Definição proposta:** diferença entre duas pressões medidas simultaneamente em dois pontos ou estados de um sistema sob uma pressão estática de referência (pressão de linha); por exemplo, queda de pressão através de evaporador, condensador, linha de líquido ou bocal de medição de vazão de ar.
- **Unidade SI coerente:** pascal (`Pa` = `kg m⁻¹ s⁻²`), dimensão `M¹ L⁻¹ T⁻²`.
- **Fontes abertas e páginas conferidas:**
  - `EURAMET-CG17-2022`, §1 e §3, p. 2 (p. 7 do PDF: define *line pressure* como a pressão estática usada como referência para pressões diferenciais); §5.3.2.3, pp. 7–8 (pp. 12–13 do PDF: medição diferencial em meios gasosos).
  - `BIPM-CCM-WGPV-2023`, pp. 2–3 e p. 9 (setor F: pressão diferencial, destacando dependência da incerteza com a pressão de linha).
  - `NIST-IR-7350-2006`, Nomenclatura, p. xi (p. 16 do PDF: `ΔPCR`, `ΔPER`, `ΔPLL` em `Pa`); §3.2, Tabela 3.1, p. 11 (p. 28 do PDF: pressão diferencial no bocal de ar em `Pa`).
  - `BIPM-SI-2019`, §2.3.4, Tabela 4, p. 133 (`Pa`).
- **Observação de modelagem para R-A:** é grandeza de diferença (admite sinal ou módulo conforme orientação definida; não sofre deslocamento barométrico como a pressão manométrica quando medida diretamente por transdutor diferencial).

### 2.3 Potência elétrica ativa (`P`)
- **Definição proposta:** em regime elétrico periódico, valor médio ao longo de um período `T` da potência instantânea `p(t) = u(t) · i(t)`, isto é, `P = (1/T) ∫_0^T u(t) i(t) dt`; representa a taxa média efetiva de transferência de energia elétrica convertida em trabalho ou calor, distinta da potência aparente `S = V_rms · I_rms` (em `VA`) sempre que o fator de potência `PF = P/S < 1` ou houver distorção harmônica (caso típico de compressores com inversor de frequência).
- **Unidade SI coerente:** watt (`W` = `J/s` = `kg m² s⁻³`), dimensão `M¹ L² T⁻³`.
- **Fontes abertas e páginas conferidas:**
  - `MARTINSONS-ET-AL-2013`, §2–§3, p. 291 (distinção entre potência ativa em `W`, potência aparente em `VA` e `PF = P/S`) e p. 295, eq. (17) (definição integral de `P`), eq. (20) (valores eficazes de tensão e corrente), eq. (21) (potência aparente) e eq. (22) (fator de potência).
  - `OIML-D2-2007`, §2.3.11, p. 7 (`1 W = 1 J / 1 s`) e p. 5 (nota: potência elétrica expressa-se em `W`, nunca em `W_e`).
  - `BIPM-SI-2019`, §2.3.4, Tabela 4, p. 133 (`watt`, `W` = `kg m² s⁻³` = `J/s`).
- **Normas complementares não abertas diretamente:** IEC 60050-131 (IEV 131-11-42; o portal Electropedia bloqueia acesso automatizado por desafio anti-robô) e ISO 80000-6 — **a confirmar**.

### 2.4 Capacidade frigorífica (`Q̇_evap` ou `Φ_0`)
- **Definição proposta:** taxa de calor (sensível e latente, quando houver desumidificação) removida do espaço ou fluido resfriado pelo evaporador do sistema de refrigeração por unidade de tempo, em regime permanente especificado.
- **Unidade SI coerente:** watt (`W` = `J/s` = `kg m² s⁻³`), dimensão `M¹ L² T⁻³` (múltiplo usual: `kW`; unidade não SI em normas EUA: `Btu/h`, conversão a documentar separadamente).
- **Fontes abertas e páginas conferidas:**
  - `NIST-NSRDS-49-2016`, pp. 6–7 (pp. 12–13 do PDF: capacidade frigorífica do evaporador e distinção entre ciclo e sistema quando há dissipação térmica do motor/ventilador) e Apêndice D, p. 34 (p. 40 do PDF: `cooling capacity of evaporator`, `Qevap` específica).
  - `NIST-IR-7350-2006`, Nomenclatura, p. xi (p. 16 do PDF: `Q`, `QEA` lado do ar, `QER` lado do refrigerante, `QEA,sens`, `QEA,lat`, todos em `W`) e §3.2, p. 11 (p. 28 do PDF: método da entalpia do ar como primário e método da entalpia do refrigerante como secundário).
  - `BROWN-DOMANSKI-2014`, §2.1, p. 253 (p. 2 do PDF: `Q_{L,R}`, taxa de calor removida da fonte de baixa temperatura).
  - `OIML-D2-2007`, §2.3.11, p. 7 (taxa de fluxo de calor em `W`); `BIPM-SI-2019`, Tabela 4, p. 133 (`W`).
- **Observação de modelagem para R-A:** recomendar explicitar na entrada a distinção entre **capacidade frigorífica total** (sensível + latente), **sensível** e **líquida** (descontando calor do ventilador do evaporador), bem como o lado de medição (ar vs refrigerante).
- **Normas complementares não abertas diretamente:** ISO 5151:2017 (apenas amostra pública indexada; texto completo fechado) e ANSI/ASHRAE 37 — **a confirmar**.

### 2.5 Vazão mássica (`ṁ` ou `q_m`)
- **Definição proposta:** massa de fluido que atravessa uma seção transversal considerada por unidade de tempo (`dm/dt`; para escoamento uniforme, razão entre a massa escoada e o intervalo de tempo).
- **Unidade SI coerente:** quilograma por segundo (`kg/s` ou `kg s⁻¹`), dimensão `M¹ T⁻¹`.
- **Fontes abertas e páginas conferidas:**
  - `OIML-D2-2007`, §2.3.13, p. 7 (definição explícita de *Mass flow rate: kilogram per second*, `1 kg/s = 1 kg / 1 s`).
  - `BIPM-SI-2019`, §2.3.1 e §2.3.4, pp. 130–131 e 133–134 (unidades de base `kg` e `s` e regra de coerência para unidades derivadas).
  - `NIST-IR-7350-2006`, Nomenclatura, p. xi (p. 16 do PDF: `mR`, vazão mássica de refrigerante medida por medidor Coriolis, §3.2, p. 11).
- **Normas complementares não abertas diretamente:** ISO 80000-4 (item 4-30, número de item a confirmar diretamente na norma) — **a confirmar**.

### 2.6 Coeficiente de desempenho — COP
- **Definição proposta:** razão adimensional de Primeira Lei entre a taxa térmica útil transferida pelo equipamento (em modo resfriamento, a capacidade frigorífica `Q̇_L`; em modo aquecimento, a capacidade de aquecimento `Q̇_H`) e a potência de entrada fornecida ao ciclo ou ao sistema (`Ẇ` ou potência elétrica ativa total `P_tot`), avaliadas sob o mesmo conjunto de condições operacionais.
- **Unidade SI coerente:** um (`1`, grandeza adimensional, `W/W`), dimensão `1` (todos os expoentes dimensionais nulos).
- **Fontes abertas e páginas conferidas:**
  - `BROWN-DOMANSKI-2014`, §2.1, p. 253 (p. 2 do PDF: `COP = Q_{L,R} / W_R`, razão adimensional de Primeira Lei para refrigeração) e §2.2, p. 254 (p. 3 do PDF: necessidade de explicitar a fronteira — ciclo vs sistema completo).
  - `NIST-NSRDS-49-2016`, Apêndice D, p. 34 (p. 40 do PDF: `COPc`, `COPh` e `COPc,sys = (system cooling capacity)/(total power)`).
  - `NIST-IR-7350-2006`, Nomenclatura, p. xi (p. 16 do PDF: `COP`, adimensional `–`) e §3.2, p. 11 (p. 28 do PDF).
  - `AHRI-210-240-2008`, Apêndice C, §1.17, p. 40 (p. 47 do PDF: define `COP` adimensional especificamente para aquecimento) e §3.4, p. 2 (p. 9 do PDF: usa `EER` em `Btu/(W·h)` para resfriamento).
  - `BIPM-SI-2019`, §2.3.3, p. 133 e §5.4.7, p. 146 (grandezas adimensionais com unidade coerente `1`).
- **Observação de modelagem para R-A:** a GRZ deve exigir ou orientar a especificação do modo (`resfriamento` vs `aquecimento`) e da fronteira de potência (apenas compressor vs equipamento completo com ventiladores e controles), para evitar comparação indevida entre `COP_ciclo` e `COP_sistema`, ou entre `COP` (`W/W`) e `EER` (`Btu/(W·h)`).

### 2.7 Umidade relativa (`UR` ou `U_w`)
- **Definição proposta:** para ar úmido à pressão `p` e temperatura `T`, razão entre a fração molar de vapor d'água `x_v` (ou pressão de vapor `e' = x_v · p`) e a fração molar de vapor d'água que o ar teria se estivesse saturado em relação a uma superfície plana de água líquida nas mesmas `p` e `T`, `x_vw` (ou `e'_w = x_vw · p`): em fração, `U_w = (x_v / x_vw)_{p,T} = (e' / e'_w)_{p,T}` (ou multiplicada por `100` quando expressa em `%`). Abaixo de `0 °C`, a convenção da OMM avalia a umidade relativa em relação à água líquida super-resfriada (ou exige declarar explicitamente quando for em relação ao gelo `U_i`).
- **Unidade SI coerente:** um (`1`, adimensional); unidade prática aceita: `%` (`1 % = 0,01`). Dimensão `1`.
- **Fontes abertas e páginas conferidas:**
  - `WMO-NO8-V1-2024`, Anexo 4.A, item (15), eqs. (4.A.15)–(4.A.16), p. 194 (p. 216 do PDF); item (16), eq. (4.A.17), e item (17), p. 195 (p. 217 do PDF, incluindo nota de rodapé 1 sobre o limite `p < e_w(T)`); Anexo 4.B, eqs. (4.B.10)–(4.B.11), pp. 197–198 (pp. 219–220 do PDF).
  - `BIPM-SI-2019`, §2.3.3, p. 133 e §5.4.7, p. 146 (unidade `1`).
- **Normas complementares não abertas diretamente:** ASHRAE Handbook — Fundamentals (Cap. 1, Psicrometria) — **a confirmar**.

### 2.8 Umidade absoluta (`ρ_v`) — e distinção obrigatória em relação à razão de mistura (`W` ou `r`)
- **Definição proposta:** concentração mássica (massa específica) de vapor d'água em uma mistura de ar seco e vapor d'água, definida como a razão entre a massa de vapor d'água `m_v` e o volume total `V` ocupado pela mistura: `ρ_v = m_v / V`.
- **Unidade SI coerente:** quilograma por metro cúbico (`kg/m³` ou `kg m⁻³`), dimensão `M¹ L⁻³`.
- **Fontes abertas e páginas conferidas:**
  - `WMO-NO8-V1-2024`, Anexo 4.A, item (3), eq. (4.A.3), p. 193 (p. 215 do PDF: *Vapour concentration (density of water vapour in a mixture) or absolute humidity*, `ρ_v = m_v / V`).
- **Alerta crítico de terminologia para R-A:** em refrigeração e psicrometria em português, o termo “umidade absoluta” é frequentemente usado de forma coloquial para designar a **razão de mistura** (ou *humidity ratio* `W` / `r = m_v / m_a`, em `kg/kg` de ar seco, adimensional `1`), que na OMM é uma grandeza **diferente** (Anexo 4.A, item 1, eq. 4.A.1, p. 193), distinta tanto da **umidade absoluta volumétrica** `ρ_v = m_v / V` (item 3, `kg/m³`) quanto da **umidade específica** `q = m_v / (m_v + m_a)` (item 2, eq. 4.A.2, p. 193). A R-A deve confirmar com o Júlio se a BCCT criará **duas** GRZ separadas — `umidade-absoluta` (`kg/m³`, `M¹ L⁻³`) e `razao-de-mistura` (`kg/kg` = `1`, adimensional) — para nunca misturar dimensões incompatíveis sob o mesmo nome.

---

## 3. Conferência direta de Wilson (1927) — RSV-0081

O PDF de `WILSON-1927` foi baixado de novo em 2026-12-25 (SHA-256 `c2fc82b5c7c3fca821d8451dcaae82a047310b32b5bcfb2a4268362a1a438735`, igual ao registrado) e lido inteiro na imagem. São 5 páginas: a capa do JSTOR e as pp. 209 a 212.

1. **p. 209:** parte de uma taxa verdadeira `p` com desvio-padrão `(pq/n)^(1/2)`, impõe `(p₀ − p)² = λ²pq/n` e, com `t = λ²/n`, resolve: `p = (p₀ + t/2)/(1 + t) ± sqrt(p₀q₀t + t²/4)/(1 + t)`.
2. **p. 210:** repete os dois limites e mostra que o centro `(p₀ + t/2)/(1 + t)` se desloca para 1/2. **A meia-largura isolada, `R`, está impressa sem o fator λ:** `sqrt(p₀q₀/n + λ²/4n²)/(1 + λ²/n)`. Isso não bate com os limites da mesma página, nem com os das pp. 209 e 211, que dão λ vezes essa expressão. Parece erro de impressão (inferência nossa; nenhuma errata foi procurada). **Para o cálculo, vale a solução das pp. 209 e 210, não a `R` impressa.**
3. **p. 211:** os mesmos limites em contagens, com `S` sucessos e `F` fracassos: `(S + λ²/2)/(n + λ²) ± λ·sqrt(SF/n + λ²/4)/(n + λ²)`. Com `S = 0`, o limite superior dessa fórmula é `λ²/(n + λ²)`, maior que zero, enquanto o intervalo usual `p₀ ± λσ₀` se reduz a zero. O texto corrido imprime `λ²/(n + λ²)n` para `p` e `λ²/(n + λ²)` para o número esperado, o que também não bate com a fórmula da página.
4. **p. 212:** quando se sabe que o fenômeno varia mais que o previsto por Bernoulli (razão de Lexis `L > 1`), Wilson manda levar `L` em conta ao escolher λ; o exemplo é `L` perto de 5, com λ = 10 no lugar de 2. **O artigo não fala de casos agrupados nem de medições repetidas da mesma máquina:** aplicar a ressalva a eles é inferência nossa.

**Comparação com o código.** A função é `wilson95`, em `tools/bcct/bancada/medidas.ts` (linha 256 no commit `2ad5e96`). O centro e a meia-largura dela são os limites da p. 209 com λ = 1,959963984540054 e `t = λ²/n`. Conferência numérica com a própria função, em todas as contagens possíveis de 1, 2, 5, 10, 60 e 1000 casos (1084 ao todo): a maior diferença para as fórmulas das pp. 209 e 211 foi 2,2 × 10⁻¹⁶, que é arredondamento. Com a `R` impressa na p. 210, a meia-largura de 8 em 10 seria 0,1156, em vez de 0,2266. Nos extremos (`x = 0` e `x = n`), a função fixa 0 e 1, que são os valores exatos da fórmula.

**O que isto mostra e o que não mostra.** O código calcula o que o artigo define: é verificação. Não mostra a cobertura real do intervalo, e o artigo não usa o nome “nível de confiança de 95 %”: ele fala da probabilidade `P_λ` associada a λ.

**Situação da RSV-0081:** fonte primária aberta e registrada em `bcct/fontes/WILSON-1927.yaml`.

## 4. Histórico de revisões

| Data | Autor | Mudança |
|---|---|---|
| 2026-12-25 | Antigravity (R-B) | Primeira versão (commit `41e9c57`) |
| 2026-12-25 | Claude Code | §3 refeita com o artigo aberto. A versão anterior dizia que “a fórmula implementada em `tools/bcct/medicao.mjs` (`intervaloWilson`) corresponde à solução algébrica das pp. 209–210”: não existe essa função nem fórmula de Wilson nesse arquivo. Dizia também que a p. 210 “escreve explicitamente” `R = (λ / (1 + λ²/n)) · sqrt(p_0 q_0 / n + λ² / (4n²))`: o λ da frente não está impresso. E atribuía a Wilson a ressalva sobre “dependência, agrupamento ou heterogeneidade entre casos”: ele trata só da razão de Lexis. §2.3: as eqs. (20)–(22) estavam descritas como “componentes harmônicas” |

### Reabertura das demais fontes, em 2026-12-25, por Claude Code

Nove dos dez PDFs foram baixados de novo e têm o mesmo SHA-256 do registro. Nas páginas citadas foram procurados os trechos principais, e não cada linha das notas. A única divergência foi a da §2.3, já corrigida. **`AHRI-210-240-2008` não foi reaberta:** o site não respondeu daqui. O DOI de Wilson não aparece no PDF e não foi conferido.
