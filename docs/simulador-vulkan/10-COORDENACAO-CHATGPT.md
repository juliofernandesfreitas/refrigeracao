# 10 — Coordenação entre Agentes e Estratégia de Entregas Incrementais

**Objetivo deste documento:** Alinhar a coordenação entre agentes de IA (**ChatGPT**, **Gemini**, **Claude Code**, **OpenAI Codex** e **Google Antigravity**) em torno de uma **estratégia de entregas incrementais orientadas a valor utilizável**, preservando integralmente a arquitetura aprovada (**Alternativa C Refinada** em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)) e o histórico do repositório.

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
   - *Atualização de 2026-12-25:* um agente que só possa publicar numa branch própria trabalha numa branch derivada de `feat/simulador-vulkan` e entrega por *pull request* para ela. A proibição de merge na `main` não muda.
2. **Preservação arquitetural:** a arquitetura de 7 motores desacoplados definida em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) e as decisões em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) permanecem válidas; apenas a ordem de entrega de valor ao usuário é desacoplada para que `V0.2` e `V0.3` já sejam utilizáveis com a BCCT atual.
3. **Preservação do app e fallback:** em todas as versões (`V0.1` a `V1.0`), o simulador Canvas 2D atual, a BCCT, o BLE (`InstrumentosService`, Elitech LMG-10W, Testo 552) e o Wear OS (`relogio/`) devem permanecer 100% operacionais.
4. **Checkpoints obrigatórios:** antes de avançar de uma versão para a seguinte (`V0.1` → `V0.2` → `V0.3` → `V0.4` → `V1.0`), atualizar [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md), [`07-BENCHMARKS.md`](./07-BENCHMARKS.md), [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md) e [`09-HANDOFF.md`](./09-HANDOFF.md).

---

## 3. Onde Está a Verdade do Projeto (leia primeiro)

> [!WARNING]
> Em 2026-12-25 a pasta `docs/simulador-vulkan/` **não existe na `main`** (a branch padrão do GitHub). Quem só clonar o repositório não vê este projeto. É obrigatório trocar de branch.

| Item | Situação em 2026-12-25 |
|---|---|
| Repositório | `juliofernandesfreitas/refrigeracao` (**público**: nunca registrar dados pessoais, chaves ou senhas) |
| Branch de integração do simulador | `feat/simulador-vulkan` (último checkpoint integrado: `3075d01`, V0.1 Parte 1) |
| Trabalho mais novo | `claude/zealous-maxwell-3om0h6`, [*pull request* 151](https://github.com/juliofernandesfreitas/refrigeracao/pull/151), rascunho, aberto |
| Branch a usar | Se o PR 151 já foi incorporado: `feat/simulador-vulkan`. Se não: `claude/zealous-maxwell-3om0h6` |
| `main` | `e2c1af1`; avançou 71 commits sobre a base `3cd7f5e` |

**Ordem de leitura para economizar cota:** [`09-HANDOFF.md`](./09-HANDOFF.md) → este documento → [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md) → só os documentos que a tarefa citar. A leitura integral de `00` a `10` é para quando o proprietário pedir ou para mudanças de arquitetura.

Em caso de divergência: **o repositório vale mais que qualquer conversa**; o registro mais recente vale mais que o antigo; na dúvida sobre autorização, perguntar ao proprietário.

---

## 4. Registro de Decisões

### 4.1 Decisões técnicas (texto completo em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md))

| ADR | Decisão |
|---|---|
| 001 | Alternativa C Refinada: motor Vulkan nativo C++20/SPIR-V (gráficos + *compute*) por plugin Capacitor, 7 motores desacoplados |
| 002 | Bibliotecas consolidadas para infraestrutura; desenvolvimento próprio nos motores e *shaders* |
| 003 | BCCT preservada e separação dos níveis N0, N1, N2 e N3 |
| 004 | Núcleo científico portátil C++20 (nativo e WASM) |
| 005 | Canvas 2D preservado como *fallback* universal |
| 006 | `arm64-v8a`, ELF 16 KB, convivência de APK e atualização web |
| 007 | `SurfaceView` em modo expandido, sem *hole-punching* sobre a WebView |
| 008 | Documentação e continuidade entre agentes, obrigatórias |
| 009 | *Risk-first*: baseline 02A e PoC 02B antes dos 5 motores científicos |
| 010 | `minSdk 24` com ADPF por `dlsym`, Kotlin `2.2.21`, `c++_shared` |
| 011 | V0.1 Parte 2: motor 2D portátil, *thread* própria, PoC só no Laboratório |
| 012 | Benchmarks físicos adiados, sem dispensar os critérios de aprovação |

### 4.2 Decisões estratégicas

| Data | Decisão | Quem decidiu |
|---|---|---|
| 2026-12-24 | A primeira versão utilizável (V0.2) não depende dos 5 motores científicos | Registrada na seção 1 |
| 2026-12-24 | Validar primeiro o risco da pilha nativa (ADR-009) | Proprietário |
| 2026-12-24 | "Continuar de onde parou" tratado como autorização **só** da V0.1 Parte 2 | Agente (interpretação; o proprietário pode revisar) |
| 2026-12-25 | Entregar por branch de agente + PR para `feat/simulador-vulkan` | Agente, por limite do ambiente |
| 2026-12-25 | Liberar `jitpack.io` na rede do ambiente remoto de compilação | Proprietário (aprovou o pedido) |
| 2026-12-25 | Adiar os benchmarks físicos (seção 7) | Proprietário |
| 2026-12-25 | Economizar cota com modelo e esforço proporcionais à tarefa (seção 8) | Proprietário |
| 2026-12-25 | Nada essencial pode existir só no histórico de uma IA; documentação em português, versionada no GitHub | Proprietário |

### 4.3 Decisões em aberto (do proprietário)

1. **Dois motores 3D.** A `main` ganhou o módulo `android/visualizador/` (Filament, `compileSdk 37`). A arquitetura aprovada prevê `gfx::render3d` próprio em Vulkan (V0.3). Manter os dois, ou revisar a ADR-002/V0.3? Até decidir, a arquitetura aprovada **continua valendo** e nada é removido.
2. **O teste funcional do APK da PoC** (abrir, girar, segundo plano) também fica adiado? Os *benchmarks* foram adiados; sobre o teste funcional não houve decisão.
3. **`REV-07`:** revisão técnica independente externa, ainda aberta.
4. **Ponteiro na `main`** (ex.: um `AGENTS.md` curto indicando a branch do simulador), para nenhuma IA deixar de achar o projeto. Exige autorização, porque altera a `main`.

---

## 5. Situação das Etapas

| Situação | Etapa |
|---|---|
| **Concluída** | Auditoria e arquitetura (documentos `00` a `03`, ADR-001 a 010) |
| **Concluída** | V0.1 Parte 1: plugin, Kotlin, JNI, C++20, NDK, `capabilities()`, *fallback* (`3075d01`) |
| **Implementada, sem validação em aparelho** | V0.1 Parte 2: `SurfaceView`, *swapchain*, *pre-rotation*, 2D, ciclo de vida (PR 151) |
| **Em andamento** | Revisão e incorporação do PR 151 pelo proprietário |
| **Adiada** | Etapa 02A (baseline no Galaxy S25 Ultra) e medições de desempenho da 02B |
| **Pendente** | Integração com a `main` (2 arquivos em conflito) e CI de validação |
| **Pendente** | Resto da V0.1: 3D mínimo, *compute* (10 mil partículas), `SwappyVk`, ADPF, `VkQueryPool`, `DEVICE_LOST` completo, `simulateDeviceLost`, `setMode`, GLM |
| **Pendente** | Critérios de aprovação da 02B ([`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) §3.2) |
| **Pendente** | V0.2 → V0.3 → V0.4 → V1.0 (seção 1) |

---

## 6. Autorizações e Restrições do Proprietário

**Autorizado:** documentação em `docs/simulador-vulkan/`; script de baseline 02A; V0.1 Partes 1 e 2.

**Proibido sem nova autorização expressa:**
- reiniciar o projeto, simplificar a arquitetura ou descartar funcionalidades existentes;
- merge na `main`;
- partes seguintes da V0.1, renderização avançada, Vulkan Compute, motores científicos;
- alterar o comportamento da BCCT, do BLE ou do Wear OS;
- sobrescrever documentação histórica;
- inventar medições;
- registrar credenciais ou segredos.

Uma autorização vale **só para o que ela nomeia**. Pedir documentação não autoriza código; autorizar uma etapa não autoriza a seguinte.

---

## 7. Adiamento dos Benchmarks Físicos

Por decisão do proprietário (2026-12-25, ADR-012), ficam adiados, **sem data**: a Etapa 02A e todas as medições de desempenho, térmica, memória e bateria no Galaxy S25 Ultra.

O que isso **não** muda:
- nenhuma meta está comprovada (120 FPS, P95 ≤ 7,5 ms, alinhamento com o baseline); não preencher [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) sem medição;
- a Etapa 02B **não pode ser declarada aprovada** e a Etapa 03 (motores científicos) continua bloqueada, salvo autorização expressa em contrário;
- desenvolvimento que se verifica no computador (lavapipe, testes, build) pode seguir, se autorizado.

Para retomar: seguir [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) §3 (coleta com o aparelho na mão do proprietário).

---

## 8. Economia de Cotas: Modelo e Esforço Proporcionais

| Nível da tarefa | Exemplos | Modelo (família Claude) | Esforço |
|---|---|---|---|
| Simples | buscar, ler, rodar comandos e relatar, ajustar tabela | Haiku ou o modelo leve da ferramenta | baixo |
| Padrão | implementar com plano pronto, documentação, conflitos pequenos, CI | Sonnet ou o intermediário | médio |
| Delicada | JNI, ciclo de vida, concorrência, sincronização Vulkan, conflito que toque BLE ou Wear | Sonnet ou o intermediário | alto |
| Crítica | arquitetura, nova ADR de peso, motores científicos, revisão antes de merge, erro que resistiu a 2 tentativas | Opus ou o modelo mais capaz | alto |

Regras práticas:
1. Começar no nível mais baixo que resolve; subir um nível só com motivo (duas falhas, risco alto).
2. Esforço `xhigh`/`max` e subagentes paralelos só a pedido do proprietário.
3. Uma tarefa por sessão, com escopo fechado; sessão nova para tarefa nova.
4. Ler só o necessário (ordem da seção 3); não reler o que já está resumido no handoff.
5. Commit a cada checkpoint, para que nada precise ser refeito se a cota acabar.
6. Mudança só de documentação não exige recompilar o Android.

---

## 9. Próxima Etapa Recomendada

**Integração com a `main` e CI de validação** (aguarda autorização).

- **Modelo e esforço:** Sonnet, esforço **médio**. Subir para **alto** se a compilação falhar por bibliotecas nativas (`libc++_shared`, Filament, 16 KB) ou se um conflito tocar BLE/Wear.
- **Por que esta:** não depende do aparelho (compatível com o adiamento), e a distância para a `main` só cresce. As partes de 3D e *compute* podem esperar.
- **Cuidado:** não acrescentar branches ao `apk.yml`. O passo "Publica em Releases" dele não é restrito à `main`, então publicaria APKs do simulador. Criar um workflow separado, só de validação.

### 9.1 Instrução completa (copiar e colar; enviar este texto autoriza exatamente este escopo)

```text
Projeto: repositório juliofernandesfreitas/refrigeracao, simulador Vulkan.

Antes de agir, leia nesta ordem: docs/simulador-vulkan/09-HANDOFF.md,
10-COORDENACAO-CHATGPT.md e 04-ESTADO-ATUAL.md. Essa pasta NÃO está na main:
use a branch feat/simulador-vulkan se o PR 151 já foi incorporado; senão,
use claude/zealous-maxwell-3om0h6. Crie a sua branch de trabalho a partir dela.

Tarefa: integrar a main na sua branch e criar uma CI de validação.

1. git fetch origin && git merge origin/main (na sua branch; nunca o contrário).
2. Resolva os conflitos preservando os DOIS lados:
   - android/app/build.gradle: manter compileSdk = 37 (main) e ndkVersion
     "28.2.13676358" (simulador); no buildType release, manter a linha
     externalNativeBuild do simulador e a linha applicationIdSuffix ".teste".
   - MainActivity.java: registrar SimuladorVulkanPlugin e VisualizadorPlugin.
   Revise também os arquivos que o Git juntou sozinho (SimulatorScreen.tsx,
   android/build.gradle).
3. Crie .github/workflows/simulador.yml, só de validação (sem publicar nada,
   permissions: contents: read), para pull_request e push em
   feat/simulador-vulkan: npm ci, npm test, ctest do host (mesa-vulkan-drivers,
   vulkan-validationlayers, libvulkan-dev, glslc, spirv-tools), npm run android
   e assembleDebug com NDK 28.2.13676358 e CMake 3.31.6. Não altere o apk.yml.
4. Verifique: npm test, ctest, assembleDebug, assembleRelease,
   testDebugUnitTest; todas as .so dos APKs (inclusive as do Filament) com
   alinhamento de 16 KB; sem libvulkan.so no NEEDED de librefrigeracao_sim.so.
5. Atualize os documentos 04, 06, 08, 09 e 10 (em português, sem apagar o
   histórico) e abra um PR em rascunho para feat/simulador-vulkan.

Não autorizado: merge na main; partes seguintes da V0.1; Vulkan Compute;
motores científicos; alterar o comportamento da BCCT, BLE ou Wear OS; remover
o visualizador Filament ou o Canvas 2D; inventar medições; registrar segredos.
Benchmarks físicos estão adiados.

Economize cota: modelo intermediário, esforço médio; sem subagentes.
Se algo exigir decisão de arquitetura, pare e pergunte.
```

---

## 10. Transferência de Coordenação entre IAs

Vale para **ChatGPT, Gemini, Claude Code, Antigravity e Codex**. Não presuma que alguma ferramenta carregue estes documentos sozinha: o repositório não tem `CLAUDE.md`, `AGENTS.md` nem `GEMINI.md`.

### 10.1 Quem entrega (antes de parar ou quando a cota estiver acabando)
1. Fazer commit e *push* de tudo; conferir `git status` limpo e a branch remota igual à local.
2. Atualizar [`09-HANDOFF.md`](./09-HANDOFF.md) (estado e próxima ação) e, se mudou, este documento, [`04`](./04-ESTADO-ATUAL.md), [`05`](./05-DECISOES-TECNICAS.md), [`06`](./06-VALIDACAO-E-TESTES.md) e [`08`](./08-HISTORICO-ALTERACOES.md).
3. Escrever no repositório tudo o que só existir na conversa: decisões, autorizações, erros, comandos, ajustes de ambiente.
4. Separar o que foi **verificado** do que **não foi**.
5. Se ficou trabalho pela metade: commit marcado como tal, com o próximo passo exato no handoff.

### 10.2 Quem recebe
1. Ir para a branch da seção 3 e ler na ordem indicada.
2. Conferir o estado real (`git log`, testes) antes de confiar no texto.
3. Responder ao proprietário, em poucas linhas, o que entendeu e o que vai fazer, **antes de alterar arquivos**.
4. Só um agente escreve em uma branch por vez.

### 10.3 Texto de abertura (qualquer ferramenta)

```text
Assuma a coordenação do simulador Vulkan do repositório
juliofernandesfreitas/refrigeracao. Leia docs/simulador-vulkan/09-HANDOFF.md e
10-COORDENACAO-CHATGPT.md na branch indicada na seção 3 do documento 10 (a
pasta não está na main). Antes de alterar qualquer coisa, diga em poucas linhas
o estado atual, o que está autorizado e o que você propõe fazer.
```

### 10.4 Conforme o acesso da ferramenta

| Acesso | Como trabalhar |
|---|---|
| Escreve no repositório (em geral Claude Code, Codex, Antigravity) | Branch própria, commits, PR para `feat/simulador-vulkan` |
| Só lê, ou não acessa (em geral ChatGPT e Gemini em conversa) | O proprietário anexa o `09`, o `10` e os arquivos da tarefa. A IA devolve o arquivo completo ou um *patch*; quem tem acesso aplica e faz o commit. **Nada é considerado feito sem commit.** |

O acesso real depende do plano e da configuração de cada ferramenta: confira no início.

