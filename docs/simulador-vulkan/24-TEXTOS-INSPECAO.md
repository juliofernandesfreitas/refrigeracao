# 24 · Textos da inspeção do compressor (MTZ80-9VI), para revisão

**Data:** 2026-12-25 · **Situação:** proposta revisada, **aguardando a aprovação do proprietário**. Nenhum destes textos está no aplicativo.

A fonte dos textos é [`modelagem/pecas.json`](../../modelagem/pecas.json). Base: [análise A1](18-COMPRESSOR-MTZ80-9VI.md) e [concepção A2](19-CONCEPCAO-MECANICA-MTZ80.md). Nenhum valor é especificação interna da Danfoss.

| Marca | Significado |
|---|---|
| **F** | publicado pelo fabricante |
| **M** | medido por nós nos arquivos 3D do fabricante |
| **C** | calculado a partir de F ou M |
| **I** | inferido de ilustrações; a confirmar |
| **E** | estimado por nós (±20 %) |
| **P** | proposto por nós; parâmetro livre |

## Peças

| Peça | Texto proposto | Base | Texto da prévia |
|---|---|---|---|
| Pistão 1 | Vai e volta no cilindro 1 e comprime o refrigerante. | F, I | Desliza no cilindro 1 e comprime o gás. |
| Pistão 2 | Trabalha no cilindro 2. No desenho, chega ao ponto morto superior 90° depois do pistão 1. | I | Desliza no cilindro 2, defasado 90° do pistão 1. |
| Biela 1 | Liga o moente do virabrequim ao pino do pistão 1. No desenho, as duas bielas dividem o mesmo moente (inferido). | I | Liga o moente do virabrequim ao pino do pistão 1. |
| Biela 2 | Liga o moente do virabrequim ao pino do pistão 2. No desenho, as duas bielas dividem o mesmo moente (inferido). | I | Liga o moente do virabrequim ao pino do pistão 2. |
| Óleo e lubrificação | Óleo POE 175PZ, 1,8 L (fabricante). O pescador na ponta do eixo e o canal helicoidal que o levam aos mancais foram inferidos de figura. | F, I | Cárter, pescador na ponta do eixo e canal helicoidal. Óleo POE 175PZ, 1,8 L (fabricante). |
| Contrapeso | Massa oposta ao moente, para compensar a inércia de primeira ordem. Forma e tamanho estimados. | I, E | Setor oposto ao moente, acima das bielas. |
| Virabrequim | Gira com o motor e move as duas bielas. Neste desenho, todo o movimento sai do ângulo θ. | I | Único grau de liberdade do mecanismo: tudo que se move sai do ângulo θ. |
| Válvulas do cabeçote 1 | Sucção anelar na periferia e descarga anelar no centro (inferido de figura). A abertura não é animada: depende das pressões, que este desenho não calcula. | I | Sucção anelar na periferia e descarga anelar no centro. A abertura não é animada nesta prévia. |
| Válvulas do cabeçote 2 | Sucção anelar na periferia e descarga anelar no centro (inferido de figura). A abertura não é animada: depende das pressões, que este desenho não calcula. | I | Sucção anelar na periferia e descarga anelar no centro. A abertura não é animada nesta prévia. |
| Cabeçote 1 | Juntas, tampa e parafusos que fecham o cilindro 1. Forma e medidas propostas para o desenho. | I, P | Juntas, tampa e parafusos sobre o cilindro 1. |
| Cabeçote 2 | Juntas, tampa e parafusos que fecham o cilindro 2. Forma e medidas propostas para o desenho. | I, P | Juntas, tampa e parafusos sobre o cilindro 2. |
| Cilindro 1 | Um dos dois cilindros (fabricante). O arranjo em V a 90° foi inferido das figuras e o diâmetro é um valor proposto. | F, I, P | Primeiro cilindro do V a 90°. |
| Cilindro 2 | Um dos dois cilindros (fabricante). O arranjo em V a 90° foi inferido das figuras e o diâmetro é um valor proposto. | F, I, P | Segundo cilindro do V a 90°. |
| Suspensão | Três molas sustentam o motor e a bomba dentro da carcaça (inferido). A posição das molas foi medida no arquivo 3D do fabricante. | I, M | Três molas sustentam o conjunto motor e bomba dentro da carcaça. |
| Bloco e mancais | Apoia os cilindros e os dois mancais de deslizamento (inferido). | I | Apoia os dois mancais de deslizamento e os cilindros. |
| Enrolamento do motor | Enrolamento trifásico do estator, 1,33 Ω entre fases (fabricante). No desenho, o gás de sucção passa pelo motor (inferido). | F, I | Enrolamento trifásico do estator. O gás de sucção passa pelo motor. |
| Estator | Parte fixa do motor de indução. Dimensões estimadas. | E | Parte fixa do motor de indução. |
| Rotor | Gira dentro do estator, montado no próprio virabrequim (inferido). Dimensões estimadas. | I, E | Montado no próprio virabrequim. |
| Protetor interno | Proteção interna de temperatura e corrente, no ponto neutro (fabricante). O desenho não decide quando ela atua. | F | Proteção térmica e de sobrecorrente. O desenho não decide quando abre. |
| Suporte do motor | Prende o estator ao conjunto (inferido). | I | Prende o estator ao conjunto. |
| Válvula de alívio interna | Válvula interna de alívio: abre com diferencial de 30 bar e fecha em 8 bar (fabricante; só para exibição). Posição inferida. | F, I | IPRV: abre com diferencial de 30 bar e fecha em 8 bar (dado do fabricante, só exibição). |
| Silencioso 1 | Amortece a pulsação na descarga do cilindro 1. Quantidade e forma inferidas; dimensões estimadas. | I, E | Recebe a descarga do cilindro 1. |
| Silencioso 2 | Amortece a pulsação na descarga do cilindro 2. Quantidade e forma inferidas; dimensões estimadas. | I, E | Recebe a descarga do cilindro 2. |
| Coletor | Junta as saídas dos dois silenciosos (inferido). | I | Une as saídas dos dois silenciosos. |
| Tubo de descarga | Leva o gás em alta pressão até a conexão de descarga. O laço junto ao óleo foi inferido. | I | Leva o gás em alta pressão à conexão, com um laço junto ao óleo. |
| Conexões | Sucção, descarga, válvula Schrader e equalização de óleo (fabricante). | F | Sucção, descarga, Schrader e equalização de óleo. |
| Terminal elétrico | Caixa de ligação e terminal hermético. Forma simplificada. | M | Caixa de ligação e terminal hermético. |
| Base e coxins | Três pés (fabricante) com coxins de borracha. | F | Três pés com coxins de borracha. |
| Carcaça | Duas calotas soldadas. Altura e diâmetro do fabricante. No desenho, o interior fica na pressão de sucção (inferido). | F, M, I | Duas calotas soldadas. O interior fica em baixa pressão. |

## Medidas mostradas no cartão

Cada medida aparece com a sua marca. Valores do modelo atual:

| Parâmetro | Valor | Base | Nota |
|---|---|---|---|
| `D` | 50,0 | P | diâmetro do cilindro, parâmetro livre |
| `curso` | 34,58 | C | da cilindrada e de D |
| `hc` | 25,0 | P | pino ao topo |
| `saia` | 17,5 | P |  |
| `folga_pms` | 0,5 | P |  |
| `L` | 62,0 | P | biela entre centros |
| `r` | 17,29 | C | raio da manivela |
| `nivel_oleo` | 63,0 | C | aproximado, sem submersos |
| `deslocamento_cm3` | 135,78 | F | por rotação, dois cilindros |
| `e_cab` | 22,0 | P | placa + cabeçote |
| `h_cil` | 112,0 / 96,0 | P | altura dos eixos |
| `alfa` | 0,0 / 90,0 | I | V a 90° |
| `r_molas` | 117,5 | M | raio dos pinos |
| `az_molas` | 45,0 / 165,0 / -75,0 | M |  |
| `estator_De` | 150,0 | E |  |
| `pacote_h` | 195,0 / 290,0 | E |  |
| `rotor_D` | 70,0 | E |  |
| `silencioso_D` | 43,0 | E |  |
| `h_descarga` | 74,0 | F |  |
| `h_succao` | 265,0 | F |  |
| `altura` | 413,0 | F |  |
| `diametro_externo` | 288,0 | F |  |

## Avisos da tela

- “Desenho ilustrativo com geometria própria. Nada aqui é medição deste equipamento.”
- “Vista de cima · movimento cinemático · velocidade de exibição, não a real.”
- “Sentido ilustrativo, sem cálculo” (setas de escoamento).

## O que confirmar

1. Aprovar, corrigir ou cortar os textos acima.
2. Se as marcas (F, M, I, E, P) aparecem no cartão como letras com legenda, como na prévia, ou por extenso.
3. Se o nome do fabricante e o modelo podem aparecer na tela do app.
