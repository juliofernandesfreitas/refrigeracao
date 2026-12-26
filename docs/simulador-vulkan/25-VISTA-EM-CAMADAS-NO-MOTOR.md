# 25 · Vista em camadas no motor Vulkan (2B.4-B, entregas M1 a M5)

**Data:** 2026-12-25 · **Situação:** motor (M1 a M3) e aplicativo Android (M5) implementados na branch. Testado no computador (lavapipe, com Validation Layers) e compilado para Android; **nada foi visto nem medido no aparelho**.
**Autorização:** direção visual da [prévia](23-PREVIA-2B4B.md) aprovada; implementação incremental no motor. Plano em [`planos/2026-12-25-v02-2b4b-motor.md`](planos/2026-12-25-v02-2b4b-motor.md).

## 1. Como funciona

```text
modelagem (CadQuery/OCCT)  →  camadas renderizadas (Blender)  →  render/vista.py
   identificadores, poses(θ)      cor e mapa de peças              <vista>.rsi + atlas + mapa de identificação
                                                                          ↓
                                            motor: render2d/vista.hpp → cena com imagens → tela e toque
```

| Parte | Onde | O que faz |
|---|---|---|
| Forma “imagem” | `render2d/imagem.hpp`, `shaders/scene.*` | recorte do atlas (cor pré-multiplicada), com opacidade, translação e giro pela tabela de movimentos já existente |
| Identificação | mapa de 1 byte por pixel | toque pelo pixel, de cima para baixo; camada com menos de 50% de opacidade deixa o toque passar; folga de dedo |
| Destaque | cópia de contorno (`selecao.hpp`) | contorno exato da peça, por cima de tudo, com largura proporcional à janela (como a moldura do circuito) |
| Arquivo | `RSI1` v1 (`render2d/vista.hpp`) | manifesto binário: camadas, papéis, peças e movimentos; as imagens vão à parte |
| Motor | `runtime/engine.*` | abre pela inspeção, com escolha e transparência próprias; ao sair, o circuito volta como estava |

- O formato do circuito (`RSC1`, versão 3) **não mudou**; as cenas atuais desenham como antes.
- O motor não sabe o que é um compressor: recebe imagens, identificadores e movimentos. Outros equipamentos usam o mesmo caminho.
- Para o 3D: a fonte continua sendo o modelo CadQuery/OCCT, com os mesmos identificadores e a mesma `poses(θ)`; as imagens são só uma das saídas.

### O que a interface vai chamar (M5)

`openDetail(vista)`, `closeDetail()`, `tap`, `selection()`, `setPaused`, `setLayerOpacity(papel, valor)` — papéis: 0 base, 1 transparência ajustável (carcaça, contrapeso), 2 escoamento.

### No aplicativo (M5)

| Onde | O que faz |
|---|---|
| Cartão do compressor do circuito | botão “Ver por dentro (modelo de referência)”, ao lado de “Inspecionar”, que continua |
| Vista | “Ver mecanismo”/“Ver conjunto”, “Pausar”, “Ocultar setas”, barra de opacidade (carcaça ou contrapeso) e “Voltar ao circuito” |
| Cartão da peça | etiquetas de origem, fonte, do que o cálculo depende e “Aprofundar” ([`24`](24-TEXTOS-INSPECAO.md)) |
| Arquivos no APK | `android/app/src/main/assets/vistas/mtz80/` (cerca de 340 KB), gerados por `vista.py` |
| Código | `VistaReferencia.kt`, `SimuladorSurfaceHost.kt`, `jni_entry.cpp`, `fichaMtz80.ts` |

As imagens vão no APK e os textos, nas telas. Num APK sem a vista, o botão não aparece, porque o Kotlin antigo ignora o campo.

## 2. Avaliação

Imagens desenhadas pelo próprio motor no computador, com as camadas reais:

![Carcaça a 0%, 50% e 100%](motor-2b4b/transparencia.jpg)

![Contorno no mecanismo, zoom 3× no mecanismo e no conjunto](motor-2b4b/contorno-e-zoom.jpg)

### 2.1 Memória (calculada, não medida no aparelho)

| Vista | Atlas | Cor na GPU | Identificação na GPU | Cópia na RAM | Arquivos |
|---|---|---|---|---|---|
| Conjunto (3 camadas) | 731×3071 | 8,6 MiB | 2,1 MiB | 10,7 MiB | 153 + 19 + 1 KiB |
| Mecanismo (9 camadas, 8 movimentos) | 1020×1467 | 5,7 MiB | 1,4 MiB | 7,1 MiB | 103 + 15 + 33 KiB |

- Cor do conjunto: de 16,3 MB na [prévia](23-PREVIA-2B4B.md) §3 para cerca de 9 MB (8,6 MiB), com recorte e empacotamento. No mecanismo foi o contrário: cerca de 6 MB, acima dos 4,7 MB da prévia.
- Só a vista aberta ocupa a GPU. A cópia na RAM existe para o toque e para remontar o desenho (volta do segundo plano, GPU perdida).
- Arquivos com perda (WebP 90); sem perda seriam 696 e 500 KiB.

### 2.2 Mapas de identificação

- Um byte por pixel, um número por **grupo de peças** ([`modelagem/pecas.json`](../../modelagem/pecas.json)); os identificadores do modelo continuam no mapa de origem. Cabem 255 grupos (hoje, 29).
- O toque foi conferido pixel a pixel contra o desenho, também em camada que anda e gira.
- Numa grade sobre as vistas reais, 27 grupos são alcançáveis no conjunto e 14 no mecanismo. Peças pequenas (pinos, Schrader) podem ser difíceis de acertar com o dedo: **avaliar no aparelho**.
- Peça escondida atrás de outra, na mesma imagem, não é alcançável; a carcaça transparente libera o interior.

### 2.3 Transparência

- Opacidade por camada, mudada sem recriar texturas. Cobre a carcaça, o contrapeso e as setas.
- É sobreposição de imagens, não transparência entre peças: ver através de uma peça específica pede mais camadas.
- A vista do conjunto sobrepõe até três camadas grandes; o custo disso na GPU **não foi medido**.

### 2.4 Zoom

- As camadas são renderizadas com 1080 pixels de largura. Numa tela de 1440 já há ampliação de cerca de 1,3×; acima de 2× a imagem amolece, e o contorno fica levemente serrilhado a 3×.
- Para zoom nítido: renderizar a 1440 (memória × 1,8) ou a 2160 (× 4). **Proposta:** decidir depois de ver no aparelho.

### 2.5 Desempenho

A meta de 120 FPS continua sendo a diretriz. Uma vista são de 3 a 10 quadrados texturizados num único desenho, o que é pouco trabalho, mas **isso não é medição**: quadros, temperatura e memória real só com APK de teste, que precisa da sua autorização.

## 3. Verificação

- `ctest` nativo: 9 testes, incluindo `vk_imagem_render_test` (cor, transparência, borda, giro, translação, zoom, toque, contorno), o formato `RSI1` em `vk_cena_test` e o ciclo de vida da vista em `vk_engine_surface_test` (abrir, tocar, trocar de vista, segundo plano, sem superfície, GPU perdida, imagem grande demais).
- Nenhuma mensagem das Validation Layers.
- Android compilado e CI aprovada (`ff88893`).
- **Não verificado:** aparelho.

## 4. O que falta

1. **M6:** APK de teste 26122523 autorizado e entregue (2026-12-25); testado pelo proprietário em 2026-12-26, que não ficou satisfeito com a aparência ([`26`](26-REAVALIACAO-GRAFICA.md)) ([`06`](06-VALIDACAO-E-TESTES.md)).
2. Ao integrar à `main`: entrada em `novidades.ts` e número do APK.
3. Marca: ver [`24`](24-TEXTOS-INSPECAO.md) §4 antes de distribuir.

## 5. Reproduzir

A partir de `modelagem/`, depois dos comandos de [`23`](23-PREVIA-2B4B.md) §7:

```bash
python gerar.py movimento saida/camadas 128
python -I render/vista.py saida/camadas saida/vistas --cru   # requer Pillow
cmake -S ../native -B ../native/build-host -DCMAKE_BUILD_TYPE=Debug
cmake --build ../native/build-host -j4
../native/build-host/vk_imagem_render_test saida/vistas saida   # grava as imagens em PPM
```
