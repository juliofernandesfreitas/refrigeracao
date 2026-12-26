# 31 — Válvula solenoide

**Situação (2026-12-26):** proposta B no motor Vulkan, só na branch `feat/simulador-vulkan`; não publicada. Canvas 2D e BCCT não mudaram.

![No motor](propostas-31/no-simulador.jpg)

![Ligada, à esquerda, e desligada, à direita](propostas-31/ligada-e-desligada.jpg)

## 1. Autorização

- "Pode começar a prévia da solenoide": vale só para a prévia.
- Perguntado sobre A ou B, ele respondeu "Não precisa de prévia não, só já pode publicar": não escolheu a letra. Segue a B, recomendada, no motor e só na branch.
- Merge na `main` e APK com a solenoide pedem nova autorização.

## 2. Referência

Solenoide pilotada, normalmente fechada, no porte da Danfoss EVR 6 de 10 mm: [ficha AI249086497583en-001401](https://assets.danfoss.com/documents/latest/527514/AI249086497583en-001401.pdf), p. 18 (funcionamento), 24 (corte) e 29 (cotas). Geometria própria; nenhum CAD, figura ou logotipo do fabricante no repositório. O modelo certo para esta instalação é **a confirmar**.

## 3. Origem das medidas

| Origem | O quê |
|---|---|
| Ficha (F) | comprimento 111 mm, altura 78 mm sobre o eixo, 14 mm abaixo, tampa de 34 mm, caixa de terminais a 72 mm |
| Medido no corte (I) | sede, orifício, núcleos, molas, enrolamento e folga de 2,1 mm do núcleo |
| Estimado (E) ou proposto (P) | furo piloto, curso do diafragma (1,5 mm) e posição do furo de equilíbrio |

Lista em [`evr.py`](../../modelagem/solenoide/evr.py). Todos os sólidos são válidos; interferência nenhuma acima de 0,5 mm³ entre peças fixas e de 0,2 mm³ com as móveis, em três posições.

## 4. O que a prévia mostra

| Situação | Movimento | Base |
|---|---|---|
| Ligada | núcleo sobe, piloto abre, diafragma levanta | sequência descrita na ficha |
| Desligada | núcleo desce, a pressão entra pelo furo de equilíbrio, o diafragma fecha; a linha depois da válvula fica com vapor | sequência da ficha; o vapor supõe o compressor ligado (recolhimento) |
| Pouca diferença de pressão | piloto aberto e diafragma só um pouco levantado | a ficha pede 0,03 bar no mínimo; quanto ele abre abaixo disso é ilustrativo |

Tempos, linhas do campo magnético, cores do fluido e caminho por Laplace são ilustrativos: não são força, velocidade nem vazão.

## 5. Propostas

- **A:** sempre em corte.
- **B (recomendada):** fechada de longe, abre ao aproximar, como a válvula de expansão e o filtro.

Nas duas, a peça fica 1,8 vez maior que o resto, na subida da linha de líquido, com a bobina para o lado. A posição de montagem permitida não consta na ficha consultada: **a confirmar**.

## 6. No motor

- Shader [`solenoide.glsl`](../../native/shaders/solenoide.glsl); as imagens e o campo-guia ficam no atlas dos vasos (`modelagem/vasos/motor.py`). Marca `SOLENOIDE`, para o APK 0.1.198 em diante; os anteriores mostram o desenho simples.
- Fica na subida da linha de líquido. Com os trocadores reduzidos, o ponto muda para ela caber entre as curvas.
- **Sempre ligada:** nenhum cenário a desliga. O shader já aceita bobina e diafragma fechados (conferido em imagem); criar o estado no app depende de aprovação.
- A parcela de vapor vem do cenário, no ponto do circuito em que ela está.

## 7. Como refazer

A partir de `modelagem/`: `python -m solenoide.gerar <malhas>`; `python vasos/render.py <malhas> <renders> solenoide <fora|corte|nucleo|diafragma|mola> 32`; `python -m solenoide.campo <malhas> <previa>`; `python -m vasos.empacotar <renders> <previa>`. O fundo `circuito.webp` é a vista geral do motor. Para o motor: copie os renders e o `campo_solenoide.png` para as pastas dos vasos e rode `python -m vasos.motor <renders> <previa>`.

## 8. Pendências

- Autorização para publicar.
- Qual estado do app fecha a solenoide; criar um depende de aprovação.
- S25 Ultra: nada testado.
