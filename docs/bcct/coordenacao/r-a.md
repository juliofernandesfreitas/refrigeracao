# Diário da frente R-A (Claude Code)

| Data | O que foi feito | Próximo passo |
|---|---|---|
| 2026-12-25 | Contratos C2, C3, C4 e C6 na versão 0.1: esquemas, regras, exemplos fictícios e testes. Guia em [`contratos.md`](contratos.md) | Esperar a [revisão da R-B](tarefas/F1-revisao-dos-contratos.md), responder a cada achado e levar os contratos ao aceite do Júlio |
| 2026-12-25 | Contratos na versão 0.2, em resposta aos 11 achados da R-B (PR #156): C7 novo e regras de vínculo, domínio, autoria, fontes e incerteza. Probes P1 a P8 adaptados. Resposta achado por achado em [`revisoes/F1-resposta-r-a.md`](revisoes/F1-resposta-r-a.md) | R-B confere a 0.2 e atualiza os `it.fails`; depois, aceite do Júlio |
| 2026-12-25 | Corrigidas as seis brechas que a sessão integradora achou no `151d201`: categorias e regiões excluídas no domínio, graus dos oráculos no lacre, estimativa fora do intervalo, limites de métricas e abertura só pela frente `julio`. Continua 0.2 | R-B confere a 0.2 a partir do commit novo; depois, aceite do Júlio |
| 2026-12-25 | Corrigidas as sete lacunas da segunda revisão da R-B (N1 a N7), a pedido do Júlio, pela sessão integradora. Continua 0.2 | R-B confere as sete e promove os `it.fails`; depois, aceite do Júlio |
| 2026-12-25 | Contratos 0.2 aceitos pelo Júlio e integrados em `bcct/r-integracao` | Esperar a decisão sobre a Fase 2; nela, começar pelas RSV-0083 a RSV-0086 |
| 2026-12-25 | Fase 2 aberta pelo Júlio. Contratos 0.3 (RSV-0083 a 0086), contagem do Observatório (RSV-0087) e GRZ-0013 a 0015 (parte da RSV-0080). Relato em [`revisoes/F2-casos-de-borda-r-a.md`](revisoes/F2-casos-de-borda-r-a.md) | Esperar a conferência da R-B; depois, a bancada com dados fictícios marcados |
| 2026-12-25 | Contratos 0.3 aceitos pelo Júlio e integrados com as GRZ-0013 a 0015 | Criar as GRZ que faltam (RSV-0080), corrigir V1 a V6 (RSV-0088 e RSV-0089) e começar a bancada com dados fictícios marcados |
| 2026-12-25 | GRZ-0016 a 0024 (pressão manométrica, diferença de pressão, potência ativa, capacidade frigorífica, vazão mássica, COP de resfriamento, umidade relativa, umidade absoluta e razão de mistura), com as fontes da F2-RB-1. V1 a V6 adiados: mudam o contrato, e os testes são da R-B, que está sem executor | Integrar as GRZ; começar a bancada com dados fictícios marcados |
| 2026-12-25 | Primeira parte da bancada: propagação de incerteza pelo GUM e por Monte Carlo ([`incerteza.ts`](../../../tools/bcct/bancada/incerteza.ts)) e sorteio com semente ([`aleatorio.ts`](../../../tools/bcct/bancada/aleatorio.ts)). Reproduz as tabelas 2, 3, 4, 8 e 9 do JCGM 101:2008 e o exemplo de G.4.1 do JCGM 100. Só leu C4 fictício | Gerador do banco sintético, com tabela de sentidos fictícia e marcada |
| 2026-12-25 | PR #162 integrado. Gerador do banco sintético ([`banco.ts`](../../../tools/bcct/bancada/banco.ts)), testado só com tabela, referência e ruído fictícios | Decisão sobre o documento da máquina sem falha; correspondência com as falhas do app |
| 2026-12-25 | Métricas da bancada ([`metricas.ts`](../../../tools/bcct/bancada/metricas.ts)): acerto entre os k primeiros e alarme falso, nos campos do contrato C6. Testadas só com casos e respostas inventados | O que falta depende da tabela de sentidos (R-B) |
| 2026-12-25 | PR #164 integrado. Contrato C8, da máquina sem falha, **proposto** a pedido do Júlio (RSV-0092): esquema, regras, exemplo fictício e ligação com o gerador. Guia em [`contratos.md`](contratos.md) | Conferência da R-B e aceite do Júlio |

**Não iniciado:** correspondência com as falhas do app. Sem a tabela de sentidos, não há o que fazer corresponder.

**Regras das métricas:**

- Empate conta contra, e os casos decididos por empate são listados. Caso sem resposta é erro, não exclusão.
- Falha que o avaliado não conhece sai da conta, com motivo e quantidade. O resultado precisa mostrar esse número ao lado do acerto.
- O acerto de cada falha aparece com o seu denominador: a média esconde a falha que nunca é acertada.
- Repetições da mesma falha, severidade e máquina só mudam o ruído. Com elas, não há intervalo de Wilson. Usar um caso por condição, ou acrescentar bootstrap por conglomerado, fica para quando houver banco real.
- Com caso simulado, o número mede concordância com a tabela de sentidos, não acerto em campo.

**Regras do gerador:**

- Cada caso é a máquina sem falha, mais o efeito que a tabela dá, mais o ruído. A linha da tabela de onde saiu cada efeito fica no caso.
- Sentido sem magnitude, “depende”, falta de evidência e condição diferente não viram número. O indicador fica nulo, com o motivo; a falha que fica sem nenhum caso é listada.
- O tamanho do banco é o que a tabela sustentar. Os cerca de 600 casos do BCCT-08 §5.2 não são forçados.
- Faixa de magnitude é sorteada por igual. É escolha da simulação, não dado da fonte.

**Pendências do gerador:**

- **O contrato da máquina sem falha (C8) é proposta.** O gerador já só aceita os valores de partida por ele, e ele recusa documento real até ser aceito.
- **A C3 não tem ponto de operação** (temperaturas e vazões do ensaio). Proposta para a 0.4, junto com V1 a V6.
- O gerador não confere se o valor é fisicamente possível: um efeito maior que a referência pode dar subresfriamento negativo.
- Uma falha por caso. Falhas simultâneas ficam fora, com o motivo.

**Limites da propagação:**

- Leituras correlacionadas que não são normais são recusadas no Monte Carlo: a norma só dá a amostragem da conjunta normal. É o caso de dois sensores do mesmo instrumento com limite de erro retangular, comum em campo. Precisa de decisão de método, com fonte, antes de usar.
- O GUM aqui é de primeira ordem. Onde a derivada se anula, avisa e não dá intervalo. Fora desse caso, `curvatura` mostra o que a reta deixa de fora, sem limite de aceitação.
- Os testes foram escritos por quem escreveu o código. Os casos de referência que contam são da R-B (BCCT-16 §4), que está sem executor.

**Proposta para a R-B:** `bcct/fontes/JCGM-101.yaml` ainda diz “alvo, título e ano a confirmar”. O documento foi aberto em 2026-12-25: JCGM 101:2008, https://www.bipm.org/documents/20126/2071204/JCGM_101_2008_E.pdf, SHA-256 `6d8548af875df112dfc5cf14eb974f5544341f4a31cbbdfc19fc5ed155d8fa20`. Usados: 6.4.5.4 e 6.4.6.4 (p. 23), 6.4.8.4 (p. 24), 7.2.2 (p. 28), 7.6 e 7.7.2 (p. 30), tabelas 2 a 4 (pp. 36 a 38), 8 e 9 (pp. 45 e 48) e anexo C (pp. 61 a 63).

**Ressalvas a propor na integração:** GRZ que faltam para os eixos dos domínios; Wilson (1927) sem fonte primária aberta; autoria e transição do lacre provadas só pelo histórico do Git. Detalhes na resposta. A ressalva anterior, Wilson em casos simulados que não são independentes, virou regra na 0.2 (`intervalo-supoe-independencia`).
