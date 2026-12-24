# 09 — Handoff (Registro Autocontido de Continuidade entre Agentes de IA)

> [!IMPORTANT]
> **LEITURA OBRIGATÓRIA PARA QUALQUER AGENTE (Google Antigravity, Claude Code, OpenAI Codex, ChatGPT):**  
> Este arquivo foi redigido para permitir a continuidade integral do projeto utilizando **exclusivamente o repositório e a pasta `docs/simulador-vulkan/`**, sem depender de nenhum histórico de conversa anterior. Antes de executar qualquer ação, leia este arquivo na íntegra e verifique a seção **16. Restrições e Autorizações Vigentes**.

---

## 1. Objetivo Geral do Projeto

Evoluir o simulador existente no aplicativo **Refrigeração** (`juliofernandesfreitas/refrigeracao`) para uma **plataforma modular gráfica, física, termodinâmica e computacional especializada em engenharia de refrigeração**, com alto potencial de expansão a longo prazo, utilizando **Motor Vulkan nativo customizado em C++20 / SPIR-V (Vulkan Graphics + Vulkan Compute) via Plugin Capacitor**, mantendo:
- Preservação integral de todas as funcionalidades do aplicativo atual (Diagnóstico, Equalizar, Controladores, Carga Térmica, Gravações, BLE Elitech LMG-10W e Testo 552, `InstrumentosService`, Wear OS em [`relogio/`](../../relogio/));
- Preservação integral da **BCCT** ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/), [`docs/teoria/`](../teoria/)) como fonte científica soberana e independente da renderização;
- Preservação integral do simulador **Canvas 2D atual** ([`src/ui/simulador/canvas/`](../../src/ui/simulador/canvas/)) como fallback universal;
- Meta de **120 FPS ($8{,}33\text{ ms}$/quadro) em QHD+ (`3120 × 1440`) no Samsung Galaxy S25 Ultra (Snapdragon 8 Elite / Adreno 830)**, **condicionada à validação empírica em hardware real**.

---

## 2. Arquitetura Aprovada e Estratégia de Entregas Incrementais

- **Arquitetura aprovada:** **Alternativa C Refinada** ([`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)) — 7 motores especializados desacoplados (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`, `gfx::render2d`, `gfx::render3d`), núcleo científico portátil C++20/WASM, Vulkan Graphics + Compute otimizado para TBDR/GMEM (12 MB na Adreno 830), bibliotecas consolidadas (`volk`, VMA, AGDK `SwappyVk`, GLM, `fastgltf`, `meshoptimizer`, `libktx`, `msdf-atlas-gen`, `SPIRV-Reflect`, Catch2), plugin Capacitor em Kotlin `2.2.21` + JNI `DirectByteBuffer` + `SurfaceView`, suporte a N0/N1/N2 e extensibilidade N3.
- **Estratégia de entregas incrementais ([`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md)):** **a primeira versão utilizável não dependerá da conclusão dos cinco motores científicos.**
  1. **Etapa 02A — Baseline Empírico** no Samsung Galaxy S25 Ultra físico ([`07-BENCHMARKS.md`](./07-BENCHMARKS.md));
  2. **V0.1 (Etapa 02B) — PoC Mínima Vulkan + Capacitor** (Plugin, Kotlin `2.2.21`, JNI, C++20, NDK r28+ 16 KB, CMake, `SurfaceView`, inicialização Vulkan, `capabilities()`, 2D + 3D mínimos TBDR/MSAA 4×, Compute 10k partículas, lifecycle, `SwappyVk`, ADPF via `dlsym`, `DEVICE_LOST`, fallback Canvas 2D, regressão zero BCCT/BLE/Wear OS — [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md));
  3. **V0.2 — Simulador 2D Vulkan utilizando a BCCT existente** *(primeira versão utilizável, sem depender dos 5 motores científicos em C++20)*;
  4. **V0.3 — Expansão gráfica 3D** (motor 3D PBR conectado inicialmente à BCCT existente);
  5. **V0.4 — Integração progressiva dos motores científicos** (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom` + `ciclo-props.bin`);
  6. **V1.0 — Consolidação dos sete motores** (`sci::*` + `gfx::*`, parque 3D completo, gráficos $\log(P)\text{–}h$/$P\text{–}V$ e extensibilidade N3).

---

## 3. Etapa Atual e Última Atividade Concluída

- **Etapa atual:** **V0.1 — Parte 1 implementada** (infraestrutura nativa inicial).
- **Última atividade concluída:** Plugin Capacitor `SimuladorVulkan` (Kotlin), ponte JNI, biblioteca C++20 `librefrigeracao_sim.so` (NDK r28/CMake), detecção inicial de capacidades Vulkan com `dlopen` dinâmico e fallback automático para o Canvas 2D existente. Compilação e testes aprovados no ambiente remoto. O renderizador Vulkan **não** está ativo (`rendererReady=false`, motivo `renderizador_v01_em_implantacao`); o Canvas 2D continua sendo o motor usado.
- **Próxima etapa (aguardando autorização):** V0.1 — Parte 2 (SurfaceView, swapchain, *pre-rotation*, 2D mínimo, ciclo de vida Android).

---

## 4. Branch e Commit de Referência

- **Branch de trabalho:** `feat/simulador-vulkan`
- **Commit base na `main` (intacta):** `3cd7f5e` (`Diagrama elétrico gráfico em mais 7 Full Gauge, 2º lote (#120)`)
- **Commits na branch:** `f4e2b93` (Checkpoint 01), `1ce3a5c` (Checkpoint 02), `432df1d` (`10-COORDENACAO-CHATGPT.md`), `538a11e` (script baseline 02A), seguido do commit da V0.1 Parte 1.
- **Último commit na branch:** consultar `git log -n 1 --oneline` em `feat/simulador-vulkan`.

---

## 5. Arquivos Criados, Modificados ou Removidos

- **Criados (V0.1 Parte 1):**
  - `native/CMakeLists.txt`, `native/include/refrigeracao/abi_version.hpp`, `native/vk_caps/vk_capabilities.hpp`, `native/vk_caps/vk_capabilities.cpp`, `native/tests/vk_capabilities_test.cpp`
  - `android/app/src/main/cpp/jni_entry.cpp`
  - `android/app/src/main/java/app/refrigeracao/campo/simulador/NativeVulkanBridge.kt`, `SimuladorVulkanPlugin.kt`
  - `src/ui/simulador/native/ponteVulkan.ts`, `tests/simulador-vulkan-ponte.test.ts`
- **Modificados:** `android/build.gradle`, `android/app/build.gradle`, `android/app/src/main/java/app/refrigeracao/campo/MainActivity.java`, `android/app/proguard-rules.pro`, `.gitignore`, `src/ui/simulador/SimulatorScreen.tsx`, `src/ui/mais/SobreApp.tsx`, `docs/simulador-vulkan/04-ESTADO-ATUAL.md`, `08-HISTORICO-ALTERACOES.md`, `09-HANDOFF.md`.
- **BCCT (`src/core/`, `src/data/`), BLE, `InstrumentosService`, `relogio/` e `RefrigerationCanvas`:** **não alterados.**
- **Removidos:** nenhum. Documentos históricos (`01`, `02`, ADRs, checkpoints) preservados.

---

## 6. Alterações Ainda Não Commitadas

- **Nenhuma** após o commit/push da V0.1 Parte 1 (`git status` limpo). Pastas geradas (`android/app/src/main/assets/public`, `native/build*`, `relatorios`) são ignoradas.

---

## 7. Dependências e Versões

- **Web/App ([`package.json`](../../package.json)):** sem novas dependências npm. `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`.
- **Android:** AGP `8.13.0`, Gradle `8.14.3`, **Kotlin `2.2.21` agora também em `android/app`**, `minSdk 24`, `compileSdk/targetSdk 36`, Java 21, `APK_MINIMO = 25` (inalterado — plugin opcional).
- **Nativo:** Android NDK `28.2.13676358`, CMake `3.31.6`, `c++_shared`, C++20, `-fno-fast-math`, `-Wl,-z,max-page-size=16384`, ABI `arm64-v8a`. Sem bibliotecas C++ externas ainda (`volk`, `VMA`, `GLM`, `SwappyVk`, `glslc` previstos para as partes seguintes).
- **Instalados no ambiente remoto (VM):** `npm ci`, NDK e CMake via `sdkmanager`.

---

## 8. Comandos Executados na Sessão

```bash
npm ci
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6"
cmake -S native -B native/build-host && cmake --build native/build-host && ctest --test-dir native/build-host
npm test
npm run android
node tools/html-offline/montar.mjs
cd android && ./gradlew assembleDebug assembleRelease testDebugUnitTest --no-daemon
# auditoria: llvm-readelf -l / -d nas .so do APK; zipalign -c -P 16 4
```

---

## 9. Resultados dos Testes

- `ctest` (host): **1/1 aprovado** (na VM sem GPU o motivo reportado é `missing_surface_extension`, esperado).
- `npm test`: **77 arquivos / 956 testes aprovados** (inclui 8 novos da ponte).
- Build web, sincronização Capacitor e HTML offline: **aprovados**.
- `assembleDebug`, `assembleRelease`, `testDebugUnitTest`: **BUILD SUCCESSFUL**.
- APK: todas as `.so` alinhadas a 16 KB; `zipalign -c -P 16 4` aprovado; `librefrigeracao_sim.so` sem `libvulkan.so` no `NEEDED`.
- **Não executado:** teste em aparelho físico (Galaxy S25 Ultra) e benchmarks — nenhuma medição foi inventada.

---

## 10. Erros Conhecidos

- Corrigido: mistura de cabeçalhos Bionic/glibc no teste de host (resolvido com *shim* de cabeçalhos Vulkan isolados).
- Corrigido: `./gradlew` deve ser executado dentro de `android/`.
- Avisos pré-existentes (não introduzidos): depreciações Kotlin do plugin BLE, `flatDir`, depreciações Gradle 9, *chunk* Vite > 500 kB.

---

## 11. Decisões Técnicas e Respectivas Justificativas

Formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) (ADR-001 a ADR-010). Aplicadas na V0.1 Parte 1:
- `dlopen` dinâmico de `libvulkan.so` e `dlsym` de ADPF (REV-01) — `minSdk 24` sem falha de carregamento;
- Kotlin `2.2.21` + `c++_shared` (REV-02), ELF 16 KB verificado (REV-03);
- Plugin opcional: a camada TypeScript cai no Canvas 2D se o plugin, a `.so` ou a ABI faltarem, ou em timeout de 3 s; opção manual de forçar Canvas 2D via `localStorage`;
- Renderizador mantido inativo até a Parte 2 (mesmo GPUs compatíveis Tier 3 continuam no Canvas 2D).

---

## 12. Hipóteses Ainda Não Validadas

1. Desempenho real do Canvas 2D no Galaxy S25 Ultra em QHD+ 120 Hz (Etapa 02A);
2. Detecção correta da Adreno 830 como Tier 3 no aparelho físico;
3. Viabilidade de ≥ 118 FPS na PoC Vulkan completa;
4. PSS combinado WebView + Vulkan com BLE ativo;
5. Comportamento térmico sustentado por 15 min.

---

## 13. Pendências e Riscos

- **`REV-07`** (revisão técnica independente externa) continua aberta;
- **Teste físico** da V0.1 Parte 1 no Galaxy S25 Ultra (verificar `capabilities()` e a linha "Vulkan no APK");
- **CI:** `.github/workflows/apk.yml` não é disparado em `feat/simulador-vulkan`; o runner precisará de NDK `28.2.13676358` + CMake `3.31.6` antes de qualquer merge;
- **Partes seguintes da V0.1:** SurfaceView, swapchain, *pre-rotation*, SwappyVk, DeviceLost, 2D/3D mínimos, Compute;
- **Etapa 02A:** coleta do baseline físico (não bloqueia o desenvolvimento);
- **Riscos:** fragmentação de drivers (mitigada por AVP 2022 + blocklist + fallback), aquecimento (ADPF), aumento do APK (~57 KB da `.so` + `libc++_shared`).

---

## 14. Próxima Ação Exata

1. Aguardar autorização do responsável para a **V0.1 — Parte 2** (SurfaceView + swapchain + 2D mínimo + ciclo de vida).
2. Opcional/paralelo: instalar o APK de depuração no Galaxy S25 Ultra e registrar o JSON de `capabilities()`; executar `tools/medir-simulador/coletar-baseline-s25u.ps1`.
3. Antes de qualquer merge: ajustar o CI para NDK/CMake e resolver `REV-07`.

---

## 15. Instruções para Reprodução do Ambiente

```bash
git fetch origin && git checkout feat/simulador-vulkan
npm ci
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6"   # Android SDK com cmdline-tools
npm test
cmake -S native -B native/build-host && cmake --build native/build-host && ctest --test-dir native/build-host
npm run android
cd android && ./gradlew assembleDebug
```

---

## 16. Restrições e Autorizações Vigentes

- **AUTORIZADO:** documentação em `docs/simulador-vulkan/`; script de baseline 02A; **V0.1 — Parte 1** (plugin, Kotlin/JNI, C++20/NDK/CMake, carregamento da `.so`, detecção Vulkan, fallback Canvas 2D). Commits e pushes apenas em `feat/simulador-vulkan`.
- **NÃO AUTORIZADO ATÉ NOVA AUTORIZAÇÃO EXPRESSA:**
  - V0.1 Parte 2 em diante (SurfaceView/swapchain/renderização), renderização avançada, **Vulkan Compute**, **motores científicos**;
  - merge na `main`;
  - alterar comportamento da BCCT, BLE ou Wear OS;
  - sobrescrever documentação histórica;
  - inventar medições;
  - registrar credenciais ou segredos.
