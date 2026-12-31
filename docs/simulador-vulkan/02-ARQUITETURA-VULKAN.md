# ETAPA 02 (Especificação) — Proposta Arquitetural Refinada: Motor Vulkan Nativo e Plataforma Computacional de Engenharia de Refrigeração

**Repositório-alvo:** `juliofernandesfreitas/refrigeracao` (branch `main`, commit `3cd7f5e`)  
**Documento:** `02-Proposta-Arquitetural-Vulkan-Nativo.md`  
**Base de referência:** [01-Auditoria-Arquitetural-Simulador-Vulkan.md](./01-AUDITORIA-ARQUITETURAL.md)  
**Alternativa refinada:** **Alternativa C** — Motor Vulkan nativo customizado em **C++20 / SPIR-V / Vulkan Graphics + Vulkan Compute** integrado via **Plugin Capacitor**, combinado a um **núcleo científico portátil C++20 / WebAssembly** e **fallback integral no simulador Canvas 2D existente**.  
**Status desta etapa:** Especificação arquitetural somente leitura. Nenhum código-fonte foi implementado, nenhuma dependência foi instalada e nenhum arquivo do repositório Git foi alterado.

---

> [!IMPORTANT]
> **Rigor Epistemológico e Condicionamento Empírico:**
> - **[FATO COMPROVADO]** — Baseado em evidência verificada no repositório `juliofernandesfreitas/refrigeracao` ou em documentação técnica oficial (Khronos Vulkan, Android Developers / NDK / AGDK / ADPF, Qualcomm Adreno Best Practices, CoolProp, Capacitor 8).
> - **[HIPÓTESE]** — Comportamento arquitetural ou de desempenho que depende de validação empírica em hardware físico.
> - **[ESTIMATIVA]** — Orçamento de tempo, memória, tamanho de binário ou esforço sem medição empírica no dispositivo-alvo.
>
> **A meta de 120 FPS ($8{,}33\text{ ms}$/quadro) em QHD+ ($3120 \times 1440$) no Samsung Galaxy S25 Ultra é um requisito-alvo de engenharia condicionado à validação empírica no aparelho físico, não um resultado previamente comprovado.**

---

## 1. Visão Estratégica e Princípios da Plataforma

### 1.1 Objetivo de Longo Prazo

O projeto evolui o simulador atual ([src/core/simulador/](../../src/core/simulador/) e [src/ui/simulador/](../../src/ui/simulador/)) para uma **plataforma modular de simulação física, termodinâmica, computacional e visualização científica de alta precisão especializada em engenharia de refrigeração**, capaz de atender simultaneamente:

1. **Diagnóstico e operação em campo (Android + BLE):** visualização 2D técnica de altíssima nitidez e inspeção 3D PBR em corte sincronizadas com leituras ao vivo de instrumentos Bluetooth ([Elitech LMG-10W](../../src/bluetooth/elitech.ts) e [Testo 552](../../src/bluetooth/testo552.ts)).
2. **Laboratório de engenharia e ensino técnico:** simulação física contínua em tempo real de ciclos de compressão de vapor, transientes de expansão (*hunting* de VET/VEE), mapas térmicos/pressão, diagramas $\log(P)\text{–}h$, $T\text{–}s$ e indicador $P\text{–}V$.
3. **Explicação ao cliente:** modo simplificado preservado com visualização clara dos componentes internos e falhas.
4. **Expansibilidade plurianual:** arquitetura preparada para incorporar novos fluidos (incluindo $\text{CO}_2$ transcrítico R-744, sistemas em cascata, múltiplos evaporadores, degelo dinâmico, câmaras/adegas acopladas e ingestão de resultados CFD externos N3) sem refatorações estruturais.

### 1.2 Princípios Arquiteturais Inegociáveis

1. **BCCT como fonte científica soberana e independente da renderização [FATO COMPROVADO]:** Toda regra de diagnóstico, tabela de saturação, conversão barométrica e faixa de operação em [src/core/](../../src/core/) e [docs/teoria/](../../docs/teoria/) permanece intacta e auditável. A renderização **nunca** calcula propriedades termodinâmicas nem altera critérios da BCCT.
2. **Separação estrita dos níveis de fidelidade científica (N0, N1, N2 e extensibilidade N3):**
   - **N0 (Visualização ilustrativa/didática):** efeitos visuais estilizados claramente marcados como ilustrativos;
   - **N1 (Orientada a dados medidos / BCCT):** valores diretos de sensores BLE/digitados e tabelas CoolProp da BCCT;
   - **N2 (Simulação físico-matemática 0D/1D em tempo real):** conservação de massa/energia, propriedades reais CoolProp ($h, s, \rho_l, \rho_v, c_p, \mu, k$), trocadores 1D de fronteira móvel (*moving-boundary*) ou volumes de controle, queda de pressão e dinâmica ODE de *hunting* em `double` (IEEE-754);
   - **N3 (Extensibilidade para resultados CFD 2D/3D pré-calculados ou ROMs):** contrato formal para ingerir e renderizar campos volumétricos/vetoriais de simulações externas de alta fidelidade (Navier-Stokes multifásico / VOF / POD) sem pretender resolver CFD 3D completo em tempo real no smartphone.
3. **Não reinventar infraestrutura:** A engenharia própria concentra-se exclusivamente no que é estratégico (os motores científicos de refrigeração, o Render Graph 2D+3D especializado e os shaders físicos/científicos). Alocação de memória Vulkan, carregamento glTF 2.0, compressão de texturas KTX2/ASTC, *frame pacing* Android, álgebra linear e atlas MSDF usam bibliotecas consolidadas de licença permissiva.
4. **Núcleo científico portátil (C++20 → Android NDK + WebAssembly):** O núcleo físico/termodinâmico (`refrigeracao_sci_core`) não depende de Vulkan, JNI nem DOM, compilando para **ARM64 nativo** (Android) e **WASM + SIMD128** (Web/PWA/HTML offline).
5. **Preservação integral do simulador atual como fallback:** [RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) e seus renderizadores 2D permanecem 100% operacionais como fallback automático em dispositivos sem suporte Vulkan adequado, em emergência térmica severa, na Web/PWA e no HTML offline single-file ([montar.mjs](../../tools/html-offline/montar.mjs)).

---

## 2. Arquitetura Global Modular e Desacoplada

### 2.1 Visão em Cinco Camadas Isoladas

```mermaid
flowchart TD
    subgraph L1["Camada 1 — Aplicativo Preservado (Preact + Capacitor 8)"]
        UI["UI Simulador: SimulatorScreen, MiniManifoldBar, InspectionSheet, PhaseLegend"]
        BLE["Instrumentação BLE: Elitech LMG-10W (1Hz), Testo 552 (2Hz), InstrumentosService"]
        APP_OTHERS["Demais módulos intactos: Diagnóstico, Equalizar, Controladores, Carga Térmica, Wear OS"]
    end

    subgraph L2["Camada 2 — BCCT & Contratos Científicos (Independente de Renderização)"]
        BCCT["BCCT (src/core/): saturacao.ts, unidades.ts, diagnostico.ts, perfis.ts, linhaLiquido.ts"]
        MAP["DiagnosticToCircuitMapper + EquipmentPreset + ComponentInfoCatalog"]
        DATA["Base CoolProp Offline: saturacao.json + ciclo-props.bin (h, s, rho, cp, mu, k)"]
    end

    subgraph L3["Camada 3 — Núcleo Científico Portátil C++20 (refrigeracao_sci_core)"]
        TH["sci::thermo (Propriedades & Ciclos)"]
        HT["sci::heat (Trocadores 1D & Geada)"]
        FL["sci::fluid (Bifásico 1D, DeltaP, Hunting & N3 I/O)"]
        NM["sci::numerics (ODE, Newton/Brent, PCHIP/Bicúbica)"]
        GM["sci::geom (Curvas C1/C2, Cinemática 7 Compressores, Picking)"]
        SNAP["Contrato POD Versionado: ThermodynamicFieldSnapshot (ABI v1)"]
    end

    subgraph L4["Camada 4 — Motor Gráfico Vulkan Nativo C++20 (refrigeracao_vk_engine)"]
        RG["Vulkan Core + TBDR Render Graph (AVP 2022 / Vulkan 1.3 Adreno 830)"]
        VC["Vulkan Compute (Partículas 5k-50k, Mapas T/P, Campos N3)"]
        R2D["gfx::render2d (Esquemático MSDF, Gráficos log(P)-h, T-s, P-V)"]
        R3D["gfx::render3d (PBR GGX+IBL, Cortes 3D, glTF/KTX2 ASTC)"]
        SYS["Runtime Android: SwappyVk + ADPF NDK (Thermal/PerfHint) + PipelineCache"]
    end

    subgraph L5["Camada 5 — Ponte Capacitor & Fallback Universal"]
        PLUG["SimuladorVulkanPlugin (Kotlin + JNI DirectByteBuffer + SurfaceView)"]
        WASM["Build Emscripten WASM (Worker Web/PWA) -> alimenta Fallback 2D"]
        FB["Fallback Integral: MotorCanvasFrigorifico (Canvas 2D atual preservado)"]
    end

    BLE --> BCCT
    BCCT --> MAP
    UI --> MAP
    DATA --> BCCT
    DATA --> TH
    MAP -->|"Config + Leituras N1"| PLUG
    MAP -->|"Fallback Web/Legado"| WASM
    PLUG -->|"Zero-copy DirectByteBuffer"| TH
    TH <--> NM
    HT <--> NM
    FL <--> NM
    TH --> HT --> FL --> SNAP
    GM --> SNAP
    SNAP -->|"Double Buffer Lock-Free"| VC
    SNAP -->|"Double Buffer Lock-Free"| R2D
    SNAP -->|"Double Buffer Lock-Free"| R3D
    VC --> RG
    R2D --> RG
    R3D --> RG
    SYS --> RG
    PLUG <-->|"Eventos Pick / Câmera / FPS / ADPF"| UI
    WASM --> FB
    UI --> FB
```

### 2.2 Organização de Diretórios e Targets CMake

A estrutura abaixo é **100% aditiva** ao repositório atual, isolando o ecossistema C++20/Vulkan em `native/` para permitir compilação e testes unitários em host Linux (CI), Android NDK e Emscripten WASM sem acoplar ao diretório `android/`:

```text
refrigeracao/
├── src/                                  # [PRESERVADO] App Web/Preact, BCCT, BLE, Canvas 2D fallback
│   ├── core/                             # BCCT intacta
│   │   └── simulador/
│   │       ├── ...                       # Modelos, mapper e catálogos atuais preservados
│   │       └── bridge/                   # [NOVO] Contrato TS <-> ABI binária + detecção de backend
│   └── ui/simulador/
│       ├── canvas/                       # [PRESERVADO] Fallback Canvas 2D integral
│       └── native/                       # [NOVO] Adaptador React/Preact -> SimuladorVulkanPlugin
├── tools/
│   ├── gerar_tabelas.py                  # [PRESERVADO] Gera src/data/saturacao.json
│   ├── gerar_props_estendidas.py         # [NOVO] Gera tabelas CoolProp binárias compactas (h,s,rho,cp,mu,k)
│   └── gerar_atlas_msdf.py               # [NOVO] Build-time: gera atlas MSDF da fonte Atkinson + símbolos
├── native/                               # [NOVO] Plataforma C++20 independente de Android/Capacitor
│   ├── CMakeLists.txt                    # Build unificado: Host (x86_64 testes), Android NDK, Emscripten WASM
│   ├── cmake/                            # Toolchains, compilação AOT GLSL->SPIR-V (glslc + spirv-opt)
│   ├── third_party/                      # Submódulos / FetchContent pinados por hash SHA-256
│   ├── include/refsim/                   # Headers públicos C/C++20 e contratos POD (abi_v1.hpp)
│   ├── sci_core/                         # Target 1: refrigeracao_sci_core (STATIC -> NDK + WASM + Host)
│   │   ├── thermo/                       # Motor de Termodinâmica
│   │   ├── heat/                         # Motor de Transferência de Calor
│   │   ├── fluid/                        # Motor de Dinâmica dos Fluidos + leitor N3
│   │   ├── numerics/                     # Motor de Métodos Numéricos
│   │   └── geom/                         # Motor de Geometria e Cinemática
│   ├── vk_engine/                        # Target 2: refrigeracao_vk_engine (Android NDK / Linux Vulkan)
│   │   ├── rhi/                          # Device, VMA, volk, RenderGraph TBDR, Sync2, PipelineCache
│   │   ├── compute/                      # Pipelines Vulkan Compute (partículas, mapas T/P, campos N3)
│   │   ├── render2d/                     # Motor 2D Vetorial + MSDF + Gráficos log(P)-h / T-s / P-V
│   │   ├── render3d/                     # Motor 3D PBR (GGX + IBL + glTF/KTX2 + Cortes Seccionais)
│   │   └── runtime/                      # Threading, SwappyVk, ADPF NDK, ATrace, QualityDirector
│   ├── shaders/                          # GLSL 4.60 (vert/frag/comp) compilados AOT -> assets/shaders/*.spv
│   ├── wasm_bindings/                    # Target 3: refrigeracao_sci.wasm (Embind / C ABI para Web Worker)
│   └── tests/                            # Catch2/GTest: testes científicos, numéricos, golden parity BCCT, headless Vulkan
└── android/app/
    ├── build.gradle                      # externalNativeBuild -> ../../native/CMakeLists.txt + Kotlin + AGDK
    └── src/main/
        ├── java/app/refrigeracao/campo/  # [PRESERVADO] MainActivity, TaxaTela, InstrumentosService, Relogio, Ditado
        ├── kotlin/app/refrigeracao/campo/simulador/
        │   ├── SimuladorVulkanPlugin.kt  # Plugin Capacitor + negociação de capacidades + fallback
        │   ├── SimuladorSurfaceHost.kt   # SurfaceView + gestão de toque nativo + ciclo de vida
        │   └── NativeBridge.kt           # Declarações external JNI (zero-copy DirectByteBuffer)
        └── cpp/jni_entry.cpp             # Camada fina JNI conectando NativeBridge.kt -> vk_engine + sci_core
```

### 2.3 Contratos Binários POD e Versionamento de ABI (`abi_v1.hpp`)

Para eliminar serialização JSON no caminho quente e garantir isolamento entre os 7 motores, todos os dados trocados entre camadas utilizam structs C++20 `trivially_copyable` com alinhamento explícito (`alignas(16)`), tamanhos fixos e cabeçalho versionado:

- `RefSimAbiHeader`: `{ uint32_t magic; uint32_t abi_version; uint32_t struct_size; uint64_t sequence_id; }`
- `SimulationCommandPacket` (UI → Núcleo): seleção de modo (`N0/N1/N2/N3`), fluido (`uint16_t fluid_id`), configuração de compressor (`principio`, `construcao`, `rpm_ratio`), expansão (`tipo`, `orificio`, `equalizacao`, `carga_orificio`), cenário ou leituras reais N1 (`p_baixa_kpa`, `p_alta_kpa`, `t_succao_c`, `t_liquido_c`, `t_ar_retorno_c`, `t_ar_cond_c`, `dt_filtro_k`, `desnivel_m`), ritmo (`0.0`, `0.25`, `1.0`), modo visual (`2D`, `3D`, `TERMICO`, `PRESSAO`, `DIAGRAMA_PH`, `DIAGRAMA_PV`).
- `ThermodynamicFieldSnapshot` (Núcleo → Renderização, *Double-Buffered*):
  - **Vetores nodais 1D** ($N = 256$ nós ao longo de $s \in [0, 1)$, total $\approx 8\text{ KB}$): `T_c[N]`, `P_kpa[N]`, `h_kj_kg[N]`, `x_mass[N]`, `void_fraction[N]`, `vel_norm[N]`, `phase_code[N]`, `frost_mm[N]`;
  - **Pontos cardeais do ciclo** (para $\log(P)\text{–}h$ e $T\text{–}s$): estados $1, 1', 2s, 2, 2', 3, 3', 4$ (com $P, T, h, s, x$) + métricas globais ($SA_{\text{evap}}, SA_{\text{total}}, SR, CTOA, DTD, r_p, \eta_v, \text{COP}_{\text{teórico}}, \dot{m}_{\text{rel}}$);
  - **Cinemática instantânea:** ângulo $\theta$, curso do pistão, pressão normalizada do cilindro, abertura das palhetas de sucção/descarga, abertura da VET/VEE (`0..1`), temperatura sentida pelo bulbo, posição das frentes de condensação e evaporação;
  - **Flags de fidelidade e integridade:** `fidelity_level` (`N0/N1/N2/N3`), `bcct_consistent_mask`, `solver_residual`, `warnings_bitmask`.

---

## 3. Especificação dos Sete Motores Especializados

### 3.1 Motor de Termodinâmica (`sci::thermo`)

**Responsabilidade:** Fornecer propriedades termodinâmicas e de transporte contínuas, rápidas e auditáveis para todos os 26 fluidos da BCCT (e extensível a novos fluidos como R-744 transcrítico e R-438A quando aprovado).

- **Fonte de verdade (CoolProp HEOS offline):**
  - Mantém intocado [saturacao.json](../../src/data/saturacao.json) e [saturacao.ts](../../src/core/saturacao.ts).
  - Novo gerador offline `tools/gerar_props_estendidas.py` (executado em build-time com CoolProp) produz um arquivo binário compacto (`ciclo-props.bin`, ~350–600 KB para 26 fluidos **[ESTIMATIVA]**) contendo:
    1. Curvas de saturação de bolha ($Q=0$) e orvalho ($Q=1$) de $-50\,^\circ\text{C}$ a $T_{\text{crit}} - 0{,}5\text{ K}$: $P(T), h_f, h_g, s_f, s_g, \rho_f, \rho_g, c_{p,f}, c_{p,g}, \mu_f, \mu_g, k_f, k_g, \sigma$;
    2. Grade estruturada 2D em coordenadas $(\ln P, \Delta T_{\text{sup}})$ na região de vapor superaquecido e $(\ln P, \Delta T_{\text{sub}})$ na região de líquido sub-resfriado para $h, s, \rho, c_p$ (permitindo avaliação em $O(1)$ com interpolação bicúbica $C^1$, em $< 0{,}5\,\mu\text{s}$ por consulta, sem embarcar os ~15 MB do CoolProp C++ completo no APK!).
    3. Curva do domo de saturação pronta para plotagem do diagrama $\log(P)\text{–}h$ e $T\text{–}s$.
- **Regras da BCCT rigorosamente respeitadas [FATO COMPROVADO]:**
  - Misturas zeotrópicas com *glide* (R-404A, R-407C, R-448A, R-449A, R-454B, etc.): temperatura de evaporação pelo **orvalho** ($Q=1$), sub-resfriamento pela **bolha** ($Q=0$), $CTOA$ pela média bolha/orvalho, exatamente conforme [diagnostico.ts](../../src/core/diagnostico.ts#L73-L86);
  - Conversão manométrica ↔ absoluta com correção barométrica por altitude de [unidades.ts](../../src/core/unidades.ts#L15-L30).
- **Cálculos de ciclo N2:**
  - Expansão isoentálpica: $h_4 = h_3 \implies x_4 = \operatorname{clamp}\!\left(\frac{h_4 - h_{f}(P_{\text{baixa}})}{h_{g}(P_{\text{baixa}}) - h_{f}(P_{\text{baixa}})}, 0, 1\right)$;
  - Compressão real com eficiência isentrópica $\eta_{is}(r_p)$: $h_2 = h_1 + (h_{2s} - h_1)/\eta_{is}$, razão de pressões real $r_p = P_{\text{alta,abs}} / P_{\text{baixa,abs}}$, expoente politrópico efetivo $n_{\text{pol}}$ derivado do fluido real, eficiência volumétrica $\eta_v = 1 - c \cdot (r_p^{1/n_{\text{pol}}} - 1)$;
  - Métricas de ciclo: efeito frigorífico $q_e = h_1 - h_4$, trabalho específico $w = h_2 - h_1$, rejeição $q_c = h_2 - h_3$, $\text{COP} = q_e / w$.

### 3.2 Motor de Transferência de Calor (`sci::heat`)

**Responsabilidade:** Substituir as fronteiras fixas e arbitrárias de [cenario.ts](../../src/core/simulador/model/cenario.ts) (`inicioCondensacao = 0.12`, `fimEvaporacao = 0.82`) por balanços térmicos 1D fisicamente fundamentados.

- **Modelo 1D de Trocadores (Condensador e Evaporador):**
  - Combinação de **modelo de zonas móveis (*moving-boundary*)** para fechamento global rápido e **discretização em $N_t = 32\text{–}64$ volumes de controle** ao longo dos 3 passes da serpentina para produzir os perfis espaciais contínuos $T_{\text{fluido}}(s)$, $T_{\text{parede}}(s)$, $T_{\text{ar}}(s)$ e fluxo de calor local $q''(s)$;
  - **Condensador (3 zonas):** Desuperaquecimento (vapor → orvalho), Condensação (orvalho → bolha, capturando o *glide* em misturas) e Sub-resfriamento (bolha → $T_{\text{líq}}$). A sujeira nas aletas ou parada do ventilador reduz o coeficiente externo $h_{\text{ar}}$ (e portanto $UA$), deslocando fisicamente a zona de condensação, elevando $P_{\text{alta}}$, $CTOA$ e temperatura de descarga;
  - **Evaporador (2 zonas):** Ebulição bifásica ($x_4 \to 1$) e Superaquecimento ($T_{\text{orvalho}} \to T_{\text{saída}}$), acoplado à efetividade $\varepsilon\text{–NTU}$ com o ar de retorno.
- **Modelo de Formação de Geada (`FrostModel`):**
  - Reaproveita a psicrometria Hyland-Wexler já validada na BCCT ([psicrometria.ts](../../src/core/cargaTermica/psicrometria.ts)) para determinar o ponto de orvalho do ar ambiente $T_{\text{dp,ar}}$;
  - Quando $T_{\text{parede}}(s) < 0\,^\circ\text{C}$ e $T_{\text{parede}}(s) < T_{\text{dp,ar}}$, calcula taxa de deposição de geada $d\delta_{\text{geada}}/dt$ e resistência térmica adicional $\delta_{\text{geada}} / k_{\text{geada}}$, alimentando tanto a queda de $UA$ quanto a espessura visual de gelo em shader 2D/3D (evaporador, sucção ou filtro obstruído).

### 3.3 Motor de Dinâmica dos Fluidos (`sci::fluid`)

**Responsabilidade:** Modelar escoamento bifásico 1D, perdas de carga, dinâmica de dispositivos de expansão e prover a interface de extensibilidade para dados CFD N3.

- **Escoamento Bifásico 1D e Fração de Vazio:**
  - Converte título mássico $x(s)$ em **fração de vazio volumétrica $\alpha_v(s)$** via correlação de Zivi ou Rouhani-Axelsson:
    $$\alpha_v = \left[1 + \frac{1-x}{x}\left(\frac{\rho_v}{\rho_l}\right)^{2/3}\right]^{-1}$$
  - Calcula velocidade média real do líquido ($u_l$) e do vapor ($u_v$) pela conservação de massa $\dot{m} = \rho_l u_l (1-\alpha_v) A = \rho_v u_v \alpha_v A$, com mapeamento monotônico documentado para escala visual (sem distorcer a ordem física: vapor rápido, líquido denso mais lento);
  - Classifica o regime local de escoamento (bolhas, intermitente/*slug*, anular, névoa/seco) usando critério baseado em velocidade mássica $G$ e título $x$ (mapa simplificado de Wojtan-Ursenbacher-Thome / Taitel-Dukler), controlando a morfologia das partículas na GPU.
- **Perda de Carga e *Flash Gas* na Linha de Líquido:**
  - Totalmente coerente com [linhaLiquido.ts](../../src/core/linhaLiquido.ts): $\Delta P = \rho_l g \Delta z + \Delta P_{\text{atrito}} + \Delta P_{\text{filtro}}$. Quando $P(s) < P_{\text{bolha}}(T_{\text{líq}})$, o solver calcula automaticamente o surgimento físico de *flash gas* ($x > 0$) no filtro secador ou antes da válvula, sem precisar de booleano artificial!
- **Dinâmica dos Dispositivos de Expansão (VET, VEE, Capilar, Orifício Fixo):**
  - **VET (dinâmica real de *hunting*):** Resolve o sistema de EDOs acopladas:
    $$\tau_{\text{bulbo}} \frac{dT_{\text{bulbo}}}{dt} = T_{\text{sucção}}(t) - T_{\text{bulbo}}(t)$$
    $$A_{\text{ef}} = f\!\left(P_{\text{bulbo}}(T_{\text{bulbo}}) - P_{\text{eq}} - P_{\text{mola}}\right), \quad \dot{m}_{\text{VET}} = C_d A_{\text{ef}} \sqrt{2 \rho_l \Delta P}$$
    com distinção física entre equalização interna ($P_{\text{eq}} = P_{\text{evap,entrada}}$) e externa ($P_{\text{eq}} = P_{\text{evap,saída}}$). Quando o orifício está superdimensionado (carga $< 70\%$, ganho de malha excessivo + atraso $\tau_{\text{bulbo}}$), o **efeito *hunting* emerge naturalmente da equação diferencial**, com a fase da abertura adiantada em relação à frente de evaporação!
  - **VEE:** Controlador PID discreto de superaquecimento acionando motor de passo (0–500 passos) com histerese e taxa máxima de passos/s.
  - **Capilar / Orifício fixo:** Correlação de vazão dependente de $\Delta P$ e sub-resfriamento na entrada (com bloqueio sônico / *choked flow* em duas fases).
- **Extensibilidade N3 (`IN3FieldProvider`):**
  - Define um formato binário padronizado (`RefSimN3Volume` — cabeçalho de metadados + malha/grade 2D/3D estruturada ou *snapshots* de Reduced-Order Models / POD em `fp16`), permitindo que no futuro simulações CFD multifásicas externas (OpenFOAM, ANSYS Fluent, etc.) sejam importadas como módulos de cena e renderizadas em tempo real via Vulkan Compute (linhas de corrente, isossuperfícies, cortes térmicos 3D) **sem executar solvers Navier-Stokes 3D no smartphone**.

### 3.4 Motor de Métodos Numéricos (`sci::numerics`)

**Responsabilidade:** Fornecer base matemática determinística, estável e livre de alocações no passo de simulação.

- **Aritmética:** `double` (IEEE-754 64 bits) em todo cálculo científico na CPU/WASM; conversão para `float` / `fp16` somente na fronteira do `ThermodynamicFieldSnapshot` enviado à GPU.
- **Interpolação sem artefatos:**
  - 1D: **PCHIP** (*Piecewise Cubic Hermite Interpolating Polynomial* — Fritsch-Carlson) sobre $\ln P$ vs. $1/T$, garantindo monotonicidade estrita (evitando oscilações espúrias perto do ponto crítico ou em tabelas com *glide*);
  - 2D: Interpolação bicúbica Hermite $C^1$ sobre grades $(\ln P, \Delta T)$ para garantir continuidade de derivadas termodinâmicas ($\partial h/\partial T = c_p$) necessárias à convergência de Newton-Raphson.
- **Solvers Não-Lineares:** Método de Brent (garantia de convergência com *bracketing*) como fallback seguro para Newton-Raphson amortecido (*damped Newton* com proteção contra passos fora do domínio físico).
- **Integradores Temporais:**
  - Passo fixo determinístico `dt_phys = 1/60 s` (ou `1/120 s` para transientes rápidos) com acumulador limitado (*clamp* anti-espiral da morte em pausas);
  - **RK4 clássico** para dinâmica não-rígida (bulbo, frentes de evaporação, cinemática) e **BDF1/BDF2 (Euler Implícito / Rosenbrock 2ª ordem)** para acoplamento rígido parede térmica + geada + pressão, garantindo estabilidade incondicional mesmo em câmera lenta ou aceleração temporal.
- **Validação interna:** Todos os passos monitoram resíduo de conservação de massa/energia e sanitizam `NaN`/`Inf` com fallback seguro.

### 3.5 Motor de Geometria e Cinemática (`sci::geom`)

**Responsabilidade:** Unificar a definição geométrica 2D e 3D do circuito e dos componentes, eliminando divergências entre física, desenho e *hit-testing*.

- **Trajeto Paramétrico $C^1/C^2$:** Substitui a amostragem com média móvel de cantos de [RefrigerationCanvas.tsx:106-123](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx#L106-L123) por splines/arcos tangentes exatos $C^1$ (comprimento de arco pré-integrado analiticamente), servindo tanto o esquemático 2D quanto a geração procedural de tubos 3D varridos (*swept meshes* com *Rotation Minimizing Frames* / quadros de Bishop).
- **Cinemática Exata dos 7 Compressores e 4 Expansões:**
  - Alternativo (biela-manivela exata + diagrama indicador $P(\theta), V(\theta)$ usando $r_p$ e $n_{\text{pol}}$ reais do `sci::thermo`);
  - Scroll (involuta exata de círculo $\mathbf{r}(\phi) = a(\cos\phi + \phi\sin\phi, \sin\phi - \phi\cos\phi)$ extrudada em 3D com órbita sem rotação e câmaras crescentes/decrescentes de pressão);
  - Parafuso (rotores macho/fêmea helicoidais sincronizados);
  - Rotativo de pistão rolante (excêntrico + palheta deslizante com mola);
  - Palhetas deslizantes (alcance exato rotor-estator);
  - Linear (oscilação harmônica acionada por bobina, amplitude proporcional à demanda);
  - Centrífugo (impelidor em rotação escalada + voluta difusora);
  - Expansões (diafragma arqueado + agulha + mola na VET; rotor de passo + fuso na VEE; pistão no orifício fixo; hélice no capilar).
- **Picking e Planos de Corte:** Raycasting exato (3D) e consultas AABB/BVH (2D/3D) em C++ retornando os mesmos `IdAlvo` esperados por [ComponentInspectionSheet.tsx](../../src/ui/simulador/components/ComponentInspectionSheet.tsx#L40-L48) (`compressor`, `expansao`, `bulbo`, `sonda_SC`, etc.).

### 3.6 Motor de Renderização 2D Vulkan (`gfx::render2d`)

**Responsabilidade:** Renderizar o esquemático técnico 2D e os gráficos científicos em tempo real na resolução nativa QHD+ ($1440\times 1440$ em retrato ou $3120\times 1440$ em paisagem) a 120 FPS, **eliminando definitivamente os gargalos G1 (cap DPR=2) e G2 (pico de repintura de zoom de 9,8–26,4 ms)** identificados na Etapa 01.

- **Primitivas Vetoriais em GPU:**
  - Tubulações, curvas em U, aletas e contornos desenhados via *instanced quads/ribbons* com distância assinada analítica (SDF) no *fragment shader* (`fwidth()` para antialiasing perfeito independente do zoom de $1\times$ a $16\times$);
  - Cor e gradiente do fluido amostrados diretamente de uma **Textura 1D (`R16G16B16A16_SFLOAT`)** atualizada a partir do `ThermodynamicFieldSnapshot`, alternando em tempo real (sem recriar geometria!) entre: **Estado Físico**, **Mapa Termográfico ($T$)** e **Mapa de Pressão ($P$)**.
- **Tipografia Vetorial Infinita via MSDF:**
  - Atlas **MSDF (Multi-Channel Signed Distance Field)** gerado em build-time (`msdf-atlas-gen`) da fonte `Atkinson Hyperlegible Next` + conjunto de símbolos técnicos ($\Delta, \text{°C}, \mu, \text{CO}_2$, setas).
  - Rótulos com halo legível sob luz solar renderizados em 1 único *draw call* instanciado, com **custo constante $< 0{,}2\text{ ms}$ [ESTIMATIVA]** em qualquer escala de zoom — zero re-rasterização de glifos!
- **Gráficos Científicos em Tempo Real (sub-viewport ou aba dedicada):**
  - **Diagrama $\log(P)\text{–}h$ vivo:** domo de saturação (bolha + orvalho) do fluido ativo, linhas de iso-título, polígono do ciclo ($1\to 2\to 3\to 4$) reagindo em tempo real ao manifold BLE ou aos controles do Laboratório;
  - **Diagrama Indicador $P\text{–}V$:** laço termodinâmico do cilindro sincronizado ao ponto do pistão (especialmente didático em câmera lenta);
  - **Osciloscópio de tendências BLE:** curvas contínuas de $P_{\text{alta}}, P_{\text{baixa}}, SA, SR$ e vácuo logarítmico (ring buffer GPU sem alocação de DOM/SVG).

### 3.7 Motor de Renderização 3D PBR Vulkan (`gfx::render3d`)

**Responsabilidade:** Entregar visualização 3D fisicamente baseada de engenharia industrial para inspeção interna de componentes e do circuito completo, com foco em clareza técnica sob condições de campo (tema Escuro AMOLED e tema Clean de alto contraste).

- **Pipeline de Iluminação PBR Mobile:**
  - **Forward+ simplificado** (sem *G-Buffer* pesado, preservando MSAA 4× nativo *on-tile* na GMEM de 12 MB da Adreno 830);
  - **BRDF Metallic-Roughness Cook-Torrance (GGX)** com correção de multiespalhamento (*Kulla-Conty* / aproximação de Fdez-Agüera para evitar escurecimento de cobre e aço polido em alta rugosidade);
  - **IBL (Image-Based Lighting):** 1 *irradiance/prefiltered environment cubemap* técnico neutro em KTX2 (ASTC/BC6H ou RGB9E5/R11G11B10F) + 1 luz direcional principal + 1 luz de recorte (*rim light* para legibilidade de silhuetas metálicas em corte). Sombras suaves opcionais (1 *shadow map* PCF 1024×1024 apenas em Tier 3);
  - **Materiais especializados:** cobre brasado, latão usinado, aço fundido semi-hermético, alumínio anodizado de aletas, vidro translúcido do visor (Fresnel + reflexo especular), óleo de cárter e geada procedural (modulação de *albedo/roughness/normal* guiada por `frost_mm[s]` do `sci::heat`);
  - **Sobreposição de Mapas Térmicos/Pressão sobre Malha 3D:** Modo "Termografia 3D" que mistura ou substitui o *albedo* das tubulações/componentes por LUT perceptualmente uniforme (*Ironbow* / *Cividis* acessível a daltonismo) lida do campo nodal `T_c[s]` / `P_kpa[s]`, preservando iluminação especular para manter percepção de relevo 3D!
- **Visualização Interna / Corte Seccional:**
  - Malhas de engenharia em **glTF 2.0 (`.glb`)** otimizadas com `meshoptimizer` (LODs garantindo triângulos $\ge 4$ pixels conforme diretriz da Qualcomm Adreno);
  - Suporte combinado a: **(a)** carcaças com janelas de corte limpas pré-modeladas + tampas hachuradas e **(b)** plano de corte interativo em shader (`dot(worldPos, clipPlane.xyz) + clipPlane.w < 0 -> discard`) para explorar seções transversais ao vivo.
  - **Composição modular de ativos:** Em vez de modelar 21 compressores inteiros duplicados, compor dinamicamente **3 carcaças** (hermética, semi-hermética, aberta + motor/polia/correia) × **7 subconjuntos mecânicos internos** + **4 módulos de expansão** + **trocadores/acessórios parametrizados**.

---

## 4. Arquitetura Vulkan Graphics e Vulkan Compute (Otimizada para Adreno 830)

### 4.1 Perfis Vulkan, Extensões e Alinhamento com Android 15/16

**[FATO COMPROVADO]** Conforme a documentação oficial do Android NDK (`developer.android.com/ndk/guides/graphics/android-vulkan-profile`) e o guia oficial da Qualcomm Adreno (`docs.qualcomm.com`):

- **Piso Mínimo Obrigatório (Compatibilidade):** **Android Vulkan Profile (AVP) 2022** (Vulkan 1.1 core + `VK_KHR_create_renderpass2`, `VK_KHR_maintenance2`, `shaderInt16`, `VK_ANDROID_external_memory_android_hardware_buffer`). Dispositivos que não satisfaçam o piso mínimo acionam automaticamente o fallback Canvas 2D sem erro ao usuário.
- **Caminho Otimizado (Galaxy S25 Ultra — Adreno 830, Vulkan 1.3/1.4):** Detecção em runtime de:
  - `VK_KHR_synchronization2` (barreiras precisas e legíveis);
  - `VK_KHR_timeline_semaphore` (sincronização limpa entre Compute, Transfer e Graphics);
  - `VK_KHR_shader_float16_int8` + `VK_KHR_16bit_storage` (aritmética `fp16` nos shaders gráficos, reduzindo pressão de registradores GPR na Adreno 830);
  - `VK_EXT_present_timing` (quando disponível, complementando `SwappyVk`);
  - `VK_PIPELINE_CREATE_LINK_TIME_OPTIMIZATION_BIT_EXT` (quando suportado em builds release).
- **Pre-Rotation Obrigatória no Android:** Aplicar `VkSurfaceCapabilitiesKHR::currentTransform` diretamente na matriz de projeção dos shaders (em vez de deixar o SurfaceFlinger rotacionar a imagem de swapchain), evitando cópia extra em memória de largura de banda crítica em QHD+ 120 Hz.

### 4.2 Render Graph TBDR Otimizado para os 12 MB de GMEM da Adreno 830

**[FATO COMPROVADO]** A GPU Adreno 830 utiliza arquitetura **TBDR (*Tile-Based Deferred Rendering*)** com 3 fatias (*slices*) compartilhando **12 MB de GMEM/cache L2 de altíssima largura de banda**. O principal inimigo de desempenho e bateria em TBDR é o *flush/resolve* desnecessário entre GMEM e LPDDR5X.

Portanto, o **Render Graph** da engine seguirá rigorosamente as diretrizes oficiais da Qualcomm:

```mermaid
flowchart LR
    subgraph COMP["Fase 1 — Compute Pass (Separado de Graphics)"]
        C1["Compute 1: Atualiza Textura 1D de Campo T/P/x/alpha"]
        C2["Compute 2: Advecção & Culling de Partículas (SSBO Ping-Pong -> IndirectDrawBuffer)"]
        C3["Compute 3 (Opcional N3): Interpolação de Campo Volumétrico CFD"]
    end

    subgraph SYNC["Barreira Única (VK_KHR_synchronization2)"]
        B1["COMPUTE_SHADER_WRITE -> VERTEX_INPUT / INDIRECT_READ / FRAGMENT_SAMPLED"]
    end

    subgraph RP["Fase 2 — Render Pass Único TBDR (GMEM 12 MB, Subpasses Fundidos)"]
        SP0["Subpass 0: Geometria 3D PBR Opaca + 2D Vetorial (MSAA 4x on-tile, Depth Transient)"]
        SP1["Subpass 1: Partículas Instanciadas (DrawIndirect) + Vidro/Transparências + Geada"]
        SP2["Subpass 2: Tonemapping (ACES Filmic) + Overlay 2D MSDF + Gráficos P-h/P-V -> Resolve Swapchain"]
    end

    C1 --> B1
    C2 --> B1
    C3 --> B1
    B1 --> SP0
    SP0 -->|"Input Attachment / GMEM (Zero LPDDR5X)"| SP1
    SP1 -->|"Input Attachment / GMEM (Zero LPDDR5X)"| SP2
```

**Regras de ouro implementadas no Render Graph:**
1. **Separação estrita Compute → Graphics:** Todos os *dispatches* de Compute executam em bloco **antes** do Render Pass principal, com uma única barreira `VkMemoryBarrier2` (sem alternar Compute/Graphics no meio do quadro — recomendação explícita da Qualcomm para evitar *flushes* internos).
2. **Anexos transitórios na GMEM:** `Depth/Stencil` (`D24_UNORM_S8_UINT` ou `D32_SFLOAT`) e buffer de cor `MSAA 4x` usam `VK_IMAGE_USAGE_TRANSIENT_ATTACHMENT_BIT` + memória `VK_MEMORY_PROPERTY_LAZILY_ALLOCATED_BIT`, com `loadOp = CLEAR/DONT_CARE` e `storeOp = DONT_CARE` — **zero bytes de depth ou MSAA trafegam para a LPDDR5X!**
3. **Subpasses fundíveis (*Merged Subpasses*):** Em vez de quebrar o pós-processamento e os overlays 2D em novos *render passes* (o que forçaria gravar e reler 3120×1440 px na RAM), o *tonemapping* + MSDF + gráficos científicos executam como subpass final ou resolve direto no mesmo *render pass* (verificável no Snapdragon Profiler via métrica *Rendering Stages*).
4. **UBWC preservado:** Layouts de imagem sempre específicos (`VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL`, `COLOR_ATTACHMENT_OPTIMAL`, evitando `GENERAL` fora de storage images Compute).

### 4.3 Arquitetura de Vulkan Compute

O pipeline de **Vulkan Compute** é utilizado apenas onde há paralelismo massivo genuíno (mantendo o solver termodinâmico N2 na CPU em `double`):

| Kernel Compute (`.comp` → SPIR-V) | Entradas | Saídas | Escala-Alvo | Benefício Real |
|---|---|---|---|---|
| `field_lut_update.comp` | `ThermodynamicFieldSnapshot` (UBO/SSBO ~8 KB) | Textura 1D/2D filtrada (`RGBA16F`: $T_{\text{norm}}, P_{\text{norm}}, x, \alpha_v$) + suavização causal | 256–1024 texels | Elimina recálculo por CPU de tabelas visuais e degradês de cor. |
| `particles_advect.comp` | SSBO Partículas (ping-pong) + Textura de Campo + Frustum/Máscaras | SSBO Partículas atualizado + `VkDrawIndirectCommand` compactado (somente visíveis) | 5.000 a 50.000 partículas (bolhas, gotículas, ar nas aletas, névoa) | Zero transferência CPU↔GPU por quadro; *frustum culling* e transição líquido↔bolha↔filete em GPU. |
| `n3_volume_slice.comp` *(extensão futura N3)* | Buffer 3D/2D `fp16` de resultado CFD/ROM importado + plano de corte | Textura 2D de corte térmico/velocidade ou partículas de linhas de corrente | $128^3$ ou $256^2$ células | Viabiliza exploração interativa em tempo real de resultados CFD externos N3 na Adreno 830. |

### 4.4 Pipeline de Shaders (GLSL 4.60 → SPIR-V AOT)

- **Compilação 100% AOT em build-time:** O CMake compila todos os arquivos `.vert`, `.frag`, `.comp` (GLSL 4.60) usando `glslc` (fornecido no NDK/Vulkan SDK) + `spirv-opt -O`, embarcando apenas binários `.spv` otimizados em `assets/shaders/`.
- **Zero `libshaderc` no APK:** Economiza ~4–6 MB no binário e elimina travamentos de compilação GLSL em runtime.
- **Reflexão em build-time (`SPIRV-Reflect`):** Um utilitário de build gera headers C++ com layouts de *descriptor sets* e *push constants*, eliminando erros manuais de *binding mismatch* entre C++ e GLSL.
- **`VkPipelineCache` persistente:** Serializado em disco (`context.cacheDir/vk_pipeline_cache.bin`, invalidado automaticamente por `pipelineCacheUUID` + `vendorID` + `deviceID` + versão do app) para abertura quase instantânea a partir da segunda execução.

---

## 5. Seleção Criteriosa de Bibliotecas Consolidadas (O Que Reaproveitar vs. O Que Construir)

Para viabilizar a **Alternativa C** com sustentabilidade de longo prazo, o projeto adota **bibliotecas C/C++ focadas, maduras, de licença permissiva e já comprovadas em Android NDK (incluindo alinhamento ELF 16 KB)**, evitando reinventar infraestrutura de baixo nível:

| Componente de Infraestrutura | Biblioteca Recomendada | Licença | Escopo / Uso | Por Que Não Reinventar |
|---|---|---|---|---|
| **Carregamento Vulkan** | **volk** | MIT | Meta-loader dinâmico de funções Vulkan (`vkGetDeviceProcAddr`) | Elimina overhead de salto pelo loader do Android em cada chamada Vulkan e integra-se a `SwappyVk_setFunctionProvider`. |
| **Memória GPU** | **VMA (`VulkanMemoryAllocator`)** | MIT | Sub-alocação, pools dedicados, *transient memory*, *staging ring buffers* | Gerenciar tipos de memória Vulkan, alinhamento e fragmentação manualmente é propenso a leaks e bugs sutis de driver. |
| **Frame Pacing Android** | **AGDK Frame Pacing (`SwappyVk`)** | Apache 2.0 | Sincronização de apresentação com SurfaceFlinger / Choreographer a 60/90/120 Hz | Resolve *jitter* e filas descontroladas do swapchain Android com manutenção oficial do Google. |
| **Álgebra Linear** | **GLM** (header-only) | MIT | Vetores, matrizes 4×4, quatérnios, projeção Vulkan (`GLM_FORCE_DEPTH_ZERO_TO_ONE`) | Padrão da indústria, sintaxe idêntica ao GLSL, suporte a NEON/SIMD e compatível com Emscripten WASM. |
| **Modelos 3D (glTF 2.0)** | **fastgltf** (ou **cgltf**) | MIT | Leitura ultrarrápida de arquivos `.glb` / glTF 2.0 em C++20 | Evita escrever parser JSON/binário glTF e valida extensões PBR (`KHR_materials_transmission`, `KHR_mesh_quantization`). |
| **Otimização de Malhas** | **meshoptimizer** | MIT | Descompressão leve, cache de vértices, geração de LODs (build-time + runtime mínimo) | Reduz tamanho de `.glb` em ~60–75% e melhora aproveitamento de cache de vértices da Adreno 830. |
| **Texturas Comprimidas** | **KTX-Software (`libktx`)** | Apache 2.0 | Carregamento `.ktx2` + transcodificação Basis Universal → **ASTC** nativo | ASTC reduz tráfego de memória em ~6–8× na Adreno 830; um único arquivo `.ktx2` atende qualquer GPU. |
| **Tipografia MSDF** | **msdf-atlas-gen** *(somente build-time)* | MIT | Gera 1 atlas PNG/KTX2 + JSON de métricas da fonte `Atkinson Hyperlegible Next` | Zero dependência de FreeType/HarfBuzz no runtime; texto vetorial perfeito de $1\times$ a $16\times$ no zoom. |
| **Reflexão de Shaders** | **SPIRV-Reflect** *(somente build-time)* | Apache 2.0 | Inspeciona `.spv` no build para gerar metadados de descritores | Elimina divergências C++ ↔ GLSL sem custo no binário final. |
| **Álgebra / Solvers densos (opcional)** | **Eigen** *(ou rotinas internas enxutas)* | MPL-2.0 | Somente se modelos 1D/N3 demandarem sistemas lineares maiores ($> 16\times 16$) | Evitar inflar tempo de compilação: começar com rotinas próprias enxutas (Thomas/TDMA para sistemas tridiagonais 1D!) e adotar Eigen apenas sob demanda real. |
| **Testes C++ & Profiling** | **Catch2** *(testes)* + **Tracy** *(debug only)* + **Vulkan Validation Layers** *(debug only)* | BSL-1.0 / BSD-3 / Apache 2.0 | Testes unitários em CI host Linux; profiling de CPU/GPU em builds de depuração | Garantem qualidade e ausência de *undefined behavior* ou erros de sincronização Vulkan antes do release. |

### O Que É Desenvolvido sob Medida (Diferencial Proprietário da Plataforma)
1. Os **5 motores científicos de engenharia de refrigeração** (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`) e sua ponte auditável com a BCCT;
2. O **Render Graph TBDR Vulkan** otimizado para 2D vetorial + 3D PBR em corte + gráficos científicos ($\log(P)\text{–}h$, $T\text{–}s$, $P\text{–}V$) em uma única passada GMEM;
3. Os **shaders físicos/científicos especializados** (mudança de fase, geada procedural, termografia calibrada, partículas multifásicas em Compute).

---

## 6. Compartilhamento do Núcleo Científico: C++20 Nativo (Android NDK) ↔ WebAssembly (WASM)

Uma das maiores forças desta arquitetura refinada é **evitar duplicação da física entre Android nativo e Web/PWA/HTML offline**.

### 6.1 Isolamento Estrito de `refrigeracao_sci_core`

O target CMake `refrigeracao_sci_core` é compilado como biblioteca estática **100% agnóstica de plataforma**:
- **Permitido:** C++20 padrão (`<span>`, `<array>`, `<cmath>`, `<concepts>`, `<bit>`), `GLM` (matemática), headers `include/refsim/abi_v1.hpp`;
- **Proibido:** qualquer inclusão de `<vulkan/vulkan.h>`, `<jni.h>`, `<android/*>`, threads do SO, sistema de arquivos direto (tabelas entram como `std::span<const std::byte>` em memória) ou exceções não tratadas na fronteira ABI (`-fno-exceptions` opcional para reduzir binário WASM/NDK, usando `std::expected` / códigos de erro explícitos);
- **Determinismo numérico:** Flags de compilação estritas sem `-ffast-math` (preservando semântica IEEE-754 e `NaN`/`Inf` explícitos), garantindo reprodutibilidade entre host Linux x86_64, Android ARM64 e WebAssembly!

### 6.2 Matriz de Compilação Tripla (Um Código-Fonte, Três Alvos)

| Alvo de Compilação | Toolchain | Arquitetura / Flags | Consumidor |
|---|---|---|---|
| **1. Android Nativo** | Android NDK **r28+ LTS** (Clang) + CMake | `arm64-v8a` (NEON), C++20, **alinhamento ELF 16 KB** (padrão no NDK r28+, ver Seção 8.4), `-O3` | `librefrigeracao_sim.so` (Vulkan Engine + Plugin Capacitor) |
| **2. Web / PWA / Fallback** | Emscripten (`emcc`) + CMake | `wasm32` + `-msimd128` + Web Worker (e opção `SINGLE_FILE=1` para [montar.mjs](../../tools/html-offline/montar.mjs)) | Modo Web/PWA, HTML offline e fallback Canvas 2D enriquecido com física N2 |
| **3. Host Linux CI** | Clang/GCC x86_64 + CMake | C++20 + `-fsanitize=address,undefined` em builds de teste | Suíte `ctest` (Catch2), validação cruzada contra CoolProp e *golden parity* com a BCCT |

### 6.3 Garantia de Independência e Paridade com a BCCT

**[FATO COMPROVADO]** A BCCT atual em `src/core/` (TypeScript) é auditada pela suíte Vitest (ex.: diferença $< 0{,}35\text{ K}$ em [saturacao.test.ts](../../tests/saturacao.test.ts)) e segue a regra de ouro de [docs/teoria/README.md](../../docs/teoria/README.md#L5): nenhuma fórmula ou faixa muda sem aprovação expressa do Júlio.

Para preservar 100% essa governança:
1. **A BCCT TypeScript continua executando o diagnóstico oficial do app** (`calcular()`, `indicadores()`, `hipoteses()`, `alertas()`, `srNaValvula()`, `cargaTermica/*`);
2. **Testes automáticos de paridade cruzada (*Golden Parity Tests*) no CI:** Um conjunto canônico de casos (26 fluidos × pressões × altitudes × 7 cenários) é avaliado tanto pela BCCT TypeScript quanto por `refrigeracao_sci_core` (C++ nativo e WASM), exigindo divergência **$\le 10^{-4}\text{ K}$** em $T_{\text{sat}}$ (bolha/orvalho), **$\le 10^{-4}\text{ kPa}$** em pressão barométrica e **100% de concordância** na classificação de cenário/alertas;
3. **Sem estado oculto:** Se a BCCT informar leituras medidas N1 (ex.: manifold Elitech), o `sci::thermo` fixa os pontos medidos como condições de contorno prioritárias e sinaliza na interface quais valores são **medidos (N1)** e quais são **calculados pelo modelo (N2)**.

---

## 7. Integração Nativa com Capacitor 8, Ciclo de Vida Android e Preservação do Fallback

### 7.1 Arquitetura do Plugin `SimuladorVulkanPlugin` (Kotlin + JNI)

O repositório já utiliza **Kotlin** no módulo [relogio/](../../relogio/app/build.gradle) e registra plugins customizados em [MainActivity.java:45-48](../../android/app/src/main/java/app/refrigeracao/campo/MainActivity.java#L45-L48) (`TaxaTelaPlugin`, `DitadoPlugin`, `RelogioPlugin`, `SegundoPlanoPlugin`). O novo plugin segue exatamente o mesmo padrão arquitetural:

- **Registro:** `registerPlugin(SimuladorVulkanPlugin.class)` na `MainActivity` (preservando 100% os 4 plugins existentes e o `InstrumentosService`).
- **Estratégia de Apresentação do `SurfaceView` (resolvendo os problemas clássicos de Capacitor + Native View):**
  - **Modo Principal — Viewport Nativo Expandido (Overlay/Sheet sobre o `CoordinatorLayout` de [activity_main.xml](../../android/app/src/main/res/layout/activity_main.xml)):**
    - Na visualização embutida dentro da tela rolável do Diagnóstico/Laboratório, o usuário vê o cartão do simulador (com prévia rápida ou fallback Canvas 2D) e toca em **"Abrir Motor Vulkan (2D/3D)"** (ou abre direto ao entrar no Laboratório em tela dedicada);
    - O plugin anexa um `SurfaceView` dedicado em tela cheia/ancorada (sem scroll concorrente!), com **gestos de toque (órbita 3D, pinça 1×–16×, arrasto, toque em peça) capturados diretamente no `SurfaceView.onTouchEvent()`** em Kotlin/C++ — eliminando o atraso de ida e volta pela bridge JS;
    - A barra superior de telemetria (`MiniManifoldBar`) e o cartão de inspeção (`ComponentInspectionSheet`) podem operar em duas modalidades limpas: **(a)** faixa superior/inferior fixa do WebView com o `SurfaceView` ocupando o retângulo central sem sobreposição (*split layout*, zero transparência/hole-punching) ou **(b)** HUD mínimo nativo + retorno de `onPick(targetId)` para abrir a `Folha` Preact de inspeção.
  - **Por que evitar *hole-punching* com scroll concorrente:** Mover um `SurfaceView` nativo acompanhando `scrollY` de um `WebView` Chromium gera dessincronização visual de 1–2 quadros (*jitter*) e quebra efeitos de sombra/borda arredondada do CSS. O **layout dividido fixo ou modo expandido** garante nitidez QHD+, zero artefatos e latência mínima de toque.

### 7.2 Ponte JNI Zero-Copy e Comunicação Assíncrona

```mermaid
sequenceDiagram
    participant UI as Preact UI / BLE (WebView)
    participant P as SimuladorVulkanPlugin (Kotlin)
    participant JNI as jni_entry.cpp (DirectByteBuffer)
    participant PHY as Physics Thread (C++20 sci_core, 60Hz)
    participant REN as Render Thread (Vulkan Graphics+Compute, 120Hz)

    UI->>P: capabilities() [1x na inicialização]
    P-->>UI: { supported: true, vulkan: "1.3", avp2022: true, abi: 1, tier: 3 }
    UI->>P: openSession(config) / pushTelemetry(bleFrame)
    P->>JNI: writeCommandBuffer(directByteBuffer) [1 chamada JNI]
    JNI->>PHY: Enfileira SimulationCommandPacket (SPSC Lock-Free)
    loop Passo fixo 16,67 ms (60 Hz)
        PHY->>PHY: Resolve N2 (thermo + heat + fluid + geom)
        PHY->>REN: Publica ThermodynamicFieldSnapshot (Atomic Double-Buffer Swap)
    end
    loop VSync 8,33 ms (120 Hz via SwappyVk) ou 0 Hz em Pausa
        REN->>REN: Compute (partículas/LUT) -> Barrier2 -> TBDR RenderPass (GMEM)
        REN->>REN: SwappyVk_queuePresent() + APerformanceHint_reportActualWorkDuration()
    end
    Note over P,UI: Toque no SurfaceView -> Raycast C++ -> Evento pick(alvoId)
    REN-->>P: onPickResult("compressor") / onMetrics(1Hz)
    P-->>UI: notifyListeners("simEvent", { tipo: "pick", id: "compressor" })
```

**Regras estritas de desempenho da ponte:**
- **Zero chamada JNI por partícula ou por vértice:** apenas 1 escrita em `ByteBuffer.allocateDirect()` quando o estado muda (1 Hz BLE ou interação do usuário);
- **Zero chamada `notifyListeners()` a 120 Hz para o WebView:** telemetria de FPS, temperatura ADPF e estado do ciclo é enviada ao WebView em cadência moderada (1–2 Hz) para atualizar a `MiniManifoldBar` e o contador de cadência sem acordar o reconciliador Preact a 120 Hz!

### 7.3 Ciclo de Vida Android e Coexistência com BLE / Wear OS

| Evento Android (`MainActivity` / `SurfaceHolder`) | Ação no Motor Vulkan (`vk_engine`) | Ação no BLE (`InstrumentosService`) e BCCT |
|---|---|---|
| `surfaceCreated` / `surfaceChanged` | Cria/recria `VkSurfaceKHR` + `VkSwapchainKHR` com *pre-rotation*; notifica `SwappyVk` | Nenhuma interrupção |
| `onResume` | Retoma Physics Thread e Render Thread; reaplica taxa de atualização (`TaxaTelaPlugin` + `Surface.setFrameRate()`) | Mantém coleta BLE e ponte Wear OS |
| Pausa (`velocidade == 0`) e sem gesto | Entra em **Modo Ocioso 0 FPS** (*on-demand*): renderiza 1 quadro estático e suspende *Choreographer* (LTPO cai para 1–10 Hz) | Continua ativo |
| `onPause` / `onStop` (ex.: tela bloqueada em campo) | **Suspende 100% da GPU e da Physics Thread**, faz `vkDeviceWaitIdle()` e libera *swapchain* | **`InstrumentosService` (`connectedDevice` + `WakeLock`) continua lendo Elitech/Testo e gravando em IndexedDB sem interferência** |
| `onTrimMemory(RUNNING_LOW / UI_HIDDEN)` | Persiste `VkPipelineCache`, libera texturas 3D de presets inativos e pools staging VMA | Intocado |
| `onConfigurationChanged` (rotação retrato ↔ paisagem) | Recria *swapchain* com novo `currentTransform` e aspecto sem destruir `sci_core` nem estado de cena | Intocado |
| `surfaceDestroyed` / `onDestroy` | Destrói pipelines, buffers VMA, `SwappyVk`, `VkDevice`, `VkInstance` em ordem reversa exata | Intocado |

### 7.4 Preservação Integral do Simulador Canvas 2D como Fallback

O componente [RefrigerationCanvas.tsx](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) **não é removido nem degradado**. Um seletor de backend (`SimulatorViewport.tsx`) decide automaticamente:
1. **Vulkan Nativo (`SimuladorVulkanPlugin`)**: ativo quando em Android nativo + `capabilities().supported === true` + usuário não forçou modo 2D clássico + não houve crash/device-lost recorrente;
2. **Fallback Canvas 2D (`MotorCanvasFrigorifico`)**: ativado de forma transparente (e opcionalmente alimentado pelo `refrigeracao_sci.wasm` em Web Worker para também se beneficiar do solver N2!) em:
   - Navegador Web / PWA;
   - Arquivo HTML offline único ([tools/html-offline/montar.mjs](../../tools/html-offline/montar.mjs));
   - Dispositivos Android sem Vulkan 1.1 / AVP 2022 ou em blocklist de driver;
   - APKs anteriores ao `APK_MINIMO` do plugin (quando o usuário recebe apenas OTA web);
   - Modo Economia de Energia / Emergência Térmica (`ATHERMAL_STATUS_SEVERE` persistente);
   - Preferência explícita do técnico em `Ajustes › Simulador`.

---

## 8. Gerenciamento Avançado de Memória, Paralelismo, *Frame Pacing*, Energia e Temperatura

### 8.1 Arquitetura Multi-Thread (4 Threads sem Contenção)

1. **Thread UI / Main (Android Looper + WebView):** Eventos de interface, BLE, BCCT e controle de lifecycle. Nunca bloqueia esperando GPU (`vkDeviceWaitIdle` só em destruição/pause).
2. **Thread de Física (`RefSim-Physics`, prioridade normal):** Executa `refrigeracao_sci_core` em passo fixo (`60 Hz` padrão, `120 Hz` em transientes rápidos) e publica `ThermodynamicFieldSnapshot` via *double-buffer* atômico (`std::atomic<uint32_t>`).
3. **Thread de Renderização (`RefSim-Render`, prioridade elevada, registrada no ADPF):** Aguarda `SwappyVk` / VSync, lê o snapshot mais recente + interpolação temporal $\alpha$, grava *command buffers* Vulkan (`frames-in-flight = 2`), submete Compute → Graphics e apresenta.
4. **Thread Async IO / Asset Staging (`RefSim-IO`, prioridade baixa):** Decodifica `.glb` (`fastgltf`), transcodifica `.ktx2` → ASTC (`libktx`) e envia para a GPU via fila de transferência / *staging ring buffer* VMA sem travar a Thread de Renderização.

### 8.2 *Frame Pacing* Estável a 60 / 90 / 120 Hz

- **Integração oficial com AGDK `SwappyVk` [FATO COMPROVADO]:**
  - Usa `SwappyVk_setFunctionProvider()` apontando para os ponteiros carregados pelo `volk`;
  - Configura `SwappyVk_setSwapIntervalNS()` conforme a escolha do usuário em [taxaTela.ts](../../src/ui/taxaTela.ts) (`8_333_333 ns` para 120 Hz, `11_111_111 ns` para 90 Hz, `16_666_667 ns` para 60 Hz);
  - Suporte complementar a `VK_EXT_present_timing` (extensão oficial Khronos documentada pelo Android em 2026) quando exposta pelo driver da Adreno 830;
  - Mantém *frames-in-flight* = **2** e *swapchain images* = **3** (*triple buffering* controlado), equilibrando suavidade com baixa latência de toque (*touch-to-photon* alvo $\le 25\text{ ms}$ **[ESTIMATIVA]**).

### 8.3 ADPF Nativo (NDK C API) — Controle Energético e Térmico Proativo

**[FATO COMPROVADO]** O Android NDK oferece acesso direto em C++ (sem cruzar JNI) às duas APIs fundamentais do **Android Dynamic Performance Framework (ADPF)**:

1. **Performance Hint API (`<android/performance_hint.h>`, API 33+):**
   - Cria uma sessão (`APerformanceHint_createSession`) associando os TIDs de `RefSim-Render` e `RefSim-Physics` com `targetDurationNanos = 8_333_333` (a 120 Hz);
   - Ao final de cada quadro, chama `APerformanceHint_reportActualWorkDuration()`, permitindo ao escalonador do kernel Linux/Snapdragon 8 Elite ajustar os *clocks* dos núcleos Oryon exatamente ao necessário — evitando *over-boosting* térmico desnecessário quando o quadro leva apenas 2 ms, e prevenindo *dropped frames* quando a cena fica mais densa.
2. **Thermal API (`<android/thermal.h>`, API 30/31+):**
   - Consulta `AThermal_getThermalHeadroom(10)` (previsão para 10 s à frente) e `AThermal_getThermalHeadroomThresholds()` a cada 2 segundos (respeitando *rate-limit* da API);
   - Alimenta o **`QualityDirector`**, que executa degradação progressiva com **histerese temporal (15 s)** para nunca oscilar visualmente:

| Tier | Condição Térmica (ADPF) / Hardware | Resolução Interna (DRS) | Taxa Alvo | MSAA & Sombras | Partículas Compute |
|---|---|---|---|---|---|
| **Tier 3 (Ultra)** | Flagship (S25 Ultra / Adreno 830), `headroom < 0.70`, `status == NONE` | `1.0×` QHD+ nativa | **120 Hz** | MSAA 4× on-tile + 1 shadow map 1024 | Até 20.000 |
| **Tier 2 (Sustentado)** | `headroom 0.70–0.85` ou `status == LIGHT` ou P95 $> 7{,}8\text{ ms}$ | `0.85×` (escala suave) | **90 Hz** (ou 60 Hz) | MSAA 2× on-tile, sem shadow map | Até 8.000 |
| **Tier 1 (Equilibrado)** | Intermediário (AVP 2022) ou `headroom 0.85–0.95` / `MODERATE` | `0.72×` | **60 Hz** | Sem MSAA (FXAA/SDF AA) | Até 3.000 |
| **Tier 0 (Proteção / Fallback)** | `headroom >= 0.95` / `SEVERE+` ou sem AVP 2022 | 2D nativo / Canvas 2D | **60 Hz → 30 Hz** | Somente 2D técnico (0% carga 3D) | 240–500 |

- **Economia AMOLED & LTPO:** Fundo `#000000` puro no tema Escuro (pixels desligados) + **0 FPS quando pausado ou estático**, crucial para técnicos trabalhando sob sol direto (brilho de 2600 nits já pressiona fortemente o orçamento térmico do Galaxy S25 Ultra).

### 8.4 Gerenciamento Avançado de Memória e Alinhamento Obrigatório de 16 KB (Android 15/16)

**[FATO COMPROVADO]** Conforme especificação oficial do Android 15/16 (`developer.android.com/guide/practices/page-sizes`), todas as bibliotecas nativas `.so` compiladas para Android 15+ devem suportar **páginas de memória de 16 KB** (alinhamento ELF `2**14`):
- **Compilação obrigatória:** Usar **Android NDK r28+ LTS** (que alinha ELF em 16 KB por padrão) ou NDK r27 com `-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON` + `-Wl,-z,max-page-size=16384`; o projeto já utiliza AGP `8.13.0` (acima do mínimo `8.5.1`).
- **Disciplina de alocação no C++20:** Nunca assumir `PAGE_SIZE == 4096`; usar `sysconf(_SC_PAGESIZE)` quando necessário; alinhar pools customizados a 16 KB; zerar/liberar memória de buffers grandes ao sair do simulador.
- **Orçamento de Memória GPU/RAM (VMA) [ESTIMATIVA]:**
  - **Pool Estático (Device Local):** Malhas glTF otimizadas + atlas MSDF + IBL cubemap + texturas ASTC (~25–45 MB no Tier 3);
  - **Pool Dinâmico (Host Visible + Coherent / ReBAR):** UBOs por quadro × 2 *frames-in-flight* + ring buffer de staging (~4–8 MB);
  - **Pool Compute (Device Local):** SSBOs ping-pong de partículas + texturas de campo 1D/2D (~4–12 MB);
  - **Anexos Transitórios (Lazily Allocated na GMEM):** Depth + MSAA 4× (**0 MB na LPDDR5X** se suportado pelo driver Adreno);
  - **Teto total do simulador Vulkan:** **$\le 90\text{ MB}$ RSS/PSS em Tier 3** e **$\le 45\text{ MB}$ em Tier 1**, evitando pressão de memória sobre o WebView e sobre o `InstrumentosService`.

### 8.5 Orçamento-Alvo de 120 FPS ($8{,}33\text{ ms}$) no Samsung Galaxy S25 Ultra (Condicionado à Validação Empírica)

> [!WARNING]
> **Natureza Estimativa [ESTIMATIVA]:** A tabela abaixo define **metas de orçamento a serem auditadas empiricamente** no Samsung Galaxy S25 Ultra físico (Snapdragon 8 Elite / Adreno 830 / QHD+ 3120×1440) com **Perfetto (`ATrace`)**, **Android GPU Inspector (AGI)** e **Snapdragon Profiler**. **Não representa medições já executadas.**

| Fase do Quadro (Execução em Pipeline CPU ∥ GPU) | Orçamento-Alvo [ESTIMATIVA] | Instrumento de Validação Real |
|---|---:|---|
| Input touch nativo (`SurfaceView`) + atualização câmera/picking | $\le 0{,}3\text{ ms}$ | `ATrace` (`RefSim::Input`) no Perfetto |
| Physics Thread (60 Hz assíncrono — fora do caminho crítico de 120 Hz) | $\le 0{,}4\text{ ms}$ / passo | `ATrace` (`RefSim::PhysicsStep`) |
| Gravação de *command buffers* Vulkan (`RefSim-Render`, `volk`, draw indirect) | $\le 1{,}2\text{ ms}$ | `ATrace` (`RefSim::RecordCmd`) |
| **Total CPU na Thread de Renderização** | **$\le 1{,}8\text{ ms}$** | Perfetto + `APerformanceHint` |
| GPU — Fase 1: Vulkan Compute (`field_lut` + `particles_advect` 20k) | $\le 0{,}5\text{ ms}$ | `VkQueryPool` Timestamp + Snapdragon Profiler |
| GPU — Fase 2 / Subpass 0: 3D PBR + 2D SDF (MSAA 4× GMEM) | $\le 3{,}2\text{ ms}$ | AGI + Snapdragon Profiler (*Rendering Stages*) |
| GPU — Fase 2 / Subpasses 1–2: Partículas + Vidro + MSDF + $\log(P)\text{–}h$ + Resolve | $\le 1{,}3\text{ ms}$ | AGI + confirmação de **0 GMEM unresolve/store extras** |
| **Total GPU por quadro (folga térmica de ~40% sobre $8{,}33\text{ ms}$)** | **$\le 5{,}0\text{ ms}$** | `VkQueryPool` + AGI (P95 $\le 6{,}5\text{ ms}$, P99 $\le 8{,}0\text{ ms}$) |
| Folga de apresentação (`SwappyVk` / SurfaceFlinger / jitter) | $\sim 2{,}0\text{–}3{,}3\text{ ms}$ | `SwappyStats` + Perfetto *FrameTimeline* |

---

## 9. Estratégia de Compatibilidade, Fallback e Distribuição (APK Nativo + OTA Web)

### 9.1 Matriz de Compatibilidade Android (`minSdk 24` a `targetSdk 36`)

| Classe de Dispositivo | API Android | Suporte Vulkan | Experiência Entregue |
|---|---|---|---|
| **Flagships modernos** (ex.: Galaxy S25 Ultra, Snapdragon 8 Elite / Gen 2–3, Dimensity 9300+) | API 33–36 | Vulkan 1.3/1.4 + AVP 2022/2025 + ADPF completo | **Motor Vulkan Nativo (Tier 3 / 120 Hz alvo)** com 2D MSDF, 3D PBR, Compute 20k partículas, gráficos tempo real |
| **Intermediários modernos** (Adreno 6xx/7xx, Mali-G68/G78/Immortalis) | API 29–35 | Vulkan 1.1+ (AVP 2022) | **Motor Vulkan Nativo (Tier 1–2 / 60–90 Hz)** com DRS automático e qualidade adaptada |
| **Legados / GPUs sem AVP 2022 ou em blocklist de driver** (Mali-T8xx, PowerVR antigas, Adreno 4xx/5xx com driver buggy) | API 24–29 | Sem AVP 2022 ou driver instável | **Fallback automático Canvas 2D atual (`MotorCanvasFrigorifico`)** + opcional `refrigeracao_sci.wasm` |
| **Web / PWA / HTML Offline (`Simulador-de-Refrigeracao.html`)** | Navegador | N/A | **Canvas 2D atual + `refrigeracao_sci.wasm`** (mesma precisão científica N2 em 100% offline) |

**Decisão explícita de ABIs Android:**
- **`arm64-v8a` (obrigatório):** cobre 100% dos smartphones Android modernos (incluindo Galaxy S25 Ultra e exigência Google Play);
- **`armeabi-v7a` (não incluir código Vulkan 32-bit por padrão):** dispositivos 32-bit legados possuem drivers Vulkan historicamente instáveis e pouca RAM; neles o plugin retorna `supported: false` e o app utiliza automaticamente o fallback Canvas 2D, economizando ~40% no tamanho do APK sem sacrificar compatibilidade!

### 9.2 Convivência Inteligente entre OTA Web (`@capgo/capacitor-updater`) e Atualizações de APK Nativo

**[FATO COMPROVADO]** Hoje [vite.config.ts:30](../../vite.config.ts#L30) controla a compatibilidade do OTA via `APK_MINIMO = 25` e [.github/workflows/apk.yml](../../.github/workflows/apk.yml) publica o ZIP no ramo `atualizacoes` e o APK em GitHub Releases.

Na Alternativa C refinada, adotaremos uma **Estratégia Dual com Negociação de ABI (`REF_SIM_ABI_VERSION`)**:

1. **O que continua sendo entregue instantaneamente por OTA Web (SEM obrigar novo APK):**
   - Toda a UI Preact, telas de campo, temas Escuro/Clean/New;
   - Toda a BCCT (`src/core/`), faixas, matriz de falhas, controladores, diagramas elétricos, textos e presets;
   - **Dados científicos e ativos data-driven compatíveis com a ABI atual:** atualizações em `ciclo-props.bin` (novos fluidos!), novos presets de equipamento, novos modelos `.glb`/`.ktx2` carregados por caminho de arquivo do bundle OTA e parâmetros de materiais/LUTs térmicas;
   - Atualizações no fallback Canvas 2D e no build `refrigeracao_sci.wasm`.
2. **O que exige novo APK (via GitHub Releases + `APK_MINIMO` ou negociação graciosa):**
   - Alterações no código C++20 de `librefrigeracao_sim.so`, shaders SPIR-V que mudem layouts de descritores ou incremento de `REF_SIM_ABI_VERSION`.
3. **Política de Negociação Sem Quebra (Zero Lockout em Campo):**
   - O bundle web OTA **não** precisa bloquear usuários em APKs anteriores toda vez que houver evolução gráfica: na abertura, o JS consulta `SimuladorVulkan.capabilities()` → `{ abiVersion, features }`:
     - Se `abiVersion` coincide: ativa todos os recursos Vulkan correspondentes;
     - Se o APK do técnico estiver desatualizado para um recurso novo (ex.: `abiVersion` antigo ou plugin ausente): usa o subset suportado ou faz fallback limpo para o Canvas 2D e exibe um aviso discreto não-bloqueante ("Há uma versão nova do APK com melhorias no motor gráfico Vulkan"), preservando 100% do trabalho de campo do técnico!
4. **Impacto estimado no CI/CD (`.github/workflows/apk.yml`) [ESTIMATIVA]:**
   - Adicionar setup de Android NDK r28 LTS + CMake + cache de build nativo (ccache/Gradle cache) + Emscripten (para WASM);
   - Adicionar etapa obrigatória de verificação `llvm-objdump` / `zipalign -c -P 16` garantindo alinhamento ELF de 16 KB em todos os `.so`;
   - Executar `ctest` (suíte C++20 científica e de paridade BCCT) antes de empacotar o APK;
   - Impacto estimado no tamanho do APK `arm64-v8a`: **+4 a +10 MB** inicialmente (engine Vulkan + `volk`/VMA/`SwappyVk`/`libktx` + atlas MSDF + `ciclo-props.bin`), escalando para **+10 a +18 MB** quando todos os modelos 3D `.glb` + texturas ASTC estiverem embutidos **[ESTIMATIVA]**.

---

## 10. Plano de Implementação Incremental e Critérios Rigorosos de Validação

Cada etapa entrega um marco independente, testável e reversível atrás de *feature flag*, **sem nunca interromper o funcionamento do aplicativo em produção**:

| Etapa | Escopo Técnico | Critérios Objetivos de Validação (Go / No-Go) | Estratégia de Reversão (Rollback) |
|---|---|---|---|
| **Etapa 02 — Baseline Empírico + Núcleo Científico C++20 (`refrigeracao_sci_core`) & WASM** | 1. Coletar baseline real no Galaxy S25 Ultra (ensaio de [simulador-120hz.md](../../docs/simulador-120hz.md));<br>2. Criar `tools/gerar_props_estendidas.py` (CoolProp → `ciclo-props.bin`);<br>3. Implementar os 5 motores científicos C++20 (`thermo`, `heat`, `fluid`, `numerics`, `geom`) + contrato `abi_v1.hpp`;<br>4. Compilar para Host Linux (`ctest`), Android NDK r28 (`arm64-v8a` 16 KB) e Emscripten WASM (Worker). | **Científica:** Paridade $\le 10^{-4}\text{ K}$ vs. `saturacao.ts` nos 26 fluidos; erro vs. CoolProp $< 0{,}3\%$ em $h, s$ e $< 0{,}005$ em $x_4$; conservação de energia $|q_c - (q_e + w)|/q_c < 10^{-4}$; ODE de *hunting* estável por 10.000 passos.<br>**Computacional:** Passo N2 completo $< 0{,}4\text{ ms}$ (P95) em ARM64 e $< 1{,}0\text{ ms}$ em WASM; zero vazamentos sob ASan/UBSan; 100% dos 500+ testes Vitest intactos. | Flag `SIM_SOLVER_N2 = false` mantém 100% do código atual; `native/sci_core` completamente isolado sem tocar na BCCT. |
| **Etapa 03 — Fundação Vulkan RHI + Plugin Capacitor + Motor 2D Vetorial/MSDF + ADPF/SwappyVk** | 1. Implementar `vk_engine/rhi` (`volk`, VMA, AVP 2022, Render Graph TBDR, `VkPipelineCache`, *pre-rotation*, `SwappyVk`, ADPF NDK);<br>2. Criar `SimuladorVulkanPlugin.kt` + `SurfaceView` + JNI `DirectByteBuffer`;<br>3. Implementar `gfx::render2d` (esquemático completo em GPU SDF + atlas MSDF `Atkinson Hyperlegible Next` + mapas térmicos/pressão);<br>4. Verificação automática de fallback Canvas 2D. | **Gráfica (S25 Ultra físico, QHD+):** P95 $\le 5{,}5\text{ ms}$, P99 $\le 8{,}0\text{ ms}$ a 120 FPS; **zero pico de zoom** ($1\times\to 16\times$ sem queda abaixo de 115 FPS); zero erros em Vulkan Validation Layers (debug); `zipalign -c -P 16` aprovado.<br>**Integração:** BLE (Elitech + Testo), Wear OS e `InstrumentosService` em tela bloqueada sem nenhuma regressão; fallback Canvas 2D verificado em Web/PWA e aparelho legado. | Feature flag em `Ajustes` + `capabilities()` reverte instantaneamente para `RefrigerationCanvas.tsx` (Canvas 2D intacto). |
| **Etapa 04 — Vulkan Compute (Partículas Multifásicas & Mapas) + Gráficos Científicos em Tempo Real** | 1. Implementar kernels Compute (`field_lut_update.comp`, `particles_advect.comp` com `vkCmdDrawIndirect`, 5k–20k partículas com transição líquido→bolha→anular→névoa guiada por $\alpha_v$);<br>2. Implementar gráficos GPU em tempo real: **Diagrama $\log(P)\text{–}h$** com domo CoolProp vivo, **Diagrama $P\text{–}V$** do compressor e tendências BLE. | **Científica:** Pontos $(h, P)$ do diagrama $\log(P)\text{–}h$ validados numericamente contra CoolProp em 6 presets × 7 cenários.<br>**Gráfica (S25 Ultra):** Compute pass $\le 0{,}6\text{ ms}$; frame total P95 $\le 6{,}5\text{ ms}$ a 120 FPS com 15.000 partículas; zero *pipeline stalls* anormais no Snapdragon Profiler. | Chave de camada Compute/Gráficos desativável; fallback para partículas reduzidas/Tier 1 ou Canvas 2D. |
| **Etapa 05 — Motor 3D PBR Vulkan (`gfx::render3d`) + Protótipo Vertical (Compressor Alternativo & VET em Corte)** | 1. Pipeline PBR GGX + IBL (KTX2/ASTC) + `fastgltf` + `meshoptimizer` + MSAA 4× *on-tile* na GMEM + corte seccional + termografia 3D;<br>2. Entregar os 2 primeiros modelos 3D industriais em corte: **Compressor Alternativo** (pistão/biela/palhetas/óleo/cárter acionados por $r_p$ real) e **VET em corte** (diafragma/agulha/mola/jato/bulbo/cartucho). | **Gráfica (S25 Ultra QHD+):** 120 FPS sustentáveis em Tier 3 (P95 $\le 7{,}5\text{ ms}$, P99 $\le 8{,}33\text{ ms}$); **0 stores de MSAA/Depth em LPDDR5X** confirmados no Snapdragon Profiler/AGI; PSS adicional $\le 90\text{ MB}$.<br>**Térmica:** Ensaio contínuo de 15 min em uso real (com BLE ativo) demonstrando atuação suave do ADPF (Tier 3 → Tier 2 sem travamento nem queda brusca). | Modo 3D é *opt-in* por componente/aba; desativá-lo preserva integralmente o motor 2D Vulkan e o fallback Canvas 2D. |
| **Etapa 06 — Expansão Completa do Parque 3D (7 Compressores × 3 Construções, 4 Expansões, Serpentinas e Acessórios)** | Modelagem modular e integração dos demais 6 princípios de compressor (Scroll 3D, Parafuso, Rotativo, Palhetas, Linear, Centrífugo), 3 carcaças, VEE/Capilar/Orifício Fixo, condensador/evaporador aletados com geada procedural e acessórios comerciais. | Cobertura 100% dos 6 presets e 21 combinações de compressor; orçamento de ativos $\le 300\text{ KB}$/módulo `.glb` + ASTC; triângulos médios $\ge 4$ px em LODs; picking 3D com 100% de paridade com `ComponentInfoCatalog`. | Ativos 3D versionados individualmente; qualquer componente sem malha 3D cai automaticamente para a vista 2D Vulkan. |
| **Etapa 07 — Extensibilidade Avançada (N3 CFD Viewer, $\text{CO}_2$ Transcrítico, Múltiplos Evaporadores)** | 1. Implementar `IN3FieldProvider` + `n3_volume_slice.comp` para visualização interativa de resultados CFD 2D/3D pré-computados (OpenFOAM/ROM);<br>2. Expandir `sci::thermo`/`sci::heat` (sob aprovação prévia nas fichas BCCT!) para ciclos $\text{CO}_2$ transcríticos (R-744 / *gas cooler*) e sistemas multi-evaporador. | Aprovação expressa de cada nova regra científica na BCCT ([docs/teoria/](../../docs/teoria/)); ingestão N3 sem impacto no tempo de boot e dentro do orçamento de memória $\le 120\text{ MB}$. | Módulos opcionais desacoplados via *feature flags* e carregamento sob demanda. |

---

## 11. Limitações do Ambiente Remoto, Quadro Epistemológico e Próximo Passo

### 11.1 Limitações do Ambiente Remoto (Registradas com Transparência)

**[FATO COMPROVADO]** Conforme verificado na VM remota (`Linux devbox 6.18.65 x86_64`, 4 vCPUs, 15 GiB RAM):
- **Sem Galaxy S25 Ultra físico nem GPU Adreno 830:** nenhuma medição real de FPS, *frame pacing*, consumo elétrico, aquecimento ou *thermal throttling* foi realizada;
- **Sem Android NDK nem Emscripten instalados nesta etapa** (por restrição obrigatória de não instalar dependências nem alterar configurações);
- **Sem instrumentos BLE físicos (Elitech LMG-10W / Testo 552):** validações de concorrência BLE + Vulkan deverão ocorrer em dispositivo físico a partir da Etapa 03.

### 11.2 Resumo Epistemológico

| Classificação | Elementos Principais desta Especificação |
|---|---|
| **[FATO COMPROVADO]** | Estrutura atual do repositório `juliofernandesfreitas/refrigeracao`, Capacitor 8.3.7, `minSdk 24`/`targetSdk 36`, AGP `8.13.0`, OTA `@capgo/capacitor-updater`, módulo Kotlin Wear OS, BCCT em `src/core/`, ausência de código Vulkan/3D atual; requisito oficial Android 15/16 de alinhamento ELF **16 KB** (NDK r28+); especificações oficiais de **AVP 2022/2025**, **SwappyVk**, **`VK_EXT_present_timing`**, **ADPF NDK (`APerformanceHint` / `AThermal`)**, **`ATrace`** e diretrizes oficiais da **Qualcomm Adreno** (subpasses fundidos em GMEM, `TRANSIENT_ATTACHMENT`, separação Compute/Graphics, *pre-rotation*, ASTC, `fp16`, triângulos $\ge 4$ px); licenças permissivas das bibliotecas selecionadas (`volk`, VMA, GLM, `fastgltf`, `meshoptimizer`, `libktx`, `msdf-atlas-gen`, `SwappyVk`, `SPIRV-Reflect`, Catch2). |
| **[HIPÓTESE]** | Capacidade do Render Graph TBDR (Compute separado + Render Pass único em GMEM 12 MB) atingir $\le 5{,}0\text{ ms}$ de GPU em QHD+ 120 Hz na Adreno 830 com 20.000 partículas e 3D PBR em corte; eliminação completa do pico de latência de zoom via MSDF + SDF 2D; eficácia da histerese ADPF de 15 s sob sol direto em campo. |
| **[ESTIMATIVA]** | Decomposição do orçamento de `8,33 ms` ($\le 1{,}8\text{ ms}$ CPU Render, $\le 0{,}4\text{ ms}$ Physics, $\le 5{,}0\text{ ms}$ GPU); latência *touch-to-photon* $\le 25\text{ ms}$; tamanho de `ciclo-props.bin` (~350–600 KB); footprint de memória ($\le 90\text{ MB}$ Tier 3, $\le 45\text{ MB}$ Tier 1); impacto no tamanho do APK (+4–10 MB inicial, +10–18 MB com parque 3D completo); orçamento $\le 300\text{ KB}$ por módulo `.glb`. |

---

> [!IMPORTANT]
> **Aguardando sua revisão e autorização expressa:** Esta especificação arquitetural (`02-Proposta-Arquitetural-Vulkan-Nativo.md`) conclui o refinamento da **Alternativa C** sem qualquer alteração no repositório Git.  
> Caso aprove esta arquitetura, indique por favor se autoriza o início da **Etapa 02** (geração das tabelas estendidas CoolProp + implementação e testes do núcleo científico portátil `refrigeracao_sci_core` em C++20/WASM com paridade validada contra a BCCT, mantendo 100% da interface e do Canvas 2D intactos).
