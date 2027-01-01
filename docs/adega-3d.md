# Adega 3D

Simulador pedido pelo Júlio, na mesma linha da [câmara fria 3D](camara-fria-3d.md): dez modelos de adega para casa e apartamento, com medidas à escolha, modo Carga térmica (sugere e monta o equipamento) e modo Livre. Fica em Consulta › Adega 3D (ou Ferramentas › Projeto, nos temas com Ferramentas). Os dez modelos e a evaporadora preta foram aprovados por ele na prévia de 2027-01-01.

## Onde está

| Arquivo | O que faz |
|---|---|
| `adega-3d.html` | Página própria, com os controles |
| `src/adega-3d/cena.js` | Cena 3D, tubulação e a tela |
| `src/adega-3d/desenhos.js` | O desenho dos dez modelos, que acompanha as medidas |
| `src/adega-3d/moveis.js` | Materiais, garrafas, nichos, móveis e a evaporadora |
| `src/adega-3d/modelos.ts` | Nome, medidas de partida, limites e o que é vidro em cada modelo |
| `src/adega-3d/evaporadora.ts` | Tabela da evaporadora e a escolha |
| `src/adega-3d/carga.ts` | Preenche a conta de adega do app e escolhe o equipamento |
| `src/camara-fria/pecas.js`, `tela.css`, `valvula.js`, `equipamentos.ts` | Comuns às duas telas: condensadora, motor, tanque, válvula, tabelas e visual |
| `src/ui/CamaraFria.tsx` | Abre as duas páginas dentro do app, com tela cheia |
| `tests/adega-3d.test.ts` | Testes da tabela, da escolha, da carga e dos limites de medida |

Os controles de navegação são os mesmos da câmara fria: ver [Navegação](camara-fria-3d.md#navegação-câmara-fria-e-adega).

## Conta

- É a conta de Carga térmica › Adega (`calcularAdega`), sem mudança de fórmula, faixa ou limite da BCCT. A tela só preenche o formulário do app com os valores de partida dele.
- Cada modelo diz quais paredes são de vidro e quais são alvenaria. Escada e porão usam a altura média no volume e a área real das superfícies.
- Paredes, teto e piso dão para dentro de casa, sem sol no vidro. Só o piso do porão fica no solo.
- O ventilador da evaporadora escolhida entra na carga com a potência do catálogo, ligado 24 h. Por isso a conta se repete até a evaporadora e a carga combinarem.
- A válvula acompanha a capacidade do motor, sem passar da evaporadora, porque em adega pequena a menor evaporadora da linha sobra.

## Fonte da evaporadora

Serraff, catálogo Force 2025B enviado pelo Júlio, página 7 (família FD 250, "Dados técnicos"). A versão preta é a linha Cave.

- Medidas, vazão, potência dos ventiladores e capacidade com R-404A transcritas da tabela e conferidas na página ampliada.
- Capacidade com DT de 8 K: tabela dividida por 1,55, como manda o catálogo.
- Motor e válvula: as mesmas tabelas da câmara fria 3D.

## A confirmar

- O catálogo não diz se a FD 250 tem distribuidor nem quantos circuitos. Começa sem, e a pessoa muda em Tipos. Os seis capilares do desenho são ilustrativos.
- Motores de até 1¼ HP: a tabela só vai até 0 °C de evaporação e 43 °C de condensação. A adega evapora mais quente (5 °C na guarda), então vale a ponta da tabela.
- Espaço de 0,50 m ao lado da evaporadora para a válvula: escolha do app, para o desenho caber.
- Porão: a conta supõe vidro atrás da grade de ferro.
- Concreto do modelo industrial entra como alvenaria.

## Verificado

- Testes do app e montagem (`npm test`, `npm run build`).
- No navegador, desenho dos dez modelos na medida de partida e de alguns nas medidas menor e maior; evaporadora e válvula de perto; tela de celular simulada.
- Câmara fria 3D depois de separar as peças comuns: imagens iguais às de antes.

## Não verificado

- Uso em celular de verdade: fluidez, memória e toque (inclusive no Galaxy S24 FE).
- Resultado comparado com uma adega real.

## Próximo passo

1. Testar o APK no celular e ajustar o que aparecer.
2. Confirmar circuitos e distribuidor da FD 250 com o fabricante.
