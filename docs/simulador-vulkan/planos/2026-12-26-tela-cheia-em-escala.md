# Plano · Tela cheia horizontal em escala

**Data:** 2026-12-26 · **Pedido:** [`26`](../26-REAVALIACAO-GRAFICA.md) §13, aprovado pelo proprietário ("Aprovar e programar"). Sem APK, sem merge.

**Objetivo:** tela cheia horizontal da câmara fria com os equipamentos em escala, escolha entre Canvas 2D e Vulkan e o compressor da prévia funcionando desde a abertura.

**Arquitetura:** um arranjo em milímetros (`src/ui/simulador/escala/`) para os dois motores. A BCCT continua dando estado, fase e título por trecho; só o traçado é do simulador. O compressor é desenhado pelo ângulo do virabrequim, sem sequência de quadros.

## Limites

- `src/core`, `src/data` e `docs/teoria` não mudam.
- Escala só onde há medida: câmara fria. As outras montagens abrem em tela cheia no desenho atual, com o aviso "sem escala".
- O perfil da câmara fria continua semi-hermético. A tela cheia abre com o hermético MTZ80 e permite voltar ao da montagem, sem gravar nada.
- Nada de CFD nem cálculo novo; gás e óleo são ilustrativos.

## O que pode dar errado e precisa de teste

1. Celular em pé ou com giro travado: a tela aparece deitada mesmo assim, e o toque acerta a peça.
2. Aparelho sem WebGL2 ou com o contexto perdido: o compressor aparece parado, e o circuito continua.
3. Trocar o cenário com a tela aberta: cores e alertas mudam sem recomeçar a animação.
4. Voltar do Android fecha a tela cheia, não o app.
5. Sair da tela para tudo: nenhum quadro continua sendo pedido.

## P1 · Canvas 2D

- [x] `medidas.ts`, `arranjoEscala.ts`: medidas com fonte e classe; caminhos por trecho; `sNoTrecho`. Teste: proporções iguais às medidas, caminho contínuo, filtro na divisa dos trechos, nada fora da tela.
- [x] `mtz80/`: peças por ângulo, velocidade e pausa. Teste: posição do pino igual à do modelo CAD; mudar a velocidade não salta o ângulo.
- [x] `telaEscala.ts` e `SimuladorTelaCheia.tsx`: desenho, zoom, toque que aproxima, seletor, tela deitada. Teste de unidade e no Chromium.
- [x] Imagens e scripts em `modelagem/`.

## P2 · Vulkan

- [x] Cena versão 4: imagens no circuito (atlas por nome, no APK).
- [x] Arranjo da paisagem em escala, com as mesmas posições de P1.
- [x] Peças do compressor pelo ângulo do virabrequim, no motor (ADR-023); toque que aproxima.
- [x] Testes nativos no lavapipe com Validation Layers.
