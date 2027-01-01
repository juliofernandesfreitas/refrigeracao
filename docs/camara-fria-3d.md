# Câmara fria 3D

Simulador pedido pelo Júlio: câmara fria em 3D com medidas, produtos, porta, evaporadora e condensadora à escolha, carga térmica e sugestão de equipamento por capacidade, sem marca na tela. Fica em Consulta › Câmara fria 3D (ou Ferramentas › Projeto, nos temas com Ferramentas).

## Onde está

| Arquivo | O que faz |
|---|---|
| `camara-fria.html` | Página própria, com o visual e os controles |
| `src/camara-fria/cena.js` | Desenho 3D (three.js 0.180.0) e a tela |
| `src/camara-fria/carga.ts` | Monta a entrada e chama as contas de `src/core` |
| `src/camara-fria/equipamentos.ts` | Tabelas de catálogo e a escolha de motor e evaporadora |
| `src/ui/CamaraFria.tsx` | Abre a página dentro do app, com tela cheia |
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

Aproximações:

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
3. Depois da câmara fria pronta, a adega de vinho.
