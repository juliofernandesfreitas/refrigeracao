# 04 — Estado Atual do Projeto

**Última atualização:** 2026-12-26 (passagem de coordenação)  
**Agora (2026-12-26):** V0.2 2A, 2B.1 a 2B.3 e 2B.4-B (M1 a M6) em `feat/simulador-vulkan`, fora da `main`; último código `69978ba`; APK de teste 26122523 testado pelo proprietário, que não ficou satisfeito com a aparência do compressor. **Tela cheia em escala implementada no Canvas 2D e no Vulkan** ([`26`](./26-REAVALIACAO-GRAFICA.md) §14 e §15), sem teste em aparelho. Estado completo, limitações e pendências: [`09`](./09-HANDOFF.md) §3, §10.1, §13 e §14.  
**Antes (2026-12-25):** V0.2 2A, atualização dinâmica da cena (ADR-018), em `feat/simulador-vulkan`; modo Ao vivo no Vulkan adiado sem data ([`03`](./03-PLANO-IMPLEMENTACAO.md) §1.1). Estado vigente: [`09`](./09-HANDOFF.md). O texto abaixo é o registro anterior.  
**Agente responsável pelo checkpoint:** Claude Code  
**Branch ativa:** `feat/simulador-vulkan`  
**Commit da `main` integrado:** `e2c1af1` (base original do simulador: `3cd7f5e`)  
**Checkpoint atual:** `bd8e420` (Parte 3, A-08 e validação na imagem da publicação); anterior: `ccb541a` (V0.1 Parte 3)  
**Depois (2026-12-25):** navegação por gestos e tela adaptativa (ADR-016), paisagem, segundo plano e desempenho sem confirmação em aparelho; APK de teste `versionCode` 26122507 entregue; o proprietário relatou que os gestos ficaram bons.  
**Depois (2026-12-25):** paisagem alargada e equipamentos redesenhados (ADR-017, cena versão 2), sem APK nem teste em aparelho.  
**Status de implementação:** V0.1 Partes 1, 2 e 3 implementadas em `feat/simulador-vulkan` (ADR-014). **Nada foi executado em aparelho ou emulador**; teste funcional e *benchmarks* adiados pelo proprietário e **não aprovados**. O simulador do app continua no Canvas 2D. `REV-07` encaminhada ao Antigravity ([`14`](./14-INSTRUCOES-ANTIGRAVITY.md)); partes seguintes, Vulkan Compute, motores científicos e merge na `main` sem autorização.

> [!IMPORTANT]
> **A-08 (obrigatória antes da `main`): corrigida em 2026-12-25**, com autorização, só em `feat/simulador-vulkan`. O `apk.yml` instala o NDK `28.2.13676358` e o CMake `3.31.6` antes de publicar qualquer coisa. O workflow em si **não foi executado**, porque ele publica; ver [`09`](./09-HANDOFF.md) §13 para o que fazer no dia da integração.

---

## 1. Posição no Roadmap (Sequência Revisada — ADR-009)

| Etapa | Descrição | Estado |
|---|---|---|
| Etapa 01 | Auditoria técnica, científica e arquitetural do simulador atual | **CONCLUÍDA E APROVADA** |
| Etapa 01.5 | Especificação Alternativa C + implantação do protocolo documental (`f4e2b93`) | **CONCLUÍDA E APROVADA** |
| **Etapa 02A** | **Baseline empírico do simulador atual no Samsung Galaxy S25 Ultra físico** | **PROCEDIMENTO PRONTO (`07-BENCHMARKS.md`) · ADIADA PELO PROPRIETÁRIO (ADR-012)** |
| **Etapa 02B / V0.1** | **PoC mínima Vulkan Nativo + Capacitor (Plugin/Kotlin/JNI/C++20/SurfaceView/2D+3D/Compute/SwappyVk/DeviceLost/Fallback)** | **PARTES 1, 2 E 3 IMPLEMENTADAS** (infraestrutura, detecção, fallback; `SurfaceView`, *swapchain*, 2D mínimo, ciclo de vida; recuperação da GPU, medidas e ritmo adaptativo) · **teste em aparelho pendente** · **Partes seguintes aguardando autorização** |
| **V0.2 Parte 1** | Primeiro simulador Vulkan 2D a partir da BCCT, no Laboratório (ADR-015) | **IMPLEMENTADA · não executada em aparelho** |
| Etapa 03 | Núcleo científico portátil C++20/WASM (`refrigeracao_sci_core` — 5 motores) + `ciclo-props.bin` | **PENDENTE (DEPENDE DA APROVAÇÃO DE 02A E 02B)** |
| Etapa 04 | Motor 2D MSDF completo + Vulkan Compute multifásico + Gráficos $\log(P)\text{–}h$ e $P\text{–}V$ | **PENDENTE** |
| Etapa 05 | Motor 3D PBR completo + Protótipo Compressor Alternativo e VET em corte | **PENDENTE** |
| Etapa 06 | Expansão completa do parque 3D (7 compressores × 3 construções, 4 expansões, serpentinas) | **PENDENTE** |
| Etapa 07 | Extensibilidade N3 (CFD Viewer) e ciclos avançados ($\text{CO}_2$ transcrítico) | **FUTURO** |

---

## 2. Estado de Cada Motor e Subsistema

| Subsistema / Motor | Estado Atual | Observações |
|---|---|---|
| Aplicativo Web/Preact + Capacitor 8 | Plugin `SimuladorVulkan` registrado em `MainActivity` | Linha "Vulkan no APK" em `SobreApp`; plugin opcional (sem aumento de `APK_MINIMO`) |
| BCCT ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/)) | Idêntica à `main` (`e2c1af1`) | Fonte científica soberana preservada |
| Simulador Canvas 2D ([`src/ui/simulador/`](../../src/ui/simulador/)) | Ativo e preservado (desenho igual ao da `main`; `RefrigerationCanvas` ganhou a propriedade `suspenso`, que para o laço enquanto a PoC o cobre e preserva o estado) | Alvo do baseline 02A e fallback universal obrigatório |
| BLE (Elitech LMG-10W + Testo 552) & `InstrumentosService` | Idênticos à `main` | Validação de coexistência no aparelho pendente |
| Módulo Wear OS ([`relogio/`](../../relogio/)) | Idêntico à `main` | AGP `8.13.0` + Kotlin `2.2.21` (projeto separado) |
| PoC Vulkan Nativo (`SimuladorVulkanPlugin` + `vk_engine` mínimo) | **V0.1 Partes 1, 2 e 3 implementadas** | [`native/vk_engine/`](../../native/vk_engine/), [`native/shaders/`](../../native/shaders/), [`jni_entry.cpp`](../../android/app/src/main/cpp/jni_entry.cpp), `SimuladorSurfaceHost.kt`, [`ponteVulkan.ts`](../../src/ui/simulador/native/ponteVulkan.ts), `TestePocVulkan.tsx`. Desenha só a cena sintética da PoC; o simulador segue no Canvas 2D |
| Simulador 2D em Vulkan (V0.2 Parte 1) | **Implementado, só no Laboratório** | Cena montada em TypeScript a partir da BCCT; o nativo só desenha. O padrão continua sendo o Canvas 2D |
| 5 Motores Científicos (`sci::thermo`, `heat`, `fluid`, `numerics`, `geom`) | Especificados em `02-ARQUITETURA-VULKAN.md` | **Reordenados para Etapa 03** (após validar 02A e 02B) |
| Documentação `docs/simulador-vulkan/` (`00` a `12`, `14` e `planos/`; `13` e `15` reservados ao Antigravity) | **Atualizada na Parte 3 (2026-12-25)** | Relatórios históricos `01` e `02` preservados |

---

## 3. Bloqueios, Pendências e Revisão Arquitetural

1. **Incorporação (2026-12-25, autorizada):** PR 151 (`e232530`) e PR 152 (`6ce515e`) em `feat/simulador-vulkan`, com *merge commits*; CI aprovada. A `main` não mudou, nenhum APK foi publicado, as branches anteriores foram mantidas e a Parte 3 ficou para autorização posterior (item 8).
2. **Revisão dos PRs 151 e 152 (2026-12-25):** concluída; G-01, G-02 e R-01 corrigidos; R-02 corrigida depois (`c78b4ab`) ([`11`](./11-REVISAO-INDEPENDENTE.md)).
3. **`REV-07`** (revisão técnica independente externa): autorizada; instruções em [`14`](./14-INSTRUCOES-ANTIGRAVITY.md), sobre `ccb541a`. Ainda não executada.
4. **Adiados, não aprovados:** teste funcional do APK, Etapa 02A e medições da 02B ([`07-BENCHMARKS.md`](./07-BENCHMARKS.md)).
5. **Pontos de auto-revisão `REV-01` a `REV-06`:** incorporados à especificação em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md#52-auto-revisão-arquitetural-interna-7-pontos-críticos-verificados-e-endereçados-antes-da-etapa-02b); o item sobre Kotlin `2.2.21` foi substituído no `:app` pela ADR-013.
6. **Checkpoints concluídos no ambiente remoto:** Parte 1 (`ctest` 1/1, Vitest 956/956); Parte 2 (`ctest` 4/4, Vitest 960/960, ADR-011); integração com a `main` (`ctest` 4/4, Vitest 1104/1104, CI aprovada, ADR-013). Os conflitos com a `main` e a falta de CI de validação foram resolvidos e estão em `feat/simulador-vulkan`.
7. **Análise das próximas etapas (2026-12-25, só documentação):** R-02, `REV-07`, Parte 3 e aparelho real em [`12`](./12-ANALISE-PROXIMAS-ETAPAS.md). Achados A-01 a A-10, com destaque para A-02 (interface bloqueada com a GPU presa) e A-10 (critério de P95 da 02B impossível como é medido). Aguardam decisão do proprietário.
8. **V0.1 Parte 3 (2026-12-25, autorizada):** implementada (ADR-014); resultados em [`06`](./06-VALIDACAO-E-TESTES.md). A-01 a A-07 corrigidos. A-08 corrigida depois, no mesmo dia. Abertos: A-09 (verificação obrigatória na `main`) e A-10 (aceite do critério numérico).
9. **V0.2 Parte 1 (2026-12-25, autorizada):** implementada (ADR-015); resultados em [`06`](./06-VALIDACAO-E-TESTES.md). Próximo passo natural: teste no aparelho e, com autorização, a Parte 2 (atualizar a cena aberta, toque em peça, modo Ao vivo).
