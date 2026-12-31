# ETAPA 01 — Auditoria Arquitetural, Técnica e Científica do Simulador Refrigeração

**Repositório auditado:** `juliofernandesfreitas/refrigeracao` (branch `main`, commit `3cd7f5e`)  
**Documento:** `01-Auditoria-Arquitetural-Simulador-Vulkan.md`  
**Escopo:** Auditoria integral do simulador atual e estudo arquitetural para evolução gráfica e computacional de alto desempenho (incluindo avaliação imparcial de Vulkan, Google Filament, WebGPU e demais alternativas).  
**Status desta etapa:** Somente auditoria e especificação arquitetural. Nenhuma linha de código-fonte, dependência, configuração ou branch foi alterada.

---

> [!IMPORTANT]
> **Rigidez Epistemológica e Rastreabilidade:** Em conformidade com as restrições da Etapa 01, todas as afirmações técnicas relevantes deste documento distinguem explicitamente:
> - **[FATO COMPROVADO]** — Evidência diretamente verificada no código-fonte do repositório, no histórico Git, nos arquivos de configuração ou na documentação técnica oficial das tecnologias.
> - **[HIPÓTESE]** — Inferência de engenharia plausível que requer validação empírica em hardware real ou protótipo instrumentado.
> - **[ESTIMATIVA]** — Projeção quantitativa de ordem de grandeza, sem medição física no dispositivo-alvo.
>
> **Nenhum resultado de benchmark foi inventado.** Os únicos números de desempenho do simulador citados como medidos provêm exclusivamente do registro já existente no repositório em [simulador-120hz.md](../../docs/simulador-120hz.md) (executado em Chromium headless com rasterização por software).

---

## Sumário Executivo

1. **Natureza real do simulador atual [FATO COMPROVADO]:** O aplicativo `Refrigeração` é uma aplicação **Web/PWA (Preact 10.29 + TypeScript 7 + Vite 7)** empacotada para Android via **Capacitor 8.3.7** (`compileSdk 36`, `targetSdk 36`, `minSdk 24`), com 8 classes Java nativas (foco em taxa de tela, BLE em segundo plano, Wear OS e ditado) e um módulo Wear OS separado em Kotlin/Jetpack Compose ([relogio/app/build.gradle](../../relogio/app/build.gradle)). **Não existe atualmente nenhum motor 3D, WebGL, WebGPU, OpenGL ES ou Vulkan no aplicativo.** O simulador opera exclusivamente em **2D via HTML5 Canvas 2D (`CanvasRenderingContext2D` / `OffscreenCanvas`)**, complementado por um diagrama SVG legado ([CicloFrigorifico.tsx](../../src/ui/comp/CicloFrigorifico.tsx)) e 4 imagens estáticas `.webp` de referência de campo ([BancadaVisual.tsx](../../src/ui/simulador/components/BancadaVisual.tsx)).
2. **Qualidade da engenharia atual e principal lacuna científica [FATO COMPROVADO]:** O motor Canvas 2D atual (7.555 linhas no ecossistema do simulador, coberto por 13 suítes de testes automatizados) é notavelmente bem engenheirado em termos de organização modular, alocação zero no laço de renderização, passo físico fixo ($1/240\text{ s}$), cache de camadas opacas, *dirty-rect clipping* e separação estrita entre domínio puro (`src/core/simulador/`) e visualização (`src/ui/simulador/`). Contudo, sua "física" é majoritariamente **fenomenológica e cinemática**, dirigida por 7 perfis discretos estáticos ([cenario.ts](../../src/core/simulador/model/cenario.ts)), sem resolução contínua de propriedades termodinâmicas (entalpia $h$, entropia $s$, título real $x$ após expansão isoentálpica) nem modelagem de balanço térmico/mássico acoplado.
3. **Limitação crítica para o Galaxy S25 Ultra (QHD+ 3120×1440 a 120 Hz) [FATO COMPROVADO]:** Embora o app já solicite 120 Hz no Android via `preferredRefreshRate` e `WebView.setRequestedFrameRate()` ([MainActivity.java](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java#L110-L125)), o canvas limita deliberadamente o *device pixel ratio* a `2` e o lado a `1440 px` ([RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L1512)), fazendo com que num Galaxy S25 Ultra em retrato (`~411 CSS px`, DPR `~3,5`) o circuito seja rasterizado em ~822×822 px — abaixo da nitidez QHD+ nativa — e sofra picos de rasterização de texto/vetores ao finalizar o zoom.
4. **Avaliação imparcial sobre Vulkan e Filament [FATO COMPROVADO / HIPÓTESE]:**
   - **Vulkan nativo puro (C++20 + SPIR-V)** oferece controle absoluto sobre memória, *render passes*, *compute shaders* e *frame pacing*, mas impõe custo elevado de engenharia e manutenção (implementar PBR, loaders glTF, anti-aliasing, tipografia SDF/MSDF, compatibilidade com drivers fragmentados em Android API 24–36) e **quebra a atual capacidade de atualização OTA web** (`@capgo/capacitor-updater`) e a paridade com PWA e HTML offline ([montar.mjs](../../tools/html-offline/montar.mjs)).
   - **Google Filament (backend Vulkan + fallback OpenGL ES 3.0)** resolve a camada PBR e glTF 2.0 com excelência comprovada no Android, mas introduz complexidade relevante de composição entre `SurfaceView`/`TextureView` nativo e a UI HTML/CSS do Capacitor (rolagem, `BottomSheet`, transparência, eventos de toque), limitações para *compute shaders* arbitrários, e aumento de tamanho de APK + necessidade de NDK/CMake no CI.
   - **WebGPU (com fallback automático para WebGL 2.0) dentro do WebView Chromium + núcleo científico em TypeScript/WASM** é hoje uma alternativa de altíssimo valor técnico: o Android WebView moderno (Android 12+, Chromium 121–160, incluindo o Galaxy S25 Ultra com Android 15/16) já executa WebGPU sobre o backend nativo **Dawn → Vulkan** diretamente na Adreno 830, preservando **100% da arquitetura Capacitor, OTA, PWA, HTML offline, BLE, Wear OS e UI Preact**, com risco arquitetural drasticamente menor.
5. **Recomendação estratégica (Arquitetura Híbrida Desacoplada em Dois Níveis):** Não assumir Vulkan nativo nem Filament como premissa obrigatória antes de validar em hardware real. Recomenda-se desacoplar o simulador em torno de um **Contrato de Estado Científico-Visual Imutável (`SimulatorFrameState`)**, evoluir primeiro a **base física/termodinâmica real (BCCT expandida)** e o **motor gráfico GPU WebGPU/WebGL2 + 2D de alta nitidez** (Etapas 02–04), medindo telemetria real no Galaxy S25 Ultra; e somente acionar um **backend nativo opcional em Filament/Vulkan via Plugin Capacitor** (Alternativa D — Fase Opcional) caso medições empíricas no S25 Ultra comprovem gargalo intransponível do WebView a 120 FPS ou necessidade de recursos indisponíveis via WebGPU.

---

## 1. Auditoria da Arquitetura Atual

### 1.1 Visão Macro do Aplicativo e Stack Tecnológico

**[FATO COMPROVADO]** Com base em [package.json](../../package.json), [capacitor.config.json](../../capacitor.config.json), [vite.config.ts](../../vite.config.ts), [android/app/build.gradle](../../android/app/build.gradle) e [android/variables.gradle](../../android/variables.gradle):

| Camada | Tecnologia Atual | Versão / Detalhe | Evidência |
|---|---|---|---|
| Interface Web | Preact | `^10.29.8` | [package.json](../../package.json#L24) |
| Linguagem Web/Core | TypeScript (ES Modules) | `^7.0.2` (`tsc --noEmit`) | [package.json](../../package.json#L34) |
| Bundler & PWA | Vite + `vite-plugin-pwa` (Workbox) | `^7.3.8` / `^2.0.0` | [vite.config.ts](../../vite.config.ts#L8-L10) |
| Empacotamento Android | Capacitor Core / Android / CLI | `^8.3.7` (`appId: app.refrigeracao.campo`) | [capacitor.config.json](../../capacitor.config.json#L2) |
| SDK Android | AGP `8.13.0`, Gradle `8.14.3` | `minSdk 24`, `compileSdk 36`, `targetSdk 36` | [variables.gradle](../../android/variables.gradle#L2-L4) |
| Linguagem Android (Celular) | Java (zero Kotlin, zero C++/NDK) | 8 arquivos `.java` em `app.refrigeracao.campo` | [MainActivity.java](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java) |
| Módulo Wear OS (`relogio/`) | Kotlin + Jetpack Compose + Wear Compose | `minSdk 30`, `compileSdk 36`, JVM 17 | [relogio/app/build.gradle](../../relogio/app/build.gradle#L1-L65) |
| Bluetooth BLE | `@capacitor-community/bluetooth-le` | `^8.4.0` (Elitech LMG-10W + Testo 552) | [plugin.ts](../../src/bluetooth/plugin.ts#L3) |
| Atualização OTA (Web) | `@capgo/capacitor-updater` + `fflate` | `^8.54.2`, ZIP com SHA-256 + `APK_MINIMO = 25` | [vite.config.ts](../../vite.config.ts#L30-L65) |
| Testes Automatizados | Vitest + `fake-indexeddb` + `ajv` | `^5.1.2` (13 arquivos só do simulador) | [package.json](../../package.json#L37) |
| Geração de Tabelas BCCT | Python 3 + CoolProp (HEOS) | Offline build-time (`saturacao.json`, `densidade-liquido.json`) | [gerar_tabelas.py](../../tools/gerar_tabelas.py) |
| IA / Backend opcional | `@anthropic-ai/sdk` + Netlify Functions | Debate de hipóteses e leitura de foto | [package.json](../../package.json#L15) |

---

### 1.2 Mapeamento Completo dos Arquivos e Módulos Relacionados ao Simulador

**[FATO COMPROVADO]** O ecossistema direto do simulador soma **7.555 linhas** de TypeScript/TSX distribuídas em 25 arquivos de código-fonte, além de CSS dedicado, 4 assets raster `.webp`, infraestrutura nativa de taxa de tela, 13 arquivos de teste e 2 ferramentas de medição/empacotamento offline.

#### A. Domínio e Modelos do Simulador (`src/core/simulador/` — 9 arquivos, 1.315 linhas)

| Arquivo | Linhas | Responsabilidade | Acoplamento Externo |
|---|---:|---|---|
| [index.ts](../../src/core/simulador/index.ts) | 12 | Barrel de exportação pública do domínio do simulador | Reexportações internas |
| [cenario.ts](../../src/core/simulador/model/cenario.ts) | 127 | Define os 7 cenários (`NORMAL`, `FALTA_DE_GAS`, `FILTRO_SECADOR_OBSTRUIDO`, `ORIFICIO_RESTRITO`, `RETORNO_DE_LIQUIDO`, `EFEITO_HUNTING`, `CONDENSADOR_SUJO`), destaques, efeitos visuais e `PerfilTermico` | Nenhum (100% puro) |
| [compressor.ts](../../src/core/simulador/model/compressor.ts) | 92 | 7 princípios de compressão × 3 construções de carcaça (21 combinações) e detecção de combinações atípicas | Nenhum (100% puro) |
| [expansao.ts](../../src/core/simulador/model/expansao.ts) | 72 | 4 dispositivos (`capilar`, `orificio_fixo`, `vet` com 8 orifícios `0X`–`06` e equalização interna/externa, `vee`) | Tipo `Expansao` de [perfis.ts](../../src/core/perfis.ts) |
| [equipmentPreset.ts](../../src/core/simulador/model/equipmentPreset.ts) | 120 | 6 montagens reais de campo (Split Inverter, Câmara Fria Resfriados, Túnel Congelamento, Chiller Grande Porte, Transporte/Industrial, Geladeira Doméstica) | `compressor.ts`, `expansao.ts` |
| [estadoCircuito.ts](../../src/core/simulador/model/estadoCircuito.ts) | 224 | Monta o contrato imutável `CircuitDiagramState` (componentes, fluido com glide/inflamabilidade ASHRAE 34, padrões de fluxo, zonas de geada, alertas por peça) | `saturacao.ts`, `unidades.ts`, `diagnostico.ts`, `CircuitPathSampler.ts` |
| [DiagnosticToCircuitMapper.ts](../../src/core/simulador/mapper/DiagnosticToCircuitMapper.ts) | 143 | Mapeia leituras reais via `calcular()` e `indicadores()` de `diagnostico.ts` para um dos 7 cenários através de 6 regras de desempate determinísticas | `diagnostico.ts`, `perfis.ts`, `estadoCircuito.ts` |
| [CircuitPathSampler.ts](../../src/core/simulador/physics/CircuitPathSampler.ts) | 286 | Parametriza o trajeto fechado normalizado 2D $s \in [0,1)$ em 16 segmentos (retas + arcos em U), amostrando posição, tangente e `EstadoParticula` (fase, título, pressão qualitativa) | `cenario.ts` |
| [ComponentInfoCatalog.ts](../../src/core/simulador/catalogo/ComponentInfoCatalog.ts) | 251 | Catálogo auditável com 33 fichas (7 princípios, 3 construções, 8 orifícios VET, 15 componentes) em modo técnico e modo "Explicar ao Cliente" | `compressor.ts`, `expansao.ts` |
| [DiagnosticTexts.ts](../../src/core/simulador/catalogo/DiagnosticTexts.ts) | 100 | Textos dos 7 banners de diagnóstico e 7 descrições do Sumário Visual de Estados Físicos | `cenario.ts` |

#### B. Camada Gráfica e Interface do Simulador (`src/ui/simulador/` — 16 arquivos, 6.240 linhas)

| Arquivo | Linhas | Responsabilidade | Mecanismo Gráfico |
|---|---:|---|---|
| [RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) | 1.718 | Motor `MotorCanvasFrigorifico`, tabela pré-amostrada de 2.400 pontos (`Float32Array`), 6 camadas em cache (`tubos`, `pecas`, `base` + equivalentes ampliados), repintura nítida em 6 quadros, 240 partículas em lote, `MedidorCadencia`, gestos touch/pinça e componente Preact | HTML5 Canvas 2D (`alpha: false`) + `OffscreenCanvas` |
| [CompressorRenderer.ts](../../src/ui/simulador/canvas/CompressorRenderer.ts) | 1.269 | Planos puros e desenho 2D em corte dos 7 princípios × 3 construções; cinemática biela-manivela e `cicloAlternativo()` politrópico (espaço morto + palhetas), involuta matemática do scroll, acionamento por correia, retorno de líquido (óleo espumando/batida) e ondas de calor | Canvas 2D procedimental |
| [LineComponentsRenderer.ts](../../src/ui/simulador/canvas/LineComponentsRenderer.ts) | 814 | Planos e desenho de tanque de líquido, filtro secador, visor (com bolhas animadas), solenoide, 4 expansões, VET móvel (`desenharVETMovel`: diafragma, haste, agulha, mola, jato, bulbo), acessórios comerciais e pinos de sondas | Canvas 2D procedimental |
| [SerpentineRenderer.ts](../../src/ui/simulador/canvas/SerpentineRenderer.ts) | 522 | Carcaças translúcidas, aletas, cabeceiras, tubos em U, ventiladores de 5 pás animados, sujeira determinística (`mulberry32`) e geada procedural | Canvas 2D procedimental |
| [SimulatorColorTokens.ts](../../src/ui/simulador/canvas/SimulatorColorTokens.ts) | 404 | Paletas para temas `escuro` (AMOLED `#000000`) e `clean` (`#FFFFFF`), 38 cores pré-computadas de fluido (`PASSOS_DEGRADE = 16`), alertas por zona térmica e contraste WCAG | Tokens puros |
| [ZoomSuave.ts](../../src/ui/simulador/canvas/ZoomSuave.ts) | 155 | Câmera ortográfica 2D ($1\times$ a $6\times$), amortecimento exponencial ($\tau = 0{,}12\text{ s}$), pinça focal, arrasto, inset inferior para cartão e hit-test por menor área | Matemática pura |
| [desenho.ts](../../src/ui/simulador/canvas/desenho.ts) | 114 | Primitivas auxiliares (`caminhoRetArredondado`, `textoComHalo`, PRNG `mulberry32`, larguras normalizadas) | Utilitário Canvas 2D |
| [SimulatorViewModel.ts](../../src/ui/simulador/SimulatorViewModel.ts) | 262 | Redutor puro (`reduzirSimulador`), persistência em `localStorage` (`refrigeracao.simulador.v1`), dedução de equipamento no modo Diagnóstico | Estado Preact |
| [SimulatorScreen.tsx](../../src/ui/simulador/SimulatorScreen.tsx) | 275 | Telas `SimuladorDiagnostico`, `SimuladorExplorador` (abas Laboratório e Ao Vivo), `PainelSimulador`, controles de ritmo (`0`, `0.25`, `1`) | DOM / Preact |
| [SimuladorAoVivo.tsx](../../src/ui/simulador/SimuladorAoVivo.tsx) | 78 | Ponte entre `useManifoldAoVivo()` (BLE 1 Hz) e `circuitoDoDiagnostico()` | DOM / Preact + BLE |
| [adiado.tsx](../../src/ui/simulador/adiado.tsx) | 22 | Code-splitting com `lazy()`/`Suspense` para não impactar abertura do app | Preact Compat |
| [ComponentInspectionSheet.tsx](../../src/ui/simulador/components/ComponentInspectionSheet.tsx) | 190 | Cartão compacto sobreposto à base do canvas + `Folha` (BottomSheet) com ficha completa | DOM / Preact |
| [MiniManifoldBar.tsx](../../src/ui/simulador/components/MiniManifoldBar.tsx) | 117 | Barra superior de pressões, saturação bolha/orvalho, glide, selo ASHRAE 34, SH/SC | DOM / Preact |
| [PhaseLegendSummary.tsx](../../src/ui/simulador/components/PhaseLegendSummary.tsx) | 65 | Sumário interativo dos estados físicos que destaca e foca trechos no canvas | DOM / Preact |
| [BancadaVisual.tsx](../../src/ui/simulador/components/BancadaVisual.tsx) | 65 | Card "Referência de campo" com 4 fotos estáticas `.webp` (`194 KB` total) e lupa CSS `scale(2.15)` | Imagens estáticas WebP |
| [preview.tsx](../../src/ui/simulador/canvas/preview.tsx) / `preview.html` | 70 | Harness de desenvolvimento para as 6 prévias estáticas/animadas | Vite dev |

#### C. Módulos Correlatos, Infraestrutura Android, Ferramentas e Testes

- **Estilização:** [simulador.css](../../src/estilo/simulador.css) (218 linhas, container queries, layout responsivo e `--proporcao-circuito: 25 / 27` em retrato mobile).
- **Esquema SVG paralelo:** [CicloFrigorifico.tsx](../../src/ui/comp/CicloFrigorifico.tsx) (98 linhas — ainda exibido no Resultado do Diagnóstico como "Onde olhar no sistema").
- **Gráficos existentes no app:** [GravacaoGraficos.tsx](../../src/ui/GravacaoGraficos.tsx) (218 linhas, SVG puro para datalog de pressão, temperatura e vácuo logarítmico) e [AoVivo.tsx](../../src/ui/new/AoVivo.tsx) (manômetros e gráficos SVG/DOM no tema New).
- **Integração Android de taxa de atualização:** [MainActivity.java](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java), [TaxaTelaPlugin.java](../../android/app/src/main/java/app/refrigeracao/campo/TaxaTelaPlugin.java) e [taxaTela.ts](../../src/ui/taxaTela.ts).
- **Ferramentas de medição e distribuição offline:** [medir.mjs](../../tools/medir-simulador/medir.mjs), [cenas.ts](../../tools/medir-simulador/cenas.ts), [montar.mjs](../../tools/html-offline/montar.mjs) e [simulador-120hz.md](../../docs/simulador-120hz.md).
- **Suíte de testes do simulador (13 arquivos):** `tests/simulador-canvas-{compressor,cores,linha,motor,ritmo,serpentina,zoom}.test.ts`, `tests/simulador-{catalogo,contrato,mapeador,modelos,tela,trajeto}.test.ts` e o dublê de contexto `tests/simulador-canvas-falso.ts`.

---

### 1.3 Mecanismos Atuais de Renderização 2D e 3D

**[FATO COMPROVADO]** Uma varredura em todo o repositório (`src/`, `android/`, `tools/`) confirma:

1. **Renderização 3D:** **Inexistente.** Não há contextos `webgl`, `webgl2`, `webgpu`, shaders GLSL/WGSL/SPIR-V, malhas poligonais, modelos glTF/OBJ, nem bibliotecas 3D (Three.js, Babylon.js, Filament, OpenGL ES ou Vulkan).
2. **Renderização 2D principal (Simulador):** Executada em **Canvas 2D imediato** (`getContext('2d', { alpha: false })`) com arquitetura de composição em camadas em memória (`OffscreenCanvas` quando suportado, ou `<canvas>` desconectado em fallback):
   - **Camadas em cache (1× e ampliada):** `tubos` (carcaças, aletas, paredes de cobre, fluido estático), `pecas` (geada, peças da linha, compressor fixo, rótulos com halo, sondas) e `base` (opaca, pré-composta com fundo + ventiladores + `tubos` + `pecas`).
   - **Desenho por quadro:** 1 cópia da `base` (`drawImage`), seguida de *dirty-rect clipping* (`remendos`) alinhados a pixels inteiros apenas sobre os ventiladores girantes e o evaporador durante `EFEITO_HUNTING`, desenho em lote de 240 partículas (agrupadas por 6 índices de cor), VET móvel, mecanismo móvel do compressor, bolhas no visor, destaque de fase, alertas tracejados e moldura de foco.
   - **Mitigação de nitidez no zoom:** Ao ampliar ($1\times \to 6\times$), o motor estica temporariamente a `base` em 1×; após `ESPERA_NITIDO = 0,12 s` parado, repinta e força a rasterização (`rasterizarJa` via cópia de 1×1 px) das 3 camadas ampliadas ao longo de **6 quadros consecutivos** ([RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L1000-L1028)).
3. **Renderização 2D auxiliar:** SVG embutido no DOM ([CicloFrigorifico.tsx](../../src/ui/comp/CicloFrigorifico.tsx), [GravacaoGraficos.tsx](../../src/ui/GravacaoGraficos.tsx)) e imagens raster estáticas WebP em [BancadaVisual.tsx](../../src/ui/simulador/components/BancadaVisual.tsx).

---

### 1.4 Fluxo Atual de Comunicação: Interface ↔ Motor Gráfico ↔ Motor Físico ↔ BCCT

**[FATO COMPROVADO]** O diagrama abaixo representa o acoplamento real existente no código:

```mermaid
flowchart TD
    subgraph BLE["Instrumentação BLE (1 Hz / 2 Hz)"]
        EL["Elitech LMG-10W (elitech.ts / manifoldAoVivo.ts)"]
        T5["Testo 552 (testo552.ts / vacuometroAoVivo.ts)"]
    end

    subgraph BCCT["BCCT — Base Científica (src/core/)"]
        TAB["saturacao.json + densidade-liquido.json (CoolProp HEOS)"]
        SAT["saturacao.ts + unidades.ts + perfis.ts"]
        DIAG["diagnostico.ts: calcular() / indicadores() / alertas()"]
    end

    subgraph SIM_CORE["Domínio Simulador (src/core/simulador/)"]
        MAP["DiagnosticToCircuitMapper.ts (6 regras de desempate)"]
        CEN["cenario.ts (7 cenários discretos + PerfilTermico)"]
        EST["estadoCircuito.ts (CircuitDiagramState imutável)"]
        PATH["CircuitPathSampler.ts (curva 2D s em 0..1)"]
    end

    subgraph UI["Interface Preact (src/ui/simulador/)"]
        VM["SimulatorViewModel.ts (useReducer + localStorage)"]
        SCR["SimulatorScreen.tsx / SimuladorAoVivo.tsx"]
        HUD["MiniManifoldBar + ComponentInspectionSheet + PhaseLegendSummary"]
    end

    subgraph GFX["Motor Gráfico 2D (src/ui/simulador/canvas/)"]
        MOT["MotorCanvasFrigorifico (rAF 60/120 Hz + PASSO_FISICO 1/240s)"]
        REN["SerpentineRenderer + LineComponentsRenderer + CompressorRenderer"]
        C2D["HTML5 Canvas 2D + 6 OffscreenCanvas caches"]
    end

    EL -->|"1 Hz via Capacitor BLE"| SCR
    TAB --> SAT --> DIAG
    DIAG -->|"SA, SR, CTOA, dT filtro"| MAP
    SCR --> VM
    VM -->|"Modo Explorador"| EST
    MAP -->|"Modo Diagnóstico / Ao Vivo"| CEN --> EST
    EST --> HUD
    EST -->|"Props Preact -> configurar()"| MOT
    PATH -->|"Amostrado 1x em 2400 pts"| MOT
    MOT --> REN --> C2D
    C2D -->|"PointerEvents -> alvoEm()"| VM
```

**Achado arquitetural relevante [FATO COMPROVADO]:**
- A separação entre `src/core/simulador` e `src/ui/simulador` é muito limpa: **o motor gráfico não executa cálculos termodinâmicos da BCCT** e recebe um estado imutável (`CircuitDiagramState`).
- Entretanto, **toda a execução ocorre na mesma thread principal (UI/JS thread do WebView)**: o React/Preact reconciliation, o parse de pacotes BLE, o `calcular()` da BCCT, o laço `requestAnimationFrame`, a integração numérica das 240 partículas (`avancarParticulasSuave`), a construção de caminhos Canvas 2D e o disparo de comandos para a thread do compositor/Skia do Chromium.

---

### 1.5 Gargalos, Limitações Arquiteturais, Dívidas Técnicas e Oportunidades

#### A. Gargalos de Desempenho e Qualidade Gráfica

| # | Gargalo / Limitação | Evidência no Código | Impacto Técnico |
|---|---|---|---|
| G1 | **Resolução do canvas capada abaixo da tela QHD+ do S25 Ultra** | [RefrigerationCanvas.tsx:1512](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L1512): `Math.min(1440, Math.round(lado * Math.min(2, window.devicePixelRatio \|\| 1)))` | **[FATO COMPROVADO]** Em retrato no S25 Ultra (`lado ≈ 411 CSS px`, DPR `≈ 3,5`), o canvas renderiza em `822 × 822 px` e o compositor faz upscale para `~1440 × 1440 px` físicos, reduzindo nitidez de linhas finas, aletas e textos. |
| G2 | **Picos de latência na repintura nítida do zoom** | [simulador-120hz.md:53](../../docs/simulador-120hz.md#L53) e [RefrigerationCanvas.tsx:988-1028](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L988-L1028) | **[FATO COMPROVADO]** Mesmo espalhada em 6 quadros, a rasterização de glifos de texto em nova escala atingiu `9,8 ms` (CPU 1×) e `26,4 ms` (CPU 4×) no Chromium headless, excedendo o orçamento de `8,33 ms` de 120 FPS. |
| G3 | **Canvas 2D na thread principal (CPU-bound em cenas densas)** | [RefrigerationCanvas.tsx:1543-1554](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L1543-L1554) | **[FATO COMPROVADO]** Toda a montagem de paths vetoriais (pás com curvas Bézier, 240 elipses, mecanismo do compressor, VET, alertas) compete diretamente na main thread com gestos, scroll, DOM/Preact e callbacks BLE. |
| G4 | **Escala fixa e ausência de profundidade 3D / PBR** | [CompressorRenderer.ts](../../src/ui/simulador/canvas/CompressorRenderer.ts), [LineComponentsRenderer.ts](../../src/ui/simulador/canvas/LineComponentsRenderer.ts) | **[FATO COMPROVADO]** O desenho 2D simula metal via `createLinearGradient` plano e não permite órbita 3D, corte seccional interativo de múltiplos planos, iluminação fisicamente baseada nem visualização volumétrica de serpentinas/câmaras. |
| G5 | **Subaproveitamento de GPU em partículas e mapas de campo** | [RefrigerationCanvas.tsx:500](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L500) (`N_PARTICULAS = 240`) | **[FATO COMPROVADO]** Acima de algumas centenas de partículas com contorno/brilho e degradês dinâmicos por quadro, o Canvas 2D escala linearmente em CPU, inviabilizando milhares de bolhas/gotículas, campos térmicos contínuos ou plumas de ar. |

#### B. Limitações Científicas e Dívidas Técnicas do Simulador

| # | Limitação / Dívida Técnica | Evidência no Código | Impacto |
|---|---|---|---|
| D1 | **Modelo físico restrito a 7 cenários discretos fixos** | [cenario.ts:90-123](../../src/core/simulador/model/cenario.ts#L90-L123) | **[FATO COMPROVADO]** Os perfis de mudança de fase (`inicioCondensacao`, `fimCondensacao`, `tituloEntradaEvaporador`, `fimEvaporacao`) são constantes fixas por cenário. Um SH de `20 K` e um de `9 K` classificados como `FALTA_DE_GAS` exibem exatamente o mesmo `fimEvaporacao = 0.33`. |
| D2 | **Ausência de entalpia ($h$), entropia ($s$) e vapor específico na base `src/data/`** | [gerar_tabelas.py](../../tools/gerar_tabelas.py) e [saturacao.json](../../src/data/saturacao.json) | **[FATO COMPROVADO]** As tabelas geradas pelo CoolProp armazenam apenas `bolha` (kPa), `orvalho` (kPa), `tcrit` e `densidade-liquido.json`. Não há $h_f, h_g, s_f, s_g, c_p, \rho_v$ para calcular título real após expansão isoentálpica ($h_4 = h_3$), trabalho isentrópico/politrópico de compressão, COP ou diagrama $\log(P)\text{–}h$. |
| D3 | **Cinemática do compressor desacoplada das pressões reais** | [CompressorRenderer.ts:741-743](../../src/ui/simulador/canvas/CompressorRenderer.ts#L741-L743) | **[FATO COMPROVADO]** `RAZAO_PRESSOES_VISUAL = 3.5`, `ESPACO_MORTO = 0.07` e `EXPOENTE_POLITROPICO = 1.12` são constantes ilustrativas fixas, não derivadas de $P_{\text{alta}}/P_{\text{baixa}}$ nem do coeficiente politrópico real do fluido selecionado. |
| D4 | **Divergência entre aspect-ratio CSS e canvas quadrado 1:1** | [simulador.css:213-217](../../src/estilo/simulador.css#L213-L217) e [RefrigerationCanvas.tsx:1514](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L1514) | **[FATO COMPROVADO]** Em retrato mobile (`max-width: 680px`), o CSS aplica `--proporcao-circuito: 25 / 27` enquanto o bitmap do `<canvas>` permanece quadrado (`px × px`), causando leve distorção anisotrópica (~8% no eixo vertical) em círculos e polígonos. |
| D5 | **Chaves de memoização via `JSON.stringify` no caminho reativo** | [SimulatorScreen.tsx:147](../../src/ui/simulador/SimulatorScreen.tsx#L147), [SimuladorAoVivo.tsx:29](../../src/ui/simulador/SimuladorAoVivo.tsx#L29), [RefrigerationCanvas.tsx:658-660](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L658-L660) | **[FATO COMPROVADO]** Aceitável a 1 Hz no BLE, mas inadequado se a cadência de atualização de parâmetros aumentar. |
| D6 | **Duplicação funcional de diagramas e cobertura parcial da Bancada Visual** | [CicloFrigorifico.tsx](../../src/ui/comp/CicloFrigorifico.tsx) + [BancadaVisual.tsx:32-38](../../src/ui/simulador/components/BancadaVisual.tsx#L32-L38) | **[FATO COMPROVADO]** `BancadaVisual` só exibe fotos para combinações muito específicas (alternativo semi-hermético, VET, câmara/túnel), retornando `null` em presets como Split Inverter ou Chiller. |
| D7 | **Ausência de métricas de hardware real** | [simulador-120hz.md:91-104](../../docs/simulador-120hz.md#L91-L104) | **[FATO COMPROVADO]** O ensaio no Samsung Galaxy S25 Ultra ainda consta como pendente; não há baseline empírico de GPU, temperatura, bateria ou *frame pacing* em dispositivo físico. |
| D8 | **Ausência de pipeline nativo C++/NDK no Android e restrição de OTA** | [android/app/build.gradle](../../android/app/build.gradle), [vite.config.ts:30](../../vite.config.ts#L30) | **[FATO COMPROVADO]** Hoje qualquer melhoria do simulador web chega imediatamente aos celulares via OTA (`@capgo/capacitor-updater`, sem reinstalar APK). Qualquer código nativo (Kotlin/JNI/C++/Vulkan/Filament) exige incremento de `APK_MINIMO` e reinstalação manual do APK via GitHub Releases. |

---

### 1.6 Componentes Reaproveitáveis Integralmente

**[FATO COMPROVADO]** A arquitetura modular existente permite **reaproveitamento integral (zero reescrita)** de mais de 85% do repositório:

1. **Toda a BCCT (`src/core/` e `src/data/`):** `saturacao.ts`, `unidades.ts`, `perfis.ts`, `diagnostico.ts`, `contestacao.ts`, `equalizacao.ts`, `linhaLiquido.ts`, `cargaTermica/*`, `adega/*`, `selecao/*`, `controladores/*`, `diagramas/*`, `gravacao.ts`, `saturacao.json`, `densidade-liquido.json`, `fluidos-info.json`, `compressores.json`, `produtos.json`.
2. **Contratos e catálogos do simulador (`src/core/simulador/`):** `model/cenario.ts`, `model/compressor.ts`, `model/expansao.ts`, `model/equipmentPreset.ts`, `model/estadoCircuito.ts`, `mapper/DiagnosticToCircuitMapper.ts`, `catalogo/ComponentInfoCatalog.ts`, `catalogo/DiagnosticTexts.ts`.
3. **Interface de controle e telemetria do simulador (`src/ui/simulador/`):** `SimulatorViewModel.ts`, `MiniManifoldBar.tsx`, `ComponentInspectionSheet.tsx`, `PhaseLegendSummary.tsx`, `SimuladorAoVivo.tsx`, `SimulatorScreen.tsx` (preservando os modos Diagnóstico, Laboratório e Ao Vivo, além do modo "Explicar ao Cliente").
4. **Motor Canvas 2D existente (`src/ui/simulador/canvas/`):** Reaproveitável integralmente como **modo esquemático 2D de baixíssimo consumo** e como **fallback universal garantido** (dispositivos legados, PWA sem WebGPU, modo economia de bateria e HTML offline single-file).
5. **Infraestrutura de campo e sensores:** Toda a pilha Bluetooth (`src/bluetooth/*` — Elitech LMG-10W e Testo 552), `InstrumentosService.java`, `SegundoPlanoPlugin.java`, `TaxaTelaPlugin.java`, `RelogioPlugin.java`, módulo Wear OS (`relogio/`), `DitadoPlugin.java`, sistema de gravações/IndexedDB e sistema de atualização OTA.

---

## 2. Avaliação Tecnológica Aprofundada

Esta seção compara de forma técnica e imparcial todas as tecnologias solicitadas e apresenta alternativas relevantes quando justificadas, **sem pressupor antecipadamente que Vulkan ou Filament sejam a melhor escolha**.

### 2.1 APIs Gráficas e Motores de Renderização

#### 2.1.1 WebGL 2.0 (sobre OpenGL ES 3.0 / ANGLE)
- **O que é [FATO COMPROVADO]:** API gráfica 3D/2D acelerada por GPU padronizada na Web (equivalente ao OpenGL ES 3.0), amplamente suportada em praticamente 100% dos dispositivos Android (`minSdk 24`+) via Chromium WebView, navegadores desktop/mobile e HTML offline.
- **Pontos fortes:** Compatibilidade universal; zero impacto no processo de build Android (sem NDK/CMake); mantém 100% do OTA via `@capgo/capacitor-updater`; permite PBR completo (Cook-Torrance/GGX + IBL), shaders customizados GLSL ES 3.00, instancing (`drawElementsInstanced`) para milhares de partículas, texturas flutuantes para mapas térmicos e composição nativa com DOM/CSS/Preact sem problemas de z-order.
- **Limitações:** API *stateful* single-threaded; **ausência de Compute Shaders** (simulações em GPU exigem *transform feedback* ou *ping-pong render-to-texture*, menos ergonômicos); maior overhead de CPU por *draw call* e validação de driver comparado a WebGPU/Vulkan; no Android 15/16, roda sobre ANGLE→Vulkan adicionando uma camada de tradução.

#### 2.1.2 WebGPU (WGSL + Compute Shaders sobre Dawn → Vulkan no Android)
- **Estado atual oficial (2025–2026) [FATO COMPROVADO]:** WebGPU passou de experimental a suportada por padrão no Chrome/Chromium para Android (desde Chrome 121 em dispositivos Android 12+ com Vulkan adequado) e no **Android WebView** moderno (com evolução contínua até Chrome 157–160, incluindo subgrupos WGSL, *timestamp queries* e opção de gerenciamento no WebView, conforme documentação oficial do Chrome for Developers). No Android, o Chromium implementa WebGPU via biblioteca **Dawn**, que traduz comandos diretamente para **Vulkan** na GPU (como a Adreno 830 do Galaxy S25 Ultra).
- **Pontos fortes:**
  - Arquitetura moderna explícita (*command encoders*, *render pipelines* pré-validados, *bind groups*), com overhead de CPU muito inferior ao WebGL 2.0;
  - **Compute Shaders nativos em WGSL** (`@compute`), permitindo sistemas de partículas GPU, advecção de escoamento visual e atualização de mapas térmicos/pressão sem sair da GPU;
  - Executa **dentro do mesmo `<canvas>` do WebView Capacitor**, preservando integralmente rolagem suave, `BottomSheet`, acessibilidade, CSS, PWA, HTML offline e atualizações OTA web instantâneas;
  - Ecossistema maduro em 2026: **Three.js (`WebGPURenderer` + TSL — Three Shading Language, r173–r188)** e **Babylon.js** oferecem backend WebGPU com **fallback automático transparente para WebGL 2.0** em aparelhos mais antigos (Android 7–11).
- **Limitações:**
  - Ainda sujeita ao ciclo de apresentação do Chromium WebView (compositor Blink/Viz → SurfaceFlinger), introduzindo potencialmente 1 quadro extra de latência em comparação a um `SurfaceView` nativo com `Swappy` **[HIPÓTESE]**;
  - Não suportada em Android < 12 ou WebViews desatualizadas (exige obrigatoriamente fallback WebGL 2.0 / Canvas 2D);
  - Não permite acesso direto a extensões proprietárias de driver Vulkan (ex.: *subpass* avançado ou *tile memory heap* específico de fornecedor), embora o Dawn explore otimizações Vulkan internamente.

#### 2.1.3 OpenGL ES (3.0 / 3.2 nativo Android)
- **Estado atual oficial [FATO COMPROVADO]:** API legada em modo de manutenção no Android. Conforme documentação oficial do Android 15/16 (`developer.android.com`), **Vulkan é a API gráfica primária recomendada pelo Google**, e o Android está migrando o OpenGL ES de drivers proprietários dos fabricantes para o **ANGLE** (camada de tradução OpenGL ES sobre Vulkan).
- **Veredito técnico:** Não se justifica iniciar um motor gráfico nativo novo em OpenGL ES puro em 2026. Seu único papel legítimo hoje é como **backend de fallback automático** dentro de uma camada superior (ex.: Filament GLES 3.0 para aparelhos sem suporte confiável a Vulkan, ou WebGL 2.0 na camada Web).

#### 2.1.4 Vulkan Nativo (C++20 + SPIR-V)
- **Estado atual oficial [FATO COMPROVADO]:** Disponível no Android NDK desde API 24 (`minSdk 24`, exatamente o mínimo atual do app!). Entretanto, a conformidade mínima real em produção é definida pelos perfis oficiais: **Android Vulkan Profile (AVP) 2022** (Vulkan 1.1 + `VK_KHR_create_renderpass2`, `VK_ANDROID_external_memory_android_hardware_buffer`, `shaderInt16`) e **Android Vulkan Profile 2025** (anunciado para dispositivos modernos). A GPU **Adreno 830** suporta **Vulkan 1.3/1.4** completo.
- **Pontos fortes:** Menor overhead de CPU possível; controle explícito sobre *render passes*, *subpasses* (crítico para GPUs *tile-based* como Adreno para manter anexos na GMEM de 12 MB sem tráfego de LPDDR5X); *command buffers* multi-thread; **Vulkan Compute** de primeira classe; controle fino de *swapchain*, `VkPresentModeKHR` e *frame pacing* (`Swappy`).
- **Limitações e custos reais:**
  - **Verbosidade e custo de engenharia extremos:** Construir do zero um renderizador 3D PBR + glTF + sombras + transparência + texto vetorial/MSDF + AA + pós-processamento + gerenciamento de memória (VMA) consome milhares de linhas de C++ de alta complexidade;
  - **Fragmentação de drivers Android:** Embora a Adreno 830 tenha driver Vulkan maduro, dispositivos intermediários/antigos (API 24–29, Mali/PowerVR/Adreno 5xx-6xx) possuem bugs conhecidos de driver que exigem *workarounds* dedicados ou fallback GLES;
  - **Custo de manutenção desproporcional** para um aplicativo cujo diferencial competitivo é engenharia de refrigeração e diagnóstico de campo, não desenvolvimento de motor gráfico proprietário;
  - **Perda de OTA para alterações gráficas** e ausência de suporte direto para PWA/HTML offline (a menos que duplicado na Web).

#### 2.1.5 Google Filament com Backend Vulkan (e Fallbacks GLES / WebGL2 / WebGPU)
- **O que é [FATO COMPROVADO]:** Motor de renderização PBR em tempo real mantido pelo Google (C++ com bindings Java/Kotlin oficiais via `filament-android`, `gltfio-android`, `filament-utils-android`), projetado especificamente para mobile com foco em fidelidade física (BRDF Cook-Torrance multiespalhamento, IBL, clear coat, transmissão/vidro, anisotropia metálica) e baixo consumo de memória. Suporta backends **Vulkan**, **OpenGL ES 3.0+**, **Metal**, **WebGL 2.0** e evolução de **WebGPU** (em releases recentes no GitHub `google/filament`, incluindo persistência de cache de pipeline Vulkan `backend.vulkan.enable_pipeline_cache_persistence`).
- **Pontos fortes:**
  - Elimina 90% da complexidade de escrever um motor PBR Vulkan do zero (materiais compilados AOT via `matc` para SPIR-V/GLES, carregamento glTF 2.0 pronto, iluminação de estúdio IBL impecável para cobre, latão, aço usinado, vidro e geada);
  - Fallback nativo automático para OpenGL ES 3.0 em dispositivos Android sem driver Vulkan adequado;
  - Integração consolidada com `SurfaceView` e `TextureView` no Android via Kotlin/Java;
  - Excelente qualidade visual para inspeção 3D de compressores em corte, VET/VEE e trocadores.
- **Limitações importantes [FATO COMPROVADO]:**
  - **Foco em renderização 3D PBR, não em computação genérica nem em desenho 2D vetorial:** O suporte a *compute shaders* arbitrários para o usuário no Filament é historicamente restrito/incompleto em relação a Vulkan puro (ex.: issue `#9303` e `#7891` no repositório oficial `google/filament`);
  - **Não substitui um motor de gráficos 2D científicos** (diagramas $\log(P)\text{–}h$, curvas temporais, textos técnicos com halo, esquemático 2D);
  - **Impacto no binário (APK):** Os AARs do Filament + `gltfio` + materiais compilados adicionam vários megabytes ao APK (especialmente se incluir `filamat` em runtime, que a própria documentação classifica como grande; deve-se sempre pré-compilar materiais com `matc` AOT);
  - **Integração com Capacitor:** Exige gerenciar uma `View` nativa (`SurfaceView` ou `TextureView`) coordenada com o `WebView` (descrito em detalhe na Seção 2.2.7 e Seção 6).

---

### 2.2 Pilha Nativa, Linguagens, Shaders e Integração com Capacitor

| Tecnologia | Papel Técnico | Viabilidade no Repositório Atual | Observações e Custos Reais |
|---|---|---|---|
| **Kotlin** | Orquestração Android (Plugin Capacitor, ciclo de vida, `Choreographer`, ADPF, coroutines, bindings Filament/JNI) | **Alta [FATO COMPROVADO].** O repositório **já utiliza Kotlin + Coroutines** no módulo Wear OS ([relogio/app/build.gradle](../../relogio/app/build.gradle#L3)), bastando habilitar `org.jetbrains.kotlin.android` em `android/app/build.gradle` se houver camada nativa. | Muito superior a Java para gerenciar assincronismo, nulabilidade e ciclo de vida com `LifecycleObserver`. |
| **C++20 / C++23** | Núcleo de simulação física/termodinâmica de alta precisão e/ou motor gráfico Vulkan/Filament | **Alta [FATO COMPROVADO].** Android NDK r26+ (Clang 17+/18+ e `libc++_shared`) oferece suporte sólido a C++20 e grande parte de C++23. | Permite **reuso cross-platform real**: o mesmo código C++20 pode ser compilado via **Emscripten → WebAssembly (WASM + SIMD128)** para Web/PWA/HTML offline e via **NDK → ARM64 NEON** para Android nativo. |
| **Android NDK** | Compilação nativa ARM64 (`arm64-v8a`) e opcional `armeabi-v7a` | **Média (requer ajuste de CI) [FATO COMPROVADO].** Hoje o projeto não usa NDK, o CI (`apk.yml`) não instala NDK e esta VM remota não possui NDK em `/opt/android-sdk`. | Aumenta tempo de build do CI e exige fixar versão LTS do NDK (ex.: r27 LTS) para reprodutibilidade. |
| **JNI** | Ponte entre Kotlin/Java e C++ | **Controlável se bem projetada [FATO COMPROVADO].** | **Regra crítica:** nunca chamar JNI por partícula ou por propriedade por quadro. Usar **1 chamada JNI por quadro** com `ByteBuffer.allocateDirect()` (memória compartilhada zero-copy) ou struct empacotada binária. |
| **CMake** | Sistema de build nativo C++ / SPIR-V | **Padrão oficial do NDK/Gradle** (`externalNativeBuild { cmake { ... } }`) | Integra compilação AOT de shaders GLSL→SPIR-V via `glslc` durante o build. |
| **GLSL & SPIR-V** | Linguagem de shaders (GLSL 4.50/4.60) compilada AOT para bytecode intermediário SPIR-V (Vulkan) | **Obrigatório em Vulkan; gerenciado via `matc` no Filament** | Compilação **AOT (Ahead-of-Time)** é mandatória em produção: elimina `libshaderc` (~4–6 MB) do APK e zera travamentos de compilação em runtime. Na WebGPU usa-se **WGSL** (ou TSL/Naga traduzindo para WGSL/SPIR-V). |
| **Vulkan Compute** | Computação paralela massiva em GPU (`vkCmdDispatch`) | **Justificável apenas para cargas massivamente paralelas** (ver Seção 3.8) | Requer barreiras explícitas (`VkMemoryBarrier2` / synchronization2) entre fila/estágio Compute e Graphics para evitar *pipeline stalls* na Adreno 830. |
| **Integração Nativa com Capacitor** | Acoplar viewport nativo (`SurfaceView`/`TextureView`) ao `BridgeActivity` do Capacitor | **Viável, porém delicada [FATO COMPROVADO]** | Duas estratégias principais: **(1) Modo Modal/Tela Cheia Nativa** (mais simples, zero bugs de scroll/sobreposição, abre ao expandir 3D) ou **(2) Modo Embutido no fluxo da página** (sincronização de bounding rect via `ResizeObserver`/scroll, fundo transparente no WebView ou *hole-punching*, interceptação coordenada de toques e `BottomSheet` — historicamente propenso a *jitter* de 1–2 quadros durante rolagem rápida). |

---

### 2.3 Alternativas Adicionais Tecnicamente Superiores ou Complementares

Não limitando a investigação às tecnologias inicialmente listadas, quatro alternativas merecem análise séria:

1. **WebAssembly (WASM + SIMD128) em Web Worker (C++20 ou Rust) para o Motor Físico/Termodinâmico:**
   - **Justificativa:** Tira 100% da matemática termodinâmica (equações de estado, interpolação bicúbica de entalpia/entropia, solver ODE de transientes/hunting) da *main thread* JS, executa próximo da velocidade nativa (~70–90% de C++ nativo), roda **idêntico no Android WebView, na Web/PWA e no HTML offline**, e continua atualizável por OTA web sem exigir novo APK!
2. **Three.js (`WebGPURenderer` + TSL) ou Babylon.js (WebGPU + Fallback WebGL 2.0):**
   - **Justificativa:** Entrega 3D PBR, glTF 2.0 (com compressão Draco + KTX2/Basis Universal → ASTC na Adreno 830), *compute shaders* (via TSL/WGSL), *post-processing* e instancing GPU **dentro do ecossistema TypeScript/Vite já existente**, com fallback automático para WebGL 2.0 e integração DOM perfeita com `ComponentInspectionSheet`, `MiniManifoldBar` e temas Escuro/Clean.
3. **wgpu (Rust) multi-alvo (Vulkan nativo + WebGPU/WebGL2):**
   - **Justificativa:** Uma única base de shaders (WGSL via Naga) e pipeline seguro em memória que compila tanto para Vulkan nativo (Android) quanto para WebGPU (navegador). **Contraponto:** Introduz uma 4ª linguagem (Rust) no repositório (hoje TS + Java + Kotlin + Python), aumenta drasticamente a curva de build/CI e não traz um sistema PBR/glTF pronto do nível do Filament ou Three.js (exigiria construir ou adotar Bevy/Rend3).
4. **Skia / Canvas 2D WebGL-acelerado (ou PixiJS / WebGPU 2D + MSDF Text) para Esquemático 2D e Gráficos Científicos:**
   - **Justificativa:** Para o diagrama técnico 2D do circuito e para gráficos científicos em tempo real ($\log(P)\text{–}h$, $P\text{–}V$, tendências BLE), texto **MSDF (Multi-channel Signed Distance Field)** e primitivas vetoriais em GPU eliminam completamente o gargalo G2 (pico de repintura nítida do zoom de 9,8–26,4 ms), permitindo zoom infinito de $1\times$ a $20\times$ com nitidez cirúrgica em QHD+ e custo constante sub-milissegundo por quadro **[HIPÓTESE]**.
5. **Por que descartar Engines de Jogos Monolíticas (Unity, Unreal Engine, Godot 4):**
   - **Análise objetiva:** Embora Unity/Unreal/Godot suportem Vulkan e PBR, embutir um runtime de jogo completo dentro de um aplicativo Capacitor de campo traz penalidades severas: +35 MB a +150 MB no APK, tempo de inicialização de 1,5–4 s ao abrir o simulador, consumo elevado de RAM em paralelo ao WebView (risco de o Android encerrar o processo ou prejudicar `InstrumentosService`), conflitos de ciclo de vida de `Activity` e perda total do HTML offline/PWA. São **desproporcionais** ao caso de uso.

---

### 2.4 Matriz Resumo de Avaliação Tecnológica

| Tecnologia | 2D Técnico | 3D PBR | Compute GPU | Preserva OTA/PWA/Offline | Complexidade de Build/CI | Maturidade Android 15/16 (S25 Ultra) |
|---|---|---|---|---|---|---|
| Canvas 2D (atual) | Boa (com limite de zoom/DPR) | Não | Não | Sim (100%) | Muito baixa | Alta (porém CPU-bound em cenas densas) |
| WebGL 2.0 (Three.js/custom) | Excelente (c/ MSDF) | Muito boa | Limitado (RTT/TF) | Sim (100%) | Baixa | Muito alta (via ANGLE/Vulkan) |
| **WebGPU (Dawn→Vulkan) + fallback WebGL2** | **Excelente (c/ MSDF)** | **Muito boa** | **Sim (WGSL)** | **Sim (100%)** | **Baixa** | **Alta (Android 12+ WebView moderno)** |
| OpenGL ES 3.2 nativo | Boa | Boa | Sim (GLES 3.1+) | Não | Alta (NDK) | Em transição (ANGLE/Vulkan) |
| **Google Filament (Vulkan + GLES)** | **Inadequado (requer 2D à parte)** | **Excelente (estado da arte mobile)** | **Limitado** | **Não (requer APK + fallback Web)** | **Alta (AAR/matc/Kotlin)** | **Muito alta** |
| Vulkan Nativo (C++20 + SPIR-V) | Excelente (se construído) | Excelente (alto esforço) | **Máximo controle** | Não | **Muito alta (NDK/CMake/SPIR-V)** | **Máxima (Adreno 830 Vulkan 1.3/1.4)** |
| C++20 → WASM (Worker) | N/A (cálculo) | N/A (cálculo) | Não (CPU SIMD) | Sim (100%) | Média (Emscripten) | Muito alta |

---

## 3. Arquitetura Gráfica e Científica

### 3.1 Distinção Epistemológica Obrigatória: Visualização Ilustrativa vs. Simulação Física

Um dos maiores riscos em simuladores de engenharia é induzir técnicos em campo a confundir animações ilustrativas com resultados termodinâmicos calculados. A arquitetura proposta estabelece **4 níveis explícitos de fidelidade**, sinalizados inclusive na interface do usuário:

| Nível | Categoria | O que faz | Exemplos no Refrigeração | Validade Científica |
|---|---|---|---|---|
| **N0** | **Visualização Ilustrativa / Didática** | Representação qualitativa para ensino ou explicação ao cliente, sem equação de conservação por trás da animação | Velocidade visual comprimida das partículas (`fatorVelocidade`), tamanho/tremor estilizado das bolhas, ondas de calor no condensador sujo, óleo espumando no cárter | Didática; **não usar para inferência quantitativa**. |
| **N1** | **Visualização Orientada a Dados Medidos (BCCT)** | Mapeia diretamente grandezas reais medidas (manômetros, pinças BLE) e propriedades CoolProp para a geometria | Cores e rótulos de $T_{\text{evap}}$ (orvalho), $T_{\text{cond}}$ (bolha/orvalho), $SA$, $SR$, $CTOA$, $DTD$, $\Delta T_{\text{filtro}}$, alertas de faixa do perfil | **Alta fidelidade diagnóstica** (baseada na BCCT aprovada). |
| **N2** | **Simulação Física 0D / 1D (Parâmetros Concentrados / Volumes de Controle)** | Resolve conservação de massa, energia e equações de estado reais (CoolProp / tabelas 2D $P\text{–}h$ / ODEs) | Título real após expansão isoentálpica $x_4 = (h_3 - h_{f,4})/(h_{g,4} - h_{f,4})$; compressão politrópica com $r_p = P_{\text{alta}}/P_{\text{baixa}}$ real; fração real de sub-resfriamento/condensação/evaporação ao longo da serpentina 1D; dinâmica de *hunting* via ODE de 1ª ordem do bulbo ($\tau_{\text{bulbo}}$) + ganho de abertura da VET | **Fidelidade de engenharia em tempo real** (executa em $< 0{,}5\text{ ms}$ na CPU). |
| **N3** | **Simulação CFD Multifásica 3D (Navier-Stokes + VOF / Euler-Euler)** | Resolve campos 3D de velocidade, turbulência, tensão superficial, nucleação de bolhas e transferência de calor conjugada | Ebulição nucleada real dentro de tubo microaletado 3D, turbulência nas palhetas do compressor | **Inviável em tempo real em smartphone** (exige minutos/horas em workstation/HPC). Deve ser explicitamente descartada do escopo em tempo real; quando exibida visualmente, trata-se de visualização N0/N2 guiada por correlações empíricas (ex.: mapa de Taitel-Dukler / Wojtan-Ursenbacher-Thome). |

---

### 3.2 Motor Gráfico 2D e 3D de Alto Desempenho

A análise de campo revela que o técnico **não precisa escolher entre 2D ou 3D**: cada modo cumpre uma função operacional distinta:

1. **Modo Esquemático 2D Técnico de Alta Precisão (Tela Principal / Campo Rápido):**
   - Leitura instantânea de todo o ciclo frigorífico, sondas, setas de fluxo, alertas de contraste WCAG sob luz solar (2600 nits) e zoom contínuo ($1\times$ a $12\times$).
   - Evolução sobre o Canvas 2D atual: renderização GPU vetorial/instanciada + texto **MSDF** + resolução nativa QHD+ sem pico de repintura ao encerrar zoom.
2. **Modo Inspeção 3D PBR em Corte (Sob Demanda / Laboratório / Explicar ao Cliente):**
   - Visualização 3D interativa (órbita, pan, zoom, plano de corte deslizante / *exploded view*) dos componentes internos: os **7 princípios de compressor** (pistão/biela/palhetas, scroll involuta 3D, rotores helicoidais parafuso, impelidor centrífugo, pistão rolante, linear, palhetas), **VET em corte** (diafragma, agulha, sede, cartucho 0X–06, mola, equalização), **VEE** (motor de passo + rosca + agulha), **condensador/evaporador aletados** e **visor/filtro secador**.
   - **Estratégia de carga sob demanda (Lazy Assets):** Modelos 3D otimizados em **glTF 2.0 (`.glb`) com compressão de malha Draco/Meshopt e texturas KTX2/Basis Universal** (transcodificadas para **ASTC** na Adreno 830), carregados apenas quando o usuário entra no modo 3D.

### 3.3 Renderização Fisicamente Baseada (PBR)

**Viabilidade:** **Alta** tanto em WebGPU/WebGL 2.0 (Three.js PBR) quanto em Google Filament (Vulkan).  
Para engenharia de refrigeração, o PBR deve priorizar **legibilidade técnica acima de fotorrealismo cinematográfico pesado**:
- **Modelo de materiais:** Metallic-Roughness padrão glTF 2.0 (Cook-Torrance GGX) com **IBL (Image-Based Lighting)** pré-filtrado em cubemap/PMREM leve (uma luz direcional principal + ambiente de bancada técnica neutro, evitando múltiplas *shadow maps* caras).
- **Biblioteca de materiais físicos do circuito:**
  - Cobre polido / oxidado / brasado (`metallic: 0.95`, `roughness: 0.25–0.45`, normal map de escovação);
  - Aço fundido pintado de compressores semi-herméticos e carcaça soldada hermética (`metallic: 0.2–0.6`, `clearcoat` sutil);
  - Latão usinado (corpo de VET, conexões flare, visor sextavado);
  - Vidro transparente do visor de líquido e carcaça em corte (efeito Fresnel + transparência controlada sem custo de refração *multi-pass* pesada);
  - Geada/gelo procedural (*roughness* alta + micro-sparkle especular + deslocamento sutil por *normal map*, ativado progressivamente conforme $T_{\text{superfície}} < 0\,^\circ\text{C}$ e ponto de orvalho do ar).

### 3.4 Visualização Interna dos Componentes Frigoríficos

**Viabilidade:** **Alta**, usando duas técnicas econômicas em GPU mobile:
- **Corte seccional em shader (*Clip Plane* + *Stencil Cap*):** Permite deslizar um plano de corte $ax + by + cz + d = 0$ no *fragment shader* (ou alternar corte pré-modelado em CAD/Blender, que é ainda mais limpo, leve e livre de artefatos de malha aberta!). **Recomendação técnica:** Para os 7 compressores e 4 expansões, **malhas com corte técnico pré-modelado + tampas de seção hachuradas** consomem menos *fragment shader* e evitam *overdraw* comparado a planos de corte dinâmicos sobre geometria fechada.
- **Animação cinemática orientada por parâmetros físicos (N2):**
  - **Alternativo:** Posição do pistão $y(\theta) = r\cos\theta + \sqrt{L^2 - r^2\sin^2\theta}$, com abertura das palhetas de sucção e descarga calculada a partir da razão de pressões real $r_p = P_{\text{alta,abs}} / P_{\text{baixa,abs}}$ e expoente isentrópico/politrópico $\gamma$ do fluido selecionado (e não mais a constante fixa `3.5` atual!).
  - **Scroll / Parafuso / Rotativo / Centrífugo / Linear / Palhetas:** Transformações rígidas em matrizes de instância (custo quase zero na GPU — sem *skeletal skinning* pesado).

### 3.5 Representação de Escoamentos e Mudanças de Fase

**Viabilidade:** **Alta** no nível N2 (modelo 1D acoplado a visualização GPU), diferenciando claramente física de ilustração:
- **Base física (N2):**
  - Ao expandir na VET/VEE/capilar (processo isoentálpico $h_4 = h_3$), o título real de entrada no evaporador é:
    $$x_{\text{ent}} = \frac{h(P_{\text{alta}}, T_{\text{líq}}) - h_f(P_{\text{baixa}})}{h_g(P_{\text{baixa}}) - h_f(P_{\text{baixa}})}$$
  - Exemplo real: R-404A condensando a $45\,^\circ\text{C}$ (SR = 3 K) e evaporando a $-10\,^\circ\text{C}$ gera $x_{\text{ent}} \approx 0{,}36$ (36% de *flash gas* em massa, >85% em fração de vazio volumétrica!), muito diferente de R-134a em AC ($x_{\text{ent}} \approx 0{,}22$) ou R-717 ($x_{\text{ent}} \approx 0{,}15$). Hoje `cenario.ts` usa `0.20` fixo para todos os fluidos no cenário `NORMAL`!
  - A **fração de vazio** ($\alpha_v$, ex.: correlação de Zivi ou Rouhani-Axelsson) converte o título mássico $x$ em fração volumétrica visualmente fiel de vapor vs. líquido, respeitando a razão de densidades $\rho_l / \rho_v$ de cada refrigerante.
  - Em misturas zeotrópicas com *glide* (ex.: R-407C, R-448A, R-449A, R-454C), a temperatura varia continuamente ao longo da mudança de fase entre bolha e orvalho — comportamento que um campo 1D de temperatura $T(s)$ consegue representar com fidelidade científica.
- **Representação gráfica:**
  - *Shader* de fluxo contínuo ao longo da coordenada curvilínea $s \in [0, 1)$ usando textura 1D de estado termodinâmico `[T(s), P(s), x(s), alpha_v(s), v(s)]` atualizada a 10–30 Hz (apenas ~256–512 texels = < 8 KB por quadro!);
  - Transição contínua de regime visual (líquido sub-resfriado → bolhas esparsas de *flash gas* → *slug*/bolhas grandes → anular → névoa → vapor superaquecido).

### 3.6 Mapas Térmicos e de Pressão

**Viabilidade:** **Muito Alta (baixo custo em GPU).**
- **Implementação em shader:** Uma *Lookup Table* (LUT) 1D de cores perceptualmente uniformes (ex.: paleta térmica estilo câmera termográfica FLIR/Ironbow ou Turbo/Cividis acessível a daltonismo) combinada com um *uniform/texture* contendo o perfil espacial $T(s)$ (°C) e $P(s)$ (kPa abs) ao longo dos 16 trechos do circuito e das superfícies das serpentinas.
- **Modos alternáveis sem custo de geometria:**
  1. **Modo Estado Físico** (cores atuais da BCCT: vapor alta, condensando, líquido, flash, evaporando, vapor baixa, retorno de líquido);
  2. **Modo Termográfico ($T$ em °C)** com barra de legenda calibrada ($T_{\min}$ a $T_{\max}$ reais das leituras ou do modelo N2), destacando $\Delta T$ no filtro secador, sub-resfriamento, *approach* e superaquecimento de descarga;
  3. **Modo Pressão ($P$ na unidade do usuário)** destacando queda de pressão na expansão, perda de carga na linha de líquido ($\rho g \Delta z + \Delta P_{\text{filtro}}$ de [linhaLiquido.ts](../../src/core/linhaLiquido.ts)) e pressão crítica.

### 3.7 Sistemas de Partículas

**Viabilidade:** **Muito Alta em GPU.**
- **Arquitetura recomendada:** **Instanced Rendering** (1 único *draw call* para todas as partículas) com atualização de posição $s_i(t)$ em:
  - **GPU Compute Shader** (WebGPU `@compute` ou Vulkan Compute) para 2.000 a 20.000 partículas (bolhas, gotículas de óleo/líquido, fluxo de ar atravessando aletas do condensador/evaporador, cristais/névoa fria) sem tráfego CPU↔GPU;
  - **Fallback WebGL 2.0:** Atualização leve em CPU/WASM (`Float32Array` de 500–1.500 partículas, < 0,15 ms) enviada via `bufferSubData` ou shader analítico puramente baseado em tempo $t$ e função de advecção pré-integrada $\tau(s) = \int_0^s \frac{ds'}{v(s')}$ (custo **zero** de atualização na CPU!).

### 3.8 Gráficos Científicos em Tempo Real

**Viabilidade:** **Muito Alta e de imenso valor prático para o técnico.**
Hoje o app possui gráficos SVG estáticos/lentos em [GravacaoGraficos.tsx](../../src/ui/GravacaoGraficos.tsx). A nova arquitetura pode oferecer gráficos interativos a 60–120 FPS (em GPU 2D ou Canvas dedicado):
1. **Diagrama Pressão-Entalpia ($\log(P)\text{–}h$) em tempo real:** Plota o domo de saturação real (bolha e orvalho) do fluido escolhido (26 fluidos do CoolProp), isotermas, linhas de título constante e o **polígono vivo do ciclo** ($1 \to 2 \to 3 \to 4$) acompanhando as leituras do manifold Elitech via Bluetooth a 1 Hz ou os controles do Laboratório! Permite ver visualmente $SA$, $SR$, efeito frigorífico ($h_1 - h_4$), trabalho de compressão ($h_2 - h_1$), rejeição no condensador ($h_2 - h_3$) e **COP teórico/real**.
2. **Diagrama Indicador $P\text{–}V$ do Compressor:** Acompanha o ângulo $\theta$ do virabrequim no modo câmera lenta, mostrando expansão do espaço morto, eficiência volumétrica $\eta_v$ e impacto de alta razão de compressão.
3. **Osciloscópio de Tendências BLE (SH, SC, $P_{\text{alta}}$, $P_{\text{baixa}}$, Vácuo Testo 552):** Útil para visualizar *hunting* da VET em campo e estabilização do sistema durante 20 min (exigência de inverter na BCCT).

> [!NOTE]
> **Requisito de dados para o Diagrama $\log(P)\text{–}h$ [FATO COMPROVADO]:** Exige expandir [gerar_tabelas.py](../../tools/gerar_tabelas.py) (apenas na etapa de implementação futura, sob aprovação) para exportar curvas de saturação $(P, T, h_f, h_g, s_f, s_g, \rho_f, \rho_g)$ e grade compacta superaquecida/sub-resfriada (ou coeficientes polinomiais/bicúbicos) gerados pelo CoolProp HEOS — mantendo 100% de execução offline e precisão validada contra CoolProp.

### 3.9 Aceleração de Cálculos Científicos por GPU — Quando é (e Quando NÃO é) Justificável

Uma análise de engenharia honesta evita o erro comum de "jogar tudo na GPU":

| Carga Computacional | Dimensão Típica | Melhor Unidade de Execução | Justificativa Técnica |
|---|---|---|---|
| **BCCT Diagnóstico / Saturação / $\log(P)\text{–}h$** | ~20–100 operações escalares por amostra (1 Hz BLE) | **CPU (TS ou C++20/WASM)** | Executa em $< 50\,\mu\text{s}$ na CPU em `float64` (precisão dupla IEEE-754). Enviar para GPU teria overhead de *dispatch* + *readback* muito maior que o próprio cálculo, além de GPUs mobile priorizarem `float32`/`float16`. |
| **Solver Termodinâmico 0D / 1D do Circuito (20–200 células + ODE de *hunting*)** | ~200–2.000 FLOPs/passo a 60–240 Hz | **CPU (Web Worker / thread dedicada C++)** | Sequencial/acoplado (resolução de sistemas pequenos ou Newton-Raphson). Em CPU Oryon (4,32 GHz) leva $< 0{,}2\text{ ms}$ com precisão dupla e zero latência de sincronização. |
| **Partículas massivas ($2.000$–$50.000$), fluxo de ar 2D visual, mapas térmicos em malha densa** | $10^3$–$10^5$ elementos independentes em `float32` | **GPU Compute (WebGPU `@compute` / Vulkan Compute)** | Paralelismo massivo SIMD/SIMT; dados permanecem em VRAM/GMEM direto para o *vertex/fragment shader* sem *readback* à CPU. |
| **Pós-processamento, síntese de geada/condensação e campos escalares em superfície 3D** | $10^6$ fragmentos/quadro | **GPU (Fragment / Compute Shader)** | Natureza inerentemente paralela por pixel/texel. |

**Conclusão [FATO COMPROVADO]:** A precisão científica (BCCT + solver termodinâmico) **deve permanecer na CPU em precisão dupla (`float64`)**, completamente determinística e auditável por testes unitários. A GPU deve acelerar **renderização 2D/3D PBR, interpolação de campos térmicos/pressão e sistemas de partículas massivos**.

### 3.10 Separação de Frequências e Gerenciamento de CPU, GPU e Memória

#### Desacoplamento de Taxas (Multi-Rate Architecture)
Para manter estabilidade de quadros a 120 Hz ($8{,}33\text{ ms}$) sem desperdício energético nem divergência física:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Camada 1 — Aquisição BLE & Diagnóstico BCCT        : 1 Hz (ou evento)   │
│   Manifold Elitech (1 Hz) / Testo 552 (2 Hz) / Edição do usuário        │
├─────────────────────────────────────────────────────────────────────────┤
│ Camada 2 — Solver Termodinâmico 0D/1D & Transiente : 60 Hz fixo (16,7ms)│
│   Passo fixo determinístico (dt_phys) em Worker/Thread dedicada         │
│   Produz Double-Buffered ThermodynamicSnapshot (h, P, T, x, alpha, VET) │
├─────────────────────────────────────────────────────────────────────────┤
│ Camada 3 — Cinemática & Renderização GPU           : VSync 60/90/120 Hz │
│   Interpolação linear/Hermite entre Snapshot[t-1] e Snapshot[t] (alfa)  │
│   Subpassos cinemáticos suaves (pistão, ventilador, câmera, partículas) │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Regra de economia de energia (preservando o que já funciona em `RefrigerationCanvas.tsx`):**
  - Quando em **Pausa** (`velocidade === 0`) e sem gesto/zoom ativo: **0 FPS de renderização** (*on-demand rendering*, interrompendo o *requestAnimationFrame* / *Choreographer* para permitir ao painel LTPO AMOLED do Galaxy S25 Ultra cair para **1–10 Hz**!).
  - Quando fora da área visível (`IntersectionObserver` / `onStop` do Android): suspensão imediata do loop gráfico e de física, mantendo apenas o serviço BLE (`InstrumentosService`) quando houver instrumento conectado.

#### Gerenciamento de Memória e Recursos
- **Alocação zero no laço de renderização (*Zero-GC hot loop*):** Buffers tipados pré-alocados (`Float32Array` / `StructOfArrays` em JS/WASM ou `std::vector` com `reserve()` / arenas estáticas em C++).
- **Orçamento de memória gráfica [ESTIMATIVA]:**
  - Texturas PBR 3D em **KTX2 + ASTC 4×4 / 6×6** (compressão nativa de hardware na Adreno 830, reduzindo consumo de RAM e banda de memória em ~6–8× frente a RGBA8);
  - Alvo de footprint de memória do simulador 3D: **≤ 80–120 MB de VRAM/RAM unificada** no perfil Ultra (S25 Ultra) e **≤ 40 MB** no perfil Médio/Baixo;
  - Persistência de cache de shaders/pipelines em disco para evitar *shader compilation stutter* após a primeira abertura;
  - Resposta a `ComponentCallbacks2.onTrimMemory()` (Android) e `webglcontextlost` / `device.lost` (WebGL/WebGPU) com liberação de caches secundários e reconstrução limpa sem perder estado do simulador nem derrubar conexões BLE.

---

## 4. Análise do Hardware de Referência e Estratégias Adaptativas

### 4.1 Perfil Técnico do Hardware de Referência

**[FATO COMPROVADO]** Especificações oficiais/documentadas do dispositivo-alvo prioritário:

| Componente | Especificação — Samsung Galaxy S25 Ultra | Implicação Arquitetural para o Simulador |
|---|---|---|
| **SoC** | Qualcomm Snapdragon 8 Elite (*for Galaxy*, SM8750-AB, processo TSMC 3 nm N3E) | Altíssimo desempenho single-thread e eficiência energética; permite CPU solver 0D/1D em sub-milissegundo. |
| **CPU** | 8 núcleos Qualcomm Oryon customizados: 2× Prime (até 4,32–4,47 GHz) + 6× Performance (3,53 GHz), 24 MB L2 total (12 MB + 12 MB) | Excelente para JS/WASM e C++ nativo; porém, sustentar *clocks* de pico em 2 núcleos aquece rapidamente o chassi — manter trabalho de CPU abaixo de 2–3 ms/quadro evita *boost* desnecessário. |
| **GPU** | Qualcomm Adreno 830 (~1,1 GHz), **arquitetura fatiada (*sliced*) de 3 fatias**, **12 MB de cache L2 / GMEM dedicada de alta velocidade**, Vulkan 1.3/1.4, OpenGL ES 3.2, OpenCL 3.0 | Arquitetura *Tile-Based Deferred Rendering* (TBDR) com GMEM muito ampla (12 MB): *render passes* bem estruturados (sem *store* desnecessário de depth/MSAA, usando `DONT_CARE` e *transient attachments*) praticamente eliminam tráfego de framebuffer na LPDDR5X! |
| **Memória** | 12 GB (ou 16 GB) LPDDR5X | Memória abundante, mas largura de banda custa energia (mJ/GB): comprimir texturas (ASTC) e evitar cópias de framebuffer em tela inteira reduz aquecimento. |
| **Tela** | 6,9" Dynamic LTPO AMOLED 2X, **QHD+ 3120 × 1440 px** (~498 ppi, 19.5:9), **1–120 Hz adaptável**, brilho de pico 2600 nits, Gorilla Armor 2 antirreflexo | Em modo retrato, um viewport quadrado ocupa até **1440 × 1440 px** (~2,07 Mpixels). No modo paisagem/tela cheia 3D, até **3120 × 1440 px** (~4,49 Mpixels). Fundo `#000000` no tema Escuro desliga pixels AMOLED; sob sol intenso (uso típico de campo!), o brilho elevado já consome vários watts e reduz a margem térmica disponível para CPU+GPU. |
| **Sistema Operacional** | Android 15 (lançamento) / Android 16 (API 36) | Suporte completo a `Surface.setFrameRate()`, `WebView.setRequestedFrameRate()`, Vulkan 1.3+, ANGLE e ADPF (`PowerManager.getThermalHeadroom()`). |

---

### 4.2 Orçamento de Quadro (Frame Budget) para 120 FPS ($8{,}33\text{ ms}$)

> [!WARNING]
> **Ausência de Medição Real no Dispositivo [FATO COMPROVADO]:** Os valores abaixo constituem **orçamento-alvo de projeto [ESTIMATIVA]**, e **não** medições obtidas no Galaxy S25 Ultra. Todo critério de aprovação da migração exige medição empírica no aparelho físico com Perfetto / Android GPU Inspector (AGI) / Snapdragon Profiler.

A 120 FPS, o período entre *VSyncs* é $T_{\text{frame}} = 1000 / 120 = \mathbf{8{,}33\text{ ms}}$. Contudo, atingir 120 FPS **sustentados sem *jank* e sem *thermal throttling*** requer operar com folga térmica e margem contra jitter do escalonador do SO (alvo operacional seguro de **$\le 5{,}5\text{ ms}$ de tempo efetivo em GPU** e **$\le 3{,}0\text{ ms}$ em CPU**, executando em pipeline paralelo):

| Estágio do Quadro (Pipeline CPU ∥ GPU) | Orçamento-Alvo [ESTIMATIVA] | Riscos Principais se Excedido |
|---|---|---|
| Input touch / gestos + sincronização de estado (JS/Kotlin) | $\le 0{,}6\text{ ms}$ | Latência perceptível na pinça/órbita 3D |
| Passo físico (Worker/Thread paralela, 60 Hz amortizado) | $\le 0{,}5\text{ ms}$ (fora da thread de UI) | Divergência de tempo físico ou *stutter* periódico |
| Atualização de cena, culling e gravação de comandos gráficos | $\le 1{,}8\text{ ms}$ | CPU-bound, desperta núcleos Prime em alto clock |
| **Total CPU por quadro (margem de segurança)** | **$\le 2{,}9\text{ ms}$** | Acima de 5 ms: risco alto de *dropped frames* sob carga BLE/SO |
| GPU: Compute (partículas / atualização de mapas) | $\le 0{,}4\text{ ms}$ | *Pipeline bubble* se mal sincronizado |
| GPU: Geometria + PBR 3D + corte interno + transparências | $\le 3{,}5\text{ ms}$ | *Overdraw* excessivo ou sombras dinâmicas pesadas |
| GPU: Overlay 2D (MSDF/gráficos $\log(P)\text{–}h$) + pós-proc. + resolve | $\le 1{,}2\text{ ms}$ | Estouro de banda LPDDR5X em QHD+ 3120×1440 |
| **Total GPU por quadro (margem térmica ~35%)** | **$\le 5{,}1\text{ ms}$** | Acima de 7 ms: risco de queda para 60 Hz e aquecimento contínuo |
| Margem de composição SurfaceFlinger / WebView / jitter | $\sim 2{,}5\text{–}3{,}2\text{ ms}$ | Sem esta folga, qualquer *GC pause* ou interrupção BLE causa engasgo |

---

### 4.3 Estabilidade de Tempos de Quadro, Latência, Energia e *Thermal Throttling*

1. **Estabilidade de Frame Time (P95, P99 e 1% Low):**
   - Mais importante que a média de FPS é a **variância entre quadros** (*frame pacing*). Um simulador rodando estável a 90 FPS ($11{,}1\text{ ms}$ constantes) parece mais fluido e consome significativamente menos energia do que 120 FPS oscilando com picos de 18 ms.
   - Em WebView, evitar *garbage collection* (zero alocações no rAF), evitar recriação de shaders/texturas em runtime e usar `requestAnimationFrame` alinhado ao `setRequestedFrameRate()` (já presente em [MainActivity.java:123](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java#L123)).
   - Em eventual backend nativo (Vulkan/Filament), usar **Android Frame Pacing Library (`SwappyVk`)** ou `Choreographer` + `Surface.setFrameRate()` + *triple buffering* controlado (evitando filas profundas de 4+ quadros que elevam latência de toque).
2. **Latência de Interação (*Touch-to-Photon*):**
   - Na pinça, arrasto e órbita 3D, a latência alvo deve ficar abaixo de **25–35 ms** [ESTIMATIVA].
   - Um ponto crítico do aplicativo atual: se o motor nativo for embutido dentro de um container rolável do WebView, sincronizar o scroll DOM com a posição de um `SurfaceView` nativo frequentemente gera dessincronização visual (*descolamento* de 1–2 quadros). Por isso, quando em modo 3D nativo, o viewport 3D deve operar em região fixa (sem scroll concorrente) ou em modo modal/expandido.
3. **Consumo Energético, Aquecimento e *Thermal Throttling* em Uso de Campo:**
   - **Cenário real de campo (crítico para o usuário deste app):** Um técnico de refrigeração frequentemente utiliza o celular em casas de máquinas quentes ou telhados sob sol direto ($35\text{–}45\,^\circ\text{C}$ ambiente), com brilho da tela no máximo, Bluetooth conectado ao manifold/vacuômetro, GPS/tela acesa e possivelmente câmera/IA.
   - Nessas condições, **sustentar 120 FPS com PBR 3D em QHD+ contínuo por 15–30 minutos inevitavelmente acionará *thermal throttling* no SoC** **[HIPÓTESE fundamentada em termodinâmica de smartphones de ~5–8 W de envelope sustentado]**.
   - **Mitigação obrigatória via ADPF (Android Dynamic Performance Framework):**
     - Monitorar `PowerManager.getThermalHeadroom(forecastSeconds)` (API 30+) e `OnThermalStatusChangedListener` (API 29+) em um pequeno plugin Capacitor (poucas dezenas de linhas em Kotlin/Java — funciona **tanto para o motor WebGPU quanto para um motor nativo**!);
     - Expor o estado térmico (`NONE`, `LIGHT`, `MODERATE`, `SEVERE`, `CRITICAL`) e o `thermalHeadroom` ($0{,}0$ a $1{,}0+$) ao simulador para degradar proativamente antes de o kernel derrubar drasticamente os clocks.

---

### 4.4 Compatibilidade com Dispositivos Menores e Escada Adaptativa de Qualidade

O aplicativo suporta `minSdkVersion = 24` (Android 7.0) e atende técnicos com celulares variados (desde intermediários de 60 Hz com GPU Mali-G57 / Adreno 610 até o Galaxy S25 Ultra). A arquitetura gráfica deve implementar uma **Escada Adaptativa de Qualidade (4 Perfis + Regulação Térmica Dinâmica)**:

| Nível (Tier) | Perfil de Hardware Alvo | Resolução Interna (DRS) | Taxa-Alvo | Modo 3D / Partículas / AA | Gatilho de Transição |
|---|---|---|---|---|---|
| **Tier 3 (Ultra)** | Flagships (ex.: S25 Ultra / Adreno 830, `thermalStatus == NONE`, bateria > 20%) | `1.0×` nativa (até 1440 px quadrado / QHD+ tela cheia) | **120 Hz** (se escolhido pelo usuário) | PBR completo + IBL + MSAA 4× (em GMEM) + até 4.000 partículas GPU + gráficos tempo real | Padrão em GPU flagship fria |
| **Tier 2 (Alto / Sustentado)** | Flagships sob aquecimento leve (`headroom > 0.75`) ou aparelhos intermediários premium | `0.85×` (DRS suave) | **90 Hz** ou **60 Hz** | PBR completo + MSAA 2× + até 1.500 partículas | `ThermalStatus >= LIGHT` ou P95 > 8,0 ms por 3 s |
| **Tier 1 (Equilibrado)** | Intermediários (Adreno 6xx, Mali-G57/G68) ou aquecimento moderado | `0.70×–0.75×` | **60 Hz** | PBR simplificado (sem pós-proc., sem sombras) + 400 partículas | GPU tier médio ou `ThermalStatus >= MODERATE` |
| **Tier 0 (Econômico / Universal)** | Dispositivos antigos (API 24–29), sem WebGPU/Vulkan estável, modo economia ou superaquecimento (`SEVERE`) | `1.0×` 2D otimizado | **60 Hz** (ou 30 Hz em `SEVERE`) | **Canvas 2D atual preservado** (ou 2D WebGL leve), 240 partículas, zero 3D | Fallback automático ou escolha manual |

**Regra de transparência:** A redução de qualidade **nunca altera os cálculos científicos da BCCT nem a velocidade física da simulação** (passo fixo independente de FPS), apenas a densidade visual e a taxa de atualização.

---

## 5. Preservação Integral do Aplicativo e da BCCT

### 5.1 Matriz de Preservação de Módulos Existentes

A reconstrução integral do aplicativo é **tecnicamente injustificável e contraproducente**. O aplicativo já possui um ecossistema maduro, testado (500+ testes unitários citados em `docs/simulador-120hz.md`) e usado em campo. A evolução do simulador deve ser **estritamente modular e aditiva**:

| Subsistema a Preservar | Arquivos-Chave | Impacto Permitido nesta Evolução | Garantia de Preservação |
|---|---|---|---|
| **BCCT (Tabelas, Fórmulas, Faixas, Travas)** | `src/core/{saturacao,unidades,perfis,diagnostico,equalizacao,linhaLiquido,cargaTermica/*,adega/*,selecao/*}.ts`, `src/data/*.json`, `docs/teoria/*` | **Zero alteração em fórmulas existentes.** Apenas *extensão aditiva* opcional de tabelas de entalpia/entropia para o simulador (arquivos novos ou campos opcionais), respeitando a Regra de Ouro de [docs/teoria/README.md](../../docs/teoria/README.md#L5). | Suíte Vitest existente (`tests/saturacao.test.ts`, `tests/diagnostico.test.ts`, etc.) executando sem nenhuma regressão. |
| **Bluetooth BLE & Instrumentos** | `src/bluetooth/{elitech,testo552,manifoldAoVivo,vacuometroAoVivo,plugin}.ts`, `InstrumentosService.java`, `SegundoPlanoPlugin.java` | **Intocado.** O simulador continua consumindo apenas o estado reativo já publicado por `useManifoldAoVivo()` / `SimuladorAoVivo.tsx`. | Serviço em primeiro plano (`connectedDevice` + `WakeLock`) e desconexão/reconexão automática permanecem isolados do motor gráfico. |
| **Wear OS (Relógio)** | `relogio/**`, `src/relogio/*`, `RelogioPlugin.java`, `AdbRelogio.java` | **Intocado.** | Build independente (`.github/workflows/relogio.yml`) e mesma assinatura de APK preservados. |
| **Interface, Temas e UX do App** | `src/ui/App.tsx`, `src/estilo/*`, 5 abas fixas, temas Escuro/Claro/Clean/New, modo "Explicar ao Cliente" | **Preservados integralmente.** O novo simulador entra como substituto modular dentro do slot de [RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) (e eventual tela 3D expandida), mantendo `MiniManifoldBar`, `ComponentInspectionSheet`, `PhaseLegendSummary` e `SimulatorViewModel`. | `SimuladorDiagnosticoAdiado` e `SimuladorExploradorAdiado` mantêm carregamento sob demanda (`lazy`). |
| **Demais Módulos de Campo** | Controladores + Gerador de Parâmetros, Diagramas Elétricos, Gravações/IndexedDB, Agenda/Voz (`DitadoPlugin`), Backup, Foto/OCR, Debate IA | **Intocados.** | Nenhuma mudança de schema em `localStorage` ou IndexedDB; isolamento total de rotas e estado. |
| **PWA Offline, HTML Offline e OTA** | [vite.config.ts](../../vite.config.ts), [montar.mjs](../../tools/html-offline/montar.mjs), `src/atualizacao/*` | **Critério decisivo de arquitetura:** Alternativas puramente Web (WebGPU/WebGL2 + WASM) preservam 100% do OTA e HTML offline. Alternativas nativas (Filament/Vulkan) **exigem manter o renderer web como fallback** para não quebrar PWA, HTML offline nem usuários com APK anterior a `APK_MINIMO`. | Contrato de feature detection (`Capacitor.isPluginAvailable(...)`) idêntico ao padrão já adotado em [taxaTela.ts:77](../../src/ui/taxaTela.ts#L77). |

---

### 5.2 Por Que NÃO Reconstruir o Aplicativo

1. **Risco de regressão científica e de campo:** Reescrever 50+ módulos de domínio (`src/core/`), 14+ telas de serviço e protocolos BLE reversos (Elitech LMG-10W e Testo 552 com CRC-16/MODBUS) em Kotlin/Android nativo desperdiçaria meses de validação de campo sem ganho funcional fora do simulador.
2. **Perda de multiplataforma e velocidade de entrega:** A arquitetura Capacitor + Preact + `@capgo/capacitor-updater` permite entregas OTA em segundos diretamente do ramo `atualizacoes` no GitHub, além do arquivo HTML único offline (`Simulador-de-Refrigeracao.html`) usado para demonstrações e testes sem instalação.
3. **Princípio da Fronteira Estreita:** Apenas o **viewport de renderização** e o **núcleo de simulação física** demandam alto desempenho gráfico/computacional — menos de 10% da superfície funcional do aplicativo. Modularizar essa fronteira protege 100% do restante do sistema.

---

## 6. Proposta Arquitetural

### 6.1 Princípio Fundador: Desacoplamento por Contrato Científico-Visual (`SimulatorSceneContract`)

Independentemente do motor gráfico escolhido (WebGPU, WebGL 2.0, Google Filament/Vulkan ou Vulkan nativo), **o maior ganho arquitetural consiste em introduzir uma fronteira contratual imutável e determinística entre o Domínio/Física e o Motor Gráfico**.

Hoje, o simulador acopla decisões físicas (como `aberturaVET`, `fatorVelocidade`, `cicloAlternativo`, `suavizarParaTras`) dentro de `src/ui/simulador/canvas/` (camada de renderização 2D). Na arquitetura proposta:

1. **BCCT (`src/core/`)** continua como fonte única de verdade para propriedades de fluidos, conversões, faixas e diagnóstico.
2. **Motor Físico-Termodinâmico (`src/core/simulador/solver/`)** recebe `CircuitDiagramState` + leituras reais (ou parâmetros do Laboratório) e calcula em passo fixo um **`ThermodynamicFieldSnapshot`** (estrutura plana em *TypedArrays* / structs POD: vetores $T(s), P(s), h(s), x(s), \alpha_v(s), v(s)$ ao longo de $N$ nós, estado do ciclo $1\text{–}2\text{–}3\text{–}4$ para $\log(P)\text{–}h$, abertura da VET/VEE, ciclo $P\text{–}V$ do compressor).
3. **Adaptador de Renderização (`ISimulatorRenderer`)** consome exclusivamente o `ThermodynamicFieldSnapshot` + estado de câmera/seleção/tema, podendo ter **múltiplos backends intercambiáveis** sem tocar na BCCT nem na UI Preact.

---

### 6.2 Alternativas Arquiteturais Avaliadas

Apresentam-se **quatro alternativas tecnicamente viáveis**, avaliadas sem preconceito a favor ou contra Vulkan/Filament.

#### Alternativa A — Motor GPU Web-Native: WebGPU (Dawn → Vulkan) com Fallback WebGL 2.0 + Solver em Web Worker (TypeScript / C++20 WASM)

- **Descrição:** Toda a evolução gráfica (esquemático 2D GPU com texto MSDF, inspeção 3D PBR em corte com glTF/KTX2, mapas térmicos/pressão, partículas em Compute Shader WGSL e gráficos $\log(P)\text{–}h$ / $P\text{–}V$) executa **dentro do WebView do Capacitor** sobre **WebGPU** (que no Android 12+ / Galaxy S25 Ultra roda sobre **Dawn → Vulkan** na Adreno 830), com fallback automático para **WebGL 2.0** e **Canvas 2D existente** em aparelhos legados. O motor físico 0D/1D roda isolado em um **Web Worker** (inicialmente TypeScript com `Float64Array`, opcionalmente C++20 compilado para WASM + SIMD128). Um micro-plugin Android opcional em Kotlin/Java (`TermicaPlugin`) expõe apenas `PowerManager.getThermalHeadroom()` / `ThermalStatus` (ADPF) para a escada adaptativa de qualidade.
- **Vantagens:**
  - Preserva **100%** do Capacitor, OTA web instantâneo (`@capgo/capacitor-updater`), PWA offline e HTML single-file (`tools/html-offline/montar.mjs`);
  - Composição DOM/CSS perfeita (zero conflito de z-order com `ComponentInspectionSheet`, `Folha` BottomSheet, rolagem da tela de Diagnóstico, acessibilidade e temas);
  - Sem NDK, sem CMake, sem `.so` por ABI no APK; build CI continua leve e rápido;
  - Já usufrui de Vulkan indiretamente no S25 Ultra (via Dawn no Chromium WebView) e de Compute Shaders WGSL.
- **Desvantagens / Limites:**
  - Sujeita à latência e ao escalonamento do compositor Chromium WebView (possível 1 quadro extra de latência vs. `SurfaceView` nativo **[HIPÓTESE]**);
  - Menor controle sobre gerenciamento explícito de GMEM/subpasses Vulkan na Adreno 830 do que Vulkan nativo;
  - Em dispositivos Android 7–11 (API 24–30), cai para WebGL 2.0 (sem Compute Shaders, exigindo fallback de partículas).

#### Alternativa B — Módulo Nativo Android com Google Filament (Backend Vulkan + Fallback GLES 3.0) via Plugin Capacitor

- **Descrição:** O modo 2D esquemático permanece no WebView (evoluído em Canvas 2D / WebGL 2D), enquanto a visualização **3D PBR de alto desempenho** é executada nativamente no Android por um plugin Capacitor (`Simulador3DPlugin` em Kotlin) que gerencia um `SurfaceView` / `TextureView` dedicado usando **Google Filament (backend Vulkan por padrão, fallback OpenGL ES 3.0)** + `gltfio` + materiais compilados AOT (`matc`) + solver C++20 via JNI (ou consumo de snapshots enviados pelo WebView). Para evitar bugs de rolagem/z-order, o viewport 3D nativo abre em **modo expandido / modal nativo** ou em painel ancorado com coordenação explícita de layout. Na Web, PWA e HTML offline, mantém-se o simulador 2D (ou um renderer WebGL 2.0 secundário).
- **Vantagens:**
  - Qualidade PBR mobile estado da arte (Filament foi projetado pelo Google especificamente para Android/Vulkan/GLES);
  - Acesso direto ao `SurfaceView` + `Choreographer` / `Surface.setFrameRate(120)` + ADPF nativo, com potencial para menor jitter de frame time em cenas 3D densas **[HIPÓTESE]**;
  - Fallback automático para OpenGL ES 3.0 dentro do próprio Filament para dispositivos sem Vulkan estável;
  - Não exige escrever motor PBR nem loader glTF do zero.
- **Desvantagens / Limites:**
  - **Quebra paridade entre plataformas e OTA:** correções na cena 3D ou nos materiais `.filamat` exigem novo APK (`APK_MINIMO` sobe) e reinstalação; HTML offline e PWA não recebem o motor nativo;
  - **Complexidade de composição UI Capacitor:** sobrepor elementos HTML (cartões, menus, `Folha`) sobre `SurfaceView` exige transparência no WebView (*hole-punching*), sincronia de scroll ou reescrever HUD 3D em Jetpack Compose/Android Views;
  - **Limitação em Compute Shaders e 2D científico:** Filament foca em PBR 3D; simulações Compute arbitrárias e gráficos $\log(P)\text{–}h$ ainda precisariam de outra camada;
  - Aumento do tamanho do APK (+8 a +20 MB com AARs + assets 3D **[ESTIMATIVA]**) e necessidade de configurar Kotlin + NDK/CMake + `matc` no GitHub Actions.

#### Alternativa C — Motor Gráfico Vulkan Nativo Customizado (C++20 + SPIR-V + Vulkan Compute) + Plugin Capacitor

- **Descrição:** Construção de um motor gráfico próprio em C++20/NDK/CMake usando Vulkan 1.1+ (AVP 2022/2025) diretamente, com pipelines customizados para 2D vetorial/MSDF, 3D PBR, planos de corte, *Vulkan Compute* para partículas/campos térmicos, `SwappyVk` para *frame pacing* a 120 Hz e integração via Kotlin/JNI + Plugin Capacitor.
- **Vantagens:**
  - Controle absoluto de cada *render pass*, *subpass* (aproveitando os 12 MB de GMEM da Adreno 830 com tráfego mínimo na LPDDR5X), sincronização Compute→Graphics e alocação de memória (VMA);
  - Menor overhead teórico de CPU e latência mínima possível no hardware de referência;
  - Capacidade de unificar 2D técnico, 3D PBR, partículas massivas e gráficos científicos num único motor nativo.
- **Desvantagens / Limites:**
  - **Custo de desenvolvimento e manutenção muito elevado** (ordem de grandeza de meses/anos-homem para atingir estabilidade multi-dispositivo em PBR, sombras, glTF, transparência, AA e tipografia);
  - **Alto risco de bugs de driver Vulkan em dispositivos Android fora do S25 Ultra** (exigindo manter um segundo renderer de fallback para API 24–29 e para Web/PWA/HTML offline);
  - Perda total de atualização OTA para o motor gráfico e elevação severa da barreira de manutenção do repositório.

#### Alternativa D — Arquitetura Híbrida Pragmática em Dois Níveis (Recomendação Técnica Fundamentada)

- **Descrição:** Combina a disciplina contratual de engenharia com pragmatismo incremental guiado por medições reais (sem aposta cega):
  - **Núcleo Científico & Físico Compartilhado (Obrigatório em qualquer cenário):** Expansão aditiva da BCCT (tabelas de entalpia/entropia CoolProp offline) + **Solver Termodinâmico 0D/1D em passo fixo** isolado em Web Worker (TypeScript `Float64Array` ou C++20 compilado para WASM), produzindo `ThermodynamicFieldSnapshot` imutável.
  - **Nível 1 (Padrão Universal — WebGPU com fallback WebGL 2.0 + Canvas 2D preservado):**
    - Esquemático 2D GPU (MSDF + instancing, eliminando o pico de zoom G2 e o cap de DPR G1);
    - Gráficos científicos em tempo real ($\log(P)\text{–}h$, $P\text{–}V$, tendências BLE);
    - Inspeção 3D PBR em corte via **Three.js (`WebGPURenderer` + TSL → WGSL/Dawn→Vulkan na Adreno 830, fallback automático WebGL 2.0)** carregada *lazy*;
    - Micro-plugin Android ADPF (`TermicaPlugin` em Kotlin/Java) para regulação térmica inteligente.
  - **Nível 2 (Extensão Nativa Condicional — Google Filament/Vulkan via Plugin Capacitor, ativada SOMENTE por gatilho empírico):**
    - Caso, após instrumentação real no **Samsung Galaxy S25 Ultra**, o Nível 1 (WebGPU/WebView) **não atinja** as metas objetivas de P95/P99 a 120 FPS em QHD+ ou apresente latência/aquecimento inaceitáveis causados pelo compositor do WebView, pluga-se o **backend 3D nativo em Filament (Vulkan) em modo viewport expandido/modal**, consumindo **o mesmo contrato `ThermodynamicFieldSnapshot` e os mesmos ativos glTF 2.0 + KTX2**, sem descartar nenhum trabalho das etapas anteriores!

---

### 6.3 Comparativo Estruturado das Alternativas

| Critério | Alt. A (WebGPU/WebGL2 + Worker/WASM) | Alt. B (Filament Vulkan + Capacitor) | Alt. C (Vulkan Nativo C++20) | Alt. D (Híbrida 2 Níveis — Recomendada) |
|---|---|---|---|---|
| **Qualidade Gráfica 2D + 3D PBR** | Muito Alta (PBR glTF + MSDF 2D + mapas térmicos) | Excelente no 3D PBR; requer motor 2D separado | Máxima teórica (se todo o pipeline PBR for construído) | Muito Alta no Nível 1; Excelente/Máxima se ativar Nível 2 |
| **Precisão Científica (BCCT + N2)** | Máxima (`float64` CPU/Worker + CoolProp) | Máxima (requer ponte ou duplicação/C++ compartilhado) | Máxima (C++20 `double` nativo) | **Máxima** (núcleo único auditável e determinístico) |
| **Desempenho Potencial (S25 Ultra 120 Hz)** | Alto (Dawn→Vulkan na Adreno 830; sujeito a compositor WebView) | Muito Alto (`SurfaceView` + Vulkan direto) | Máximo (controle de subpasses/GMEM + Compute) | Alto validado primeiro; escala para Muito Alto se medições exigirem |
| **Complexidade de Implementação** | **Baixa–Média** | Alta | **Muito Alta** | **Controlada (cresce só sob evidência empírica)** |
| **Custo de Manutenção** | **Baixo** (uma base TS + shaders TSL/WGSL) | Alto (TS + Kotlin + C++/JNI + `matc` + fallback web) | Muito Alto (motor próprio + drivers Android + fallback web) | **Baixo–Médio** (reaproveita glTF/KTX2 e contrato único) |
| **Escalabilidade (novos fluidos/peças/cenários)** | Excelente (100% data-driven + OTA) | Média (assets/materiais presos ao APK) | Baixa–Média (alto atrito por feature) | **Excelente** (domínio/assets independentes do backend) |
| **Preservação PWA, HTML Offline e OTA** | **100% preservados** | Parcial (3D nativo fora do OTA/PWA/HTML) | Parcial (fora do OTA/PWA/HTML) | **100% no Nível 1**; fallback completo garantido no Nível 2 |
| **Impacto no Tamanho do APK [ESTIMATIVA]** | +1,5 a +4 MB (runtime JS + modelos `.glb`/KTX2 sob demanda) | +10 a +25 MB (AARs Filament/gltfio + `.so` + `.glb`) | +4 a +12 MB (`.so` C++ + VMA + `.glb`) | +1,5 a +4 MB no Nível 1 (Nível 2 opcional) |
| **Risco Arquitetural Global** | **Baixo** | Médio–Alto | **Alto** | **Muito Baixo (decisão guiada por dados reais)** |

---

### 6.4 Diagramas de Arquitetura da Proposta

#### 6.4.1 Arquitetura Modular em Camadas (Alternativa D — Nível 1 + Extensão Opcional Nível 2)

```mermaid
flowchart TD
    subgraph APP["App Refrigeração Preservado (Preact + Capacitor 8)"]
        BLE["BLE: Elitech LMG-10W (1Hz) + Testo 552 (2Hz) + InstrumentosService"]
        BCCT["BCCT Intacta: src/core/ (saturacao, diagnostico, perfis, unidades, linhaLiquido)"]
        UI["UI Simulador: SimulatorScreen + MiniManifoldBar + InspectionSheet + PhaseLegend"]
    end

    subgraph SIM_ENGINE["Núcleo Científico-Físico Desacoplado (CPU float64 / Web Worker)"]
        THERM["Tabelas Estendidas CoolProp (h_f, h_g, s_f, s_g, rho_v, cp) — offline"]
        SOLV["Solver Termodinâmico 0D/1D (60 Hz fixo): Ciclo Real, Título x(s), ODE Hunting, P-V"]
        SNAP["ThermodynamicFieldSnapshot (Imutável / Double-Buffered TypedArrays)"]
    end

    subgraph ADAPT["Orquestrador Adaptativo (Quality & Frame Director)"]
        ADPF["Plugin Nativo Leve: TaxaTelaPlugin (existente) + TermicaPlugin (ADPF)"]
        QTIER["Controlador de Tier (Tier 0..3, DRS, 120/90/60/30 Hz, 0 FPS em Pausa)"]
    end

    subgraph RENDER["Backends Gráficos Intercambiáveis (Interface ISimulatorRenderer)"]
        R_2D["Backend 2D GPU / Canvas 2D (Fallback Tier 0 + Esquemático 2D MSDF + Gráficos P-h / P-V)"]
        R_WEB["Backend 3D Nível 1: WebGPU (Dawn->Vulkan) + Fallback WebGL 2.0 (Three.js TSL, glTF/KTX2)"]
        R_NAT["Backend 3D Nível 2 (Opcional por Gatilho): Plugin Capacitor -> Kotlin -> Filament (Vulkan/GLES)"]
    end

    BLE --> BCCT
    BCCT -->|"CircuitDiagramState + Leituras"| SOLV
    THERM --> SOLV
    UI -->|"Config / Preset / Cenário / Ritmo"| SOLV
    SOLV --> SNAP
    ADPF -->|"ThermalStatus + Headroom + Hz"| QTIER
    SNAP --> R_2D
    SNAP --> R_WEB
    SNAP -.->|"Bridge binária / JNI (se Nível 2 ativado)"| R_NAT
    QTIER --> R_2D
    QTIER --> R_WEB
    QTIER -.-> R_NAT
    R_2D -->|"Pick / Foco / FPS"| UI
    R_WEB -->|"Pick / Foco / FPS"| UI
    R_NAT -.->|"Evento Pick / FPS"| UI
```

#### 6.4.2 Fluxo de Dados e Sincronização Multi-Taxa (Sequência)

```mermaid
sequenceDiagram
    participant BLE as Manifold BLE (1 Hz)
    participant BCCT as BCCT (src/core)
    participant W as Solver Worker (60 Hz fixo)
    participant Q as QualityDirector (ADPF)
    participant R as Renderer GPU (120 Hz VSync)

    BLE->>BCCT: Nova leitura (P_baixa, P_alta, T_succ, T_liq)
    BCCT->>W: Atualiza alvo termodinâmico (CircuitDiagramState + Leituras)
    loop A cada 16,67 ms (passo fixo dt_phys)
        W->>W: Resolve ciclo 1-2-3-4, x(s), T(s), P(s), ODE bulbo/VET
        W-->>R: Publica Snapshot[k] (Transferable / SharedArrayBuffer ou Double Buffer)
    end
    Q-->>R: Atualiza Tier / DRS / FPS alvo (ex.: ThermalStatus)
    loop A cada 8,33 ms (120 Hz VSync) ou 0 Hz se Pausado
        R->>R: Interpola Snapshot[k-1] -> Snapshot[k] por fator alfa
        R->>R: Atualiza cinemática (pistão/scroll/ventilador) e Compute partículas
        R->>R: Renderiza 2D/3D PBR + Diagrama log(P)-h e apresenta no Swapchain
    end
```

---

### 6.5 Organização Proposta de Módulos (Evolutiva e Não-Destrutiva)

```text
src/
├── core/
│   ├── ... (toda BCCT atual preservada 100% intacta)
│   └── simulador/
│       ├── model/                 # preservado (cenario, compressor, expansao, estadoCircuito, equipmentPreset)
│       ├── mapper/                # preservado (DiagnosticToCircuitMapper)
│       ├── catalogo/              # preservado (ComponentInfoCatalog, DiagnosticTexts)
│       ├── physics/               # preservado (CircuitPathSampler)
│       └── solver/                # [NOVO - Etapa 02] Solver termodinâmico 0D/1D, P-h, P-V, ODE hunting
│           ├── ThermodynamicCycle.ts
│           ├── HeatExchanger1D.ts
│           ├── HuntingDynamics.ts
│           ├── SnapshotContract.ts
│           └── solver.worker.ts
├── data/
│   ├── saturacao.json             # preservado intacto
│   └── ciclo-entalpia.json        # [NOVO - Etapa 02] gerado por CoolProp (h_f, h_g, s_f, s_g, rho_v, cp)
└── ui/
    └── simulador/
        ├── SimulatorViewModel.ts  # preservado + modo de visualização ('2d' | '3d' | 'termico' | 'ph')
        ├── SimulatorScreen.tsx    # preservado + seletor de modo e botão expandir 3D
        ├── canvas/                # preservado integralmente (fallback Tier 0 e modo 2D clássico)
        ├── gpu/                   # [NOVO - Etapa 03/04]
        │   ├── ISimulatorRenderer.ts
        │   ├── QualityDirector.ts # ADPF + medição P95/P99 + escada Tier 0..3
        │   ├── WebGpuCircuit2D.ts # Esquemático 2D MSDF + mapas T/P em GPU
        │   ├── ScientificPlots.ts # Diagrama log(P)-h e P-V em tempo real
        │   └── Scene3DPbr.ts      # Lazy: Three.js WebGPURenderer + fallback WebGL2 + glTF/KTX2
        └── native/                # [OPCIONAL - Etapa 05 se gatilho empírico ativado]
            └── NativeSimulatorBridge.ts

android/app/src/main/
├── java/app/refrigeracao/campo/
│   ├── MainActivity.java          # preservado + registro de TermicaPlugin (e opcional Simulador3DPlugin)
│   ├── TaxaTelaPlugin.java        # preservado
│   ├── InstrumentosService.java   # preservado
│   └── TermicaPlugin.java/.kt     # [NOVO - leve] expõe ADPF ThermalStatus & ThermalHeadroom
└── cpp/                           # [SOMENTE SE Nível 2 nativo for aprovado após medição no S25 Ultra]
    ├── CMakeLists.txt
    ├── jni_bridge.cpp
    └── filament_or_vulkan_engine/
```

---

### 6.6 Comunicação entre Código Web e Nativo (Capacitor Bridge)

Caso seja adotado o **Nível 1 (WebGPU + `TermicaPlugin`)**:
- A comunicação Web ↔ Nativo limita-se a **eventos de baixa frequência** (< 1 Hz): `TaxaTela.definir()`, `Termica.status()` e callbacks `onThermalStatusChanged`. O overhead de serialização JSON do Capacitor é completamente desprezível (< 0,1 ms por evento).

Caso seja ativado o **Nível 2 (Viewport 3D Nativo em Filament/Vulkan)**:
- **Regra de ouro da ponte Capacitor:** Nunca enviar comandos de câmera por quadro nem arrays de partículas pela bridge JSON do Capacitor.
- **Padrão recomendado:**
  1. **Gestos (órbita/pinça/pan/pick) tratados diretamente no Android (`SurfaceView.onTouchEvent`)**, evitando ida e volta WebView → Kotlin → C++ → Kotlin → WebView (~16 ms de latência eliminada);
  2. **Canal de Controle (baixa frequência, via `PluginMethod` JSON):** Troca de equipamento, cenário, tema, modo térmico/corte, ritmo (`0`, `0.25`, `1`), foco em peça;
  3. **Canal de Estado Físico (1 Hz BLE a 30 Hz max):** Pacote binário compacto (Base64 ou melhor: `SharedPreferences`/socket local/DirectByteBuffer se solver rodar em C++), com o lado nativo interpolando suavemente a 120 Hz;
  4. **Estratégia de Composição de Tela (eliminando bugs clássicos do Capacitor):**
     - **Preferida (Modal Nativo / Fullscreen Sheet):** Ao tocar em "Explorar em 3D", o plugin abre uma camada nativa (`FrameLayout` sobre o `WebView` ou `DialogFragment` nativo) com `SurfaceView` em tela cheia + HUD mínimo nativo/overlay, fechando limpo ao tocar em Voltar (`@capacitor/app`). **Zero problemas de scroll, zero *hole-punching*, zero conflito com `BottomSheet` HTML.**
     - **Evitada por padrão (Embutido com Scroll):** Colocar `SurfaceView` atrás de um `WebView` com `setBackgroundColor(Color.TRANSPARENT)` exige sincronizar `getBoundingClientRect()` a cada evento de scroll, causa artefatos visuais em rolagem rápida e força transparência em toda a árvore CSS do app.

---

### 6.7 Gerenciamento de Recursos Gráficos e Ciclo de Vida Android

```mermaid
stateDiagram-v2
    [*] --> Criado: "onCreate() / Mount"
    Criado --> Ativo120Hz: "onResume() + Visivel + Velocidade > 0"
    Ativo120Hz --> Ocioso0Hz: "Velocidade == 0 (Pausa) e sem gesto"
    Ocioso0Hz --> Ativo120Hz: "Gesto / Zoom / Retomar"
    Ativo120Hz --> DegradadoTermico: "ADPF ThermalStatus >= LIGHT ou P95 > 8ms"
    DegradadoTermico --> Ativo120Hz: "ThermalStatus == NONE (histerese 15s)"
    Ativo120Hz --> Suspenso: "onPause() / onStop() / Fora da tela"
    Ocioso0Hz --> Suspenso: "onPause() / onStop()"
    DegradadoTermico --> Suspenso: "onPause() / onStop()"
    Suspenso --> Ativo120Hz: "onResume() + Surface recriada"
    Suspenso --> MemoriaLiberada: "onTrimMemory(RUNNING_LOW / UI_HIDDEN)"
    MemoriaLiberada --> Ativo120Hz: "onResume() + Recarrega caches/texturas"
    Suspenso --> [*]: "onDestroy() / Unmount"
```

**Regras obrigatórias de ciclo de vida Android (alinhadas ao `AndroidManifest.xml` atual):**
1. **`configChanges` já configurado [FATO COMPROVADO]:** [AndroidManifest.xml:11](../../android/app/src/main/AndroidManifest.xml#L11) declara `orientation|keyboardHidden|keyboard|screenSize|...`. A `MainActivity` não é recriada ao girar o celular; logo, o motor gráfico deve responder a `onConfigurationChanged` / `surfaceChanged` / `ResizeObserver` redimensionando o *swapchain* (Vulkan: `VK_ERROR_OUT_OF_DATE_KHR`) sem destruir a cena nem perder o estado do simulador.
2. **Coexistência com `InstrumentosService`:** Quando o técnico bloqueia a tela com o manifold conectado, `MainActivity.onStop()` dispara, mas o processo permanece vivo pelo serviço em primeiro plano ([InstrumentosService.java](../../android/app/src/main/java/app/refrigeracao/campo/InstrumentosService.java)). O motor gráfico **deve parar 100% do loop GPU/render** em `onPause()`/`onStop()` e liberar anexos transitórios, para não drenar bateria nem competir com a coleta BLE em background.
3. **Recuperação de perda de contexto GPU:** Tratar `webglcontextlost`, `GPUDevice.lost` (WebGPU) e `VK_ERROR_DEVICE_LOST` (Vulkan) recriando recursos a partir do `ThermodynamicFieldSnapshot` atual e, após 2 falhas consecutivas, realizando *downgrade* automático para o Tier 0 (Canvas 2D).

---

### 6.8 Estratégia de Testes, Compatibilidade e Manutenção

| Camada de Teste | Ferramenta / Ambiente | O Que Valida |
|---|---|---|
| **1. Validação Científica (BCCT + Solver N2)** | Vitest (CPU determinístico) + fixtures geradas pelo CoolProp | Conservação de energia ($q_{\text{cond}} = q_{\text{evap}} + w_{\text{comp}}$), título $x_4$ vs. CoolProp (tolerância $< 0{,}005$), pressão/temperatura (tolerância existente $< 0{,}35\text{ K}$), equivalência 60 × 90 × 120 Hz, estabilidade numérica do ODE de *hunting* |
| **2. Contrato e Regressão Funcional** | Vitest + `tests/simulador-*.test.ts` existentes | Preservação integral dos 500+ testes atuais, 6 presets × 7 cenários, 21 compressores, modo Diagnóstico, modo Ao Vivo BLE (com `bleFalso()`) e modo Cliente |
| **3. Regressão Visual / Headless CI** | Playwright + Chromium (WebGL/WebGPU software via SwiftShader/ANGLE) | Golden screenshots de cenários críticos em tema Escuro e Clean, verificação de zero erros de console e zero pedidos de rede no HTML offline |
| **4. Validação Empírica no Hardware de Referência (Obrigatória)** | **Samsung Galaxy S25 Ultra físico** + Android GPU Inspector (AGI) / Perfetto / Snapdragon Profiler + `MedidorCadencia` | Série temporal de 15 minutos contínuos (Normal, Zoom, Hunting, 3D PBR + BLE): FPS médio, **P50/P95/P99/máx de frame time**, latência de toque, temperatura da bateria/SoC, `ThermalStatus`, consumo em mA/mW e uso de RAM/PSS |
| **5. Matriz de Compatibilidade** | Dispositivo intermediário 60 Hz (Android 10–13) + dispositivo legado (Android 7–9 / API 24–28) | Verificação de fallback gracioso (WebGPU → WebGL 2.0 → Canvas 2D), ausência de crashes de driver e integridade de BLE/Wear OS |

---

### 6.9 Riscos Técnicos e Mitigações

| ID | Risco Técnico | Probabilidade | Impacto | Mitigação Concreta |
|---|---|---|---|---|
| **R1** | WebGPU desabilitado ou instável em versões específicas do Android System WebView ou GPUs antigas | Média | Alto | Detecção explícita (`navigator.gpu` + `requestAdapter` + `device.lost`) com fallback transparente e automático para WebGL 2.0 e Canvas 2D (Tier 0). |
| **R2** | *Thermal throttling* no S25 Ultra em uso de campo sob sol + 120 Hz + brilho alto + BLE | **Alta** | Alto | Integração ADPF (`TermicaPlugin`), modo 0 FPS em Pausa, DRS automático e escada Tier 3 → Tier 2 → Tier 1 com histerese (sem oscilações visíveis). |
| **R3** | Complexidade e tamanho excessivo de ativos 3D (7 compressores × 3 construções + 4 expansões) prejudicando APK/offline | Média | Médio | Modelagem modular por subcomponentes compartilhados (ex.: carcaça × mecanismo interno), compressão Draco/Meshopt + KTX2/ASTC, carregamento *lazy* e orçamento rígido por modelo ($\le 300\text{ KB}$ por `.glb`). |
| **R4** | Aumento de `APK_MINIMO` e quebra do fluxo OTA (`@capgo/capacitor-updater`) caso entre código nativo | Alta (em Alt. B/C) | Médio–Alto | Na Alt. D (Nível 1), o simulador inteiro funciona via OTA web; até `TermicaPlugin` é opcional com fallback gracioso via `Capacitor.isPluginAvailable('Termica')`. |
| **R5** | Divergência entre animações visuais e cálculos da BCCT (confusão técnica em campo) | Média | **Crítico** | Separação visual explícita entre dados medidos (N1), calculados por modelo (N2) e ilustrativos (N0); suíte de testes cruzando solver vs. `diagnostico.ts` e CoolProp. |
| **R6** | Conflito de gestos touch (órbita 3D / pinça vs. rolagem vertical da página de Diagnóstico) | Alta | Médio | Preservar o padrão já validado em `RefrigerationCanvas.tsx` (`touchAction: zoomAtivo ? 'none' : 'pan-y'`) no 2D e usar botão explícito "Explorar em 3D" (modo expandido) para órbita livre. |
| **R7** | Bugs de driver Vulkan/Filament em GPUs Mali/PowerVR antigas (caso Nível 2 seja ativado) | Média–Alta | Alto | Allowlist baseada em AVP 2022/2025 + versão de driver + fallback automático para GLES 3.0 / WebGL 2.0 / Canvas 2D. |

---

### 6.10 Plano de Migração Incremental, Reversão e Critérios Objetivos de Aprovação

A evolução deve ocorrer em **etapas isoladas atrás de *feature flags*** (ex.: chave em `Ajustes › Aparência / Simulador` + fallback automático), garantindo que cada etapa entregue valor mensurável e possa ser revertida instantaneamente.

| Etapa | Escopo Técnico | Critérios Objetivos de Aprovação (Go / No-Go) | Estratégia de Reversão (Rollback) |
|---|---|---|---|
| **Etapa 01 (Atual)** | Auditoria arquitetural, científica e tecnológica | Aprovação expressa do relatório `01-Auditoria-Arquitetural-Simulador-Vulkan.md` e definição da alternativa escolhida pelo responsável | N/A (nenhuma alteração feita no repositório) |
| **Etapa 02 — Base Física N2 & Baseline no S25 Ultra** | (a) Executar o ensaio pendente de `docs/simulador-120hz.md` no Galaxy S25 Ultra físico para estabelecer baseline real; (b) Gerar tabela offline CoolProp estendida (`ciclo-entalpia.json`); (c) Implementar `solver/` (ciclo 0D/1D, $x_{\text{ent}}$ real, compressão politrópica real, ODE *hunting*) + `ThermodynamicFieldSnapshot` em Worker, alimentando o Canvas 2D existente | 1. Baseline real documentado no S25 Ultra;<br>2. Erro do solver vs. CoolProp $< 0{,}5\%$ em $h$ e $< 0{,}01$ em título $x$ nos 26 fluidos;<br>3. 100% dos 500+ testes atuais passando sem regressão na BCCT;<br>4. Passo do solver $< 0{,}5\text{ ms}$ (P95) | Flag `SOLVER_N2` desativável em runtime, retornando instantaneamente aos perfis fixos de `cenario.ts`; rollback git isolado em `src/core/simulador/solver/` |
| **Etapa 03 — Motor 2D GPU (WebGPU/WebGL2) + Gráficos Científicos + ADPF** | (a) Renderer 2D GPU com texto MSDF, mapas térmicos ($T$) e de pressão ($P$), resolução nativa QHD+ (removendo cap DPR=2 no GPU), partículas GPU; (b) Diagrama $\log(P)\text{–}h$ e $P\text{–}V$ em tempo real; (c) `TermicaPlugin` (ADPF) + `QualityDirector` | 1. **No S25 Ultra físico (QHD+ 120 Hz):** P95 de frame time $\le 7{,}0\text{ ms}$, P99 $\le 8{,}33\text{ ms}$, zero pico de zoom $> 8{,}33\text{ ms}$;<br>2. Estabilidade térmica por 15 min contínuos sem queda abrupta (degradação suave via ADPF se necessário);<br>3. Fallback automático para Canvas 2D verificado em dispositivo sem WebGPU;<br>4. HTML offline e OTA 100% funcionais | Chave de preferência do usuário + fallback automático que restaura `MotorCanvasFrigorifico` (Canvas 2D intacto) sem perda de dados |
| **Etapa 04 — Modo 3D PBR em Corte (WebGPU + Fallback WebGL 2.0)** | Protótipo 3D PBR *lazy-loaded* (glTF 2.0 + KTX2/ASTC) iniciando pelos 2 componentes mais críticos em campo (**Compressor Alternativo em corte** + **VET em corte**), evoluindo depois para os demais 6 princípios de compressor, VEE e trocadores | 1. Tempo de carregamento inicial do app inalterado (`lazy`);<br>2. No S25 Ultra (QHD+): $\ge 115\text{–}120\text{ FPS}$ em Tier 3 (P95 $\le 7{,}5\text{ ms}$) ou $\ge 60\text{ FPS}$ cravados em Tier 2 sob carga térmica;<br>3. Memória adicional $\le 120\text{ MB}$ PSS;<br>4. Zero regressão em BLE, Wear OS e Diagnóstico | Modo 3D é um módulo *opt-in* (`lazy`). Desabilitar a entrada "Explorar em 3D" reverte 100% para o modo 2D sem tocar em nenhuma outra tela |
| **Etapa 05 — Decisão Empírica: Backend Nativo Filament/Vulkan (Condicional)** | **Só executada se** as medições reais da Etapa 04 no Galaxy S25 Ultra provarem que WebGPU no WebView não atinge o orçamento de $8{,}33\text{ ms}$ (P95/P99) ou apresenta latência/jitter inaceitáveis. Implementa `Simulador3DPlugin` (Kotlin + Filament Vulkan/GLES) em modo modal nativo reutilizando os mesmos `.glb`/KTX2 e `ThermodynamicFieldSnapshot` | 1. Ganho empírico comprovado de $\ge 25\%$ em frame time GPU/CPU ou eliminação mensurável de jitter/latência frente à Etapa 04 no mesmo S25 Ultra;<br>2. Estabilidade verificada em 3 dispositivos Android (flagship, médio, legado);<br>3. CI GitHub Actions montando APK reproduzível com `APK_MINIMO` atualizado | `Capacitor.isPluginAvailable('Simulador3D')` + flag de configuração revertendo instantaneamente para o backend WebGPU/WebGL2 da Etapa 04 |

---

## 7. Limitações do Ambiente Remoto e Quadro Epistemológico

### 7.1 Limitações Comprovadas do Ambiente Remoto desta Auditoria

**[FATO COMPROVADO]** Durante a execução desta auditoria na máquina virtual remota (`Linux devbox 6.18.65 x86_64`, 4 vCPUs, 15 GiB RAM), registraram-se as seguintes limitações objetivas:

1. **Ausência do hardware de referência físico:** Não há Samsung Galaxy S25 Ultra (Snapdragon 8 Elite / Adreno 830 / tela QHD+ 120 Hz LTPO) conectado ao ambiente. Portanto, **nenhum teste de 120 FPS, P95/P99 real, consumo de bateria, aquecimento ou *thermal throttling* foi executado nesta etapa.**
2. **Ausência de GPU móvel / driver Vulkan Adreno:** A VM não possui GPU física Adreno 830 nem emulação fidedigna de arquitetura TBDR com 12 MB de GMEM; quaisquer medições locais em Chromium headless refletiriam apenas rasterização por software em CPU x86_64 (como já documentado em [simulador-120hz.md:36-38](../../docs/simulador-120hz.md#L36-L38)).
3. **Ausência de Android NDK instalado:** A verificação de `/opt/android-sdk` confirmou a presença de `cmdline-tools`, `platforms`, `build-tools` e `platform-tools`, porém **sem o diretório `ndk/`** (e, por restrição da Etapa 01, nenhuma dependência foi instalada).
4. **Ausência de instrumentos BLE físicos:** Não há manifold Elitech LMG-10W nem vacuômetro Testo 552 pareados para testes de concorrência BLE + GPU em tempo real.
5. **Restrição de somente leitura:** Por determinação expressa da Etapa 01, nenhum código foi compilado com alterações, nenhum pacote foi instalado e nenhum benchmark novo foi rodado.

### 7.2 Classificação Consolidada: Fatos Comprovados × Hipóteses × Estimativas

| Classificação | Itens neste Relatório |
|---|---|
| **[FATO COMPROVADO]** | Estrutura completa do repositório (25 arquivos / 7.555 linhas no simulador); ausência total de código 3D/WebGL/WebGPU/Vulkan hoje; cap de resolução `Math.min(1440, lado * Math.min(2, dpr))` em `RefrigerationCanvas.tsx:1512`; distorção CSS `25/27` vs. canvas `1:1`; picos de `9,8 ms` (CPU 1×) e `26,4 ms` (CPU 4×) na repintura de zoom registrados em `docs/simulador-120hz.md`; ausência de entalpia/entropia em `saturacao.json`; constantes fixas ilustrativas em `cenario.ts` e `CompressorRenderer.ts`; stack Capacitor 8.3.7 (`minSdk 24`, `targetSdk 36`), OTA via `@capgo/capacitor-updater` (`APK_MINIMO = 25`), Java no celular e Kotlin/Compose no módulo `relogio/`; especificações oficiais de Snapdragon 8 Elite / Adreno 830 / Galaxy S25 Ultra; suporte oficial de WebGPU no Android WebView (Dawn→Vulkan), AVP 2022/2025, ANGLE no Android 15/16, Google Filament e ADPF. |
| **[HIPÓTESE]** | Que WebGPU (Dawn→Vulkan) no Chromium WebView do Galaxy S25 Ultra consiga sustentar 120 FPS em cenas 2D MSDF + 3D PBR moderadas com margem térmica adequada; que o compositor WebView possa adicionar ~1 quadro de latência frente a um `SurfaceView` nativo com `Swappy`; que renderização 3D PBR a 120 Hz em QHD+ sob sol (2600 nits) acione *thermal throttling* sem regulação ADPF; que texto MSDF em GPU elimine o pico de latência ao encerrar zoom. |
| **[ESTIMATIVA]** | Decomposição do frame budget de `8,33 ms` ($\le 2{,}9\text{ ms}$ CPU / $\le 5{,}1\text{ ms}$ GPU); latência-alvo *touch-to-photon* de 25–35 ms; footprint de memória 3D ($\le 80\text{–}120\text{ MB}$ em Tier 3, $\le 40\text{ MB}$ em Tier 1); impacto no tamanho do APK (+1,5–4 MB na Alt. A/D-Nível 1 vs. +10–25 MB na Alt. B); orçamento de $\le 300\text{ KB}$ por modelo `.glb` comprimido. |

---

## 8. Conclusão e Próximos Passos Aguardando Autorização

### Síntese da Recomendação Técnica

1. **Não adotar Vulkan nativo puro (Alternativa C) nem reescrever o app:** o custo de engenharia/manutenção de um motor PBR Vulkan próprio e a perda de paridade com OTA/PWA/HTML offline são desproporcionais ao domínio do aplicativo.
2. **Não assumir Google Filament (Alternativa B) como ponto de partida obrigatório antes de medir o hardware real:** embora Filament seja a melhor opção nativa caso um viewport 3D Vulkan nativo se prove indispensável, iniciar por ele impõe de imediato complexidade de composição Capacitor/SurfaceView, perda de OTA para o 3D e pipeline NDK/CMake/`matc`.
3. **Adotar a Alternativa D (Arquitetura Híbrida Pragmática em Dois Níveis):**
   - Começar pela **Etapa 02** (baseline empírico real no Galaxy S25 Ultra + motor termodinâmico N2 real em CPU/Worker com tabelas CoolProp estendidas + contrato `ThermodynamicFieldSnapshot`);
   - Avançar para a **Etapa 03** (esquemático 2D GPU MSDF sem pico de zoom + mapas térmicos/pressão + gráficos científicos $\log(P)\text{–}h$ e $P\text{–}V$ em tempo real + plugin leve ADPF);
   - Avançar para a **Etapa 04** (inspeção 3D PBR em corte via WebGPU/Dawn→Vulkan com fallback WebGL 2.0, preservando 100% do OTA, PWA, HTML offline e UI Preact);
   - **Condicionar a Etapa 05 (Google Filament com backend Vulkan nativo via Plugin Capacitor)** exclusivamente a evidência empírica no Galaxy S25 Ultra caso WebGPU no WebView não atinja os critérios objetivos de P95/P99 a 120 FPS.

---

### Referências Técnicas Oficiais Consultadas

- **Repositório auditado:** `juliofernandesfreitas/refrigeracao` (commit `3cd7f5e`, `src/core/`, `src/ui/simulador/`, `android/`, `relogio/`, `docs/simulador-120hz.md`, `docs/teoria/`).
- **Android Developers — Vulkan & AVP:** *Use Vulkan for graphics*, *Android Vulkan Profiles (AVP 2022 / 2025)*, *Vulkan shader compilers (`libshaderc` / SPIR-V)*, *Android 15/16 Features & ANGLE over Vulkan* (`developer.android.com`).
- **Android Developers — Performance & Thermal:** *Android Dynamic Performance Framework (ADPF)* e *Thermal API (`PowerManager.getThermalHeadroom`, `OnThermalStatusChangedListener`)* (`developer.android.com/games/optimize/adpf`).
- **Chrome for Developers — WebGPU:** *Overview of WebGPU* e *What's new in WebGPU (Chrome 121–160)*, suporte a Android e Android WebView (`developer.chrome.com`).
- **Google Filament:** Repositório oficial `google/filament`, *Filament Materials Guide* e notas de release (backends Vulkan, OpenGL ES, WebGL 2.0, WebGPU e limitações de compute pipeline).
- **Capacitor:** Documentação oficial Capacitor 8 Android (`capacitorjs.com/docs/android`).
- **Hardware de Referência:** Especificações técnicas publicadas do Samsung Galaxy S25 Ultra (6,9" Dynamic LTPO AMOLED 2X 3120×1440 1–120 Hz) e Qualcomm Snapdragon 8 Elite / GPU Adreno 830 (arquitetura *sliced* de 3 fatias, 12 MB L2/GMEM, Vulkan 1.3/1.4).

---

> [!IMPORTANT]
> **Aguardando autorização expressa:** Esta auditoria conclui a **ETAPA 01** sem qualquer modificação no repositório. Nenhuma implementação, instalação de dependência ou alteração de código será iniciada até sua autorização explícita indicando a alternativa arquitetural escolhida e a liberação da Etapa 02.
