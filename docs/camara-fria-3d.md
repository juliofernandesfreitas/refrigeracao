# Câmara fria 3D

Simulador pedido pelo Júlio: câmara fria em 3D com medidas, produtos, porta, evaporadora e condensadora à escolha, carga térmica e sugestão de equipamento por capacidade, sem marca na tela. Fica em Consulta › Câmara fria 3D (ou Ferramentas › Projeto, nos temas com Ferramentas).

## Onde está

| Arquivo | O que faz |
|---|---|
| `camara-fria.html` | Página própria, com o visual e os controles |
| `src/camara-fria/cena.js` | Desenho 3D (three.js 0.180.0) e a tela |
| `src/camara-fria/navegar.js` | Controles de navegação (joystick, setas, caneta) e altura da página no celular, comuns às duas telas |
| `src/camara-fria/pecas.js`, `tela.css` | Peças e visual comuns com a [adega 3D](adega-3d.md) |
| `src/camara-fria/carga.ts` | Monta a entrada e chama as contas de `src/core` |
| `src/camara-fria/equipamentos.ts` | Tabelas de catálogo e a escolha de motor e evaporadora |
| `src/ui/CamaraFria.tsx` | Abre a página dentro do app, com tela cheia |
| `src/camara-fria/valvula.js` | Desenho da válvula de expansão, do distribuidor e da solenoide |
| `tests/camara-fria.test.ts` | Testes das tabelas, da escolha e da carga |

A página fica separada para o 3D só carregar quando a tela abre e não mexer no resto do app. Entra no cache e funciona sem internet.

O botão **Tela cheia** fica sobre o desenho: o 3D ocupa a tela toda e sobram só Abrir porta, Fechar parede, Ver tudo e o texto da peça tocada. A página avisa a moldura por mensagem (`camaraFriaCheia`), e o Voltar do Android faz o caminho inverso.

## Conta

- A carga usa as funções de `src/core/cargaTermica` e `src/core/selecao`, sem mudança. Nenhuma fórmula, faixa ou limite da BCCT foi alterado.
- Modo **Carga térmica**: a conta escolhe o equipamento e o desenho carrega. Modo **Livre**: a pessoa escolhe tudo e não há conta.
- Valores de partida (temperatura, 10% do estoque por dia, uma pessoa, luz) servem para começar e mudam em Ajustar o cálculo.
- Água, refrigerante e suco entram como água pura, que pede mais frio por quilo.

## Tabelas de equipamento

Transcritas dos catálogos enviados pelo Júlio em 2027-01-01. Não são regra da BCCT; só esta tela usa.

| Tabela | Fonte | Condição |
|---|---|---|
| Motor até 1¼ HP | Elgin, unidades condensadoras, linha comercial leve | R-404A, só por evaporação: a condensação não entra |
| Motor de 1½ HP para cima | Danfoss, catálogo de seleção 11/2020: HP nas p. 113–116, capacidade nas p. 88, 105 e 106 | R-404A. Herméticos: superaquecimento de 10 K, sem sub-resfriamento. Semi-herméticos: sucção a 20 °C, sem sub-resfriamento |
| Evaporadora de ventilador pequeno | Mipal, linha Mi GS2 | R-22, DT 6 K, corrigida para R-404A por 0,983 |
| Evaporadora de ventilador de 450 mm | Serraff, linha Force, p. 11 | R-404A |
| Válvula pequena (orifícios 0X a 06) | Danfoss, mesmo catálogo, p. 5 (numeração impressa): capacidade nominal com R-404A. Correção por temperatura: [folheto T2/TE2](https://assets.danfoss.com/documents/latest/91680/AD000086414294en-000401.pdf) | Nominal: evaporação 4,4 °C, condensação 38 °C. Correção: 4 K de sub-resfriamento |
| Válvula de corpo maior (orifícios 02 a 07) | Danfoss, mesmo catálogo, p. 8 | Nominal, sempre com equalização externa |

## Válvula de expansão

- Atende à proposta P8 da ficha F-001: orifício pela tabela do fabricante, corrigido para a condição de trabalho. O alvo é trabalhar entre 70% e 100%; abaixo de 50% a tela avisa.
- O orifício é escolhido pela capacidade da evaporadora, uma válvula para cada uma.
- O folheto tem outra capacidade nominal (edição anterior). Dele só entra a proporção entre a condição de trabalho e a nominal. A nominal é a do catálogo enviado.
- Equalização externa com distribuidor de líquido: regra do fabricante ([ficha técnica T2/TE2](https://assets.danfoss.com/documents/latest/582974/AI556829249127en-000101.pdf): "External pressure equalization should always be used on systems with liquid distributors") e da ficha F-001.
- **O catálogo da válvula não diz quais evaporadoras têm distribuidor, e os das evaporadoras também não.** No automático, a de 1 ventilador pequeno parte sem distribuidor e as outras partem com. É ponto de partida, a confirmar com o fabricante da evaporadora. A pessoa muda em Tipos › Distribuidor.

Desenho: a forma segue as fotos do catálogo (p. 4 e 6), sem marca. A válvula é angular: o líquido entra por baixo e sai de lado. A de corpo maior tem duas partes presas por parafusos. Está um pouco maior que a real para aparecer bem no celular, e as posições dos tubos são ilustrativas.

Distribuidor: fica logo na saída da válvula, com um tubo para cada circuito, todos do mesmo comprimento e sem dobra viva ([recomendação de montagem](https://www.achrnews.com/articles/143801-why-is-a-refrigerant-distributor-needed)). Os circuitos se juntam no coletor de sucção; na de dupla saída, dentro do gabinete. **A quantidade de circuitos (3 a 8) é ilustrativa, a confirmar:** os catálogos das evaporadoras não informam. Com várias evaporadoras, cada uma tem válvula e distribuidor; a solenoide aparece só na primeira.

Aproximações:

- Válvula de corpo maior: usa a correção por temperatura do orifício 06. A confirmar no programa de seleção do fabricante.
- Perda de pressão no distribuidor não entra na conta.

- Motor e evaporadora: interpolação linear entre os pontos da tabela. Fora dela vale a ponta.
- Evaporadora pequena para outro DT: proporção a partir de 6 K.
- Evaporadora grande: a tabela dividida por 1,55 dá a capacidade com DT de 8 K (fator do catálogo). Para outro DT é proporção, a confirmar com o fabricante.
- O HP muda de fabricante para fabricante. Na compra vale a capacidade em kW.
- Carga acima do maior motor divide em até 4 condensadoras iguais. O desenho mostra a tubulação só da primeira.

## Verificado

- Testes do app e montagem (`npm test`, `npm run build`).
- No navegador, em tela de celular simulada: câmaras de 4 × 3 × 2,5 m, 8 × 6 × 4 m e 3,5 × 6 × 4 m, resfriada e congelada, e a tela aberta nos temas padrão, Manifold e HUD.

## Não verificado

- Uso em celular de verdade: fluidez, memória e toque (inclusive no Galaxy S24 FE).
- Botão Voltar do Android saindo da tela cheia, no aparelho (no navegador, a função que ele chama funcionou).
- Resultado comparado com um projeto real ou com o programa de um fabricante.

## Próximo passo

1. Testar o APK no celular e ajustar o que aparecer.
2. Verduras e outros produtos que faltam: precisam do calor específico de fonte aprovada.

## Navegação (câmara fria e adega)

Pedida pelo Júlio em 2027-01-01: sete controles além do dedo, e a caneta do S25 Ultra. O botão Controle abre a escolha, que fica guardada no aparelho e vale para as duas telas.

- **Girar em volta:** joystick de girar, setas de girar.
- **Andar na altura dos olhos (1,60 m):** joystick de andar, dois joysticks, setas de andar, joystick e setas (o de partida), joystick no toque. Atravessa paredes, de propósito.
- **Caneta S Pen:** arrastar olha; segurar parada anda, com a força controlando a velocidade; com o botão apertado, arrastar para cima ou para baixo dá zoom; perto da tela, sem encostar, mostra o nome da peça.
- **Dois cliques com a caneta (em qualquer controle):** vai até o ponto, na altura dos olhos. No chão, para em cima dele e mantém o rumo; em parede ou peça, para a 1,20 m, olhando para ela. Vidro e cortina são atravessados. Com a caneta no ar, um círculo marca o ponto no chão. Por isso um clique simples da caneta espera 0,34 s antes de escolher a peça.
- **Texto cortado no celular:** dentro do app, a página passa a altura do próprio conteúdo para a moldura (`camaraFriaAltura`), e quem rola é a tela do app. Antes a barra de baixo cobria os botões.

Verificado: movimento de cada controle medido no navegador, nas duas telas, com dedo e caneta simulados. Não verificado: caneta de verdade. Falta confirmar no S25 Ultra se o Android entrega ao app o botão da caneta e o nome da peça com a caneta no ar.

## Fora da tabela de altitude (PET-AD-004)

Acima de 2.134 m não há fator de altitude. A conta devolve a evaporadora sem valor (nunca `NaN`); o calor a rejeitar, que não depende da altitude, continua, a tela manda consultar o fabricante para evaporadora, válvula e condensador, e a evaporadora desenhada é só ilustração (escolhida sem a correção de altitude). A carga térmica e o HP seguem calculados. As oito cidades da tela ficam abaixo de 1.100 m, então o caso só ocorre se entrar uma cidade mais alta ou a altitude livre. Acima de 3.000 m (fora da psicrometria) a conta diz o motivo.

