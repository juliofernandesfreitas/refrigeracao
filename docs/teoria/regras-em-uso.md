# Regras em uso no app (versão 0.1.x)

Tudo o que o app calcula hoje, com a fonte e o lugar no código. Use esta lista para conferir: se algum número estiver errado para o seu campo, mande a correção. **Nada aqui muda sem aprovação do Júlio.**

Fontes: **[F-001]** = ficha de dispositivos de expansão (aprovada em 2026-12-04); **[T]** = PDF "Termodinâmica e Diagnóstico em Refrigeração" (especificação aprovada em 2026-12-04); **[CP]** = CoolProp; **[F]** = fabricante (Bitzer, Danfoss, Copeland), via [T].

## 1. Pressão e saturação

| Regra | Valor | Fonte | Código |
|---|---|---|---|
| Tabela P×T | CoolProp, bolha e orvalho, 240 fluidos. −50 a 70 °C na maioria; ultrabaixa temperatura começa mais baixo e baixa pressão vai a 120 °C ([lista e fontes](fluidos-fontes.md)) | [CP] | `tools/gerar_tabelas.py`, `src/data/saturacao.json` |
| Conferência da tabela | Diferença < 0,35 K contra a tabela em bar(g) do material | [T] | `tests/saturacao.test.ts` |
| Conferência dos fluidos incluídos em 2026-12-24 | Contra uma segunda tabela publicada: até 1,25 K passa, de 1,25 a 2,3 K entra com aviso, acima disso fica de fora | [fluidos-fontes](fluidos-fontes.md) | `tools/fluidos_conferencia.py`, `tests/fluidos-todos.test.ts` |
| Pressão atmosférica pela altitude | P = 101,325 × (1 − 2,25577·10⁻⁵ × h)^5,25588 kPa | atmosfera padrão | `src/core/unidades.ts` |
| Manômetro (analógico e digital) | Absoluta = leitura + atmosfera local | [T] | `src/core/unidades.ts` |
| Evaporação | Orvalho na pressão de baixa | [T] | `src/core/diagnostico.ts` |
| SA de descarga | Usa orvalho na pressão de alta | [T] | idem |
| SR | Usa bolha na pressão de alta | [T] | idem |
| CTOA em mistura | Média entre bolha e orvalho na alta | [T] | idem |

Fora da tabela: CO₂ transcrítico e os fluidos sem dado confiável listados em [fluidos-fontes](fluidos-fontes.md).

## 2. Grandezas calculadas

| Grandeza | Fórmula |
|---|---|
| SA total | T sucção no compressor − T evaporação |
| SA do evaporador | T saída do evaporador − T evaporação |
| SR | T condensação (bolha) − T linha de líquido |
| CTOA | T condensação − T ar de entrada do condensador |
| Approach | T linha de líquido − T ar de entrada do condensador |
| SA de descarga | T descarga − T condensação (orvalho) |
| DTD | T ar de retorno (ou câmara) − T evaporação |
| ΔT do ar | T retorno − T insuflamento |
| Queda no filtro | T entrada − T saída do filtro secador |
| SA alvo (capilar) | (3 × TBU retorno − TBS externo − 8,89) / 2; não usa se < 2,8 K (e avisa) |
| SR na entrada da válvula | SR medido − [T bolha(P alta) − T bolha(P alta − ρ·g·Δz − perdas)], com ρ do líquido saturado (CoolProp). Mais › SR na entrada da válvula [F-001] |

## 3. Faixas por tipo de sistema (K, todas editáveis no app)

Código: `src/core/perfis.ts`. Fonte: [T].

| Perfil | SA evap | SA total | SR | DTD | CTOA | ΔT ar |
|---|---|---|---|---|---|---|
| AC capilar/orifício | — | 5–12 | 3–8 | 16,6–22,2 | 8,3–16,7 | 9,4–11,7 |
| AC com VET | 5–7 | 8–17 | 3–8 | 16,6–22,2 | 8,3–16,7 | 9,4–11,7 |
| Inverter / multi / VRF | 3–6 | 5–30 | 3–8 | 16,6–22,2 | 8,3–12,2 | 9,4–11,7 |
| Refrig. média (−18 a 0 °C) | 3–6 | 8–17 | 0–3 | 3,9–7,3 | 8,3–11,1 | — |
| Refrig. baixa (< −18 °C) | 1–3 | 8–17 | 0–3 | 3,9–7,3 | 5,6–8,3 | — |
| Câmara fria de resfriados (0 a +10 °C) | 3–6 | 8–17 | 0–3 | 3,9–7,3 | 8,3–11,1 | — |
| Câmara fria de congelados (−18 a −25 °C) | 1–3 | 8–17 | 0–3 | 3,9–7,3 | 5,6–8,3 | — |
| Adega (12 a 14 °C) | 4–7 | 8–17 | 3–8 | 8–11 ⚠ | 8,3–11,1 | — |

As câmaras frias copiam as faixas de média e baixa temperatura (aprovado pelo Júlio em 2026-12-05).

Regras de escolha da faixa de SA: em capilar com TBU e TBS medidos, usa SA alvo ± 3 K (⚠ a confirmar); em válvula, usa SA do evaporador se medido, senão SA total.

## 4. Como o app lê cada indicador

| Indicador | Regra |
|---|---|
| Pressão de baixa | Pelo DTD: DTD alto = baixa baixa; DTD baixo = baixa alta |
| Pressão de alta | Pelo CTOA |
| Corrente | < 60% da nominal = baixa; > 100% = alta |
| Causas mostradas | Até 3, só com pontuação ≥ 40% na matriz de falhas |

## 5. Matriz de falhas

Código: `src/core/diagnostico.ts`. Fonte: [T]. B = baixo, N = normal, A = alto, "BN"/"NA" = aceita os dois.

| Falha | P baixa | P alta | SA | SR | Corrente | ΔT ar |
|---|---|---|---|---|---|---|
| Falta de fluido | B | B | A | B | BN | BN |
| Excesso de fluido | NA | A | B (capilar) / BN | A | NA | BN |
| Restrição na linha de líquido | B | BN | A | A | BN | BN |
| Pouco ar no evaporador | B | BN | B (capilar) / BN | BN | BN | A |
| Pouco ar no condensador | NA | A | NA (capilar) / N | — | A | BN |
| Não condensáveis | NA | A | N | A | NA | BN |
| VET fechada / bulbo sem carga (só válvula) | B | BN [F-001] | A | NA | B | B |
| VET aberta / bulbo solto (só válvula) | A | BN | B | BN | NA | BN |
| Compressor ineficiente | A | B | NA | — | B | B |
| Carga térmica alta | A | A | A | N | A | — |

### 5.1 Contestar uma falha (aprovado pelo Júlio em 2026-12-08)

Código: `src/core/contestacao.ts`. Lista completa das 22 conferências e das leituras duvidosas no documento [Contestar hipóteses do diagnóstico](https://claude.ai/artifact/HYemJ9f1BygqngMk3tfwob).

| Regra | Valor |
|---|---|
| Descarta | A falha sai da lista e vai para "Descartadas por você" |
| Enfraquece / Reforça | −30 / +30 pontos de 100 na nota da falha |
| Confirma | A falha vai para o topo, mesmo com as leituras normais |
| Confirma e descarta juntos | Não descarta; avisa para conferir as duas |
| Visor (cheio ou com bolhas) | Não mexe em sistema com reservatório |
| Teste do bulbo que responde | Só enfraquece a VET fechada (equalização entupida e orifício sujo dão o mesmo sintoma) |
| Leitura duvidosa | Sai da conta; pressões duvidosas tiram também SA e SR |
| Validade | Até limpar as leituras; vale também para os avisos de 5 minutos da gravação |
| Debater com IA | A IA escolhida recebe leituras, contas, faixas, hipóteses e o que foi conferido (`src/core/debate.ts`); responde, diz o que medir e sugere conferências. A lista só muda quando o técnico toca em Marcar. Instruções da IA em `netlify/ia/debate.ts` |

## 6. Alertas

| Alerta | Limite | Fonte |
|---|---|---|
| Fora da janela de carga (capilar) | SA alvo < 2,8 K: não adicionar fluido | [F-001] |
| Retorno de líquido | SA total < 3 K (crítico) | [T] |
| Motor esfria pouco | SA total > 30 K | [T] |
| Descarga alta | > 107 °C hermético de refrigeração (104 °C com R-448A/R-449A); > 130 °C alternativo/scroll Danfoss; > 135 °C scroll Copeland | [F] |
| Óleo diluído | SA de descarga < 30 K (R-744, R-407A/C/F, R-410A, R-22, R-717) ou < 20 K (demais) | [F] Bitzer |
| Problema sério no lado de alta | CTOA > 19 K | [T] |
| Restrição no filtro | Queda > 2 K | [T] |
| Inverter | Medir em frequência fixa (modo teste ~20 min) | [T] |
| Com reservatório | Não carregar pelo SR; bolha no visor não prova falta | [T] |
| Adega úmida | DTD < 5 K (risco de mofo) | [T] |
| Pressão estática (não condensáveis) | Suspeita se T saturação − T ponto mais frio > 1,7 K | [T] |
| Flash gas antes da válvula | SR na entrada da válvula ≤ 0 | [F-001] |

## 7. Simulador frigorífico (Etapa 1, só domínio, ainda sem tela)

Fonte: **[J]** = pedido do Júlio em 2026-12-05 (regras de desempate). Código: `src/core/simulador/`. O simulador não tem conta própria: SH, SC, ΔT do filtro e CTOA vêm de `calcular()` e "alto/baixo" vem das faixas da seção 3.

| Ordem | Regra | Cenário | Fonte |
|---|---|---|---|
| 1 | SH total < 3 K | Retorno de líquido (crítico no compressor, geada na sucção) | [J], [T] |
| 2 | Ventilador do condensador parado, ou CTOA acima da faixa | Condensador sujo (alerta secundário de descarga no compressor) | [J] |
| 3 | SH alto + SC baixo (VET e VEE), ou SH alto (capilar e orifício fixo) | Falta de gás | [J] |
| 4 | SH alto + SC alto + ΔT do filtro > 2 K | Filtro secador obstruído (geada no filtro, flash gas depois dele) | [J] |
| 5 | SH alto + SC alto + ΔT do filtro ≤ 2 K (ou não medido) | Orifício / expansão restrita | [J] |
| 6 | VET com carga do orifício < 70% | Efeito hunting | [J] |
| 7 | Tudo normal | Ciclo normal | — |

A confirmar com o Júlio: a ordem 1 → 2 → 3 (condensação alta antes do SH alto, porque falta de gás tem a alta baixa); leituras que não caem em nenhuma regra mostram o ciclo normal com aviso; lista de compressores atípicos (scroll semi-hermético, centrífugo hermético, rotativo e linear fora do hermético, palhetas semi-hermético).

## 8. Simulador frigorífico (Etapa 2, textos e presets, ainda sem tela)

Código: `src/core/simulador/model/equipmentPreset.ts` (6 presets) e `src/core/simulador/catalogo/` (33 itens do catálogo, 7 banners, 7 estados físicos). As faixas citadas nos textos reaproveitam as da seção 3 (perfis) e os limites do mapeador (SH < 3 K, ΔT do filtro > 2 K, carga do orifício < 70%). A confirmar com o Júlio: faixas típicas que não vêm dos perfis (parafuso 5 a 10 K de SH, centrífugo 0,5 a 2 K, diferencial dos pressostatos, queda de 1 K na solenoide), fluidos dos presets (R-32, R-404A, R-507A, R-134a, R-600a) e orifícios padrão da VET (03 e 04). Geladeira doméstica ainda não tem perfil de faixas no app; o chiller usa o perfil de VEE.

## 9. Simulador frigorífico (Etapa 3, desenho em Canvas, ainda sem tela no app)

Fonte: **[J]** = pedido do Júlio em 2026-12-05 (Etapa 3). Código: `src/ui/simulador/canvas/` (`SimulatorColorTokens`, `SerpentineRenderer`, `LineComponentsRenderer`, `RefrigerationCanvas`). O desenho não faz conta própria: o estado físico em cada ponto vem do `CircuitPathSampler` (seção 7). Prévias só no `npm run dev`, em `/src/ui/simulador/canvas/preview.html`.

| O quê | Como aparece no desenho | Fonte |
|---|---|---|
| Alerta, tema escuro | Zona quente (lado de alta) em verde-limão #D9FF00 e zona fria (lado de baixa) em vermelho #EF4444, com tracejado animado | [J] |
| Alerta, tema Clean (fundo claro) | Zona quente em magenta #A21CAF e zona fria em âmbar #F59E0B, sempre com borda escura #1E293B (leitura no sol) | [J] |
| Compressor | Zona quente (descarga); no retorno de líquido conta como zona fria (carcaça gelada) | [T] |
| Ponto de SC | Na saída do condensador, ANTES do tanque de líquido | [J], [T] |
| ΔT do filtro | Uma sonda na entrada e outra na saída do filtro secador | [J] |
| VET | Cartucho com o orifício (0X a 06); bulbo na sucção horizontal logo na saída do evaporador; equalização externa com tubo ligado à sucção depois do bulbo; equalização interna sem tubo | [J], [F-001] |
| VEE | Motor de passo na válvula e sensor S2 na saída do evaporador | [J] |
| Geada | 1º passe do evaporador (expansão restrita), linha de sucção (retorno de líquido) e carcaça do filtro obstruído | [J] |
| Ventilador do condensador | Parado, com X, no condensador sujo (aletas sujas) | [J] |
| Partículas | O vapor corre e o líquido anda a cerca de 1/3 da velocidade, então as partículas se juntam onde há líquido (escala comprimida, só visual) | — |

A confirmar com o Júlio: âmbar #F59E0B como cor da zona fria no Clean (o pedido cita "âmbar" sem o código); visor mostrando "seco" por padrão (nenhum cenário trata umidade); acumulador, separador de óleo e pressostatos só aparecem quando o equipamento (preset) os tem.

## 10. Simulador frigorífico (Etapa 4, compressores em corte, zoom e telas)

Fonte: **[J]** = pedido do Júlio em 2026-12-05 (Etapa 4). Código: `src/ui/simulador/canvas/CompressorRenderer.ts`, `ZoomSuave.ts`, `src/ui/simulador/components/` e `src/ui/simulador/SimulatorViewModel.ts` / `SimulatorScreen.tsx`. O simulador continua sem conta própria: o cenário do modo Diagnóstico sai do mapeador (seção 7) com as leituras do técnico.

| O quê | Como fica | Fonte |
|---|---|---|
| Compressor em corte | 7 princípios (pistão, rotativo de pistão rolante, palhetas, scroll, parafuso, centrífugo, linear) × 3 construções (hermético soldado com bornes; semi-hermético parafusado com caixa elétrica e visor de óleo; aberto com selo no eixo, volante, polia, correia andando e motor elétrico de fora) | [J] |
| Retorno de líquido | Gotas na câmara, óleo do cárter mais alto e espumando, mecanismo batendo, geada na base e selo LÍQUIDO! piscando na cor da zona fria | [J], [T] |
| Condensador sujo | Ondas de calor na descarga e selo QUENTE piscando na cor da zona quente (o alerta secundário da seção 7) | [J] |
| Zoom | Tocar numa peça (ou escolher no menu "Aproximar em" ou no sumário) aproxima com animação suave e moldura de foco; arrasto só com zoom (sem zoom o dedo rola a tela); pinça de 1× a 6×; botão fixo 100% | [J] |
| Cartão de inspeção | Compacto na base do desenho; o zoom enquadra a peça na parte de cima (30% da altura ficam para o cartão). "Ver tudo" abre a folha com Função, Onde medir, Faixas típicas e Sintomas de falha, ou só o texto simples no modo "Explicar ao Cliente" | [J] |
| Barra do manifold | Pressões convertidas para a unidade das configurações (só troca de escala: as duas são manométricas). Misturas com glide mostram orvalho (Dew) na evaporação e bolha (Bubble) na condensação | [J], [T] |
| Selo de inflamável | Todo fluido de classe 2L, 2 ou 3 (R-32 e R-454B: A2L; R-290 e R-600a: A3; R-717: B2L) | [J], ASHRAE 34 |
| Equipamento no modo Diagnóstico | Deduzido do perfil e do compressor das configurações: VEE → rotativo hermético com acumulador; capilar → rotativo hermético (scroll se Copeland); VET → hermético de refrigeração = alternativo hermético, Copeland = scroll, padrão = semi-hermético alternativo com reservatório ou scroll hermético sem | — |

A confirmar com o Júlio: o compressor deduzido do perfil no modo Diagnóstico (o app ainda não pergunta princípio e construção); selo também para A2L/A3 além do R-32 e R-290 citados no pedido; "Explicar ao Cliente" guardado no celular e valendo nos dois modos; o cartão do simulador entra no Resultado sem tirar o esquema "Onde olhar no sistema".

Ajustes da seção 7 em 2026-12-05 (especificação do simulador, seção 2.2): retorno de líquido marca compressor **e** expansão como críticos; falta de gás destaca linha de líquido, tanque e visor; geada na entrada do evaporador em falta de gás, orifício restrito e filtro obstruído; orifício fixo liga o acumulador de sucção; aviso de combinação rara compressor × expansão (centrífugo ou parafuso com capilar/orifício fixo; linear com VET/VEE), a confirmar com o Júlio.

## 11. Carga térmica de câmaras (só domínio, ainda sem tela)

Fonte: **[F-002]** (Bloco 5, valores do ASHRAE Handbook Refrigeration Ch. 19 e 24). Código: `src/core/cargaTermica/`. Catálogo: `src/data/produtos.json` (schema `src/data/produtos.schema.json`). Unidades internas: kJ por 24 h e kW. Transmissão e infiltração entram como valores informados.

| Parcela | Fórmula | Validações principais |
|---|---|---|
| Produto sem congelar | m·c₁·(t₁ − t_final) | massa ≥ 0; 0 < n ≤ 72 h; t_final ≥ t_i − 1 K |
| Produto congelando | m·c₁·(t₁ − t_f) + m·h_if + m·c₂·(t_f − t_final) | bloqueia produto que não pode congelar (cerveja, vinho, maçã) |
| Produto já congelado | m·c₂·(t₁ − t_final), sem latente | precisa de c₂ |
| Pull-down | q = Q/(3.600·n); por dia Q × 24/n | CF de 0,5 a 1,0 só na parte acima de t_f |
| Propriedades | catálogo → Siebel (X_w) → bloqueia | Siebel: c₁ = 0,837 + 3,349·X_w; c₂ = 0,84 + 1,26·X_w; h_if = 334·X_w; t_f = −2 °C |
| Embalagens | Σ m·c·ΔT, com o mesmo n | c do catálogo pelo máximo da faixa |
| Respiração | m_estoque × R × 0,0864 kJ/dia | R pelo máximo, log-linear entre pontos; aviso acima da tabela |
| Pessoas (câmara) | N × (272 − 6·t_i) × (1 ou 1,25) × h × 3,6 | só fora de adega |
| Pessoas (adega) | 97 / 117 / 145 W por atividade, com a parte latente | só em adega |
| Iluminação | W/m² × área × (1 ou 1,23) × h × 3,6 | aviso fora de 2–6 (LED), 10–16, 20–32 W/m² |
| Motores | A: P/η; B: P; C: P(1−η)/η | η 0,30–0,98; sem η usa 1.246 / 1.084 / 865 W/HP |
| Empilhadeiras | N × P × h × 3.600 | aviso fora de 3–5 kW |
| Anti-suor | portas × W × 24 × 3,6 | aviso fora de 50–100 (resfriado) ou 100–300 W (congelado) |
| Degelo explícito | Q₅ = P × t_deg × N × f_retido × 3.600; t_líq = 24 − N × (t_deg + t_gotejamento) | elétrico/gás quente precisam de P; ar/off-cycle P = 0; t_líq < 12 h bloqueia |

**Fechamento:**

- Implícito: q_req = (1 + FS) × Q_24h / (3.600 × t_op), sem Q₅.
- Explícito: q_req = (1 + FS) × (Q_24h + Q₅) / (3.600 × t_líq).
- Ventilador estimado (73,1 W/kW): q_req = (1 + FS) × E / [3.600 × (t − (1 + FS) × 0,0731 × h_v)], com h_v = 24 h (implícito) ou 24 − N·t_deg (explícito).
- Túnel por lote: q_req = (1 + FS) × [Q₃/(3.600·n) + demais cargas/86.400 + ventiladores]; degelo entre lotes, sem t_op.
- Evaporador: capacidade de catálogo ≥ q_req / (1 − redução), com redução de 3% (gás quente), 5% (elétrico), 8% (ar) ou 10% (off-cycle). Nunca entra em q_req.

| Perfil | FS recomendado | t_op recomendado | Bloqueia |
|---|---|---|---|
| Resfriados, degelo natural | 10–15% | 16–18 h | FS > 50% |
| Resfriados, elétrico ou gás quente | 10–15% | 18–22 h | FS > 50% |
| Congelados | 10–15% | 16–20 h | FS > 50% |
| Túnel | 10–50% | 16–20 h ou o lote | FS > 50% |
| Adega | 0–10% | 20–24 h | **FS > 10%** |

Travas contra dupla contagem (T1 a T11) e pendências na ficha [F-002](fichas/F-002-carga-termica-camara.md).

## 12. Temperatura dos vinhos (adega)

Fonte: **[F-007]**, seção 1.1.1 (temperaturas de sommelier, a conferir em P12). Código: `src/core/adega/vinhos.ts`. Telas: Mais › Temperatura dos vinhos e tipo de sistema Adega.

| Regra | Valor |
|---|---|
| Serviço por tipo | Espumante doce 5 (5–6); champanhe brut 6 (6–8); branco de sobremesa 8 (7–9); jerez fino 8 (7–9); branco leve 8 (7–10); champanhe safrado 8 (8–10); rosé 9 (8–10); branco encorpado 11 (10–12); tinto leve 13 (12–14); porto tawny 13 (12–14); tinto médio 15 (14–16); tinto encorpado 17 (16–18); porto ruby/vintage 17 (16–18) °C |
| Guarda | 12–14 °C (ótimo 13), 60–65% UR, qualquer vinho |
| Vinhos do cliente → zonas | Do mais frio ao mais quente; um vinho entra na zona enquanto houver faixa comum; senão abre outra zona |
| Temperatura da zona | Média dos ideais, arredondada a 0,5 °C, dentro da faixa comum |
| Faixa gravada na adega | A faixa comum; se tiver menos de 1 °C, temperatura da zona ± 0,5 °C |
| Adega de zona única com vinhos que não cabem juntos | Fica na temperatura da zona mais fria; os outros esquentam fora da adega antes de servir |
| Aviso de vidro | Zona mais fria abaixo de 12 °C: vidro pode suar (Low-E com argônio ou aquecido) |


## 13. Carga térmica de adega e seleção dos equipamentos (Consulta › Carga térmica)

Método ASHRAE (Refrigeration cap. 24), sem NBR 16401 (pedido do Júlio em 2026-12-08). Fontes: Bloco 4 ([01-clima-envoltoria-infiltracao](carga-termica/01-clima-envoltoria-infiltracao.md), PR #37), Bloco 5 (seção 11) e Bloco 6 ([03-adegas-selecao-equipamentos](carga-termica/03-adegas-selecao-equipamentos.md)). Os valores marcados "a conferir" usam a proposta da especificação até o Júlio decidir.

| Regra | Valor | Código |
|---|---|---|
| Psicrometria | Hyland-Wexler (gelo abaixo de 0 °C), h = 1,006 t + W(2.501 + 1,86 t), pressão pela altitude | `src/core/cargaTermica/psicrometria.ts` |
| U das partes opacas | 1,15 / (R_si + Σ e/λ + R_se); λ PIR 0,021, PUR 0,023, XPS 0,032, EPS 0,036, lã de rocha 0,040, concreto 1,75, argamassa 1,15, tijolo 0,80 (P11) | `src/core/cargaTermica/transmissao.ts` |
| R_si / R_se | Parede rua 0,13/0,04; interna 0,13/0,13; teto rua 0,17/0,04; teto com ambiente 0,17/0,17 (a conferir); piso no solo 0,10/0 (P10); piso com ambiente 0,10/0,10 (a conferir) | idem |
| Construções da tela | Painel = isolante; alvenaria = reboco 2 + tijolo 14 + reboco 2 cm + isolante; laje = concreto 10 cm + isolante; ou U do fabricante | `src/core/adega/cargaAdega.ts` |
| Vidro | U de centro de vidro (5,7 a 0,7), sem fator 1,15; sol através do vidro somado pela média de um dia limpo de verão (3,6 × A × FS × H, aprovado pelo Júlio em 2027-01-01; [fórmula, fontes e limites](carga-termica/04-sol-pelo-vidro.md)); sem latitude não soma e avisa | idem |
| Δt solar | Valor de cima da faixa (P12) | `transmissao.ts` |
| Solo | t = TBU da rua; lado mais frio que a adega conta 0 com aviso (P15) | `cargaAdega.ts`, `transmissao.ts` |
| Infiltração, volume | V × N × F_uso × ρ × Δh; N da tabela em log-log; abaixo de 5,7 m³ exige N ou portas (P13). No método automático o app usa as aberturas quando o técnico as informa e sempre abaixo de 5,7 m³ (assume 20 por dia se não informado) | `src/core/cargaTermica/infiltracao.ts` |
| Infiltração, portas | Gosney & Olama, D_f 0,8/1,1, proteção no lado seguro (P12); ar vem do ambiente vizinho | idem |
| Garrafas | N × C × Δt, C 3,17 / 3,27 / 3,69 / 6,44 kJ/K; trava T12 (só por aqui) | `src/core/adega/garrafas.ts` |
| Pessoas, luz, equipamentos, vidro aquecido | Tabela da adega (seção 11); LED W/m² × piso; equipamento = potência; anti-suor 100% dentro | `src/core/cargaTermica/internas.ts` |
| Fechamento | Perfil adega: FS até 10% (padrão 10%), t_op padrão 20 h, ventiladores 73,1 W/kW; Q₁, Q₂ e garrafas entram como parcelas com memória | `src/core/cargaTermica/fechamento.ts` |
| Conferências | W/m³ 36–47 (vidro em ≥ 20% das paredes: 47–94); vidro T_s com h_ext 7,7 e folga 2 K (P4); inércia τ = C/(UA × 3,6), limite t_i + 2 K; estoque 42–78 garrafas/m³ | `cargaAdega.ts`, `src/core/adega/vidros.ts` |
| Evaporador | T_evap = t_i − DT (padrão 8 K, classe 3: 7–9 K); catálogo ≥ q × DT_cat/DT_proj × fator de altitude (1,00–1,17) | `src/core/selecao/index.ts` |
| Compressor | 1,05 a 1,15 × q no ponto (P9); HBP com evaporação ≥ 0 °C, MBP de −15 a 0 °C; candidatos do catálogo do app só como ponto de partida | idem |
| Condensador | THR = q × fator pela evaporação (P3, a conferir) ou q + W elétrico, o maior; catálogo ≥ THR × altitude / fração do ar (27 °C 100% … 43 °C 77,5%, ref. R-404A); condensação = ar + 11 K (padrão) | idem |
| Clima pelo local | Cidade mais próxima da lista (a mesma que já estava na tela); altitude do GPS; a mais de 100 km o app pede para conferir | `src/core/adega/clima.ts` |
| Sala sem ar-condicionado | Sugere a condição de verão da rua, até o técnico confirmar ou medir | `src/ui/cargaAdega.ts` |
| Faixa do resultado (a conferir) | Dado assumido varia sozinho (sala ± 3 °C e ± 10%, rua ± 3 °C, isolante ± 25 mm, aberturas de metade ao dobro, fator solar do valor de referência à metade, uso da porta de pouco a intenso, vidro, garrafas); desvios somados pela raiz dos quadrados. Escolha do app, sem norma | `src/core/adega/faixa.ts`, `src/ui/adega/premissas.ts` |
| Conferência: ligado/desligado (a conferir) | Limite no meio entre a corrente baixa e a alta, ou 40% da corrente da etiqueta; só ciclos inteiros; aviso com menos de 3 ciclos ou 2 h | `src/core/adega/ciclos.ts` |
| Conferência: capacidade (a conferir) | Catálogo × (ρ_v × Δh) do ponto medido ÷ (ρ_v × Δh) do ponto do catálogo, com rendimento volumétrico constante; valor do fabricante tem preferência. CoolProp 8.1.0 | `src/core/adega/capacidadePonto.ts`, `tools/gerar_vapor_succao.py` |
| Conferência: carga medida | Capacidade × fração do tempo ligado, comparada com a conta nas temperaturas medidas, sem segurança. O histórico mostra a tendência a partir de 5 e não muda fórmula | `src/core/adega/conferencia.ts` |
| Testes | `tests/carga-adega.test.ts` (fixtures do Bloco 4 e casos do Bloco 6), `tests/adega-automatica.test.ts`, `tests/adega-telas.test.ts` | |
