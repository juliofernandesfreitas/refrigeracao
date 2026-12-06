# F-007 · Adegas climatizadas, seleção de equipamentos, condensação em vidros e normas

- **Fonte:** texto "Bloco 6 de 6: base teórica, adegas climatizadas, seleção de equipamentos e normas", enviado pelo Júlio. Cita catálogos Heatcraft (altitude, DT), tabela de THR para compressor resfriado pela sucção, derating de unidade condensadora R-404A, ABNT NBR 16069, 15220-2 e 16401-1, ANVISA RDC 216/2004 e 275/2002, RIISPOA e RTCBMRS 31/2025. Nenhum original foi conferido; os números foram conferidos pela conta (abaixo).
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Analisada. Só a tabela de serviço por tipo de vinho (seção 1.1.1) já está no app, a pedido do Júlio (2026-12-06); o resto é especificação.

Número: o bloco 6 recebe F-007 porque F-002 já está em uso na `main` (Bloco 5) e F-003 a F-006 ficam para os blocos 1 a 4, que estão em PRs abertos. Ver [INDEX.md](../INDEX.md), seção 3.

Especificação completa, com fórmulas, tabelas, tipos de dados e testes: [carga-termica/03-adegas-selecao-equipamentos.md](../carga-termica/03-adegas-selecao-equipamentos.md).

## O que diz (resumo)

1. **Microclima de adega:** guarda de 12 a 14 °C (ótimo 13 °C) e 60 a 65% de UR (aceitável de 50 a 70%), com estabilidade de ±1 K (±0,5 K no inverter). Sala de barricas de 12 a 15 °C e 75 a 85%. Serviço de 5 a 18 °C conforme o vinho, com a temperatura ideal de cada tipo (champanhe brut a 6 °C, tinto encorpado a 17 °C etc.), tabela acrescentada a pedido do Júlio.
2. **SHR:** o split de conforto (SHR 0,75) tira 3,8 vezes mais água que um climatizador de adega (SHR 0,92) e resseca a adega.
3. **Garrafas:** vinho com c = 3,80 e vidro com 0,84 kJ/(kg·K). Garrafa padrão de 3,27 kJ/K. Reposição q = N·C·Δt / (3.600·n). Densidade de 42 a 78 garrafas/m³. Inércia τ = C/UA, controle por sonda de garrafa.
4. **Vidros:** T_s = T_ext − (U/h_ext)(T_ext − T_int), com h_ext = 7,7. Condensa se T_s ≤ orvalho. Tabela de U de 5,7 (monolítico) a 0,7 (triplo Low-E). Exigências de caixilho e vedação, e vidro aquecido de 50 a 100 W/m².
5. **Acústica e ar:** ≤ 35–38 dBA, ar a 0,2–0,4 m/s, LED sem UV, condensadora com 200 a 400 cm² de ventilação e no máximo 35–43 °C.
6. **Seleção:** classes de DT do evaporador (DT × UR), correção de catálogo pelo DT, fatores de THR, derating pela temperatura ambiente e pela altitude, margem do compressor.
7. **Conferência W/m³** (só alerta), **pull-down de comissionamento** em 3 etapas (cerca de 216 h) e **normas**.

## Conferência dos números

| Item | Resultado |
|---|---|
| SHR 0,75 × 0,92 (336,6 W) | 0,165 e 0,043 kg/h, razão de 3,83: **batem** com h_fg = 2.450 kJ/kg |
| Garrafa padrão, leve, pesada, Magnum | 3,27 kJ/K **bate**; as outras dão o vidro implícito de 0,38 / 0,80–1,00 / 0,88 kg, plausível |
| Inércia de 600 garrafas, τ 26,8 h | +2,21 K em 6 h e +3,97 K em 12 h: **batem**. Implica UA = 20,3 W/K |
| Vidro Low-E argônio a 32 °C/75% | Seco (T_s 29,0 °C, orvalho 27,0 °C): **bate** |
| Vidro duplo ar "falha a partir de 30 °C/75%" | Sua a 30 °C/75%, **mas já sua antes**: a 27 °C/75% e a 30 °C/70%. Não vira limite fixo, o app usa a conta |
| Vidro monolítico "sua sempre" | Em sala a 24 °C com UR < 60% **fica seco**. Não vira regra, o app usa a conta |
| Altitude (capacidade = 1/fator) | **Bate** em todas as linhas |
| Derating pela temperatura ambiente | Linear, com 1,38%/K, erro < 0,3 ponto: **coerente** |
| Fatores de THR | ⚠ **Parecem baixos**: implicam COP de 69 a 83% de Carnot, e compressor hermético real fica em 40–60%. Ver P3 |
| Margem do compressor | ⚠ **As duas faixas não batem**: 70–85% de carga dá razão de 1,18–1,43, não de 1,05–1,30. Ver P8 |
| Pull-down de 216 h | Para 30 → −25 °C dá 209 h; os 216 h são um valor típico, não uma constante |
| Faixa W/m³ da adega × exemplo de inércia | Só a transmissão dá 27–50 W/m³ contra 36–47: **mesma ordem** |

## Comparação com o app hoje

### Igual ao app (nada a mudar)

| Item | No app |
|---|---|
| Adega de 12 a 14 °C | Perfil `adega` em `src/core/perfis.ts` |
| Vinho com c = 3,80 e t_f = −5,0 °C (12% vol.) | `vinho_seco` em `src/data/produtos.json` |
| Vidro com c = 0,84 | Embalagens da F-002 |
| FS da adega ≤ 10% | `cargaTermica/degelo.ts` e `fechamento.ts` |
| Pessoas em adega pela tabela de atividade | `PESSOA_ADEGA` em `cargaTermica/internas.ts` |
| Anti-suor em Q_4 (T11) | `calcularAntiSuor` em `cargaTermica/internas.ts` |
| Altitude pela pressão atmosférica | `src/core/unidades.ts` (o mesmo campo serve para o fator de altitude) |

### Diferente do app

| # | Assunto | App hoje | Bloco 6 |
|---|---|---|---|
| D1 | DTD da adega | 8–11 K (⚠ pendência 1, sem fonte) | 7–9 K (classe 3); acima de 9 K é classe 4 (50–65% UR) |
| D2 | DTD de congelados | 3,9–7,3 K | 6–8 K |
| D3 | Perfil `adega` da carga térmica | +10 a +18 °C | Serviço de espumantes e brancos de 5 a 10 °C fica de fora |
| D4 | Seleção de equipamentos | Só a redução do evaporador pelo degelo (T4) | DT, THR, ambiente, altitude e margem do compressor |
| D5 | Vidros, inércia, SHR, W/m³, pull-down, normas | Não existe | Módulos novos |

## Impacto proposto

**Atualiza código existente** (só depois da aprovação):

- `src/core/perfis.ts`: DTD da adega (D1) e de congelados (D2), conforme P1 e P2.
- `src/core/cargaTermica/degelo.ts`: perfil `adega` cobrindo o serviço de 5 a 18 °C (D3, P7).
- `src/core/cargaTermica/fechamento.ts`: trava T12 (garrafas × produto) e chamada da conferência W/m³ no resultado.
- `src/core/cargaTermica/internas.ts`: vidro aquecido em W/m² na parcela anti-suor (T15).
- `src/core/cargaTermica/degelo.ts` (`capacidadeMinimaEvaporador`): passa a receber DT e altitude (T14).

**Módulos novos** (nada existente muda): `src/core/adega/`, `src/core/vidros/`, `src/core/selecao/`, `src/core/comissionamento/`. O verificador de vidros depende da psicrometria do Bloco 4 (`estadoAr`).

**Travas novas contra dupla contagem**, continuando as T1–T11 da F-002:

| Trava | Regra |
|---|---|
| T12 | Reposição de garrafas pelo método da garrafa **ou** pelo produto + embalagem, nunca pelos dois |
| T13 | FS só no fechamento, tempo de funcionamento só no t_op, margem só no compressor |
| T14 | Correções de catálogo (DT, altitude, ambiente, degelo) só na seleção, nunca em q_req |
| T15 | Vidro aquecido de porta é anti-suor: entra uma vez em Q_4 |

## Pendências (P)

- **P1.** DTD da adega: trocar 8–11 K por 7–9 K (classe 3) ou por 8–10 K (miolo para 60–65% de UR)? Isso fecha a pendência 1 de [pendencias.md](../pendencias.md).
- **P2.** DTD de congelados: o app usa 3,9–7,3 K (do PDF [T]); o bloco diz 6–8 K. Qual vale no diagnóstico?
- **P3.** Fatores de THR: conferir na tabela original se são da coluna de compressor hermético resfriado pela sucção a 43 °C. Pela conta, parecem baixos (compressor aberto ou condensação mais baixa?).
- **P4.** Margem do verificador de vidros: aceitar a sugestão de 2 K entre a face do vidro e o orvalho para "no limite", ou usar só o critério > / ≤ do bloco?
- **P5.** Vidro aquecido: que fração da potência vai para dentro da adega? Até decidir, 100%.
- **P6.** Balanço de umidade (sugestão sem fonte): o app deve avisar quando a água removida passar da que entra e sugerir umidificador?
- **P7.** Perfil `adega` da carga térmica: estender para 5–18 °C (serviço) ou criar o perfil "adega de serviço"?
- **P8.** Margem do compressor: confirmar a leitura de que 70–85% é tempo de funcionamento (já no t_op) e 1,05–1,30 é a margem de capacidade.
- **P9.** Adega: limitar a margem do compressor a 1,15 (sugestão), coerente com o FS de no máximo 10%?
- **P10.** Faixas W/m³: falta a de câmara grande de resfriados, e a fronteira de congelados está como "> 500–2.000 m³". Qual volume separa pequena de grande?
- **P11.** Normas: conferir os anos (NBR 16069:2018 confirmada em 2023, NBR 15220-2:2022, NBR 16401-1:2024) e a RTCBMRS 31/2025, que vale no RS; para outros estados, qual instrução técnica citar?
- **P12.** Temperatura de serviço por tipo de vinho (seção 1.1.1 da especificação): os valores são referência de sommelier, acrescentados a pedido do Júlio. Confere os ideais (champanhe brut a 6 °C, branco leve a 8 °C, rosé a 9 °C, tinto leve a 13 °C, tinto médio a 15 °C, tinto encorpado a 17 °C) e o champanhe safrado a 8–10 °C, acima da faixa de espumantes do bloco?

## Como ficou no código

- Tabela de serviço e sugestão pelos vinhos do cliente: `src/core/adega/vinhos.ts` (`SERVICO_VINHO`, `sugerirServico`, `faixaParaAdega`), testes em `tests/vinhos.test.ts`.
- Telas: Mais › Temperatura dos vinhos (`src/ui/mais/Vinhos.tsx`) e "Temperatura pelos vinhos do cliente" no tipo de sistema Adega (`src/ui/comp/VinhosCliente.tsx`). O botão grava a faixa na temperatura da adega (`tAmbiente` do perfil `adega`).
- Regras em [regras-em-uso.md](../regras-em-uso.md), seção 12.

## Decisão do Júlio

2026-12-06: pediu a tabela de temperatura de serviço por tipo de vinho no app, com a escolha dos vinhos do cliente para ajustar a temperatura da adega (aplicado). O resto da ficha segue pendente.
