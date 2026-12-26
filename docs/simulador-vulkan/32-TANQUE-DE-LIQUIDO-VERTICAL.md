# 32 — Tanque de líquido vertical

**Situação (2026-12-26):** prévia em imagem, só fora do app. Motor Vulkan, Canvas 2D e BCCT não mudaram. Aguarda a escolha do proprietário.

![Posições A e B](propostas-32/posicoes.jpg)
![Por fora e por dentro](propostas-32/peca.jpg)

## Pedido do proprietário

- O tanque deitado do [`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md) não é o que ele encontra em campo: ele quer o **vertical**, perto do compressor, que ocupa pouco lugar.
- O nome da peça é **tanque de líquido**, não "reservatório".
- Publicações continuam suspensas até ele mandar.

## Medidas

- Rotamil, catálogo de tanques de líquido, p. 11 (linha vertical para unidades de refrigeração): TLU140V05, 14 l, corpo de 219 × 468 mm; TLU100V04, 10 l, 219 × 343 mm.
- Estimados ou propostos: espessuras, ressalto das tampas, altura da entrada lateral, tubo pescador, válvula e plugue (1,35 vez maiores, para leitura). Lista em [`pecas.py`](../../modelagem/vasos/pecas.py), `RESERVATORIO_VERTICAL`.
- Sólidos válidos e sem interferência entre peças.

## Propostas

- **A:** no lugar do tanque atual, 14 l. O filtro e o visor sobem.
- **B (recomendada):** entre o separador e o condensador, 10 l. O condensador anda para a direita e passa a ter quatro passes, com a saída do mesmo lado da entrada; a linha de líquido cruza a descarga. O de 14 l encosta na descarga nessa posição.

As imagens são montagem sobre a vista do motor. O volume da unidade de referência é 17 l; trocar para 10 ou 14 l muda só o desenho.

## Pendências

- Escolha entre A e B e autorização para levar ao motor.
- No motor: tanque, traçado, rótulos ("Tanque de líquido"), miniatura da barra e os tamanhos reduzidos dos trocadores. Em B, também o condensador e o compressor semi-hermético.
