# Pendências de teoria

## A confirmar pelo Júlio (já está no app com valor provisório)

1. **DTD da adega 8 a 11 K.** Abaixo de 5 K há risco de mofo; acima de 11 K resseca. Precisa de fonte ou regra de campo.
2. **SA alvo ± 3 K em capilar.** A tolerância em torno do SA alvo foi assumida; confirmar se é ± 3 K.
3. **Corrente:** limites de 60% e 100% da nominal para "baixa" e "alta".

## Decisões da ficha F-001 (expansão)

P1, P3, P5, P6 e P7 aplicadas. Ficaram de fora, para decidir depois: P2 (SA do evaporador 3–7 K em AC com VET), P4 (SR só baixo na VET travada aberta) e P8 (seleção de orifício, depois da carga térmica e com tabela do fabricante conferida).

## Decisões da ficha F-002 (Bloco 1: metrologia, ciclo, bolha/orvalho)

Aguardando o Júlio: D-1 (kPa ou bar interno), D-2 (CTOA pela bolha em vez da média), D-3 (DTD em mistura), D-8 (glide do R-454B) e a prioridade de D-4 a D-7 (conversões, COP, campos de chiller, validações novas). Casos de borda B-1 a B-13 listados na ficha.

## Falta teoria para as próximas etapas

- **Etapa 2, carga térmica de climatização (NBR 16401):** condições externas por cidade, ganhos por pessoa, iluminação, equipamentos, insolação por orientação (o app vai usar GPS + bússola), renovação de ar.
- **Etapa 3, câmara fria e adega:** transmissão pelas paredes (painel e espessura), infiltração por abertura de porta, produto (calor específico acima/abaixo do congelamento, calor latente, respiração), pessoas, iluminação, motores, degelo, fator de segurança e horas de funcionamento.
- **Equalização do sistema frigorífico:** o que o Júlio entende por "equalizar" (dimensionar tubulação? casar compressor, condensador, evaporador e válvula?).
- **Fluidos fora da tabela:** R-438A e CO₂ transcrítico.

## Decisões da ficha F-003 (Bloco 2: expansão, fluidos, CO₂, compressor e óleo)

Aguardando o Júlio: regras D1 a D18 da ficha (reservatório com SR > 3 K, faixa útil do SA, VEE, inverter fora do modo teste sem hipóteses de carga, abertura da VEE, IPM, desequilíbrio de fases, envelope do cárter e do óleo, CO₂ transcrítico, R-717, flash gas no diagnóstico). Conferir na fonte: "~2,4 bar" para equalização externa (parece erro de unidade), coeficientes de Sarkar (2004), RGT máximo, limite de descarga do parafuso, limiar de VEE quase fechada, desequilíbrio de tensão ou corrente, tolerância de P_opt, critério do teste de decaimento.

## Decisões da ficha F-004 (Bloco 3: matriz de falhas, não condensáveis, protocolo)

Tudo aguardando o Júlio: pontuação em 5 níveis com vetos e testes de confirmação, ordem obrigatória "ar antes da carga" (G1 a G7), empate e teste de desempate na tela, e ligação do teste estático ao diagnóstico (E1 a E7). Números a confirmar: limites de "muito", margem de empate 0,15, faixa de approach, validade do teste estático, corrente 45% / 115%. Divergência entre fontes: P descarga na restrição e na VET fechada (F-001 P3 × bloco 3).
