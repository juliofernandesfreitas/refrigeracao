# 08 — Histórico de Alterações (Changelog)

Todas as alterações relevantes do projeto Simulador Vulkan são registradas aqui em ordem cronológica, em português do Brasil, de forma cumulativa e não destrutiva.

---

## [Checkpoint 01] — 2026-12-24 — Auditoria, Especificação Vulkan Nativo e Protocolo Documental

- **Branch:** `feat/simulador-vulkan` (criada a partir de `main` no commit `3cd7f5e`)
- **Agente:** Google Antigravity
- **Escopo:** Somente documentação e especificação arquitetural (zero alterações em código-fonte, zero dependências instaladas, sem merge na `main`).
- **O que foi realizado:**
  1. Concluída e aprovada a **Etapa 01 — Auditoria Arquitetural** do simulador atual ([`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md)), preservada integralmente com referências relativas ao repositório.
  2. Elaborada a **Especificação Arquitetural Refinada da Alternativa C** ([`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)), detalhando os 7 motores especializados, Vulkan Graphics + Compute (TBDR/GMEM Adreno 830), seleção de bibliotecas consolidadas, núcleo portátil C++20/WASM, integração Capacitor/JNI/SwappyVk/ADPF, alinhamento 16 KB, fallback Canvas 2D e preservação integral da BCCT.
  3. Implantada a estrutura permanente `docs/simulador-vulkan/` (`00` a `09`) com protocolo obrigatório de rastreabilidade, ADRs (`ADR-001` a `ADR-008`), plano incremental, matriz de testes, protocolo de benchmarks e documento de continuidade [`09-HANDOFF.md`](./09-HANDOFF.md).
- **Situação:** Aguardando autorização expressa do responsável antes de iniciar a **Etapa 02**.

## [Checkpoint 02] — 2026-12-24 — Reordenação do Plano (Etapas 02A e 02B), Protocolo de Baseline e Revisão Arquitetural

- **Branch:** `feat/simulador-vulkan` (sobre commit `f4e2b93`)
- **Agente:** Google Antigravity
- **Escopo:** Alterações exclusivamente documentais em `docs/simulador-vulkan/` (zero alterações em código-fonte, zero dependências instaladas, sem merge na `main`).
- **O que foi realizado:**
  1. Registradas **ADR-009** (inversão *Risk-First*: validar baseline físico 02A e infraestrutura gráfica Vulkan/Capacitor 02B antes dos 5 motores científicos) e **ADR-010** (requisitos técnicos da PoC para `minSdk 24`, Kotlin `2.2.21`, `c++_shared`, ELF 16 KB, `WindowInsets` e *pre-rotation*).
  2. Especificado em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) o procedimento completo e reproduzível da **Etapa 02A** no Samsung Galaxy S25 Ultra físico (ferramentas ADB, Perfetto, AGI, Snapdragon Profiler, GPUWatch, Chrome DevTools, cenários B0–B8 e separação manual vs. automatizável).
  3. Especificada em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) a **Etapa 02B (PoC Mínima Vulkan)** com 15 requisitos técnicos detalhados, critérios objetivos Go/No-Go, testes de regressão e estratégia de rollback.
  4. Registrada na seção de **Revisão Arquitetural** a auto-revisão pré-PoC (`REV-01` a `REV-06`) e a pendência explícita **`REV-07`** informando que eventual revisão técnica independente externa ainda não consta no repositório.
  5. Atualizados [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md), [`06-VALIDACAO-E-TESTES.md`](./06-VALIDACAO-E-TESTES.md) e [`09-HANDOFF.md`](./09-HANDOFF.md), preservando integralmente [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md) e [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md).
- **Situação:** Aguardando execução/coleta da **Etapa 02A** e autorização expressa do responsável antes de iniciar qualquer implementação (Etapa 02B).

## [Etapa 02A — Parte 1] — 2026-12-24 — Script PowerShell Windows para Diagnóstico Inicial via ADB

- **Branch:** `feat/simulador-vulkan` (sobre commit `432df1d`)
- **Agente:** Google Antigravity
- **Escopo:** Implementação exclusiva da Parte 1 da Etapa 02A (ferramenta auxiliar de leitura via ADB; zero código Vulkan, zero motores científicos, zero alteração no aplicativo/BCCT, sem merge na `main`).
- **O que foi realizado:**
  1. Criado [`tools/medir-simulador/coletar-baseline-s25u.ps1`](../../tools/medir-simulador/coletar-baseline-s25u.ps1) para Windows PowerShell (5.1+ / 7+), operando **100% em modo somente leitura**.
  2. Implementada detecção do Samsung Galaxy S25 Ultra via ADB (`adb devices -l` + `getprop`), verificação de resolução, densidade, taxa de atualização, versão do Android/WebView, estado da bateria, memória (sistema e PSS do app), CPU e estado térmico (`thermalservice`), com gravação datada em pasta de relatórios (`resumo-baseline-02a.txt`, `dados-baseline-02a.json` e `brutos/`).
  3. Implementado tratamento de erros de ADB ausente, falta de permissão (`unauthorized` / SELinux), múltiplos aparelhos e desconexão, com mensagens simples em português do Brasil.
  4. Atualizado [`09-HANDOFF.md`](./09-HANDOFF.md).
- **Situação:** Aguardando execução do script no Windows com o Galaxy S25 Ultra conectado para avançar na coleta da **Etapa 02A**; implementação Vulkan (**V0.1 / Etapa 02B**) segue aguardando autorização expressa.


## [V0.1 — Parte 1] — 2026-12-24 — Infraestrutura Nativa Inicial (Plugin Capacitor, Kotlin/JNI, C++20/NDK/CMake, Detecção Vulkan e Fallback Canvas 2D)

- **Branch:** `feat/simulador-vulkan` (sobre commit `538a11e`)
- **Agente:** Google Antigravity
- **Escopo autorizado:** apenas a primeira parte da infraestrutura nativa da V0.1. Sem motores científicos, sem renderização avançada, sem Vulkan Compute, sem merge na `main`. BCCT, BLE e Wear OS não alterados.
- **Arquivos criados:**
  - [`native/CMakeLists.txt`](../../native/CMakeLists.txt) — biblioteca `refrigeracao_sim` (Android) e teste de host (`ctest`).
  - [`native/include/refrigeracao/abi_version.hpp`](../../native/include/refrigeracao/abi_version.hpp) — versão de ABI (`1`) e estágio nativo.
  - [`native/vk_caps/vk_capabilities.hpp`](../../native/vk_caps/vk_capabilities.hpp) / [`.cpp`](../../native/vk_caps/vk_capabilities.cpp) — `dlopen("libvulkan.so")` dinâmico (sem `-lvulkan`), verificação mínima AVP 2022, blocklist de drivers, rejeição de GPU por software, classificação em tiers 1–3, sondagem ADPF via `dlsym` condicionada ao nível de API (REV-01), serialização JSON.
  - [`native/tests/vk_capabilities_test.cpp`](../../native/tests/vk_capabilities_test.cpp) — 7 cenários de decisão.
  - [`android/app/src/main/cpp/jni_entry.cpp`](../../android/app/src/main/cpp/jni_entry.cpp) — `JNI_OnLoad`, `nativeGetAbiVersion`, `nativeDetectCapabilitiesJson` (exceções C++ capturadas).
  - [`NativeVulkanBridge.kt`](../../android/app/src/main/java/app/refrigeracao/campo/simulador/NativeVulkanBridge.kt) e [`SimuladorVulkanPlugin.kt`](../../android/app/src/main/java/app/refrigeracao/campo/simulador/SimuladorVulkanPlugin.kt) — carregamento protegido da `.so`, checagem de ABI, cache, métodos `capabilities` e `status`.
  - [`src/ui/simulador/native/ponteVulkan.ts`](../../src/ui/simulador/native/ponteVulkan.ts) — decisão pura de motor, timeout de 3 s, hook `useMotorSimulador`, chave `refrigeracao.simulador.forcar-canvas2d.v1`.
  - [`tests/simulador-vulkan-ponte.test.ts`](../../tests/simulador-vulkan-ponte.test.ts) — 8 testes.
- **Arquivos modificados:** `android/build.gradle` (plugin Kotlin `2.2.21`), `android/app/build.gradle` (Kotlin, NDK `28.2.13676358`, `arm64-v8a`, C++20 sem *fast-math*, `c++_shared`, páginas flexíveis 16 KB, CMake `3.31.6`, JVM 21), `MainActivity.java` (registro do plugin), `proguard-rules.pro`, `.gitignore`, `SimulatorScreen.tsx` (consulta de motor + `data-motor-grafico`, `RefrigerationCanvas` intacto), `SobreApp.tsx` (linha "Vulkan no APK"), `04-ESTADO-ATUAL.md`, `09-HANDOFF.md`.
- **Resultados (ambiente remoto Linux, sem aparelho físico):**
  - `ctest` (host): 1/1 aprovado.
  - `npm test`: 77 arquivos / 956 testes aprovados (inclui os 8 novos).
  - `npm run android` (tsc + vite + cap sync) e `node tools/html-offline/montar.mjs`: aprovados.
  - `./gradlew assembleDebug assembleRelease testDebugUnitTest` (em `android/`): BUILD SUCCESSFUL.
  - Auditoria do APK: todas as `.so` com `LOAD` alinhado em 2**14; `zipalign -c -P 16 4` aprovado; `librefrigeracao_sim.so` (~57 KB) sem dependência de `libvulkan.so` nem de símbolos ADPF no `NEEDED`.
- **Erros encontrados e corrigidos:** teste de host misturava cabeçalhos Bionic do NDK com glibc → criado *shim* que expõe só `vulkan/` e `vk_video/`; `./gradlew` executado na raiz → executar dentro de `android/`; `502` transitório do GitHub em push anterior → nova tentativa bem-sucedida.
- **Pendências:** `REV-07` aberta; teste no Galaxy S25 Ultra físico; gatilho do CI e instalação de NDK/CMake no runner; Partes seguintes da V0.1 (SurfaceView, swapchain, 2D/3D mínimos, SwappyVk, DeviceLost, Compute).
- **Situação:** Aguardando autorização para a **V0.1 — Parte 2**.

---

## [V0.1 — Parte 2] — 2026-12-25 — `SurfaceView`, *Swapchain*, *Pre-rotation*, 2D Mínimo e Ciclo de Vida (PoC de Laboratório)

- **Branch:** `claude/zealous-maxwell-3om0h6` (a partir de `feat/simulador-vulkan` em `3075d01`)
- **Agente:** Claude Code
- **Escopo:** somente a Parte 2 (ADR-011). Sem `SwappyVk`, ADPF em uso, 3D, Vulkan Compute, motores científicos ou merge na `main`. BCCT, BLE, Wear OS e `RefrigerationCanvas` não alterados. Plano em [`planos/2026-12-24-v01-parte2.md`](./planos/2026-12-24-v01-parte2.md).
- **Criados:**
  - `native/vk_engine/rhi/` (`context`, `swapchain`, `surface_policy`, `vma_impl`), `render2d/` (`tube_renderer`, `tube_path`, `camera2d`), `runtime/` (`engine`, `spsc_queue`, `frame_stats`, `pipeline_cache_file`);
  - `native/shaders/tube.{vert,frag}`, `native/cmake/CompileShaders.cmake`, `native/third_party/CMakeLists.txt`;
  - `native/tests/` (`test_check.hpp`, `vk_test_support.hpp`, `vk_engine_logic_test`, `vk_render_test`, `vk_engine_surface_test`);
  - `SimuladorSurfaceHost.kt`, `src/ui/simulador/native/TestePocVulkan.tsx`.
- **Modificados:** `native/CMakeLists.txt`, `jni_entry.cpp`, `NativeVulkanBridge.kt`, `SimuladorVulkanPlugin.kt`, `android/app/build.gradle`, `abi_version.hpp` e `vk_capabilities.hpp` (estágio `V0.1-parte2-surface-2d`), `ponteVulkan.ts`, `SimulatorScreen.tsx`, `tests/simulador-vulkan-ponte.test.ts`, documentos `04`, `05`, `06`, `08`, `09`.
- **Resultados:** ver a tabela de [`06-VALIDACAO-E-TESTES.md`](./06-VALIDACAO-E-TESTES.md) §2.
- **Erros encontrados e corrigidos:** pontas das setas de fluxo serrilhadas no zoom (teste novo de salto entre pixels).
- **Ambiente:** o `jitpack.io` (dependência `libadb-android`, já existente) foi liberado na rede do ambiente remoto, com aprovação do responsável; o Maven Central foi acessado pelo espelho do Google, por um *init script* fora do repositório.
- **Pendências:** teste no Galaxy S25 Ultra físico; `REV-07`; CI; conflitos com a `main`.

---

## [Coordenação] — 2026-12-25 — Registro de Decisões, Cotas e Transferência entre IAs

- **Somente documentação.** `10` (verdade do projeto, decisões, etapas, autorizações, benchmarks adiados, economia de cotas, próxima tarefa, transferência entre IAs, inclusão do Gemini), `09` (estado, pendências, ambiente), `05` (ADR-012), `04` e `07` (adiamento).
- **Achados registrados:** a documentação não está na `main`; a `main` ganhou um visualizador 3D em Filament; o `apk.yml` publicaria *Releases* de qualquer branch listada no gatilho.

---

## [Integração com a `main` e CI] — 2026-12-25

- **Branch:** `claude/simulador-integracao-main` (de `c68a5be`), PR 152 em rascunho para `feat/simulador-vulkan`. A `main` não foi alterada.
- **Commits:** `338a587` (merge da `main` `e2c1af1`), `ecfec5c` (ABI), `dd8d55f` (CI).
- **Conflitos:** `android/app/build.gradle` (`compileSdk 37` + `ndkVersion`; shaders do simulador + sufixo `.teste`) e `MainActivity.java` (os dois *plugins*). Juntados pelo Git e revisados: `android/build.gradle` (havia duas versões do Kotlin; ficou a 2.4.21) e `SimulatorScreen.tsx`.
- **Regressão achada e corrigida:** o APK integrado perdia as bibliotecas de 32 bits e x86 e não instalaria em aparelhos 32-bit. A origem era o filtro de ABI da Parte 1.
- **Criados:** `.github/workflows/simulador.yml`, `tools/simulador/auditar-apk.sh`.
- **Preservado:** BCCT, BLE, `InstrumentosService`, `relogio/`, visualizador Filament, Canvas 2D e `apk.yml` idênticos à `main`. Nenhuma funcionalidade Vulkan nova.

---

## [Encerramento da etapa] — 2026-12-25

- **Somente documentação.** O proprietário encerrou a etapa: sem merge, sem alteração na `main`, sem Parte 3 e sem novas implementações; PRs 151 e 152 permanecem em rascunho.
- **Checkpoint:** último código em `ecfec5c` (correção de ABI) e `dd8d55f` (CI), na branch `claude/simulador-integracao-main`; CI aprovada em `f74f617` e `687c5bd`.
- **Próxima tarefa:** revisão independente por outra IA, de preferência no Antigravity.

---

## [Revisão dos PRs 151 e 152] — 2026-12-25

- **Somente documentação.** Revisão autorizada pelo proprietário, feita pelo Claude Code em sessão nova ([`11`](./11-REVISAO-INDEPENDENTE.md)). Registrada na branch do PR 152, onde está a documentação vigente.
- **Resultado:** nenhuma falha crítica; R-01 (p95 errado, reproduzido) e R-02 (sem validação em PR para a `main`); ThreadSanitizer sem avisos; CI de `f63ff1f` aprovada.
- **Não avaliado:** as duas ressalvas do Gemini sobre o PR 151 (texto não disponível no repositório).
- **Sem merge e sem alteração de código.** A `REV-07` continua aberta.

---

## [Correções da revisão: G-01, G-02, R-01] — 2026-12-25

- **Autorizado pelo proprietário**, que também recuperou o texto das duas ressalvas do Gemini sobre o PR 151.
- **Commits** (na branch do PR 152): `32ced10` (falha ao listar as imagens da *swapchain*), `96a7eea` (p95), `ba0e743` (`Activity` destruída). Cada um com teste de regressão.
- **Validação:** completa no computador e CI aprovada em `ba0e743`.
- **Sem merge**, sem alteração na `main`, sem Parte 3. R-02 e `REV-07` em aberto.

---

## [Incorporação dos PRs 151 e 152] — 2026-12-25

- **Autorizada pelo proprietário**, exclusivamente em `feat/simulador-vulkan`, com *merge commits*.
- **Merges:** PR 151 em `e232530`; PR 152 em `6ce515e`.
- **Integridade:** árvore final idêntica à de `adf27a9`, o topo revisado.
- **CI:** `simulador.yml` aprovado em `6ce515e` ([execução 51705397681](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51705397681)).
- **Sem** alteração na `main`, publicação de APK, exclusão de branches ou Parte 3.

---

## [Análise das próximas etapas] — 2026-12-25

- **Somente documentação**, a pedido do proprietário: R-02, `REV-07`, Parte 3, validação no aparelho, 120 FPS e trabalho em paralelo ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md)).
- **Achados novos:** A-01 a A-10, parte reproduzida no computador por uma sonda descartável, fora do repositório.
- **Prompt da Parte 3 revisado** (`12` §9): medição de GPU desligada por padrão e recuperação sem custo na operação normal. O de [`11`](./11-REVISAO-INDEPENDENTE.md) §7 fica como registro.
- **Sem** alteração de código, merge, publicação ou início da Parte 3.

---

## [R-02 e V0.1 Parte 3] — 2026-12-25

- **Autorizado pelo proprietário:** correção da R-02, Parte 3 com condições e encaminhamento da `REV-07` ao Antigravity.
- **R-02 (`c78b4ab`):** o `simulador.yml` passa a validar também os PRs para a `main`.
- **Parte 3 (`b8ebd6e` a `ccb541a`):** recuperação da GPU, esperas com limite, medidas separadas e sob demanda, ritmo adaptativo em repouso e sob calor, avisos em vez de consulta, Canvas suspenso sob a PoC (ADR-014). Corrige A-01 a A-07.
- **Estágio nativo:** `V0.1-parte3-recuperacao`; ABI `1`, só com acréscimos.
- **Arquivos novos:** `frame_governor.hpp`, `gpu_timer.*`, `vk_engine_recovery_test.cpp`, `vk_engine_test_support.hpp`, `PocMetrics.kt` e o seu teste.
- **Instruções do Antigravity:** [`14`](./14-INSTRUCOES-ANTIGRAVITY.md) (`REV-07` e, depois, ferramentas de medição).
- **Pendência obrigatória registrada:** `apk.yml` sem NDK e CMake do projeto (A-08), a resolver antes de qualquer integração à `main`.
- **Sem** alteração na `main`, no `apk.yml`, na BCCT, no BLE ou no Wear OS; sem APK de produção, Release ou exclusão de branches.

---

## [A-08: NDK e CMake no `apk.yml`] — 2026-12-25

- **Autorizada pelo proprietário**, só em `feat/simulador-vulkan`, sem tocar na `main` nem publicar.
- **Mudança:** etapa que instala o NDK `28.2.13676358` e o CMake `3.31.6` **antes** das publicações. Se ela falhar, nem a atualização web nem o APK saem.
- **Teste novo:** `tests/apk-motor-nativo.test.ts` confere que `apk.yml` e `simulador.yml` instalam as versões do `build.gradle` e que o `apk.yml` o faz antes de publicar. Falhava antes da correção.
- **Ensaios:** em [`06`](./06-VALIDACAO-E-TESTES.md). O `apk.yml` não foi executado, porque ele publica.

---

## [Validação na imagem da publicação] — 2026-12-25

- **Autorizada pelo proprietário**, só em `feat/simulador-vulkan`.
- **Mudança (`670fdda`):** o `simulador.yml` passa de `ubuntu-24.04` para `ubuntu-latest`, o mesmo rótulo do `apk.yml`; `tests/apk-motor-nativo.test.ts` confere que os dois coincidem.
- **O que apareceu:** dois testes do cache de *pipeline* falharam. O Vulkan por software do Mesa 26.2.4 escreve os 32 bytes do cabeçalho do cache, mas informa 20. É defeito desse *driver* de computador; nada indica que exista na Adreno.
- **Correção no motor (`bd8e420`):** ele gravava esse cache truncado e o regravava a cada sessão, embora fosse recusá-lo ao abrir. Agora confere antes de gravar. Teste novo: `truncatedCacheIsNotSaved`, que falhava antes.
- **Nos testes:** o tamanho informado pelo *driver* é corrigido só no ambiente de teste, para a gravação do cache continuar coberta nas duas versões.

---

## [Correções da `REV-07`] — 2026-12-25

Triagem dos 15 achados do `13-REV-07.md` ([PR 157](https://github.com/juliofernandesfreitas/refrigeracao/pull/157), ainda em rascunho). "Teste" = falhou antes da correção e passa depois.

| Achado | Situação | Prova |
|---|---|---|
| 01 *watchdog* após a tela sumir | Corrigido | leitura; sem teste (Android) |
| 02 imagem da tela que nunca chega | Corrigido | teste |
| 03 perda vista só pelas medidas | Corrigido | teste |
| 04 destruir sem esperar após pedir a imagem | Corrigido | teste |
| 05 espera dobrada no encerramento | Corrigido | teste |
| 06 toque duplo e saída durante a abertura | Corrigido | teste (toque duplo); Kotlin sem teste |
| 07 volta antecipada da taxa após calor | Corrigido | teste |
| 08-A *swapchain* criada em segundo plano | Corrigido | teste |
| 08-B soltar em `onPause` (multijanela) | **Aberto** | depende de teste no aparelho |
| 09 `volk` global com dois motores | Só documentado | o app abre um por vez (`engineAlive`) |
| 10 atraso falso ao mudar de ritmo; taxa da tela | Corrigido | teste (intervalos); Android sem teste |
| 11 versão do driver Adreno truncada | Corrigido | teste |
| 12 lacunas nos testes | Corrigido | teste |
| 13 `FD_CLOEXEC`; `activity` nula | `FD_CLOEXEC` corrigido; a outra parte não procede | `Bridge.context` do Capacitor é `final` |
| 14 custo sem medidas | Parcial: só a leitura de relógio sem uso | o resto não compensa a mudança |
| 15 relógio da GPU invertido; `VkResult` ignorado | Corrigido | leitura |

---

## [V0.2 Parte 1 — primeiro simulador Vulkan 2D] — 2026-12-25

Autorizada pelo proprietário ("priorize a implementação efetiva da V0.2 e preserve integralmente a BCCT"). Decisão em ADR-015; resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Cena:** `src/ui/simulador/native/cenaVulkan.ts` monta circuito, peças, alertas, rótulos e animação a partir da BCCT e dos planos do Canvas 2D.
- **Nativo:** `render2d/cena.hpp` (decodificador), `renderer.{hpp,cpp}` (base comum, extraída do `TubeRenderer`), `scene_renderer.{hpp,cpp}`, *shaders* `scene.vert`/`scene.frag`, atlas SDF (`tools/simulador/gerar_atlas_sdf.py`, `native/assets/fonte_sdf.r8`).
- **Android e interface:** `openSimulator` no plugin, `simuladorVersao` nas capacidades, botão "Abrir simulador em Vulkan (Lab)" (`AbrirSimuladorVulkan.tsx`), com *cache* de *pipeline* próprio.
- **Sem mudança:** BCCT (`src/core/`, `src/data/`, `docs/teoria/`), BLE, Wear OS, `apk.yml`, desenho do Canvas 2D e desenho da PoC.
- **Limites conhecidos:** a tela nativa cobre o app (equipamento e cenário são escolhidos antes); sem modo Ao vivo nem toque em peça; a geada é uma faixa lisa, sem os cristais do Canvas; em paisagem, os botões podem cobrir a parte de baixo do desenho até aproximar e arrastar.

---

## [APK experimental "Refrigeração Vulkan"] — 2026-12-25

Autorizado e especificado pelo proprietário. Identidade **permanente** das versões experimentais do Vulkan:

- nome no Android "Refrigeração Vulkan"; `applicationId` `app.refrigeracao.campo.vulkanteste`; arquivo `Refrigeração-Vulkan-<parte>-TESTE.apk`;
- ícone do app em laranja (opção C escolhida pelo proprietário; `tools/simulador/gerar_icone_vulkan_teste.py`);
- links "Nova visita" próprios (`refrigeracaovulkan://`), sem disputar os do app principal; atualização automática da parte web desligada;
- chave de assinatura **própria**, diferente da do app principal, fora do repositório e sob guarda do proprietário.

Montagem: `tools/simulador/apk-vulkan-teste.sh V0.2-Parte1` (variáveis no cabeçalho do *script*). Primeiro APK: `versionCode` 26122506, certificado SHA-256 `b5b57f1f085c685a82f4b1c2fe115dd544c96bf7ce0bf815893cad0965b6190a`. Conferido no computador (identificador, nome, assinatura v2, ícone, `auditar-apk.sh`); **não instalado em aparelho**. O aplicativo do relógio não conversa com este app.

---

## [Navegação por gestos e tela adaptativa] — 2026-12-25

Autorizada pelo proprietário: corrigir a paisagem e reformular a navegação, **sem novo APK de distribuição**, sem merge na `main`, sem Vulkan Compute nem 3D. Decisão em ADR-016; resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Interface:** `LayoutSimulador.kt` (retrato e paisagem, barras do sistema e recorte da câmera); o circuito é enquadrado só na área livre; botão **Centralizar**.
- **Gestos:** `GestosCircuito.kt` — arrasto com um dedo, zoom e arrasto simultâneos com dois, transições sem salto, inércia, duplo toque para ampliar, cancelamento (inclusive `FLAG_CANCELED`) sem lançamento.
- **Motor:** câmera com área livre, folga nos limites e posição mantida ao girar; `camera_motion.hpp` (inércia, duplo toque e restaurar); toque aplicado no mesmo quadro que ainda espera a tela. A ponte JNI trocou `nativePocPan`/`nativePocZoom` por `nativePocTransform`, `Fling`, `StopMotion`, `DoubleTap`, `ResetView` e `SetViewportInsets`.
- **Sem mudança:** BCCT (`src/core/`, `src/data/`, `docs/teoria/`), cena, *shaders*, BLE, Wear OS, `apk.yml`, Canvas 2D.
- **Vale também para a PoC**, que usa a mesma tela.
- **Limites conhecidos:** nada testado em aparelho; em retrato o circuito é limitado pela largura e sobra espaço em cima e embaixo; nos limites o movimento para seco (sem efeito elástico); sem rotação por gesto; em retrato, abrir "Medidas" desloca um pouco o circuito enquadrado.

---

## [Paisagem alargada e equipamentos redesenhados] — 2026-12-25

Pedida e aprovada pelo proprietário sobre prévias ("Aplicar com A"). Decisão em ADR-017; resultados em [`06`](./06-VALIDACAO-E-TESTES.md). **Sem APK novo**, sem merge na `main`, sem Vulkan Compute nem 3D.

- **Retorno do aparelho:** a captura em paisagem enviada pelo proprietário mostrou o circuito sem sobreposição dos controles, mas estreito para a tela.
- **Interface:** `cenaVulkan.ts` dividido em `pintorCena.ts`, `arranjoCena.ts` e `equipamentosCena.ts`; `pedidoDoSimulador` envia `scene` e `sceneLandscape`.
- **Android e nativo:** o plugin, a ponte JNI (`nativePocCreate` ganhou `sceneLandscape`) e o motor escolhem a cena pela posição da tela; marcas de movimento em `scene.vert`; cena versão 2.
- **Acertos de desenho:** rótulos que se sobrepunham na paisagem (acumulador, válvula de expansão, condensador sujo) e o contorno de alerta da sucção que atravessava o compressor; há teste para os dois casos.
- **Sem mudança:** BCCT (`src/core/`, `src/data/`, `docs/teoria/`), BLE, Wear OS, `apk.yml`, Canvas 2D e PoC.
- **Limites conhecidos:** nada testado em aparelho; o desenho novo do compressor vale só para o alternativo semi-hermético; no retrato o compressor em corte é pequeno sem aproximar; a troca de posição recria o *pipeline* e perde o zoom.

---

## [Na main: aviso de APK novo] — 2026-12-25

Pedida pelo proprietário depois de ele não encontrar o botão do simulador no app oficial. Entrou na `main` pelo PR 169 e saiu no APK 0.1.182.

- **Causa provável do relato:** a parte web se atualiza sozinha e o motor Vulkan só vem no APK; num APK antigo a novidade aparece no histórico e o botão não. Não confirmada no aparelho.
- **Mudança:** `situacaoSimuladorVulkan` (`ponteVulkan.ts`) decide entre o botão, o link do APK novo ou o motivo de o aparelho não abrir o Vulkan; Ajustes › Atualizações mostra o APK instalado (`src/atualizacao/apkInstalado.ts`).
- **Ao mudar `VERSAO_CENA`:** subir também `APK_COM_SIMULADOR_VULKAN` (hoje 174).
- **Armadilha:** telas do simulador entram no HTML offline, que não monta com o atualizador (`virtual:pwa-register`). Antes do PR, rodar `node tools/html-offline/montar.mjs`.
- **Verificação:** Vitest 1237/1237, montagem web e offline, CI aprovada, assinatura e auditoria do APK publicado. Sem teste em aparelho.

---

## [Aviso de APK: número das telas separado do número do APK] — 2026-12-25

Pedida pelo proprietário: depois de tocar em "Atualizar", o Simulador mandava baixar o 0.1.182, que ele via como já instalado.

- **O que foi verificado:** o APK 0.1.182 publicado traz o plugin, a biblioteca e a cena 2, com a mesma assinatura dos anteriores. Com a ponte do Capacitor imitada no navegador, o APK 182 mostra o botão e chama `openSimulator`; o 173 mostra o aviso relatado.
- **Causa provável:** o APK instalado é anterior ao 0.1.174. "Versão 0.1.182" era o número das telas, que o "Atualizar" troca sozinho. Não confirmada no aparelho.
- **Defeito corrigido:** com o APK certo e o motor sem responder, o aviso mandava instalar o mesmo número. Agora mostra o motivo.
- **Mudança de texto:** Atualizações separa "Telas do app" de "APK instalado"; com APK antigo há uma faixa no alto do app com "Baixar" e o passo a passo no Simulador.
- **`APK_COM_SIMULADOR_VULKAN`** passou para `src/atualizacao/regras.ts` e entra em `apkQueFalta`.

---

## [Confirmado em aparelho no app oficial] — 2026-12-25

- **Resultado:** com o APK 0.1.182 e as telas 0.1.183, o proprietário confirmou no celular que o botão aparece e que o simulador em Vulkan abre em tela cheia. Sem relato de desempenho.
- **Sem explicação:** não se sabe se o 0.1.182 já estava instalado quando o app mandou baixar esse mesmo número. O código nativo do 182 e do 183 é idêntico.
- **0.1.184:** Atualizações passa a dizer "em dia" quando o APK instalado basta, porque o número das telas pode ser maior.

---

## [Orientação comum para os agentes de IA] — 2026-12-25

Pedida pelo proprietário. Só documentos; sem código, APK nem merge na `main`.

- **Criados:** `AGENTS.md` (regras comuns e o que ler por tarefa), `CLAUDE.md` e `GEMINI.md` (entradas curtas).
- **Atualizados:** `09` passa a dizer só o estado atual (o texto anterior está no Git, em `beb0127`); nota no início do `10`.
- **A resolver depois:** as branches `bcct/**` têm `AGENTS.md` e `CLAUDE.md` próprios. Quando a BCCT for integrada à `main`, juntar os dois pares sem perder regra.


---

## [V0.2 2A — atualização dinâmica da cena] — 2026-12-25

Autorizada pelo proprietário ("Autorizo exclusivamente a implementação da etapa 2A"). Decisão em ADR-018; resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Cronograma:** modo Ao vivo no Vulkan adiado sem data; a Parte 2 passou a 2A, 2B e 2C ([`03`](./03-PLANO-IMPLEMENTACAO.md) §1.1).
- **Motor:** `Engine::updateScene`, `SceneRenderer::update`, `Renderer::replaceInstances`, `Camera2D::changeWorld`; a troca de cena não interrompe o ciclo do laço, para não perder um giro que chegue junto.
- **Android:** `nativePocUpdateScene` (JNI e Kotlin), `updateScene` no plugin, título da tela nativa atualizado.
- **Interface:** `atualizarSimuladorVulkan` na ponte; a tela do Laboratório envia a cena quando montagem, cenário, título ou tema mudam; `useTemaCanvas` passou a ser exportado.
- **Sem mudança:** BCCT, Bluetooth, Wear OS, gestos, formato da cena, Canvas 2D. Nenhum código removido; só reorganização interna (leitura da cena no plugin e criação do *buffer* de instâncias em funções próprias).
- **Sem:** APK, merge na `main`, entrada em `novidades.ts` (a mudança ainda não chega ao app).

---

## [V0.2 2B — plano registrado] — 2026-12-25

O proprietário enviou as diretrizes de fidelidade e autorizou só o planejamento e, depois, só o registro ("Registrar plano apenas"). Só documentos; sem código, testes, APK nem merge na `main`.

- **Criado:** [plano](./planos/2026-12-25-v02-parte2b.md) da 2B, com diretrizes, estado do código em `99d68fb`, arquitetura proposta, níveis de fidelidade, nove entregas, riscos e decisões pendentes.
- **Atualizados:** `03` §1.1, `09` e `10`.
- **Não verificado:** nada foi testado em aparelho; o efeito das propostas no desempenho não foi medido.
- **Próximo passo:** decisões do proprietário no §9 do plano.

---

## [V0.2 2B.1 — modelo técnico compartilhado] — 2026-12-25

Autorizada pelo proprietário, que aprovou a sequência de nove entregas do [plano](./planos/2026-12-25-v02-parte2b.md) e autorizou **exclusivamente** a 2B.1. Decisão em ADR-019; contrato em [`15`](./15-MODELO-TECNICO.md); resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Criados:** `src/modelo-tecnico/` (`contrato.ts`, `montagem.ts`, `estado.ts`, `validar.ts`, `index.ts`, `modelo-tecnico.schema.json`), `src/ui/simulador/canvas/alvosDoModelo.ts`, `tests/modelo-tecnico.test.ts` e o documento `15`.
- **Onde ficou:** módulo próprio, e não `src/core/simulador/`, para não misturar com a BCCT.
- **Sem mudança:** BCCT, Canvas 2D (só ganhou o arquivo de conversão dos alvos, ainda sem uso), Vulkan, gestos, formato da cena, atualização da 2A, Android.
- **Sem:** APK, merge na `main`, entrada em `novidades.ts` (nada chega ao app).
- **Não verificado:** nenhum leitor em C++ do contrato; nomes das sub-peças sem conferência em documentação de fabricante.
- **Próximo passo:** só com autorização, 2B.2.

---

## [V0.2 2B.2 — cena versão 3] — 2026-12-25

Autorizada pelo proprietário, **exclusivamente** a 2B.2. Decisão em ADR-020; formato em [`16`](./16-CENA-VULKAN.md); resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Criados:** `src/mecanismos/` (`contrato.ts`, `alternativo.ts`, `index.ts`), `tests/mecanismos.test.ts`, `tests/simulador-cena-v3.test.ts` e o documento `16`.
- **Alterados:** montagem e codificação da cena (`cenaVulkan.ts`, `pintorCena.ts`, `equipamentosCena.ts`), motor nativo (`cena.hpp`, `renderer`, `scene_renderer`, `scene.vert`, `scene.frag`, testes e cenas de referência), `SCENE_VERSION` no Kotlin e `APK_COM_SIMULADOR_VULKAN` (174 → 186, provisório).
- **Sem mudança:** BCCT, Canvas 2D, câmera, gestos, atualização da 2A e modelo técnico.
- **Sem:** toque, novos desenhos, 3D, Vulkan Compute, APK, merge na `main` e entrada em `novidades.ts` (nada chega ao app).
- **Não verificado:** aparelho real e desempenho.
- **Próximo passo:** só com autorização, 2B.3.

---

## [V0.2 2B.3 — toque e inspeção de componentes] — 2026-12-25

Autorizada pelo proprietário, **exclusivamente** a 2B.3. Decisão em ADR-021; descrição em [`17`](./17-TOQUE-E-INSPECAO.md); resultados em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Criados:** `native/vk_engine/render2d/selecao.hpp`, `CartaoPeca.kt`, `src/ui/simulador/native/inspecaoVulkan.ts`, `tests/simulador-inspecao-vulkan.test.ts` e o documento `17`.
- **Alterados:** `scene.vert` (marca de tamanho em tela), `engine.{hpp,cpp}`, `jni_entry.cpp`, testes nativos; `GestosCircuito.kt`, `LayoutSimulador.kt`, `SimuladorSurfaceHost.kt`, `SimuladorVulkanPlugin.kt`, `NativeVulkanBridge.kt` e testes Kotlin; `ponteVulkan.ts`, `AbrirSimuladorVulkan.tsx`, `SimulatorScreen.tsx` (passa o modo cliente), `alvosDoModelo.ts`.
- **Sem mudança:** BCCT, Canvas 2D (só o caminho de volta dos identificadores), formato RSC1, desenhos dos equipamentos e gestos existentes.
- **Sem:** 2B.4, 3D, Vulkan Compute, motores científicos, APK, publicação, merge na `main` e entrada em `novidades.ts` (nada chega ao app).
- **Não verificado:** aparelho real; ver a lista abaixo.
- **Conferir no futuro APK de teste:** acerto do toque em peças pequenas (bulbo, sondas, pressostatos); posição e altura do cartão em pé e deitado; demora do cartão em relação ao duplo toque; ordem do voltar do Android; enquadramento e legibilidade da inspeção; espessura da moldura; girar o aparelho com cartão ou inspeção abertos; segundo plano; TalkBack.
- **Destaque:** o proprietário escolheu a moldura (opção A, a implementada) em 2026-12-25.
- **Próximo passo:** 2B.4 só com autorização.

---

## [APK de teste da V0.2 2A a 2B.3] — 2026-12-25

Autorizado pelo proprietário, exclusivamente o APK de teste independente. `versionCode` 26122519, de `00e3cd9`, mesma identidade e mesma chave dos anteriores; detalhes e roteiro em [`06`](./06-VALIDACAO-E-TESTES.md).

- **Sem:** merge na `main`, publicação do app oficial, entrada em `novidades.ts` e 2B.4.
- **Não verificado:** instalação e uso em aparelho.
- **Próximo passo:** relato do proprietário sobre o roteiro de teste.

---

## [Correção: desenho esticado ao girar] — 2026-12-25

Relatada pelo proprietário no APK de teste 26122519. `rhi::surfaceState` usa o tamanho informado pela tela em vez do `currentExtent`; teste nativo novo ([`06`](./06-VALIDACAO-E-TESTES.md)).

- **Sem:** APK novo, merge na `main`, publicação e 2B.4.
- **Não verificado:** no aparelho. O app oficial (`main`) tem o mesmo trecho antigo.
- **Próximo passo:** APK de teste com a correção, se o proprietário autorizar.

---

## [APK de teste 26122520: correção do giro] — 2026-12-25

Autorizado pelo proprietário; de `624d50c`, mesma identidade e chave ([`06`](./06-VALIDACAO-E-TESTES.md)).

- **Sem:** merge na `main`, publicação e 2B.4.
- **Não verificado:** no aparelho.
- **Próximo passo:** o proprietário virar o aparelho várias vezes e relatar.

---

## [Giro confirmado no aparelho] — 2026-12-25

O proprietário confirmou o APK de teste 26122520 ("deu certo", [`06`](./06-VALIDACAO-E-TESTES.md)).

- **Sem:** merge na `main`, publicação e 2B.4.
- **Próximo passo:** o proprietário decide se a correção vai para o app oficial e se autoriza a 2B.4.

---

## [PR 177: correção do giro para o app oficial] — 2026-12-25

Autorizado pelo proprietário: PR em rascunho, sem merge, só com a correção do giro, na branch `fix/vulkan-giro` (a partir da `main`, `69d4e60`). Ao incorporá-la e depois este PR, rever o `APK_COM_SIMULADOR_VULKAN` e juntar as entradas de `08`, `09` e `novidades.ts`.

---

## [2B.4-A1 autorizada: planejamento registrado] — 2026-12-25

O proprietário autorizou só a análise documental e geométrica do Maneurop MTZ80-9VI e a subdivisão da 2B.4 em A1, A2, A3, B, C, D e E ([plano](./planos/2026-12-25-v02-parte2b.md)).

- **Feito:** planejamento registrado.
- **Não feito:** a análise. O `MTZ80-9VI.zip` não chegou à sessão nem foi achado no repositório ou no Drive.
- **Próximo passo:** o proprietário reenviar o ZIP. A2 não está autorizada.

---

## [2B.4-A1 concluída: análise documental e geométrica do MTZ80-9VI] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio só para a 2B.4-A1.
- **Entrada:** `MTZ80-9VI.zip` recebido (6 arquivos) e página oficial da Danfoss. Os arquivos ficaram fora do repositório.
- **Resultado:** relatório em [`18-COMPRESSOR-MTZ80-9VI.md`](18-COMPRESSOR-MTZ80-9VI.md). Os dois CAD são envelopes sem mecanismo interno; diâmetro e curso não são publicados.
- **Verificado:** validade, hierarquia, cortes e cotas principais dos CAD contra o desenho `8502012 G`.
- **Não verificado:** envelopes (não digitalizados), aplicação dos dados de desempenho do -4 ao -9 e função de várias peças.
- **Sem** código, renderizador, BCCT, APK ou merge. Próximo passo: 2B.4-A2, só com autorização.

---

## [2B.4-A2 concluída: concepção construtiva e mecânica do MTZ80-9VI] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio só para a 2B.4-A2.
- **Resultado:** [`19-CONCEPCAO-MECANICA-MTZ80.md`](19-CONCEPCAO-MECANICA-MTZ80.md) e dois diagramas próprios em [`diagramas/`](diagramas/). Motor em cima, dois cilindros em V a 90° embaixo, um moente, três molas; hierarquia com identificadores (peças novas numeradas, nenhum identificador publicado renomeado), juntas, graus de liberdade e cinemática; plano de reuso 2D/3D sem tocar na BCCT.
- **Dimensões internas:** propostas ou estimadas (D nominal 50 mm, faixa 46 a 54; curso pela cilindrada). Não são especificações da Danfoss.
- **Verificado:** cilindros, cabeçotes e molas simplificados contra as peças dos CAD (D = 46, 50 e 54); restrições geométricas e velocidades por cálculo.
- **Não verificado:** motor, silenciosos, suporte e contrapeso contra colisão; arranjo interno real (só ilustrações do fabricante); sentido de giro.
- **Sem** código, renderizador, BCCT, APK ou merge. Próximo passo: 2B.4-A3, só com autorização.

---

## [2B.4-A3 entregue: três propostas visuais do MTZ80-9VI] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio só para a 2B.4-A3, mais o pedido da metodologia CadQuery/OCCT/Blender.
- **Resultado:** [`21`](21-PROPOSTAS-VISUAIS-A3.md) com três pranchas em [`propostas-a3/`](propostas-a3/); ferramentas em [`modelagem/`](../../modelagem/) e método em [`20`](20-METODOLOGIA-GEOMETRICA.md) (ADR-022).
- **Verificado:** 118 sólidos válidos; nenhuma interferência entre peça móvel e as demais, a cada 15° de um giro (formas ilustrativas); pranchas conferidas visualmente.
- **Não verificado:** viabilidade no aparelho (só análise de código); dimensões internas reais; sentido de giro; peças fixas entre si.
- **Sem** código do app, renderizador, BCCT, APK ou merge; `npm test` não foi rodado porque nenhum código do app mudou. Próximo passo: o Júlio escolhe a proposta; a 2B.4-B pede autorização própria.

---

## [2B.4-A3: proposta escolhida] — 2026-12-25

- O Júlio escolheu a **proposta 3, visualização híbrida** ([`21`](21-PROPOSTAS-VISUAIS-A3.md)). A escolha não autoriza a 2B.4-B. Só documentos mudaram.

---

## [2B.4-B: prévia para celular] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio só para o início da 2B.4-B, começando pela prévia, antes de mudar o motor Vulkan.
- **Resultado:** protótipo em navegador com conjunto em corte, toque nas peças, transparência ajustável e mecanismo animado; avaliação técnica em [`23`](23-PREVIA-2B4B.md). Diretriz permanente do refrigerante registrada em [`22`](22-DIRETRIZ-REFRIGERANTE.md). Ferramentas novas: `modelagem/render/camadas.py`, `modelagem/previa/`, vista `mecanismo` e comando `gerar.py movimento`.
- **Correção:** o exportador das pranchas da A3 não rodava de dentro do repositório; renomeado para `exportar.cjs`.
- **Verificado:** prévia aberta em Chromium com tela de celular (retrato e paisagem), toques selecionando peças, sem erros de script; biela, pino e pistão ligados em quatro posições do giro.
- **Não verificado:** desempenho, memória e toque no aparelho; nada foi implementado no motor Vulkan.
- **Sem** código do app, renderizador, BCCT, Canvas, APK, publicação ou merge. Próximo passo: o Júlio avalia a prévia e aprova, ou não, a mudança no motor.

---

## [2B.4-B: vista em camadas no motor Vulkan, M1 a M3] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio para a implementação incremental no motor, sem APK, merge ou publicação.
- **Resultado:** forma “imagem” e atlas, toque por mapa de identificação, contorno da peça, arquivo `RSI1` com gerador (`modelagem/render/vista.py`) e vista no ciclo de vida do motor ([`25`](25-VISTA-EM-CAMADAS-NO-MOTOR.md)). Grupos de peças movidos para `modelagem/pecas.json`, com os textos revisados para aprovação ([`24`](24-TEXTOS-INSPECAO.md)).
- **Verificado:** 9 testes nativos no lavapipe, sem mensagens das Validation Layers; vistas reais desenhadas pelo motor e conferidas visualmente; prévia reaberta em Chromium sem erros.
- **Não verificado:** nada no aparelho (quadros, memória, toque, zoom); compilação Android local.
- **Sem** código do app, BCCT, Canvas, APK, publicação ou merge. Próximo passo: revisão dos textos; depois a integração no app.

---

## [2B.4-B: textos e vista no aplicativo, M5] — 2026-12-25

- **Autor:** Claude Code, com autorização do Júlio para incluir os textos no app com ajustes, sem APK, merge ou publicação.
- **Resultado:** classificação de origem por extenso e em cores, fonte em cada item, dependência dos cálculos, “Aprofundar”; vista do compressor de referência pelo cartão do compressor, com as imagens no APK. `modelagem/parametros.json` passou a ser a fonte única das medidas (o modelo 3D gera o mesmo resultado). Retirada a margem “±20 %”, que não tinha fundamento.
- **Marca:** termos do fabricante não licenciam o nome nem o conteúdo; verificar antes de distribuir ([`24`](24-TEXTOS-INSPECAO.md) §4).
- **Verificado:** `npm test` 1320/1320, `npm run build`, `ctest` 9/9; Kotlin, testes de unidade, lint e biblioteca nativa do Android compilados, sem gerar APK.
- **Não verificado:** aparência e uso no aparelho (cartão, etiquetas, controles, imagens, desempenho).

---

## [APK de teste da 2B.4-B] — 2026-12-25

- APK `versionCode` 26122523, de `69978ba`, autorizado pelo proprietário; detalhes e roteiro no [`06`](06-VALIDACAO-E-TESTES.md). Sem merge nem publicação. Aguarda teste no aparelho.

---

## [Passagem de coordenação e próxima etapa] — 2026-12-26

- **Autor:** Claude Code, a pedido do proprietário, que pode seguir em outra conversa e com outro modelo. **Somente documentação.**
- **Próxima etapa, definida por ele:** reavaliação da qualidade gráfica e da interação do simulador 2D em Vulkan. Não iniciada; critérios a combinar com ele ([`09`](./09-HANDOFF.md) §14).
- **Estado:** último código em `69978ba`; topo `ff88893`; `main` em `c9ab3ff`, contida na branch; APK oficial 0.1.185; PRs 176, 177 e 157 em rascunho.
- **APK de teste atual:** 26122523, de `69978ba`, entregue; sem relato do aparelho registrado.
- **Verificado agora:** `npm test` 1320/1320; CI aprovada em `ff88893` nas duas execuções. As de `69978ba` constam como canceladas; a diferença entre os dois commits é só de documentos.
- **Não repetido:** `npm run build`, `ctest` e Gradle (o código não mudou; a CI os cobre).
- **Atualizados:** `03` §1.1, `04`, `06`, `09` (estado, testes, limitações gráficas em §10.1, pendências e próxima ação), `10`, e a situação de `23`, `25` e dos planos da 2B e da 2B.4-B.
- **Sem** código, APK, merge, publicação ou implementação nova.

---

## [Reavaliação gráfica: análise e proposta] — 2026-12-26

- **Autor:** Claude Code, a pedido do proprietário: só análise, arquitetura, propostas visuais e plano. **Somente documentos e imagens.**
- **Relato dele:** APK 26122523 testado no S25 Ultra; não satisfez na qualidade gráfica e na apresentação do compressor. Pediu o compressor funcionando no circuito desde a abertura e o toque que só aproxima.
- **Proposta ([`26`](./26-REAVALIACAO-GRAFICA.md)):** corte em quarto visto pela bissetriz dos cilindros, em projeção ortográfica, com peças 2D independentes, luz pré-calculada e contorno vetorial, dentro da cena do circuito. Plano de E1 a E8.
- **Verificado:** a geometria atual gera a vista; peças montadas contra o render completo em θ = 210° (posições coincidem; sombreado difere no topo dos pistões e no vão do rotor); protótipo no Chromium com o circuito e o toque do Canvas 2D, sem erros de página; `npm test` 1320/1320; CI de `53d384a` aprovada.
- **Não verificado:** nada no motor Vulkan nem no aparelho; memória é cálculo; 120 FPS não medidos; só uma posição comparada.
- **Scripts de prova:** descartáveis, fora do repositório. O `npm run build` não foi repetido (nenhum código mudou).
- **Próximo passo:** as três decisões do proprietário (`26` §10).

---

## [Reavaliação gráfica: prévia revisada] — 2026-12-26

- **Autor:** Claude Code, a pedido do proprietário. **Somente documentos e imagens.**
- **Relato dele:** testou a primeira prévia e ainda não ficou satisfeito. Pediu velocidade maior e ajustável, fim da cara de vídeo em *loop*, peças independentes, compressor ligado ao circuito, percurso interno do refrigerante, óleo e metal bem distintos, mais acabamento, animação contínua no toque e a separação entre ilustrativo, estimado e calculado.
- **Decisão dele:** hermético como opção selecionável, sem alterar os perfis padrão da BCCT; sem CFD nem motor científico novo; prévia antes do Vulkan; sem APK nem merge.
- **Entregue ([`26`](./26-REAVALIACAO-GRAFICA.md) §11):** prévia com cada peça calculada pelo ângulo do virabrequim, sem sequência de quadros, e o plano ajustado.
- **Verificado:** Chromium com toque e pinça simulados, sem erros; pinos dos pistões iguais aos do modelo CAD nos 360 graus.
- **Não verificado:** motor Vulkan, aparelho, quadros por segundo.
- **Próximo passo:** aprovação da prévia e autorização da E1.

---

## [Tela cheia horizontal: propostas de arranjo] — 2026-12-26

- **Autor:** Claude Code, a pedido do proprietário. **Somente documentos e imagens.**
- **Pedido:** escolha entre Canvas 2D e Vulkan, tela cheia com redimensionamento das peças, começando pela horizontal.
- **Entregue ([`26`](./26-REAVALIACAO-GRAFICA.md) §12):** duas montagens em imagem, A (em volta) e B (lado a lado).
- **Não verificado:** nada roda no app ainda; sem teste em aparelho.
- **Próximo passo:** ele escolher o arranjo e autorizar a implementação.

---

## [Tela cheia horizontal em escala] — 2026-12-26

- **Autor:** Claude Code, a pedido do proprietário. **Somente documentos e imagens.**
- **Decisão dele:** recusou os arranjos A e B; quer os equipamentos **em escala** (o compressor não pode ser maior que a evaporadora).
- **Entregue ([`26`](./26-REAVALIACAO-GRAFICA.md) §13):** montagem em escala com medidas publicadas, fontes e lista do que é estimado.
- **Não verificado:** altura da evaporadora e medida da serpentina do condensador no desenho do fabricante; nada roda no app.
- **Próximo passo:** aprovação da imagem e autorização para implementar.

---

## [Tela cheia horizontal em escala: Canvas 2D no app (P1)] — 2026-12-26

- **Autor:** Claude Code, com autorização do proprietário ("Aprovar e programar"). Sem APK, sem merge, BCCT intacta.
- **Entregue ([`26`](./26-REAVALIACAO-GRAFICA.md) §14):** `src/ui/simulador/escala/` (medidas, arranjo, câmera, desenho, compressor MTZ80 por ângulo, tela cheia, ficha); escolha Canvas 2D / Vulkan no Laboratório; `AbrirSimuladorVulkan.tsx` virou `useAberturaVulkan.ts`, sem o botão antigo; imagens próprias e scripts em `modelagem/movel/` e `modelagem/render/trocador.py`.
- **Verificado:** `npm test` 1348/1348; `npm run build` (tipos e Vite); no Chromium, tela em pé e deitada, os sete cenários por teste e cinco por captura, os dois compressores, toque, zoom, pausa, giro à mão, Voltar (primeiro volta ao circuito inteiro, depois fecha), nenhum desenho depois de fechar e aparelho sem WebGL2.
- **Não verificado:** aparelho real, 120 FPS, consumo, pinça com dois dedos reais, abertura do Vulkan pela nova escolha no Android.
- **Dívida:** a entrada em `src/ui/novidades.ts` fica para a integração à `main`, com o número do APK.
- **Próximo passo:** P2 (a mesma cena no motor Vulkan).

---

## [Tela cheia horizontal em escala: motor Vulkan (P2)] — 2026-12-26

- **Autor:** Claude Code, com autorização do proprietário ("Aprovar e programar"). Sem APK, sem merge, BCCT intacta.
- **Entregue ([`26`](./26-REAVALIACAO-GRAFICA.md) §15, ADR-023):** cena versão 4 com imagens no circuito; compressor MTZ80 calculado no motor pelo ângulo do virabrequim; toque que aproxima na mesma cena; controles e ficha nativos na horizontal; escolha de cenário e compressor devolvida ao app, que remonta a cena.
- **Corrigido de passagem:** falha antiga e intermitente do motor ao recriar a superfície logo depois de enviar um quadro (`markSubmitted()`), que derrubava às vezes o `vk_engine_surface_test`.
- **Verificado:** `npm test` 1361/1361; `npm run build`; HTML offline; `ctest` 10/10 com *Validation Layers*; Android compilado (Kotlin, JNI e motor arm64), testes de unidade e lint; imagens do motor no computador para os dois compressores, normal e condensador sujo.
- **Não verificado:** aparelho real, 120 FPS, memória e calor, controles nativos em execução, `assembleRelease` (só pela CI).
- **Depois:** o proprietário preferiu a versão final ao APK de teste separado; entrada em `src/ui/novidades.ts` preparada para o APK 0.1.186.
- **Próximo passo:** merge do PR 176 na `main`, que depende da confirmação dele, e teste no S25 Ultra.

---

## [Tela em escala no app oficial: APK 0.1.186] — 2026-12-26

- **Autor:** Claude Code, com autorização do proprietário ("Pode publicar").
- **Feito:** PR 176 incorporado na `main` com *merge commit* (`8721b6b`) depois da CI aprovada; `apk.yml` 186 aprovado; PR 177 fechado sem merge, a pedido dele, por já estar contido.
- **Verificado:** pacote `app.refrigeracao.campo`, `versionCode` 186, imagens da cena e biblioteca nativa presentes, mesma assinatura do 0.1.185; SHA-256 `a7e44122025364718a3fb976b02776984c2722a8a71be8d0309238f596a0d434`.
- **Não verificado:** instalação e uso no aparelho, 120 FPS, memória e calor.
- **Próximo passo:** relato do proprietário no S25 Ultra.

---

## [Relato: o app manda baixar o APK que já estaria instalado] — 2026-12-26

- **Relato do proprietário, pela quarta vez:** já estava na última atualização, o aviso dizia que ele estava em outra versão e mandava baixar.
- **O que as telas dele mostravam (horário de Brasília):** às 00:23, no Simulador, "APK instalado neste celular: 0.1.182 (antigo)" e "Baixar o APK 0.1.187"; às 00:24, em Atualizações, "Telas do app: versão 0.1.187" e "Você está na versão mais nova".
- **Verificado:** o APK 0.1.187 publicado está correto (`versionCode` 187, mesma assinatura, imagens da cena presentes). O número do aviso é o que o Android informa sobre o app ao abrir (`getPackageInfo`, pelo plugin de atualização), sem valor guardado de antes.
- **Não verificado:** qual APK estava de fato no celular. Só dá para confirmar no aparelho, em Mais › Sobre ("APK instalado") ou nas informações do app no Android.
- **Defeito confirmado, seja qual for o caso:** telas e APK usam a mesma numeração 0.1.N, e as duas telas do app se contradizem. Desde o 0.1.187, Atualizações diz "versão mais nova" sem citar o APK, mesmo quando o Simulador pede um novo.
- **Correção proposta, sem autorização ainda:** as duas telas darem a mesma resposta, com o APK sempre citado em Atualizações, e as telas identificadas pela data em vez de um número igual ao do APK.
- **Corrigido na branch, sem publicar:** botão "Baixar o APK" com altura exagerada no aviso do Simulador.

---

## [Tela cheia em escala com qualquer montagem; resposta única sobre o APK] — 2026-12-26

- **Relato do proprietário:** "o simulador não funciona", com vídeo do celular (00:27, horário de Brasília).
- **O que o vídeo mostra:** equipamento "Personalizado" (scroll semi-hermético, VET orifício 05, R-404A); "Abrir em tela cheia" em Vulkan abre o desenho antigo, em pé. A chave Canvas 2D/Vulkan é tocada várias vezes sem efeito na página.
- **O que ele prova sobre o APK:** às 00:27 o motor Vulkan abriu, e as telas só liberam isso com a cena 4, que vem do APK 0.1.186 em diante. Às 00:23 o aviso dizia 0.1.182. Uma instalação entre os dois horários explicaria a diferença; não está confirmado, nem explica as três vezes anteriores.
- **Causa:** `temEscala` só aceita compressor alternativo com as medidas da câmara fria. Fora disso a tela cheia caía no desenho sem escala; em Vulkan, sem nenhum aviso.
- **Correção:** `montagemDaTelaCheia` abre a câmara fria em escala quando a montagem não tem medidas, com o mesmo cenário e sem alterar a montagem salva. A página oferece "Câmara fria em escala" ou "Minha montagem" e diz que Canvas 2D/Vulkan vale só para a tela cheia.
- **APK:** Atualizações mostra sempre "APK instalado: 0.1.N (em dia / falta o novo)" pela mesma regra do Simulador (`apkDosRecursos`); no Android as telas aparecem pela data. Sem aviso geral no alto do app por recurso novo.
- **Verificado:** testes novos com a montagem do vídeo e com a comparação Atualizações × Simulador (falhavam antes); `npm test` 1365/1365; `npm run build`; no Chromium, com a montagem do vídeo, abrem a câmara fria em escala e "Minha montagem", e a montagem salva não muda.
- **Não verificado:** a tela em escala em Vulkan no celular; a nova tela Atualizações no Android.
- **Próximo passo:** publicar como 0.1.188 só com autorização. São mudanças de tela: quem tem o APK 0.1.186 ou 0.1.187 não precisa instalar outro.

---

## [Navegação por gestos na tela cheia em Vulkan] — 2026-12-26

- **Pedido do proprietário:** navegar por gestos na tela cheia, porque a navegação "está bem ruim"; depois, mexer só no Vulkan. O Canvas 2D não mudou.
- **Entregue (só na cena em escala):** deslize rápido para o lado passa à próxima peça ou à anterior, pelo caminho do refrigerante (compressor, condensador, tanque, filtro, visor, solenoide, expansão, evaporador), em ciclo; para baixo, volta ao circuito inteiro; dois toques de perto também voltam (antes ampliavam mais). Botão "Gestos" com a lista, que abre sozinha na primeira vez.
- **Como funciona:** o Android reconhece o deslize (rápido, reto e com um dedo só) e o motor decide (`Engine::swipe`, `render2d::tourNeighbor`). Só navega se a câmera estava enquadrada quando o dedo encostou; levada à mão, o deslize continua sendo arrasto com inércia. A ficha acompanha a peça nova se já estava aberta.
- **Verificado:** `ctest` 10/10, com teste novo que percorre as oito peças; testes, lint e compilação nativa do Android; `npm test` e `npm run build`.
- **Não verificado:** nada disso rodou em celular. As distâncias e os tempos do deslize são escolhas de projeto, a ajustar pelo teste no aparelho.
- **Próximo passo:** APK com autorização do proprietário e teste no S25 Ultra.

---

## [Publicação do APK 0.1.188] — 2026-12-26

- **Autorização do proprietário:** "Publicar 0.1.188". PR 179 incorporado na `main` (`82256fc`).
- **Conteúdo:** gestos na tela cheia em Vulkan, tela cheia em escala com qualquer montagem, resposta única sobre o APK e botão "Baixar o APK" corrigido.
- **Verificado:** CI aprovada; montagem 188 aprovada; APK baixado e conferido (`versionCode` 188, mesma assinatura, imagens da cena e motor com `nativePocSwipe`); telas publicadas.
- **Não verificado:** uso no celular. Gestos e tela em escala em Vulkan aguardam o teste do proprietário no S25 Ultra.
- **Próximo passo:** ajustar a sensibilidade do deslize pelo relato dele. Outra publicação pede nova autorização.

---

## [Teste do proprietário no APK 0.1.188] — 2026-12-26

- **Relato do proprietário, depois da publicação e do pedido de teste dos gestos:** "Funcionou".
- **Não detalhado no relato:** sensibilidade e sentido do deslize, fluidez, FPS, memória e cada controle em separado. Nada disso foi medido.
- **Próximo passo:** a definir pelo proprietário.

---

## [Proposta: fluido e escala ajustável] — 2026-12-26

- **Pedido do proprietário:** mudar a escala e melhorar muito o comportamento do fluido no Vulkan.
- **Entregue:** só a prévia e a proposta ([`26`](./26-REAVALIACAO-GRAFICA.md) §16). App e motor não mudaram.
- **Verificado:** prévia aberta no Chromium, em tela larga e de celular. **Não verificado:** desempenho em aparelho.
- **Próximo passo:** aprovação do desenho e confirmação de qual escala mudar; depois, implementar no motor Vulkan.

---

## [Fluido, mudanças de estado e grossura dos tubos no Vulkan] — 2026-12-26

- **Autorização do proprietário:** "Programar no Vulkan", sem publicar nem gerar APK.
- **Feito:** fluido por pixel em cada estado físico, tanque com superfície viva, botão Estados (seguir o refrigerante ou ir a uma etapa, com legenda e setas de calor) e botão Tubos (1× a 2,4×). Detalhes em [`26`](./26-REAVALIACAO-GRAFICA.md) §17 e [`16`](./16-CENA-VULKAN.md) §7. BCCT e Canvas 2D não mudaram.
- **Verificado:** `ctest` 10/10 (com testes novos do caminho, da câmera e do acompanhamento), testes e lint do Android, compilação nativa, `npm test`, `npm run build` e HTML offline; imagens do motor nos sete cenários e vídeo de trechos, no computador.
- **Não verificado:** nada rodou em celular. Botões e legenda nativos só compilam e passam nos testes de unidade; FPS, consumo e calor não foram medidos.
- **Próximo passo:** autorização do proprietário para publicar o APK (previsto 0.1.190) e teste no S25 Ultra.

---

## [Publicação do APK 0.1.190] — 2026-12-26

- **Autorização do proprietário:** "Publicar 0.1.190". PR 180 incorporado na `main` (`bdd3ce6`).
- **Conteúdo:** fluido por estado físico, botões Estados e Tubos na tela cheia em Vulkan.
- **Verificado:** CI aprovada; montagem 190 aprovada; APK baixado e conferido (`versionCode` 190, mesma assinatura do 189, sombreador e funções nativas novas presentes).
- **Não verificado:** uso no celular, FPS, consumo e calor.
- **Próximo passo:** teste do proprietário no S25 Ultra. Outra publicação pede nova autorização.

---

## [Esconder o menu e tocar no tubo (Vulkan)] — 2026-12-26

- **Pedido do proprietário:** poder esconder o menu e tocar num ponto do tubo para ver líquido e vapor. Sobre prévia, escolheu a faixa fixa embaixo. Plano: [`planos/2026-12-26-esconder-menu-e-tocar-no-tubo.md`](planos/2026-12-26-esconder-menu-e-tocar-no-tubo.md).
- **Feito:** botão "Esconder" (sobra "Menu"); toque no tubo marca o ponto com um anel, sem mover a câmera, e abre uma faixa com o trecho, líquido e vapor em massa e alta ou baixa pressão. Peça pequena por cima do tubo continua abrindo a peça. Os dados são os dos estados, vindos da BCCT. Canvas 2D e BCCT não mudaram.
- **Verificado:** `ctest` 10/10, com testes novos do toque no tubo; `npm test` 1371/1371; `npm run build`; testes, lint e `assembleDebug` do Android; anel conferido em imagem do motor no computador.
- **Não verificado:** nada rodou em celular. A faixa e os botões nativos só compilam e passam no lint; o `assembleRelease` fica com a CI.
- **Próximo passo:** APK só com autorização do proprietário (mudança nativa: exige APK novo e entrada em `novidades.ts`) e teste no S25 Ultra.

---

## [Publicação do APK 0.1.191] — 2026-12-26

- **Autorização do proprietário:** "Publicar versão nova". PR 182 incorporado na `main` (`2f2b3f1`) depois das validações aprovadas.
- **Conteúdo:** esconder o menu e tocar no tubo na tela em escala em Vulkan.
- **Verificado:** montagem 191 aprovada; APK baixado e conferido (`versionCode` 191, mesma assinatura do 0.1.190, biblioteca nativa presente); SHA-256 `8c4623d5baa5758659bc1575177802c1daf66a04e5376e139d874ba38c951b42`.
- **Não verificado:** instalação e uso no aparelho.
- **Próximo passo:** relato do proprietário no S25 Ultra, e o que mais ele quer ver ao tocar no tubo.

---

## [Teste do proprietário no APK 0.1.191] — 2026-12-26

- **Relato do proprietário, depois da publicação e do roteiro de teste:** "Deu certo".
- **Não detalhado no relato:** cada item do roteiro em separado, fluidez, FPS, memória e calor. Nada disso foi medido.
- **Próximo passo:** o que mais mostrar ao tocar no tubo (o pedido dizia que líquido e vapor era só um exemplo); a definir pelo proprietário.

---

## [Propostas do visor de líquido e do filtro secador] — 2026-12-26

- **Pedido do proprietário:** reformular integralmente o visor Danfoss SG/SGP e o filtro secador DML 083S, começando por propostas visuais interativas; reforçou que quer o visor funcionando.
- **Feito:** etapas A1 a A3. Modelos próprios em `modelagem/linha_liquido/`, três propostas e vista explodida em prévia privada, com fluido contínuo, fase e umidade independentes. Tudo em [`27`](./27-VISOR-E-FILTRO.md).
- **Verificado:** sólidos válidos, sem interferência; medidas externas e volume interno conferidos com o catálogo; prévia testada no Chromium.
- **Não verificado:** celular real e desempenho.
- **Não mudou:** app, motor Vulkan, Canvas 2D, compressor e BCCT. Sem APK, merge ou publicação do app.
- **Próximo passo:** o proprietário escolher a proposta; a etapa B depende de autorização.

---

## [Visor e filtro secador: vista definitiva, etapa B] — 2026-12-26

- **Autorização do proprietário:** "Aprovar C com B".
- **Feito:** na prévia, uma vista única: em cima o que o técnico vê, com a carcaça que abre ao aproximar; embaixo o corte alinhado. Seis vistas num atlas só e nova vista `base` do visor. Corrigido o degrau do líquido no encaixe da saída do visor. Plano de integração no [`27`](./27-VISOR-E-FILTRO.md) §9.
- **Verificado:** prévia no Chromium em três tamanhos, sem erro; toque, aproximação e abertura da carcaça; condições líquida, bifásica e vapor.
- **Não verificado:** celular real, FPS, calor e memória.
- **Não mudou:** app, motor Vulkan, Canvas 2D, compressor e BCCT. Sem APK nem merge.
- **Próximo passo:** o proprietário conferir a vista e decidir a posição dos componentes no circuito.

---

## [Visor e filtro secador: posição no circuito] — 2026-12-26

- **Decisão do proprietário:** "Usar trecho deitado".
- **Feito:** três posições comparadas em imagem e lista do que cada uma muda ([`27`](./27-VISOR-E-FILTRO.md) §9.1). Só planejamento.
- **Não verificado:** a imagem é montagem, não a tela do simulador; bitola da linha a confirmar.
- **Próximo passo:** o proprietário escolher a posição e autorizar, ou não, a integração.

---

## [Sete componentes: inventário, lacunas e plano] — 2026-12-26

- **Pedido do proprietário:** reformular VET, bulbo, equalização externa, acumulador, separador de óleo, reservatório e solenoide, com funcionamento real; primeiro o inventário, as lacunas, as dependências científicas e o plano. Durante o trabalho definiu: a mudança é **só no Vulkan; o Canvas 2D não muda**.
- **Feito:** documento [`28`](./28-SETE-COMPONENTES.md), com fontes, modelos-base propostos, ordem das entregas e provas de funcionamento.
- **Verificado:** fichas lidas; CAD da TE2 e do OUB 1 abertos no OCCT (só exterior); dados da TE2 068Z3445 e da EVR 6 na página do fabricante; ficha de 2025 do EVR, com o corte das versões direta e pilotada.
- **Não verificado:** medidas internas, licenças e desempenho.
- **Não mudou:** app, motor Vulkan, Canvas 2D, compressor e BCCT. Sem APK nem merge.
- **Próximo passo:** aprovação dos modelos-base e da entrega 1 (VET, bulbo e equalização).

---

## [Visor e filtro secador: integrados ao circuito, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** "Integrar na posição 1", na branch, sem APK nem merge; durante o trabalho, "A modificação é para ser executada só no Vulkan".
- **Feito:** a linha de líquido sai do tanque pelo tubo pescador e passa deitada pelo filtro e pelo visor. Ao aproximar, a carcaça fica transparente e o corte aparece embaixo. Fase, geada e obstrução vêm do cenário. Detalhes no [`27`](./27-VISOR-E-FILTRO.md) §11.
- **Verificado:** 1376 testes do app (um estourou o tempo com tudo rodando junto e passou sozinho), `npm run build`, 10 testes nativos com as camadas de validação do Vulkan e imagens do motor no computador: cenários normal, falta de gás, filtro obstruído e condensador sujo; hermético e semi-hermético; tubos 1× e 2,4×.
- **Não verificado:** celular real, FPS, calor, memória e bitola da linha.
- **Não mudou:** Canvas 2D, compressor e BCCT. Sem APK nem merge.
- **Próximo passo:** autorização do proprietário para um APK de teste.

---

## [Válvula de expansão TE2, bulbo e equalização: prévia] — 2026-12-26

- **Autorização do proprietário:** "Pode ser" à entrega 1 em prévia ([`28`](./28-SETE-COMPONENTES.md) §7). Só no Vulkan; o Canvas 2D não muda.
- **Feito:** modelo paramétrico próprio em `modelagem/vet/`, com origem em cada medida; circuito reduzido com evaporador, sucção, bulbo, capilar e linha de equalização; prévia interativa com três propostas ([`29`](./29-VALVULA-DE-EXPANSAO.md)).
- **Verificado:** sólidos válidos e sem interferência, com a válvula fechada e aberta; cotas externas da ficha; sentido das três forças; prévia no navegador do computador, em tamanho de computador e de celular.
- **Não verificado:** celular real e desempenho. Curso, sede, cone e forças não têm fonte: são propostas, e a abertura é qualitativa.
- **Não mudou:** app, motor Vulkan, Canvas 2D, compressor e BCCT. Sem APK nem merge.
- **Próximo passo:** o proprietário escolher a proposta.

---

## [APK 0.1.192 publicado: filtro secador e visor no circuito, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** "Pode gerar o apk na versao final", que possa atualizar automaticamente.
- **Feito:** PR 183 incorporado na `main` (`89ac3ca`); APK 0.1.192 publicado. Junto foram os documentos e a prévia da válvula TE2, que não entram no app.
- **Verificado:** montagem sem falha; APK baixado, com o mesmo certificado de assinatura do 0.1.191, o motor nativo e as três imagens novas; telas publicadas no ramo `atualizacoes`.
- **Limite:** a atualização automática troca só as telas. O motor Vulkan vem no APK, que precisa ser instalado à mão.
- **Não verificado:** S25 Ultra (aparência, toque, FPS, calor e memória).
- **Próximo passo:** teste do proprietário no aparelho. Nova publicação pede nova autorização.

---

## [Válvula de expansão TE2, bulbo e equalização no circuito, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** "Pode", à integração da proposta B no motor, só na branch, sem APK nem merge.
- **Feito:** válvula em corte ao aproximar, com diafragma, haste, agulha, molas, fluido e setas das forças; bulbo com carga em cor própria; capilar e equalização sem escoamento ([`29`](./29-VALVULA-DE-EXPANSAO.md) §8). Entrada 0.1.193 em `novidades.ts`.
- **Verificado:** `ctest` 10 de 10, `npm test` 1381, `npm run build`, imagens do motor no computador e a cena nova no motor do 0.1.192.
- **Não verificado:** S25 Ultra. O Android é compilado pela CI do PR.
- **Não mudou:** Canvas 2D, compressor e BCCT. Sem APK nem merge.
- **Próximo passo:** autorização do proprietário para publicar o APK 0.1.193 e testar.

---

## [Aviso de APK antigo em Atualizações] — 2026-12-26

- **Relato do proprietário:** desde o Vulkan, a atualização automática "atualiza, mas o que veio de novo não funciona"; ele precisa baixar e instalar cada APK à mão.
- **Causa:** a atualização automática troca só as telas. O motor Vulkan e as imagens dele vêm no APK. Além disso, o app só cobrava o APK 0.1.186 e dizia estar em dia com o APK velho.
- **Feito:** Mais › Atualizações avisa quando falta o APK com o desenho novo e traz o botão para baixar. A instalação continua manual.
- **Decisão do proprietário:** publicar como versão oficial, seguindo a numeração (0.1.193), se a CI passar.
- **Próximo passo proposto, sem autorização:** o próprio app baixar o APK e abrir o instalador do Android.

---

## [APK 0.1.193 publicado: válvula de expansão, bulbo e equalização] — 2026-12-26

- **Autorização do proprietário:** publicar como versão oficial, seguindo a numeração, se a CI passasse. Passou.
- **Feito:** PR 184 na `main` (`855a679`); APK 0.1.193 e telas publicados.
- **Verificado:** APK baixado, com a mesma assinatura do 0.1.192, o motor e as imagens novas dentro.
- **Não verificado:** S25 Ultra.
- **Decisão sobre as próximas peças:** separador de óleo, acumulador de sucção e reservatório ficam na câmara fria, sem segunda montagem ([`28`](./28-SETE-COMPONENTES.md) §7), com opção no menu para ligar e desligar. O menu será feito por outra sessão, em branch própria; o desenho, nesta frente, com prévia antes do motor.

---

## [Navegação nova e tamanho dos trocadores na tela em escala, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** "pode começar"; depois, "Quando você terminar, você pode publicar e já começar o próximo sem pedir minha permissão".
- **Feito:** barra de peças que se esconde, painel de ajustes, evaporadora e condensador em 100%, 80%, 60% e 50%, cartão curto, dois toques e pausa à vista ([`26`](./26-REAVALIACAO-GRAFICA.md) §18). O motor ganhou `selectPart` e a regra nova dos dois toques. Entrada 0.1.195 em `novidades.ts`.
- **Verificado:** em 100%, a cena sai idêntica byte a byte à anterior, nos cenários e compressores comparados; testes do motor, do app e do Android; imagens do motor nos quatro tamanhos; telas nativas fotografadas no computador (Robolectric), também com tela pequena e letra grande.
- **Não verificado:** S25 Ultra (toque, FPS e aparência).
- **Não mudou:** Canvas 2D, compressor e BCCT.
- **Recusado pelo proprietário:** "Descubra o defeito" (treino).
- **Próximo passo:** seguir o refrigerante com botão próprio e mapa pequeno do circuito; depois, comparar o normal com o defeito.

---

## [Menu "Peças": acumulador de sucção e separador de óleo] — 2026-12-26

- **Pedido do proprietário:** opção de ligar e desligar as duas peças na câmara fria em escala no Vulkan; só o menu e a escolha, porque o desenho é de outra sessão. Branch `feat/menu-pecas-vulkan`, a partir da `main`.
- **Feito:** menu "Peças" com quatro opções (padrão: as duas ligadas), escolha guardada no aparelho (`src/ui/simulador/native/pecasOpcionais.ts`) e entregue ao desenho no campo `pecas` de `EscalaVulkan`. O menu não muda `vm.acessorios` nem os perfis.
- **Verificado:** `npm test` 1393/1393, `npm run build` e HTML offline.
- **Não verificado:** aparelho (o menu nativo não foi visto em execução).
- **Não mudou:** BCCT, Canvas 2D, motor nativo, Android.
- **Autorização do proprietário para publicar:** depois de avisado de que o menu ainda não muda o desenho, respondeu "Tá, adiciona o menu primeiro". Entrada 0.1.194 em `novidades.ts`; PR 186 para a `main`.
- **Próximo passo:** o desenho das peças ler `pecas`.

---

## [Separador de óleo, acumulador e reservatório no circuito, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** publicar e mesclar esta entrega sem novo pedido ([`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md) §1).
- **Feito:** as três peças em corte, com boia, óleo, líquido e vapor em movimento; o menu "Peças" passa a mudar o desenho, o caminho, as sondas e o toque. Entrada 0.1.195 em `novidades.ts`, porque o menu sozinho (PR 186) gastou o 0.1.194; Atualizações pede o APK 0.1.195.
- **Junção com a navegação nova (acima):** as peças valem nos quatro tamanhos dos trocadores; com o condensador reduzido, a descarga passa por cima do separador e desce entre os dois. Separador e acumulador entraram na barra de peças, e "Tanque" virou "Reservatório".
- **Verificado:** `ctest` 10 de 10, `npm test`, `npm run build` e imagens do motor no computador.
- **Não verificado:** S25 Ultra.
- **Não mudou:** Canvas 2D, compressor, BCCT, perfis e acessórios.
- **Próximo passo:** teste do proprietário no aparelho; depois, a solenoide, com autorização.

---

## [Seguir o refrigerante e mapa pequeno, só no Vulkan] — 2026-12-26

- **Autorização do proprietário:** começar este item ("já começar o próximo sem pedir minha permissão"). Depois: "Pode publicar o 0.1.196 também quando terminar".
- **Feito:** botão "Seguir" na barra e mapa pequeno ([`26`](./26-REAVALIACAO-GRAFICA.md) §19). Entrada 0.1.196 em `novidades.ts` (conferir o número ao publicar).
- **Verificado:** testes do app e do motor; telas nativas fotografadas no computador, também com tela pequena e letra grande.
- **Não verificado:** S25 Ultra (toque no mapa, FPS seguindo o refrigerante).
- **Não mudou:** Canvas 2D, compressor e BCCT.
- **Próximo passo:** comparar o normal com o defeito.

---

## [APK 0.1.195 conferido e prévia da solenoide] — 2026-12-26

- **APK 0.1.195:** publicado a partir de `7ea3638`; mesma assinatura do 0.1.193, `versionCode` 195, imagens novas dentro.
- **Autorização do proprietário:** só a prévia da solenoide. Ele pediu para segurar as próximas publicações e "postar tudo junto".
- **Feito:** modelo, imagens e prévia interativa da solenoide pilotada ([`31`](./31-SOLENOIDE.md)).
- **Verificado:** sólidos válidos e sem interferência; prévia nas três situações, em tela larga e de celular, no computador.
- **Não verificado:** aparelho.
- **Não mudou:** motor, app, Canvas 2D e BCCT.
- **Próximo passo:** o proprietário escolher entre as propostas A e B.

---

## [APKs 0.1.195 e 0.1.196 publicados] — 2026-12-26

- **Autorização do proprietário:** "Pode publicar tudo junto quando passar" (0.1.195) e "Pode publicar o 0.1.196 também quando terminar".
- **Feito:** PR 185 (`7ea3638`): navegação nova, tamanho dos trocadores, separador, acumulador e reservatório. PR 187 (`c3cc334`): seguir o refrigerante e mapa pequeno.
- **Verificado:** CI aprovada nos dois; APKs baixados, com a versão certa, a mesma assinatura do 0.1.194 e as miniaturas das peças dentro.
- **Não verificado:** S25 Ultra.
- **Próximo passo:** teste do proprietário; depois, comparar o normal com o defeito, com autorização.

---

## [Tanque de líquido vertical no motor] — 2026-12-26

- **Pedido do proprietário:** tanque vertical, chamado "tanque de líquido", no lugar certo do circuito.
- **Feito:** modelo, imagens, traçado, rótulos, ficha e miniatura, só no Vulkan ([`32`](./32-TANQUE-DE-LIQUIDO-VERTICAL.md)). O filtro e o visor subiram.
- **Verificado:** no computador, a cena no motor com os dois compressores, na falta de gás e com os trocadores a 50% e 60%; testes do app e do motor.
- **Não verificado:** S25 Ultra e APK.
- **Não mudou:** Canvas 2D, compressor e BCCT.
- **Próximo passo:** o proprietário escolher A ou B da solenoide; publicar tudo junto quando ele mandar.

---

## [APK 0.1.197 publicado] — 2026-12-26

- **Autorização do proprietário:** "Não precisa de prévia não, só já pode publicar."
- **Feito:** PR 188 (`50cd76c`) na `main`, com o tanque de líquido vertical. A solenoide não entrou, porque ainda não está no motor.
- **Verificado:** testes do app e do motor; APK baixado, com a versão certa, a mesma assinatura do 0.1.195 e as imagens do tanque dentro. Uma das duas execuções da CI falhou ao empacotar o APK, sem causa no registro; a outra, do mesmo commit, passou, e a repetição também.
- **Não verificado:** S25 Ultra.
- **Próximo passo:** solenoide B no motor, só na branch.

---

## [Solenoide no motor] — 2026-12-26

- **Base:** o proprietário dispensou nova prévia. Foi seguida a proposta B, a recomendada.
- **Feito:** solenoide fechada de longe e em corte ao aproximar, com bobina, núcleo, piloto, mola e diafragma; rótulo, ficha e miniatura; só no Vulkan ([`31`](./31-SOLENOIDE.md) §6).
- **Verificado:** no computador, a cena no motor no normal, na falta de gás e com os trocadores a 80%, 60% e 50%; a peça fechada, em imagem; testes do app e do motor.
- **Não verificado:** S25 Ultra e APK.
- **Não mudou:** Canvas 2D e BCCT. Nada publicado.
- **Próximo passo:** autorização para publicar; decidir se um cenário ou botão desliga a solenoide.

---

## [APK 0.1.198 publicado] — 2026-12-26

- **Autorização do proprietário:** "Publicar o 0.1.198".
- **Feito:** PR 189 (`e77ffa2`) na `main`, com a solenoide em corte.
- **Verificado:** CI aprovada; APK baixado, com a versão certa, a mesma assinatura do 0.1.197 e as imagens da solenoide dentro.
- **Não verificado:** S25 Ultra.
- **Próximo passo:** teste do proprietário; decidir se um cenário ou botão desliga a solenoide.

---

## [Memória e tempo de abertura] — 2026-12-26

- **Relato do proprietário:** no APK 0.1.198, "o simulador nem abre". Falta o texto do erro, então **a causa não está confirmada**. Duas suspeitas, lidas no código:
  - Memória: as imagens abertas somavam 181 MiB em `ByteArray`, que contam na cota do Java (167 MiB no 0.1.197). A cota do aparelho não foi medida.
  - Tempo: o app desistia após 6 s, e cada APK novo recompila o programa de desenho (`scene.frag.spv`: 529 kB no 0.1.193, 638 kB no 0.1.198).
- **Feito:** cada imagem é decodificada e copiada, uma por vez, para a memória do motor (`nativeImagensGuardar`), fora da cota do Java (no Android 7, o `Bitmap` temporário ainda conta); `largeHeap` no manifesto; primeira abertura com até 30 s e o aviso "Preparando o simulador"; falta de memória em um conjunto opcional deixa só o desenho simples dele. A recuperação da GPU segue com 6 s.
- **Verificado:** `npm test` 1410/1410, `npm run build`, `ctest` 10/10; motor e JNI compilados para arm64; Kotlin e testes de unidade do Android.
- **Não verificado:** abertura em aparelho, e portanto se o defeito relatado some.
- **Não mudou:** cena, desenho, Canvas 2D e BCCT.
- **Próximo passo:** autorização para o APK 0.1.199 e o teste do proprietário; se não abrir, o motivo que o app mostra entre parênteses.

---

## [APK 0.1.199 publicado] — 2026-12-26

- **Autorização do proprietário:** "Publicar o 0.1.199".
- **Feito:** PR 190 (`d628de7`) na `main`, com as imagens fora da cota do Java, `largeHeap` e até 30 s para abrir.
- **Verificado:** CI aprovada; APK baixado, com a versão certa, a mesma assinatura do 0.1.198, `largeHeap` no manifesto e as funções novas na biblioteca e no código.
- **Não verificado:** abertura em aparelho; a causa do defeito do 0.1.198 segue sem confirmação.
- **Próximo passo:** teste do proprietário; se não abrir, o motivo entre parênteses no aviso do app.

---

## [Relatório da atualização e da abertura] — 2026-12-26

- **Relato do proprietário sobre o 0.1.199:** "não funcionou".
- **Feito:** relatório em [`33`](./33-RELATORIO-ATUALIZACAO-E-ABERTURA.md). Causa da atualização confirmada no código; causa do simulador ainda desconhecida.
- **Não mudou:** nenhum código. Nada publicado.
- **Próximo passo:** autorização para o diagnóstico guardado e a atualização pelo próprio app.

---

## [Diagnóstico da abertura e atualização pelo próprio app] — 2026-12-26

- **Autorização:** "Começar os dois", na branch e sem publicar.
- **Feito:** o app grava cada passo da abertura do simulador e deixa copiar o texto; o app baixa e instala o próprio APK. Detalhes, testes e limites em [`33`](./33-RELATORIO-ATUALIZACAO-E-ABERTURA.md) §5.
- **Não mudou:** desenho, cena, BCCT e Canvas 2D. A causa de o simulador não abrir no S25 Ultra continua desconhecida.
- **Próximo passo:** autorização para publicar o 0.1.200.

---

## [Publicação do APK 0.1.200] — 2026-12-26

- **Autorização:** "Pode publicar o 0.1.200 quando a CI passar". CI verde; PR 191 mesclado na `main`.
- **Conferido:** número 200, mesma assinatura do 0.1.199 e SHA-256 igual ao da publicação.
- **Não verificado:** instalação e abertura do simulador no S25 Ultra; atualização pelo próprio app em aparelho real (só na próxima versão).
- **Próximo passo:** receber o texto do "Copiar diagnóstico" e só então corrigir a abertura. Nenhuma peça nova até abrir.

---

## [Abertura no S25 Ultra: programa de desenho dividido em sete] — 2026-12-27

- **Origem:** o texto do "Copiar diagnóstico" enviado pelo proprietário. O driver Adreno 830 recusa o programa único (`-13`).
- **Feito:** um programa por família de forma, com limite de tamanho na montagem. Detalhes e testes em [`33`](./33-RELATORIO-ATUALIZACAO-E-ABERTURA.md) §6.
- **Não mudou:** desenho (zero pixels de diferença), cena, BCCT, Canvas 2D e a parte Kotlin.
- **Publicado:** APK 0.1.201 em 2026-12-27, com autorização do proprietário (PR 192, `a72f452`); número, assinatura e programas de desenho conferidos no arquivo publicado.
- **Não verificado:** abertura no S25 Ultra e instalação pelo próprio app a partir do 0.1.200.

---

## [Desenho "Fora de escala" no Vulkan] — 2026-12-27

- **Origem:** no tamanho 50%, o proprietário achou a tela "muito embolada". Sobre prévia, escolheu a opção B e pediu que ela fosse uma opção à parte, sem mexer nas que já existem.
- **Feito:** em Ajustes, o grupo passou a se chamar "Escala do desenho" e ganhou "Fora de escala": evaporadora e condensador pela metade, as outras peças cerca de 16% menores na tela que em 50% (separador e acumulador, 26%; tanque de líquido, 33%, reduzido depois a pedido dele), mais espaço entre elas, sem a régua de 1 metro. Posições em `LUGARES_FORA` (`native/arranjoVulkan.ts`).
- **Não mudou:** Real, 80%, 60% e 50% (cenas idênticas byte a byte), Canvas 2D, BCCT, motor nativo.
- **Verificado:** imagens geradas pelo motor com os dois compressores e o menu "Peças"; testes e montagem do app. **Não verificado:** aparelho.

---

## [Jato na válvula, acumulador vivo e óleo circulando] — 2026-12-27

- **Origem:** pedido do proprietário: fluido saindo da válvula "igual acontece", chegada também, acumulador "mais realista" e óleo percorrendo a linha, entrando no separador e voltando ao compressor. A equalização externa ficou fora, por ordem dele.
- **Válvula** (`valvula.glsl`: `vetChegada`, `vetJato`; `escoamento.glsl`): líquido que acelera até o orifício, bolhas quando a cena traz vapor na chegada, jato em cone, névoa, gotas e líquido que assenta no tubo seguinte.
- **Acumulador** (`vasos.glsl`): jato no defletor, gás girando, gotas caindo, superfície com profundidade, bolhas e óleo puxado pelo furo do tubo em U.
- **Óleo:** gotas no vapor seco, pelo canal das gotas da tabela do escoamento (`oleoDoCaminho`, em `cenaEscala.ts`): muitas até o separador, poucas depois dele e na sucção. A linha de retorno termina em um bico no cárter, nos dois compressores. A boia passou a abrir em 45% do ciclo de 12 s (antes 30%), para o retorno aparecer mais.
- **Também corrigido:** no "Fora de escala", o acumulador estava 6 mm fora do eixo do tubo de sucção.
- **Nível:** tudo ILUSTRATIVO. Não é simulação de escoamento, taxa de arraste de óleo, vazão nem medição. Fase, título, abertura e presença de bolhas continuam vindo da BCCT, que não mudou. O ponto e a bitola da entrada de óleo no compressor são **a confirmar**.
- **Precisa de APK novo:** o motor nativo mudou. Vale para todas as opções de escala do Vulkan; o Canvas 2D não muda.
- **Verificado:** imagens do motor em vários instantes (normal, falta de gás, retorno de líquido, dois compressores), `ctest` 10 de 10, `npm test` e montagem do app. **Não verificado:** aparência e desempenho no S25 Ultra; os programas de desenho ficaram maiores, ainda abaixo do limite de 300 kB cada.
- **Próximo passo:** avaliação do proprietário pelo vídeo; publicar só com autorização dele.

---

## [Tubos na bitola das peças, acumulador e tanque refeitos por dentro] — 2026-12-27

- **Origem:** o proprietário perguntou por que os tubos reduziam tanto nas peças, achou o acumulador estranho e pediu o tanque de líquido "real".
- **Tubos:** a tubulação era desenhada quase no dobro da grossura das conexões (sucção: raio 21,6 mm contra 12,3 mm), e uma luva de redução fazia a passagem. No "Fora de escala" cada trecho passa a ter a grossura da conexão (`TUBO_FORA`, em `arranjoVulkan.ts`); a luva fica só como emenda. As opções em escala mantêm a tubulação grossa, por decisão anterior dele de não mexer nelas.
- **Acumulador e tanque** (`vasos.glsl`): o vapor opaco escondia a peça modelada. Agora aparecem o aço do fundo e o cobre dos tubos; o líquido deixa ver o fundo e tem superfície com ondas. No tanque, a entrada e o pescador, modelados no dobro, acompanham a bitola do tubo (`vasoBitola`); na falta de gás o líquido cai em arco e o pescador puxa bolhas. Valem em todas as escalas.
- **Nível:** ILUSTRATIVO. Nível, ondas, gotas, arco e cores não são medição nem simulação de escoamento. A BCCT e o Canvas 2D não mudaram.
- **Verificado:** imagens do motor (normal, falta de gás, retorno de líquido, dois compressores), `ctest`, `npm test` e montagem do app. **Não verificado:** aparência e desempenho no S25 Ultra. Exige APK novo.
- **Próximo passo:** avaliação do proprietário; publicar só com autorização dele.

**Segunda passada (mesma data, pedido "melhore"):** aço do fundo com luz de cilindro, líquido que tinge e entorta o fundo com feixes de luz, reflexo na frente do corte e, no tubo em U, fluxo que acompanha a curva, com o óleo em filme e gotinhas depois do furo. Continua ilustrativo.

---

## [Funcionamento da válvula, do separador, do acumulador e do tanque] — 2026-12-27

- **Origem:** pedido do proprietário: "aprimore e melhore o funcionamento da válvula expansora, acumulador, separador e do tanque de líquido".
- **Válvula** (`valvula.glsl`, `scene.frag`): com a válvula regulando, a haste faz um ajuste pequeno e lento (4,5% do curso, 7,2 s), bem menor que a oscilação de defeito. O jato engrossa, fica mais forte e molha mais o tubo conforme a abertura; na sede, o líquido sobe em leque em volta da agulha.
- **Separador** (`vasoCiclo`, `separador`): aço à vista, gotas que a malha segura, óleo que corre sobre a divisória, cai pelos furos e enche a câmara. A boia fica presa pela agulha fechada até o empuxo vencer, salta, abre e desce com o nível.
- **Acumulador:** no retorno de líquido, a chegada vem em golpes, o nível sobe e cede, e respingos vão para a boca do tubo em U.
- **Tanque:** na falta de gás, o nível oscila na ponta do pescador; quando ela descobre, sobem bolhas e bolsões de vapor pelo tubo.
- **Nível:** ILUSTRATIVO, com movimento das peças cinemático. Períodos, amplitudes, nível, golpes e gotas foram escolhidos para a leitura do desenho: não vêm de cálculo, medição nem fabricante. Abertura, título e defeito continuam vindo da BCCT, que não mudou. O Canvas 2D não mudou.
- **Verificado:** imagens do motor (normal, falta de gás, retorno de líquido), `ctest`, `npm test` e montagem do app. Um teste do cartão das peças estourou o tempo quando tudo rodou junto; repetido sem carga, o bloco inteiro passou. **Não verificado:** aparência e desempenho no S25 Ultra; o programa dos vasos subiu de 204 kB para cerca de 248 kB (limite do projeto: 300 kB). Exige APK novo.
- **Próximo passo:** avaliação do proprietário; publicar só com autorização dele.

---

## [Publicação do APK 0.1.202 e inventário dos pressostatos] — 2026-12-27

- **Publicação:** autorizada pelo proprietário ("pode publicar"), com a CI aprovada. PR 193 na `main` (`652f604`). APK 0.1.202 conferido: mesma assinatura do 0.1.201 e arquivo igual ao publicado. **Não verificado:** S25 Ultra.
- **Pressostatos:** documentação do KP5 060-117191 e do ACB 061F6050 lida e registrada em [`34`](./34-PRESSOSTATOS.md). Só documentos.
- **Próximo passo:** o proprietário testar o 0.1.202, completar o pedido dos pressostatos e decidir os três pontos do `34` §5.

---

## [Prévia dos pressostatos KP5 e ACB] — 2026-12-27

- **Decisão do proprietário:** o contato é acionado por um regulador de pressão, sem mexer na BCCT.
- **Feito:** modelo próprio dos dois mecanismos e prévia interativa, com desarme e diferencial reguláveis no KP5 e esquema elétrico ([`34`](./34-PRESSOSTATOS.md) §7). Fora do app: motor, `src/` e BCCT não mudaram.
- **Verificado:** sólidos válidos; contatos virando nos pontos previstos (KP5 em 24 e 20 bar no exemplo; ACB em 26,5 e 18 bar) no navegador, em tela larga e de celular; `npm test`.
- **Não verificado:** S25 Ultra; forças, cursos reais e tolerâncias.
- **Próximo passo:** avaliação do proprietário e o resto do pedido; depois, integrar ao motor Vulkan (exige APK novo e autorização).

---

## [Pressostatos KP5 e ACB no simulador] — 2026-12-27

- **Pedido:** "Levar ao simulador": KP5 no lugar da caixa "A", ACB na descarga perto do compressor e compressor parando no desarme. Só na branch, sem merge e sem APK.
- **O que mudou:** os dois pressostatos no motor Vulkan, em "Fora de escala"; regulador de pressão no cartão e nos Ajustes; parada do compressor, do fluido e do ventilador do condensador; aviso com atalho para religar. Detalhes no [`34`](./34-PRESSOSTATOS.md) §8. Entrada 0.1.203 em `novidades.ts`.
- **O que não mudou:** Canvas 2D, BCCT e as opções em escala (exceto que o ventilador da evaporadora ganhou relógio próprio, sem efeito visível nelas).
- **Verificado:** vitest 716 + 706; Kotlin com os 6 testes novos; APK de verificação compilado e não publicado; os 10 testes do motor. O de recuperação falhou uma vez, com outra compilação rodando junto, e passou nas duas repetições. Maior programa de desenho: 249 kB (limite 300 kB).
- **Não verificado:** aparelho real, desempenho e as telas nativas em funcionamento.
- **Próximo passo:** o proprietário avaliar as imagens e autorizar, se quiser, a publicação do 0.1.203; completar o pedido dos pressostatos.

---

## [Publicação do APK 0.1.203] — 2026-12-27

- **Autorização:** "Publicar o 0.1.203", com a CI aprovada. PR 194 na `main` (`f3f2ab5`).
- **Conferido:** APK 0.1.203 publicado, arquivo íntegro, mesma assinatura do 0.1.202 e imagem dos pressostatos incluída.
- **Não verificado:** aparelho real.
- **Próximo passo:** o proprietário testar os pressostatos no S25 Ultra e completar o pedido.

---

## [Tela cheia com o celular em pé] — 2026-12-27

- **Pedido:** versão vertical do Vulkan; escolhida a prévia B, preenchendo o vazio do lado direito. Só na branch, sem merge e sem APK.
- **O que mudou:** arranjo em pé do "Fora de escala", tela que segue o giro, ficha e ajustes embaixo, barra em duas filas. Detalhes no [`35`](./35-TELA-EM-PE.md). Entrada 0.1.204 em `novidades.ts`. O teste de render do motor aceita o tamanho por `REFSIM_TAM`.
- **O que não mudou:** Canvas 2D, BCCT, desenho deitado e opções em escala.
- **Verificado:** testes do app e Kotlin, build, APK de depuração compilado e não publicado, testes do motor e render em pé.
- **Não verificado:** aparelho real, giro com a tela aberta e desempenho.
- **Próximo passo:** o proprietário avaliar e autorizar, se quiser, a publicação do 0.1.204.

---

## [Publicação do APK 0.1.204] — 2026-12-27

- **Autorização:** "Publicar o 0.1.204", com a CI aprovada. PR 195 na `main` (`0f37d58`).
- **Conferido:** APK 0.1.204 publicado, arquivo íntegro, mesma assinatura do 0.1.203 e tela em pé incluída.
- **Não verificado:** aparelho real.
- **Próximo passo:** o proprietário testar a tela em pé e o giro no S25 Ultra.

---

## [Vulkan dentro da página do Simulador] — 2026-12-27

- **Pedido:** o simulador em pé no quadro onde estava o Canvas 2D, com a escolha Canvas 2D ou Vulkan nas configurações; prévia B (quadro mais alto); cabeçalho Pausar, Câmera lenta e Normal menor; publicar.
- **Autorização:** publicar esta entrega.
- **O que mudou:** quadro em Vulkan no Laboratório, opção em Ajustes, cabeçalho menor, câmera lenta no motor. Detalhes no [`36`](./36-VULKAN-NA-PAGINA.md). Entrada 0.1.205 em `novidades.ts`.
- **O que não mudou:** Canvas 2D, BCCT, Diagnóstico, Ao vivo e os desenhos.
- **Verificado:** testes do app e Kotlin, testes do motor (com o da câmera lenta), build web e APK de depuração, e a tela num navegador com a parte nativa simulada.
- **Não verificado:** aparelho real. A camada do desenho sobre a página (posição, rolagem, recorte e toques) não foi vista rodando no Android.
- **Próximo passo:** o proprietário testar no S25 Ultra.

---

## [Ao vivo (manifold) no Vulkan] — 2026-12-28

- **Pedido:** ligar o simulador Vulkan às leituras ao vivo do manifold. "Quero implantar", para a opção A (na página), em branch e sem publicar.
- **O que mudou:** o modo Ao vivo desenha em Vulkan nas máquinas que têm desenho, com troca de cenário após 5 s e desenho parado sem sinal. Detalhes no [`37`](./37-AO-VIVO-NO-VULKAN.md). Entrada 0.1.206 em `novidades.ts`.
- **O que não mudou:** BCCT, motor nativo, Laboratório, Diagnóstico e o Ao vivo em Canvas 2D.
- **Verificado:** testes do app, build, HTML offline e a tela no navegador com a parte nativa simulada.
- **Não verificado:** aparelho real com o manifold.
- **Próximo passo:** o proprietário avaliar e, se quiser, autorizar a publicação do 0.1.206.

---

## [Publicação do APK 0.1.206] — 2026-12-28

- **Autorização:** "Publicar o 0.1.206", com a CI aprovada; valeu só para ele. PR 198 na `main` (`09edf73`).
- **Conferido:** APK 0.1.206 publicado, arquivo íntegro, mesma assinatura do 0.1.205 e telas do Ao vivo incluídas.
- **Não verificado:** aparelho real com o manifold.
- **Próximo passo:** o proprietário testar no S25 Ultra: fluidez e calor com o manifold conectado, queda e volta do Bluetooth e se 5 s é um tempo bom.
- **Relato do proprietário (2026-12-28):** "Funcionou". Sem detalhe sobre fluidez, calor, queda e volta do Bluetooth ou o tempo de 5 s.
