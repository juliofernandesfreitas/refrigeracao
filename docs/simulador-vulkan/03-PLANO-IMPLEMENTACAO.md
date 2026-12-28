# 03 — Plano de Implementação Incremental (Sequência Revisada: Validação Vulkan Primeiro)

**Referência arquitetural:** [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)  
**Coordenação e marcos de entrega:** [`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md)  
**Branch de desenvolvimento:** `feat/simulador-vulkan` (nunca direto na `main`)  
**Revisão de sequência:** **ADR-009 (2026-12-24)** + estratégia incremental (`V0.1` → `V0.2` → `V0.3` → `V0.4` → `V1.0`) — validar primeiro o **baseline empírico (Etapa 02A)** e a **PoC Vulkan (`V0.1` / Etapa 02B)**, entregando a **primeira versão utilizável (`V0.2` — Simulador 2D Vulkan sobre a BCCT existente)** sem depender da conclusão dos cinco motores científicos.  
**Status atual:** **Apenas planejamento documental. Nenhuma implementação de código-fonte, instalação de dependência ou merge na `main` foi autorizada até o momento.**

---

## 1. Visão Geral da Sequência e Entregas Incrementais (*Risk-First* + Valor Antecipado)

> [!NOTE]
> **Princípio de entrega:** A primeira versão utilizável (**V0.2**) não dependerá da conclusão dos cinco motores científicos (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`), pois utilizará diretamente a **BCCT existente** ([`src/core/`](../../src/core/)) enquanto os motores científicos são integrados progressivamente em **V0.4** até a consolidação dos sete motores em **V1.0**.

| Versão / Etapa | Nome | Objetivo Principal | Estado |
|---|---|---|---|
| **Etapa 01** | Auditoria Arquitetural | Mapear código atual, gargalos e avaliar alternativas tecnológicas | **CONCLUÍDA E APROVADA** |
| **Etapa 01.5** | Especificação Alternativa C + Protocolo Documental | Especificar plataforma Vulkan C++20/7 motores e versionar `docs/simulador-vulkan/` | **CONCLUÍDA E APROVADA** |
| **Etapa 02A** | **Baseline Empírico (S25 Ultra físico)** | Medir o simulador Canvas 2D atual em QHD+ 120 Hz com BLE/Wear OS | **PROCEDIMENTO PRONTO · AGUARDANDO EXECUÇÃO/AUTORIZAÇÃO** |
| **V0.1 (Etapa 02B)** | **PoC Mínima Vulkan Nativo + Capacitor** | Validar toda a pilha nativa (Plugin/Kotlin/JNI/C++20/NDK/CMake/SurfaceView/Vulkan Graphics 2D+3D + Compute/SwappyVk/DeviceLost/Fallback) antes de evoluir para produto | **ESPECIFICADA · AGUARDANDO AUTORIZAÇÃO** |
| **V0.2** | **Simulador 2D Vulkan sobre a BCCT existente** *(1ª versão utilizável)* | Motor 2D MSDF + Compute multifásico em QHD+ 120 Hz consumindo a **BCCT existente**, sem depender dos 5 motores científicos | **PLANEJADA (DEPENDE DE 02A E V0.1)** |
| **V0.3** | **Expansão Gráfica 3D** | Motor 3D PBR (`gfx::render3d`: GGX+IBL+KTX2/ASTC) com corte seccional e termografia 3D conectado inicialmente à BCCT existente | **PLANEJADA** |
| **V0.4** | **Integração Progressiva dos Motores Científicos** | Acoplar gradualmente `refrigeracao_sci_core` (`thermo`, `heat`, `fluid`, `numerics`, `geom`) + `ciclo-props.bin` (CoolProp) com paridade BCCT | **PLANEJADA** |
| **V1.0** | **Consolidação dos Sete Motores** | Plataforma completa unificando os 7 motores (`sci::*` + `gfx::*`), parque 3D completo, gráficos $\log(P)\text{–}h$/$P\text{–}V$, C++20/WASM e extensibilidade N3 | **PLANEJADA** |

### 1.1 V0.2 — cronograma vigente (revisto em 2026-12-25)

**Alteração de prioridade do proprietário:** o **modo Ao vivo** no simulador Vulkan sai do escopo da V0.2 e fica **adiado sem data**. O modo "Ao vivo (manifold)" do simulador Canvas 2D continua como está. A tabela acima e o [`10`](./10-COORDENACAO-CHATGPT.md) §1, onde citam o Ao vivo na V0.2, valem com esta ressalva.

| Parte | Escopo | Estado |
|---|---|---|
| V0.2 Parte 1 | Primeiro simulador 2D em Vulkan a partir da BCCT (ADR-015), gestos (ADR-016), paisagem e equipamentos (ADR-017) | **Concluída**, na `main` |
| **V0.2 2A** | Atualização dinâmica da cena | **Implementada** em `feat/simulador-vulkan` (ADR-018); sem teste em aparelho e fora da `main` |
| V0.2 2B | Interação com os componentes, desenhos novos e mecanismos internos, em nove entregas ([plano](./planos/2026-12-25-v02-parte2b.md)) | **2B.1 a 2B.3 e 2B.4-B implementadas** (ADR-019 a ADR-022, fora da `main`; 2B.4-B sem relato de aparelho); 2B.4-C a E e 2B.5 a 2B.9 aguardando autorização |
| **Reavaliação gráfica e de interação** | Qualidade gráfica e interação do simulador 2D em Vulkan | **Próxima etapa** (proprietário, 2026-12-26); não iniciada ([`09`](./09-HANDOFF.md) §14) |
| V0.2 2C | Integração, refinamento gráfico e validação final | **Aguardando autorização** |
| Modo Ao vivo no Vulkan | Na página do Simulador ([`37`](./37-AO-VIVO-NO-VULKAN.md)) | **Retomado e implementado em 2026-12-28**, sem teste em aparelho |

---

## 2. ETAPA 02A — Baseline Empírico no Samsung Galaxy S25 Ultra Físico

O procedimento completo, reproduzível, com ferramentas (ADB, Perfetto, Android GPU Inspector, Snapdragon Profiler, Samsung GPUWatch, Chrome DevTools e `MedidorCadencia`), cenários **B0 a B8** e divisão entre tarefas manuais e automatizáveis está formalizado em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md#3-etapa-02a--procedimento-detalhado-e-reproduzível-de-baseline-empírico-no-samsung-galaxy-s25-ultra-físico).

**Critério de conclusão da Etapa 02A:**
1. Cenários mínimos **B0, B1, B2, B3, B5, B6 e B7** executados no Samsung Galaxy S25 Ultra físico em **QHD+ (`3120 × 1440`) a 120 Hz**;
2. Dados reais preenchidos em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md#4-tabela-de-medições-reais-no-samsung-galaxy-s25-ultra-preenchimento-exclusivo-com-dados-coletados) (FPS, P50/P90/P95/P99/máx, *jank*, CPU/GPU, PSS, latência de toque, curva térmica de 15 min, bateria e coexistência BLE + Wear OS);
3. Nenhum dado estimado ou interpolado misturado aos resultados medidos.

---

## 3. ETAPA 02B — Especificação Detalhada da Prova de Conceito (PoC) Mínima Vulkan

**Objetivo da Etapa 02B:** Validar end-to-end — com escopo mínimo, isolado e 100% reversível — que a pilha **Capacitor 8 + Kotlin + JNI + C++20 + NDK/CMake + SurfaceView + Vulkan Graphics (2D + 3D) + Vulkan Compute + SwappyVk + ADPF + Fallback Canvas 2D** compila no CI, roda com estabilidade no Galaxy S25 Ultra físico (QHD+ 120 Hz), não regride BCCT/BLE/Wear OS e falha de modo seguro para o Canvas 2D em qualquer anomalia.

**Explicitamente FORA da Etapa 02B:** os 5 motores científicos (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`), tabelas estendidas CoolProp, modelos CAD 3D dos 7 compressores, build Emscripten WASM e alterações na BCCT.

### 3.1 Arquitetura da PoC Mínima (15 Requisitos Técnicos)

| # | Componente | Especificação Técnica Exata para a PoC 02B |
|---|---|---|
| **1** | **Plugin Capacitor** | `SimuladorVulkanPlugin.kt` (`@CapacitorPlugin(name = "SimuladorVulkan")`), registrado em [`MainActivity.java`](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java) ao lado dos 4 plugins existentes. Métodos públicos mínimos: `capabilities()`, `openPoc(options)`, `closePoc()`, `setMode(mode)`, `setPaused(paused)`, `simulateDeviceLost()` *(somente debug para teste de resiliência)*. Eventos enviados ao JS em baixa frequência ($\le 2\text{ Hz}$): `metrics` (FPS, P95, GPU ms, CPU ms, `ThermalStatus`, `headroom`) e `event` (`ready`, `touchPick`, `fallbackActivated`). |
| **2** | **Kotlin** | Habilitar `id 'org.jetbrains.kotlin.android'` versão **`2.2.21`** em [`android/build.gradle`](../../android/build.gradle) / [`android/app/build.gradle`](../../android/app/build.gradle) — **idêntica à versão já comprovada no módulo [`relogio/build.gradle`](../../relogio/build.gradle)** com AGP `8.13.0` (JVM 17). |
| **3** | **JNI** | `NativeBridge.kt` ↔ `android/app/src/main/cpp/jni_entry.cpp`. Ciclo de vida rigoroso com `JavaVM*` e `GlobalRef` limpa em `nativeDestroy()`. Passagem do `Surface` via `ANativeWindow_fromSurface()` (com `ANativeWindow_release()` garantido). Transferência de comandos/telemetria por **`ByteBuffer.allocateDirect()` (zero-copy)** sem alocação de objetos Java/Kotlin no laço de renderização. |
| **4** | **C++20** | Compilação com `-std=c++20`, `-Wall -Wextra`, RAII estrito para todos os handles Vulkan, `std::atomic` / filas SPSC lock-free entre UI e Render Thread, zero alocação dinâmica (`new`/`malloc`) no hot loop de quadro. |
| **5** | **Android NDK & CMake** | `native/CMakeLists.txt` integrado via `externalNativeBuild { cmake { ... } }` em `android/app/build.gradle`. **Android NDK r28+ LTS** (alinhamento ELF **16 KB** nativo, obrigatório em Android 15/16), `abiFilters 'arm64-v8a'`, STL consistente `ANDROID_STL=c++_shared` (compatível com AGDK `SwappyVk`). Compilação AOT de shaders GLSL 4.60 → SPIR-V via `glslc` + `spirv-opt` no CMake (zero `libshaderc` no APK). Bibliotecas mínimas da PoC: `volk`, `VMA`, `GLM` e `SwappyVk`. |
| **6** | **`SurfaceView`** | `SimuladorSurfaceHost.kt` cria um `SurfaceView` dedicado anexado ao `CoordinatorLayout` raiz em **modo expandido/overlay limpo** (sem *hole-punching* sobre scroll do WebView), respeitando `WindowInsets` (*edge-to-edge* Android 15/16) e botão Voltar do Android. Gestos (toque, pinça, arrasto/órbita) tratados nativamente em `SurfaceView.onTouchEvent()` e enviados à fila lock-free da Render Thread (eliminando ida e volta pela bridge JS). |
| **7** | **Inicialização Vulkan** | `volkInitialize()` → `VkInstance` (Validation Layers **somente** em build `debug`) → `VkSurfaceKHR` (Android) → seleção de `VkPhysicalDevice` → fila Graphics+Compute (e Transfer se distinta) → `VkDevice` + `volkLoadDevice()` → `VmaAllocator` → `VkSwapchainKHR` (3 imagens, `FIFO`/`MAILBOX`, *pre-rotation* via `currentTransform`) → `VkPipelineCache` persistente em `context.cacheDir` → 2 *frames-in-flight*. |
| **8** | **Detecção de Capacidades da GPU** | `capabilities()` consulta antes de abrir qualquer superfície: `apiVersion`, `vendorID`, `deviceID`, `deviceName`, `driverVersion`, conformidade **AVP 2022** (Vulkan 1.1 + `VK_KHR_create_renderpass2`, `shaderInt16`), disponibilidade de recursos Vulkan 1.3 (`synchronization2`, `shaderFloat16`, `VK_EXT_present_timing`), `maxComputeWorkGroupInvocations`, tamanho de memória e verificação contra blocklist de drivers instáveis. Retorna `{ supported, reason, tierRecommended, abiVersion }`. |
| **9** | **Renderização 2D Mínima** | Cena 2D sintética de validação em GPU (sem dependência da BCCT): tubulação fechada parametrizada com curvas em U desenhada via SDF/ribbons instanciados com AA analítico (`fwidth`), mapa de cor contínuo via Textura 1D, zoom suave $1\times \to 16\times$ e pan por gestos nativos — **comprovando resolução nativa QHD+ e ausência total do pico de repintura de zoom (gargalo G2)**. |
| **10** | **Renderização 3D Mínima** | Cena 3D procedural simples (ex.: conjunto cilindro + pistão + biela em movimento harmônico com órbita interativa 360°) usando pipeline PBR mínimo (GGX + luz direcional + ambiente), **Render Pass único TBDR** com `Depth` (`D24_UNORM_S8_UINT` ou `D32_SFLOAT`) e **MSAA 4× *on-tile*** marcados como `VK_IMAGE_USAGE_TRANSIENT_ATTACHMENT_BIT` + `LAZILY_ALLOCATED` + `STORE_OP_DONT_CARE` (validando 0 stores de depth/MSAA em LPDDR5X na Adreno 830). |
| **11** | **Vulkan Compute Básico** | Kernel `particles_poc.comp` (SPIR-V AOT) atualizando **10.000 partículas** em SSBO ping-pong (`workgroup_size = 64`), sincronizado por **barreira única (`VkMemoryBarrier2` / `vkCmdPipelineBarrier`)** executada **antes** do Render Pass único (separação estrita Compute → Graphics), renderizadas via instancing / `vkCmdDrawIndirect` sobre a cena 2D/3D. |
| **12** | **Ciclo de Vida Android** | `LifecycleObserver` + `SurfaceHolder.Callback`: `surfaceCreated`/`surfaceChanged` (criação/recriação de swapchain com *pre-rotation* sem perder estado); `onPause`/`onStop` (pausa imediata da Render Thread + `vkDeviceWaitIdle` + liberação do swapchain, garantindo 0% GPU em tela bloqueada); `onConfigurationChanged` (rotação retrato ↔ paisagem sem crash); `onTrimMemory` (persistência do `VkPipelineCache` e limpeza de staging); modo **Pausa = 0 FPS** (*on-demand*) liberando LTPO. |
| **13** | **Frame Pacing & ADPF** | Integração de **`SwappyVk`** (AGDK) via `SwappyVk_setFunctionProvider` + `Surface.setFrameRate()` alinhado à escolha de [`TaxaTelaPlugin.java`](../../android/app/src/main/java/app/refrigeracao/campo/TaxaTelaPlugin.java). Instrumentação com `VkQueryPool` (tempo GPU) + `ATrace_beginSection`/`endSection` (Perfetto). Leitura de **ADPF NDK (`AThermal` / `APerformanceHint`) carregada dinamicamente via `dlsym`** (guardada por `android_get_device_api_level()` para compatibilidade segura com `minSdk 24`!). |
| **14** | **Tratamento de Erros & `DEVICE_LOST`** | Tratamento explícito de: `VK_ERROR_OUT_OF_DATE_KHR` e `VK_SUBOPTIMAL_KHR` (recriação limpa de swapchain); falha na criação de instância/device/pipeline (retorno estruturado sem exceção não tratada nem ANR); **`VK_ERROR_DEVICE_LOST`** (destruição ordenada, 1 tentativa controlada de reinicialização; se falhar novamente ou ocorrer 2× na mesma sessão, registra log diagnóstico, fecha o `SurfaceView` nativo e dispara evento `fallbackActivated` com transição imediata e limpa para o Canvas 2D). |
| **15** | **Fallback Canvas 2D & Preservação Integral** | A PoC fica atrás de uma entrada experimental isolada (ex.: botão/chave **"Teste PoC Vulkan (Lab)"** visível somente quando `capabilities().supported === true`, com o simulador Canvas 2D padrão intacto). Na Web, PWA, HTML offline ou Android sem AVP 2022, a interface continua idêntica à `main`. **Zero alterações** em `src/core/` (BCCT), `src/bluetooth/`, `InstrumentosService.java`, `RelogioPlugin.java` ou `relogio/`. |

### 3.2 Critérios Objetivos de Aprovação da Etapa 02B (Gates Go / No-Go)

A Etapa 02B só será considerada **APROVADA** (liberando o início da Etapa 03 — os 5 motores científicos) quando **todos** os critérios abaixo forem verificados:

| Categoria | Critério Objetivo de Aprovação | Como Verificar |
|---|---|---|
| **Build & Conformidade** | Build `assembleRelease` e `assembleDebug` verdes no CI GitHub Actions; **0 erros/warnings nas Vulkan Validation Layers** em 5 min de uso debug; **alinhamento ELF 16 KB aprovado** em todas as `.so` do APK (`llvm-objdump` + `zipalign -c -P 16`). | GitHub Actions + `logcat` debug + `zipalign` |
| **Desempenho S25 Ultra (QHD+ 120 Hz)** | Na cena PoC (2D SDF + 3D PBR MSAA 4× + Compute 10.000 partículas) em QHD+ `3120 × 1440`: **FPS médio $\ge 118\text{ FPS}$**, **P95 de frame time $\le 7{,}5\text{ ms}$**, **P99 $\le 8{,}33\text{ ms}$**, **zero pico de zoom $> 8{,}33\text{ ms}$** (comparado diretamente ao baseline 02A). | Perfetto *FrameTimeline* + `SwappyStats` + `VkQueryPool` |
| **Eficiência TBDR/GMEM (Adreno 830)** | **Zero stores de Depth/MSAA para LPDDR5X** no Render Pass principal e separação Compute → Graphics sem *mid-pass flush*. | Snapdragon Profiler / Android GPU Inspector |
| **Estabilidade, Lifecycle & Resiliência** | 20 ciclos seguidos de abrir/fechar PoC, 10 rotações retrato↔paisagem, 5 bloqueios/desbloqueios de tela e teste forçado `simulateDeviceLost()` resultando em **0 crashes, 0 ANRs, 0 leaks de memória** (delta PSS $\le 5\text{ MB}$ após fechar) e **fallback imediato para Canvas 2D**. | Teste instrumentado + `dumpsys meminfo` + `logcat` |
| **Regressão Zero do App Existente** | 100% de `npm test` passando; `npm run build` e HTML offline ([`tools/html-offline/montar.mjs`](../../tools/html-offline/montar.mjs)) verdes com 0 erros; **coexistência comprovada em campo com Elitech LMG-10W (BLE 1 Hz), `InstrumentosService` em tela bloqueada e Galaxy Watch (Wear OS)** sem perda de pacotes nem desconexões causadas pelo motor Vulkan. | Vitest + Playwright offline + ensaio no S25 Ultra com manifold/relógio |

### 3.3 Estratégia de Reversão (Rollback) da Etapa 02B
- A PoC é isolada em `native/`, `android/app/src/main/kotlin/.../simulador/` e `src/ui/simulador/native/` atrás de *feature flag*.
- Em produção/usuário: desativar a flag ou falhar em `capabilities()` restaura 100% do Canvas 2D atual sem tocar na BCCT.
- Em Git: revert limpo de commits na branch `feat/simulador-vulkan`, com a `main` 100% preservada.

---

## 4. Etapas Subsequentes (Executadas Somente Após Aprovação de 02A e 02B)

- **Etapa 03 — Núcleo Científico Portátil C++20 (`refrigeracao_sci_core`) & WASM:** `tools/gerar_props_estendidas.py` (CoolProp → `ciclo-props.bin`) + 5 motores científicos (`thermo`, `heat`, `fluid`, `numerics`, `geom`) + `abi_v1.hpp` + testes Catch2 (`ctest`, paridade $\le 10^{-4}\text{ K}$ vs. [`saturacao.ts`](../../src/core/saturacao.ts), erro $< 0{,}3\%$ vs. CoolProp, conservação de energia $< 10^{-4}$) + build Emscripten WASM para fallback Web/Offline.
- **Etapa 04 — Motor 2D MSDF Completo + Vulkan Compute Multifásico + Gráficos Científicos:** Esquemático completo do circuito em GPU com atlas MSDF (`Atkinson Hyperlegible Next`), 15k–20k partículas guiadas por fração de vazio $\alpha_v(s)$, mapas térmicos/pressão e diagramas $\log(P)\text{–}h$ e $P\text{–}V$ em tempo real.
- **Etapa 05 — Motor 3D PBR Completo + Protótipo Vertical:** PBR GGX+IBL+KTX2/ASTC + `fastgltf` + `meshoptimizer` + corte seccional + termografia 3D com **Compressor Alternativo** e **VET em corte** acionados pelo `sci_core`.
- **Etapa 06 — Expansão Completa do Parque 3D:** Demais 6 princípios de compressor, 3 carcaças, 4 expansões, serpentinas aletadas com geada procedural e acessórios comerciais (cobertura 100% dos 6 presets e 21 combinações).
- **Etapa 07 — Extensibilidade Avançada:** `IN3FieldProvider` + `n3_volume_slice.comp` (resultados CFD externos N3) e ciclos avançados ($\text{CO}_2$ transcrítico / multi-evaporador) somente após aprovação nas fichas da BCCT.

---

## 5. Revisão Arquitetural Pré-Implementação (Pendências e Apontamentos)

### 5.1 Situação da Revisão Técnica Independente Externa

> [!WARNING]
> **[FATO COMPROVADO] Revisão técnica independente externa ainda não consta no repositório:** Uma varredura integral no repositório (`docs/`, `entregas/` e histórico Git) e nesta conversa confirmou que **não há nenhum arquivo nem transcrição contendo apontamentos de uma revisão técnica independente externa** produzida fora desta sessão.
>
> **Ação obrigatória antes de autorizar a implementação:** Caso você tenha obtido uma revisão técnica independente (por exemplo, via Claude, ChatGPT ou revisão humana) com apontamentos específicos, forneça o texto/arquivo para que cada item seja auditado, incorporado formalmente à documentação (`05-DECISOES-TECNICAS.md` / `02-ARQUITETURA-VULKAN.md`) e rastreado com status `Resolvido` ou `Pendente`.

### 5.2 Auto-Revisão Arquitetural Interna (7 Pontos Críticos Verificados e Endereçados Antes da Etapa 02B)

Independentemente de eventual revisão externa, a auditoria crítica interna sobre [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md) e [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) identificou e registrou os seguintes pontos técnicos que **devem ser cumpridos desde o primeiro commit da Etapa 02B**:

| ID | Ponto Identificado na Auto-Revisão | Risco se Ignorado | Resolução Definida | Status |
|---|---|---|---|---|
| **REV-01** | **Incompatibilidade de símbolos ADPF NDK com `minSdk 24`** (`AThermal` entra na API 30/31; `APerformanceHint` na API 33) | Crash imediato (`UnsatisfiedLinkError`) ao carregar `librefrigeracao_sim.so` em Android 7–12 | Carregar funções `AThermal_*` e `APerformanceHint_*` **dinamicamente via `dlopen("libandroid.so")` + `dlsym`** com guarda `android_get_device_api_level()`. | **Endereçado na spec 02B** |
| **REV-02** | **Versão do Kotlin e consistência de STL C++ com AGDK `SwappyVk`** | Conflito Gradle ou crash de ABI se misturar `c++_static` com `SwappyVk` / múltiplas `.so` | Fixar **Kotlin `2.2.21`** (mesma versão já validada com AGP `8.13.0` em [`relogio/build.gradle`](../../relogio/build.gradle)) e usar **`ANDROID_STL=c++_shared`** uniformemente. | **Endereçado na spec 02B** |
| **REV-03** | **Alinhamento ELF 16 KB em todas as `.so` transitivas (Android 15/16)** | Rejeição/falha em dispositivos Android 15/16 de página 16 KB (incluindo futuras builds Play Store) | Fixar **NDK r28+ LTS** e validar **todas** as `.so` empacotadas (`librefrigeracao_sim.so`, `libc++_shared.so`, `libswappyvk.so`) no CI com `llvm-objdump` + `zipalign -c -P 16`. | **Endereçado na spec 02B** |
| **REV-04** | ***Edge-to-Edge* e `WindowInsets` em `targetSdk 36` (Android 16)** | Botões/HUD ou bordas do `SurfaceView` sobrepostos à barra de status/navegação | Aplicar `ViewCompat.setOnApplyWindowInsetsListener` no container do `SurfaceView` em `SimuladorSurfaceHost.kt`. | **Endereçado na spec 02B** |
| **REV-05** | **Coerência de *pre-rotation* Vulkan × coordenadas de toque `onTouchEvent`** | Picking/arrasto girado 90°/180°/270° quando o aparelho gira | Manter matemática de câmera/picking em coordenadas lógicas da janela e aplicar `VkSurfaceTransformFlagBitsKHR` apenas na matriz final de clip-space no *vertex shader*. | **Endereçado na spec 02B** |
| **REV-06** | **Pressão de memória combinada WebView + Vulkan + `InstrumentosService`** | LMK (*Low Memory Killer*) do Android encerrar processo ou prejudicar coleta BLE em segundo plano | Medir PSS combinado já na Etapa 02B (teto PoC $\le +40\text{ MB}$), liberar *swapchain* e caches transitórios em `onPause`/`onStop` e reagir a `onTrimMemory`. | **Endereçado na spec 02B** |
| **REV-07** | **Texto da revisão técnica independente externa ausente no repositório** | Possível apontamento externo ainda não refletido na documentação | **PENDENTE DE FORNECIMENTO / CONFIRMAÇÃO DO RESPONSÁVEL** antes da autorização da Etapa 02B. | **ABERTA** |
