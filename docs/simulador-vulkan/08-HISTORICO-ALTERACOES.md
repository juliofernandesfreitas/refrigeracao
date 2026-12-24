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

## [Checkpoint 02] — 2026-12-24 — Reordenação do Plano (Etapas 02A e 02B), Protocolo de Baseline e Revisão Arquitetural

- **Branch:** `feat/simulador-vulkan` (sobre commit `f4e2b93`)
- **Agente:** Google Antigravity
- **Escopo:** Alterações exclusivamente documentais em `docs/simulador-vulkan/` (zero alterações em código-fonte, zero dependências instaladas, sem merge na `main`).
- **O que foi realizado:**
  1. Registradas **ADR-009** (inversão *Risk-First*: validar baseline físico 02A e infraestrutura gráfica Vulkan/Capacitor 02B antes dos 5 motores científicos) e **ADR-010** (requisitos técnicos da PoC para `minSdk 24`, Kotlin `2.2.21`, `c++_shared`, ELF 16 KB, `WindowInsets` e *pre-rotation*).
  2. Especificado em [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) o procedimento completo e reproduzível da **Etapa 02A** no Samsung Galaxy S25 Ultra físico (ferramentas ADB, Perfetto, AGI, Snapdragon Profiler, GPUWatch, Chrome DevTools, cenários B0–B8 e separação manual vs. automatizável).
  3. Especificada em [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) a **Etapa 02B (PoC Mínima Vulkan)** com 15 requisitos técnicos detalhados, critérios objetivos Go/No-Go, testes de regressão e estratégia de rollback.
  4. Registrada na seção de **Revisão Arquitetural** a auto-revisão pré-PoC (`REV-01` a `REV-06`) e a pendência explícita **`REV-07`** informando que eventual revisão técnica independente externa ainda não consta no repositório.
  5. Atualizados [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md), [`06-VALIDACAO-E-TESTES.md`](./06-VALIDACAO-E-TESTES.md) e [`09-HANDOFF.md`](./09-HANDOFF.md), preservando integralmente [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md) e [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md).
- **Situação:** Aguardando execução/coleta da **Etapa 02A** e autorização expressa do responsável antes de iniciar qualquer implementação (Etapa 02B).

## [Etapa 02A — Parte 1] — 2026-12-24 — Script PowerShell Windows para Diagnóstico Inicial via ADB

- **Branch:** `feat/simulador-vulkan` (sobre commit `432df1d`)
- **Agente:** Google Antigravity
- **Escopo:** Implementação exclusiva da Parte 1 da Etapa 02A (ferramenta auxiliar de leitura via ADB; zero código Vulkan, zero motores científicos, zero alteração no aplicativo/BCCT, sem merge na `main`).
- **O que foi realizado:**
  1. Criado [`tools/medir-simulador/coletar-baseline-s25u.ps1`](../../tools/medir-simulador/coletar-baseline-s25u.ps1) para Windows PowerShell (5.1+ / 7+), operando **100% em modo somente leitura**.
  2. Implementada detecção do Samsung Galaxy S25 Ultra via ADB (`adb devices -l` + `getprop`), verificação de resolução, densidade, taxa de atualização, versão do Android/WebView, estado da bateria, memória (sistema e PSS do app), CPU e estado térmico (`thermalservice`), com gravação datada em pasta de relatórios (`resumo-baseline-02a.txt`, `dados-baseline-02a.json` e `brutos/`).
  3. Implementado tratamento de erros de ADB ausente, falta de permissão (`unauthorized` / SELinux), múltiplos aparelhos e desconexão, com mensagens simples em português do Brasil.
  4. Atualizado [`09-HANDOFF.md`](./09-HANDOFF.md).
- **Situação:** Aguardando execução do script no Windows com o Galaxy S25 Ultra conectado para avançar na coleta da **Etapa 02A**; implementação Vulkan (**V0.1 / Etapa 02B**) segue aguardando autorização expressa.

