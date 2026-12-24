# 04 — Estado Atual do Projeto

**Última atualização:** 2026-12-24 (V0.1 — Parte 1 implementada e validada no ambiente remoto)  
**Agente responsável pelo checkpoint:** Google Antigravity  
**Branch ativa:** `feat/simulador-vulkan`  
**Commit base da `main`:** `3cd7f5e`  
**Commit anterior nesta branch:** `538a11e`  
**Status de implementação:** **V0.1 Parte 1 IMPLEMENTADA** (compilação e testes automatizados aprovados no ambiente remoto; teste em aparelho físico pendente) (exclusivamente infraestrutura nativa inicial: Plugin Capacitor, Kotlin `2.2.21`/JVM 21, JNI, C++20/NDK r28/CMake, carregamento de `librefrigeracao_sim.so`, detecção inicial de capacidades Vulkan via `dlopen` e fallback automático para Canvas 2D; baseline físico 02A desacoplado; `REV-07` permanece aberta; motores científicos, renderização avançada e Vulkan Compute ainda não autorizados).

---

## 1. Posição no Roadmap (Sequência Revisada — ADR-009)

| Etapa | Descrição | Estado |
|---|---|---|
| Etapa 01 | Auditoria técnica, científica e arquitetural do simulador atual | **CONCLUÍDA E APROVADA** |
| Etapa 01.5 | Especificação Alternativa C + implantação do protocolo documental (`f4e2b93`) | **CONCLUÍDA E APROVADA** |
| **Etapa 02A** | **Baseline empírico do simulador atual no Samsung Galaxy S25 Ultra físico** | **PROCEDIMENTO PRONTO (`07-BENCHMARKS.md`) · AGUARDANDO COLETA / AUTORIZAÇÃO** |
| **Etapa 02B / V0.1** | **PoC mínima Vulkan Nativo + Capacitor (Plugin/Kotlin/JNI/C++20/SurfaceView/2D+3D/Compute/SwappyVk/DeviceLost/Fallback)** | **PARTE 1 IMPLEMENTADA** (plugin, Kotlin/JNI, C++20/NDK/CMake, carregamento da `.so`, detecção de capacidades, fallback Canvas 2D) · **Partes seguintes aguardando autorização** |
| Etapa 03 | Núcleo científico portátil C++20/WASM (`refrigeracao_sci_core` — 5 motores) + `ciclo-props.bin` | **PENDENTE (DEPENDE DA APROVAÇÃO DE 02A E 02B)** |
| Etapa 04 | Motor 2D MSDF completo + Vulkan Compute multifásico + Gráficos $\log(P)\text{–}h$ e $P\text{–}V$ | **PENDENTE** |
| Etapa 05 | Motor 3D PBR completo + Protótipo Compressor Alternativo e VET em corte | **PENDENTE** |
| Etapa 06 | Expansão completa do parque 3D (7 compressores × 3 construções, 4 expansões, serpentinas) | **PENDENTE** |
| Etapa 07 | Extensibilidade N3 (CFD Viewer) e ciclos avançados ($\text{CO}_2$ transcrítico) | **FUTURO** |

---

## 2. Estado de Cada Motor e Subsistema

| Subsistema / Motor | Estado Atual | Observações |
|---|---|---|
| Aplicativo Web/Preact + Capacitor 8 | Plugin `SimuladorVulkan` registrado em `MainActivity` | Linha "Vulkan no APK" em `SobreApp`; plugin opcional (sem aumento de `APK_MINIMO`) |
| BCCT ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/)) | Intacta (`3cd7f5e`) | Fonte científica soberana preservada |
| Simulador Canvas 2D ([`src/ui/simulador/`](../../src/ui/simulador/)) | Ativo e preservado (`RefrigerationCanvas` inalterado; `SimulatorScreen` apenas consulta o motor e expõe `data-motor-grafico`) | Alvo do baseline 02A e fallback universal obrigatório |
| BLE (Elitech LMG-10W + Testo 552) & `InstrumentosService` | Intactos (`3cd7f5e`) | Alvo de validação de coexistência em 02A e 02B |
| Módulo Wear OS ([`relogio/`](../../relogio/)) | Intacto (`3cd7f5e`) | Já usa AGP `8.13.0` + Kotlin `2.2.21` |
| PoC Vulkan Nativo (`SimuladorVulkanPlugin` + `vk_engine` mínimo) | **V0.1 Parte 1 implementada** | [`native/`](../../native/), [`jni_entry.cpp`](../../android/app/src/main/cpp/jni_entry.cpp), [`SimuladorVulkanPlugin.kt`](../../android/app/src/main/java/app/refrigeracao/campo/simulador/SimuladorVulkanPlugin.kt), [`ponteVulkan.ts`](../../src/ui/simulador/native/ponteVulkan.ts). Renderizador Vulkan ainda inativo (`rendererReady=false`); Canvas 2D permanece ativo |
| 5 Motores Científicos (`sci::thermo`, `heat`, `fluid`, `numerics`, `geom`) | Especificados em `02-ARQUITETURA-VULKAN.md` | **Reordenados para Etapa 03** (após validar 02A e 02B) |
| Documentação `docs/simulador-vulkan/` (10 arquivos) | **Atualizada no Checkpoint 02** | Relatórios históricos `01` e `02` preservados integralmente |

---

## 3. Bloqueios, Pendências e Revisão Arquitetural

1. **Governança (bloqueio intencional):** Aguardando autorização expressa do responsável após revisão do procedimento da Etapa 02A e da especificação da PoC Vulkan (Etapa 02B).
2. **Pendência `REV-07` (Revisão técnica independente externa):** Não existe no repositório nem no histórico desta sessão o texto de uma revisão técnica independente externa anterior. Caso o responsável tenha apontamentos externos (ex.: de outro agente ou revisor), eles devem ser anexados/fornecidos para registro e resolução formal antes de iniciar a Etapa 02B.
3. **Pontos de auto-revisão técnica (`REV-01` a `REV-06`):** Identificados e já incorporados à especificação da Etapa 02B em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md#52-auto-revisão-arquitetural-interna-7-pontos-críticos-verificados-e-endereçados-antes-da-etapa-02b) (carregamento dinâmico `dlsym` de ADPF para `minSdk 24`, Kotlin `2.2.21` + `c++_shared`, alinhamento ELF 16 KB, `WindowInsets` *edge-to-edge* `targetSdk 36`, separação *pre-rotation* × picking e orçamento PSS combinado WebView+Vulkan).
4. **Coleta física pendente (Etapa 02A):** Depende de execução no Samsung Galaxy S25 Ultra físico do responsável (comandos ADB/Perfetto prontos em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md)).
5. **V0.1 Parte 1 (concluída no ambiente remoto):** `ctest` 1/1, Vitest 956/956, `assembleDebug`/`assembleRelease`/`testDebugUnitTest` aprovados, alinhamento 16 KB confirmado. **Pendências:** teste no Galaxy S25 Ultra físico; gatilho do CI (`apk.yml`) não cobre `feat/simulador-vulkan` e precisa instalar NDK `28.2.13676358` + CMake `3.31.6` antes de qualquer merge; Partes seguintes (SurfaceView/swapchain/2D mínimo, SwappyVk, DeviceLost, 3D, Compute) aguardam autorização.
