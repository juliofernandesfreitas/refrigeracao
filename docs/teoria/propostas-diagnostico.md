# Propostas para o diagnóstico: o que mudar e por quê

Lista única de tudo o que sugiro mudar no diagnóstico, juntando as fichas [F-001](fichas/F-001-expansao-vet-orificio.md), [F-002](fichas/F-002-metrologia-ciclo-bolha-orvalho.md) (bloco 1), [F-003](fichas/F-003-expansao-fluidos-co2-compressor.md) (bloco 2) e [F-004](fichas/F-004-matriz-falhas-gnc-protocolo.md) (bloco 3), as [pendências](pendencias.md) e ideias novas para acertar mais. **Nada daqui está no código.** Cada item espera o "sim" do Júlio e, quando for aplicado, entra com teste e muda de situação aqui e em [regras-em-uso.md](regras-em-uso.md).

Como ler cada item:
- **Por quê:** o erro que o app comete hoje ou o ganho esperado.
- **Onde:** arquivo do código.
- **Esforço:** P (pequeno, até 1 arquivo e testes), M (médio, motor ou uma tela) ou G (grande, várias telas ou dados novos).
- **Fonte:** de onde vem a regra. "Sugestão" = ideia minha, sem fonte técnica; precisa do aval do Júlio pela experiência de campo.

**Combinado com o Júlio (2026-12-06):** primeiro termina a base teórica (6 blocos). Só depois disso os lotes da seção H entram no código. Até lá, cada bloco novo acrescenta itens aqui, e os itens já listados podem mudar se a teoria nova pedir.

| Bloco | Ficha | Situação |
|---|---|---|
| 1 · Metrologia, ciclo, bolha/orvalho | [F-002](fichas/F-002-metrologia-ciclo-bolha-orvalho.md) | Analisado; propostas na seção F |
| 2 · Expansão, fluidos, CO₂, compressor e óleo | [F-003](fichas/F-003-expansao-fluidos-co2-compressor.md) | Analisado; propostas na seção G |
| 3 · Matriz de falhas, não condensáveis, protocolo | [F-004](fichas/F-004-matriz-falhas-gnc-protocolo.md) | Analisado; propostas nas seções A a E |
| 4 a 6 | — | Aguardando |

Situação: **Decidida** (Júlio concordou), **Proposta** (aguardando), **Falta teoria** (precisa de material antes).

## Resumo por prioridade

| Prioridade | Itens | Por que primeiro |
|---|---|---|
| 1 · Corrige erros de hoje | A1, B1, B2, B3, B6, G1, G2, G3 | O app pode tirar da lista a falha certa ou concluir carga sem conferir o ar |
| 2 · Deixa o resultado mais claro | B4, B5, B7, C1 a C7, F1, F2, F4, G4, G5 | Empates e testes de confirmação passam a decidir, em vez de ficar só no texto |
| 3 · Mede e calibra o acerto | E1, E2, E3, E4 | Sem saber quanto o app acerta, não dá para ajustar pesos com segurança |
| 4 · Precisa de teoria ou dados novos | D1 a D6, E5 a E11, F3, F5 a F9, G6 a G9 | Depende de tabela, fabricante ou regra de campo |

---

## A. Decididas

### A1 · Pressão de alta não conta na restrição nem na VET fechada
- **Situação:** Decidida (Júlio concordou em 2026-12-06; aplicação no código adiada).
- **O quê:** tirar `pAlta` do padrão das falhas `restricao` e `vet_fechada`.
- **Por quê:** nas duas, o fluido que fica parado no condensador sobe a pressão de alta, e a vazão menor a derruba. Qual efeito ganha depende do tamanho do condensador, do reservatório e do grau da falha. A F-001 dizia "normal ou baixa", o bloco 3 diz "normal ou alta", e as duas têm razão em casos diferentes. Hoje uma restrição com a alta subindo perde pontos e pode sumir da lista. As duas falhas continuam bem separadas pelo SR, pela queda no filtro e pelo teste do bulbo.
- **Onde:** `src/core/diagnostico.ts` (`FALHAS`). **Esforço:** P.
- **Teste:** restrição com a alta subindo e com a alta caindo; nos dois casos a restrição fica no topo.
- **Fonte:** F-001 P3 × F-004 D4/D5.

---

## B. Motor de diagnóstico (`src/core/diagnostico.ts`)

### B1 · "Ar antes da carga" (ordem obrigatória)
- **O quê:** antes de dar uma conclusão de carga (falta ou excesso), o motor confere:
  - **sem ΔT do ar medido:** a causa aparece como **provisória**, e a primeira ação é "confira filtro, serpentina e ventilador";
  - **ΔT do ar alto:** pouco ar no evaporador vai para o topo e as causas de carga ficam suspensas;
  - **CTOA alto:** excesso e não condensáveis só concluem depois de limpar o condensador;
  - **falta de fluido:** a ação é sempre "ache o vazamento", nunca "complete a carga";
  - **inverter fora de frequência fixa:** não diagnostica carga.
- **Por quê:** é o maior ganho do bloco 3. Quem olha só pressão e carga acerta de 31 a 45%; quem confere o ar antes chega a 90%. Hoje o app pontua tudo junto e pode mandar mexer na carga com o filtro sujo.
- **Esforço:** M. **Fonte:** F-004 (G1 a G7).

### B2 · Vetos (contradição forte tira a falha da lista)
- **O quê:** quando um sinal forte da falha aparece no sentido contrário, a falha sai da lista principal e vai para "descartadas", com o motivo. Exemplos: SR alto descarta falta de fluido; SR perto de 0 descarta restrição e excesso; SA baixo descarta VET fechada; ΔT do ar baixo descarta pouco ar no evaporador.
- **Por quê:** hoje uma contradição só tira pontos. Uma falha impossível pela física ainda pode passar dos 40% e aparecer como causa provável.
- **Esforço:** M. **Fonte:** F-004 (tabela de vetos).

### B3 · Sistema com reservatório e VEE/inverter: sinais que não valem
- **O quê:**
  - **com reservatório:** o SR não conta em falta de fluido, excesso e restrição;
  - **VEE/inverter:** o SA não conta em falta de fluido e excesso;
  - quem decide passa a ser o visor a plena carga, o SR (quando não há reservatório) e a balança.
- **Por quê:** o app já avisa que "não se carrega pelo SR" com reservatório, mas a matriz usa o SR com peso cheio. Com reservatório, o SR fica perto de 0 mesmo com a carga certa, e a falta de fluido ganha pontos à toa.
- **Esforço:** P. **Fonte:** F-001, F-004 D9.

### B4 · Cinco níveis por indicador
- **O quê:** muito baixo, baixo, normal, alto e muito alto. "Muito" onde a fonte dá número:
  - SA < 3 K ou > 14 K;
  - SR ≤ 1 K;
  - CTOA > 19 K;
  - ΔT do ar > 14 K.
  
  Nos outros indicadores, quando o valor sai da faixa por mais da metade da largura dela.
- **Por quê:** hoje um SA de 9 K e um de 25 K valem o mesmo. A assinatura de cada falha é justamente o desvio forte (↑↑/↓↓).
- **Esforço:** M. **Fonte:** F-004 (1.1). Regra geral e números sem fonte: a confirmar.

### B5 · Pontuação por tipo de sinal
- **O quê:** cada parâmetro esperado é forte, simples, normal, largo ("normal ou alto/baixo") ou neutro. Pontos: forte ±3, simples ±2, normal e largo +1, neutro não conta. A pontuação é normalizada pelo máximo possível, e há uma "cobertura" (quantos sinais foram medidos). Abaixo de 50% de cobertura, a falha aparece com "poucos dados".
- **Por quê:** separa o sinal que define a falha do sinal que só acompanha. Também mostra quando a conclusão se apoia em poucas leituras.
- **Esforço:** M. **Fonte:** F-004 (1.2, 1.3).

### B6 · Empate com teste de desempate
- **O quê:** se a 2ª causa ficar a menos de 0,15 da 1ª, a tela diz "Empate entre X e Y" e mostra o teste que separa as duas:
  - excesso × não condensáveis → pressão estática;
  - restrição × VET fechada → queda no filtro e bulbo;
  - e os outros desempates da F-004.
- **Por quê:** o caso mais perigoso é o excesso × não condensáveis em sistema com VET, que dão **o mesmo padrão** com a máquina ligada. Hoje o app pode mandar tirar carga de um sistema que tem ar dentro.
- **Esforço:** M. **Fonte:** F-004 (seção 2).

### B7 · Testes de campo viram respostas
- **O quê:** perguntas opcionais (Sim / Não / Não fiz):
  - queda no filtro;
  - pressão estática;
  - bulbo em água morna e em água com gelo;
  - visor;
  - face do condensador × sombra;
  - equalização ao desligar;
  - carcaça suando.
  
  Cada resposta confirma (+5, marca "confirmada") ou descarta a falha. A temperatura de descarga também passa a pontuar: muito quente com corrente baixa aponta compressor; SA de descarga baixo aponta VET aberta.
- **Por quê:** hoje esses testes estão só no texto "Como confirmar". O técnico faz o teste e o app não aproveita o resultado.
- **Esforço:** M (motor) + M (tela). **Fonte:** F-004 (1.4).

### B8 · Texto de gravidade por falha (para explicar ao cliente)
- **O quê:** mostrar a faixa de queda de eficiência medida em laboratório:
  - falta de fluido: até −47%;
  - restrição: até −36%;
  - condensador sujo: até −36%;
  - não condensáveis: até −22%;
  - evaporador sujo: até −11%;
  - excesso: até −3%, com risco mecânico alto.
- **Por quê:** ajuda a justificar o serviço e deixa claro que o excesso é perigoso mesmo gastando pouca energia a mais.
- **Esforço:** P (só texto). **Fonte:** F-004 (CALMAC/RMA, como enviado; não conferido com o original).

---

## C. Tela de pressão estática (`src/ui/PressaoEstatica.tsx`)

| # | O quê | Por quê | Esforço |
|---|---|---|---|
| C1 | Campos "minutos parado" e "ar à sombra"; avisar "ainda não equalizou" se o ponto mais frio estiver a mais de 2 K do ar ou com menos de 15 min parado (números a confirmar) | Teste feito com a máquina quente ou ao sol dá falso positivo de não condensáveis | P |
| C2 | A função devolve uma classe (`ok`, `acima`, `abaixo`, `fora_tabela`, `nao_equalizado`) no lugar de verdadeiro/falso | Permite levar o resultado ao diagnóstico (C5) e mostrar cada caso com o texto certo | P |
| C3 | Abaixo de −1,7 K: somar "fluido errado ou mistura fracionada por vazamento" ao texto | Hoje só fala em "sem líquido ou não equalizou"; o bloco 3 diz que fora de ±1,7 K pode ser fluido errado | P |
| C4 | Mostrar a pressão absoluta e a altitude usadas, e "comparado com a linha de bolha" em fluido com glide | Transparência: o técnico confere a conta | P |
| C5 | Guardar a classe no atendimento e usar no diagnóstico (confirma ou descarta não condensáveis) | Liga o teste ao resultado (B7) | M |
| C6 | Botão "Fazer teste de pressão estática" no resultado quando houver empate no lado de alta | Leva o técnico ao teste certo na hora certa (B6) | P |
| C7 | Resultado "acima": passo a passo da correção (recolher tudo, trocar filtro, N₂ seco, vácuo ≤ 500 mícrons com decaimento, carga virgem por massa, líquido se for mistura) | Hoje é uma frase só | P |

---

## D. Pendências antigas (já estavam em aberto)

| # | O quê | Situação | Por quê está parado |
|---|---|---|---|
| D1 | SA do evaporador em AC com VET de 5–7 K para 3–7 K (F-001 P2) | Proposta | Júlio decidiu esperar. O bloco 2 traz "alvo 5–7 K, faixa útil 4–14 K": ver G4, que pode substituir este item |
| D2 | SR "baixo" na VET travada aberta (F-001 P4) | Proposta | O bloco 3 diz "normal ou baixo", igual ao app hoje. **Sugestão: arquivar** |
| D3 | Seleção de orifício da VET (F-001 P8) | Falta teoria | Depois da carga térmica e com tabela do fabricante conferida |
| D4 | DTD da adega 8–11 K | Falta teoria | Sem fonte |
| D5 | SA alvo ± 3 K em capilar | Falta teoria | Tolerância assumida |
| D6 | Corrente 60% / 100% da placa (e 45% / 115% para "muito") | Falta teoria | Sem fonte; ver E9 |

---

## E. Sugestões novas para acertar mais

### E1 · Registrar a causa real no atendimento (o mais importante)
- **O quê:** ao salvar o atendimento, um campo "O que era de verdade" (a lista de falhas + "outra"), e opcionalmente "o que foi feito". O app compara com a causa que ele tinha apontado.
- **Por quê:** hoje o atendimento guarda só a causa que o app previu (`resumo.falha`). Sem a resposta certa não dá para saber quanto o app acerta, nem se um peso ou faixa está errado. Com algumas dezenas de casos já dá para ver, por falha, quantas vezes o app acertou em 1º lugar e entre os 3 primeiros.
- **Onde:** `src/ui/atendimentos.ts`, `src/ui/SalvarAtendimento.tsx`. **Esforço:** P. **Fonte:** sugestão.

### E2 · Tela "Acerto do diagnóstico"
- **O quê:** em Mais, uma tabela com os casos de E1:
  - acerto em 1º lugar e entre os 3 primeiros, por falha;
  - a causa que o app mais confunde com cada falha;
  - tudo calculado no celular, sem enviar nada.
- **Por quê:** mostra onde o motor erra (ex.: "excesso confundido com não condensáveis 4 vezes") e guia o próximo ajuste com dados de campo do Júlio.
- **Esforço:** M. **Fonte:** sugestão.

### E3 · Banco de casos de teste
- **O quê:**
  - um caso de teste por linha da matriz de 9 falhas, em capilar e em VET;
  - os casos reais de E1 entram depois, com o local apagado;
  - meta: cada falha no topo no caso típico e entre as 3 primeiras nos casos de campo.
- **Por quê:** qualquer mudança de peso ou faixa passa a mostrar na hora se piorou outra falha.
- **Onde:** `tests/diagnostico.test.ts`, `tests/fixtures/`. **Esforço:** M. **Fonte:** F-004 + sugestão.

### E4 · Dado estimado pesa menos
- **O quê:** quando o ar externo vem da previsão do tempo (já marcado como estimado na tela), o CTOA e a pressão de alta contam com metade do peso, e o resultado diz "baseado em ar externo estimado".
- **Por quê:** o ar ao lado do condensador costuma ser vários graus mais quente que a previsão (telhado, sol, recirculação). Um CTOA calculado assim pode virar "alto" ou "normal" sem ser.
- **Onde:** `diagnostico.ts` (recebe a origem do dado). **Esforço:** P. **Fonte:** sugestão.

### E5 · Zona limítrofe pela exatidão do instrumento
- **O quê:** um valor a menos de 1 K do limite da faixa conta como "limítrofe", com meio peso e sem veto. O resultado mostra a incerteza da saturação vinda da classe do manômetro (classe 1,0 ou 1,6 da EN 837-1 no analógico, ou a exatidão do digital) e do termômetro.
- **Por quê:** um SR de 2,9 K e um de 3,1 K hoje caem em lados diferentes (baixo × normal), mas a diferença é menor que o erro do instrumento. Isso faz a falha mais provável trocar por ruído.
- **Esforço:** M. **Fonte:** EN 837-1, F-002 (seção 5) + sugestão. O bloco 1 mostra que o erro de um manômetro classe 1,0 chega a ±1,4 K (R-410A em escala de 500 psi) e ±1,8 K (R-600a): a margem pode sair da classe e da escala do instrumento em vez de 1 K fixo.

### E6 · ΔT do ar alvo pela umidade do retorno
- **O quê:** no ar-condicionado, trocar a faixa fixa de 9,4 a 11,7 K por um ΔT alvo calculado com o bulbo seco e o bulbo úmido do retorno (que o app já pede no capilar).
- **Por quê:** com ar úmido, parte do frio vai para tirar água e o ΔT cai; com ar seco, o ΔT sobe. Com faixa fixa, um dia úmido pode parecer "pouco ar" ao contrário, e um dia seco pode esconder filtro sujo. Isso pesa direto na regra de ouro (B1).
- **Esforço:** M. **Situação:** Falta teoria (tabela de ΔT alvo por TBS/TBU, de fabricante ou norma).

### E7 · Checklist rápido do ar no passo 1
- **O quê:** antes das leituras, quatro toques: filtro limpo? serpentina do evaporador limpa? ventilador do evaporador ok? condensador limpo e sem recirculação? As respostas alimentam B1 e B7.
- **Por quê:** é o jeito mais barato de cumprir a regra de ouro quando o técnico não mede o ΔT do ar.
- **Onde:** `src/ui/Diagnostico.tsx`. **Esforço:** P. **Fonte:** F-004 (passo 1) + sugestão.

### E8 · Conferência de sensor mais completa
- **O quê:** além dos avisos de hoje (SA e SR negativos), avisar quando:
  - a temperatura de descarga está abaixo da condensação;
  - o ΔT do ar é negativo;
  - o approach é negativo (líquido mais frio que o ar externo, sem subresfriador);
  - o ar de retorno é mais frio que o insuflamento.

  Nesses casos, segurar o diagnóstico até a leitura ser conferida.
- **Por quê:** sensor trocado, mal preso ou sem isolamento é causa comum de diagnóstico errado, e essas combinações são impossíveis num sistema normal.
- **Esforço:** P. **Fonte:** sugestão + F-002 (V-06: SA da linha negativo; V-07: descarga abaixo da condensação ou da sucção; V-08: altitude fora de −500 a 5.000 m), que entram juntos neste item.

### E9 · Corrente esperada pela condição de trabalho
- **O quê:** no lugar de 60% e 100% da placa, comparar com a corrente que o compressor deveria puxar naquelas evaporação e condensação, usando os coeficientes de catálogo do fabricante (formato AHRI 540) quando houver o modelo do compressor.
- **Por quê:** a corrente de placa é para uma condição só. Num dia frio a corrente normal fica abaixo de 60% e num dia quente acima de 100%, e isso confunde compressor ineficiente e condensador sujo.
- **Esforço:** G. **Situação:** Falta teoria (coeficientes por modelo).

### E10 · Falhas que a matriz ainda não tem
- **O quê:** avaliar três falhas novas:
  - **válvula reversora passando** (bomba de calor): padrão parecido com o do compressor ineficiente;
  - **umidade no sistema:** congela na expansão e para de gelar de forma intermitente;
  - **evaporador com óleo acumulado.**
- **Por quê:** a válvula reversora passando é comum em split com aquecimento e hoje cairia como "compressor ineficiente", o que pode levar à troca do compressor à toa.
- **Esforço:** M. **Situação:** Falta teoria (padrão e teste de cada uma).

### E11 · Antes e depois da correção
- **O quê:** depois de limpar filtro ou condensador, um botão "Medir de novo" refaz o diagnóstico e mostra lado a lado o que mudou (SA, SR, CTOA, ΔT do ar).
- **Por quê:** é a forma prática de aplicar B1. Se a falha era o ar, as leituras voltam ao normal sem mexer na carga, e o atendimento fica registrado com prova.
- **Esforço:** M. **Fonte:** sugestão.

---

## F. Do bloco 1 (F-002): medição e contas

### F1 · CTOA pela bolha em mistura
- **O quê:** calcular o CTOA com a temperatura de bolha na alta, no lugar da média entre bolha e orvalho.
- **Por quê:** é o que o bloco 1 pede e deixa exata a conta approach = CTOA − SR, usada no desempate "condensador sujo × excesso × não condensáveis" (B6). Hoje, em R-407C, R-448A, R-454C e R-455A, o CTOA sai de 2,4 a 5,2 K maior que pela bolha. Isso pode disparar o alerta de 19 K e marcar "pressão de alta alta" à toa.
- **Atenção:** as faixas de CTOA vêm de equipamentos com R-22/R-410A (glide quase zero). Para fluido de glide alto, conferir se a faixa ainda serve (caso B-8 da F-002).
- **Onde:** `calcular()` em `diagnostico.ts`. **Esforço:** P. **Fonte:** F-002 D-2.

### F2 · Leitura estável antes de diagnosticar
- **O quê:** só diagnosticar com a leitura parada: variação de até 0,3 K em 2 min (a confirmar). Com a captura Bluetooth, o app confere sozinho; digitando, o técnico confirma "ligado há 10–20 min".
- **Por quê:** leitura ainda mudando (máquina recém-ligada, degelo, porta aberta) muda o SA e o SR e leva a falha errada. O protocolo de 8 passos já pede 10 a 20 min, mas o app não confere.
- **Esforço:** P (digitado) / M (Bluetooth). **Fonte:** F-002 B-11, F-004 passo 4.

### F3 · Barômetro e manifold digital
- **O quê:** opção de digitar a pressão atmosférica medida no lugar da altitude. Avisar que a **temperatura** de saturação mostrada pelo manifold digital não pode ser corrigida de novo, e que a captura Bluetooth precisa dizer se a pressão vem manométrica ou absoluta.
- **Por quê:** o tempo muda a atmosfera em ±1 a 2 kPa (±0,3 K no R-600a), e o GPS erra a altitude. Corrigir duas vezes, ou não corrigir, erra o SA em até 1,7 K no R-600a a 850 m.
- **Esforço:** P. **Fonte:** F-002 B-4, B-5.

### F4 · Aviso de mistura fracionada
- **O quê:** em R-407C, R-448A/449A, R-454C e R-455A, quando o atendimento indica vazamento grande, avisar que SA e SR podem estar errados porque a composição mudou: recolher tudo e recarregar.
- **Por quê:** a tabela vale para a composição nominal; depois de vazar vapor, a mistura muda e o diagnóstico perde a base. Junta com o C3 (pressão estática abaixo de −1,7 K).
- **Esforço:** P. **Fonte:** F-002 B-7.

### F5 · SA da linha de sucção como indicador
- **O quê:** quando houver SA do evaporador e SA total, mostrar SA da linha = total − evaporador. Acima de ~3 K, linha sem isolamento ou longa demais (faixa a definir).
- **Por quê:** separa "o evaporador está com SA alto" de "a linha está ganhando calor", que hoje se confundem no SA total.
- **Esforço:** P. **Situação:** Falta teoria (faixa). **Fonte:** F-002 B-13.

### F6 · DTD em mistura (orvalho ou média)
- **O quê:** decidir se o DTD de fluido com glide usa o orvalho (como hoje) ou a temperatura média do evaporador.
- **Por quê:** pelo orvalho, o DTD sai até ~glide/2 maior. Isso mexe na leitura de "pressão de baixa" (que vem do DTD) em todas as falhas.
- **Esforço:** P. **Situação:** decisão do Júlio. **Fonte:** F-002 D-3.

### F7 · Glide do R-454B
- **O quê:** conferir com Chemours/REFPROP: o bloco 1 diz ~1,29 K e o CoolProp do app dá 1,47 K.
- **Por quê:** 0,2 K de diferença mexe pouco, mas o R-454B está entrando no lugar do R-410A e vai ser comum.
- **Esforço:** P. **Fonte:** F-002 D-8.

### F8 · Unidade interna de pressão
- **O quê:** manter kPa(abs) no motor e mostrar bar só na tela.
- **Por quê:** não muda nenhum resultado e evita mexer no código todo. **Sugestão: fechar como "manter".**
- **Fonte:** F-002 D-1.

### F9 · Fora do diagnóstico (ficam para depois)
Conversões de °F, psia, BTU/h, kcal/h, TR, EER e kW/TR; cálculo de COP (precisa de tabela de entalpia); campos de chiller (temperaturas da água e approach); ar de saída do condensador. Não mudam a precisão do diagnóstico de hoje. **Fonte:** F-002 D-4 a D-6.

---

## G. Do bloco 2 (F-003): expansão, compressor e fluidos

### G1 · Inverter fora do modo teste: sem hipótese de carga
- **O quê:** inverter sem modo teste, ou com menos de 20 min, não mostra hipóteses de carga; mostra só os cálculos e "carga só por massa na balança (≤ 20 g)".
- **Por quê:** com a frequência modulando, as pressões não dizem nada sobre a carga. Hoje o app só avisa e mostra as hipóteses assim mesmo. É a mesma regra G7 da B1, agora com a fonte do bloco 2.
- **Esforço:** P. **Fonte:** F-003 D4.

### G2 · Reservatório com SR acima de 3 K
- **O quê:** com reservatório e sem sub-resfriador, SR acima de 3 K dá atenção: "possível excesso inundando o condensador; não carregue buscando SR de 6 a 8 K".
- **Por quê:** é o erro clássico de quem carrega câmara pelo SR de ar-condicionado. Junta com a B3 (SR não conta para carga com reservatório).
- **Esforço:** P. **Fonte:** F-003 D1.

### G3 · Visor: bolhas não provam falta de fluido
- **O quê:** no texto da falha "falta de fluido" e na pergunta do visor (B7): "bolhas isoladas no visor não provam falta de fluido (filtro, subida vertical, SR baixo)". Hoje só aparece com reservatório.
- **Por quê:** evita completar carga num sistema com restrição ou linha subindo.
- **Esforço:** P (texto). **Fonte:** F-003 D18.

### G4 · SA do evaporador: alvo e faixa útil
- **O quê:** em AC com VET, o diagnóstico classifica o SA pela faixa útil (4–14 K) e avisa à parte quando ele sai do alvo (5–7 K), com "ajuste no máximo 1/4 de volta e espere 15 min".
- **Por quê:** hoje um SA de 8 K já conta como "alto" e pode puxar falta de fluido ou restrição, quando é só a válvula fora do ajuste fino. Pode substituir a pendência D1.
- **Esforço:** P. **Fonte:** F-003 D2.

### G5 · Abertura da VEE como evidência (inverter)
- **O quê:** com os passos da VEE informados, abertura ≥ 0,83 + SA de descarga > 30 K + SR < 3 K reforça falta de fluido ou restrição; abertura ≤ 0,2 (provisório) reforça excesso ou pouco ar no evaporador e pede conferir termistores. Entra como evidência da B7.
- **Por quê:** no inverter, o SA fica preso pelo controle; a abertura da válvula é o que mostra para onde a carga está indo.
- **Esforço:** M. **Fonte:** F-003 D5, D6.

### G6 · Proteção do compressor e do óleo
- **O quê:** alertas novos com campos opcionais:
  - SA de descarga abaixo do mínimo contínuo do fabricante (Danfoss 15 K) vira crítico;
  - cárter − sucção < 14 K (crítico) / < 27 K (atenção);
  - cárter > 93 °C;
  - óleo − evaporação < 10 K;
  - parafuso com descarga ≥ 100 °C ou óleo entrando ≥ 60 °C;
  - IPM ≥ 85/95 °C e desequilíbrio de fases > 2% (as leituras deixam de valer como plena carga).
- **Por quê:** são os sinais de retorno de líquido e de óleo diluído que quebram o compressor, mesmo quando o diagnóstico de carga está certo. IPM quente e fase desequilibrada também explicam leituras "estranhas" no inverter.
- **Esforço:** M. **Situação:** Falta teoria em parte (RGT, parafuso, tensão ou corrente no desequilíbrio). **Fonte:** F-003 D7 a D13.

### G7 · Flash gas na linha de líquido entra no diagnóstico
- **O quê:** com o desnível da linha de líquido informado, se a conta do `linhaLiquido.ts` der flash gas antes da válvula, o diagnóstico mostra crítico e reforça "restrição / falta de alimentação".
- **Por quê:** a conta já existe no app, mas fica numa tela separada. Flash gas na válvula imita falta de fluido e restrição (SA alto, baixa baixa).
- **Esforço:** P. **Fonte:** F-003 D17, F-001 P6.

### G8 · CO₂ transcrítico e R-717
- **O quê:**
  - **R-744:** baixa ≤ 5,18 bar abs = crítico (gelo seco);
  - **acima de 73,77 bar abs:** modo transcrítico, sem SR, CTOA nem SA de descarga; a alta é comparada com a pressão ótima (Liao ou Kauf);
  - **R-717:** aviso fixo de toxicidade e de materiais.
- **Por quê:** hoje o app só diz "acima do ponto crítico", e qualquer diagnóstico em CO₂ transcrítico sai sem sentido.
- **Esforço:** G. **Situação:** Falta teoria (Sarkar não conferido; tolerância de P_opt; faixa de validade de Kauf). **Fonte:** F-003 D14 a D16.

### G9 · Perfil de refrigeração com VEE em rotação fixa
- **O quê:** perfil novo "Refrigeração com VEE/AKV, rotação fixa" (SA evap 3–6 K, SA total mínimo 5–6 K, SR 0–3 K, com reservatório) e campo `metodoCarga` em cada perfil.
- **Por quê:** hoje VEE só existe junto com inverter, então uma câmara com válvula eletrônica recebe as faixas erradas.
- **Esforço:** P. **Fonte:** F-003.

---

## H. Ordem sugerida para aplicar (cada lote = um PR com testes)

Só depois dos 6 blocos da base teórica.


1. **Lote 1:** A1, B3, E8, E4, F1, G1, G2, G3, G4 e G7. Pequenos e já corrigem erros de hoje.
2. **Lote 2:** B1, B2, E7 e F2. Ordem obrigatória, vetos, checklist do ar e leitura estável.
3. **Lote 3:** B4, B5, B6 e o banco de casos E3. Motor novo de pontuação, conferido caso a caso contra o atual.
4. **Lote 4:** B7, C1 a C7, B8, F4 e G5. Testes de campo, pressão estática e abertura da VEE ligados ao diagnóstico.
5. **Lote 5:** E1, E2 e E11. Medição do acerto com casos reais.
6. **Lote 6:** G6, G9, F3 e F5. Proteção do compressor, perfil de VEE, barômetro e SA da linha.
7. **Depois, com teoria ou decisão:** D1 a D6, E5, E6, E9, E10, F6 a F9 e G8.

A cada lote: os testes de hoje continuam passando (ou a mudança é explicada), `regras-em-uso.md` é atualizado e a ficha de origem muda de situação.
