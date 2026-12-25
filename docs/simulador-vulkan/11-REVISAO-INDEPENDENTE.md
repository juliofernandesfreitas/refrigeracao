# 11 — Revisão Técnica dos PRs 151 e 152

**Data:** 2026-12-25
**Revisor:** Claude Code, em sessão nova, sem o histórico da sessão que escreveu o código
**Autorização:** proprietário, conforme [`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md) §9.1
**Checkpoint revisado:** `f63ff1f` (código em `dd8d55f`), contra a `main` `e2c1af1`

> [!NOTE]
> O código também foi escrito com o Claude Code. A sessão é independente, a ferramenta não: esta revisão **não fecha a `REV-07`**.

---

## 1. Resultado

- **Nenhuma falha crítica** e **nenhum impedimento** para incorporar os PRs 151 e 152 em `feat/simulador-vulkan`.
- Um defeito reproduzido (R-01), a corrigir antes de qualquer medição.
- Uma lacuna de CI (R-02), a corrigir antes de um PR para a `main`.
- **Pendente:** o proprietário citou duas ressalvas do Gemini sobre o PR 151. O texto delas não está nos PRs, nos comentários nem no repositório, e **não foram avaliadas**. A conclusão acima vale sem considerá-las.

---

## 2. Achados

### R-01 (média) — O "p95" mostrado é quase o menor tempo de quadro

- **Onde:** [`engine.cpp`](../../native/vk_engine/runtime/engine.cpp) linha 367 chama `percentileMs(0.95F)`; [`frame_stats.hpp`](../../native/vk_engine/runtime/frame_stats.hpp) linha 29 espera o valor de 0 a 100. O número vai para a tela e para o evento `metrics`.
- **Reproduzido:** com 4 quadros de 2,0 ms, 212 de 8,3 ms e 24 de 40 ms, o motor informa **2,0 ms**; o p95 correto é **40 ms**.
- **Risco:** numa medição no aparelho, a meta P95 ≤ 7,5 ms pareceria cumprida mesmo com engasgos. Nenhum número foi registrado até agora ([`07-BENCHMARKS.md`](./07-BENCHMARKS.md) sem medições).
- **Por que o teste não pegou:** [`vk_engine_logic_test.cpp`](../../native/tests/vk_engine_logic_test.cpp) chama a função com `95.0F`; a chamada do motor não é testada.
- **Correção proposta:** trocar por `95.0F`, de preferência num método `p95Ms()` de `FrameStats`, usado pelo motor e coberto pelo teste. **Não aplicada** (sem autorização para implementar).

### R-02 (baixa) — Um PR para a `main` não passaria por nenhuma validação

- **Onde:** [`simulador.yml`](../../.github/workflows/simulador.yml) linhas 5 a 9 só dispara em `feat/simulador-vulkan`; o `apk.yml` só dispara em *push*.
- **Risco:** a incorporação futura na `main` seria publicada sem `ctest` nem auditoria dos APKs.
- **Correção proposta:** incluir `main` em `pull_request.branches` antes de abrir esse PR.

---

## 3. O que foi conferido sem achados

| Área | Como | Resultado |
|---|---|---|
| Concorrência do motor | ThreadSanitizer no `vk_engine_surface_test`, 3 execuções (**novo**) | 79/79, sem avisos. Acessos feitos de dentro do driver, das *Validation Layers* e do LLVM (não instrumentados) foram suprimidos |
| Sincronização Vulkan | Leitura de `engine.cpp`, `swapchain.cpp`, `tube_renderer.cpp`; teste da CI exige 0 mensagens das *Validation Layers* | *Fences*, semáforos por quadro e por imagem, dependências do *render pass* e esperas antes de destruir estão coerentes |
| Memória | Leitura da ordem de criação e destruição; ASan/UBSan da Parte 2 não repetidos | Sem vazamento ou uso após liberação identificado |
| JNI | Leitura | `ANativeWindow` liberado em todos os caminhos; *buffer* direto com capacidade conferida; `detach` bloqueia até soltar a superfície |
| Ciclo de vida Android | Leitura, com a ordem dos *callbacks* do Capacitor conferida | Fechar, voltar, segundo plano, superfície destruída e destruição da *Activity* soltam o motor |
| Arquiteturas e 16 KB | Log da CI (auditoria dos dois APKs) | Aprovada: motor só em `arm64-v8a`, demais bibliotecas também em `armeabi-v7a`, ELF e `zipalign` de 16 KB |
| Funcionalidades existentes | `git diff origin/main HEAD` | BCCT, `src/data`, Canvas 2D (`canvas/`), BLE (`InstrumentosService`), `relogio/`, visualizador, `apk.yml`, `relogio.yml` e dependências npm idênticos à `main`. Conflitos do *merge* só somam os dois lados |
| Publicação | Gatilhos do `apk.yml` | Incorporar em `feat/simulador-vulkan` **não publica** APK nem atualização |

### CI no checkpoint revisado

`f63ff1f`, [execução 51698547489](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51698547489): **aprovada**. `npm test` 88 arquivos, `ctest` 4/4, `assembleDebug`, `assembleRelease`, testes unitários e lint, auditoria dos APKs.

O PR 151 sozinho não tem execução no GitHub (o *workflow* só entra com o 152); o conteúdo dele está contido no checkpoint aprovado.

---

## 4. Não verificado e riscos que restam

- Nada rodou em aparelho ou emulador; a ponte JNI não tem teste automatizado.
- Abrir a PoC cria o dispositivo e o *pipeline* na *thread* de interface (tempo não medido).
- A sondagem Vulkan roda em todo aparelho `arm64` ao abrir o simulador ou "Sobre o app", inclusive com Canvas 2D forçado. Um driver que derrube o processo não pode ser capturado. É o principal caminho pelo qual esta mudança alcança quem não usa a PoC: testar num aparelho antes da `main`.

---

## 5. Plano de incorporação (aguarda autorização)

1. **Recomendado antes:** corrigir o R-01 na branch do PR 152 (correção e teste) e esperar a CI.
2. Enviar o texto das duas ressalvas do Gemini, para avaliação.
3. Tirar o PR 151 de rascunho e incorporar em `feat/simulador-vulkan` com **merge commit** (nunca *squash* ou *rebase*).
4. Tirar o PR 152 de rascunho, conferir que o *diff* ficou só com a integração e incorporar com **merge commit**.
5. Esperar o `simulador.yml` do *push* em `feat/simulador-vulkan` ficar verde.
6. Só depois, se quiser, apagar as branches `claude/*` do simulador.

**Antes de um futuro merge na `main`:** R-02, teste no aparelho, `REV-07` e autorização expressa. Um merge na `main` publica APK e atualização web automaticamente.

---

## 6. Prompt proposto para a V0.1 Parte 3

O escopo da Parte 3 não estava definido; o abaixo é uma **proposta**, escolhida por poder ser verificada no computador enquanto o teste no aparelho está adiado.

```text
Inicie a V0.1 Parte 3 do simulador Vulkan (juliofernandesfreitas/refrigeracao).

Pré-condição: PRs 151 e 152 incorporados em feat/simulador-vulkan com a CI
verde. Se não estiverem, pare e avise.

Leia só: docs/simulador-vulkan/09-HANDOFF.md, 11-REVISAO-INDEPENDENTE.md e os
itens 1 e 14 de 03-PLANO-IMPLEMENTACAO.md §3.1.

Autorizo, e só isto:
1. Corrigir o p95 (R-01) com teste, se ainda não foi corrigido.
2. VK_ERROR_DEVICE_LOST completo: destruição ordenada, uma tentativa de
   reinicialização e, na segunda falha da sessão, fechar a PoC e voltar ao
   Canvas 2D.
3. simulateDeviceLost, só em build de depuração.
4. Tempo de GPU por quadro com VkQueryPool, na tela e no evento metrics,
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
