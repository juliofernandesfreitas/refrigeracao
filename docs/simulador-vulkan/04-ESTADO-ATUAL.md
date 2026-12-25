# 04 — Estado Atual do Projeto

**Última atualização:** 2026-12-25 (revisão dos PRs 151 e 152 concluída)  
**Agente responsável pelo checkpoint:** Claude Code  
**Branch ativa:** `claude/simulador-integracao-main` (PR 152 para `feat/simulador-vulkan`; inclui os commits do PR 151)  
**Commit da `main` integrado:** `e2c1af1` (base original do simulador: `3cd7f5e`)  
**Último checkpoint anterior:** `3075d01` (V0.1 Parte 1)  
**Status de implementação:** V0.1 Partes 1 e 2 implementadas e **integradas com a `main`** em branch de trabalho (ADR-013). **Nada foi executado em aparelho ou emulador**; teste funcional e *benchmarks* adiados pelo proprietário e **não aprovados**. O simulador do app continua no Canvas 2D. `REV-07` aberta; partes seguintes, Vulkan Compute, motores científicos e merge na `main` sem autorização.

---

## 1. Posição no Roadmap (Sequência Revisada — ADR-009)

| Etapa | Descrição | Estado |
|---|---|---|
| Etapa 01 | Auditoria técnica, científica e arquitetural do simulador atual | **CONCLUÍDA E APROVADA** |
| Etapa 01.5 | Especificação Alternativa C + implantação do protocolo documental (`f4e2b93`) | **CONCLUÍDA E APROVADA** |
| **Etapa 02A** | **Baseline empírico do simulador atual no Samsung Galaxy S25 Ultra físico** | **PROCEDIMENTO PRONTO (`07-BENCHMARKS.md`) · ADIADA PELO PROPRIETÁRIO (ADR-012)** |
| **Etapa 02B / V0.1** | **PoC mínima Vulkan Nativo + Capacitor (Plugin/Kotlin/JNI/C++20/SurfaceView/2D+3D/Compute/SwappyVk/DeviceLost/Fallback)** | **PARTES 1 E 2 IMPLEMENTADAS** (infraestrutura, detecção, fallback; `SurfaceView`, *swapchain*, 2D mínimo, ciclo de vida) · **teste em aparelho pendente** · **Partes seguintes aguardando autorização** |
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
| Simulador Canvas 2D ([`src/ui/simulador/`](../../src/ui/simulador/)) | Ativo e preservado (`RefrigerationCanvas` inalterado; `SimulatorScreen` consulta o motor, mostra o botão da PoC no Laboratório e pausa a animação enquanto ela está aberta) | Alvo do baseline 02A e fallback universal obrigatório |
| BLE (Elitech LMG-10W + Testo 552) & `InstrumentosService` | Idênticos à `main` | Validação de coexistência no aparelho pendente |
| Módulo Wear OS ([`relogio/`](../../relogio/)) | Idêntico à `main` | AGP `8.13.0` + Kotlin `2.2.21` (projeto separado) |
| PoC Vulkan Nativo (`SimuladorVulkanPlugin` + `vk_engine` mínimo) | **V0.1 Partes 1 e 2 implementadas** | [`native/vk_engine/`](../../native/vk_engine/), [`native/shaders/`](../../native/shaders/), [`jni_entry.cpp`](../../android/app/src/main/cpp/jni_entry.cpp), `SimuladorSurfaceHost.kt`, [`ponteVulkan.ts`](../../src/ui/simulador/native/ponteVulkan.ts), `TestePocVulkan.tsx`. Desenha só a cena sintética da PoC; o simulador segue no Canvas 2D |
| 5 Motores Científicos (`sci::thermo`, `heat`, `fluid`, `numerics`, `geom`) | Especificados em `02-ARQUITETURA-VULKAN.md` | **Reordenados para Etapa 03** (após validar 02A e 02B) |
| Documentação `docs/simulador-vulkan/` (`00` a `10` e `planos/`) | **Atualizada no encerramento de 2026-12-25** | Relatórios históricos `01` e `02` preservados |

---

## 3. Bloqueios, Pendências e Revisão Arquitetural

1. **Etapa encerrada (2026-12-25):** sem merge, sem alteração na `main`, sem Parte 3 e sem novas implementações. PRs 151 e 152 em rascunho.
2. **Revisão dos PRs 151 e 152 (2026-12-25):** concluída, sem impedimentos para `feat/simulador-vulkan`; achados R-01 e R-02 em aberto e duas ressalvas do Gemini não avaliadas ([`11`](./11-REVISAO-INDEPENDENTE.md)). Próxima ação: decisões do proprietário.
3. **`REV-07`** (revisão técnica independente externa): aberta. Não há no repositório o texto de uma revisão externa anterior.
4. **Adiados, não aprovados:** teste funcional do APK, Etapa 02A e medições da 02B ([`07-BENCHMARKS.md`](./07-BENCHMARKS.md)).
5. **Pontos de auto-revisão `REV-01` a `REV-06`:** incorporados à especificação em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md#52-auto-revisão-arquitetural-interna-7-pontos-críticos-verificados-e-endereçados-antes-da-etapa-02b); o item sobre Kotlin `2.2.21` foi substituído no `:app` pela ADR-013.
6. **Checkpoints concluídos no ambiente remoto:** Parte 1 (`ctest` 1/1, Vitest 956/956); Parte 2 (`ctest` 4/4, Vitest 960/960, ADR-011); integração com a `main` (`ctest` 4/4, Vitest 1104/1104, CI aprovada, ADR-013). Os conflitos com a `main` e a falta de CI de validação foram resolvidos na branch de trabalho, ainda não incorporada.
