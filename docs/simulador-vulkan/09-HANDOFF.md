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

## 2. Arquitetura Aprovada

**Alternativa C Refinada** — especificada em detalhe em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md):
- **7 motores especializados desacoplados:**
  1. `sci::thermo` (termodinâmica, propriedades CoolProp offline em `ciclo-props.bin`, ciclo real N2, misturas com glide);
  2. `sci::heat` (trocadores 1D de zonas móveis/volumes de controle + geada acoplada à psicrometria);
  3. `sci::fluid` (escoamento bifásico 1D, fração de vazio $\alpha_v$, perda de carga/flash gas, EDO real de *hunting* na VET, interface `IN3FieldProvider` para resultados CFD N3 externos);
  4. `sci::numerics` (`double` IEEE-754 sem `-ffast-math`, PCHIP, bicúbica $C^1$, Brent/Newton, RK4 e BDF1/BDF2);
  5. `sci::geom` (trajeto $C^1/C^2$, cinemática exata dos 7 compressores × 3 construções e 4 expansões, raycast/picking);
  6. `gfx::render2d` (esquemático 2D vetorial SDF em GPU + atlas MSDF `Atkinson Hyperlegible Next` + mapas térmicos/pressão + gráficos $\log(P)\text{–}h$, $P\text{–}V$ e tendências BLE);
  7. `gfx::render3d` (PBR Metallic-Roughness GGX + IBL KTX2/ASTC + MSAA 4× *on-tile* na GMEM de 12 MB da Adreno 830 + cortes seccionais + termografia 3D).
- **Núcleo científico portátil (`refrigeracao_sci_core`):** C++20 compilado para **Android NDK (`arm64-v8a`, ELF 16 KB)**, **Emscripten WASM (`wasm32` + SIMD128)** e **Host Linux x86_64 (`ctest`)**.
- **Vulkan Graphics + Vulkan Compute:** perfil mínimo **AVP 2022** (Vulkan 1.1+), caminho otimizado Vulkan 1.3/1.4 (Adreno 830), Render Graph TBDR com separação Compute → Graphics, subpasses fundidos, anexos transitórios em GMEM, *pre-rotation*, shaders GLSL 4.60 → SPIR-V AOT, `VkPipelineCache` persistente.
- **Bibliotecas consolidadas (ADR-002):** `volk`, `VMA`, `AGDK SwappyVk`, `GLM`, `fastgltf`/`cgltf`, `meshoptimizer`, `libktx`, `msdf-atlas-gen` (build-time), `SPIRV-Reflect` (build-time), `Catch2`, `Tracy` (debug).
- **Ponte Capacitor 8:** `SimuladorVulkanPlugin.kt` + `SurfaceView` em layout dividido fixo/expandido (sem *hole-punching* em scroll) + JNI zero-copy (`DirectByteBuffer`) + ADPF NDK (`APerformanceHint` + `AThermal`).
- **Níveis científicos:** N0 (ilustrativo), N1 (medido/BCCT), N2 (simulação física 0D/1D tempo real) e extensibilidade contratual N3 (CFD/ROM externo).

---

## 3. Etapa Atual e Última Atividade Concluída

- **Etapa atual:** Transição pós-especificação (**Etapa 01 e Etapa 01.5 concluídas**).
- **Última atividade concluída:** Criação da branch `feat/simulador-vulkan` a partir de `main` (`3cd7f5e`), publicação dos 10 documentos do protocolo permanente em `docs/simulador-vulkan/` com preservação integral dos relatórios de auditoria e arquitetura e links 100% relativos ao repositório.
- **Próxima etapa planejada (NÃO iniciada / aguardando autorização):** **Etapa 02** — Baseline empírico no S25 Ultra + gerador de tabelas estendidas CoolProp + implementação e validação de `refrigeracao_sci_core` (C++20 / WASM).

---

## 4. Branch e Commit de Referência

- **Branch de trabalho:** `feat/simulador-vulkan`
- **Commit base na `main`:** `3cd7f5e` (`Diagrama elétrico gráfico em mais 7 Full Gauge, 2º lote (#120)`)
- **Commit inicial desta branch:** commit de publicação de `docs/simulador-vulkan/` (consultar `git log -n 2 --oneline` na branch `feat/simulador-vulkan` após o push).

---

## 5. Arquivos Criados, Modificados ou Removidos

- **Criados (exclusivamente em `docs/simulador-vulkan/`):**
  1. `docs/simulador-vulkan/00-CONTEXTO-PROJETO.md`
  2. `docs/simulador-vulkan/01-AUDITORIA-ARQUITETURAL.md`
  3. `docs/simulador-vulkan/02-ARQUITETURA-VULKAN.md`
  4. `docs/simulador-vulkan/03-PLANO-IMPLEMENTACAO.md`
  5. `docs/simulador-vulkan/04-ESTADO-ATUAL.md`
  6. `docs/simulador-vulkan/05-DECISOES-TECNICAS.md`
  7. `docs/simulador-vulkan/06-VALIDACAO-E-TESTES.md`
  8. `docs/simulador-vulkan/07-BENCHMARKS.md`
  9. `docs/simulador-vulkan/08-HISTORICO-ALTERACOES.md`
  10. `docs/simulador-vulkan/09-HANDOFF.md`
- **Modificados no código-fonte:** **NENHUM (0 arquivos).**
- **Removidos:** **NENHUM (0 arquivos).**

---

## 6. Alterações Ainda Não Commitadas

- **Nenhuma** (após o commit e push deste checkpoint, `git status` deve estar completamente limpo em `feat/simulador-vulkan`).

---

## 7. Dependências e Versões (Estado Atual do Repositório)

Nenhuma dependência foi adicionada nesta etapa. Versões verificadas no repositório (`3cd7f5e`):
- **Web/App ([`package.json`](../../package.json)):** `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vite-plugin-pwa ^2.0.0`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor/app ^8.1.2`, `@capacitor/share ^8.0.3`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`, `@anthropic-ai/sdk ^1.17.0`.
- **Android ([`android/build.gradle`](../../android/build.gradle), [`android/variables.gradle`](../../android/variables.gradle)):** AGP `8.13.0`, Gradle `8.14.3`, `minSdkVersion = 24`, `compileSdkVersion = 36`, `targetSdkVersion = 36`, Java 21 no CI (`temurin`), `APK_MINIMO = 25` em [`vite.config.ts`](../../vite.config.ts).
- **Dependências planejadas apenas a partir da Etapa 02/03 (NÃO instaladas):** Android NDK r28+ LTS, CMake, Emscripten, Python CoolProp (para `tools/gerar_props_estendidas.py`), `volk`, `VMA`, `GLM`, `SwappyVk`, `fastgltf`/`cgltf`, `meshoptimizer`, `libktx`, `msdf-atlas-gen`, `SPIRV-Reflect`, `Catch2`.

---

## 8. Comandos Executados na Sessão

Somente comandos de leitura/inspeção do repositório, criação da branch `feat/simulador-vulkan`, criação e validação de links dos 10 arquivos em `docs/simulador-vulkan/`, commit e push para `origin/feat/simulador-vulkan` + verificação via `gh api`. Nenhum `npm install`, `npm run build` com alterações ou instalação de pacotes foi executado.

---

## 9. Resultados dos Testes

- Nenhum teste de código foi necessário/executado porque **nenhum código-fonte foi alterado**.
- Referência de baseline registrada em [`docs/simulador-120hz.md`](../simulador-120hz.md): `npm test` com 44 arquivos / 500 testes passando anteriormente. Na Etapa 02, o primeiro agente deverá rodar `npm test` antes de qualquer edição para confirmar o baseline no ambiente de execução.

---

## 10. Erros Conhecidos

- Nenhum erro de compilação ou execução introduzido.
- **Dívidas técnicas pré-existentes auditadas no simulador atual** (documentadas em [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md#15-gargalos-limitações-arquiteturais-dívidas-técnicas-e-oportunidades)):
  - Cap de DPR em `2` e lado `1440 px` em [`RefrigerationCanvas.tsx`](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx);
  - Distorção anisotrópica ~8% em retrato mobile (`--proporcao-circuito: 25 / 27` vs. canvas quadrado `1:1`);
  - Pico de rasterização de zoom (`9,8 ms` CPU 1× / `26,4 ms` CPU 4× em software);
  - Perfis térmicos discretos fixos em [`cenario.ts`](../../src/core/simulador/model/cenario.ts) e razão de pressões fixa `3.5` em [`CompressorRenderer.ts`](../../src/ui/simulador/canvas/CompressorRenderer.ts).

---

## 11. Decisões Técnicas e Respectivas Justificativas

Todas formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md):
- **ADR-001:** Alternativa C refinada (Vulkan nativo C++20/SPIR-V/Compute via Plugin Capacitor);
- **ADR-002:** Bibliotecas consolidadas permissivas para infraestrutura;
- **ADR-003:** Preservação da BCCT + níveis epistemológicos N0/N1/N2/N3 + cálculo científico em `double` na CPU;
- **ADR-004:** Núcleo científico portátil `refrigeracao_sci_core` (NDK + WASM + Host);
- **ADR-005:** Preservação integral do Canvas 2D atual como fallback universal;
- **ADR-006:** ABI `arm64-v8a` com alinhamento ELF 16 KB + negociação `REF_SIM_ABI_VERSION` preservando OTA;
- **ADR-007:** `SurfaceView` em layout dividido/expandido (sem *hole-punching* em scroll) + JNI `DirectByteBuffer`;
- **ADR-008:** Protocolo permanente de documentação e continuidade multi-agente.

---

## 12. Hipóteses Ainda Não Validadas

1. Que o Render Graph TBDR (Compute separado + Render Pass único em GMEM 12 MB) atinja $\le 5{,}0\text{ ms}$ de GPU em QHD+ 120 Hz na Adreno 830 com 20.000 partículas e 3D PBR em corte;
2. Que o texto vetorial MSDF + primitivas SDF 2D eliminem completamente o pico de latência ao encerrar zoom ($1\times \to 16\times$);
3. Que a estratégia ADPF (histerese 15 s, Tier 3 → Tier 2 → Tier 1) evite *thermal throttling* abrupto durante 15 min de uso em campo sob sol direto com BLE ativo;
4. Que o `ciclo-props.bin` com interpolação PCHIP/bicúbica atinja erro $< 0{,}3\%$ em entalpia/entropia e $\le 10^{-4}\text{ K}$ em saturação frente ao CoolProp para todos os 26 fluidos.

---

## 13. Pendências e Riscos

- **Pendência 1:** Obter autorização expressa do responsável para iniciar a Etapa 02;
- **Pendência 2:** Coletar baseline real do simulador atual no Samsung Galaxy S25 Ultra físico (ver [`07-BENCHMARKS.md`](./07-BENCHMARKS.md));
- **Risco 1 (Hardware/Térmico):** Uso real em campo sob sol (brilho 2600 nits) + 120 Hz + BLE pode acelerar *throttling* → mitigado por ADPF + modo 0 FPS em pausa + DRS;
- **Risco 2 (Drivers Android):** Fragmentação de drivers Vulkan em aparelhos antigos → mitigado por piso AVP 2022 + blocklist + fallback Canvas 2D automático;
- **Risco 3 (OTA vs. APK):** Código nativo exige novo APK → mitigado por negociação `REF_SIM_ABI_VERSION` + ativos data-driven compatíveis via OTA;
- **Risco 4 (Fidelidade Científica):** Confusão entre ilustração e física → mitigado por rótulos explícitos N0/N1/N2/N3 e testes automáticos de paridade BCCT.

---

## 14. Próxima Ação Exata

**Aguardar autorização expressa do usuário.**  
Assim que o usuário autorizar a **Etapa 02**, executar nesta ordem exata:
1. Atualizar [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md) registrando o início da Etapa 02 (checkpoint pré-etapa);
2. Rodar `npm test` para confirmar 100% de baseline verde da BCCT/app atual;
3. Implementar `tools/gerar_props_estendidas.py` (CoolProp HEOS offline) e gerar o arquivo binário de propriedades estendidas para os 26 fluidos;
4. Criar `native/CMakeLists.txt`, `native/include/refsim/abi_v1.hpp` e o módulo `native/sci_core/` (`thermo`, `heat`, `fluid`, `numerics`, `geom`) + suíte Catch2 (`ctest`) validando paridade $\le 10^{-4}\text{ K}$ vs. [`saturacao.ts`](../../src/core/saturacao.ts) e conservação de energia;
5. Configurar build WASM (`native/wasm_bindings/`) e atualizar os documentos de checkpoint (`04`, `06`, `08`, `09`).

---

## 15. Instruções para Reprodução do Ambiente

```bash
# 1. Clonar ou atualizar e entrar na branch dedicada
git fetch origin
git checkout feat/simulador-vulkan

# 2. Verificar estado limpo e ler a documentação obrigatória
git status -sb
cat docs/simulador-vulkan/09-HANDOFF.md

# 3. (Somente após autorização da Etapa 02) Instalar dependências Node e validar baseline atual
npm ci
npm test
npm run build
```

**Requisitos de ambiente para etapas futuras (NÃO instalar sem autorização):**
- Node.js 22+, Java 21 (Temurin), Python 3.12 + `CoolProp` (para gerar tabelas offline);
- CMake 3.22+, Clang/GCC com suporte a C++20 (para `ctest` em Host Linux);
- Android SDK + **Android NDK r28+ LTS** (alinhamento ELF 16 KB) + `glslc`/`spirv-opt` (Etapas 02/03+);
- Emscripten SDK (para build `refrigeracao_sci.wasm`);
- Samsung Galaxy S25 Ultra físico + Perfetto / AGI / Snapdragon Profiler para validação empírica de 120 FPS.

---

## 16. Restrições e Autorizações Vigentes

- **AUTORIZADO ATÉ AGORA:**
  - Auditoria arquitetural (`01-AUDITORIA-ARQUITETURAL.md`);
  - Especificação refinada da Alternativa C (`02-ARQUITETURA-VULKAN.md`);
  - Criação da branch `feat/simulador-vulkan` a partir de `3cd7f5e`, criação e publicação dos 10 arquivos em `docs/simulador-vulkan/` no GitHub.
- **ESTRITAMENTE PROIBIDO ATÉ NOVA AUTORIZAÇÃO EXPRESSA DO RESPONSÁVEL:**
  - **NÃO iniciar implementação de código-fonte** (nem TypeScript, nem C++, nem Kotlin, nem shaders);
  - **NÃO instalar dependências** (nem `npm`, nem `pip`, nem NDK, nem bibliotecas C++);
  - **NÃO modificar código-fonte nem arquivos de configuração do aplicativo**;
  - **NÃO realizar merge na branch `main`**;
  - **NÃO sobrescrever ou excluir documentação histórica**;
  - **NÃO registrar credenciais, tokens ou segredos em nenhum arquivo**.
