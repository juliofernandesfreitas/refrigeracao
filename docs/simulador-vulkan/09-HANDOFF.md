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

- **Etapa atual:** **Etapa 02A — Parte 1 implementada (script de diagnóstico inicial ADB pronto para execução no Windows).**
- **Última atividade concluída:** Criação do script PowerShell somente leitura [`tools/medir-simulador/coletar-baseline-s25u.ps1`](../../tools/medir-simulador/coletar-baseline-s25u.ps1) para detectar o Samsung Galaxy S25 Ultra via ADB, verificar resolução, taxa de atualização, versão do Android, bateria, memória, CPU e estado térmico, salvar relatórios datados e tratar erros de ADB/permissão/desconexão em português. Nenhum código Vulkan ou motor científico foi implementado.
- **Próxima etapa (aguardando execução/autorização):** Executar `coletar-baseline-s25u.ps1` no Windows com o Galaxy S25 Ultra físico conectado, prosseguir para a coleta completa dos cenários B1–B8 da **Etapa 02A** e confirmar a pendência `REV-07` antes de autorizar a codificação de **V0.1 (Etapa 02B)**.

---

## 4. Branch e Commit de Referência

- **Branch de trabalho:** `feat/simulador-vulkan`
- **Commit base na `main` (intacta):** `3cd7f5e` (`Diagrama elétrico gráfico em mais 7 Full Gauge, 2º lote (#120)`)
- **Checkpoints anteriores na branch:** `f4e2b93` (Checkpoint 01), `1ce3a5c` (Checkpoint 02), `432df1d` (`10-COORDENACAO-CHATGPT.md`)
- **Último commit na branch:** consultar `git log -n 1 --oneline` em `feat/simulador-vulkan`.

---

## 5. Arquivos Criados, Modificados ou Removidos

- **Preservados integralmente:**
  - `docs/simulador-vulkan/00-CONTEXTO-PROJETO.md`
  - `docs/simulador-vulkan/01-AUDITORIA-ARQUITETURAL.md`
  - `docs/simulador-vulkan/02-ARQUITETURA-VULKAN.md`
  - `docs/simulador-vulkan/03-PLANO-IMPLEMENTACAO.md`
  - `docs/simulador-vulkan/04-ESTADO-ATUAL.md`
  - `docs/simulador-vulkan/05-DECISOES-TECNICAS.md`
  - `docs/simulador-vulkan/06-VALIDACAO-E-TESTES.md`
  - `docs/simulador-vulkan/07-BENCHMARKS.md`
  - `docs/simulador-vulkan/10-COORDENACAO-CHATGPT.md`
- **Criado nesta atualização (Etapa 02A — Parte 1):**
  - `tools/medir-simulador/coletar-baseline-s25u.ps1`
- **Atualizados nesta atualização:**
  - `docs/simulador-vulkan/08-HISTORICO-ALTERACOES.md`
  - `docs/simulador-vulkan/09-HANDOFF.md`
- **Modificados no código-fonte do aplicativo/simulador/BCCT:** **NENHUM (0 arquivos).**
- **Removidos:** **NENHUM (0 arquivos).**

---

## 6. Alterações Ainda Não Commitadas

- **Nenhuma** (após o commit e push deste Checkpoint 02, `git status` deve estar limpo em `feat/simulador-vulkan`).

---

## 7. Dependências e Versões

Nenhuma dependência foi instalada ou alterada. Versões verificadas no repositório (`3cd7f5e`):
- **Web/App ([`package.json`](../../package.json)):** `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vite-plugin-pwa ^2.0.0`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor/app ^8.1.2`, `@capacitor/share ^8.0.3`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`.
- **Android ([`android/build.gradle`](../../android/build.gradle), [`android/variables.gradle`](../../android/variables.gradle), [`relogio/build.gradle`](../../relogio/build.gradle)):** AGP `8.13.0`, Gradle `8.14.3`, Kotlin `2.2.21` (já validado em `relogio/`), `minSdkVersion = 24`, `compileSdkVersion = 36`, `targetSdkVersion = 36`, Java 21 no CI (`temurin`), `APK_MINIMO = 25` em [`vite.config.ts`](../../vite.config.ts).
- **Dependências planejadas apenas para a Etapa 02B (NÃO instaladas):** Kotlin `2.2.21` em `android/app`, Android NDK r28+ LTS (`c++_shared`, alinhamento ELF 16 KB), CMake, `glslc`/`spirv-opt`, `volk`, `VMA`, `GLM`, AGDK `SwappyVk`.

---

## 8. Comandos Executados na Sessão

Leitura de `relogio/build.gradle`, `android/app/src/main/res/values/styles.xml`, listagem de `docs/` e `entregas/` (confirmando ausência de arquivo externo de revisão independente), atualização dos documentos `03`, `04`, `05`, `06`, `07`, `08`, `09` em `docs/simulador-vulkan/`, validação de links/segredos, commit, push em `origin/feat/simulador-vulkan` e verificação via `gh api`.

---

## 9. Resultados dos Testes

- Nenhum teste de código foi executado pois **nenhum arquivo de código-fonte foi modificado**.
- Baseline de referência do repositório em [`docs/simulador-120hz.md`](../simulador-120hz.md): `npm test` com 44 arquivos / 500 testes passando anteriormente.

---

## 10. Erros Conhecidos

- Nenhum erro de compilação ou runtime introduzido.
- **Auto-revisão técnica (`REV-01` a `REV-06`) registrada preventivamente** em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md#52-auto-revisão-arquitetural-interna-7-pontos-críticos-verificados-e-endereçados-antes-da-etapa-02b) (destaque para `REV-01`: ADPF NDK precisa de `dlsym` dinâmico devido a `minSdk 24`, e `REV-03`: alinhamento ELF 16 KB em todas as `.so` transitivas).

---

## 11. Decisões Técnicas e Respectivas Justificativas

Todas formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md):
- **ADR-001 a ADR-008** (preservadas do Checkpoint 01);
- **ADR-009:** Reordenação *Risk-First* — executar Baseline 02A e PoC Vulkan 02B antes dos 5 motores científicos (agora Etapa 03);
- **ADR-010:** Requisitos obrigatórios da PoC 02B (`dlsym` para ADPF com `minSdk 24`, Kotlin `2.2.21` + `c++_shared`, alinhamento ELF 16 KB verificado em todas as `.so`, `WindowInsets` *edge-to-edge* e *pre-rotation* desacoplada do picking).

---

## 12. Hipóteses Ainda Não Validadas

1. Desempenho real do Canvas 2D atual no Samsung Galaxy S25 Ultra físico em QHD+ 120 Hz (cenários B1–B8 da Etapa 02A);
2. Viabilidade empírica de $\ge 118\text{ FPS}$ (P95 $\le 7{,}5\text{ ms}$, P99 $\le 8{,}33\text{ ms}$) na PoC Vulkan 02B (2D SDF + 3D PBR MSAA 4× + Compute 10k partículas) com 0 stores de Depth/MSAA em LPDDR5X na Adreno 830;
3. Impacto real de PSS combinado (WebView Chromium + `librefrigeracao_sim.so` + Vulkan) durante convivência com BLE e `InstrumentosService` em tela bloqueada;
4. Comportamento térmico sustentado por 15 min no S25 Ultra sob brilho alto em campo.

---

## 13. Pendências e Riscos

- **PENDÊNCIA CRÍTICA `REV-07`:** Confirmar com o responsável se existem apontamentos de uma **revisão técnica independente externa** (ainda ausentes do repositório e desta conversa) para incorporação antes de autorizar a Etapa 02B;
- **PENDÊNCIA 02A:** Executar a coleta de baseline empírico no Samsung Galaxy S25 Ultra físico seguindo [`07-BENCHMARKS.md`](./07-BENCHMARKS.md);
- **PENDÊNCIA DE AUTORIZAÇÃO:** Obter autorização expressa antes de iniciar qualquer implementação (Etapa 02B) ou instalar dependências;
- **Riscos principais:** *thermal throttling* em campo sob sol (mitigado por ADPF + 0 FPS em pausa), fragmentação de drivers Vulkan (mitigado por AVP 2022 + blocklist + fallback Canvas 2D), alinhamento 16 KB em dependências nativas (mitigado por NDK r28+ + check CI `zipalign -c -P 16`).

---

## 14. Próxima Ação Exata

**NÃO iniciar código-fonte ainda.**  
1. Aguardar o responsável: (a) executar/enviar os dados do baseline empírico da **Etapa 02A** no Galaxy S25 Ultra físico (ou autorizar criação de scripts auxiliares fora da `main`), (b) confirmar/fornecer eventuais apontamentos externos da pendência **`REV-07`** e (c) autorizar expressamente a **Etapa 02B**.
2. Quando a **Etapa 02A** entregar dados reais: preencher a tabela oficial em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) e registrar checkpoint.
3. Quando a **Etapa 02B** for expressamente autorizada: atualizar `04-ESTADO-ATUAL.md`, confirmar `npm test` verde, habilitar Kotlin `2.2.21` + NDK r28+/CMake em `android/app`, implementar a PoC mínima (15 itens de `03-PLANO-IMPLEMENTACAO.md`) e validar todos os critérios Go/No-Go antes de avançar para a Etapa 03.

---

## 15. Instruções para Reprodução do Ambiente

```bash
# 1. Atualizar e entrar na branch dedicada
git fetch origin
git checkout feat/simulador-vulkan

# 2. Verificar estado limpo e ler a documentação obrigatória
git status -sb
cat docs/simulador-vulkan/09-HANDOFF.md

# 3. (Para Etapa 02A no PC com Galaxy S25 Ultra conectado via ADB)
# Seguir os comandos exatos em docs/simulador-vulkan/07-BENCHMARKS.md seção 3.5
```

---

## 16. Restrições e Autorizações Vigentes

- **AUTORIZADO ATÉ AGORA:**
  - Alterações **exclusivamente documentais**, commits e pushes na branch `feat/simulador-vulkan` dentro de `docs/simulador-vulkan/`.
- **ESTRITAMENTE PROIBIDO ATÉ NOVA AUTORIZAÇÃO EXPRESSA DO RESPONSÁVEL:**
  - **NÃO modificar o código-fonte** (TypeScript, Java, Kotlin, C++, Gradle, shaders);
  - **NÃO instalar dependências** (`npm`, `pip`, NDK, CMake, bibliotecas C++);
  - **NÃO iniciar a implementação da PoC 02B nem dos 5 motores científicos**;
  - **NÃO realizar merge na branch `main`**;
  - **NÃO sobrescrever ou excluir documentação histórica** (`01-AUDITORIA-ARQUITETURAL.md`, `02-ARQUITETURA-VULKAN.md`, ADRs anteriores, checkpoints anteriores);
  - **NÃO inventar medições ou resultados de benchmark**;
  - **NÃO registrar credenciais, tokens ou segredos**.
