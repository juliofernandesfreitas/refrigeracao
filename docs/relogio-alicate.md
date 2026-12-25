# Página do alicate no relógio

Desenho aprovado pelo técnico em 2026-12-25. Quatro estilos cobrem os dez temas: Original, Leitura Fácil, Samsung (01 a 05) e Garmin
(01, 03 e 05). Original editável no Figma: https://www.figma.com/design/KevM4VbzmnDFVMUuNHmXyh

![As cinco medições nos quatro estilos](relogio-alicate/medicoes.webp)

![HOLD, acima da escala e sem sinal](relogio-alicate/casos.webp)

## Regras

- O relógio não calcula nem converte: mostra o texto do visor, a unidade, o mínimo e o máximo que o celular mandou (`relogio/PROTOCOLO.md`).
- Cor e símbolo dizem o que está sendo medido: corrente em amarelo-limão, tensão em roxo, resistência em rosa, o resto em azul-claro.
  Onda é alternada, traços são contínua, zigue-zague é resistência. O nome vai sempre por extenso.
- O arco vai de zero ao fundo da escala. A parte apagada vai até o máximo, com a marca branca. Valor negativo usa o tamanho sem o sinal.
- Quando o alicate baixa de faixa e o máximo antigo não cabe na escala, a marca some do arco e o número continua escrito.
- HOLD, máximo, mínimo e INRUSH deixam o arco âmbar, para ninguém ler um valor guardado como se fosse o de agora.
- Pela internet aparece "Pela internet · há 3 s" em cima. Leitura com mais de 8 segundos vira "--" e "Leitura atrasada".
- "OL" fica vermelho com "Acima da escala". Borne errado aparece por extenso no lugar do mínimo e do máximo.
- Sem sinal, sem alicate ou quando o alicate fica mais de 5 segundos sem ler aparece "--", nunca o último número.
- Número comprido encolhe até caber. Nos temas Garmin a moldura do tema não aparece aqui: a borda é o arco.

## Onde está

- O que mostrar: `relogio/app/src/main/java/app/refrigeracao/campo/relogio/temas/comum/VisorAlicate.kt` (testes em `VisorAlicateTest.kt`).
- Como desenhar: `temas/novos/PaginaAlicate.kt`. Fotos dos casos: `CapturasAlicateTest`, em `app/build/capturas-alicate/`.
