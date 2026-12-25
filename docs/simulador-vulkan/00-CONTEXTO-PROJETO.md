# 00 — Contexto do Projeto e Protocolo Permanente de Continuidade

**Repositório:** `juliofernandesfreitas/refrigeracao`  
**Branch dedicada:** `feat/simulador-vulkan` (ramificada de `main` no commit `3cd7f5e`)  
**Idioma oficial da documentação e commits:** Português do Brasil (pt-BR)  
**Autorização vigente:** **Somente documentação e especificação arquitetural. A implementação de código-fonte, instalação de dependências e merge na `main` AINDA NÃO foram autorizados.**

---

## 1. Sobre o Aplicativo `Refrigeração`

O aplicativo **Refrigeração** (`appId: app.refrigeracao.campo`) é uma ferramenta de campo profissional para diagnóstico, cálculo e simulação de sistemas de refrigeração e ar-condicionado em Android, Web/PWA e HTML offline único.

- **Stack atual preservado:** Preact 10.29 + TypeScript 7 + Vite 7 + Capacitor 8.3.7 (`minSdk 24`, `compileSdk 36`, `targetSdk 36`), atualização OTA web via `@capgo/capacitor-updater`, Bluetooth BLE via `@capacitor-community/bluetooth-le` (manifold Elitech LMG-10W e vacuômetro Testo 552 com serviço em primeiro plano `InstrumentosService`), módulo Wear OS em Kotlin/Compose ([`relogio/`](../../relogio/)) e Base Científica de Conhecimento Técnico (BCCT) em [`src/core/`](../../src/core/), [`src/data/`](../../src/data/) e [`docs/teoria/`](../teoria/).
- **Simulador atual:** Motor 2D em HTML5 Canvas 2D ([`src/ui/simulador/`](../../src/ui/simulador/)) e domínio puro ([`src/core/simulador/`](../../src/core/simulador/)), com 7 cenários discretos, 6 presets, 7 princípios × 3 construções de compressor e 4 dispositivos de expansão.

## 2. Visão de Longo Prazo do Projeto Simulador Vulkan

O objetivo não se limita a acelerar o simulador atual: trata-se de construir uma **plataforma modular gráfica, física, termodinâmica e computacional especializada em engenharia de refrigeração**, com:

- **Motor Vulkan nativo customizado em C++20 / SPIR-V (Vulkan Graphics + Vulkan Compute)** via Plugin Capacitor (`SimuladorVulkanPlugin`), otimizado para arquitetura TBDR/GMEM da GPU Adreno 830 (Samsung Galaxy S25 Ultra, QHD+ `3120 × 1440`, meta de 120 FPS / `8,33 ms` condicionada à validação empírica);
- **Sete motores especializados desacoplados:** Termodinâmica (`sci::thermo`), Transferência de Calor (`sci::heat`), Dinâmica dos Fluidos (`sci::fluid`), Métodos Numéricos (`sci::numerics`), Geometria/Cinemática (`sci::geom`), Renderização 2D Vulkan (`gfx::render2d`) e Renderização 3D PBR Vulkan (`gfx::render3d`);
- **Núcleo científico portátil (`refrigeracao_sci_core`)** compartilhado entre **C++20 nativo (Android NDK)** e **WebAssembly (WASM)**;
- **Níveis científicos explícitos:** suporte prioritário a **N0** (ilustrativo), **N1** (dados medidos/BCCT) e **N2** (simulação física 0D/1D em tempo real), com extensibilidade contratual para ingestão e visualização de resultados **N3** (CFD/ROM externos);
- **Preservação integral** da BCCT, dos instrumentos Bluetooth, do Wear OS, das demais telas do aplicativo e do simulador Canvas 2D atual como fallback universal.

## 3. Protocolo Obrigatório de Documentação e Continuidade Multi-Agente

Este protocolo é **permanente e obrigatório** durante todo o ciclo de vida do projeto, garantindo transferência integral entre **Google Antigravity**, **Claude Code**, **OpenAI Codex** e **ChatGPT** sem depender do histórico de conversas de nenhum agente.

### 3.1 Índice da Documentação (`docs/simulador-vulkan/`)

| Arquivo | Finalidade | Regra de Manutenção |
|---|---|---|
| [`00-CONTEXTO-PROJETO.md`](./00-CONTEXTO-PROJETO.md) | Contexto geral, objetivos e regras do protocolo | Atualizar apenas se mudar governança ou escopo macro |
| [`01-AUDITORIA-ARQUITETURAL.md`](./01-AUDITORIA-ARQUITETURAL.md) | Auditoria técnica, científica e arquitetural inicial (Etapa 01) | **Histórico preservado integralmente** (não sobrescrever) |
| [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) | Especificação refinada da Alternativa C (Motor Vulkan nativo + 7 motores) | Evoluir aditivamente por revisão datada (preservar revisões) |
| [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) | Roadmap incremental (Etapas 02 a 07), critérios Go/No-Go e rollback | Atualizar status de etapas e refinamentos aprovados |
| [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md) | Fotografia viva da etapa vigente, checklist e bloqueios | Atualizar em **todo checkpoint** |
| [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) | Registro imutável de ADRs (decisões e justificativas) | **Somente apêndice** (novas ADRs ou supersessão explícita) |
| [`06-VALIDACAO-E-TESTES.md`](./06-VALIDACAO-E-TESTES.md) | Matriz de validação científica, gráfica e funcional + logs de execução | Atualizar após cada suíte de testes |
| [`07-BENCHMARKS.md`](./07-BENCHMARKS.md) | Protocolo de medição real no S25 Ultra e registros empíricos | Nunca inventar dados; registrar somente medições reais |
| [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md) | Changelog cronológico em pt-BR | **Somente apêndice** a cada marco/checkpoint |
| [`09-HANDOFF.md`](./09-HANDOFF.md) | Ponto de entrada obrigatório para retomada por qualquer agente de IA | Atualizar antes de encerrar qualquer sessão ou mudar de etapa |

### 3.2 Checkpoints Obrigatórios

Qualquer agente que atue neste projeto **deve** atualizar `04-ESTADO-ATUAL.md`, `08-HISTORICO-ALTERACOES.md` e `09-HANDOFF.md` (além dos arquivos específicos aplicáveis):

1. Antes de iniciar cada etapa;
2. Após cada alteração arquitetural relevante;
3. Após cada implementação funcional;
4. Após cada execução de testes ou medições;
5. Após identificar erros, bloqueios ou limitações;
6. Antes de encerrar uma sessão de desenvolvimento;
7. Antes de iniciar a etapa seguinte.

### 3.3 Regras de Versionamento e Segurança

- **Proibido implementar diretamente na branch `main`.** Todo trabalho ocorre em `feat/simulador-vulkan` (ou sub-branches derivadas mediante autorização).
- **Proibido realizar merge na `main` sem autorização expressa do responsável pelo projeto.**
- **Proibido sobrescrever ou excluir documentação histórica.**
- **Proibido registrar credenciais, chaves, tokens ou segredos** em qualquer arquivo de documentação ou código.
- **Rigor epistemológico obrigatório:** distinguir sempre **[FATO COMPROVADO]**, **[HIPÓTESE]** e **[ESTIMATIVA]** e nunca inventar benchmarks.

## 4. Como Outro Agente Deve Retomar o Trabalho

1. Fazer `git fetch origin && git checkout feat/simulador-vulkan`.
2. Ler integralmente [`09-HANDOFF.md`](./09-HANDOFF.md) e [`04-ESTADO-ATUAL.md`](./04-ESTADO-ATUAL.md).
3. Consultar [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) e [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md) para detalhes de contratos, ABI, motores e restrições vigentes.
4. Verificar a seção **"Restrições e Autorizações Vigentes"** em [`09-HANDOFF.md`](./09-HANDOFF.md) antes de executar qualquer comando de escrita ou instalação.
