# 05 — Registro de Decisões Técnicas (ADRs)

Este documento é **cumulativo e imutável**. Decisões anteriores nunca são apagadas; se uma decisão for revista no futuro, registra-se uma nova ADR referenciando a anterior como *Substituída por ADR-XXX*.

---

## ADR-001 — Adoção da Alternativa C Refinada (Motor Vulkan Nativo C++20 / SPIR-V / Vulkan Compute via Plugin Capacitor)
- **Data:** 2026-12-24
- **Status:** Aprovada (especificação concluída; implementação pendente de autorização)
- **Contexto:** Na auditoria da Etapa 01 ([`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md)), foram avaliadas 4 alternativas (WebGPU/WebGL2, Google Filament/Vulkan, Vulkan Nativo C++20 e Híbrida). O responsável pelo projeto definiu que o objetivo transcende a aceleração do simulador atual, visando uma **plataforma gráfica, física, termodinâmica e computacional sofisticada de longo prazo especializada em engenharia de refrigeração**.
- **Decisão:** Adotar a **Alternativa C refinada** ([`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)), composta por 7 motores especializados (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`, `gfx::render2d`, `gfx::render3d`) sobre Vulkan Graphics + Vulkan Compute em C++20/SPIR-V integrados ao aplicativo Capacitor 8 por plugin nativo dedicado.
- **Alternativas descartadas como núcleo principal:** Motores de jogos monolíticos (Unity, Unreal, Godot — penalidade excessiva de tamanho de APK, boot e RAM); OpenGL ES puro (legado em transição para ANGLE); Filament como motor principal (foco exclusivo em 3D PBR com limitações em Compute arbitrário e 2D científico).
- **Consequências:** Máximo controle de TBDR/GMEM na Adreno 830, Compute nativo e longevidade arquitetural; exige disciplina rigorosa de C++20/NDK/CMake, uso criterioso de bibliotecas consolidadas e manutenção do fallback Canvas 2D.

## ADR-002 — Uso Criterioso de Bibliotecas Consolidadas de Infraestrutura
- **Data:** 2026-12-24
- **Status:** Aprovada na especificação
- **Contexto:** Construir toda a infraestrutura de baixo nível do zero eleva o risco e o tempo de entrega da Alternativa C sem agregar valor ao domínio de refrigeração.
- **Decisão:** Utilizar bibliotecas maduras de licença permissiva para infraestrutura: `volk` (MIT), `VulkanMemoryAllocator` / VMA (MIT), `AGDK SwappyVk` (Apache 2.0), `GLM` (MIT), `fastgltf` ou `cgltf` (MIT), `meshoptimizer` (MIT), `libktx` / KTX2+ASTC (Apache 2.0), `msdf-atlas-gen` em build-time (MIT), `SPIRV-Reflect` em build-time (Apache 2.0), `Catch2` para testes (BSL-1.0) e `Tracy` apenas em debug (BSD-3). Concentrar desenvolvimento próprio nos 5 motores científicos, no Render Graph TBDR e nos shaders de refrigeração.

## ADR-003 — Preservação Integral da BCCT e Separação Epistemológica (N0, N1, N2, Extensibilidade N3)
- **Data:** 2026-12-24
- **Status:** Aprovada
- **Decisão:**
  1. A BCCT em [`src/core/`](../../src/core/), [`src/data/`](../../src/data/) e [`docs/teoria/`](../teoria/) permanece soberana e independente da renderização; nenhuma fórmula existente é alterada sem aprovação expressa do Júlio.
  2. Os cálculos científicos N2 executam na **CPU em precisão dupla (`double`, IEEE-754)** sem `-ffast-math`, validados por testes de paridade cruzada ($\le 10^{-4}\text{ K}$) contra `saturacao.ts` e CoolProp.
  3. A GPU (`Vulkan Compute` / `Graphics`) acelera renderização 2D/3D PBR, interpolação de mapas térmicos/pressão, partículas multifásicas (5k–50k) e visualização futura de volumes N3 pré-computados — nunca substituindo a aritmética `double` da BCCT.
  4. A interface distinguirá explicitamente dados ilustrativos (**N0**), medidos (**N1**), simulados em tempo real (**N2**) e resultados CFD externos (**N3**).

## ADR-004 — Núcleo Científico Portátil Compartilhado (`refrigeracao_sci_core`: C++20 Nativo + WASM)
- **Data:** 2026-12-24
- **Status:** Aprovada na especificação
- **Decisão:** Isolar `native/sci_core/` sem qualquer dependência de Vulkan, JNI ou Android, compilando o mesmo código-fonte C++20 para três alvos: Android NDK (`arm64-v8a`), Emscripten WebAssembly (`wasm32` + SIMD128 em Web Worker) e Host Linux x86_64 (CI `ctest`). Isso garante a mesma física N2 tanto no APK Vulkan quanto no fallback Web/PWA/HTML offline.

## ADR-005 — Preservação Integral do Simulador Canvas 2D Atual como Fallback Universal
- **Data:** 2026-12-24
- **Status:** Aprovada
- **Decisão:** [`RefrigerationCanvas.tsx`](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) e seus renderizadores 2D permanecem intactos no repositório como fallback automático para Web/PWA, HTML offline único ([`tools/html-offline/montar.mjs`](../../tools/html-offline/montar.mjs)), dispositivos Android sem AVP 2022 ou em blocklist de driver, APKs antigos sem o plugin Vulkan e emergência térmica (`ATHERMAL_STATUS_SEVERE`).

## ADR-006 — Política de ABI Android (`arm64-v8a`, Alinhamento ELF 16 KB) e Convivência APK + OTA Web
- **Data:** 2026-12-24
- **Status:** Aprovada na especificação
- **Decisão:**
  1. Compilar o motor Vulkan nativo para **`arm64-v8a`** com **Android NDK r28+ LTS** garantindo alinhamento ELF de **16 KB** (obrigatório em Android 15/16 e Google Play); dispositivos 32-bit legados usam automaticamente o fallback Canvas 2D.
  2. Adotar negociação de versão de ABI (`REF_SIM_ABI_VERSION`) em `SimuladorVulkan.capabilities()` para que atualizações OTA web (`@capgo/capacitor-updater`) continuem funcionando sem bloquear usuários em APKs anteriores, enquanto ativos data-driven (`ciclo-props.bin`, presets, modelos `.glb`/`.ktx2`) podem evoluir via OTA quando compatíveis com a ABI vigente.

## ADR-007 — Estratégia de Composição do `SurfaceView` no Capacitor 8
- **Data:** 2026-12-24
- **Status:** Aprovada na especificação
- **Decisão:** Evitar *hole-punching* de `SurfaceView` sincronizado com scroll de `WebView` (fonte clássica de *jitter* visual e conflito de toques). Utilizar `SurfaceView` dedicado em **layout dividido fixo ou modo expandido/modal nativo**, com gestos de toque tratados diretamente em `SurfaceView.onTouchEvent()` e comunicação assíncrona via `DirectByteBuffer` JNI (sem JSON nem chamadas JNI por quadro para partículas).

## ADR-008 — Protocolo Permanente de Documentação, Rastreabilidade e Continuidade Multi-Agente
- **Data:** 2026-12-24
- **Status:** Ativa e Obrigatória
- **Decisão:** Todo o desenvolvimento do simulador Vulkan segue a estrutura `docs/simulador-vulkan/` (`00` a `09`), checkpoints obrigatórios, branch dedicada `feat/simulador-vulkan`, histórico em pt-BR, preservação integral de documentos históricos e manutenção contínua de [`09-HANDOFF.md`](./09-HANDOFF.md) para continuidade sem perdas entre Google Antigravity, Claude Code, OpenAI Codex e ChatGPT.

## ADR-009 — Reordenação do Plano de Implementação (*Risk-First*: Baseline 02A e PoC Vulkan 02B Antes dos 5 Motores Científicos)
- **Data:** 2026-12-24
- **Status:** Aprovada pelo responsável
- **Contexto:** O plano inicial previa implementar os 5 motores científicos (`refrigeracao_sci_core`) na Etapa 02 antes de testar a pilha nativa Vulkan/Capacitor no Android. O responsável determinou validar primeiro o risco técnico de infraestrutura gráfica nativa e o desempenho real no dispositivo físico.
- **Decisão:** Dividir a Etapa 02 em **Etapa 02A (Baseline empírico no Galaxy S25 Ultra físico)** e **Etapa 02B (PoC mínima Vulkan + Capacitor + JNI + SurfaceView + 2D/3D/Compute + SwappyVk + Device Lost + Fallback Canvas 2D)**, movendo a implementação dos 5 motores científicos (`refrigeracao_sci_core` + WASM) para a **Etapa 03**, condicionada à aprovação objetiva de 02A e 02B.
- **Justificativa:** Elimina precocemente o maior risco de integração (Capacitor 8 + NDK r28 16 KB + `SurfaceView` + Vulkan TBDR/GMEM + convivência BLE/Wear OS) antes de investir meses na camada científica avançada, mantendo 100% de reversibilidade.

## ADR-010 — Restrições Técnicas Obrigatórias da PoC 02B (Compatibilidade `minSdk 24`, Kotlin `2.2.21` e STL `c++_shared`)
- **Data:** 2026-12-24
- **Status:** Aprovada na especificação da Etapa 02B (derivada da auto-revisão `REV-01` a `REV-06`)
- **Contexto:** O app possui `minSdkVersion = 24`, `targetSdkVersion = 36`, AGP `8.13.0` e módulo Wear OS em Kotlin `2.2.21` ([`relogio/build.gradle`](../../relogio/build.gradle)).
- **Decisão:**
  1. Carregar funções ADPF NDK (`AThermal_*` API 30/31+, `APerformanceHint_*` API 33+) dinamicamente via `dlopen("libandroid.so")` + `dlsym` com guarda `android_get_device_api_level()`, prevenindo `UnsatisfiedLinkError` em Android 7–12;
  2. Adotar **Kotlin `2.2.21`** no módulo `android/app` (paridade com `relogio/`) e **`ANDROID_STL=c++_shared`** consistente com AGDK `SwappyVk`;
  3. Validar alinhamento ELF **16 KB** em **todas** as bibliotecas `.so` empacotadas (próprias e transitivas) já na PoC 02B;
  4. Respeitar `WindowInsets` (*edge-to-edge* Android 15/16) no `SurfaceView` e manter espaço de picking desacoplado da matriz de *pre-rotation* Vulkan.

---

## ADR-011 — V0.1 Parte 2: Motor 2D Portátil, *Thread* de Desenho e PoC de Laboratório
- **Data:** 2026-12-25
- **Status:** Implementada e verificada no computador; validação em aparelho físico pendente
- **Contexto:** A Parte 2 aguardava autorização (`09-HANDOFF.md` §16). O responsável pediu para continuar exatamente do ponto em que o desenvolvimento foi interrompido; o agente tratou esse pedido como autorização **apenas** da Parte 2. Os demais itens não autorizados continuam valendo.
- **Decisão:**
  1. Motor em `native/vk_engine/{rhi,render2d,runtime}`, sem `jni.h` nem `android/*`: o mesmo código roda no aparelho e nos testes do computador (lavapipe + *Validation Layers* + `VK_EXT_headless_surface`). O JNI só cria a `VkSurfaceKHR` e repassa comandos;
  2. `volk` (`vulkan-sdk-1.3.275.0`) e VMA (`v3.2.1`) por `FetchContent` com SHA-256. GLM e `SwappyVk` ficam para quando forem usados;
  3. GLSL 4.60 compilado para SPIR-V pelo CMake (`glslc` + `spirv-opt`) e empacotado em `assets/shaders/`;
  4. Tubo por distância assinada (SDF) em **um** passe: os trechos são tangentes e se sobrepõem em meio pixel, sem fresta visível nas emendas;
  5. Uma *thread* de desenho por motor; `surfaceDestroyed` bloqueia até a superfície ser solta; falha em tempo de desenho é lida por sondagem de 1 Hz e fecha a PoC, sem nova tentativa (a política completa de `DEVICE_LOST` fica para parte posterior);
  6. A PoC abre em tela cheia sobre a WebView, só pelo botão do Laboratório. `rendererReady` continua `false` e a ABI continua `1` (apenas campos e métodos novos, como `pocAvailable`);
  7. Os ponteiros globais do `volk` não são exportados pela `.so` (`--exclude-libs,ALL`).
- **Consequências:** a `librefrigeracao_sim.so` de *release* passou de ~57 KB para ~222 KB; compilar os testes do computador agora exige `glslc`, `spirv-opt`, um driver Vulkan (lavapipe serve) e as *Validation Layers*.

---

## ADR-012 — Adiamento dos Benchmarks Físicos
- **Data:** 2026-12-25
- **Status:** Decidida pelo proprietário
- **Decisão:** A Etapa 02A e as medições de desempenho, térmica, memória e bateria no Galaxy S25 Ultra ficam adiadas, sem data.
- **Consequências:** Os critérios de aprovação da 02B não são dispensados: ela não pode ser declarada aprovada e a Etapa 03 (ADR-009) continua bloqueada até haver medições ou autorização expressa em contrário. Nenhuma meta de desempenho é considerada comprovada. Trabalho verificável no computador pode seguir, se autorizado.

---

## ADR-013 — Integração da `main` na PoC e CI de Validação
- **Data:** 2026-12-25
- **Status:** Implementada em branch de trabalho (PR 152); autorizada pelo proprietário
- **Contexto:** A `main` avançou 71 commits e ganhou o visualizador de projetos (`android/visualizador/`, Filament 1.81, `compileSdk 37`, Kotlin 2.4).
- **Decisão:**
  1. Um só Kotlin (**2.4.21**) para todo o projeto Android, exigido pelo Filament. **Substitui, no módulo `:app`, o item 2 da ADR-010** (Kotlin `2.2.21`); `relogio/` é um projeto separado e continua em `2.2.21`;
  2. `:app` compila com `compileSdk 37`; `targetSdk 36` e `minSdk 24` não mudam;
  3. O filtro `arm64-v8a` vale só para a compilação do motor (`externalNativeBuild`), como pede a ADR-006; o APK mantém as demais ABIs das bibliotecas de terceiros;
  4. Os **dois motores 3D** (Filament e `gfx::render3d` previsto em Vulkan) ficam **temporariamente**, por decisão do proprietário. A arquitetura de sete motores não muda;
  5. CI própria (`simulador.yml`), só de validação; o `apk.yml` não muda.
- **Consequências:** o APK de depuração passou de 52,4 MB (só `main`) para 54,3 MB. Quem mexer no Kotlin do `:app` usa a versão 2.4.

---

## ADR-014 — V0.1 Parte 3: Recuperação da GPU, Medidas sob Demanda e Ritmo Adaptativo
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`; autorizada pelo proprietário com condições ([plano](./planos/2026-12-25-v01-parte3.md)). **Não executada em aparelho**
- **Decisão:**
  1. **Atraso não é perda.** A espera pela GPU é feita em fatias de 100 ms; só 4 s seguidos sem resposta, ou `VK_ERROR_DEVICE_LOST`, contam como perda;
  2. **Uma recuperação por processo.** O motor destrói tudo, cria um contexto novo e continua com a mesma câmera e o mesmo tempo de animação. Na segunda perda, ou se recriar falhar, o app volta ao Canvas 2D. Falta de memória e janela perdida têm motivo próprio e não gastam a tentativa;
  3. **A interface não espera a GPU.** Abrir não bloqueia; soltar a superfície espera no máximo 250 ms; o motor termina numa *thread* própria, com a sua referência à janela. Só existe um motor por vez, porque os ponteiros do `volk` são globais;
  4. **Aviso em vez de consulta.** O estado chega ao Kotlin por `eventfd` no `Looper` principal. Um vigia de 6 s existe só ao abrir e ao recuperar;
  5. **Medidas separadas** (CPU, GPU, apresentação e fluidez), desligadas por padrão. A GPU é medida em 1 a cada 8 quadros, fora do *render pass*, sem espera nova;
  6. **Ritmo:** taxa da tela no uso normal; 60 FPS após 30 s sem interação; pressão térmica moderada, 60 FPS; severa ou pior, 30 FPS, com volta só após 10 s mais frio. O cálculo científico não depende da taxa;
  7. **Canvas suspenso** sob a PoC: nada desenhado nem agendado, com zoom, foco e tempo da animação preservados;
  8. A simulação da perda da GPU só é compilada na depuração, e a auditoria do APK reprova um *release* que a tenha.
- **Consequências:** a térmica usa o aviso do `PowerManager` (API 29+), não o ADPF por `dlsym`; `APerformanceHint` e `SwappyVk` continuam para partes seguintes. A segunda perda encerra a PoC mesmo que ocorra muito tempo depois da primeira; reabrir o app zera a conta. Os critérios numéricos da 02B separados por medida ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §6.1) ainda dependem do aceite do proprietário.

---

## ADR-015 — V0.2 Parte 1: a cena é montada em TypeScript a partir da BCCT; o nativo só desenha
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário ([plano](./planos/2026-12-25-v02-parte1.md)). **Não executada em aparelho**
- **Decisão:**
  1. A BCCT continua sendo a única fonte. O TypeScript monta a cena a partir do `CircuitDiagramState`, do `CircuitPathSampler` e dos mesmos planos, cores e velocidades do Canvas 2D; o C++ não calcula nada de refrigeração;
  2. Contrato binário versionado (`RSC1`), com limites de formas, rótulos e tamanho conferidos no decodificador. O arquivo `native/tests/dados/cena_referencia.bin` prende o contrato dos dois lados;
  3. Três formas: cápsula (tubos), caixa arredondada (peças) e glifo (texto por atlas SDF da fonte do app, gerado em desenvolvimento e versionado);
  4. O motor da V0.1 desenha a cena quando recebe uma; sem cena, é a PoC, sem mudança visual;
  5. O APK anuncia `simuladorVersao`; o botão do Laboratório só aparece com a versão igual, GPU compatível e sem Canvas 2D forçado.
- **Por que:** entrega o primeiro simulador em Vulkan sem esperar os cinco motores científicos e sem duplicar a lógica de refrigeração em C++.
- **Consequências:** a tela nativa mostra um retrato da montagem no momento em que abre; atualização com a tela aberta, toque em peça, MSDF e *compute* ficam para depois. Mudança no formato exige subir a versão nos três lados (`cenaVulkan.ts`, `cena.hpp`, `NativeVulkanBridge.kt`).

---

## ADR-016 — Navegação por gestos e enquadramento adaptativo na tela nativa
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, a pedido do proprietário ("a experiência atual está muito ruim"). **Não executada em aparelho**
- **Decisão:**
  1. **Reconhecimento de gestos em Kotlin puro** (`GestosCircuito`), no lugar de `GestureDetector` e `ScaleGestureDetector`: centroide e distância média dos dedos; um passo único de arrasto e zoom; a referência recomeça sempre que um dedo entra ou sai (sem saltos); folga de toque para um dedo; nada é alocado durante o gesto;
  2. **Câmera, inércia e animações no C++** (`camera2d.hpp`, `camera_motion.hpp`), desenhadas quadro a quadro pela *thread* de desenho, independentes da taxa de quadros;
  3. **Toque aplicado o mais tarde possível:** depois de obter a imagem da *swapchain*, antes de gravar o quadro. No Android, `requestUnbufferedDispatch`;
  4. **Área livre:** a interface mede o que título, botões e barras do sistema cobrem e informa o motor; o enquadramento usa só o resto. Em pé: título em cima, botões embaixo. Deitada: título à esquerda, botões à direita, circuito com a altura toda;
  5. **Limites:** zoom de 1× (enquadrado) a 16×; folga de 30 % de meia área livre além das bordas, contínua em qualquer zoom (o ponto sob os dedos não salta e o desenho não some).
- **Valores iniciais, a ajustar com o aparelho:** inércia com decaimento de 5/s; duplo toque 2,5× (volta ao enquadramento de 6× para cima); animações de 0,25 s.
- **Consequências:** o desenho (*shaders*, cena, formato `RSC1`) não mudou; o motor passa a desenhar sozinho enquanto há movimento, mesmo com a animação pausada, e descarta o movimento em segundo plano.

---

## ADR-017 — Arranjo próprio para a paisagem e equipamentos redesenhados (cena versão 2)
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, a partir da prévia aprovada pelo proprietário ("Aplicar com A"). **Não executada em aparelho**
- **Contexto:** com os gestos aprovados, o proprietário achou o circuito estreito em paisagem. Alargar tudo por igual foi recusado; ele pediu tubulação mais longa, peças maiores, um condensador diferente do evaporador e uma animação realista do compressor.
- **Decisão:**
  1. **Duas cenas da mesma montagem** (retrato e paisagem), enviadas juntas; o motor escolhe pelo formato da janela (mais larga que alta = paisagem) e, ao trocar, volta ao enquadramento. Na paisagem o trajeto é alargado (mundo 1,48 × 1,05), as peças da linha ficam 35 % maiores e os textos, 25 %. As posições da BCCT são só lidas (`arranjoCena.ts`);
  2. **Condensador** (opção A): gabinete metálico, venezianas, um ventilador grande com grade e ar quente; **evaporador:** forçador de teto com dois ventiladores, bandeja com gotejo e ar frio. Valem nas duas posições;
  3. **Compressor alternativo semi-hermético** em corte, com motor, virabrequim, dois pistões em oposição, válvulas, gás que muda de cor ao comprimir e óleo. Os demais tipos e construções (inclusive o alternativo hermético e o aberto) mantêm o desenho anterior;
  4. **Animação no *shader*** (`scene.vert`): a cinemática biela-manivela e as partículas saem de marcas por forma e do relógio; a cena continua estática na memória.
- **Consequências:** o formato continua `RSC1`, com novas marcas e **versão 2** (`VERSAO_CENA`, `kSceneVersion`, `SCENE_VERSION`). Um APK com a versão 1 (até o `versionCode` 26122507) não oferece o simulador Vulkan para uma interface nova e fica no Canvas 2D. O compressor acompanha a frequência até 2 Hz visíveis (didático, não é a rotação real).

---

## ADR-018 — V0.2 2A: a cena troca com a tela aberta, sem recriar o motor
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário ([plano](./planos/2026-12-25-v02-parte2a.md)). **Não executada em aparelho**
- **Decisão:**
  1. A interface continua montando a cena inteira a partir da BCCT (ADR-015) e a manda por `updateScene`; formato `RSC1` e versão 2 sem mudança;
  2. O motor troca **só as instâncias** (formas e letras) e as constantes da cena. Contexto, *swapchain*, *render pass*, *pipeline*, textura e câmera ficam. O *buffer* é reaproveitado quando a cena cabe nele;
  3. A troca é um comando na fila da *thread* de desenho, que espera os quadros em voo antes de escrever. Pedidos ainda não aplicados são substituídos pelo mais novo. A interface não espera a GPU;
  4. Câmera: com o mesmo mundo, nada muda. Com outro mundo, enquadrado continua enquadrado e aproximado mantém zoom e ponto no meio (`Camera2D::changeWorld`);
  5. Cena recusada ou sem memória deixa a anterior. GPU perdida durante a troca: a recuperação da V0.1 recomeça já com a cena nova;
  6. APK anterior rejeita `updateScene` e fica com a cena da abertura; o botão continua aparecendo.
- **Consequências:** é a base para a 2B e, se um dia retomado, para o Ao vivo. Até a 2B, com a tela nativa aberta só o tema do aparelho muda a cena pela mão do usuário. Se vierem trocas muito frequentes, avaliar um *buffer* por quadro em voo para não esperar a GPU.

---

## ADR-019 — V0.2 2B.1: modelo técnico em módulo próprio, com contrato em JSON
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário (só a 2B.1). Sem uso pelo app e sem teste em aparelho
- **Contexto:** o proprietário condicionou `src/core/simulador/` a não misturar o modelo técnico com as contas científicas. Essa pasta já consome saturação e diagnóstico (`estadoCircuito.ts`, `DiagnosticToCircuitMapper.ts`) e `src/core/` é a área da BCCT, onde outra frente trabalha.
- **Decisão:**
  1. Módulo independente `src/modelo-tecnico/`, que de fora só importa **tipos** de `src/core/simulador` (conferido por teste). Nenhum arquivo de `src/core/` ou `src/data/` mudou;
  2. Contrato em dados JSON com esquema (`modelo-tecnico.schema.json`, versão 1); o TypeScript é a primeira implementação, e C++ ou o 3D podem ler o mesmo;
  3. Estrutura (peças, portas, ligações) separada do estado (alerta, geada, fluxo, grandezas); movimento e desenho ficam fora;
  4. Grafo de portas, com ligações externas e passagens internas, para suportar ramais, distribuidor, coletor, equalização externa e retorno de óleo;
  5. Fidelidade (o que a representação afirma) separada da origem do dado (de onde veio o número). Detalhes em [`15`](./15-MODELO-TECNICO.md).
- **Relação com N0–N3 (ADR-003):**

  | ADR-003 | No modelo técnico |
  |---|---|
  | N0, ilustrativo | nível `ilustrativo` ou `cinematico` (geometria fiel, sem afirmar física) |
  | N1, medido / BCCT | **origem** `medido`, `tabela_bcct` ou `calculado_bcct`, não é nível |
  | N2, simulação 0D/1D | nível `fisico_simplificado`; `quantitativo_validado` só depois de conferido |
  | N3, CFD externo | sem representação na versão 1; entra como origem nova quando existir |

- **Consequências:** as regras de presença das peças existem no modelo e no `planoLinha` do Canvas; um teste exige que sejam iguais até o desenho passar a ler o modelo. Identificadores passam a ser compromisso: renomear sobe a versão.

---

## ADR-020 — V0.2 2B.2: cena versão 3, com o movimento em tabelas
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário (só a 2B.2). Sem APK e sem teste em aparelho
- **Contexto:** os cortes técnicos da 2B pedem formas, materiais, identificação e movimentos. Na versão 2 a cinemática do compressor ficava escrita no *shader*, o que obrigaria um APK a cada mecanismo novo.
- **Decisão:**
  1. Formato RSC1 versão 3, em uma só mudança: arco, quadrilátero, caixa girada, acabamentos, identificação por peça, áreas de interação e tabelas de movimento ([`16`](./16-CENA-VULKAN.md));
  2. Movimento como tabela em `src/mecanismos/`, com nível de fidelidade; o motor só interpola. Um mecanismo novo que caiba nos 8 canais chega pela atualização das telas, sem APK;
  3. Identificadores são os do modelo técnico (ADR-019) e as áreas são as caixas do Canvas, sem lista nova de peças ou estados;
  4. Materiais são só aparência; nada deles entra em cálculo.
- **Alternativa descartada:** manter contas de mecanismo no *shader* (rápida, mas cria uma segunda definição do movimento e exige APK a cada mudança).
- **Consequências:** exige APK novo (`APK_COM_SIMULADOR_VULKAN`, provisório em 186). O compressor do Canvas 2D ainda tem ciclo próprio (válvulas pela pressão); unificar na 2B.4. Valores entre quadros são interpolados: o desenho difere do anterior em até 7/255 nas bordas das peças móveis.

---

## ADR-021 — V0.2 2B.3: o motor acha a peça, a interface decide o que mostrar
- **Data:** 2026-12-25
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário (só a 2B.3). Sem APK e sem teste em aparelho
- **Contexto:** a cena 3 já traz áreas e identificadores; faltava o toque. O texto técnico existe no TypeScript (BCCT) e não pode ser duplicado no Kotlin nem no C++.
- **Decisão:**
  1. O Kotlin reconhece o toque; o C++ converte o ponto pela câmera e escolhe a menor área que o contém; o TypeScript monta cartão e inspeção ([`17`](./17-TOQUE-E-INSPECAO.md));
  2. Moldura acrescentada pelo motor sobre a cena recebida, com raio e borda em fração da janela;
  3. Inspeção é uma segunda cena (as formas da peça, ampliadas), aberta no mesmo motor; o enquadramento do circuito é guardado e devolvido;
  4. Cartão nativo, porque a WebView fica atrás da tela do simulador.
- **Alternativa descartada:** escolher a peça e escrever o cartão no Kotlin (criaria uma segunda cópia dos textos da BCCT e da geometria da câmera).
- **Consequências:** exige APK novo (o mesmo já exigido pela cena 3). Mudar só texto de cartão ou enquadramento da inspeção chega pela atualização das telas; mudar a moldura ou o cartão nativo exige APK.

---

## ADR-022 — Geometria única em CadQuery/OCCT; Blender só para aparência
- **Data:** 2026-12-25
- **Status:** Adotada na 2B.4-A3, a pedido do proprietário
- **Contexto:** o compressor precisa de corte técnico, imagens realistas e, no futuro, 2D e 3D no app, sem modelar três vezes. As primeiras tentativas foram feitas só no Blender.
- **Decisão:**
  1. Cada equipamento é um módulo em `modelagem/` que devolve sólidos OCCT com os identificadores do modelo técnico; movimento é pose, corte é vista;
  2. O Blender recebe malhas e um manifesto e não cria peça mecânica;
  3. As ferramentas ficam fora do app; no Android entraria só o resultado.
- **Alternativa descartada:** modelar no Blender (sem cotas verificáveis, cortes exatos nem interferência); levar o OCCT para o Android (não autorizado e desnecessário agora).
- **Consequências:** duas dependências de desenvolvimento (CadQuery e `bpy`), fora do `package.json`; limitações em [`20`](20-METODOLOGIA-GEOMETRICA.md) §7.

---

## ADR-023 — Tela em escala: um arranjo para os dois motores, imagens no circuito e compressor por ângulo
- **Data:** 2026-12-26
- **Status:** Implementada em `feat/simulador-vulkan`, autorizada pelo proprietário ("Aprovar e programar"). Sem APK e sem teste em aparelho
- **Contexto:** o proprietário recusou a vista em camadas e os arranjos sem escala; pediu equipamentos em escala, compressor funcionando no circuito desde a abertura e toque que só aproxima, com escolha entre Canvas 2D e Vulkan.
- **Decisão:**
  1. Posições em milímetros em `src/ui/simulador/escala/`, usadas pelos dois motores;
  2. Cena versão 4 com imagens de um atlas que vai no APK, citado por nome ([`16`](./16-CENA-VULKAN.md) §6);
  3. O compressor MTZ80 é calculado no motor pelo ângulo do virabrequim, e não por tabela: velocidade contínua, pausa e troca de cena sem salto. As contas são as do Canvas 2D, conferidas por amostras geradas pelo TypeScript;
  4. O toque move a câmera na mesma cena; não há segunda cena.
- **Alternativa descartada:** as tabelas de 128 quadros da ADR-020 (as partículas de gás e as válvulas exigiriam dezenas de tabelas) e mandar as imagens pela ponte (lento e pesado a cada abertura).
- **Consequências:** exige APK novo. Mudar a mecânica do MTZ80 ou as imagens também exige APK; arranjo, textos e cores chegam pela atualização das telas. Há duas versões da mesma conta (TypeScript e C++), presas pelo teste.
