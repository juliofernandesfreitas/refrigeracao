# Esconder o menu e tocar no tubo (tela em escala, Vulkan)

**Pedido do proprietário (2026-12-26):** poder esconder o menu; tocar num ponto do tubo e ver quanto é líquido e quanto é vapor ("foi só um exemplo"). Sobre prévia, escolheu a **opção B: faixa fixa embaixo**. Sem APK, merge ou publicação.

**Alternativas:** (A) cartão ao lado do ponto, cobre o desenho perto do toque; (B) faixa embaixo, sempre no mesmo lugar (escolhida).

**Desenho**

1. `render2d::flowNear(cena, x, y, folga, tubos)`: posição no caminho do tubo mais próximo do toque, ou -1.
2. `Engine`: toque no tubo marca o ponto sem mover a câmera e sem escolher peça. Peça pequena por cima do tubo (filtro, visor, sonda etc.) continua ganhando; as serpentinas não.
3. Android: a faixa reaproveita `PainelEstados` em modo curto (trecho, barra, líquido/vapor em massa, alta ou baixa pressão, fechar).
4. Botão "Esconder" tira as duas barras; sobra "Menu".

Canvas 2D e BCCT não mudam. Temperatura e pressão ponto a ponto ficam fora.

**Testes:** toque sobre o tubo, ao lado dele, em curva e com tubos grossos (`vk_cena_test`); toque no tubo pelo motor, sem mover a câmera (`vk_engine_surface_test`); compilação, testes e lint do Android.
