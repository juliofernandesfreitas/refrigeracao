# 11 — Revisão Técnica dos PRs 151 e 152

**Data:** 2026-12-25 (revisão e correções)
**Revisor:** Claude Code, em sessão sem o histórico da sessão que escreveu o código
**Autorização:** proprietário — revisão conforme [`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md) §9.1; depois, correção de G-01, G-02 e R-01
**Código final:** `ba0e743` (branch `claude/simulador-integracao-main`, PR 152), contra a `main` `e2c1af1`

> [!NOTE]
> O código também foi escrito com o Claude Code. A sessão é independente, a ferramenta não: esta revisão **não fecha a `REV-07`**.

---

## 1. Resultado

- **G-01, G-02 e R-01 corrigidos**, cada um com teste que falhou antes e passa depois.
- **Nenhum impedimento técnico** para incorporar o PR 151 e depois o PR 152 em `feat/simulador-vulkan`, com *merge commit*. Falta só a autorização do proprietário e tirar os dois de rascunho.
- **R-02 continua em aberto** (baixa): tratar antes de um PR para a `main`.
- A primeira passada desta revisão **não encontrou G-01 nem G-02**; os dois vieram do Gemini e foram confirmados no código.

---

## 2. Apontamentos

| Id | Origem | Gravidade | Situação | Commit |
|---|---|---|---|---|
| G-01 | Gemini | média | **corrigido** | `32ced10` |
| G-02 | Gemini | baixa | **corrigido** | `ba0e743` |
| R-01 | esta revisão | média | **corrigido** | `96a7eea` |
| R-02 | esta revisão | baixa | em aberto | — |

### G-01 — *Swapchain*: resultado de `vkGetSwapchainImagesKHR` ignorado

- **Problema:** em [`swapchain.cpp`](../../native/vk_engine/rhi/swapchain.cpp), as duas chamadas ignoravam o `VkResult`. Com erro na primeira, ou contagem zero, a *swapchain* era dada como criada sem nenhum *framebuffer*, e o primeiro quadro leria fora do vetor. Com erro ou `VK_INCOMPLETE` na segunda, seguia criando *image views* sobre imagens nulas.
- **Correção:** os dois resultados são conferidos (`VK_INCOMPLETE` também é falha) e a contagem, validada. Em falha, a *swapchain* é destruída, nada mais é criado e o erro `swapchain_images_unavailable` é devolvido.
- **Teste:** [`vk_engine_surface_test.cpp`](../../native/tests/vk_engine_surface_test.cpp) troca os ponteiros do `volk` e injeta as quatro falhas. Antes da correção: falhava nas quatro e no motor.

### G-02 — `Activity` destruída

- **Contexto:** [`SimuladorVulkanPlugin.kt`](../../android/app/src/main/java/app/refrigeracao/campo/simulador/SimuladorVulkanPlugin.kt) pede a abertura numa *thread* de fundo e monta a tela depois, na de interface. Se o sistema destruir a `Activity` no intervalo, `isFinishing` fica falso e `handleOnDestroy` já terá passado: a tela e a *thread* do motor seriam criadas sem ninguém para fechá-las. A condição é necessária.
- **Correção:** `activityPodeReceberPoc` exige `!isFinishing && !isDestroyed`. A resposta continua `activity_unavailable`.
- **Teste:** [`ActivityPodeReceberPocTest.kt`](../../android/app/src/test/java/app/refrigeracao/campo/simulador/ActivityPodeReceberPocTest.kt), na JVM, com os três casos. Antes da correção: falhava no caso destruída. Cobre a condição, não a corrida entre as *threads* (exigiria teste instrumentado ou Robolectric).

### R-01 — p95 errado

- **Problema:** o motor chamava `percentileMs(0.95F)` numa escala de 0 a 100 e publicava quase o menor tempo de quadro (2,0 ms onde o certo eram 40 ms).
- **Correção:** `FrameStats` expõe só `p95Ms()`; `percentileMs` ficou privado.
- **Teste:** no motor, um em cada dez quadros é atrasado em 100 ms e o `frameP95Ms` publicado tem de ser pelo menos 90 ms (antes: falhava); em [`vk_engine_logic_test.cpp`](../../native/tests/vk_engine_logic_test.cpp), o caso dos 40 ms.

### R-02 — Um PR para a `main` não passaria por nenhuma validação

- **Onde:** [`simulador.yml`](../../.github/workflows/simulador.yml) só dispara em `feat/simulador-vulkan`; o `apk.yml` só em *push*.
- **Correção proposta:** incluir `main` em `pull_request.branches` antes de abrir esse PR.

---

## 3. Efeitos sobre o ciclo de vida

- **Vulkan (G-01):** a falha na recriação leva o motor a `Failed`; o Kotlin vê isso na sondagem de 1 Hz (ou no `surfaceChanged` da primeira abertura), fecha a PoC e o app segue no Canvas 2D. O teste confere que, depois da falha, segundo plano, retorno, `detach` e destruição funcionam, com 0 mensagens das *Validation Layers*.
- **Android (G-02):** só acrescenta uma recusa. Fechar, voltar, segundo plano e superfície destruída não mudaram.
- **R-01:** muda só o número publicado.

---

## 4. Validação

| Verificação | Onde | Resultado |
|---|---|---|
| `npm test` | local e CI | 88 arquivos, 1104 testes |
| `ctest` (lavapipe + *Validation Layers*) | local e CI | 4/4 |
| `ctest` com ASan/UBSan (`detect_leaks=0`) | local | 4/4 |
| `assembleDebug`, `assembleRelease`, testes unitários, lint | local e CI | aprovados |
| HTML offline | local e CI | montado |
| Auditoria dos APKs (ABIs e 16 KB) | local e CI | aprovada |
| CI do código final `ba0e743` | [execução 51702873236](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51702873236) | **aprovada** |

Da primeira passada, não repetidos: ThreadSanitizer no teste do motor (3 execuções sem avisos, antes destas correções, que não mudam a concorrência); leitura de sincronização, memória, JNI e ciclo de vida; comparação das áreas protegidas com a `main` (BCCT, BLE, Wear OS, Canvas 2D, visualizador Filament, `apk.yml` idênticos — nenhum deles foi tocado nas correções).

---

## 5. Não verificado e riscos que restam

- Nada rodou em aparelho ou emulador; a ponte JNI não tem teste automatizado.
- Abrir a PoC cria o dispositivo e o *pipeline* na *thread* de interface (tempo não medido).
- A sondagem Vulkan roda em todo aparelho `arm64` ao abrir o simulador ou "Sobre o app", inclusive com Canvas 2D forçado. Um driver que derrube o processo não pode ser capturado. Testar num aparelho antes da `main`.

---

## 6. Plano de incorporação (aguarda autorização)

A ordem importa: o PR 151 sozinho ainda tem G-01, G-02 e R-01; as correções estão no 152. Incorporar os dois em seguida.

1. Tirar o PR 151 de rascunho e incorporar em `feat/simulador-vulkan` com **merge commit** (nunca *squash* ou *rebase*).
2. Tirar o PR 152 de rascunho, conferir que o *diff* ficou só com a integração e as correções e incorporar com **merge commit**.
3. Esperar o `simulador.yml` do *push* em `feat/simulador-vulkan` ficar verde.
4. Só depois, se quiser, apagar as branches `claude/*` do simulador.

As duas incorporações foram **simuladas localmente** (com `ba0e743`): sem conflito, e a árvore final ficou idêntica à do PR 152. Nada disso publica APK ou atualização.

**Antes de um futuro merge na `main`:** R-02, teste no aparelho, `REV-07` e autorização expressa. Um merge na `main` publica APK e atualização web automaticamente.

---

## 7. Prompt proposto para a V0.1 Parte 3 (não iniciada)

O escopo da Parte 3 não estava definido; o abaixo é uma **proposta**, escolhida por poder ser verificada no computador enquanto o teste no aparelho está adiado.

```text
Inicie a V0.1 Parte 3 do simulador Vulkan (juliofernandesfreitas/refrigeracao).

Pré-condição: PRs 151 e 152 incorporados em feat/simulador-vulkan com a CI
verde. Se não estiverem, pare e avise.

Leia só: docs/simulador-vulkan/09-HANDOFF.md, 11-REVISAO-INDEPENDENTE.md e os
itens 1 e 14 de 03-PLANO-IMPLEMENTACAO.md §3.1.

Autorizo, e só isto:
1. VK_ERROR_DEVICE_LOST completo: destruição ordenada, uma tentativa de
   reinicialização e, na segunda falha da sessão, fechar a PoC e voltar ao
   Canvas 2D.
2. simulateDeviceLost, só em build de depuração.
3. Tempo de GPU por quadro com VkQueryPool, na tela e no evento metrics,
   omitido quando o aparelho não suportar.

Fora do escopo: 3D, compute, SwappyVk, ADPF, motores científicos, BCCT, BLE,
Wear OS, apk.yml e qualquer merge.

Como trabalhar: branch própria a partir de feat/simulador-vulkan; teste que
falha antes de cada mudança; durante o trabalho, só os testes afetados; no fim,
a CI completa e uma única auto-revisão; PR em rascunho. Atualize 04, 08, 09 e
10 em português. Não publique credenciais. Benchmarks e teste no aparelho
seguem adiados: não declare metas de desempenho.
```

**Modelo e esforço:** o modelo mais capaz disponível, esforço alto (sincronização nativa).
