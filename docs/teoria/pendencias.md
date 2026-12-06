# Pendências de teoria

## A confirmar pelo Júlio (já está no app com valor provisório)

1. **DTD da adega 8 a 11 K.** Abaixo de 5 K há risco de mofo; acima de 11 K resseca. Precisa de fonte ou regra de campo.
2. **SA alvo ± 3 K em capilar.** A tolerância em torno do SA alvo foi assumida; confirmar se é ± 3 K.
3. **Corrente:** limites de 60% e 100% da nominal para "baixa" e "alta".

## Decisões da ficha F-001 (expansão)

P1, P3, P5, P6 e P7 aplicadas. Ficaram de fora, para decidir depois: P2 (SA do evaporador 3–7 K em AC com VET), P4 (SR só baixo na VET travada aberta) e P8 (seleção de orifício, depois da carga térmica e com tabela do fabricante conferida).

## Decisões da ficha F-002 (carga térmica: clima, envoltória, infiltração)

Propostas da especificação ([carga-termica/01-clima-envoltoria-infiltracao.md](carga-termica/01-clima-envoltoria-infiltracao.md)) que precisam do sim ou não do Júlio antes do código:

- **P9.** Catálogo de clima: mandar as 12 cidades que faltam para as 20 (TBS, TBUmc e altitude, ASHRAE 2009 0,4 %).
- **P10.** Resistências do piso: R_si 0,10 (fluxo ascendente, NBR 15220-2) e R_se 0 (solo encostado). O Bloco 4 não trouxe valor para o piso.
- **P11.** λ de projeto do tijolo cerâmico: 0,80 (meio da faixa de 0,70 a 0,90)?
- **P12.** Δt solar e fator residual de proteção: onde há faixa, usar o valor do lado seguro (Δt maior; cortina de PVC 0,60; porta rápida 0,20), editável?
- **P13.** Método 1 com V < 5,7 m³: obrigar o técnico a escolher o Método 2 ou digitar N, sem calcular sozinho? Com V > 8 495 m³: usar N = 1,0 / 0,85 com aviso?
- **P14.** Termo da geada (334 · ΔW): aplicar só com câmara abaixo de 0 °C (como no texto) ou também em câmaras de 0 a +2 °C, em que o evaporador forma gelo? E aplicar também no Método 2? No caso de teste ele não entra.
- **P15.** Piso de adega mais frio que a câmara (ex.: adega a 16 °C e TBUmc de 15 °C): somar o q negativo ou considerar zero (lado seguro)?
- **P16.** Temperatura padrão do subpiso aquecido em congelados: 10 °C (meio da faixa de 5 a 13 °C)?
- **P17.** Valores padrão de FS e t_op (só se forem definidos no bloco de fechamento).

## Falta teoria para as próximas etapas

- **Etapa 2, carga térmica de climatização (NBR 16401):** condições externas por cidade, ganhos por pessoa, iluminação, equipamentos, insolação por orientação (o app vai usar GPS + bússola), renovação de ar.
- **Etapa 3, câmara fria e adega:** transmissão, piso e infiltração já especificados em F-002. Faltam: produto (calor específico acima/abaixo do congelamento, calor latente, respiração), pessoas, iluminação, motores, degelo, fator de segurança e horas de funcionamento.
- **Equalização do sistema frigorífico:** o que o Júlio entende por "equalizar" (dimensionar tubulação? casar compressor, condensador, evaporador e válvula?).
- **Fluidos fora da tabela:** R-438A e CO₂ transcrítico.
