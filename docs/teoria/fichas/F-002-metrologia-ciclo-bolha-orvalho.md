# F-002 · Base teórica: metrologia, ciclo e regra bolha/orvalho (Bloco 1 de 6)

- **Fonte:** texto "Bloco 1 de 6 — Base teórica: metrologia, ciclo e regra bolha/orvalho", enviado pelo Júlio. Números conferidos com a tabela CoolProp 8.1.0 do app (`src/data/saturacao.json`).
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Analisada (só especificação; nenhum código alterado)

Cruza com: `src/core/unidades.ts`, `src/core/saturacao.ts`, `src/core/diagnostico.ts` (e `perfis.ts` nas faixas).

---

## 1. Unidades canônicas

| Grandeza | Motor (interno) | Só na UI (entrada/exibição) | Conversão |
|---|---|---|---|
| Temperatura | °C | °F | t_F = 1,8·t + 32 |
| Diferença de temperatura (SH, SC, CTOA, DTD, glide) | K | °F (diferencial) | ΔT_F = 1,8·ΔT (**sem** +32) |
| Temperatura absoluta (Carnot) | K | — | T = t + 273,15 |
| Pressão | kPa(abs) hoje (Bloco 1 pede bar) — ver D-1 | bar(g), psig, psia, kPa, kgf/cm², inHg de vácuo | 1 bar = 100 kPa; 1 psi = 6,894757 kPa; 1 kgf/cm² = 98,0665 kPa; 1 inHg = 3,38639 kPa |
| Entalpia | kJ/kg | — | — |
| Potência/capacidade | kW | BTU/h, kcal/h, TR | 1 kW = 3412,14 BTU/h = 859,85 kcal/h; 1 TR = 12 000 BTU/h = 3,5169 kW |
| Eficiência | COP (adimensional) | EER, kW/TR | EER [BTU/(W·h)] = 3,412·COP; kW/TR = 3,517/COP |

Regra de tipo: toda pressão no motor carrega a referência no nome ou no tipo (`pAbsKPa`, `pManKPa`). Nunca somar/comparar manométrica com absoluta. A conversão manométrica → absoluta acontece uma única vez, na entrada (`manometricaParaAbsoluta`).

**Conferido:** 12 000 / 3412,14 = 3,5169 kW ✓; EER = 3,412·COP ✓; kW/TR = 3,517/COP ✓.

## 2. Ciclo e pontos de medição

Numeração: **1** saída do evaporador/sucção, **2** descarga, **3** saída do condensador, **4** entrada do evaporador (expansão isentálpica: h4 = h3).

| Fórmula | Status |
|---|---|
| Q̇_H = Q̇_L + Ẇ_c | ✓ (1ª Lei, regime permanente, sem perda pela carcaça) |
| COP_C = Q̇_L/Ẇ_c = (h1 − h4)/(h2 − h1) | ✓ |
| COP_H = Q̇_H/Ẇ_c = 1 + COP_C | ✓ só **no mesmo ponto de operação** e sem perdas. Não serve para converter o COP de resfriamento de uma bomba de calor no COP de aquecimento (as temperaturas de evaporação e condensação mudam) |
| COP_C,Carnot = T_L/(T_H − T_L), T em K | ✓; exigir T_H > T_L |
| −1 °C de condensação → −2 a −4 % de potência (~2,7 %/°C) | Heurística: só texto de ajuda, nunca cálculo |

Hoje o app **não** calcula COP: a tabela só tem P×T de saturação. Calcular h1, h2, h3 exige nova tabela CoolProp de vapor superaquecido e líquido sub-resfriado (gerada em `tools/gerar_tabelas.py`).

### Pontos físicos (campos de `Leituras`)

| # | Onde | Campo | Calcula | Saturação usada |
|---|---|---|---|---|
| 1 | Descarga, ~15 cm da saída do compressor, sensor isolado | `tDescarga` | SH_desc = T_desc − T_cond | **Orvalho** na P alta (o app já faz) |
| 2 | Linha de líquido: saída do condensador (antes do reservatório) ou ~10 cm antes da expansão | `tLiquido` | SC = T_bolha(P_alta) − T_liq | **Bolha** na P alta |
| 3 | Saída do evaporador, trecho horizontal junto ao bulbo | `tSaidaEvap` | SH_evap = T_saída_evap − T_orvalho(P_baixa) | **Orvalho** na P baixa |
| 4 | Sucção, ~15 cm antes do compressor | `tSuccao` | SH_total = T_sucção − T_orvalho(P_baixa); SH_linha = SH_total − SH_evap | **Orvalho** na P baixa |

## 3. Regra bolha × orvalho

| Grandeza | Lado | Fórmula |
|---|---|---|
| Evaporação, SH_evap, SH_total, DTD | Orvalho | T_orvalho(P_baixa,abs) |
| SH de descarga | Orvalho | T_desc − T_orvalho(P_alta,abs) |
| SC, CTOA, approach do líquido | Bolha | T_bolha(P_alta,abs) |
| Teste de pressão estática | Bolha | já é assim no app |

Glide (convenção do app, `saturacao.ts`): glide(t) = T_orvalho(P_bolha(t)) − t.

### Glides conferidos com a tabela do app

| Fluido | Bloco 1 (0 / 40 °C) | Tabela do app (0 / 40 °C) | |
|---|---|---|---|
| R-407C | 6,11 / 4,86 K | 6,12 / 4,90 K | ✓ |
| R-404A | 0,54 / 0,36 K | 0,51 / 0,34 K | ✓ |
| R-410A | 0,08 / 0,12 K | 0,10 / 0,12 K | ✓ |
| R-454B | ~1,29 K | **1,47 / 1,46 K** | ⚠ diverge 0,2 K (ver D-8) |
| R-448A | 4,5–6,1 K | 6,00 / 4,98 K | ✓ |
| R-449A | 4,5–6,1 K | 5,58 / 4,66 K | ✓ |
| R-507A / R-513A | ≈ 0 | 0,02 / 0,04 · 0,02 / 0,00 K | ✓ (azeotrópicos) |
| Fora do Bloco 1, mas no app | — | R-454C 8,23 / 7,28 · R-455A 12,54 / 10,35 · R-407A 5,52 / 4,31 · R-407F 5,52 / 4,35 · R-452A 4,19 / 3,59 K | glide **maior** que o R-407C nos dois primeiros |

Carga de mistura: sempre em fase líquida. Fluido de glide alto que vazou como vapor fraciona: a tabela da composição nominal deixa de valer (alerta de texto, ver caso de borda B-7).

## 4. Indicadores dos trocadores

| Indicador | Fórmula | Referência | No app hoje |
|---|---|---|---|
| CTOA | T_bolha_cond − T_ar_entrada_cond | 16,7 K (6–10 SEER); 13,9 (10–12); 11,1 (13–15); 8,3–12,2 (16–17); média temp. 8,3–11,1; baixa temp. 5,6–8,3; > 19–22 K = anomalia severa | Faixas em `perfis.ts` batem; alerta > 19 K. **Usa média bolha/orvalho** (D-2) |
| Approach do líquido (cond. a ar) | T_liq − T_ar_ext = CTOA − SC | 3–6 K | Calculado, sem faixa nem alerta. A identidade CTOA − SC só fecha com CTOA pela bolha |
| Salto do ar no condensador | T_ar_saída − T_ar_entrada | 8,3–13,9 K | Não há campo de ar de saída do condensador |
| Approach condensador (chiller a água) | T_cond_sat − T_água_saída_cond | Limpo 0,6–1,7 °C (alta ef.) ou 1–3 °C | Não há campos de água |
| Approach evaporador (chiller) | T_água_gelada_saída − T_evap_sat | Limpo 1–2 °C | Idem |
| Deriva de approach (chiller) | Approach atual − approach limpo | +1,1 °C → inspecionar; +2,2 °C (ou approach > 3 °C) → limpar | Idem |
| ΔT do ar no evaporador (AC, 350–400 CFM/TR) | T_retorno − T_insuflamento | 9,4–11,7 K | ✓ igual |
| DTD (AC) | T_retorno − T_evap | 19,4 ± 2,8 K = 16,6–22,2 | ✓ igual |
| TD câmara walk-in (~85 % UR) | T_câmara − T_evap | ~5,6 K | ✓ faixa 3,9–7,3 |
| TD reach-in/balcão (~65 % UR) | idem | ~11,1 K | ✓ texto "8,3 a 13,9 K" |

## 5. Altitude, sensibilidade e metrologia

**Atmosfera:** P_atm(h) [kPa] = 101,325·(1 − 2,25577·10⁻⁵·h)^5,25588. P_abs = P_man + P_atm(h). Conferido: 850 m → 91,52 kPa ✓ (o app já faz em `unidades.ts`).

O app aplica a correção também ao digital, porque o sensor do manifold digital mede contra a atmosfera local; a "compensação" do aparelho só corrige a temperatura de saturação que ele mesmo mostra. O Bloco 1 fala em "analógico sem compensação": a diferença só importa se o técnico digitar a **temperatura** lida no digital (ver B-5).

### Sensibilidade dT/dP a 0 °C (orvalho)

| Fluido | Bloco 1 (K/bar) | Tabela do app | Erro a 850 m sem correção, baixa a 0 °C | Erro no SC, alta a 40 °C |
|---|---|---|---|---|
| R-600a | 17,98 | 17,97 | +1,72 K ✓ | +0,70 K |
| R-134a | 9,43 | 9,43 | +0,91 K ✓ | +0,36 K |
| R-290 | 6,89 | 6,90 | +0,67 K | — |
| R-717 | 6,23 | 6,23 | +0,61 K | — |
| R-407C | 6,21 | 6,20 | +0,60 K | +0,23 K |
| R-22 | 6,17 | 6,17 | +0,60 K | — |
| R-404A | 5,21 | 5,23 | +0,51 K | — |
| R-454B | 4,28 | 4,26 | +0,42 K | — |
| R-410A | 3,92 | 3,93 | +0,38 K | +0,17 K |
| R-32 | 3,84 | 3,84 | +0,37 K | — |
| R-744 | 1,08 | 1,08 | +0,11 K | transcrítico |

Sinal ✓: sem correção, a saturação sai alta → SH aparente menor e SC aparente maior. No lado de alta o efeito é bem menor.

### Incerteza do instrumento

u_T ≈ (dT/dP)·u_P. Manômetro Classe 1,0 tem erro de até 1 % do **fundo de escala**:

- Baixa de 0–10 bar: ±0,10 bar → R-600a ±1,8 K; R-134a ±0,9 K.
- Baixa de 0–35 bar (500 psi) com R-410A: ±0,35 bar → ±1,4 K.

O erro do instrumento é do mesmo tamanho da correção de altitude. Daí a regra de usar 50–75 % do fundo de escala.

### Sensores e manuseio

- Sensor de tubo sem isolamento, ao vento: erra de −1,9 °C até −22,2/−33,3 °C em linha quente (lê baixo). Em linha fria, o erro troca de sinal (lê alto). Exigir cobre limpo, contato firme, isolamento elastomérico e estabilização de 1 a 12 min.
- Mangueira sem engate low-loss: 0,4–0,5 % da carga por conexão. Pesa em carga pequena (R-600a/R-290 de dezenas de gramas).
- Tabela P×T: só CoolProp/REFPROP via `tools/gerar_tabelas.py` → `src/data/saturacao.json`. Nunca tabela de PDF com OCR. Já há teste de conferência (< 0,35 K) em `tests/saturacao.test.ts`.

## 6. Regras de validação para o motor

| Id | Regra | Ação |
|---|---|---|
| V-01 | Fluido existe em `FLUIDOS` | Erro |
| V-02 | P_abs > 0 nos dois lados (leitura de vácuo em inHg/cmHg é válida, desde que P_abs > 0) | Erro |
| V-03 | P_alta,abs > P_baixa,abs | Aviso (já existe) |
| V-04 | T_sat dentro da tabela (−50 a 70 °C) e P_alta < P_crit | Aviso (já existe); R-744 acima de 31 °C → modo transcrítico (B-1) |
| V-05 | SH_total ≥ −1 K e SC ≥ −1 K | Aviso (já existe) |
| V-06 | SH_linha = SH_total − SH_evap ≥ −1 K | Aviso **novo**: sensores trocados ou mal fixados |
| V-07 | T_desc > T_orvalho(P_alta) e T_desc > T_sucção | Aviso **novo**: sensor da descarga |
| V-08 | Altitude entre −500 e 5000 m | Aviso **novo** (a fórmula vale até 11 km; fora disso é digitação errada) |
| V-09 | Misturas: SH/DTD só pelo orvalho; SC/CTOA/approach só pela bolha | Teste unitário por fluido zeotrópico |
| V-10 | Identidade approach = CTOA − SC (com CTOA pela bolha) | Teste unitário |
| V-11 | COP_H = 1 + COP_C; T_H > T_L no Carnot | Teste unitário, quando o COP existir |
| V-12 | Conversões: 1 TR = 3,5169 kW; ΔT em °F = 1,8·ΔK (sem +32) | Teste unitário em `unidades.ts` |

## 7. Divergências código × Bloco 1

| # | Ponto | Bloco 1 | App hoje | Efeito |
|---|---|---|---|---|
| D-1 | Unidade interna de pressão | bar | kPa(abs) | Nenhum no resultado. Proposta: manter kPa(abs) (é SI e evita mexer em tudo) e mostrar bar só na UI |
| D-2 | CTOA em mistura | Bolha | Média bolha/orvalho | CTOA pela bolha fica glide/2 **menor**: −2,4 K R-407C; −2,5 K R-448A; −3,6 K R-454C; −5,2 K R-455A (a 40 °C). Mexe no alerta > 19 K e no indicador de P alta |
| D-3 | DTD em mistura | Não diz | Orvalho | A entrada do evaporador está abaixo do orvalho; pelo orvalho, o DTD sai até ~glide/2 maior. Decidir: orvalho (atual) ou temperatura média |
| D-4 | Conversões | °F, psia, BTU/h, kcal/h, TR, EER, kW/TR | Só pressão (psig, bar, kPa, kgf/cm²) | Falta camada de conversão. `absolutaParaManometrica` não é usada e supõe nível do mar |
| D-5 | COP e entalpias | Calcula | Não calcula | Faltam dados h(P,T) |
| D-6 | Campos | Ar de saída do condensador; 4 temperaturas de água de chiller | Não existem | Approach de chiller e salto do ar sem entrada |
| D-7 | Validações V-06, V-07, V-08 e banda de incerteza | Pedidas | Não existem | — |
| D-8 | Glide do R-454B | ~1,29 K | 1,47 K (CoolProp 8.1.0) | Conferir com Chemours/REFPROP; até lá vale a tabela do app |

## 8. Casos de borda

- **B-1 · R-744 transcrítico:** acima de 30,98 °C (73,8 bar) não existem condensação, SC nem CTOA. É preciso um modo gas cooler (approach de saída do gas cooler, pressão ótima). Hoje o app só diz "fora da tabela".
- **B-2 · Fora da faixa da tabela:** evaporação abaixo de −50 °C (ultracongelador, cascata) ou condensação acima de 70 °C.
- **B-3 · Baixa em vácuo:** R-600a/R-134a em baixa temperatura dão manométrica negativa. Aceitar inHg/cmHg de vácuo e exigir P_abs > 0.
- **B-4 · Tempo e altitude:** a atmosfera varia ±1 a 2 kPa com o tempo (±0,3 K no R-600a), e o GPS erra ±10 a 30 m. Opção de digitar o barômetro medido. Altitude padrão 0 m quando o técnico não preenche (gera o erro da tabela acima).
- **B-5 · Digital com compensação:** se o técnico digitar a **temperatura de saturação** do manifold (e não a pressão), não se pode corrigir de novo. Sensor absoluto (raro) também não leva a soma. A captura Bluetooth precisa dizer se a pressão vem manométrica ou absoluta.
- **B-6 · °F em diferenciais:** SH de 10 K = 18 °F, não 50 °F.
- **B-7 · Fracionamento:** depois de vazamento de vapor em R-407C, R-448A/449A, R-454C ou R-455A, a composição muda e SH/SC passam a ter erro desconhecido. Alerta de texto: recolher e recarregar quando o vazamento foi grande.
- **B-8 · CTOA de referência por SEER:** as faixas vêm de equipamentos americanos com R-22/R-410A (glide ≈ 0). Para fluido de glide alto, e com a classificação brasileira (IDRS/Inmetro no lugar de SEER), a referência fica ambígua.
- **B-9 · Carnot de referência:** decidir se T_L e T_H são as saturações do fluido (evaporação pelo orvalho, condensação pela bolha) ou as temperaturas do ar/água (limite teórico).
- **B-10 · Approach de chiller com mistura:** decidir qual saturação usar (média, bolha ou orvalho) em chiller com R-407C/R-454B.
- **B-11 · Estabilidade:** para medir, a leitura não pode mais estar variando. Proposta para a captura Bluetooth: variação ≤ 0,3 K em 2 min (a confirmar). Inverter só em frequência fixa (já avisa).
- **B-12 · Carga pequena:** R-600a/R-290 com poucas dezenas de gramas. Cada conexão de mangueira tira carga significativa; o app deve recomendar não instalar manifold sem necessidade e usar engate low-loss.
- **B-13 · SH_linha alto:** SH_linha acima de ~3 K indica linha de sucção sem isolamento ou longa. É indicador novo (faixa a definir).

## 9. Decisões do Júlio

1. D-1: manter kPa(abs) interno ou migrar para bar?
2. D-2: CTOA pela bolha, como no Bloco 1? (Hoje é a média.)
3. D-3: DTD em mistura pelo orvalho (atual) ou pela temperatura média?
4. D-8: aceitar o glide do CoolProp para o R-454B ou trocar a fonte?
5. Prioridade de D-4 a D-7 (conversões, COP, campos de chiller, validações novas).

(Pendente)
