# 16 — Cena do simulador Vulkan, versão 4

A cena é a lista do que o motor nativo desenha: formas, rótulos, identificação de peças, áreas de interação e tabelas de movimento. O TypeScript monta a cena a partir do estado que a BCCT já entrega; o nativo não calcula refrigeração. Decisão em ADR-020 ([`05`](./05-DECISOES-TECNICAS.md)). O app só recebe a versão 3 quando um APK com o motor novo for publicado.

Código: [`cenaVulkan.ts`](../../src/ui/simulador/native/cenaVulkan.ts) (monta e codifica; o *layout* binário está no comentário do topo), [`pintorCena.ts`](../../src/ui/simulador/native/pintorCena.ts) (formas), [`cena.hpp`](../../native/vk_engine/render2d/cena.hpp) (decodifica e valida) e `native/shaders/scene.{vert,frag}`.

## 1. Formas e acabamentos

| Forma | Uso | Geometria |
|---|---|---|
| Cápsula | tubos, hastes, molas | dois pontos e raio |
| Caixa | peças; aceita cantos arredondados, contorno e **giro** | centro, meias medidas, ângulo |
| Arco (novo) | anéis, carcaças, curvas | centro, raio, meia largura, início e varredura |
| Quadrilátero (novo) | sedes, agulhas, cortes; repetindo um vértice vira triângulo | quatro vértices |

O polígono geral citado no plano não foi criado: formas maiores se compõem de quadriláteros.

**Acabamentos** (só aparência, sem propriedade de material): padrão (o de antes), chapado, hachura de corte nos dois sentidos, hachura cruzada e metal. A hachura usa a segunda cor e anda junto com a peça.

## 2. Identificação e áreas de interação

- Cada forma pode apontar para uma peça pelo identificador do modelo técnico ([`15`](./15-MODELO-TECNICO.md)); as quatro linhas usam `linha_descarga`, `linha_liquido`, `linha_bifasica` e `linha_succao`.
- As áreas são as mesmas caixas tocáveis do Canvas 2D (`montarAlvos`), já levadas ao arranjo em retrato ou paisagem, mais as das sondas.
- O toque sobre as áreas é da 2B.3 ([`17`](./17-TOQUE-E-INSPECAO.md)).

## 3. Movimentos

- [`src/mecanismos/`](../../src/mecanismos/) é a única descrição do movimento: uma tabela por peça, com 128 quadros por ciclo e 8 canais (deslocamento, segundo ponto, ângulo, mistura de cor e opacidade). O motor só interpola e aplica.
- Cada tabela declara o **nível de fidelidade**. Hoje, no compressor alternativo em corte: biela e manivela, `cinematico` (biela e manivela ideais, medidas de desenho); pistão, virabrequim, gás e válvulas, `ilustrativo`. Nenhum movimento é `quantitativo_validado`.
- Continuam como efeitos fixos do *shader*: pulsos do fluxo, oscilação do *hunting*, giro (rotores) e percurso (partículas de ar e de gás).
- A tabela vai para um *buffer* de armazenamento de tamanho fixo (64 movimentos, 256 KB), reescrito só quando a cena muda.

## 4. Limites

8000 formas, 200 rótulos, 200 partes, 200 áreas, 64 movimentos. O decodificador recusa a cena inteira se houver índice fora de faixa, tipo desconhecido, número não finito ou bytes sobrando.

## 5. Recurso gráfico não é modelo físico

Forma, acabamento e cor dizem como desenhar. Uma peça hachurada ou metálica não afirma material, espessura ou dimensão. O que o desenho afirma sobre movimento está só no nível de fidelidade da tabela; grandezas vêm do estado da BCCT.

## 6. Versão 4: tela em escala

Acréscimos à versão 3, que nunca chegou ao app oficial ([`26`](26-REAVALIACAO-GRAFICA.md) §15, ADR-023):

- **Imagem no circuito:** forma nova que aponta para um recorte do atlas. A cena leva só o **nome** do atlas; o arquivo vai no APK (`assets/cenas/`), gerado por `modelagem/movel/atlas.py`.
- **Bloco do compressor:** posição, escala, cores e ordem de desenho. O motor calcula as peças pelo ângulo do virabrequim; velocidade, pausa, gás e óleo chegam à parte, sem reenviar a cena.
- **Aproximar ao tocar:** marca da cena que faz a câmera ir até a peça, com zoom até 6 vezes.
- **Rótulos com âncora e tamanho limitado,** para não crescerem com o zoom.
- Cena com imagens sem o atlas é recusada, e a tela volta ao Canvas 2D. Atlas de até 4096 pixels de lado, o mínimo que todo aparelho com Vulkan garante.

## 7. Fluido por pixel (extensão compatível da versão 4)

O tamanho dos registros e o número da versão não mudaram. O motor do APK 0.1.188 ignora as marcas novas; as formas que ele não deve mostrar têm cor com alfa 0.

| Marca | Valor | Uso |
|---|---|---|
| `ESCOAMENTO` | 32768 | cápsula ou arco do caminho: tubo inteiro com o fluido; caixa: líquido do tanque (`p[1]` = altura da superfície) |
| `CALOR` | 65536 | seta de calor (`p` = fase da animação, sentido) |
| `ALVO` | 131072 | anel do ponto acompanhado |
| `ALTA` | 262144 | lado de alta pressão |
| `LINHA_LIQUIDO` | 524288 | filtro secador e visor numa forma só ([`27`](./27-VISOR-E-FILTRO.md) §11) |
| `VALVULA` | 2097152 | válvula de expansão ou bulbo ([`29`](./29-VALVULA-DE-EXPANSAO.md) §8) |
| `SO_ANTIGO` | 4194304 | desenho simples, que o motor com as imagens da válvula não mostra |
| `VASO` | 8388608 | em imagem: separador, acumulador ou, até o APK 0.1.196, tanque deitado ([`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md) §5); em outra forma: desenho simples, que some quando há as imagens |
| `TANQUE` | 16777216 | em imagem: tanque de líquido vertical ([`32`](./32-TANQUE-DE-LIQUIDO-VERTICAL.md)); em outra forma, o desenho simples dele, que some quando há a imagem |
| `REPETE` | 1048576 | desenho repetido de um pedaço do caminho; não conta para o toque |

Nas formas `ESCOAMENTO` do caminho: `hachura` = 1 + índice da primeira tabela; `escalaMovimento` = distância do início do pedaço desde o compressor (m); `pivo` = esquadria das duas pontas; `reserva` = distância da válvula (m); com hunting, `f[1]` = início do evaporador (m).

**Tabela:** faixas de 128 amostras no buffer de movimentos, uma amostra a cada 40 mm, com os canais líquido, golfada, bolhas, gotas, película, névoa, nucleação e condensação. O motor não mistura amostras dos dois lados da válvula.

**Pedido (`fullScreen.states`):** `step`, `liquid`, `spans` e `stages`, opcionais. Sem eles, o botão Estados não aparece.
