# 36 — Vulkan dentro da página do Simulador

2026-12-27. Pedido do proprietário: o simulador em pé rodando no quadro onde está o Canvas 2D, com a escolha entre Canvas 2D e Vulkan nas configurações. Sobre prévia, escolheu o quadro mais alto (B). Pediu também o cabeçalho Pausar, Câmera lenta e Normal menor e a publicação.

## Abordagens

| Abordagem | Troca | Escolha |
|---|---|---|
| Camada nativa (`TextureView`) por cima da WebView, no lugar do quadro | Aproveita o motor como está; o desenho fica acima de toda a página e precisa ser recortado e escondido | **esta** |
| Camada atrás da WebView, com a página transparente no quadro | Folhas e avisos cobririam sozinhos, mas todos os fundos do app teriam de ser transparentes até a janela | descartada |
| Renderizar fora da tela e mandar imagens para a página | Sem camada nativa, mas copiar cada quadro pela ponte não sustenta a animação | descartada |

## Como funciona

- **Escolha:** Ajustes › Desenho do simulador (`motorGrafico.ts`, mesma chave da escolha antiga). Vale para a página e para a tela cheia; os botões de motor do Simulador e da tela cheia saíram. O padrão é Canvas 2D.
- **Quando usa Vulkan:** Laboratório, montagem com desenho em escala (`temEscala`), APK 0.1.205 ou mais novo (`quadroVersao`). Fora disso, Canvas 2D com o motivo escrito (`quadroPagina.ts`).
- **Desenho:** "Fora de escala" em pé (`35`), com o compressor e as peças da montagem da página.
- **Lugar:** a página mede o quadro (`QuadroVulkan.tsx`) e a parte nativa põe a camada ali (`SimuladorQuadro.kt`, `LayoutQuadro.kt`). A rolagem a camada acompanha pela própria WebView. Barras presas cortam o desenho; folha, diálogo ou aviso por cima o escondem; a tela cheia o fecha.
- **Toques:** a camada não os consome. A página reconhece toque, arrasto e pinça como no Canvas 2D e manda ao motor. O cartão da peça é o mesmo da página, no pé do quadro, e o motor enquadra acima dele.
- **Velocidade:** Pausar usa a pausa do motor; câmera lenta é o `setPace(0.25)` novo.

## Verificado

- `npm test`, build web, testes do motor no computador (inclui o da câmera lenta), testes Kotlin (inclui `LayoutQuadroTest`) e APK de depuração.
- No navegador, com a parte nativa simulada: pedido de abrir, posição, toque, cartão, câmera lenta, 100%, Ajustes e o aviso fora do Android. A imagem do motor foi colada por cima só para a prévia.

## Não verificado (conferir no aparelho)

- A camada Vulkan numa `TextureView` sobre a WebView: abertura, cantos, recorte nas barras e calor.
- Se o desenho acompanha a rolagem sem atraso.
- Toque, arrasto e pinça com o dedo.
- Ir para a tela cheia e voltar; sair do app e voltar.
