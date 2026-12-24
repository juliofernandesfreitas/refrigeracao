# 10 — Coordenação entre Agentes e Estratégia de Entregas Incrementais

**Objetivo deste documento:** Alinhar a coordenação entre agentes de IA (**ChatGPT**, **Claude Code**, **OpenAI Codex** e **Google Antigravity**) em torno de uma **estratégia de entregas incrementais orientadas a valor utilizável**, preservando integralmente a arquitetura aprovada (**Alternativa C Refinada** em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)) e o histórico do repositório.

> [!IMPORTANT]
> **Princípio Estratégico Central:**  
> **A primeira versão utilizável não dependerá da conclusão dos cinco motores científicos.**  
> O simulador Vulkan evoluirá por marcos funcionais (`V0.1` → `V0.2` → `V0.3` → `V0.4` → `V1.0`), conectando inicialmente os novos motores gráficos à **BCCT existente** ([`src/core/`](../../src/core/)) enquanto os cinco motores científicos em C++20/WASM são integrados de maneira progressiva e validada.

---

## 1. Mapa de Entregas Incrementais (`V0.1` a `V1.0`)

| Versão | Marco de Entrega | Escopo Funcional | Dependência Científica | Relação com o Plano ([`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md)) |
|---|---|---|---|---|
| **V0.1** | **Prova de Conceito Vulkan funcional** | Pilha nativa ponta a ponta validada no Galaxy S25 Ultra (QHD+ 120 Hz): Plugin Capacitor, Kotlin `2.2.21`, JNI (`DirectByteBuffer`), C++20, NDK r28+ (ELF 16 KB), CMake, `SurfaceView`, inicialização Vulkan, `capabilities()`, cena 2D SDF + cena 3D PBR mínimas, Vulkan Compute (10.000 partículas), `SwappyVk`, ADPF dinâmico, lifecycle Android, `VK_ERROR_DEVICE_LOST` e fallback para Canvas 2D. | Nenhuma (cenas sintéticas de validação técnica; zero alteração na BCCT). | **Etapa 02B** (precedida pelo baseline da **Etapa 02A**). |
| **V0.2** | **Simulador 2D Vulkan utilizando a BCCT existente** *(1ª versão utilizável)* | Substituição progressiva da renderização 2D por GPU (`gfx::render2d` + MSDF + Compute multifásico) com zoom/pan nativos em QHD+ 120 Hz, mantendo todos os modos atuais (Laboratório, Ao vivo BLE Elitech LMG-10W / Testo 552, Wear OS e fallback Canvas 2D). | **BCCT existente** ([`src/core/`](../../src/core/)) via ponte de estado — **não depende dos 5 motores científicos em C++20**. | Parte gráfica 2D antecipada antes da conclusão integral da Etapa 03. |
| **V0.3** | **Expansão gráfica 3D** | Ativação do motor 3D PBR (`gfx::render3d`: GGX + IBL + KTX2/ASTC + `fastgltf` + `meshoptimizer`), corte seccional e termografia 3D nos componentes prioritários (ex.: Compressor Alternativo e VET em corte) com expansão gradual do parque 3D. | **BCCT existente** (e eventuais módulos científicos já disponíveis), mantendo compatibilidade total com BLE/Wear OS. | Evolução gráfica 3D sobre a base validada em V0.1/V0.2. |
| **V0.4** | **Integração progressiva dos motores científicos** | Introdução incremental dos motores científicos portáteis em C++20/WASM (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom` + `ciclo-props.bin`) por trás de `abi_v1.hpp`, com validação de paridade ($\le 10^{-4}\text{ K}$ vs. [`saturacao.ts`](../../src/core/saturacao.ts)) e erro $< 0{,}3\%$ vs. CoolProp. | Transição gradual e verificada da BCCT TypeScript para `refrigeracao_sci_core` (sem interromper V0.2/V0.3). | Execução progressiva da **Etapa 03** integrada às entregas V0.2/V0.3. |
| **V1.0** | **Consolidação dos sete motores** | Plataforma completa unificando os **7 motores especializados** (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`, `gfx::render2d`, `gfx::render3d`), 2D MSDF + gráficos $\log(P)\text{–}h$ e $P\text{–}V$ em tempo real, parque 3D PBR completo, níveis N0/N1/N2 consolidados e extensibilidade pronta para N3. | **7 motores consolidados** (núcleo C++20/WASM + `ciclo-props.bin` + BCCT preservada como referência soberana). | Consolidação das **Etapas 03 a 06** e preparação para **Etapa 07**. |

---

## 2. Regras de Coordenação entre Agentes

1. **Branch e integridade:** todo trabalho ocorre exclusivamente na branch `feat/simulador-vulkan`, sem merge direto na `main` sem autorização expressa.
2. **Preservação arquitetural:** a arquitetura de 7 motores desacoplados definida em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) e as decisões em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) permanecem válidas; apenas a ordem de entrega de valor ao usuário é desacoplada para que `V0.2` e `V0.3` já sejam utilizáveis com a BCCT atual.
3. **Preservação do app e fallback:** em todas as versões (`V0.1` a `V1.0`), o simulador Canvas 2D atual, a BCCT, o BLE (`InstrumentosService`, Elitech LMG-10W, Testo 552) e o Wear OS (`relogio/`) devem permanecer 100% operacionais.
4. **Checkpoints obrigatórios:** antes de avançar de uma versão para a seguinte (`V0.1` → `V0.2` → `V0.3` → `V0.4` → `V1.0`), atualizar [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md), [`07-BENCHMARKS.md`](./07-BENCHMARKS.md), [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md) e [`09-HANDOFF.md`](./09-HANDOFF.md).
