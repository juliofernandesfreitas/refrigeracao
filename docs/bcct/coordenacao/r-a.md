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

**Não iniciado:** bancada, gerador do banco sintético, propagação de incerteza e correspondência com as falhas do app. São os próximos passos da Fase 2, liberada em 2026-12-25.

**Ressalvas a propor na integração:** GRZ que faltam para os eixos dos domínios; Wilson (1927) sem fonte primária aberta; autoria e transição do lacre provadas só pelo histórico do Git. Detalhes na resposta. A ressalva anterior, Wilson em casos simulados que não são independentes, virou regra na 0.2 (`intervalo-supoe-independencia`).
