# Pendências de teoria

## A confirmar pelo Júlio (já está no app com valor provisório)

1. **DTD da adega 8 a 11 K.** Abaixo de 5 K há risco de mofo; acima de 11 K resseca. Precisa de fonte ou regra de campo.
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

## Falta teoria para as próximas etapas

- **Etapa 2, carga térmica de climatização (NBR 16401):** condições externas por cidade, ganhos por pessoa, iluminação, equipamentos, insolação por orientação (o app vai usar GPS + bússola), renovação de ar.
- **Etapa 3, câmara fria e adega:** transmissão pelas paredes (painel e espessura) e infiltração por abertura de porta ainda entram como valores informados. Produto, respiração, cargas internas, degelo e fechamento já estão no domínio ([F-002](fichas/F-002-carga-termica-camara.md)), sem tela.
- **Equalização do sistema frigorífico:** o que o Júlio entende por "equalizar" (dimensionar tubulação? casar compressor, condensador, evaporador e válvula?).
- **Fluidos fora da tabela:** R-438A e CO₂ transcrítico.
