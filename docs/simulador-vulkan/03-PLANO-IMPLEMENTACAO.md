# 03 — Plano de Implementação Incremental

**Referência arquitetural:** [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)  
**Branch de desenvolvimento:** `feat/simulador-vulkan` (nunca direto na `main`)  
**Status atual:** **Apenas planejamento aprovado em nível de especificação. Nenhuma etapa de implementação (Etapa 02 em diante) foi autorizada até o momento.**

---

## 1. Princípios do Roadmap

1. **Incrementalismo estrito atrás de *feature flags*:** cada etapa entrega valor verificável de forma isolada, sem nunca quebrar o aplicativo em produção.
2. **Preservação da BCCT e do Canvas 2D:** [src/core/](../../src/core/) permanece intocado nas regras existentes; [RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) permanece integralmente funcional como fallback universal.
3. **Gates objetivos (Go / No-Go):** nenhuma etapa avança sem cumprir 100% dos critérios de validação científica, gráfica, funcional e de compatibilidade da etapa anterior.
4. **Checkpoints documentais obrigatórios:** toda etapa exige atualização de [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md), [`06-VALIDACAO-E-TESTES.md`](./06-VALIDACAO-E-TESTES.md), [`07-BENCHMARKS.md`](./07-BENCHMARKS.md), [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md) e [`09-HANDOFF.md`](./09-HANDOFF.md).

---

## 2. Etapas do Projeto

### Etapa 01 — Auditoria Arquitetural (CONCLUÍDA)
- **Entregável:** [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md).
- **Status:** Concluída e aprovada pelo responsável.

### Etapa 01.5 — Especificação Refinada Alternativa C + Protocolo Documental (CONCLUÍDA)
- **Entregável:** [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) + criação da estrutura `docs/simulador-vulkan/` em `feat/simulador-vulkan`.
- **Status:** Em conclusão neste checkpoint inicial; aguardando autorização expressa para iniciar a Etapa 02.

---

### Etapa 02 — Baseline Empírico + Núcleo Científico Portátil C++20 (`refrigeracao_sci_core`) e WASM *(AGUARDANDO AUTORIZAÇÃO)*

- **Escopo:**
  1. Executar o ensaio pendente em [`docs/simulador-120hz.md`](../simulador-120hz.md) no **Samsung Galaxy S25 Ultra físico** para estabelecer baseline empírico real (registrado em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md));
  2. Criar `tools/gerar_props_estendidas.py` (CoolProp HEOS offline → `ciclo-props.bin` com $h_f, h_g, s_f, s_g, \rho_f, \rho_g, c_p, \mu, k, \sigma$ e grades superaquecida/sub-resfriada para os 26 fluidos);
  3. Criar `native/CMakeLists.txt`, `native/include/refsim/abi_v1.hpp` e o target `refrigeracao_sci_core` com os 5 motores científicos: `sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`;
  4. Compilar e testar nos 3 alvos: **Host Linux (`ctest` + Catch2 + ASan/UBSan)**, **Android NDK r28+ (`arm64-v8a`, ELF 16 KB)** e **Emscripten WASM (`wasm32` + SIMD128)**;
  5. Integrar opcionalmente `refrigeracao_sci.wasm` atrás da flag `SIM_SOLVER_N2` em Web Worker para validação de ponta a ponta sem alterar o motor gráfico ainda.
- **Critérios objetivos Go / No-Go:**
  - Paridade cruzada com [`src/core/saturacao.ts`](../../src/core/saturacao.ts) $\le 10^{-4}\text{ K}$ em todos os 26 fluidos;
  - Erro vs. CoolProp $< 0{,}3\%$ em $h, s$ e $< 0{,}005$ em título $x_4$;
  - Conservação de energia $|q_c - (q_e + w)|/q_c < 10^{-4}$;
  - ODE de *hunting* estável por 10.000 passos fixos sem divergência numérica;
  - Tempo de passo N2 $< 0{,}4\text{ ms}$ (P95) em ARM64 e $< 1{,}0\text{ ms}$ em WASM;
  - 100% dos testes Vitest existentes passando sem regressão.
- **Rollback:** Desativar `SIM_SOLVER_N2`; `native/sci_core/` é totalmente isolado da BCCT.

---

### Etapa 03 — Fundação Vulkan RHI + Plugin Capacitor + Motor 2D Vetorial/MSDF + ADPF/SwappyVk *(AGUARDANDO AUTORIZAÇÃO)*

- **Escopo:**
  1. Implementar `native/vk_engine/rhi/` com `volk`, VMA, perfil AVP 2022 + recursos Vulkan 1.3 (Adreno 830), Render Graph TBDR, *pre-rotation*, `VkPipelineCache` persistente, `SwappyVk` e ADPF NDK (`APerformanceHint` + `AThermal`);
  2. Implementar pipeline de shaders AOT (`glslc` + `spirv-opt` + `SPIRV-Reflect`) no CMake;
  3. Implementar `SimuladorVulkanPlugin.kt` + `SimuladorSurfaceHost.kt` + `NativeBridge.kt` (`DirectByteBuffer`) + `jni_entry.cpp`, registrado na [`MainActivity.java`](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java);
  4. Implementar `gfx::render2d` (esquemático 2D SDF vetorial em GPU + atlas MSDF de `Atkinson Hyperlegible Next` + mapas térmicos $T$ e de pressão $P$);
  5. Implementar detecção de capacidades (`capabilities()`) e fallback automático transparente para [`RefrigerationCanvas.tsx`](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx).
- **Critérios objetivos Go / No-Go:**
  - **No S25 Ultra físico (QHD+ 120 Hz):** P95 $\le 5{,}5\text{ ms}$, P99 $\le 8{,}0\text{ ms}$; zero pico de zoom ($1\times\to 16\times$ sem queda abaixo de 115 FPS);
  - Zero erros/warnings em Vulkan Validation Layers (build debug);
  - Alinhamento ELF 16 KB verificado via `llvm-objdump` e `zipalign -c -P 16`;
  - Zero regressão em BLE (Elitech/Testo), `InstrumentosService` em tela bloqueada e Wear OS;
  - Fallback Canvas 2D verificado em Web/PWA, HTML offline e dispositivo legado.
- **Rollback:** Chave em `Ajustes` + `capabilities()` restaura integralmente o Canvas 2D atual.

---

### Etapa 04 — Vulkan Compute (Partículas Multifásicas) + Gráficos Científicos em Tempo Real *(AGUARDANDO AUTORIZAÇÃO)*

- **Escopo:**
  1. Kernels Compute (`field_lut_update.comp`, `particles_advect.comp` com `vkCmdDrawIndirect`) para 5.000–20.000 partículas multifásicas guiadas por $\alpha_v(s)$ e regime de escoamento;
  2. Gráficos GPU em tempo real: Diagrama $\log(P)\text{–}h$ com domo CoolProp vivo, Diagrama Indicador $P\text{–}V$ do compressor e osciloscópio de tendências BLE.
- **Critérios objetivos Go / No-Go:**
  - Pontos $(h, P)$ do diagrama $\log(P)\text{–}h$ validados contra CoolProp em 6 presets × 7 cenários;
  - **No S25 Ultra físico:** Compute pass $\le 0{,}6\text{ ms}$, frame total P95 $\le 6{,}5\text{ ms}$ a 120 FPS com 15.000 partículas; zero alternância Compute/Graphics no meio do Render Pass (confirmado no Snapdragon Profiler).
- **Rollback:** Desativação da camada Compute/Gráficos via flag ou downgrade para Tier 1 / Canvas 2D.

---

### Etapa 05 — Motor 3D PBR Vulkan (`gfx::render3d`) + Protótipo Vertical (Compressor Alternativo & VET) *(AGUARDANDO AUTORIZAÇÃO)*

- **Escopo:**
  1. Pipeline PBR Metallic-Roughness (GGX + multiespalhamento + IBL KTX2/ASTC + MSAA 4× *on-tile* na GMEM) + `fastgltf` + `meshoptimizer` + plano de corte seccional + modo termografia 3D;
  2. Modelos 3D industriais em corte de **Compressor Alternativo** (cinemática acionada por $r_p$ real) e **VET em corte** (diafragma, agulha, mola, jato, bulbo, cartucho 0X–06).
- **Critérios objetivos Go / No-Go:**
  - **No S25 Ultra físico (QHD+):** P95 $\le 7{,}5\text{ ms}$, P99 $\le 8{,}33\text{ ms}$ em Tier 3; **0 stores de MSAA/Depth em LPDDR5X** confirmados no Snapdragon Profiler/AGI; memória adicional $\le 90\text{ MB}$ PSS;
  - Ensaio térmico contínuo de 15 min com BLE ativo comprovando atuação suave do ADPF (Tier 3 → Tier 2 sem travamentos).
- **Rollback:** Modo 3D é *opt-in*; desativá-lo mantém 100% do motor 2D Vulkan e do fallback Canvas 2D.

---

### Etapa 06 — Expansão do Parque 3D Completo *(AGUARDANDO AUTORIZAÇÃO)*

- **Escopo:** Modelagem modular dos demais 6 princípios de compressor (Scroll, Parafuso, Rotativo, Palhetas, Linear, Centrífugo), 3 carcaças, VEE/Capilar/Orifício Fixo, condensador/evaporador aletados com geada procedural e acessórios comerciais.
- **Critérios objetivos Go / No-Go:** 100% dos 6 presets e 21 combinações cobertos; orçamento $\le 300\text{ KB}$ por módulo `.glb` + ASTC; triângulos médios $\ge 4$ px em LODs; picking 3D 100% compatível com [`ComponentInfoCatalog.ts`](../../src/core/simulador/catalogo/ComponentInfoCatalog.ts).

---

### Etapa 07 — Extensibilidade Avançada (N3 CFD Viewer, $\text{CO}_2$ Transcrítico, Multi-Evaporador) *(FUTURO)*

- **Escopo:** Ingestão/visualização Compute de campos N3 (`IN3FieldProvider` + `n3_volume_slice.comp`) e expansão científica (R-744 transcrítico, sistemas em cascata/multi-evaporador) somente mediante aprovação prévia nas fichas da BCCT ([`docs/teoria/`](../teoria/)).
- **Critérios objetivos Go / No-Go:** Aprovação expressa de cada regra na BCCT; memória total $\le 120\text{ MB}$; zero regressão nos modos N0/N1/N2.

---

## 3. Dependências de Infraestrutura de CI/CD (Para Etapas 02+)

Quando a implementação for autorizada, o workflow [`.github/workflows/apk.yml`](../../.github/workflows/apk.yml) deverá receber (sem afetar [`relogio.yml`](../../.github/workflows/relogio.yml)):
- Android NDK r28+ LTS + CMake + `glslc` / `spirv-opt`;
- Emscripten SDK para build do `refrigeracao_sci.wasm`;
- Execução obrigatória de `ctest` (C++20 host + paridade BCCT) antes da geração do APK;
- Verificação automática de alinhamento ELF 16 KB (`llvm-objdump` + `zipalign -c -P 16`).
