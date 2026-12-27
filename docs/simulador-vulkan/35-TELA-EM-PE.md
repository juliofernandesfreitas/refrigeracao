# 35 — Tela cheia com o celular em pé

**Pedido (2026-12-27):** versão vertical do simulador Vulkan. Das duas prévias, o proprietário escolheu a B (desenho em cima, ficha embaixo) "com ressalva": preencher o espaço vazio do lado direito.

## 1. O que muda na tela

- Só no "Fora de escala". Em pé abre o arranjo vertical; deitado, o desenho de sempre. A tela segue o giro do celular.
- Nas opções Real, 80%, 60% e 50% a tela continua deitada.
- Canvas 2D e BCCT não mudam. Estado do refrigerante, medidas, textos e tamanho das peças são os mesmos do arranjo deitado.

## 2. Arranjo

![Arranjo em pé, render do motor](./propostas-35/em-pe.webp)

Em cima, os dois compressores com todas as peças; embaixo, sem separador nem acumulador, com alertas. Três andares: evaporadora com válvula e bulbo; condensador, tanque e linha de líquido; compressor, com o acumulador à esquerda e o separador à direita. O vazio foi preenchido levando o compressor para o meio, e a coluna de descarga, o separador, o KP5 e a sonda "Alta" para a direita. As posições são ilustrativas.

## 3. Como funciona

- `src/ui/simulador/native/arranjoEmPe.ts` recebe o arranjo "fora" e devolve outro do mesmo tipo; `alvosDoArranjo` (toque e alertas) serve aos dois.
- O pedido leva `scene` (em pé) e `sceneLandscape` (deitada). O motor já escolhia pela forma da janela.
- `fullScreen.states`, `parts` e `map` continuam sendo os do arranjo deitado; os do vertical vão em `fullScreen.portrait`. APK anterior ao 0.1.204 ignora esse campo, deita a tela e mostra o desenho de antes.
- No Android, com `portrait` a orientação passa a `SENSOR`. Ao girar, os controles trocam de lugar, o que estiver aberto fecha e o desenho recomeça do circuito inteiro.
- Em pé: a ficha ocupa a largura toda, embaixo, com até 45% da altura livre; os ajustes sobem de baixo; a barra de peças tem uma fila só de botões.

## 4. Verificação

- `tests/simulador-em-pe-vulkan.test.ts`: dois compressores, quatro montagens e todos os cenários (dentro do desenho, sem sobreposição, caminho contínuo, mesmo estado do deitado).
- Testes Kotlin da posição da ficha e da troca de caminho.
- Render do motor nas quatro montagens da figura.
- **Não verificado:** aparelho real, giro com a tela aberta, telas nativas em funcionamento e desempenho.
