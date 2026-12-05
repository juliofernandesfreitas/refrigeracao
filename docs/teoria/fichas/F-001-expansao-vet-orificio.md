# F-001 · Dispositivos de expansão (VET, orifício fixo, VEE) e catálogo Danfoss/Elgin

- **Fonte:** texto "Base Técnica Unificada: Dispositivos de Expansão (VET, Orifício Fixo, VEE) e Catálogo Danfoss/Elgin (Brasil)", enviado pelo Júlio. Cópia completa em `teoria/originais/F-001-expansao-vet-orificio-catalogo.md` na pasta do projeto.
- **Enviado por:** Júlio, 2026-12-04
- **Situação:** Aplicada no código (P1, P3, P5, P6, P7), aguardando o Júlio liberar o APK

## O que diz (resumo)

1. Expansão isentálpica; o SR garante líquido puro na válvula. Subida na linha de líquido e perdas em filtro/solenoide "comem" SR: ΔSR = ΔP / (dP/dT) na bolha, com ΔP estática = ρ·g·Δz.
2. SA sempre pelo orvalho, SR sempre pela bolha, com correção de altitude.
3. Catálogo de VET Danfoss (T2/TE2, TE 5–55, TUB/TUBE, TGE, TR6) e Elgin (TV/TVE), tabela de orifícios 0X a 06 com códigos e capacidades.
4. Dimensionamento: orifício entre 70% e 100% da capacidade corrigida; abaixo de 50% oscila (hunting); em −25 a −35 °C a capacidade cai 30 a 45% (subir 1 a 2 números).
5. Instalação: equalização externa com distribuidor ou perda de carga no evaporador; bulbo em trecho horizontal, abraçadeira metálica, isolado; 1h a 4h em tubo até 22 mm, 4h ou 8h acima, nunca 6h.
6. Ajuste: horário fecha (sobe SA), anti-horário abre (desce SA); no máximo 1/4 de volta e ~15 min entre ajustes.
7. Carga por tipo: capilar pelo SA alvo (não carregar se SA alvo < 2,8 K); VET/VEE sem reservatório: SA útil 3–7 K, total 8–17 K, carga pelo SR 3–8 K; com reservatório SR 0–3 K; inverter em modo teste ~20 min ou balança.
8. Matriz de falhas focada em válvula, orifício e alimentação, com teste confirmatório para cada falha, e teste térmico do bulbo.

## Comparação com o app hoje

### Igual ao app (nada a mudar)

| Regra | App |
|---|---|
| SA pelo orvalho, SR pela bolha | Igual (`diagnostico.ts`) |
| Correção de altitude (manômetro relativo à atmosfera local) | Igual, vale para analógico e digital (`unidades.ts`) |
| Fórmula do SA alvo e limite de 2,8 K | Mesma fórmula |
| SA total 8–17 K e SR 3–8 K em VET sem reservatório | Igual |
| SR 0–3 K com reservatório; bolha no visor não prova falta | Igual (faixa e alerta) |
| Inverter: modo teste ~20 min ou balança | Igual (alerta) |
| Falta de fluido x VET fechada separadas pelo SR | Igual (falta: SR baixo; VET fechada: SR normal ou alto) |
| Restrição: queda de temperatura no filtro > 1–2 K | App alerta acima de 2 K |
| Sobrecarga, restrição, falta de fluido, pouco ar no evaporador | Compatíveis: onde o texto diz "↓", o app aceita "baixo ou normal" |

### Diferente do app

| # | Ponto | Texto F-001 | App hoje |
|---|---|---|---|
| D1 | SA alvo < 2,8 K em capilar | Avisar: fora da janela, não adicionar fluido | Não avisa; usa a faixa do perfil (5–12 K) sem dizer nada |
| D2 | SA do evaporador, AC com VET | 3–7 K | 5–7 K (inverter já usa 3–6 K) |
| D3 | VET travada fechada, pressão de alta | Normal ou baixa | Normal ou alta |
| D4 | VET travada aberta, SR | Baixo | Baixo ou normal |
| D5 | Pouco ar no evaporador, ΔT do ar | Alto acima de 12–14 K | Alto acima de 11,7 K (compatível, só registro) |

## Conferência do catálogo (2026-12-04)

Conferido com o catálogo Danfoss T2/TE2 (cópia pública, edição antiga) e o catálogo de componentes Elgin (maio de 2024).

| Item | Resultado |
|---|---|
| Códigos de orifício Danfoss, rosca 068-2002…2009 e solda 068-2089…2096 | **Conferem** |
| Códigos de válvula TX2 068Z3206, TEX2 068Z3209, TS2 068Z3400, TES2 068Z3403, TN2 068Z3346, TEN2 068Z3348 | **Aparecem no catálogo** (não deu para confirmar faixa e MOP de cada um) |
| Faixas N (−40/+10), NM (−40/−5), NL (−40/−15), B (−60/−25) | **Conferem** |
| Condição nominal "+4 °C evap / +38 °C cond" | **Não confere.** Danfoss: +5 °C evap, +32 °C cond, líquido a +28 °C |
| Capacidades dos orifícios | **Não conferem** em vários números (tabela abaixo) |
| Códigos Elgin "45TVX200000", "45ORI…" | **Não encontrados.** Catálogo Elgin: TVX2000000, TVEX200000, TVY2000000, TVEY200000, TVN2000000, TVEN200000, e R-134a com MOP (TVN20MOP00, TVEN2MOP00). Elgin não lista orifício 0X |
| Elgin "intercambiável com Danfoss T2/TE2" | Catálogo Elgin só diz "dimensões semelhantes às do mercado" e orifícios intercambiáveis; não cita Danfoss |
| Letra L = R-448A/R-449A; X = R-22/R-407C | **Não confirmado** no catálogo (lá: X = R-22, Z = R-407C) |
| Posição do bulbo por diâmetro | Não consta no catálogo; fica como orientação de campo |

### Capacidade R-22 por orifício (TR)

| Orifício | Texto F-001 | Danfoss (kW → TR) | Elgin 2024 |
|---|---|---|---|
| 0X | 0,15 | 0,50 → 0,14 | — |
| 00 | 0,30 | 1,0 → 0,28 | 0,3 |
| 01 | 0,60 | 2,5 → 0,71 | 0,7 |
| 02 | 0,80 | 3,5 → 1,00 | 1,0 |
| 03 | 1,40 | 5,2 → 1,48 | 1,5 |
| 04 | 2,10 | 8,0 → 2,27 | 2,3 |
| 05 | 2,90 | 10,5 → 2,99 | 3,0 |
| 06 | 3,70 | 15,5 → 4,41 | 4,5 |

R-134a no texto fica 15 a 25% abaixo do Danfoss (ex.: orifício 06: 2,60 TR no texto, 2,99 TR no Danfoss, 3,0 TR na Elgin). R-404A bate quase todo, menos o 03 (1,00 TR no texto, 1,19 TR no Danfoss, 1,2 TR na Elgin).

**Conclusão:** a tabela de capacidades do texto não deve entrar no app. Se o app ganhar seleção de orifício, usar a tabela do fabricante com a condição nominal correta (ou o Coolselector da Danfoss).

## Impacto proposto (precisa do "sim" do Júlio, item por item)

| # | Proposta | Onde | Tipo |
|---|---|---|---|
| P1 | Alerta "SA alvo abaixo de 2,8 K: fora da janela de carga, não adicione fluido" em capilar | `diagnostico.ts` (alertas) | Novo alerta |
| P2 | SA do evaporador do perfil "AC com VET" de 5–7 K para 3–7 K | `perfis.ts` | Muda faixa |
| P3 | Matriz, VET travada fechada: pressão de alta "normal ou baixa" | `diagnostico.ts` (matriz) | Muda matriz |
| P4 | Matriz, VET travada aberta: SR "baixo" em vez de "baixo ou normal" | `diagnostico.ts` (matriz) | Muda matriz |
| P5 | "O que conferir" de cada falha com os testes do texto (teste térmico do bulbo, carcaça suando, geada após o filtro, SR separa falta de fluido de VET fechada) | textos da matriz | Só texto |
| P6 | Nova conta: SR perdido na subida da linha de líquido (ΔSR = ρ·g·Δz / (dP/dT) na bolha), avisando se forma flash gas antes da válvula | `saturacao.ts` + tabela de densidade do líquido (CoolProp) | Nova função |
| P7 | Ficha de ajuda da VET: ajuste (sentido, 1/4 de volta, 15 min), bulbo, equalização externa | tela de ajuda | Só texto |
| P8 | Seleção de orifício (70–100% da capacidade, correção em baixa temperatura) | futuro, depois da carga térmica | Nova ferramenta |

## Decisão do Júlio

2026-12-04 23:53 (Brasília), no cartão: aplicar **P1, P3, P5, P6 e P7**. P2 (SA do evaporador 3–7 K) e P4 (SR só baixo na VET aberta) ficam como estão. P8 fica para depois da carga térmica.

Aplicado no PR 6:
- P1: alerta em `src/core/diagnostico.ts` (`saAlvoForaJanela`, `SA_ALVO_MINIMO`).
- P3: matriz `vet_fechada` com pressão de alta "baixo ou normal".
- P5: textos "Como confirmar" de falta, excesso, restrição, pouco ar no evaporador, VET fechada e VET aberta.
- P6: `src/core/linhaLiquido.ts` + `src/data/densidade-liquido.json` (gerado por `tools/gerar_densidade.py`); tela Mais › SR na entrada da válvula.
- P7: tela Mais › Válvula de expansão (VET).
- Testes: `tests/linhaLiquido.test.ts` e bloco "ficha F-001" em `tests/diagnostico.test.ts`.
