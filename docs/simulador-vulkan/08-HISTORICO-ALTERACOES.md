# 08 — Histórico de Alterações (Changelog)

Todas as alterações relevantes do projeto Simulador Vulkan são registradas aqui em ordem cronológica, em português do Brasil, de forma cumulativa e não destrutiva.

---

## [Checkpoint 01] — 2026-12-24 — Auditoria, Especificação Vulkan Nativo e Protocolo Documental

- **Branch:** `feat/simulador-vulkan` (criada a partir de `main` no commit `3cd7f5e`)
- **Agente:** Google Antigravity
- **Escopo:** Somente documentação e especificação arquitetural (zero alterações em código-fonte, zero dependências instaladas, sem merge na `main`).
- **O que foi realizado:**
  1. Concluída e aprovada a **Etapa 01 — Auditoria Arquitetural** do simulador atual ([`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md)), preservada integralmente com referências relativas ao repositório.
  2. Elaborada a **Especificação Arquitetural Refinada da Alternativa C** ([`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)), detalhando os 7 motores especializados, Vulkan Graphics + Compute (TBDR/GMEM Adreno 830), seleção de bibliotecas consolidadas, núcleo portátil C++20/WASM, integração Capacitor/JNI/SwappyVk/ADPF, alinhamento 16 KB, fallback Canvas 2D e preservação integral da BCCT.
  3. Implantada a estrutura permanente `docs/simulador-vulkan/` (`00` a `09`) com protocolo obrigatório de rastreabilidade, ADRs (`ADR-001` a `ADR-008`), plano incremental, matriz de testes, protocolo de benchmarks e documento de continuidade [`09-HANDOFF.md`](./09-HANDOFF.md).
- **Situação:** Aguardando autorização expressa do responsável antes de iniciar a **Etapa 02**.
