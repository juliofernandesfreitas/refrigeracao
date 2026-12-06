# F-003 · Expansão por dispositivo, fluidos, CO₂ transcrítico, envelope do compressor e óleo POE (Bloco 2 de 6)

- **Fonte:** texto "Bloco 2 de 6 — Base teórica: expansão, fluidos, CO₂ transcrítico e limites do compressor/POE", enviado pelo Júlio. A análise foi feita em outra sessão, que comparou o bloco com o código e com a tabela CoolProp do app; esta ficha só passa para o repositório o que saiu dela.
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Analisada (só especificação; nenhum código alterado)

Cruza com: `src/core/perfis.ts`, `src/core/diagnostico.ts`, `src/core/linhaLiquido.ts`, `src/data/saturacao.json`. Também com a [F-001](F-001-expansao-vet-orificio.md) (expansão) e a [F-004](F-004-matriz-falhas-gnc-protocolo.md) (matriz de falhas).

## O que diz (resumo)

1. **Carga por tipo de expansão:**
   - **Capilar ou orifício:** carga pelo SA alvo = (3·TBU interno − TBS externo − 8,89)/2. Abaixo de 2,8 K o sistema está fora da janela de carga; nunca carregar até o SA chegar perto de zero.
   - **VET sem reservatório (AC):** SA do evaporador 5–7 K (faixa útil 4–14 K), SA total 8–17 K, SR 3–8 K (alvo do fabricante ± 1,7 K). Carga pelo SR.
   - **VET com reservatório:** média temperatura com SA evap 3–6 K; baixa temperatura com SA evap 1–3 K; SA total 8–17 K. SR natural de 0–3 K. **Nunca** carregar buscando SR de 6–8 K: inunda o condensador. Carga por massa ou visor limpo a plena carga.
   - **Instalação da VET:**
     - equalização externa com distribuidor ou com queda de pressão relevante ("~2,4 bar");
     - bulbo com abraçadeira metálica e isolamento ≥ 20 mm, na posição de 1 a 4 h (até 22 mm) ou 4/8 h (acima), nunca 6 h;
     - ajuste de no máximo 1/4 de volta a cada 15 min;
     - teste térmico do bulbo.
   - **VEE:** motor de passo (0–480 ou 0–2.000 pulsos) ou AKV, com controle PID ou MSS. SA evap 3–6 K; SA total mínimo seguro ≥ 5–6 K.
   - **Inverter / multi-split / VRF:**
     - é **proibido** diagnosticar ou carregar pelo manômetro com a frequência modulando: carga por massa (balança ≤ 20 g) e conferência em modo teste por ~20 min;
     - VEE quase aberta (400–480 pulsos) + SA de descarga > 30–35 K + SR < 3 K = falta de fluido ou restrição;
     - VEE quase fechada = excesso, pouco ar interno ou termistor com defeito;
     - IPM > 85–95 °C ou desequilíbrio de fases > 2% reduzem a frequência sem avisar.
2. **Perda na subida da linha de líquido:** ΔSR = ρ·g·Δz / (dP/dT) na bolha. Tabela por 10 m a 40 °C. Bolhas isoladas no visor não provam falta de fluido.
3. **ASHRAE 34 e CO₂:**
   - classes A1, A2L, A3 e B2L (R-717: tóxico, IDLH 300 ppm, ataca cobre, latão e zinco);
   - R-744: ponto triplo −56,6 °C / 5,18 bar abs e ponto crítico 31,0 °C / 73,8 bar abs;
   - acima do ponto crítico (transcrítico) não há condensação nem SR. Pressão ótima P_opt por Kauf (1999): 2,6·T_amb + 7,54 bar abs; Liao (2000) e Sarkar (2004) a conferir.
4. **Envelope do compressor e óleo POE:**
   - **descarga (15 cm, isolado):** 130 °C (Danfoss NTZ/MTZ), 135 °C (Copeland scroll EVH/EVM), 107 °C (hermético de refrigeração; 104 °C em R-448A/449A);
   - **cárter:** ≤ 93 °C;
   - **parafuso Bitzer:** injeção líquida a 100 °C e óleo entrando < 60 °C;
   - **SA de descarga mínimo:** > 15 K contínuo (Danfoss); ≥ 20 K, ou ≥ 30 K em fluidos de alto expoente (Bitzer);
   - **cárter − sucção:** ≥ 27 K contínuo, nunca < 14 K nem por mais de 2 min em degelo;
   - **óleo − evaporação:** > 10 K. Resistência de cárter ligada ≥ 12 h antes da primeira partida;
   - **SA máximo na sucção:** ≤ 30 K;
   - **POE:** absorve ~2.500 ppm de água; alvo < 50–100 ppm no óleo e < 10 ppm na linha de líquido; TAN < 0,03 (crítico 0,05 mg KOH/g);
   - **vácuo:** ≤ 500 mícrons com decaimento; parar perto de 1.000 mícrons indica umidade presa no óleo.

## Comparação com o app hoje

### Igual ao app (nada a mudar)

| Regra do bloco 2 | Onde está |
|---|---|
| SA alvo e bloqueio abaixo de 2,8 K (a conversão de °F para °C bate) | `saAlvoCalculado`, `SA_ALVO_MINIMO`, alerta em `alertas()` |
| Faixas de AC com VET e de média/baixa temperatura com reservatório | `PERFIS_PADRAO` |
| Descarga 107 / 130 / 135 °C e 104 °C em R-448A/449A | `COMPRESSORES`, `limiteDescarga()` |
| SA de descarga ≥ 30 K (alto expoente) ou ≥ 20 K, com a mesma lista de fluidos | `ALTO_EXPOENTE`, `saDescargaMinimo()` |
| SA na sucção > 30 K | `alertas()` |
| Teste térmico do bulbo | textos de `vet_fechada` e `vet_aberta` |
| Classes ASHRAE 34 | campo `classe` em `saturacao.json` |
| Perda hidrostática na linha de líquido | `linhaLiquido.ts`, com a densidade real do CoolProp |

### Tabela de perda por 10 m (líquido a 40 °C)

| Fluido | App | Bloco 2 |
|---|---|---|
| R-134a | 4,31 | 4,13 |
| R-600a | 3,88 | 3,74 |
| R-22 | 3,04 | 2,96 |
| R-407C | 2,51 | 2,52 |
| R-404A | 2,20 | 2,16 |
| R-410A | 1,65 | 1,62 |
| R-454B | 1,64 | 1,61 |
| R-32 | 1,47 | 1,45 |
| R-290 | 1,47 | 1,45 |
| R-717 | 1,34 | 1,32 |

A diferença (0,02 a 0,18 K) vem do método: o bloco usa a derivada dP/dT num ponto, e o app resolve a coluna de 10 m inteira, que é mais correto. **Proposta:** não gravar a tabela no código; usar como referência num teste de `linhaLiquido.test.ts`, com 5% de tolerância.

### Diferente do app (regras novas propostas)

| # | Condição | Saída |
|---|---|---|
| D1 | Com reservatório e SR > 3 K, sem sub-resfriador | Atenção: possível excesso inundando o condensador; nunca carregar buscando SR de 6 a 8 K |
| D2 | AC com VET: SA evap dentro da faixa útil 4–14 K, mas fora do alvo 5–7 K | Atenção: fora do alvo, dentro da faixa útil; ajuste de no máximo 1/4 de volta e espera de 15 min (toca na pendência F-001 P2) |
| D3 | VEE com SA total < 5 K | Atenção (abaixo de 3 K continua crítico) |
| D4 | Inverter sem modo teste, ou com menos de 20 min | **Não mostrar hipóteses de carga**; só os cálculos e "carga só por massa na balança (≤ 20 g)". Hoje só há um aviso |
| D5 | Inverter: abertura da VEE ≥ 0,83, SA de descarga > 30 K e SR < 3 K, os três juntos | Reforça falta de fluido ou restrição (+3) |
| D6 | Inverter: abertura da VEE ≤ 0,2 (provisório) | Reforça excesso ou pouco ar no evaporador; "confira os termistores" |
| D7 | IPM ≥ 85 °C / ≥ 95 °C | Atenção / crítico: a frequência cai sem avisar e as leituras deixam de valer como plena carga |
| D8 | Desequilíbrio de fases > 2% | Atenção, pelo mesmo motivo |
| D9 | SA de descarga abaixo do mínimo contínuo do fabricante (Danfoss 15 K) | Crítico; entre esse valor e 20/30 K continua atenção |
| D10 | Cárter − sucção < 14 K / < 27 K | Crítico (retorno de líquido) / atenção |
| D11 | Cárter > 93 °C | Crítico |
| D12 | Óleo − evaporação < 10 K | Atenção (óleo diluído) |
| D13 | Parafuso com descarga ≥ 100 °C | Informação: a injeção de líquido deve estar aberta; óleo entrando ≥ 60 °C = atenção |
| D14 | R-744 com baixa ≤ 5,18 bar abs | Crítico: gelo seco; evaporação abaixo de −50 °C = atenção |
| D15 | R-744 com alta > 73,77 bar abs | Modo transcrítico: SR, CTOA e SA de descarga ficam sem valor; comparar a alta com P_opt (Liao com saída do gas cooler e evaporação; senão Kauf com o ar). Fora da tolerância = "válvula de alta (HPV) fora do ótimo". Hoje só avisa "acima do ponto crítico" |
| D16 | R-717 | Atenção fixa: tóxico (IDLH 300 ppm); não usar cobre, latão nem zinco |
| D17 | Desnível da linha de líquido informado e flash gas calculado | Crítico: flash gas antes da válvula. Liga o `linhaLiquido.ts` ao diagnóstico |
| D18 | Texto da falha "falta de fluido" | Acrescentar: "bolhas isoladas no visor não provam falta de fluido (filtro, subida vertical, SR baixo)". Hoje esse texto só aparece com reservatório |

**Leituras novas (opcionais):** temperatura do cárter, temperatura do óleo, saída do gas cooler, passos da VEE e passos máximos, temperatura do IPM, desequilíbrio de fases, modo teste e minutos em modo teste, desnível da linha de líquido.

**Mudanças em `perfis.ts` (esboço):**
- campo `metodoCarga` (`sa_alvo`, `sr`, `massa_visor`, `massa_modo_teste`);
- faixa útil do SA evap (`saEvapUtil`);
- controle da VEE (`pid` ou `mss`);
- perfil novo "Refrigeração com VEE/AKV, rotação fixa" (SA evap 3–6, SA total 6–17, SR 0–3, com reservatório);
- envelope do compressor com cárter, SA de descarga mínimo contínuo, SA máximo na sucção, RGT, injeção líquida e óleo do parafuso;
- constantes de proteção do óleo, de POE e vácuo, de inverter e do R-744.

## Pontos a conferir antes de implementar

1. **"~2,4 bar" para exigir equalização externa** parece erro de unidade: o critério de fabricante costuma ser de décimos de bar (2,4 psi ≈ 0,17 bar). Conferir na fonte.
2. **SA de descarga > 30–35 K como sinal de falta de fluido no inverter** coincide com o mínimo Bitzer de 30 K para R-410A. Por isso D5 só vale com as três condições juntas.
3. **Danfoss (15 K) × Bitzer (20/30 K):** resolvido em dois níveis (D9). Confirmar se os 15 K valem para outros fabricantes.
4. **Faltam valores:**
   - RGT máximo por compressor;
   - limite de descarga do parafuso Bitzer;
   - limiar de "VEE quase fechada" (0,2 provisório);
   - se o desequilíbrio de 2% é de tensão ou de corrente (NEMA usa tensão);
   - tolerância do desvio de P_opt (±3 bar provisório);
   - critério de aprovação do teste de decaimento do vácuo.
5. **D2 × pendência F-001 P2:** decidir se o SA classifica pela faixa útil ou pelo alvo.
6. **D4 muda o comportamento atual:** hoje o inverter só ganha aviso. A proposta é tirar as hipóteses de carga.

### Pressão ótima do CO₂ (R-744)

| Correlação | Situação |
|---|---|
| Kauf (1999) | P_opt = 2,6·T_amb + 7,54 (bar abs). Fórmula completa; falta a faixa de validade |
| Liao, Zhao & Jakobsen (2000), Appl. Therm. Eng. 20:831–841 | P_opt = (2,778 − 0,0157·t_e)·t_gc + (0,381·t_e − 9,34), com t_e = evaporação e t_gc = saída do gas cooler (°C), válida para −10 < t_e < 20 °C. Confirmada só em fonte secundária; falta a unidade escrita (bar é inferido) e a faixa de t_gc |
| Sarkar, Bhattacharyya & Gopal (2004), IJR 27(8):830–838 | **Não confirmada.** Não entra no app até ser conferida no artigo (que trata de bomba de calor com aquecimento e resfriamento simultâneos) |

Kauf usa o ar ambiente; Liao e Sarkar usam a saída do gas cooler. P_opt é absoluta: o app converte a leitura do manômetro antes de comparar.

## Decisão do Júlio

(pendente)
