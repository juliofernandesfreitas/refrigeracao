# 32 — Tanque de líquido vertical

**Situação (2026-12-26):** posição A no motor Vulkan, publicada no APK 0.1.197 (PR 188). Sem teste em aparelho. Canvas 2D e BCCT não mudaram.

![No motor](propostas-32/no-simulador.jpg)

![Posições A e B](propostas-32/posicoes.jpg)
![Por fora e por dentro](propostas-32/peca.jpg)

## Pedido do proprietário

- O tanque deitado do [`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md) não é o que ele encontra em campo: ele quer o **vertical**, perto do compressor, que ocupa pouco lugar.
- O nome da peça é **tanque de líquido**, não "reservatório".
- Publicação autorizada em 2026-12-26: "só já pode publicar".

## Medidas

- Rotamil, catálogo de tanques de líquido, p. 11 (linha vertical para unidades de refrigeração): TLU140V05, 14 l, corpo de 219 × 468 mm; TLU100V04, 10 l, 219 × 343 mm.
- Estimados ou propostos: espessuras, ressalto das tampas, altura da entrada lateral, tubos (no dobro, como os do circuito), pescador, válvula e plugue (1,6 vez maiores, para leitura). Lista em [`pecas.py`](../../modelagem/vasos/pecas.py), `TANQUE`.
- Sólidos válidos e sem interferência entre peças.

## Propostas

- **A:** no lugar do tanque atual, 14 l. O filtro e o visor sobem.
- **B:** entre o separador e o condensador, 10 l. O condensador anda para a direita e passa a ter quatro passes, com a saída do mesmo lado da entrada; a linha de líquido cruza a descarga. O de 14 l encosta na descarga nessa posição.

As imagens são montagem sobre a vista do motor. O volume da unidade de referência é 17 l; trocar para 10 ou 14 l muda só o desenho.

## Decisão e motor

- **Escolha do proprietário:** posição A, onde estava o outro; depois pediu "onde ele tem que ser colocado". O lugar no circuito é entre a saída do condensador e o filtro secador, que é a posição A.
- **Diferença da prévia:** a válvula aponta para a direita e a linha segue reta até o filtro, sem o degrau.
- Com o condensador reduzido, a saída dele fica mais baixa e o tubo sobe até a entrada do tanque.
- O modelo deitado saiu de `modelagem/vasos/` (está no histórico do Git). O Canvas 2D continua com o tanque deitado de 17 l.
- Marca nova na cena, `TANQUE` (16777216): as imagens dos APKs 0.1.195 e 0.1.196 têm o tanque deitado, então neles aparece um desenho simples do vertical.
- Na falta de gás, o nível fica na ponta do pescador e o líquido que chega cai junto da parede. Nível e movimento são ilustrativos.
- O volume não entra em cálculo.

## Pendências

- Teste no S25 Ultra e no APK.
- Publicação: só com autorização do proprietário.
