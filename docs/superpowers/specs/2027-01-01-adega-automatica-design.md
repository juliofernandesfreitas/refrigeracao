# Carga térmica de adega: precisão e automação

Aprovado pelo Júlio em 2027-01-01 (lista de sugestões, na conversa). Frente: app, `Consulta › Carga térmica`.

## Por quê

O mesmo caso (3 × 2 × 2,4 m, 5 m² de vidro) vai de 362 a 912 W conforme dados que o técnico raramente muda. O objetivo é digitar menos, deixar claro o que foi assumido e comparar a conta com a adega funcionando.

## O que entra

1. **Modo rápido** (padrão para quem começa): medidas, uso, paredes de vidro, paredes com sol. O resto fica marcado "assumido". A tela completa continua.
2. **Local pelo GPS:** cidade mais próxima da lista (clima de verão) e altitude do ponto. Sem GPS, escolhe a cidade, que agora também leva a altitude.
3. **Ar da porta automático:** por aberturas quando o técnico informa quantas são, e sempre abaixo de 5,7 m³; senão, pelo volume.
4. **Sala sem ar o dia todo:** sugere a condição da rua, e pede confirmação.
5. **Sol pelo vidro:** calculado e mostrado, mas **fora da carga** até o Júlio aprovar ([proposta](../../teoria/carga-termica/04-sol-pelo-vidro-proposta.md)).
6. **Faixa no resultado** com os dados que mais pesam.
7. **Modelos prontos** (residencial de vidro, restaurante, loja, barricas) e modelos salvos pelo técnico.
8. **Ditado** e **foto com IA** (placa e ambiente): preenchem só depois de o técnico conferir.
9. **Conferência** com alicate e manifold: tempo ligado, capacidade estimada, carga medida ao lado da calculada.
10. **Histórico** das conferências: mostra a tendência, não muda fórmula.
11. **Relatório em PDF** para o cliente.

## Caminhos considerados

- **Camada por cima do motor atual (escolhido):** o formulário e o motor ficam como estão; o modo rápido, a faixa e a conferência usam o mesmo `calcularAdega`. Uma conta só.
- **Calculadora rápida separada:** mais simples de desenhar, mas daria dois resultados para a mesma adega.
- **Conta hora a hora:** trataria melhor o sol, mas muda o método aprovado. Fica fora.

## Regras

- Nenhuma fórmula existente muda. Valor assumido nunca aparece como medido.
- Nada essencial depende de internet: só GPS → altitude, voz e foto.
- As variações da faixa, os modelos prontos e o limite de corrente são **escolhas do app, a confirmar**, e não valores de norma.

## Fora desta etapa

Primeira carga de garrafas, fresta da porta fechada, caixilho do vidro e conta hora a hora (sugeridos, ainda não pedidos).
