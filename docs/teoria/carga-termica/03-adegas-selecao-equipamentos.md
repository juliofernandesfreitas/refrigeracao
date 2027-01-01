# Adegas climatizadas, seleção de equipamentos e condensação em vidros

- **Ficha de origem:** [F-007](../fichas/F-007-adegas-selecao-equipamentos-normas.md) (Bloco 6 de 6, enviado pelo Júlio em 2026-12-06)
- **Situação:** especificação, **sem código ainda**. Nada daqui entra no app antes da aprovação do Júlio (regra de ouro do [README](../README.md)).
- **Escopo:** microclima de adegas walk-in, SHR e umidade, garrafas e inércia térmica, verificador de condensação em vidros, acústica e ar; seleção de evaporador, condensador remoto e compressor (DT, THR, temperatura ambiente e altitude); faixas W/m³ de conferência; pull-down de comissionamento; normas.
- **Partes anteriores:** [01, clima, envoltória, piso e infiltração](01-clima-envoltoria-infiltracao.md) (Bloco 4, [PR #37](https://github.com/juliofernandesfreitas/refrigeracao/pull/37); o arquivo chega com esse PR). A parte 2 (Bloco 5: produto, cargas internas, degelo e fechamento) já está no código, em `src/core/cargaTermica/`, e na ficha [F-002](../fichas/F-002-carga-termica-camara.md).

Convenções iguais às do módulo `cargaTermica`: energia em kJ por 24 h, potência em kW (W por superfície), temperatura em °C, massa em kg. Erros bloqueiam; avisos calculam e mostram (`Aviso` de `src/core/cargaTermica/tipos.ts`). Toda conta guarda a memória de cálculo (`memoria: string[]`).

---

## 1. Adegas climatizadas (walk-in)

### 1.1 Microclima alvo

| Uso | Temperatura (°C) | UR alvo | UR aceitável | Estabilidade |
|---|---|---|---|---|
| Guarda / envelhecimento | 12–14 (ótimo 13) | 60–65% | 50–70% | ±1,0 K (on/off) · ±0,5 K (inverter) |
| Sala de barricas | 12–15 | 75–85% | — | ±1,0 K |
| Serviço: espumantes | 5–8 | 55–70% | — | — |
| Serviço: brancos e rosés | 7–12 | 55–70% | — | — |
| Serviço: tintos jovens | 11–16 | 55–70% | — | — |
| Serviço: tintos encorpados | 15–18 | 55–70% | — | — |

Regras para o motor:

| Situação | Nível | Texto |
|---|---|---|
| Setpoint fora da faixa do uso escolhido | aviso | "Para [uso], o alvo é de X a Y °C." |
| UR < 50% (guarda) | aviso | "Abaixo de 50% as rolhas ressecam e o vinho oxida." |
| UR > 70% (guarda) ou > 85% (barricas) | aviso | "Acima de 70–75% aparece mofo em rótulos e rolhas." |
| Oscilação registrada > ±1,0 K (on/off) ou > ±0,5 K (inverter) | aviso | "A temperatura oscila mais do que o vinho aceita." |
| Setpoint de serviço < 10 °C com vidro | aviso | Leva ao verificador de vidros (seção 1.5) com vidro aquecido |

### 1.1.1 Temperatura ideal de serviço por tipo de vinho

Pedido do Júlio em 2026-12-06: cada tipo de vinho tem a sua temperatura ideal (champanhe a 6 °C, por exemplo). A tabela detalha as quatro faixas de serviço da seção 1.1. Os valores são referência de sommelier, não do bloco, e ficam "a conferir" (P12).

| Tipo | Exemplos | Ideal | Faixa | Grupo da seção 1.1 |
|---|---|---|---|---|
| Espumante doce | Asti, moscatel espumante | 5 °C | 5–6 °C | Espumantes |
| **Champanhe e espumante brut** | Champanhe não safrado, Cava, Prosecco, espumante brasileiro brut | **6 °C** | 6–8 °C | Espumantes |
| Champanhe safrado ou de prestígio | Champanhe millésime, blanc de noirs | 8 °C | 8–10 °C | Espumantes (acima da faixa do bloco) |
| Branco de sobremesa | Sauternes, colheita tardia, Tokaji | 8 °C | 7–9 °C | Brancos e rosés |
| Branco leve e aromático | Sauvignon Blanc, Riesling seco, Vinho Verde, Alvarinho, Pinot Grigio | 8 °C | 7–10 °C | Brancos e rosés |
| Rosé | Rosé de Provence, rosé brasileiro | 9 °C | 8–10 °C | Brancos e rosés |
| Branco encorpado | Chardonnay com madeira, Viognier | 11 °C | 10–12 °C | Brancos e rosés |
| Tinto leve | Beaujolais, Gamay, Pinot Noir leve | 13 °C | 12–14 °C | Tintos jovens |
| Tinto médio | Merlot, Pinot Noir da Borgonha, Chianti, Tempranillo jovem, Carménère | 15 °C | 14–16 °C | Tintos jovens |
| Tinto encorpado | Cabernet Sauvignon, Bordeaux, Syrah, Malbec, Tannat, Barolo | 17 °C | 16–18 °C | Tintos encorpados |
| Jerez fino e manzanilla | | 8 °C | 7–9 °C | Brancos e rosés |
| Porto tawny | | 13 °C | 12–14 °C | Tintos jovens |
| Porto ruby e vintage | | 17 °C | 16–18 °C | Tintos encorpados |

No app desde 2026-12-06: `src/core/adega/vinhos.ts`, Mais › Temperatura dos vinhos, e o tipo de sistema Adega.

Regras para o app:

- **Serviço não é guarda.** Na guarda, qualquer vinho fica a 12–14 °C (ótimo 13 °C). A tabela vale para a adega ou geladeira de serviço, ou para a zona de serviço de uma adega de várias zonas.
- **Sugestão de setpoint:** ao escolher o tipo de vinho, o app sugere o valor "Ideal" como setpoint da adega de serviço. Se a adega guarda vários tipos, sugere o do tipo mais frio e avisa que os outros vão precisar esquentar na taça.
- **O vinho esquenta na taça** cerca de 1 a 2 °C nos primeiros minutos. Por isso, o "Ideal" fica no lado baixo da faixa.
- **Setpoint fora da faixa do tipo escolhido:** aviso "Para [tipo], o ideal é X °C (de A a B °C)."
- **Setpoint abaixo de 10–12 °C com porta de vidro:** chama o verificador de vidros (seção 1.5), porque é o caso do vidro aquecido.
- **Champanhe safrado (8–10 °C)** passa do limite de 8 °C que o bloco dá para espumantes. Fica assim porque é a prática de serviço; a confirmar em P12.

Na guarda, a faixa de 12 a 14 °C é a mesma do perfil `adega` de `src/core/perfis.ts`. Já o perfil `adega` de `src/core/cargaTermica/degelo.ts` vai de +10 a +18 °C e não cobre as adegas de serviço de espumantes e brancos (5 a 10 °C): ver pendência P7.

### 1.2 Paradoxo do SHR (por que split comum resseca a adega)

SHR = q_sensível / (q_sensível + q_latente). A umidade que o equipamento tira do ar:

```
q_lat [W]   = q_sens × (1 − SHR) / SHR
ṁ_água [kg/h] = q_lat × 3,6 / h_fg            h_fg = 2.450 kJ/kg (adotado)
```

Conferência com o exemplo enviado (336,6 W sensíveis):

| Equipamento | SHR | q_lat | ṁ_água |
|---|---|---|---|
| Ar-condicionado de conforto | 0,75 | 112,2 W | **0,165 kg/h** |
| Climatizador de adega | 0,92 | 29,3 W | **0,043 kg/h** |
| Razão | | | **3,83×** |

Os três números batem com h_fg = 2.450 kJ/kg (com 2.500 daria 0,162 e 0,042).

| Situação | Nível | Texto |
|---|---|---|
| SHR < 0,85 em adega de guarda | aviso | "Este equipamento tira cerca de N vezes mais água que um climatizador de adega (SHR 0,92): a UR vai cair abaixo de 50%." |
| SHR desconhecido e equipamento de conforto (split comum) | aviso | Mesmo texto, com SHR = 0,75 |

**No app, desde o PET-AD-004 (pedido da Coordenação Geral, 01/01/2027):** balanço de massa de vapor d'água por dia, sem folga de segurança e sem prever a umidade final (a frase "abaixo de 50%" da tabela acima saiu no pacote anterior, A5).

```
ar seco trocado (kg/dia)   trocas: V × N × F_uso / v_adega      portas: 86.400 × V̇_Gosney-Olama × D_t × D_f × (1 − E_f) / v_adega
água do ar (kg/dia)        = ar seco × (W_sala − W_adega)        negativa quando o ar de fora é mais seco
água das pessoas (kg/dia)  = latente do dia / h_fg
água tirada (kg/dia)       = sensível do dia × (1 − SHR)/SHR / h_fg      sensível do dia = Q_24h − latente (sem FS)
saldo                      = tirada − (ar + pessoas)             positivo: excesso de remoção; negativo: déficit
```

- O SHR é o informado (ou Q_s / (Q_s + Q_l) das capacidades). Sem ele, valem 0,92 (climatizador) e 0,75 (split), escritos na tela como **estimativa típica**.
- Com a capacidade sensível, as horas ligado são sensível do dia ÷ (Q_s × 3,6). Acima de 24 h, o app não dá o saldo desse equipamento.
- A água do ar sai direto das razões de mistura. Antes vinha do latente da carga ÷ 2.450, que usa a densidade do ar úmido e outro h_fg (cerca de 4 a 5% a mais), e a frase dava "g por hora" já com a folga e por hora de compressor ligado. A carga térmica não mudou.
- Fora do balanço: paredes e piso, barricas, drenos e umidificador. A sugestão de umidificador (P6) continua pendente. A verificação com PsychroLib e CoolProp está em `docs/auditorias/pet-ad-004/`.

**Sugestão (sem fonte no bloco, precisa do Júlio):** fazer o balanço de umidade. Se a água removida (ṁ_água × horas de funcionamento) passar da água que entra (infiltração do Bloco 4 + parte latente das pessoas, `PESSOA_ADEGA[].L_W` em `cargaTermica/internas.ts`), a UR cai e o app sugere umidificador. Ver P6.

### 1.3 Vinho, garrafas e carga de reposição

Propriedades:

| Item | Valor |
|---|---|
| Vinho seco, densidade | 0,990–0,996 kg/L |
| Vinho seco, calor específico | 3,80 kJ/(kg·K) (igual a `vinho_seco` em `src/data/produtos.json`) |
| Vidro, calor específico | 0,84 kJ/(kg·K) (igual à tabela de embalagens da F-002) |
| Congelamento, 10% vol. | −3,9 °C |
| Congelamento, 12% vol. | −5,0 °C (igual a `vinho_seco.tf_C`) |
| Congelamento, 14% vol. | −6,1 °C |

Entre 10 e 14% vol., o ponto de congelamento é linear: t_f = −3,9 − 0,55 × (ABV − 10). Fora dessa faixa, aviso.

Capacidade térmica por garrafa (C = m_vinho × 3,80 + m_vidro × 0,84):

| Formato | C (kJ/K) | Vidro implícito |
|---|---|---|
| 750 mL leve | 3,17 | 0,38 kg |
| **750 mL padrão** (0,75 kg vinho + 0,50 kg vidro) | **3,27** | 0,50 kg |
| 750 mL pesada / espumante | 3,52–3,69 | 0,80–1,00 kg |
| Magnum 1,5 L | 6,44 | 0,88 kg |
| Caixa 12 × 750 mL | 40–44 | 12 garrafas + papelão |

(Com a densidade real de 0,993 kg/L, a garrafa padrão dá 3,25 kJ/K: a diferença de 0,6% fica dentro do arredondamento.)

Carga de reposição (garrafas que entram por dia):

```
q_rep [kW]    = N_rep × C_garrafa × (t_ent − t_i) / (3.600 × n)
Q_rep [kJ/dia] = N_rep × C_garrafa × (t_ent − t_i)        (n = pull-down em h, como no produto da F-002)
```

Exemplo: 120 garrafas padrão por dia, entrando a 25 °C numa adega a 13 °C, n = 24 h → 120 × 3,27 × 12 = 4.709 kJ/dia → **54,5 W**.

**Trava T12 (nova):** a reposição de garrafas entra **ou** pelo método da garrafa (C_garrafa, que já inclui o vidro) **ou** pelo produto da F-002 (`vinho_seco` + embalagem de vidro), nunca pelos dois. Se o projeto tiver as duas entradas, dá erro.

### 1.4 Densidade de estoque e inércia térmica

- Densidade típica: **42 a 78 garrafas/m³** (aviso fora da faixa: "confira o número de garrafas ou o volume").
- Constante de tempo: τ [h] = C_total / (UA_total × 3,6), com C_total em kJ/K (Σ garrafas; o ar e a estrutura ficam de fora, o que é conservador) e UA_total em W/K (transmissão do Bloco 4 + infiltração equivalente).
- Sem energia: T(t) = T_amb − (T_amb − T_0) × e^(−t/τ).

Conferência do exemplo enviado: 600 garrafas × 3,27 = 1.962 kJ/K; τ = 26,8 h → UA = 20,3 W/K.

| Tempo sem energia (sala a 24 °C, adega a 13 °C) | Subida calculada | Enviado |
|---|---|---|
| 6 h | +2,21 K | +2,2 K ✓ |
| 12 h | +3,97 K | +4,0 K ✓ |
| 24 h | +6,51 K | — |

Uso no app: tela "quanto tempo aguenta sem energia" (horas até passar de 15 °C, por exemplo) e texto que recomenda controlar pela **sonda de garrafa** (bottle probe), não pelo ar. Com a inércia alta, o ar oscila muito e o vinho quase nada.

### 1.5 Verificador de condensação em vidros (ponto de orvalho)

**Fórmula** (temperatura da face externa do vidro, lado da sala):

```
T_s_ext = T_ext − (U / h_ext) × (T_ext − T_int)
h_ext   = 7,7 W/(m²·K)  (ar parado na sala; editável)
Condensa (sua) quando T_s_ext ≤ T_orvalho_ext
```

T_orvalho_ext sai da função psicrométrica `estadoAr` do Bloco 4 (ver [parte 01, seção 4](01-clima-envoltoria-infiltracao.md)), com TBS e UR da sala e altitude. O lado de dentro não sua: a face interna fica mais quente que a adega.

Valores de U (centro do vidro, W/(m²·K)):

| Vidro | U |
|---|---|
| Monolítico | 5,7 |
| Laminado | 5,5 |
| Duplo claro, ar | 2,8 |
| Duplo claro, argônio | 2,6 |
| Duplo Low-E, ar | 1,7 |
| **Duplo Low-E, argônio (padrão adega)** | **1,2** |
| Triplo Low-E, argônio | 0,7 |

**Conferência:** maior UR da sala sem condensar, com adega a 13 °C e h_ext = 7,7. Orvalho pela fórmula de Magnus (Alduchov), erro < 0,1 K nesta faixa.

| T sala | Monolítico | Laminado | Duplo ar | Duplo argônio | Low-E ar | Low-E argônio | Triplo |
|---|---|---|---|---|---|---|---|
| 24 °C | 60% | 62% | 78% | 80% | 86% | 90% | 94% |
| 27 °C | 53% | 54% | 74% | 75% | 83% | 88% | 93% |
| 30 °C | 47% | 48% | 70% | 71% | 80% | 86% | 92% |
| 32 °C | 43% | 45% | 67% | 69% | 79% | 84% | 91% |
| 35 °C | 38% | 40% | 63% | 66% | 76% | 83% | 89% |

O que isso diz sobre as frases do bloco:

| Frase do bloco | Conferência |
|---|---|
| "Duplo Low-E argônio seco até 32 °C/75% UR" | **Confere**: a 32 °C só sua acima de 84% (T_s = 29,0 °C contra orvalho de 27,0 °C). |
| "Duplo claro ar falha a partir de 30 °C/75% UR" | **Confere a 30 °C/75%** (T_s = 23,8 °C contra orvalho de 25,1 °C), mas o vidro **já falha antes**: a 30 °C sua acima de 70%, e a 27 °C/75% também sua. A frase não pode virar limite no código; o app usa a conta. |
| "Monolítico sua sempre" | Sua em quase todo clima brasileiro, mas não "sempre": numa sala a 24 °C com menos de 60% de UR fica seco. O app usa a conta. |

Saída do verificador:

| Resultado | Condição | Texto |
|---|---|---|
| Seco | T_s − T_orv ≥ 2 K | "Vidro seco: X K acima do orvalho." |
| No limite | 0 < T_s − T_orv < 2 K | "Vidro seco, mas no limite: a borda e o caixilho são mais frios que o centro e podem suar." |
| Condensa | T_s ≤ T_orv | "O vidro vai suar: troque por [próximo vidro que passa] ou use vidro aquecido." |

A margem de 2 K é **sugestão** (o bloco só dá o critério > / ≤). Ela cobre que o U da tabela é de centro de vidro e que a borda condensa antes. Ver P4.

O verificador também mostra o **pior caso**: a maior UR que o vidro aguenta naquela T de sala (a linha da tabela acima) e o vidro mais simples que passa.

Exigências construtivas (lista de conferência, sem conta):

- Caixilho com quebra térmica (PA66 ou uPVC).
- Espaçador warm-edge.
- Vedação nos 4 lados, mais door sweep na porta.
- Calafetação com silicone **neutro**; nunca o acético (o ácido ataca o caixilho e o cheiro passa para a rolha).

**Vidro aquecido** (quando a adega fica abaixo de 10–12 °C ou a umidade da sala é extrema):

- Potência de 50 a 100 W/m² de vidro; com controle PID, a média fica em 15 a 35 W por porta.
- A parte que vai para dentro da adega soma em Q_4, na mesma parcela das resistências anti-suor (`calcularAntiSuor` de `cargaTermica/internas.ts`, trava T11 da F-002). **Trava T15:** vidro aquecido de porta é anti-suor; não entra duas vezes. A fração que vai para dentro não está no bloco (P5); até decidir, o app usa 100% (conservador).
- O aviso de anti-suor da F-002 é por porta (50–100 W resfriado, 100–300 W congelado). Aqui a potência é por m² de vidro. O app converte pela área e mostra as duas.

### 1.6 Acústica, vibração, ar, luz e condensadora (lista de conferência)

| Item | Limite | Nível |
|---|---|---|
| Ruído a 1 m (área social) | ≤ 35–38 dBA | aviso acima de 38 |
| Vibração | coxins elastoméricos + loops de cobre na linha | lista |
| Velocidade do ar sobre as garrafas | 0,2–0,4 m/s | aviso acima de 0,4 (resseca rolhas) |
| Iluminação | LED sem UV | lista |
| Condensadora em nicho | 200–400 cm² de ventilação livre | aviso abaixo de 200 cm² |
| Temperatura onde fica a condensadora | ≤ 35 °C (ideal) a 43 °C (máximo) | aviso acima de 35; erro acima de 43 |

---

## 2. Seleção de equipamentos

### 2.1 Evaporador: DT × umidade relativa

```
T_evap = T_câmara − DT
Capacidade de catálogo necessária = q_req × (DT_catálogo / DT_projeto)
```

(A capacidade de catálogo cresce com o DT. Se o catálogo é a DT 8 K e o projeto pede 6 K, o evaporador precisa ter 8/6 = 1,33 × q_req no catálogo.)

| Classe | DT (K) | UR resultante | Aletas | Uso |
|---|---|---|---|---|
| 1 | 4–5 | 90–95% | 4–4,5 mm (6 mm a 0 °C) | folhosos, flores, peixe fresco |
| 2 | 6–7 | 80–85% | 4–6 mm | carnes frescas, laticínios, frutas |
| **3** | **7–9** | **65–80%** | 3–4,5 mm | **cerveja, vinho/adega**, batata, cebola |
| 4 | 9–12 | 50–65% | 4 mm | salas de corte, doces |
| Congelados (−18 a −25 °C) | 6–8 | — | 8–10 mm | |
| Túneis (−30 a −40 °C) | 6–8 | — | 10–12 mm | |

**Comparação com o app** (`src/core/perfis.ts`, coluna DTD = T câmara − T evaporação, o mesmo DT):

| Perfil | App hoje | Bloco 6 | Diferença |
|---|---|---|---|
| Adega | 8–11 K (⚠ a confirmar, pendência 1) | 7–9 K (classe 3); 9–12 K já é classe 4 (50–65%) | O bloco dá a fonte que faltava. Os 8–11 K do app ficam entre as classes 3 e 4. Para a UR alvo de 60–65%, o miolo é ~8–10 K. Ver P1. |
| Câmara de resfriados | 3,9–7,3 K | 4–5 (classe 1) a 6–7 (classe 2) | Cobre as classes 1 e 2. Coerente. |
| Câmara de congelados | 3,9–7,3 K | 6–8 K | O app aceita DT mais baixo e recusa 7,3 a 8 K. Ver P2. |

Aletas: só texto de ajuda na escolha (o app não escolhe modelo de evaporador).

### 2.2 Condensador remoto: rejeição total de calor (THR)

```
THR = Q_evap × Fator_THR          (ou, com a potência elétrica do compressor: THR = Q_evap + W_elet)
```

Fatores para compressor resfriado pela sucção, condensação a 43 °C, interpolados linearmente pela T de evaporação:

| T evap (°C) | −34,4 | −28,9 | −23,3 | −17,8 | −12,2 | −6,7 | −1,1 | +4,4 | +10,0 |
|---|---|---|---|---|---|---|---|---|---|
| Fator | 1,47 | 1,42 | 1,37 | 1,32 | 1,28 | 1,24 | 1,20 | 1,17 | 1,14 |

(Os pontos são −30, −20, …, +50 °F.)

⚠ **Conferência:** o fator implica um COP de 1/(fator − 1). Comparando com o COP de Carnot entre T_evap e 43 °C:

| T evap | Fator | COP implícito | COP de Carnot | % de Carnot |
|---|---|---|---|---|
| −34,4 °C | 1,47 | 2,13 | 3,08 | 69% |
| −17,8 °C | 1,32 | 3,12 | 4,20 | 74% |
| +10,0 °C | 1,14 | 7,14 | 8,58 | 83% |

Compressores herméticos reais ficam bem abaixo disso (tipicamente 40 a 60% de Carnot). Fatores baixos **subdimensionam o condensador**. Talvez a tabela seja da coluna de compressor aberto (o calor do motor não vai para o fluido) ou de outra temperatura de condensação. Ver P3. Até a conferência, a regra proposta é:

- Com W_elet do catálogo do compressor: THR = **o maior** entre Q × fator e Q + W_elet (aviso quando divergirem mais de 10%).
- Sem W_elet: Q × fator, com aviso "fator a conferir".
- T evap fora de −34,4 a +10 °C: erro. Condensação ≠ 43 °C: aviso de que o fator é de 43 °C.

### 2.3 Temperatura ambiente na condensadora (derating)

Referência R-404A, base 27 °C = 100%:

| T ambiente | Capacidade |
|---|---|
| 27 °C | 100% |
| 32 °C | ~93,2% |
| 38 °C | ~85% |
| 43 °C | ~77,5–78,2% (o app usa 77,5%, o lado conservador) |

A queda é praticamente linear (1,38% por K reproduz os pontos com erro de 0,3 ponto percentual). O app interpola entre os pontos. Abaixo de 27 °C, 100% (não aumenta). Acima de 43 °C, erro. Com outro fluido que não o R-404A, aviso "derating de referência R-404A".

Capacidade corrigida = capacidade de catálogo × fator ambiente. Use a T ambiente de projeto (clima de verão 0,4% do Bloco 4, ou a T medida no nicho da condensadora, a maior das duas).

### 2.4 Altitude (trocadores a ar, Heatcraft)

| Altitude | Fator | Capacidade |
|---|---|---|
| 0 m | 1,00 | 100% |
| 305 m | 1,02 | 98,0% |
| 610 m | 1,05 | 95,2% |
| 914 m | 1,07 | 93,5% |
| 1.219 m | 1,10 | 90,9% |
| 1.524 m | 1,12 | 89,3% |
| 1.829 m | 1,15 | 87,0% |
| 2.134 m | 1,17 | 85,5% |

Conferência: capacidade = 1/fator em todas as linhas ✓. Interpolação linear. Acima de 2.134 m, erro ("consulte o fabricante"). Vale para evaporador e condensador a ar. A altitude vem do mesmo campo que o app já usa para a pressão atmosférica (`src/core/unidades.ts`).

### 2.5 Compressor: margem de seleção

⚠ **As duas faixas do bloco não batem entre si:**

- "Operar em 70–85% da capacidade nominal" dá razão selecionado/requerido de 1/0,85 a 1/0,70 = **1,18 a 1,43**.
- "Razão selecionado/requerido de 1,05 a 1,30" dá carga de 1/1,30 a 1/1,05 = **77 a 95%** da nominal.

Leitura proposta (P8): são duas coisas diferentes.

- **70–85%** é o tempo de funcionamento no dia (17 a 20 h de 24). Ele **já está no t_op** do fechamento da F-002 e não deve entrar de novo.
- **1,05–1,30** é a margem entre a capacidade do compressor **no ponto de projeto** (T_evap e T_cond, já corrigida pelo ambiente) e o q_req (que já tem FS e t_op).

| Razão capacidade / q_req | Nível | Texto |
|---|---|---|
| < 1,00 | erro | "O compressor não atende a carga." |
| 1,00–1,05 | aviso | "Sem folga: qualquer sujeira no condensador derruba a capacidade." |
| 1,05–1,30 | ok | |
| > 1,30 | aviso | "Superdimensionado: ciclo curto e, em adega, perda de controle da umidade." |

**Trava T13 (nova):** FS só no fechamento (T5 da F-002), tempo de funcionamento só no t_op, margem só na escolha do compressor. As três não se multiplicam na mesma conta.

Para adega, a F-002 já limita o FS a 10%. A margem de até 1,30 por cima disso pode levar ao ciclo curto que o FS baixo quer evitar; a **sugestão** é limitar a margem a 1,15 em adega (P9).

### 2.6 Ordem das correções na escolha

Tudo isto vale **só na seleção**. Nada entra em q_req (trava **T14**, que estende a T4 da F-002).

```
Evaporador:  Cap_catálogo ≥ q_req / (1 − redução_degelo) × (DT_catálogo / DT_projeto) × Fator_altitude
Condensador: Cap_catálogo ≥ THR × Fator_altitude / fração_ambiente
Compressor:  1,05 ≤ Cap_ponto_de_projeto / q_req ≤ 1,30   (adega: ≤ 1,15, se P9 for aprovada)
```

A memória de cálculo mostra cada fator separado, na ordem.

---

## 3. Faixas W/m³ (só conferência)

O app calcula q_req / V e compara. **Nunca substitui o cálculo**, só avisa ("o resultado está fora do esperado para este tipo; confira as entradas").

| Tipo | W/m³ |
|---|---|
| Adega bem isolada, sem vidro | 36–47 |
| Adega com paredes de vidro | +30% a +100% → 47–94 |
| Câmara pequena de resfriados (< 500 m³) | 60–100 |
| Câmara pequena de congelados (estocagem) | 50–90 |
| Câmara grande de congelados (> 500–2.000 m³) | 15–20 |
| Túnel de congelamento rápido | não se aplica (sem aviso) |

Conferência cruzada com a seção 1.4: com 600 garrafas a 42–78 garrafas/m³ (7,7 a 14,3 m³) e UA = 20,3 W/K com 19 K de diferença (32 → 13 °C), só a transmissão dá 27 a 50 W/m³. Está na mesma ordem dos 36–47 W/m³ ✓.

Faltam no bloco: câmara grande de resfriados e a fronteira exata entre "pequena" e "grande" em congelados (500 ou 2.000 m³). Sem faixa, o app não avisa. Ver P10.

---

## 4. Pull-down de comissionamento (câmara nova de congelados com piso de concreto)

Antes de carregar produto:

1. Baixar no máximo **0,5 °C/h** até **+1 °C**.
2. Manter entre **0 e +2 °C por 3 dias** (72 h). Portas 50% abertas nos 2 primeiros dias e fechadas no 3º.
3. Baixar no máximo **0,33 °C/h** até o setpoint final.

O app monta a escala pela T inicial e pelo setpoint e mostra o total. Os **216 h (9 dias)** do bloco são o resultado típico, não uma constante.

| T inicial → setpoint | Etapa 1 | Etapa 2 | Etapa 3 | Total |
|---|---|---|---|---|
| 30 °C → −25 °C | 58 h | 72 h | 79 h | 209 h (8,7 dias) |
| 25 °C → −25 °C | 48 h | 72 h | 79 h | 199 h |
| 32 °C → −20 °C | 62 h | 72 h | 64 h | 198 h |

Só se aplica a câmara de congelados nova (ou reformada) com piso de concreto. Em resfriados, a tela não aparece. Saída: tabela hora a hora com o setpoint de cada etapa, para o técnico programar o controlador.

---

## 5. Normas aplicáveis no Brasil

| Norma | Assunto | Uso no app |
|---|---|---|
| ABNT NBR 16069:2018 (confirmada em 2023) | Segurança em sistemas frigoríficos | Texto de ajuda e lista de conferência |
| ABNT NBR 15220-2:2022 | Desempenho térmico: transmitância e resistências | Já é a fonte das resistências superficiais do Bloco 4 |
| ABNT NBR 16401-1:2024 | Ar-condicionado: projeto | Clima de projeto (Bloco 4) e etapa 2 (climatização) |
| ANVISA RDC 216/2004 | Boas práticas em serviços de alimentação | Texto de ajuda (temperaturas de guarda) |
| ANVISA RDC 275/2002 | Procedimentos operacionais padronizados | Texto de ajuda |
| RIISPOA / MAPA | Inspeção de produtos de origem animal | Texto de ajuda (frigoríficos sob inspeção) |
| PPCI / RTCBMRS 31/2025 | Segurança contra incêndio | Lista de conferência das câmaras negativas, abaixo |

Lista PPCI para câmaras (texto do bloco):

- Abertura antipânico por dentro.
- Alarme de pessoa presa.
- Válvula de compensação de pressão.
- Dreno aquecido nas câmaras negativas.

A RTCBMRS é do Corpo de Bombeiros do Rio Grande do Sul. Em outro estado, vale a instrução técnica do Corpo de Bombeiros local. As versões e anos das normas entram em [fontes.md](../fontes.md) como "a conferir" (P11).

---

## 6. Tipos de dados (TypeScript, proposta)

Locais previstos na seção 8 do [INDEX](../INDEX.md). Nomes em português, sem acento, como no resto do app.

```ts
// src/core/adega/microclima.ts
export type UsoAdega = 'guarda' | 'barricas' | 'servico_espumante' | 'servico_branco_rose'
  | 'servico_tinto_jovem' | 'servico_tinto_encorpado';
export interface FaixaAdega { t: [number, number]; tOtimo?: number; ur: [number, number]; urAceitavel?: [number, number] }
export const MICROCLIMA_ADEGA: Record<UsoAdega, FaixaAdega>;
export type TipoVinho = 'espumante_doce' | 'champanhe_brut' | 'champanhe_safrado' | 'branco_sobremesa'
  | 'branco_leve' | 'rose' | 'branco_encorpado' | 'tinto_leve' | 'tinto_medio' | 'tinto_encorpado'
  | 'jerez_fino' | 'porto_tawny' | 'porto_ruby_vintage';
export const SERVICO_VINHO: Record<TipoVinho, { nome: string; ideal_C: number; faixa_C: [number, number]; uso: UsoAdega }>;
export function sugerirSetpointServico(tipos: TipoVinho[]): { setpoint_C: number; avisos: Aviso[] };
export function conferirMicroclima(uso: UsoAdega, tC: number, urPct: number, oscilacaoK?: number, inverter?: boolean): Aviso[];

// src/core/adega/umidade.ts
export function aguaRemovida_kg_h(qSens_W: number, shr: number): { qLat_W: number; kg_h: number; memoria: string[] };

// src/core/adega/garrafas.ts
export type FormatoGarrafa = '750_leve' | '750_padrao' | '750_pesada' | 'magnum' | 'caixa12';
export const C_GARRAFA_kJ_K: Record<FormatoGarrafa, [number, number]>; // [mín, máx]
export function pontoCongelamentoVinho(abvPct: number): { tf_C: number; avisos: Aviso[] };
export function calcularReposicao(e: { n: number; formato: FormatoGarrafa; tEnt_C: number; ti_C: number; pullDown_h: number }): ResultadoParcela;
export function inercia(e: { cTotal_kJ_K: number; ua_W_K: number; t0_C: number; tAmb_C: number }): { tau_h: number; tempAposHoras(h: number): number; horasAte(tLimite_C: number): number };

// src/core/vidros/condensacao.ts
export type TipoVidro = 'monolitico' | 'laminado' | 'duplo_ar' | 'duplo_argonio' | 'lowe_ar' | 'lowe_argonio' | 'triplo_lowe_argonio';
export const U_VIDRO: Record<TipoVidro, number>;
export interface EntradaVidro {
  tInt_C: number; tExt_C: number;
  umidadeExt: EntradaUmidade;      // do Bloco 4 (UR, TBU ou orvalho)
  altitudeM?: number;
  vidro: TipoVidro | { u: number };
  hExt?: number;                   // padrão 7,7
  margemK?: number;                // padrão 2 (P4)
}
export interface ResultadoVidro {
  tSup_C: number; tOrv_C: number; margemK: number;
  resultado: 'seco' | 'limite' | 'condensa';
  urMaximaSala: number;            // maior UR sem condensar nesta T de sala
  vidroMinimo?: TipoVidro;         // o mais simples que passa
  memoria: string[]; avisos: Aviso[];
}
export function verificarCondensacao(e: EntradaVidro): ResultadoVidro;

// src/core/selecao/
export function classeEvaporador(dtK: number): 1 | 2 | 3 | 4 | null;
export function capacidadeCatalogoEvaporador(qReq_kW: number, dtCatalogo: number, dtProjeto: number): number;
export function fatorTHR(tEvap_C: number): number;          // interpola; erro fora da tabela
export function calcularTHR(qEvap_kW: number, tEvap_C: number, wElet_kW?: number): { thr_kW: number; memoria: string[]; avisos: Aviso[] };
export function fracaoAmbiente(tAmb_C: number): number;     // 1,00 a 0,775
export function fatorAltitude(altitudeM: number): number;   // 1,00 a 1,17
export function conferirMargemCompressor(cap_kW: number, qReq_kW: number, perfil: PerfilCamara): Aviso[];

// src/core/selecao/benchmark.ts
export function conferirWm3(qReq_kW: number, volume_m3: number, tipo: TipoBenchmark, comVidro?: boolean): Aviso[];

// src/core/comissionamento/pulldown.ts
export function escalaPullDown(t0_C: number, setpoint_C: number): { etapas: { de: number; ate: number; horas: number; texto: string }[]; total_h: number };
```

---

## 7. Testes previstos (quando houver código)

| Teste | Entrada | Esperado |
|---|---|---|
| SHR conforto | 336,6 W, SHR 0,75 | 112,2 W; 0,165 kg/h |
| SHR adega | 336,6 W, SHR 0,92 | 29,3 W; 0,043 kg/h |
| Garrafa padrão | 0,75 kg + 0,50 kg | 3,27 kJ/K |
| Congelamento | 12% vol. | −5,0 °C (igual a `produtos.json`) |
| Reposição | 120 garrafas, 25 → 13 °C, n = 24 h | 4.709 kJ/dia; 54,5 W |
| Inércia | 600 garrafas, τ 26,8 h, 13 → 24 °C | +2,2 K em 6 h; +4,0 K em 12 h |
| Vidro Low-E argônio | 32 °C/75%, adega 13 °C | T_s 29,0 °C; orvalho 27,0 °C; seco |
| Vidro duplo ar | 30 °C/75%, adega 13 °C | T_s 23,8 °C; orvalho 25,1 °C; condensa |
| Vidro monolítico | 24 °C/50%, adega 13 °C | seco (a frase "sua sempre" não vira regra) |
| THR | −17,8 °C, 10 kW | 13,2 kW; com W_elet = 5 kW → 15 kW (o maior) |
| Altitude | 762 m | interpolado entre 1,05 e 1,07 = 1,06 |
| Ambiente | 35 °C | 89,1% (meio caminho entre 93,2% e 85%) |
| Margem | adega, 1,25 | aviso se P9 aprovada; ok se não |
| Pull-down | 30 → −25 °C | 58 + 72 + 79 h = 209 h |
| T12 | garrafas + `vinho_seco` no mesmo projeto | erro |
| Serviço, champanhe | tipo `champanhe_brut` | setpoint sugerido 6 °C; aviso acima de 8 °C |
| Serviço, vários tipos | `champanhe_brut` + `tinto_encorpado` | sugere 6 °C e avisa que o tinto precisa esquentar até 16–18 °C |

---

## 8. Pendências desta parte

Estão na ficha [F-007](../fichas/F-007-adegas-selecao-equipamentos-normas.md#pendências-p) (P1 a P12) e em [pendencias.md](../pendencias.md).
