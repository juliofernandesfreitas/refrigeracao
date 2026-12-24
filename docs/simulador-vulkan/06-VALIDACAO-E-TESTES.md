# 06 — Estratégia de Validação e Registro de Testes

**Referência:** [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) e [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md)  
**Status atual:** Matriz de validação definida; **nenhuma suíte nova foi executada ainda** pois nenhuma alteração de código-fonte foi autorizada.

---

## 1. Matriz Obrigatória de Validação (5 Camadas)

| Camada | Ferramenta / Ambiente | Critério Objetivo de Aprovação | Etapa de Ativação |
|---|---|---|---|
| **1. Regressão Integral do App & BCCT** | `npm test` (Vitest) + `npm run build` | 100% dos testes existentes passando (incluindo os 13 arquivos `tests/simulador-*.test.ts`, `tests/saturacao.test.ts`, `tests/diagnostico.test.ts`, `tests/elitech.test.ts`, `tests/testo552.test.ts`) | Todas as etapas |
| **2. Validação Científica & Numérica (`refrigeracao_sci_core`)** | `ctest` (Catch2 em Host Linux x86_64 com ASan/UBSan) + testes WASM | Paridade vs. [`saturacao.ts`](../../src/core/saturacao.ts) $\le 10^{-4}\text{ K}$ nos 26 fluidos; erro vs. CoolProp $< 0{,}3\%$ em $h, s$ e $< 0{,}005$ em $x_4$; conservação $|q_c - (q_e + w)|/q_c < 10^{-4}$; estabilidade do ODE de *hunting* por 10.000 passos; zero `NaN`/`Inf` e zero leaks sob ASan/UBSan | Etapa 02+ |
| **3. Validação Gráfica & Conformidade Vulkan** | Vulkan Validation Layers (build debug) + `glslangValidator`/`spirv-val` + `llvm-objdump` / `zipalign -c -P 16` | **Zero erros e zero warnings** de sincronização/layout nas Validation Layers; shaders SPIR-V válidos; alinhamento ELF **16 KB** aprovado em todos os `.so` | Etapa 03+ |
| **4. Validação Empírica em Hardware de Referência** | **Samsung Galaxy S25 Ultra físico** + Perfetto (`ATrace`) + Android GPU Inspector (AGI) + Snapdragon Profiler + `SwappyStats` | Metas de P95/P99 por etapa (ver [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md)), confirmação de 0 stores de MSAA/Depth em LPDDR5X, ensaio térmico de 15 min com ADPF e BLE simultâneo | Etapa 02 (baseline) e Etapas 03–06 |
| **5. Compatibilidade, Fallback & Offline** | Dispositivo intermediário 60 Hz + legado (API 24–29) + Playwright HTML offline (`file://` rede bloqueada) | Fallback automático para Canvas 2D sem crash em dispositivos sem AVP 2022; 0 pedidos de rede e 0 erros no HTML offline ([`tools/html-offline/montar.mjs`](../../tools/html-offline/montar.mjs)); convivência limpa com `InstrumentosService` e Wear OS | Etapas 02–06 |

---

## 2. Histórico de Execuções de Testes

| Data | Branch / Commit | Comando Executado | Resultado | Observações |
|---|---|---|---|---|
| 2026-12-24 | `feat/simulador-vulkan` (base `3cd7f5e`) | *(Nenhuma execução de código — etapa exclusivamente documental)* | N/A | Referência anterior registrada pelo repositório em [`docs/simulador-120hz.md`](../simulador-120hz.md): `npm test` com 44 arquivos / 500 testes passando no commit anterior daquele marco. |

*(Atualizar esta tabela obrigatoriamente a cada execução de testes a partir da Etapa 02.)*
