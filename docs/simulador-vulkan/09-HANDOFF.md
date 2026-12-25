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

- **Etapa atual:** **V0.1 — Parte 2 implementada** (PoC 2D de laboratório), sem teste em aparelho.
- **Última atividade concluída:** motor 2D portátil (`native/vk_engine/`), `SurfaceView` com *swapchain* e *pre-rotation*, gestos e ciclo de vida no Android, métodos `openPoc`/`closePoc`/`setPaused`, botão "Teste PoC Vulkan (Lab)" no Laboratório. O Canvas 2D continua sendo o motor do simulador (`rendererReady=false`).
- **Próxima etapa (aguardando autorização):** testar a PoC no Galaxy S25 Ultra; depois, partes seguintes da V0.1 (`SwappyVk`, ADPF, `DEVICE_LOST`, 3D, Compute).

---

## 4. Branch e Commit de Referência

- **Branch de trabalho desta parte:** `claude/zealous-maxwell-3om0h6`, com *pull request* para `feat/simulador-vulkan`.
- **Commit base na `main`:** `3cd7f5e`. A `main` avançou depois (71 commits até `e2c1af1` em 2026-12-25), com conflito em `android/app/build.gradle` e `MainActivity.java`.
- **Checkpoint anterior:** `3075d01` (V0.1 Parte 1).
- **Último commit:** consultar `git log -n 1 --oneline`.

---

## 5. Arquivos Criados, Modificados ou Removidos

- **V0.1 Parte 2:** lista completa em [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md) (entrada da Parte 2). A da Parte 1 está na entrada anterior.
- **BCCT (`src/core/`, `src/data/`), BLE, `InstrumentosService`, `relogio/` e `RefrigerationCanvas`:** **não alterados.**
- **Removidos:** nenhum.

---

## 6. Alterações Ainda Não Commitadas

- **Nenhuma** após o commit/push da V0.1 Parte 2.

---

## 7. Dependências e Versões

- **Web/App ([`package.json`](../../package.json)):** sem novas dependências npm. `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`.
- **Android:** AGP `8.13.0`, Gradle `8.14.3`, **Kotlin `2.2.21` agora também em `android/app`**, `minSdk 24`, `compileSdk/targetSdk 36`, Java 21, `APK_MINIMO = 25` (inalterado — plugin opcional).
- **Nativo:** Android NDK `28.2.13676358`, CMake `3.31.6`, `c++_shared`, C++20, `-fno-fast-math`, `-Wl,-z,max-page-size=16384`, ABI `arm64-v8a`. `volk` `vulkan-sdk-1.3.275.0` e VMA `v3.2.1` baixados pelo CMake com SHA-256; shaders por `glslc`/`spirv-opt` (do NDK no Android). `GLM` e `SwappyVk` previstos para as partes seguintes.
- **Instalados no ambiente remoto (VM):** `npm ci`, NDK e CMake via `sdkmanager`; `mesa-vulkan-drivers`, `vulkan-validationlayers`, `libvulkan-dev`, `glslc` e `spirv-tools` via `apt`.

---

## 8. Comandos Executados na Sessão

```bash
npm ci
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6"
sudo apt-get install -y mesa-vulkan-drivers vulkan-validationlayers libvulkan-dev glslc spirv-tools
cmake -S native -B native/build-host -DCMAKE_BUILD_TYPE=Debug && cmake --build native/build-host && ctest --test-dir native/build-host
npm test
npm run android
node tools/html-offline/montar.mjs
cd android && ./gradlew assembleDebug assembleRelease testDebugUnitTest lintDebug --no-daemon
# auditoria: llvm-readelf -l / -d nas .so do APK; zipalign -c -P 16 4
```

---

## 9. Resultados dos Testes

- `ctest` (host, lavapipe + *Validation Layers*): **4/4 aprovados**.
- `npm test`: **77 arquivos / 960 testes aprovados**.
- Build web, sincronização Capacitor e HTML offline: **aprovados**.
- `assembleDebug`, `assembleRelease`, `testDebugUnitTest`, `lintDebug`: **BUILD SUCCESSFUL**.
- APK: `.spv` em `assets/shaders/`; todas as `.so` alinhadas a 16 KB; `librefrigeracao_sim.so` sem `libvulkan.so` no `NEEDED`.
- **Não executado:** nada da parte Android em aparelho ou emulador (JNI, `SurfaceView`, gestos, rotação, segundo plano, FPS) — nenhuma medição foi inventada.

---

## 10. Erros Conhecidos

- Nenhum erro conhecido em aberto nos testes do computador.
- Limitações conhecidas da PoC: a criação do dispositivo e do *pipeline* roda na *thread* de interface ao abrir (tempo não medido); o APK não empacota *Validation Layers*; o leitor de tela ainda alcança a WebView atrás da PoC.
- Avisos pré-existentes (não introduzidos): depreciações Kotlin do plugin BLE, `flatDir`, depreciações Gradle 9, *chunk* Vite > 500 kB.
- Corrigidos na Parte 1: mistura de cabeçalhos Bionic/glibc no teste de host; `./gradlew` deve ser executado dentro de `android/`.

---

## 11. Decisões Técnicas e Respectivas Justificativas

Formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) (ADR-001 a ADR-011; a ADR-011 cobre a Parte 2). Aplicadas na V0.1 Parte 1:
- `dlopen` dinâmico de `libvulkan.so` e `dlsym` de ADPF (REV-01) — `minSdk 24` sem falha de carregamento;
- Kotlin `2.2.21` + `c++_shared` (REV-02), ELF 16 KB verificado (REV-03);
- Plugin opcional: a camada TypeScript cai no Canvas 2D se o plugin, a `.so` ou a ABI faltarem, ou em timeout de 3 s; opção manual de forçar Canvas 2D via `localStorage`;
- O simulador continua no Canvas 2D (`rendererReady=false`), também em GPUs Tier 3; só a PoC de laboratório desenha em Vulkan.

---

## 12. Hipóteses Ainda Não Validadas

1. Desempenho real do Canvas 2D no Galaxy S25 Ultra em QHD+ 120 Hz (Etapa 02A);
2. Detecção correta da Adreno 830 como Tier 3 no aparelho físico;
3. A PoC abrir, girar, ir para segundo plano e voltar sem falha no aparelho;
4. Sentido correto da *pre-rotation* no aparelho (conferido só por pixels no computador);
5. Viabilidade de ≥ 118 FPS na PoC completa;
6. PSS combinado WebView + Vulkan com BLE ativo;
7. Comportamento térmico sustentado por 15 min;
8. Em multijanela no Android 7–9, a tela da PoC pode ficar preta enquanto o app está sem foco.

---

## 13. Pendências e Riscos

- **`REV-07`** (revisão técnica independente externa) continua aberta;
- **Teste físico** das Partes 1 e 2 no Galaxy S25 Ultra;
- **CI:** `.github/workflows/apk.yml` não é disparado nesta branch; o *runner* precisará de NDK `28.2.13676358` + CMake `3.31.6` antes de qualquer merge;
- **Merge futuro:** conflitos com a `main` (`android/app/build.gradle`, `MainActivity.java`);
- **Partes seguintes da V0.1:** `SwappyVk`, ADPF, `DEVICE_LOST` completo, 3D, Compute;
- **Etapa 02A:** coleta do baseline físico (não bloqueia o desenvolvimento);
- **Riscos:** fragmentação de drivers (mitigada por AVP 2022 + blocklist + fallback), aquecimento (ADPF), aumento do APK.

---

## 14. Próxima Ação Exata

1. Instalar o APK de depuração no Galaxy S25 Ultra: Simulador › Laboratório › "Teste PoC Vulkan (Lab)". Conferir desenho, pinça e arrasto, giro nas quatro posições, segundo plano e volta, botão voltar, e anotar o que a tela mostrar (FPS, P95, CPU).
2. Com o resultado, decidir sobre as partes seguintes da V0.1.
3. Antes de qualquer merge: resolver os conflitos com a `main`, ajustar o CI e resolver `REV-07`.

---

## 15. Instruções para Reprodução do Ambiente

```bash
git fetch origin && git checkout claude/zealous-maxwell-3om0h6   # ou feat/simulador-vulkan, após o merge do pull request
npm ci
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6"   # Android SDK com cmdline-tools
sudo apt-get install -y mesa-vulkan-drivers vulkan-validationlayers libvulkan-dev glslc spirv-tools
npm test
cmake -S native -B native/build-host && cmake --build native/build-host && ctest --test-dir native/build-host
npm run android
cd android && ./gradlew assembleDebug
```

---

## 16. Restrições e Autorizações Vigentes

- **AUTORIZADO:** documentação em `docs/simulador-vulkan/`; script de baseline 02A; **V0.1 — Partes 1 e 2** (ver ADR-011 sobre a autorização da Parte 2).
- **NÃO AUTORIZADO ATÉ NOVA AUTORIZAÇÃO EXPRESSA:**
  - partes seguintes da V0.1, renderização avançada, **Vulkan Compute**, **motores científicos**;
  - merge na `main`;
  - alterar comportamento da BCCT, BLE ou Wear OS;
  - sobrescrever documentação histórica;
  - inventar medições;
  - registrar credenciais ou segredos.
