# F-002 · Carga térmica de câmara fria e adega: clima, envoltória, piso e infiltração

- **Fonte:** texto "Bloco 4 de 6: base teórica, carga térmica (clima, envoltória, piso e infiltração)", enviado pelo Júlio. Cita ASHRAE 2009 (clima 0,4 %), NBR 16401-1, NBR 15220-2, Heatcraft/ASHRAE (trocas de ar), Gosney & Olama 1975 / ASHRAE Refrigeration cap. 24 (portas) e ASTM E96 (barreira de vapor).
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Analisada (especificação pronta, sem código)

## O que diz (resumo)

1. Equação mestre `Q_24h = Q1 + Q2 + Q3 + Q4 + Q5` e capacidade `Q̇ = Q_24h (1 + FS) / t_op`, com a tabela de conversões (W, kcal/h, BTU/h, TR, HP).
2. Clima de verão 0,4 % (nunca a média anual), com 8 cidades de referência e 8 estados internos (adegas, resfriados, congelados, túnel).
3. Transmissão `q = U · A · (te − ti + Δt_solar)`, U pelas camadas com as resistências superficiais da NBR 15220-2, +15 % de pontes térmicas, λ dos isolantes, meta de U ≤ 0,18 em congelados, Δt solar para o Hemisfério Sul e barreira de vapor na face quente.
4. Piso: solo ≈ TBU externa acima de 0 °C. Abaixo de 0 °C, aquecimento de subpiso obrigatório (5 a 13 °C, mínimo de 1,4 °C).
5. Infiltração por dois métodos: trocas de ar por volume (tabela N, F_uso, +334 · ΔW abaixo de 0 °C) e portas por Gosney & Olama (F_m, D_t, D_f, fator da proteção), com um caso numérico de validação.

Especificação completa, com tipos de dados e a função psicrométrica: [carga-termica/01-clima-envoltoria-infiltracao.md](../carga-termica/01-clima-envoltoria-infiltracao.md).

## Comparação com o app hoje

- O app ainda **não tem carga térmica**: é a etapa 3 das [pendências](../pendencias.md). Nada muda nos cálculos atuais.
- Reaproveita `pressaoAtmosferica()` de `src/core/unidades.ts` (mesma fórmula de altitude da especificação).
- Os perfis de câmara e adega da seção 3 de [regras-em-uso.md](../regras-em-uso.md) usam faixas de temperatura parecidas com os estados internos (adega de 12 a 14 °C; congelados de −18 a −25 °C), mas não dependem deles.

### Conferência dos números enviados

| Item | Resultado |
|---|---|
| 9 estados internos (inclui o corredor a 32 °C/60 %) | Batem: até 0,04 kJ/kg em h e 0,01 g/kg em W |
| 8 cidades (TBS, TBUmc, altitude → W, h, ρ, T_orv) | Batem: maior diferença em Recife, h 85,32 contra 85,0 kJ/kg (0,4 %) |
| Gosney & Olama, porta aberta | 140,37 kW contra 140,43 kW informados (−0,04 %) |
| Gosney & Olama, médias de 24 h | 1,170 / 0,468 / 0,234 kW, iguais nas três casas |

## Impacto proposto

- **Código novo** (nada existente muda): `src/core/cargaTermica/` (`psicrometria.ts`, `unidades.ts`, `clima.ts`, `envoltoria.ts`, `infiltracao.ts`) e catálogos `src/data/clima-ashrae-2009.json` e `src/data/materiais-envoltoria.json`.
- **Testes:** `tests/fixtures/carga-termica/gosney-olama-porta.json` e `tests/fixtures/carga-termica/psicrometria-estados.json`, já guardados. Os arquivos de teste entram junto com o código.
- **Decisões que faltam** antes de codificar: lista P9 a P17 em [pendências](../pendencias.md).

## Decisão do Júlio

(pendente)
