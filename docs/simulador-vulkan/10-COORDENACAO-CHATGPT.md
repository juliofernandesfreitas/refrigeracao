# 10 — Coordenação entre Agentes e Estratégia de Entregas Incrementais

> [!NOTE]
> **Desde 2026-12-25:** o simulador está na `main`, e as regras comuns a todos os agentes estão em [`AGENTS.md`](../../AGENTS.md). Para o estado e a branch atuais, vale o [`09-HANDOFF.md`](./09-HANDOFF.md); as seções 3 e 10 abaixo citam a situação anterior.

**Objetivo deste documento:** Alinhar a coordenação entre agentes de IA (**ChatGPT**, **Gemini**, **Claude Code**, **OpenAI Codex** e **Google Antigravity**) em torno de uma **estratégia de entregas incrementais orientadas a valor utilizável**, preservando integralmente a arquitetura aprovada (**Alternativa C Refinada** em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)) e o histórico do repositório.

> [!IMPORTANT]
> **Princípio Estratégico Central:**  
> **A primeira versão utilizável não dependerá da conclusão dos cinco motores científicos.**  
> O simulador Vulkan evoluirá por marcos funcionais (`V0.1` → `V0.2` → `V0.3` → `V0.4` → `V1.0`), conectando inicialmente os novos motores gráficos à **BCCT existente** ([`src/core/`](../../src/core/)) enquanto os cinco motores científicos em C++20/WASM são integrados de maneira progressiva e validada.

---

> [!IMPORTANT]
> **Passagem de coordenação (2026-12-26):** o desenvolvimento pode seguir em outra conversa, com outro modelo. **Próxima etapa: reavaliação da qualidade gráfica e da interação do simulador 2D em Vulkan**, não iniciada e sem implementação autorizada. Começar pelo [`09`](./09-HANDOFF.md), §3, §10.1 e §14.

## 1. Mapa de Entregas Incrementais (`V0.1` a `V1.0`)

| Versão | Marco de Entrega | Escopo Funcional | Dependência Científica | Relação com o Plano ([`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md)) |
|---|---|---|---|---|
| **V0.1** | **Prova de Conceito Vulkan funcional** | Pilha nativa ponta a ponta validada no Galaxy S25 Ultra (QHD+ 120 Hz): Plugin Capacitor, Kotlin `2.2.21`, JNI (`DirectByteBuffer`), C++20, NDK r28+ (ELF 16 KB), CMake, `SurfaceView`, inicialização Vulkan, `capabilities()`, cena 2D SDF + cena 3D PBR mínimas, Vulkan Compute (10.000 partículas), `SwappyVk`, ADPF dinâmico, lifecycle Android, `VK_ERROR_DEVICE_LOST` e fallback para Canvas 2D. | Nenhuma (cenas sintéticas de validação técnica; zero alteração na BCCT). | **Etapa 02B** (precedida pelo baseline da **Etapa 02A**). |
| **V0.2** | **Simulador 2D Vulkan utilizando a BCCT existente** *(1ª versão utilizável)* | Substituição progressiva da renderização 2D por GPU (`gfx::render2d` + MSDF + Compute multifásico) com zoom/pan nativos em QHD+ 120 Hz, mantendo todos os modos atuais (Laboratório, Ao vivo BLE Elitech LMG-10W / Testo 552, Wear OS e fallback Canvas 2D). | **BCCT existente** ([`src/core/`](../../src/core/)) via ponte de estado — **não depende dos 5 motores científicos em C++20**. | Parte gráfica 2D antecipada antes da conclusão integral da Etapa 03. |
| **V0.3** | **Expansão gráfica 3D** | Ativação do motor 3D PBR (`gfx::render3d`: GGX + IBL + KTX2/ASTC + `fastgltf` + `meshoptimizer`), corte seccional e termografia 3D nos componentes prioritários (ex.: Compressor Alternativo e VET em corte) com expansão gradual do parque 3D. | **BCCT existente** (e eventuais módulos científicos já disponíveis), mantendo compatibilidade total com BLE/Wear OS. | Evolução gráfica 3D sobre a base validada em V0.1/V0.2. |
| **V0.4** | **Integração progressiva dos motores científicos** | Introdução incremental dos motores científicos portáteis em C++20/WASM (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom` + `ciclo-props.bin`) por trás de `abi_v1.hpp`, com validação de paridade ($\le 10^{-4}\text{ K}$ vs. [`saturacao.ts`](../../src/core/saturacao.ts)) e erro $< 0{,}3\%$ vs. CoolProp. | Transição gradual e verificada da BCCT TypeScript para `refrigeracao_sci_core` (sem interromper V0.2/V0.3). | Execução progressiva da **Etapa 03** integrada às entregas V0.2/V0.3. |
| **V1.0** | **Consolidação dos sete motores** | Plataforma completa unificando os **7 motores especializados** (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`, `gfx::render2d`, `gfx::render3d`), 2D MSDF + gráficos $\log(P)\text{–}h$ e $P\text{–}V$ em tempo real, parque 3D PBR completo, níveis N0/N1/N2 consolidados e extensibilidade pronta para N3. | **7 motores consolidados** (núcleo C++20/WASM + `ciclo-props.bin` + BCCT preservada como referência soberana). | Consolidação das **Etapas 03 a 06** e preparação para **Etapa 07**. |

> [!NOTE]
> **2026-12-25:** o modo Ao vivo no Vulkan saiu do escopo da V0.2 (adiado sem data) e a Parte 2 virou 2A, 2B e 2C. Cronograma vigente em [`03`](./03-PLANO-IMPLEMENTACAO.md) §1.1.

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
| Branch de integração do simulador | `feat/simulador-vulkan` (último checkpoint: `bd8e420`) |
| Incorporados | [PR 151](https://github.com/juliofernandesfreitas/refrigeracao/pull/151) (`e232530`) e [PR 152](https://github.com/juliofernandesfreitas/refrigeracao/pull/152) (`6ce515e`), 2026-12-25 |
| Branches anteriores | `claude/zealous-maxwell-3om0h6` e `claude/simulador-integracao-main`, mantidas |
| Branch a usar | `feat/simulador-vulkan` |
| `main` | `e2c1af1`, contida em `feat/simulador-vulkan`; não alterada |
| Documentação | `docs/simulador-vulkan/` em `feat/simulador-vulkan` |
| Checkpoint | `bd8e420`; CI aprovada ([execução 51725180803](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51725180803)) |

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
| 014 | V0.1 Parte 3: uma recuperação por processo, interface sem espera longa, medidas separadas e sob demanda, ritmo adaptativo |
| 013 | Integração com a `main`: Kotlin 2.4.21, `compileSdk 37`, filtro de ABI só no motor, dois motores 3D por ora, CI separada |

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
| 2026-12-25 | Autorizar a integração da `main` em branch de trabalho e uma CI só de validação | Proprietário |
| 2026-12-25 | Manter temporariamente os dois motores 3D; não alterar a arquitetura de sete motores | Proprietário |
| 2026-12-25 | Adiar também o teste funcional do APK no Galaxy S25 Ultra | Proprietário |
| 2026-12-25 | Não criar arquivos na `main` agora; `AGENTS.md` será analisado à parte | Proprietário |
| 2026-12-25 | Encerrar a etapa: sem merges, sem Parte 3, sem novas implementações; PRs 151 e 152 em rascunho | Proprietário |
| 2026-12-25 | Revisão independente por outra IA, de preferência no Antigravity | Proprietário |
| 2026-12-25 | Autorizar a revisão dos PRs 151 e 152 (feita pelo Claude Code, sessão nova) | Proprietário |
| 2026-12-25 | Sem merge e sem implementação sem autorização; segurança da assinatura do APK tratada à parte | Proprietário |
| 2026-12-25 | Autorizar a correção de G-01, G-02 e R-01 no PR 152, sem merge e sem Parte 3 | Proprietário |
| 2026-12-25 | Autorizar a incorporação dos PRs 151 e 152 só em `feat/simulador-vulkan`, com *merge commits*; sem `main`, sem APK, sem apagar branches, sem Parte 3 | Proprietário |
| 2026-12-25 | Autorizar a R-02, a V0.1 Parte 3 (condições no [plano](./planos/2026-12-25-v01-parte3.md)) e a `REV-07` no Antigravity, seguida das ferramentas de medição em branch própria | Proprietário |
| 2026-12-25 | A falta de NDK e CMake no `apk.yml` (A-08) é pendência **obrigatória** antes de qualquer integração à `main` | Proprietário |
| 2026-12-25 | Sem alteração na `main`, sem APK de produção e sem Releases | Proprietário |
| 2026-12-25 | Autorizar a correção do `apk.yml` (NDK e CMake) em `feat/simulador-vulkan`, sem tocar na `main` | Proprietário |
| 2026-12-25 | Autorizar o `simulador.yml` a usar a mesma imagem da publicação | Proprietário |
| 2026-12-25 | Adiar sem data o modo Ao vivo no Vulkan; dividir a V0.2 Parte 2 em 2A, 2B e 2C; autorizar só a 2A, sem APK e sem merge na `main` | Proprietário |
| 2026-12-25 | Diretrizes de fidelidade para a V0.2 2B; autorizar só o planejamento e o registro do [plano](./planos/2026-12-25-v02-parte2b.md), sem implementação | Proprietário |
| 2026-12-25 | Aprovar as nove entregas da 2B e autorizar **exclusivamente** a 2B.1: BCCT intacta, responsabilidades separadas, contratos independentes de linguagem; sem 3D, Vulkan Compute, APK ou merge na `main` | Proprietário |
| 2026-12-25 | Autorizar **exclusivamente** a 2B.2 (cena versão 3), sem toque, desenhos definitivos, 3D, Vulkan Compute, APK, publicação ou merge na `main` | Proprietário |
| 2026-12-25 | Autorizar a 2B.3; destaque do circuito em moldura (opção A) | Proprietário |
| 2026-12-25 | Autorizar os APKs de teste 26122519, 26122520 e 26122523 | Proprietário |
| 2026-12-25 | Primeiro compressor: Danfoss Maneurop MTZ80-9VI, no lugar do semi-hermético; 2B.4 dividida em A1, A2, A3, B, C, D e E | Proprietário |
| 2026-12-25 | Proposta visual híbrida; método CadQuery/OCCT/Blender, sem OCCT no Android (ADR-022) | Proprietário |
| 2026-12-25 | Diretriz permanente do refrigerante ([`22`](./22-DIRETRIZ-REFRIGERANTE.md)) | Proprietário |
| 2026-12-25 | 2B.4-B no motor e no app: contorno preciso da peça, textos com origem, inspeção nova como opção a mais | Proprietário |
| 2026-12-26 | Próxima etapa: reavaliar a qualidade gráfica e a interação do simulador 2D em Vulkan; por ora só o registro, sem código, APK ou merge | Proprietário |
| 2026-12-25 | `REV-07` sobre `ccb541a` em vez de `316516d`, para uma só passada cobrir a Parte 3 | Agente (o proprietário pode revisar) |

### 4.3 Decisões em aberto (do proprietário)

> Lista completa das decisões sobre R-02, `REV-07`, Parte 3 e aparelho real: [`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §10.

1. **Dois motores 3D:** mantidos por ora. Falta a decisão definitiva (Filament, `gfx::render3d` em Vulkan, ou ambos) antes da V0.3.
2. **Critério da 02B (A-10):** aceitar ou não os valores separados por medida de [`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §6.1.
3. **Ponteiro na `main`** (`AGENTS.md`): análise separada.
4. **Segurança:** Há uma pendência de segurança na publicação do APK, anterior a este projeto, comunicada ao proprietário em 2026-12-25; os detalhes não ficam no repositório público. Perguntar a ele antes de tratar de assinatura ou distribuição.

---

## 5. Situação das Etapas

| Situação | Etapa |
|---|---|
| **Concluída** | Auditoria e arquitetura (documentos `00` a `03`, ADR-001 a 010) |
| **Concluída** | V0.1 Parte 1 (`3075d01`) |
| **Implementada, sem validação em aparelho** | V0.1 Parte 2 (PR 151, incorporado em `e232530`) |
| **Implementada, sem validação em aparelho** | Integração com a `main` e CI de validação (PR 152, incorporado em `6ce515e`) |
| **Encerrada** | Etapa de desenvolvimento de 2026-12-25 |
| **Concluída** | Revisão dos PRs 151 e 152 e correção de G-01, G-02 e R-01 ([`11`](./11-REVISAO-INDEPENDENTE.md)); R-02 em aberto |
| **Concluída** | Análise das próximas etapas e plano em paralelo ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md)) |
| **Implementada, sem validação em aparelho** | R-02 (`c78b4ab`) e V0.1 Parte 3 (`ccb541a`, ADR-014) |
| **Encaminhada ao Antigravity** | `REV-07` e, depois, ferramentas de medição ([`14`](./14-INSTRUCOES-ANTIGRAVITY.md)) |
| **Corrigida, sem execução real** | NDK e CMake no `apk.yml` (A-08); providências da integração em [`09`](./09-HANDOFF.md) §13 |
| **Aguardando o proprietário** | Parte seguinte da V0.1 |
| **Adiada, não aprovada** | Teste funcional do APK; Etapa 02A e medições da 02B |
| **Pendente** | Resto da V0.1: 3D mínimo, *compute* (10 mil partículas), `SwappyVk`, `APerformanceHint`, `setMode`, GLM |
| **Pendente** | Critérios de aprovação da 02B ([`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) §3.2) |
| **Implementada, sem validação em aparelho** | V0.2 Parte 1: simulador 2D em Vulkan a partir da BCCT, no Laboratório (ADR-015) |
| **Implementada, sem validação em aparelho** | Navegação por gestos e tela adaptativa (ADR-016) |
| **Implementada, sem validação em aparelho** | V0.2 2A: atualização dinâmica da cena (ADR-018) |
| **Implementada, sem uso pelo app** | V0.2 2B.1: modelo técnico compartilhado (ADR-019) |
| **Implementada; testada no APK 26122519, sem relato item a item** | V0.2 2B.2: cena versão 3 (ADR-020) |
| **Implementada; testada no APK 26122519, sem relato item a item** | V0.2 2B.3: toque, cartão e inspeção (ADR-021) |
| **Concluída** | V0.2 2B.4-A1 a A3: análise, concepção e propostas do compressor MTZ80-9VI |
| **Implementada, com APK de teste e sem relato de aparelho** | V0.2 2B.4-B: vista em camadas do compressor de referência ([`25`](./25-VISTA-EM-CAMADAS-NO-MOTOR.md)) |
| **Próxima, não iniciada** | Reavaliação da qualidade gráfica e da interação do simulador 2D em Vulkan ([`09`](./09-HANDOFF.md) §14) |
| **Aguardando o proprietário** | V0.2 2B.4-C a E, 2B.5 a 2B.9 ([plano](./planos/2026-12-25-v02-parte2b.md)) e 2C (integração, refinamento e validação final) |
| **Adiado sem data** | Modo Ao vivo no Vulkan |
| **Pendente** | V0.3 → V0.4 → V1.0 (seção 1) |

---

## 6. Autorizações e Restrições do Proprietário

**Autorizado:** só o registro da próxima etapa e a atualização destes documentos (2026-12-26); 2B.4-A1 a A3 e 2B.4-B, com o APK de teste 26122523 (2026-12-25, concluídas); APK de teste da V0.2 2A a 2B.3, `versionCode` 26122519 (2026-12-25, testado; achado o desenho esticado ao girar, corrigido no motor) e o 26122520 com essa correção (giro confirmado no aparelho); correção da interface em paisagem e nova navegação por gestos (2026-12-25, concluída, ADR-016); APK de teste com essas mudanças (`versionCode` 26122507, entregue); APK experimental "Refrigeração Vulkan" nas versões de teste do Vulkan (2026-12-25); V0.2 Parte 1 (2026-12-25, concluída); R-02, V0.1 Parte 3 com condições (concluídas) e tarefas do Antigravity de [`14`](./14-INSTRUCOES-ANTIGRAVITY.md) (2026-12-25); incorporação dos PRs 151 e 152 em `feat/simulador-vulkan` (2026-12-25, concluída); correção de G-01, G-02 e R-01 (2026-12-25, concluída); documentação em `docs/simulador-vulkan/`; script de baseline 02A; V0.1 Partes 1 e 2; integração da `main` em branch de trabalho e CI de validação (commit, *push* e PR em rascunho, sem merge); revisão independente do código por outra IA, só leitura do código e registro dos achados.

**Proibido sem nova autorização expressa:**
- reiniciar o projeto, simplificar a arquitetura ou descartar funcionalidades existentes;
- merge na `main`, APK de produção e Releases;
- alterar o `apk.yml` além da etapa do NDK e do CMake;
- implementação decorrente da reavaliação gráfica, 2B.4-C em diante, partes seguintes da V0.1, renderização avançada, Vulkan Compute, motores científicos;
- alterar o comportamento da BCCT, do BLE ou do Wear OS;
- sobrescrever documentação histórica;
- inventar medições;
- registrar credenciais ou segredos.

Uma autorização vale **só para o que ela nomeia**. Pedir documentação não autoriza código; autorizar uma etapa não autoriza a seguinte.

---

## 7. Adiamento dos Benchmarks Físicos

Por decisão do proprietário (2026-12-25, ADR-012), ficam adiados, **sem data**: a Etapa 02A, todas as medições de desempenho, térmica, memória e bateria no Galaxy S25 Ultra e o teste funcional do APK no aparelho. **Nenhum deles está aprovado.**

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

> [!IMPORTANT]
> **2026-12-26, vale sobre as notas abaixo:** a próxima etapa é a **reavaliação da qualidade gráfica e da interação do simulador 2D em Vulkan**, definida pelo proprietário. Passos em [`09`](./09-HANDOFF.md) §14; limitações conhecidas em §10.1. Mudança de código só com autorização própria.

> [!NOTE]
> **2026-12-25 (registro anterior):** V0.2 2A, 2B.1, 2B.2 e 2B.3 implementadas. Próximo passo, só com autorização: **V0.2 2B.4**. O Ao vivo citado abaixo está adiado sem data.

> [!NOTE]
> **Atualização mais recente (2026-12-25):** gestos e tela adaptativa implementados (ADR-016). O proprietário relatou que os gestos ficaram bons no `versionCode` 26122507. Próxima ação: ele decidir o passo seguinte.

> [!NOTE]
> **Atualização de 2026-12-25:** a V0.2 Parte 1 está implementada. **Próxima etapa: teste no aparelho (quando o proprietário quiser) e, com autorização, a V0.2 Parte 2** (cena atualizada com a tela aberta, toque em peça, modo Ao vivo).

> [!NOTE]
> **Atualização de 2026-12-25:** a revisão foi feita ([`11-REVISAO-INDEPENDENTE.md`](./11-REVISAO-INDEPENDENTE.md)). Os PRs 151 e 152 já foram incorporados e a Parte 3 está feita. **Próxima etapa: `REV-07` no Antigravity, com a instrução pronta de [`14-INSTRUCOES-ANTIGRAVITY.md`](./14-INSTRUCOES-ANTIGRAVITY.md) §1.** O texto abaixo fica como registro.

**Revisão independente do código da Parte 2 e da integração**, por outra IA, **de preferência no Antigravity** (decisão do proprietário em 2026-12-25).

- **Modelo e esforço:** o modelo mais capaz que a ferramenta oferecer, com raciocínio/esforço **alto**.
- **Por que:** tudo foi revisado só por quem escreveu, há JNI, *threads* e ciclo de vida que ainda não rodaram em aparelho, e a revisão não depende dele.
- **Não fecha a `REV-07`**, salvo se o proprietário decidir assim.

### 9.1 Instrução completa (copiar e colar)

```text
Faça uma revisão independente do simulador Vulkan do repositório
https://github.com/juliofernandesfreitas/refrigeracao

Comece pela branch certa (a pasta docs não está na main, e a cópia em
feat/simulador-vulkan está desatualizada):
  git fetch origin
  git checkout claude/simulador-integracao-main
Se os PRs 151 e 152 já tiverem sido incorporados, use feat/simulador-vulkan.

Leia, nesta ordem: docs/simulador-vulkan/09-HANDOFF.md,
10-COORDENACAO-CHATGPT.md e 04-ESTADO-ATUAL.md. Antes de alterar qualquer
arquivo, diga em poucas linhas o que entendeu e o que vai fazer.

Tarefa: revisão independente, SEM implementar e sem corrigir.
Escopo: native/vk_engine/, native/shaders/,
android/app/src/main/cpp/jni_entry.cpp, os arquivos Kotlin em
.../campo/simulador/, src/ui/simulador/native/, android/app/build.gradle,
as resoluções do commit 338a587, a correção ecfec5c,
.github/workflows/simulador.yml e tools/simulador/.
Foco: falhas de JNI e de memória, concorrência e ciclo de vida (rotação,
segundo plano, superfície destruída), erros Vulkan, regressões no app.

Entregue os achados por gravidade, cada um com arquivo, linha, cenário de
falha e se foi reproduzido ou é só leitura. Separe o verificado do não
verificado.

Registre o resultado em docs/simulador-vulkan/11-REVISAO-INDEPENDENTE.md e
atualize 08, 09 e 10, numa branch própria, com PR em rascunho (base:
claude/simulador-integracao-main, ou feat/simulador-vulkan se os PRs já
tiverem sido incorporados).

Proibido: merge; alterar a main; iniciar a Parte 3; novas implementações;
alterar código; apagar histórico; inventar medições; registrar segredos ou
dados pessoais (o repositório é público). Benchmarks e teste no aparelho
estão adiados e não aprovados.
```

---

## 10. Transferência de Coordenação entre IAs

Vale para **ChatGPT, Gemini, Claude Code, Antigravity e Codex**. O repositório tem `AGENTS.md`, `CLAUDE.md` e `GEMINI.md`, que apontam para cá, mas não presuma que toda ferramenta os carregue sozinha.

### 10.1 Quem entrega (antes de parar ou quando a cota estiver acabando)
1. Fazer commit e *push* de tudo; conferir `git status` limpo e a branch remota igual à local.
2. Atualizar [`09-HANDOFF.md`](./09-HANDOFF.md) (estado e próxima ação) e, se mudou, este documento, [`04`](./04-ESTADO-ATUAL.md), [`05`](./05-DECISOES-TECNICAS.md), [`06`](./06-VALIDACAO-E-TESTES.md) e [`08`](./08-HISTORICO-ALTERACOES.md).
3. Escrever no repositório tudo o que só existir na conversa: decisões, autorizações, erros, comandos, ajustes de ambiente.
4. Separar o que foi **verificado** do que **não foi**.
5. Se ficou trabalho pela metade: commit marcado como tal, com o próximo passo exato no handoff.

### 10.2 Quem recebe
1. Ir para `feat/simulador-vulkan` e ler na ordem da seção 3.
2. Conferir o estado real (`git log`, testes) antes de confiar no texto.
3. Responder ao proprietário, em poucas linhas, o que entendeu e o que vai fazer, **antes de alterar arquivos**.
4. Só um agente escreve em uma branch por vez.

### 10.3 Texto de abertura (qualquer ferramenta)

```text
Assuma a coordenação do simulador Vulkan do repositório
juliofernandesfreitas/refrigeracao. Leia docs/simulador-vulkan/09-HANDOFF.md e
10-COORDENACAO-CHATGPT.md na branch feat/simulador-vulkan (a cópia da
main está desatualizada). Antes de alterar qualquer coisa, diga em poucas linhas
o estado atual, o que está autorizado e o que você propõe fazer.
```

### 10.4 Conforme o acesso da ferramenta

| Acesso | Como trabalhar |
|---|---|
| Escreve no repositório (em geral Claude Code, Codex, Antigravity) | Branch própria, commits, PR para `feat/simulador-vulkan` |
| Só lê, ou não acessa (em geral ChatGPT e Gemini em conversa) | O proprietário anexa o `09`, o `10` e os arquivos da tarefa. A IA devolve o arquivo completo ou um *patch*; quem tem acesso aplica e faz o commit. **Nada é considerado feito sem commit.** |

O acesso real depende do plano e da configuração de cada ferramenta: confira no início.

