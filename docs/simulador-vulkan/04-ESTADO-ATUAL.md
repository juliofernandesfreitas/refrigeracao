# 04 — Estado Atual do Projeto

**Última atualização:** 2026-12-24  
**Agente responsável pelo checkpoint:** Google Antigravity  
**Branch ativa:** `feat/simulador-vulkan`  
**Commit base da `main`:** `3cd7f5e`  
**Status de implementação:** **BLOQUEADO POR GOVERNANÇA (somente documentação e especificação arquitetural autorizadas; implementação de código ainda NÃO autorizada).**

---

## 1. Posição no Roadmap

| Etapa | Descrição | Estado |
|---|---|---|
| Etapa 01 | Auditoria técnica, científica e arquitetural do simulador atual | **CONCLUÍDA E APROVADA** |
| Etapa 01.5 | Especificação refinada da Alternativa C + implantação do protocolo documental no GitHub | **EM CONCLUSÃO (este checkpoint)** |
| Etapa 02 | Baseline real S25 Ultra + Núcleo científico C++20 (`refrigeracao_sci_core`) e WASM | **PENDENTE DE AUTORIZAÇÃO** |
| Etapa 03 | Fundação Vulkan RHI + Plugin Capacitor + Motor 2D MSDF + ADPF/SwappyVk | **PENDENTE** |
| Etapa 04 | Vulkan Compute (partículas) + Gráficos científicos ($\log(P)\text{–}h$, $P\text{–}V$) | **PENDENTE** |
| Etapa 05 | Motor 3D PBR Vulkan + Protótipo Compressor Alternativo e VET em corte | **PENDENTE** |
| Etapa 06 | Expansão completa do parque 3D (7 compressores × 3 construções, 4 expansões, serpentinas) | **PENDENTE** |
| Etapa 07 | Extensibilidade N3 (CFD Viewer) e ciclos avançados ($\text{CO}_2$ transcrítico) | **FUTURO** |

---

## 2. Estado de Cada Motor e Subsistema

| Subsistema / Motor | Estado Atual | Observações |
|---|---|---|
| Aplicativo Web/Preact + Capacitor 8 | Intacto (`3cd7f5e`) | Nenhuma alteração realizada |
| BCCT ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/)) | Intacta (`3cd7f5e`) | Fonte científica soberana preservada |
| Simulador Canvas 2D ([`src/ui/simulador/`](../../src/ui/simulador/)) | Intacto (`3cd7f5e`) | Preservado integralmente como fallback universal |
| BLE (Elitech LMG-10W + Testo 552) & `InstrumentosService` | Intactos (`3cd7f5e`) | Sem alterações |
| Módulo Wear OS ([`relogio/`](../../relogio/)) | Intacto (`3cd7f5e`) | Build separado preservado |
| `sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom` | Especificados em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) | Não implementados (aguardando autorização da Etapa 02) |
| `vk_engine` (`rhi`, `compute`, `render2d`, `render3d`, `runtime`) | Especificado em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) | Não implementado (aguardando autorização) |
| `SimuladorVulkanPlugin` (Kotlin + JNI) | Especificado em [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) | Não implementado (aguardando autorização) |
| Documentação `docs/simulador-vulkan/` (10 arquivos) | **Criada e versionada na branch `feat/simulador-vulkan`** | Pronta para continuidade por qualquer agente |

---

## 3. Bloqueios, Pendências e Limitações Ativas

1. **Governança (bloqueio intencional):** Aguardando autorização expressa do responsável para iniciar a Etapa 02 (instalação de toolchains/dependências e codificação do núcleo científico C++20/WASM).
2. **Hardware físico de referência pendente:** O ensaio no **Samsung Galaxy S25 Ultra físico** (descrito em [`docs/simulador-120hz.md`](../simulador-120hz.md) e detalhado em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md)) ainda não foi realizado.
3. **Ambiente remoto (VM de desenvolvimento):** Não possui Galaxy S25 Ultra físico, GPU Adreno 830, Android NDK instalado em `/opt/android-sdk`, Emscripten nem instrumentos BLE pareados.
4. **Pendências teóricas pré-existentes na BCCT:** Itens marcados "A confirmar com o Júlio" em [`docs/teoria/regras-em-uso.md`](../teoria/regras-em-uso.md) e [`docs/teoria/pendencias.md`](../teoria/pendencias.md) continuam sob governança exclusiva da BCCT (nenhuma fórmula é alterada sem aprovação).
