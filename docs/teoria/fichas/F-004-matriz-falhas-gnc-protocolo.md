# F-004 · Matriz de 9 falhas, não condensáveis, protocolo de campo e normas

- **Fonte:** texto "Bloco 3 de 6 — Base teórica: matriz de falhas, GNCs, protocolo de campo e normas", enviado pelo Júlio (números de eficiência atribuídos a ensaios CALMAC / RMA citados no texto; não conferidos com o original).
- **Enviado por:** Júlio, 2026-12-06
- **Situação:** Analisada (aguardando o Júlio, item por item). Nenhum código foi alterado.

## O que diz (resumo)

### 1. Quanto cada falha derruba a eficiência (EER, ensaio de laboratório)

| Falha | Intensidade ensaiada | Queda de EER | Outros efeitos |
|---|---|---|---|
| Falta de fluido | 5 a 40% | −4 a −47% | — |
| Restrição na linha de líquido | — | −9 a −36% | Queda de 8,3 a 11,1 K no filtro; capacidade −11 a −39% |
| Condensador obstruído | 5 a 80% | −2 a −36% | Potência e pressão +1 a +33% |
| Não condensáveis (GNC) | 0,25 a 1% | −9 a −22% | Descarga +13 a +29% |
| Evaporador obstruído | 5 a 50% | −1 a −11% | — |
| Excesso de fluido | 5 a 40% | 0 a −3% | Risco mecânico alto (golpe de líquido) |

**Regra de ouro:** quem olha só carga e pressão acerta de 31 a 45% dos casos. Quem confere o fluxo de ar e o ΔT do evaporador **antes** de mexer na carga chega a 90%.

### 2. Matriz de 9 falhas × 6 parâmetros

↑↑/↓↓ = desvio forte (assinatura da falha); ↑/↓ = desvio; = = normal. "Fixo" = capilar ou orifício; "VET" vale também para VEE.

| # | Falha | P sucção | P descarga | SA | SR | Corrente | ΔT ar evap | Confirmação |
|---|---|---|---|---|---|---|---|---|
| 1 | Falta de fluido | ↓↓ | ↓ | ↑↑ | ↓↓ (~0 K) | ↓ | ↓ | Bolhas + SR ~0 + SA alto; achar o vazamento antes de completar |
| 2 | Excesso de fluido | Fixo ↑ · VET =/↑ | ↑↑ | Fixo ↓↓ · VET = (mascarado) | ↑↑ | ↑ | ↓ ou = | CTOA e SR altos depois de descartar condensador sujo e restrição |
| 3 | Restrição na linha de líquido | ↓↓ | = ou ↑ (↓ leve) | ↑↑ | ↑↑ (antes da restrição) | ↓ | ↓ | Queda > 1–2 K (até 8–11 K) ou geada no ponto da restrição |
| 4 | Pouco ar no evaporador | ↓↓ | ↓ | Fixo ↓↓ · VET =/↓ | = ou ↓ | ↓ | ↑↑ (> 12–14 K) | Filtro, turbina e pressão estática do ar antes do manômetro |
| 5 | Pouco ar no condensador | ↑ | ↑↑ | Fixo ↑ · VET = | ↓ (antigos) · =/↑ (alta eficiência) | ↑↑ | ↓ | CTOA > 19–22 K; face da serpentina 2–3 K acima da sombra = recirculação |
| 6 | Não condensáveis | = ou ↑ | ↑↑ (condensação aparente inflada) | = | ↑ **falso** | ↑ | ↓ ou = | Teste de pressão estática |
| 7 | VET travada fechada / bulbo sem carga | ↓↓ | = ou ↑ | ↑↑ (> 14–25 K) | = ou ↑ | ↓ | ↓ | SR normal ou alto + bulbo em água morna não sobe a baixa |
| 8 | VET travada aberta / bulbo solto | ↑ | = ou ↓ | ↓↓ (0–3 K) | = ou ↓ | ↑ | ↓ ou = | Carcaça suando ou congelando + bulbo em água gelada não fecha |
| 9 | Compressor ineficiente | ↑↑ | ↓↓ | = ou ↑ | = ou ↑ (↓ leve) | ↓↓ | ↓↓ | P sucção alta + P descarga baixa + descarga muito quente + corrente baixa + equaliza rápido ao desligar |

### 3. Não condensáveis e teste de pressão estática

- Lei de Dalton, em pressão absoluta: P total = P parcial do fluido (na T de condensação real) + P parcial do GNC.
- Teste: máquina desligada e equalizada à sombra; temperatura do ponto mais frio do circuito comparada com a saturação da pressão lida (corrigida pela altitude; linha de bolha em mistura com líquido).
- Diferença fora de ±1,7 K (±3 °F) = GNC ou fluido errado/misturado → recolher tudo, trocar o filtro, vácuo ≤ 500 mícrons com decaimento, carga virgem.
- **Aviso obrigatório:** pressão estática coerente só prova que há líquido; nunca prova carga certa.

### 4. Protocolo de 8 passos

1) Inspeção de ar/água e limpeza; 2) identificar fluido, expansão, reservatório, inverter/VRF; 3) pressão estática se houver suspeita de GNC ou vazamento; 4) engates low-loss, sensores isolados, 10–20 min de estabilização; 5) registro simultâneo (pressões, temperaturas, ar BS/BU, tensão e corrente); 6) conversão P-T com altitude, bolha/orvalho; 7) matriz cruzada + teste do filtro e do bulbo; 8) reparo, filtro novo, N₂ seco, vácuo ≤ 500 mícrons, carga por massa na balança (líquido para mistura).

### 5. Normas citadas

ABNT NBR 16401 (Parte 1: 2024), NBR 16069 (2018, confirmada em 2023), NBR 15848 (2024), NBR 17037 (2023, corrigida em 2024), NBR 16666, NBR 16667, NBR 15976, NBR 13598 (+ NR-13), ANSI/ASHRAE 15 e 34, ISO 5149 / EN 378, ANSI/AHRI 540, EN 837-1. Ver [fontes.md](../fontes.md).

## Comparação com o app hoje

### Igual ao app (nada a mudar)

| Regra | App |
|---|---|
| Os 9 modos de falha e o sentido de cada parâmetro | Mesmas falhas em `FALHAS` (`src/core/diagnostico.ts`), mais "carga térmica alta" |
| Padrão diferente para capilar e válvula (SA mascarado pela VET) | Igual: `padrao(e)` muda SA em excesso, pouco ar no evaporador e no condensador |
| VET fechada e VET aberta só em sistema com válvula | Igual (`somenteValvula`) |
| Bônus da restrição com queda no filtro > 2 K | Igual (+3 pontos) |
| CTOA > 19 K como problema sério no lado de alta | Igual (alerta crítico) |
| Teste estático com bolha, altitude e limite de 1,7 K | Igual (`testePressaoEstatica`) e o aviso "não prova carga certa" já aparece |
| Protocolo de 8 passos | Já está na tela de diagnóstico (`PASSOS` em `src/ui/Diagnostico.tsx`), com o mesmo conteúdo |

### Diferente do app

| # | Ponto | Bloco 3 | App hoje |
|---|---|---|---|
| D1 | Intensidade | Diferencia ↑↑ (assinatura) de ↑ | Só 3 níveis (baixo, normal, alto); um SA de 9 K e um de 25 K valem o mesmo |
| D2 | Contradição forte | SR alto descarta falta de fluido; SR ~0 descarta restrição | Contradição só tira pontos; a falha pode continuar na lista |
| D3 | Ar antes da carga (regra de ouro) | Conferir ar e ΔT do evaporador antes de concluir carga | Tudo é pontuado junto; falta/excesso aparecem mesmo sem ΔT do ar medido |
| D4 | Restrição, P descarga | = ou ↑ (↓ leve) | Baixo ou normal (alta tira pontos) |
| D5 | VET fechada, P descarga | = ou ↑ | Baixo ou normal (mudou em F-001 P3, que dizia "normal ou baixa"). **As duas fontes discordam** |
| D6 | Teste estático no diagnóstico | É o que separa GNC de excesso | Tela separada; o resultado não entra na pontuação |
| D7 | Testes de confirmação (bulbo, visor, face × sombra, equalização rápida, carcaça suando) | Decidem o diagnóstico | Só texto em "Como confirmar"; não entram como resposta |
| D8 | Empate | Pede teste de desempate | Mostra até 3 causas ≥ 40% sem dizer que estão empatadas nem qual teste as separa |
| D9 | Sistema com reservatório | SR perde valor para carga | Alerta existe, mas a matriz usa o SR com peso cheio |
| D10 | Temperatura de descarga | Muito alta no compressor ineficiente | Só alerta; não entra na pontuação |
| D11 | Estática abaixo de −1,7 K | Fora de ±1,7 K = GNC ou fluido errado | Diz "sem líquido ou não equalizou"; não cita fluido errado ou mistura fracionada |
| D12 | ΔT do ar alto | > 12–14 K | > 11,7 K (já anotado em F-001 D5; compatível) |
| D13 | Impacto na eficiência | Tabela de queda de EER por falha | Não aparece |

## Impacto proposto 1 · Pontuação e prioridade

### 1.1 Cinco níveis por indicador (resolve D1)

`Estado` passa a ter `muito_baixo | baixo | normal | alto | muito_alto`. "Muito" usa os números do bloco onde existem; nos outros, uma regra geral.

| Indicador | Muito baixo | Muito alto | Fonte |
|---|---|---|---|
| SA (evaporador, válvula) | < 3 K | > 14 K | Bloco 3 (falhas 7 e 8) |
| SA (total, capilar) | < 3 K | acima da faixa (ou do alvo + 3 K) por mais de 6 K | < 3 K: [T]; o resto a confirmar |
| SR | ≤ 1 K ("~0") | acima da faixa por mais de 4 K | ~0: bloco 3; o resto a confirmar |
| CTOA (P descarga) | regra geral | > 19 K | [T] e bloco 3 |
| ΔT do ar | regra geral | > 14 K | Bloco 3 |
| DTD (P sucção) | regra geral | regra geral | — |
| Corrente | < 45% da placa | > 115% da placa | a confirmar |

Regra geral (a confirmar): é "muito" quando sai da faixa por mais da metade da largura dela, no mínimo 2 K.

### 1.2 Assinatura por falha e expansão

Cada parâmetro esperado ganha um tipo: **forte** (↑↑/↓↓), **simples** (↑/↓), **normal** (=), **largo** ("= ou ↑", "= ou ↓") ou **neutro** (não conta). A coluna "Fixo / VET" só aparece onde muda.

| Falha | P sucção | P descarga | SA | SR | Corrente | ΔT ar |
|---|---|---|---|---|---|---|
| Falta de fluido | ↓↓ | ↓ | ↑↑ | ↓↓ | ↓ | ↓ |
| Excesso de fluido | Fixo ↑ / VET =↑ | ↑↑ | Fixo ↓↓ / VET neutro | ↑↑ | ↑ | =↓ |
| Restrição | ↓↓ | neutro (D4) | ↑↑ | ↑↑ | ↓ | ↓ |
| Pouco ar no evaporador | ↓↓ | ↓ | Fixo ↓↓ / VET =↓ | =↓ | ↓ | ↑↑ |
| Pouco ar no condensador | ↑ | ↑↑ | Fixo ↑ / VET = | neutro | ↑↑ | ↓ |
| Não condensáveis | =↑ | ↑↑ | = | ↑ | ↑ | =↓ |
| VET fechada | ↓↓ | neutro (D5) | ↑↑ | =↑ | ↓ | ↓ |
| VET aberta | ↑ | =↓ | ↓↓ | =↓ | ↑ | =↓ |
| Compressor ineficiente | ↑↑ | ↓↓ | =↑ | neutro | ↓↓ | ↓↓ |
| Carga térmica alta (só no app) | ↑ | ↑ | ↑ | = | ↑ | neutro |

Ajustes por tipo de sistema:
- **Com reservatório:** SR vira neutro em falta de fluido, excesso e restrição; o visor a plena carga entra no lugar (D9).
- **VEE / inverter:** o controle segura o SA. SA fica neutro em falta de fluido e excesso; quem decide é SR + CTOA.
- **Inverter fora de frequência fixa:** não pontua; avisa para medir em modo teste.

### 1.3 Pontos por par (esperado × medido)

| Esperado ↓ / medido → | Sentido oposto | Normal | Mesmo sentido | Mesmo sentido, muito |
|---|---|---|---|---|
| Forte (↑↑/↓↓) | −3 e **veto** | −1 | +2 | +3 |
| Simples (↑/↓) | −2 | −0,5 | +2 | +2 |
| Normal (=) | −1 (−2 se "muito") | +1 | −1 | −2 |
| Largo (=↑ / =↓) | −2 | +1 | +1 | +1 |
| Neutro | não conta | não conta | não conta | não conta |

- **Pontuação** = soma dos pontos ÷ soma do máximo possível nos parâmetros medidos (o máximo é 3 no forte, 2 no simples, 1 no normal e no largo).
- **Veto** (resolve D2): parâmetro forte medido no sentido oposto tira a falha da lista principal. Ela vai para "descartadas", com o motivo.
- **Cobertura** = parâmetros medidos ÷ parâmetros que contam. Abaixo de 50%: a falha aparece com "poucos dados".

Vetos que saem da tabela 1.2 (são os desempates automáticos):

| Medido | Descarta |
|---|---|
| SR alto | Falta de fluido |
| SR ≤ 1 K (sem reservatório) | Restrição, excesso |
| SA baixo | Falta de fluido, restrição, VET fechada |
| SA alto | VET aberta, excesso (fixo), pouco ar no evaporador (fixo) |
| ΔT do ar baixo | Pouco ar no evaporador |
| ΔT do ar alto | Compressor ineficiente |
| Corrente alta | Compressor ineficiente |
| CTOA baixo | Excesso, pouco ar no condensador, não condensáveis |
| CTOA alto | Compressor ineficiente |
| P sucção alta | Falta de fluido, restrição, pouco ar no evaporador, VET fechada |
| P sucção baixa | Compressor ineficiente |

### 1.4 Testes de confirmação viram respostas (resolve D6, D7, D10)

Cada teste é uma pergunta opcional ("Sim / Não / Não fiz"). "Confirma" soma +5 e marca a falha como **confirmada**; "descarta" é veto.

| Teste ou observação | Resultado | Efeito |
|---|---|---|
| Queda de temperatura no filtro | > 2 K | Restrição: confirma |
| | ≤ 1 K com SR alto | Restrição no filtro: −2; VET fechada +1; sugerir tela da válvula, dobra no tubo ou solenoide |
| Pressão estática | > +1,7 K | Não condensáveis: confirma; excesso −2 |
| | dentro de ±1,7 K | Não condensáveis: descarta |
| | < −1,7 K | Fluido errado / mistura fracionada, ou sem líquido: falta de fluido +1 |
| Bulbo em água morna | Baixa não sobe | VET fechada: confirma |
| | Baixa sobe | VET fechada: descarta (conferir posição e isolamento do bulbo, equalização, tela) |
| Bulbo em água com gelo | Não fecha | VET aberta: confirma |
| | Fecha | VET aberta: descarta (conferir bulbo solto ou sem isolamento) |
| Visor (sem reservatório) | Bolhas | Falta de fluido +2; restrição +1 (flash depois da restrição) |
| Ar na face do condensador × sombra | > 2–3 K | Pouco ar no condensador (recirculação): confirma |
| Inspeção de ar do evaporador (filtro, turbina, gelo) | Achou problema | Pouco ar no evaporador: confirma |
| Pressões ao desligar | Equalizam rápido | Compressor ineficiente +3 |
| Carcaça do compressor | Suando ou congelando | VET aberta +2; excesso em fixo +2 |
| Temperatura de descarga | Acima do limite com corrente baixa | Compressor ineficiente +2 |
| SA de descarga | Abaixo do mínimo | VET aberta +1; excesso em fixo +1 |

### 1.5 Ordem obrigatória (resolve D3)

Antes de dar uma conclusão de carga, o motor confere estas condições:

| # | Condição | O que o app faz |
|---|---|---|
| G1 | Perfil com ΔT do ar e ΔT do ar não medido (ou inspeção do ar não feita) | Falta de fluido e excesso aparecem como **provisórias**; primeira ação: "Confira filtro, serpentina e ventilador do evaporador antes de mexer na carga" |
| G2 | ΔT do ar alto | Pouco ar no evaporador vai para o topo; falta, excesso e restrição ficam suspensas até o ar ser corrigido e a leitura refeita |
| G3 | CTOA alto | Excesso e não condensáveis só concluem depois de limpar o condensador e fazer a face × sombra |
| G4 | Excesso no topo | Exige queda no filtro medida (≤ 2 K) e G3 resolvido |
| G5 | Não condensáveis no topo | Fica como **suspeita** até o teste estático; nunca "retire carga" antes dele |
| G6 | Falta de fluido no topo | A ação é sempre "ache e conserte o vazamento"; nunca "complete a carga" sozinho |
| G7 | Inverter fora de frequência fixa | Não diagnostica carga |

### 1.6 Prioridade na tela

A pontuação diz **o que é mais provável**; a ordem de ação diz **o que fazer primeiro**:

1. **Risco:** SA < 3 K, descarga acima do limite e CTOA > 19 K aparecem antes de tudo (os alertas críticos de hoje).
2. **Empate (resolve D8):** se a 2ª causa ficar a menos de 0,15 da 1ª (a confirmar), a tela diz "Empate entre X e Y" e mostra o teste que separa as duas (seção 2).
3. **Teste mais barato primeiro:** inspeção visual e de ar → termômetro (filtro, face × sombra) → máquina parada (estática, equalização) → bulbo → mexer na carga por último.
4. **Gravidade (resolve D13, só texto):** a tabela de queda de EER explica ao cliente por que corrigir. Excesso perde pouca eficiência mas tem risco mecânico alto, então fica com nível "atenção".

### 1.7 Esboço do código (sem aplicar)

```ts
type Estado5 = 'muito_baixo' | 'baixo' | 'normal' | 'alto' | 'muito_alto';
type Tipo = 'forte' | 'simples' | 'normal' | 'largo' | 'neutro';
interface Esperado { sentido: 'sobe' | 'desce' | 'igual'; tipo: Tipo }
interface Evidencia { id: string; efeito: Record<string, number | 'veto' | 'confirma'> }

function pontosPar(esp: Esperado, med: Estado5): { pontos: number; max: number; veto: boolean } {
  if (esp.tipo === 'neutro') return { pontos: 0, max: 0, veto: false };
  const dir = med.endsWith('alto') ? 'sobe' : med.endsWith('baixo') ? 'desce' : 'igual';
  const muito = med.startsWith('muito');
  // segue a tabela 1.3
}

function hipoteses(perfil, ind5, c, evidencias): Hipotese[] {
  // 1. ignora padrões por expansão/reservatório/inverter (1.2)
  // 2. soma pontosPar → pontuação normalizada + cobertura
  // 3. aplica vetos (1.3) e evidências (1.4)
  // 4. aplica a ordem obrigatória G1..G7 (marca provisória/suspensa/suspeita)
  // 5. ordena e marca empate quando a diferença for < 0,15
}
```

Testes que comprovariam (em `tests/diagnostico.test.ts`): um caso por linha da matriz (fixo e VET) dando a falha certa no topo; um caso de veto por linha da tabela de vetos; o empate excesso × não condensáveis em VET resolvido pelo teste estático nos dois sentidos; G1 deixando falta de fluido provisória sem ΔT do ar.

## Impacto proposto 2 · Tela de pressão estática (`src/ui/PressaoEstatica.tsx`)

| # | Proposta | Tipo |
|---|---|---|
| E1 | Campos de validade: minutos parado e temperatura do ar à sombra. Avisar "ainda não equalizou" se o ponto mais frio estiver a mais de 2 K do ar ou com menos de 15 min parado (números a confirmar) | Novo aviso |
| E2 | `testePressaoEstatica` devolve uma classe (`ok`, `acima`, `abaixo`, `fora_tabela`, `nao_equalizado`) no lugar de `suspeita: boolean` | Muda função |
| E3 | Mensagem abaixo de −1,7 K: somar "fluido errado ou mistura fracionada por vazamento" ao texto atual (D11) | Só texto |
| E4 | Mostrar a pressão absoluta e a altitude usadas, e "comparado com a linha de bolha" quando o fluido tem glide | Só texto |
| E5 | Guardar a classe no atendimento e passar para o diagnóstico como evidência (1.4) | Liga as telas |
| E6 | No resultado do diagnóstico, botão "Fazer teste de pressão estática" quando excesso, não condensáveis ou pouco ar no condensador estiverem empatados | Nova ligação |
| E7 | Quando der "acima": passo a passo da correção (recolher tudo, trocar filtro, N₂ seco, vácuo ≤ 500 mícrons com decaimento, carga virgem por massa, em fase líquida se for mistura) | Só texto |

## 2. Desempates obrigatórios

### A. Lado de alta alto: excesso × não condensáveis × pouco ar no condensador (× carga térmica alta)

Os quatro dão P descarga alta e corrente alta. Com VET, excesso e não condensáveis dão **o mesmo padrão** com a máquina ligada.

| Sinal | Pouco ar no condensador | Excesso | Não condensáveis | Carga térmica alta |
|---|---|---|---|---|
| CTOA | ↑↑ (> 19–22 K) | ↑ | ↑↑ | ↑ |
| SR | ↓ ou = (antigos) / =↑ | ↑↑ (real) | ↑ (falso) | = |
| Approach (T líquido − T ar = CTOA − SR) | **alto** | normal ou baixo | normal | normal |
| SA em fixo | ↑ | ↓↓ | = | ↑ |
| Face × sombra | > 2–3 K se recirculação | = | = | = |
| Pressão estática | coerente | coerente | **> +1,7 K** | coerente |
| Ar de retorno | normal | normal | normal | acima do projeto |

Ordem:
1. Limpe o condensador, confira o ventilador e faça a face × sombra. Refaça a leitura.
2. Approach alto e SR sem subir junto com o CTOA → condensador (ou recirculação).
3. SR alto com approach normal → **teste estático obrigatório** antes de tirar carga: acima de +1,7 K = não condensáveis; dentro de ±1,7 K = excesso.
4. Em fixo, SA baixo confirma excesso; SA normal aponta não condensáveis.
5. Histórico ajuda: reparo recente sem vácuo bem feito → mais chance de não condensáveis.

Observação: o approach não é uma leitura nova (approach ≈ CTOA − SR; a conta só fecha exata com o CTOA pela bolha, ver [F-002](F-002-metrologia-ciclo-bolha-orvalho.md) D-2). Ele só deixa explícito que o condensador sujo sobe o CTOA sem subir o SR na mesma medida. Precisa de faixa própria (a confirmar).

### B. P sucção baixa + SA alto: falta de fluido × restrição × VET fechada

| Sinal | Falta de fluido | Restrição | VET fechada |
|---|---|---|---|
| SR | ↓↓ (~0) | ↑↑ | = ou ↑ |
| P descarga | ↓ | = ou ↑ | = ou ↑ |
| Queda no filtro | ~0 | > 2 K (até 8–11 K) se for no filtro | ~0 |
| Visor | bolhas | bolhas depois da restrição | limpo |
| Geada | — | no ponto da restrição | na saída da válvula, se houver |
| Bulbo em água morna | — | — | baixa não sobe |

Ordem:
1. SR ~0 (sem reservatório) → falta de fluido. Ache o vazamento antes de completar.
2. SR normal ou alto → meça a queda no filtro. Acima de 2 K → restrição no filtro.
3. Queda ≈ 0 com SR alto → procure restrição depois do filtro (tela da válvula, solenoide, tubo amassado) **e** faça o teste do bulbo. Não subiu → VET fechada.
4. Capilar e orifício: VET fechada não se aplica; capilar ou tela entupidos contam como restrição.
5. Com reservatório: o SR não decide. Use visor a plena carga, nível do reservatório e queda no filtro.

### C. P sucção baixa: pouco ar no evaporador × falta de fluido × VET fechada

| Sinal | Pouco ar no evaporador | Falta de fluido | VET fechada |
|---|---|---|---|
| ΔT do ar | **↑↑** | ↓ | ↓ |
| SA | Fixo ↓↓ / VET =↓ | ↑↑ | ↑↑ |
| SR | =↓ | ↓↓ | =↑ |

ΔT do ar alto ou SA baixo/normal com P sucção baixa → é ar, não carga. É a regra de ouro: este desempate vem **antes** de qualquer leitura de carga (G1, G2).

### D. P sucção alta: VET aberta × excesso (fixo) × compressor ineficiente × carga térmica alta

| Sinal | VET aberta | Excesso (fixo) | Compressor ineficiente | Carga térmica alta |
|---|---|---|---|---|
| P descarga | = ou ↓ | ↑↑ | **↓↓** | ↑ |
| SA | ↓↓ (0–3 K) | ↓↓ | = ou ↑ | ↑ |
| SR | = ou ↓ | ↑↑ | neutro | = |
| Corrente | ↑ | ↑ | **↓↓** | ↑ |
| Descarga | fria (SA de descarga baixo) | fria | **muito quente** | normal ou alta |
| Teste | bulbo em água gelada não fecha | — | equaliza rápido ao desligar | ar de retorno acima do projeto |

Ordem: P descarga baixa + corrente baixa → compressor. SA muito baixo com SR alto → excesso; com SR normal ou baixo → VET aberta (teste do bulbo). SA alto + ar de retorno quente → carga térmica.

### E. Sistemas com VET ou VEE: SA mascarado

Com válvula, o SA fica normal em excesso, não condensáveis e pouco ar no condensador. Não use o SA para separar essas três: use SR, CTOA, approach e o teste estático (desempate A). Em VEE e inverter, o SA também não serve para falta de fluido: use SR e balança.

### F. Pouco ar no evaporador × VET fechada (com válvula)

As duas dão P sucção baixa. Pouco ar no evaporador: SA = ou ↓ e ΔT do ar ↑↑. VET fechada: SA ↑↑ (> 14 K) e ΔT do ar ↓. Se o evaporador estiver com gelo, degele e meça de novo antes de testar o bulbo.

## 3. Pendências que esta ficha abre

1. D4 e D5: P descarga na restrição e na VET fechada. Proposta: neutro (não conta), porque as fontes divergem. F-001 P3 diz "normal ou baixa"; o bloco 3 diz "= ou ↑".
2. Limites de "muito" sem número no bloco (tabela 1.1) e a regra geral (metade da faixa, mínimo 2 K).
3. Margem de empate (0,15).
4. Faixa de approach por perfil.
5. Validade do teste estático: tempo parado e diferença máxima para o ar à sombra (E1).
6. Corrente "muito baixa" e "muito alta" (45% e 115% da placa).

## Decisão do Júlio

- 2026-12-06: D4 e D5 (pressão de alta na restrição e na VET fechada) passam a não contar. Aplicação no código adiada. Lista completa das propostas em [propostas-diagnostico.md](../propostas-diagnostico.md).
- Demais itens: pendentes.
