# Pendências de teoria

## A confirmar pelo Júlio (já está no app com valor provisório)

1. **DTD da adega 8 a 11 K.** Abaixo de 5 K há risco de mofo; acima de 11 K resseca. Precisa de fonte ou regra de campo. O Bloco 6 traz a fonte: classe 3, DT de 7 a 9 K (65 a 80% de UR). Decidir em F-007 P1, abaixo.
2. **SA alvo ± 3 K em capilar.** A tolerância em torno do SA alvo foi assumida; confirmar se é ± 3 K.
3. **Corrente:** limites de 60% e 100% da nominal para "baixa" e "alta".
4. **Calor latente do sorvete (F-002 P1).** O catálogo usa 109 kJ/kg, mas pela fração de água (cerca de 60%) daria perto de 200 kJ/kg. De onde vem o 109? Se for porque o sorvete já chega parcialmente congelado, qual fração já vem congelada?
   - **Resposta:**
5. **Redução do evaporador pelo degelo (F-002 P3).** Hoje a redução (gás quente 3%, elétrico 5%, ar 8%, off-cycle 10%) só entra na escolha do evaporador. Ela soma com o t_op reduzido (16 a 18 h) da abordagem implícita, ou os dois já cobrem o mesmo tempo de degelo e não deveriam somar?
   - **Resposta:**
6. **Respiração acima de 0 °C (F-002 P4).** Só há valores a 0 °C (maçã, batata, cebola, laranja, alface, morango, agrião). Em câmaras de 5 a 12 °C o app avisa que fica abaixo do real. Tem tabela por temperatura (por exemplo 0, 5, 10, 15 e 20 °C)?
   - **Resposta:**
7. **Conferir o catálogo de produtos (F-002 P6).** Todos os valores de `src/data/produtos.json` entraram como "pendente". Já foram conferidos contra a tabela ASHRAE original? Se sim, passam para "aprovado".
   - **Resposta:**

## Decisões da ficha F-001 (expansão)

P1, P3, P5, P6 e P7 aplicadas. Ficaram de fora, para decidir depois: P2 (SA do evaporador 3–7 K em AC com VET), P4 (SR só baixo na VET travada aberta) e P8 (seleção de orifício, depois da carga térmica e com tabela do fabricante conferida).

## Decisões da ficha F-002 (carga térmica de câmara)

P2, P3 (só na seleção) e P5 aplicadas. As perguntas abertas (P1, P3, P4 e P6) estão nos itens 4 a 7 de "A confirmar pelo Júlio", acima.

## Decisões da ficha F-007 (Bloco 6: adegas, seleção, vidros e normas)

Nada aplicado ainda. Especificação em [carga-termica/03-adegas-selecao-equipamentos.md](carga-termica/03-adegas-selecao-equipamentos.md).

8. **DTD da adega (F-007 P1).** Trocar os 8–11 K por 7–9 K (classe 3) ou por 8–10 K (miolo para 60–65% de UR)?
   - **Resposta:**
9. **DTD de congelados (F-007 P2).** O app usa 3,9–7,3 K; o Bloco 6 diz 6–8 K. Qual vale?
   - **Resposta:**
10. **Fatores de THR (F-007 P3).** Pela conta, parecem baixos para compressor hermético resfriado pela sucção a 43 °C (implicam 69 a 83% do COP de Carnot). De que tabela e coluna vieram?
    - **Resposta:**
11. **Margem do vidro (F-007 P4).** Usar 2 K entre a face do vidro e o orvalho como "no limite", ou só o critério do bloco (> seco, ≤ sua)?
    - **Resposta:**
12. **Vidro aquecido (F-007 P5).** Que fração da potência vai para dentro da adega? Até decidir, 100%.
    - **Resposta:**
13. **Balanço de umidade (F-007 P6).** Avisar quando o equipamento tirar mais água do que entra e sugerir umidificador?
    - **Resposta:**
14. **Perfil adega na carga térmica (F-007 P7).** Estender para 5–18 °C (serviço) ou criar "adega de serviço"?
    - **Resposta:**
15. **Margem do compressor (F-007 P8).** "70–85% da nominal" e "1,05 a 1,30" não batem entre si. Confirma que 70–85% é tempo de funcionamento (já no t_op) e 1,05–1,30 é a margem de capacidade?
    - **Resposta:**
16. **Margem do compressor em adega (F-007 P9).** Limitar a 1,15?
    - **Resposta:**
17. **Faixas W/m³ (F-007 P10).** Falta a câmara grande de resfriados; e a fronteira de congelados "pequena × grande" é 500 ou 2.000 m³?
    - **Resposta:**
18. **Normas (F-007 P11).** Conferir os anos citados e, fora do RS, qual instrução técnica do Corpo de Bombeiros usar no lugar da RTCBMRS 31/2025.
    - **Resposta:**
19. **Temperatura de serviço por tipo de vinho (F-007 P12).** A tabela nova (champanhe brut 6 °C, branco leve 8 °C, rosé 9 °C, tinto leve 13 °C, tinto médio 15 °C, tinto encorpado 17 °C, e outros) está certa para o seu uso?
    - **Resposta:**

## Decisões da adega automática (2027-01-01)

Desenho em [2027-01-01-adega-automatica-design.md](../superpowers/specs/2027-01-01-adega-automatica-design.md).

20. **Sol pelo vidro.** Aprovar a fórmula da [ficha](carga-termica/04-sol-pelo-vidro.md) e usar o valor do vidro claro quando faltar o fator solar do fabricante?
    - **Resposta:** sim, somar na carga (Júlio, 2027-01-01). Aplicada. Continuam a confirmar as fontes marcadas na ficha.
21. **Variações da faixa.** Sala ± 3 °C e ± 10%, rua ± 3 °C, isolante ± 25 mm, aberturas de metade ao dobro, fator solar do valor de referência à metade: servem para o seu trabalho?
    - **Resposta:**
22. **Conferência.** Limite de ligado em 40% da corrente da etiqueta, mínimo de 3 ciclos e 2 h, e líquido de 32,2 °C no ponto do catálogo quando o fabricante não diz: confirma?
    - **Resposta:**
23. **Adega pequena.** 20 aberturas por dia quando ninguém informa: confirma?
    - **Resposta:**

**Verificado:** testes, build e o fluxo no navegador com alicate e manifold simulados. **Não verificado:** alicate, manifold, microfone e GPS reais no celular; leitura de foto com IA de verdade (a função `ler-adega` só existe no site depois de publicada). **Publicação:** autorizada pelo Júlio em 2027-01-01, como **0.1.226**, com os valores dos itens 21 a 23 ainda sem resposta. **Próximo passo:** respostas acima e teste em uma adega real.

## Falta teoria para as próximas etapas

- **Etapa 2, carga térmica de climatização (NBR 16401):** condições externas por cidade, ganhos por pessoa, iluminação, equipamentos, insolação por orientação (o app vai usar GPS + bússola), renovação de ar.
- **Etapa 3, câmara fria e adega:** transmissão pelas paredes (painel e espessura) e infiltração por abertura de porta ainda entram como valores informados. Produto, respiração, cargas internas, degelo e fechamento já estão no domínio ([F-002](fichas/F-002-carga-termica-camara.md)), sem tela.
- **Equalização do sistema frigorífico:** o que o Júlio entende por "equalizar" (dimensionar tubulação? casar compressor, condensador, evaporador e válvula?).
- **Fluidos fora da tabela:** CO₂ transcrítico e os listados em [fluidos-fontes](fluidos-fontes.md), por falta de dado confiável.
