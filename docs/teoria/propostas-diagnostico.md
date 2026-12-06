# Propostas para o diagnóstico: o que mudar e por quê

Lista única de tudo o que sugiro mudar no diagnóstico, juntando a [F-001](fichas/F-001-expansao-vet-orificio.md), a [F-002](fichas/F-002-matriz-falhas-gnc-protocolo.md), as [pendências](pendencias.md) e ideias novas para acertar mais. **Nada daqui está no código.** Cada item espera o "sim" do Júlio e, quando for aplicado, entra com teste e muda de situação aqui e em [regras-em-uso.md](regras-em-uso.md).

Como ler cada item:
- **Por quê:** o erro que o app comete hoje ou o ganho esperado.
- **Onde:** arquivo do código.
- **Esforço:** P (pequeno, até 1 arquivo e testes), M (médio, motor ou uma tela) ou G (grande, várias telas ou dados novos).
- **Fonte:** de onde vem a regra. "Sugestão" = ideia minha, sem fonte técnica; precisa do aval do Júlio pela experiência de campo.

**Combinado com o Júlio (2026-12-06):** primeiro termina a base teórica (6 blocos; o bloco 3 virou a F-002). Só depois disso os lotes da seção F entram no código. Até lá, cada bloco novo acrescenta itens aqui, e os itens já listados podem mudar se a teoria nova pedir.

| Bloco | Ficha | Situação |
|---|---|---|
| 1 e 2 | Enviados antes desta ficha; confirmar se já viraram ficha (F-001 é sobre expansão) | A confirmar |
| 3 | [F-002](fichas/F-002-matriz-falhas-gnc-protocolo.md) | Analisado |
| 4 a 6 | — | Aguardando |

Situação: **Decidida** (Júlio concordou), **Proposta** (aguardando), **Falta teoria** (precisa de material antes).

## Resumo por prioridade

| Prioridade | Itens | Por que primeiro |
|---|---|---|
| 1 · Corrige erros de hoje | A1, B1, B2, B3, B6 | O app pode tirar da lista a falha certa ou concluir carga sem conferir o ar |
| 2 · Deixa o resultado mais claro | B4, B5, B7, C1 a C7 | Empates e testes de confirmação passam a decidir, em vez de ficar só no texto |
| 3 · Mede e calibra o acerto | E1, E2, E3, E4 | Sem saber quanto o app acerta, não dá para ajustar pesos com segurança |
| 4 · Precisa de teoria ou dados novos | D1 a D6, E5 a E11 | Depende de tabela, fabricante ou regra de campo |

---

## A. Decididas

### A1 · Pressão de alta não conta na restrição nem na VET fechada
- **Situação:** Decidida (Júlio concordou em 2026-12-06; aplicação no código adiada).
- **O quê:** tirar `pAlta` do padrão das falhas `restricao` e `vet_fechada`.
- **Por quê:** nas duas, o fluido que fica parado no condensador sobe a pressão de alta, e a vazão menor a derruba. Qual efeito ganha depende do tamanho do condensador, do reservatório e do grau da falha. A F-001 dizia "normal ou baixa", o bloco 3 diz "normal ou alta", e as duas têm razão em casos diferentes. Hoje uma restrição com a alta subindo perde pontos e pode sumir da lista. As duas falhas continuam bem separadas pelo SR, pela queda no filtro e pelo teste do bulbo.
- **Onde:** `src/core/diagnostico.ts` (`FALHAS`). **Esforço:** P.
- **Teste:** restrição com a alta subindo e com a alta caindo; nos dois casos a restrição fica no topo.
- **Fonte:** F-001 P3 × F-002 D4/D5.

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
- **Esforço:** M. **Fonte:** F-002 (G1 a G7).

### B2 · Vetos (contradição forte tira a falha da lista)
- **O quê:** quando um sinal forte da falha aparece no sentido contrário, a falha sai da lista principal e vai para "descartadas", com o motivo. Exemplos: SR alto descarta falta de fluido; SR perto de 0 descarta restrição e excesso; SA baixo descarta VET fechada; ΔT do ar baixo descarta pouco ar no evaporador.
- **Por quê:** hoje uma contradição só tira pontos. Uma falha impossível pela física ainda pode passar dos 40% e aparecer como causa provável.
- **Esforço:** M. **Fonte:** F-002 (tabela de vetos).

### B3 · Sistema com reservatório e VEE/inverter: sinais que não valem
- **O quê:**
  - **com reservatório:** o SR não conta em falta de fluido, excesso e restrição;
  - **VEE/inverter:** o SA não conta em falta de fluido e excesso;
  - quem decide passa a ser o visor a plena carga, o SR (quando não há reservatório) e a balança.
- **Por quê:** o app já avisa que "não se carrega pelo SR" com reservatório, mas a matriz usa o SR com peso cheio. Com reservatório, o SR fica perto de 0 mesmo com a carga certa, e a falta de fluido ganha pontos à toa.
- **Esforço:** P. **Fonte:** F-001, F-002 D9.

### B4 · Cinco níveis por indicador
- **O quê:** muito baixo, baixo, normal, alto e muito alto. "Muito" onde a fonte dá número:
  - SA < 3 K ou > 14 K;
  - SR ≤ 1 K;
  - CTOA > 19 K;
  - ΔT do ar > 14 K.
  
  Nos outros indicadores, quando o valor sai da faixa por mais da metade da largura dela.
- **Por quê:** hoje um SA de 9 K e um de 25 K valem o mesmo. A assinatura de cada falha é justamente o desvio forte (↑↑/↓↓).
- **Esforço:** M. **Fonte:** F-002 (1.1). Regra geral e números sem fonte: a confirmar.

### B5 · Pontuação por tipo de sinal
- **O quê:** cada parâmetro esperado é forte, simples, normal, largo ("normal ou alto/baixo") ou neutro. Pontos: forte ±3, simples ±2, normal e largo +1, neutro não conta. A pontuação é normalizada pelo máximo possível, e há uma "cobertura" (quantos sinais foram medidos). Abaixo de 50% de cobertura, a falha aparece com "poucos dados".
- **Por quê:** separa o sinal que define a falha do sinal que só acompanha. Também mostra quando a conclusão se apoia em poucas leituras.
- **Esforço:** M. **Fonte:** F-002 (1.2, 1.3).

### B6 · Empate com teste de desempate
- **O quê:** se a 2ª causa ficar a menos de 0,15 da 1ª, a tela diz "Empate entre X e Y" e mostra o teste que separa as duas:
  - excesso × não condensáveis → pressão estática;
  - restrição × VET fechada → queda no filtro e bulbo;
  - e os outros desempates da F-002.
- **Por quê:** o caso mais perigoso é o excesso × não condensáveis em sistema com VET, que dão **o mesmo padrão** com a máquina ligada. Hoje o app pode mandar tirar carga de um sistema que tem ar dentro.
- **Esforço:** M. **Fonte:** F-002 (seção 2).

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
- **Esforço:** M (motor) + M (tela). **Fonte:** F-002 (1.4).

### B8 · Texto de gravidade por falha (para explicar ao cliente)
- **O quê:** mostrar a faixa de queda de eficiência medida em laboratório:
  - falta de fluido: até −47%;
  - restrição: até −36%;
  - condensador sujo: até −36%;
  - não condensáveis: até −22%;
  - evaporador sujo: até −11%;
  - excesso: até −3%, com risco mecânico alto.
- **Por quê:** ajuda a justificar o serviço e deixa claro que o excesso é perigoso mesmo gastando pouca energia a mais.
- **Esforço:** P (só texto). **Fonte:** F-002 (CALMAC/RMA, como enviado; não conferido com o original).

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
| D1 | SA do evaporador em AC com VET de 5–7 K para 3–7 K (F-001 P2) | Proposta | Júlio decidiu esperar |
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
- **Onde:** `tests/diagnostico.test.ts`, `tests/fixtures/`. **Esforço:** M. **Fonte:** F-002 + sugestão.

### E4 · Dado estimado pesa menos
- **O quê:** quando o ar externo vem da previsão do tempo (já marcado como estimado na tela), o CTOA e a pressão de alta contam com metade do peso, e o resultado diz "baseado em ar externo estimado".
- **Por quê:** o ar ao lado do condensador costuma ser vários graus mais quente que a previsão (telhado, sol, recirculação). Um CTOA calculado assim pode virar "alto" ou "normal" sem ser.
- **Onde:** `diagnostico.ts` (recebe a origem do dado). **Esforço:** P. **Fonte:** sugestão.

### E5 · Zona limítrofe pela exatidão do instrumento
- **O quê:** um valor a menos de 1 K do limite da faixa conta como "limítrofe", com meio peso e sem veto. O resultado mostra a incerteza da saturação vinda da classe do manômetro (classe 1,0 ou 1,6 da EN 837-1 no analógico, ou a exatidão do digital) e do termômetro.
- **Por quê:** um SR de 2,9 K e um de 3,1 K hoje caem em lados diferentes (baixo × normal), mas a diferença é menor que o erro do instrumento. Isso faz a falha mais provável trocar por ruído.
- **Esforço:** M. **Fonte:** EN 837-1 + sugestão; a margem de 1 K está a confirmar.

### E6 · ΔT do ar alvo pela umidade do retorno
- **O quê:** no ar-condicionado, trocar a faixa fixa de 9,4 a 11,7 K por um ΔT alvo calculado com o bulbo seco e o bulbo úmido do retorno (que o app já pede no capilar).
- **Por quê:** com ar úmido, parte do frio vai para tirar água e o ΔT cai; com ar seco, o ΔT sobe. Com faixa fixa, um dia úmido pode parecer "pouco ar" ao contrário, e um dia seco pode esconder filtro sujo. Isso pesa direto na regra de ouro (B1).
- **Esforço:** M. **Situação:** Falta teoria (tabela de ΔT alvo por TBS/TBU, de fabricante ou norma).

### E7 · Checklist rápido do ar no passo 1
- **O quê:** antes das leituras, quatro toques: filtro limpo? serpentina do evaporador limpa? ventilador do evaporador ok? condensador limpo e sem recirculação? As respostas alimentam B1 e B7.
- **Por quê:** é o jeito mais barato de cumprir a regra de ouro quando o técnico não mede o ΔT do ar.
- **Onde:** `src/ui/Diagnostico.tsx`. **Esforço:** P. **Fonte:** F-002 (passo 1) + sugestão.

### E8 · Conferência de sensor mais completa
- **O quê:** além dos avisos de hoje (SA e SR negativos), avisar quando:
  - a temperatura de descarga está abaixo da condensação;
  - o ΔT do ar é negativo;
  - o approach é negativo (líquido mais frio que o ar externo, sem subresfriador);
  - o ar de retorno é mais frio que o insuflamento.

  Nesses casos, segurar o diagnóstico até a leitura ser conferida.
- **Por quê:** sensor trocado, mal preso ou sem isolamento é causa comum de diagnóstico errado, e essas combinações são impossíveis num sistema normal.
- **Esforço:** P. **Fonte:** sugestão (física básica do ciclo).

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

## F. Ordem sugerida para aplicar (cada lote = um PR com testes)

Só depois dos 6 blocos da base teórica.


1. **Lote 1:** A1, B3, E8 e E4. Pequenos e já corrigem erros de hoje.
2. **Lote 2:** B1, B2 e E7. Ordem obrigatória, vetos e checklist do ar.
3. **Lote 3:** B4, B5, B6 e o banco de casos E3. Motor novo de pontuação, conferido caso a caso contra o atual.
4. **Lote 4:** B7, C1 a C7 e B8. Testes de campo e pressão estática ligados ao diagnóstico.
5. **Lote 5:** E1, E2 e E11. Medição do acerto com casos reais.
6. **Depois, com teoria:** D1 a D6, E5, E6, E9 e E10.

A cada lote: os testes de hoje continuam passando (ou a mudança é explicada), `regras-em-uso.md` é atualizado e a ficha de origem muda de situação.
