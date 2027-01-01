# Quadro de Ressalvas Científicas e Técnicas

> Gerado por `tools/bcct/ressalvas.ts` a partir de `docs/bcct/ressalvas/cartoes/`; não edite à mão. Regenere com `npm run bcct:gerar`. Regras do quadro: [BCCT-15](../BCCT-15-QUADRO-DE-RESSALVAS.md). Painel: [painel.html](painel.html). Dados: [quadro.json](quadro.json).

Último cartão atualizado em 2027-01-01.

**Como ler.**
- A prioridade é ordinal (crítica, alta, média, baixa) e não é probabilidade de ocorrência.
- “Corrigida — aguardando reverificação” quer dizer que a correção foi informada, com commit e teste, mas ninguém independente refez os cenários. Conferência por IA nunca conta como reverificação.
- Os quatro eixos de cada cartão (verificação computacional, validação empírica, revisão humana, autorização de uso) não se somam.
- Os números abaixo contam cartões; um cartão agrupado em outro não é contado duas vezes. Nada aqui mede completude científica.

## Resumo

| Grupo | Cartões |
|---|---:|
| Pendências abertas | 58 |
| Corrigidas, aguardando reverificação | 37 |
| Limitações aceitas ou documentadas | 3 |
| Histórico resolvido (corrigidas e reverificadas) | 0 |
| **Cartões ativos** | **98** |
| Agrupados em outro cartão (fora da soma) | 0 |

IDs históricos distintos vinculados aos cartões ativos: 115.

| Estado | Cartões |
|---|---:|
| A confirmar | 8 |
| Aberta | 44 |
| Em investigação | 0 |
| Planejada | 6 |
| Em correção | 0 |
| Corrigida — aguardando reverificação | 37 |
| Corrigida e reverificada | 0 |
| Limitação aceita/documentada | 3 |
| Superada/agrupada | 0 |

| Prioridade | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |
|---|---:|---:|---:|---:|---:|
| alta | 20 | 17 | 0 | 0 | 37 |
| média | 29 | 16 | 1 | 0 | 46 |
| baixa | 9 | 4 | 2 | 0 | 15 |

| Categoria | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |
|---|---:|---:|---:|---:|---:|
| metodologia de validação | 13 | 8 | 1 | 0 | 22 |
| software/compilador | 7 | 12 | 1 | 0 | 20 |
| metrologia | 6 | 6 | 0 | 0 | 12 |
| dados e fontes | 9 | 2 | 0 | 0 | 11 |
| observatório | 6 | 3 | 1 | 0 | 10 |
| revisão/governança | 6 | 3 | 0 | 0 | 9 |
| ciência | 5 | 1 | 0 | 0 | 6 |
| diagnóstico | 4 | 0 | 0 | 0 | 4 |
| interface | 1 | 2 | 0 | 0 | 3 |
| documentação | 1 | 0 | 0 | 0 | 1 |

| Programa | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |
|---|---:|---:|---:|---:|---:|
| Fase 1 (registro e ferramentas) | 34 | 34 | 3 | 0 | 71 |
| Programa A | 19 | 0 | 0 | 0 | 19 |
| App | 5 | 3 | 0 | 0 | 8 |

| Etapa de origem | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |
|---|---:|---:|---:|---:|---:|
| anterior à Fase 1 | 1 | 0 | 0 | 0 | 1 |
| J | 10 | 0 | 2 | 0 | 12 |
| K | 17 | 10 | 0 | 0 | 27 |
| K+ | 0 | 4 | 0 | 0 | 4 |
| K+ final | 4 | 8 | 0 | 0 | 12 |
| L | 10 | 4 | 1 | 0 | 15 |
| ACH-27 | 3 | 2 | 0 | 0 | 5 |
| R | 13 | 9 | 0 | 0 | 22 |

| Procedência | Pendências abertas | Aguardando reverificação | Limitações aceitas | Resolvidas | Total |
|---|---:|---:|---:|---:|---:|
| repositório | 41 | 25 | 2 | 0 | 68 |
| repositório e conversa | 8 | 12 | 1 | 0 | 21 |
| conversa recuperada | 9 | 0 | 0 | 0 | 9 |

## Pendências abertas (58)

| ID | Prioridade | Estado | Título | IDs históricos | Próxima ação |
|---|---|---|---|---|---|
| [RSV-0001](#rsv-0001) | alta | A confirmar | ACH-J01 · Validação declarada sem evidência correspondente | ACH-J01 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0003](#rsv-0003) | alta | A confirmar | ACH-J03 · CAU em E3 sem fundamentação | ACH-J03 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0004](#rsv-0004) | alta | A confirmar | ACH-J04 · Autorização prematura de conhecimento em E0 | ACH-J04 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0029](#rsv-0029) | alta | Aberta | AF-08 · Classe e independência das comparações declarativas | AF-08, K-AUD-03 | Depende de revisor humano (R2). |
| [RSV-0031](#rsv-0031) | alta | Aberta | AF-10 · Dado possivelmente participante do ajuste | AF-10, CV-0004 | Consultar a ref. 30 de Saul e Wagner (pesquisa: depende de autorização). |
| [RSV-0032](#rsv-0032) | alta | Aberta | OBS-L01 · Contagem histórica do I-21 agrupa e duplica entradas | OBS-L01, I-21 | Correção depende de autorização. |
| [RSV-0033](#rsv-0033) | alta | Aberta | OBS-L02 · Pontos e espaçamento não demonstram validade contínua | OBS-L02, AF-06, KP-03, K-AUD-09 | Pesquisa e correção dependem de autorização. |
| [RSV-0046](#rsv-0046) | alta | Aberta | ACH-17 / PQ-05 · Índices do diagnóstico sem calibração nem dado de acerto | ACH-17, PQ-05, LAC-02, DIA-008 | Pesquisa PQ-05; depende de autorização. |
| [RSV-0048](#rsv-0048) | alta | Aberta | Orçamento de incerteza combinada | PQ-01, PB-001, OPO-0001, LAC-03, K-AUD-08 | Pesquisa; depende de autorização. |
| [RSV-0053](#rsv-0053) | alta | Aberta | 19 itens legados com confiabilidade D ou E usados pelo app | AL-01 | Pesquisa; depende de autorização. |
| [RSV-0055](#rsv-0055) | alta | Aberta | TER-002 e TER-003 · Erro de interpolação e extrapolação não medido | TER-002, TER-003, MOD-0001, K-AUD-10 | Pesquisa; depende de autorização. |
| [RSV-0066](#rsv-0066) | alta | Aberta | Revisão humana real e autorização: tudo em R0/A0 | K-AUD-07, AF-08, P-07 | Depende de revisores humanos. |
| [RSV-0067](#rsv-0067) | alta | Planejada | Bancada reservada de casos CV | — | Lacrar o primeiro conjunto quando houver casos, com guarda do Júlio. |
| [RSV-0076](#rsv-0076) | alta | Aberta | ACH-02 · Na mesma tela, a lista de hipóteses e o simulador podem apontar causas diferentes | ACH-02 | Aguardar decisão do Júlio; não alterar regras de diagnóstico sem aprovação. |
| [RSV-0090](#rsv-0090) | alta | Aberta | Tabela de sentidos sem versão final e correções da R-B sem segunda conferência | PQ-03 | Júlio roda a fase 1 da sessão cega da F2-RB-3 com o pacote 3.1; a fase 2 espera nova autorização dele; depois, conferir e apresentar o PR 175 ao Júlio. |
| [RSV-0092](#rsv-0092) | alta | Aberta | Os valores da máquina sem falha não têm contrato nem fonte | RSV-0090 | A R-B confere o contrato C8 proposto (fila F2-RB-2, item 10) e busca os valores (item 7); depois, aceite do Júlio. |
| [RSV-0093](#rsv-0093) | alta | Aberta | A tabela de sentidos não tem campo para o ponto de operação do ensaio | RSV-0092 | R-A propõe na versão 0.4, junto com V1 a V6; até lá, a R-B escreve o ponto em extras, nos dois documentos. |
| [RSV-0094](#rsv-0094) | alta | Planejada | A propagação de primeira ordem não avisa quando não basta (I3-3) | I3-3 | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| [RSV-0095](#rsv-0095) | alta | Planejada | O gerador inverte sentido, cria falha sem efeito e perde caso por redação (I4-1 a I4-3) | I4-1, I4-2, I4-3 | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| [RSV-0097](#rsv-0097) | alta | Planejada | O contrato C8 aceita valor impossível e conversão errada, e recusa conversão certa (C8-1 a C8-6) | C8-1, C8-2, C8-3, C8-4, C8-5, C8-6 | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| [RSV-0002](#rsv-0002) | média | A confirmar | ACH-J02 · Promoção a E2 sem os requisitos documentais | ACH-J02 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0005](#rsv-0005) | média | A confirmar | ACH-J05 · Experiência de campo sem método de confirmação | ACH-J05 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0006](#rsv-0006) | média | A confirmar | ACH-J06 · Versões repetidas no histórico das entradas | ACH-J06 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0007](#rsv-0007) | média | A confirmar | ACH-J07 · Caminhos fora das raízes autorizadas | ACH-J07 | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| [RSV-0034](#rsv-0034) | média | Aberta | Situação de PQ, PB, LAC e ACH não estruturada | — | Depende de autorização. |
| [RSV-0035](#rsv-0035) | média | Aberta | Escala C3/C2 divergente entre documento e registro | — | Depende de autorização. |
| [RSV-0036](#rsv-0036) | média | Aberta | I-04 · Âncoras e cobertura: o valor é limite superior | I-04 | Depende de autorização. |
| [RSV-0039](#rsv-0039) | média | Aberta | Classificação de testes positivos, negativos e adversariais é aproximada | M02, M10 | Reverificar M02 e M10 no compilador atual (a confirmar). |
| [RSV-0042](#rsv-0042) | média | Aberta | Exceção futura dispensaria todas as linhas idênticas do mesmo arquivo | ACH-27, AL-03 | Correção depende de autorização. |
| [RSV-0043](#rsv-0043) | média | Aberta | Varredura do AL-03 é só textual | AL-03 | Depende de autorização. |
| [RSV-0044](#rsv-0044) | média | Aberta | Renderização real das telas fora do npm test | ACH-27 | Depende de autorização (nova dependência de teste). |
| [RSV-0047](#rsv-0047) | média | Aberta | CV-0004 · Natureza da incerteza de referência (±0,010 Pa) | CV-0004, AF-10, GUILDNER-JOHNSON-JONES-1976 | Pesquisa; depende de autorização. |
| [RSV-0049](#rsv-0049) | média | Aberta | PRP-0001 · VC1 pontual, sem revisão R2 | PRP-0001, CV-0004 | Depende de revisor humano. |
| [RSV-0050](#rsv-0050) | média | Aberta | CAU-0003 a CAU-0005 · Sem busca de evidência contrária | CAU-0003, CAU-0004, CAU-0005 | Pesquisa; depende de autorização. |
| [RSV-0051](#rsv-0051) | média | Aberta | RIN-0001 · Não discrimina não condensáveis de sobrecarga | RIN-0001, CAU-0001, CAU-0003 | Pesquisa; depende de autorização. |
| [RSV-0052](#rsv-0052) | média | Aberta | Regra de inferência sem caso CV | AL-05, RIN-0001 | Pesquisa; depende de autorização. |
| [RSV-0056](#rsv-0056) | média | Aberta | Resultados da água não se transferem a refrigerantes | CV-0002, MOD-0001 | Pesquisa; depende de autorização. |
| [RSV-0057](#rsv-0057) | média | Aberta | Circularidade dos dados de referência | SAUL-WAGNER-1987, IAPWS-SR1-86-1992, OSBORNE-STIMSON-GINNINGS-1939 | Pesquisa; depende de autorização. |
| [RSV-0059](#rsv-0059) | média | A confirmar | Consistência SR1-86 × IAPWS-95 a verificar nas fontes | IAPWS-SR1-86-1992, IAPWS-R6-95-2018 | Pesquisa; depende de autorização. |
| [RSV-0061](#rsv-0061) | média | Aberta | Conversões do app nos limites das tabelas | — | Pesquisa; depende de autorização. |
| [RSV-0063](#rsv-0063) | média | Aberta | Generalização causal de um só equipamento de laboratório | CAU-0001, CAU-0002, CAU-0003, CAU-0004, CAU-0005 | Pesquisa; depende de autorização. |
| [RSV-0064](#rsv-0064) | média | Aberta | Fontes citadas e ainda não consultadas diretamente | ASHRAE-SE-2004, CALLEN-1985, JCGM-101, GUILDNER-JOHNSON-JONES-1976, WAGNER-PRUSS-1993 | Pesquisa; depende de autorização. |
| [RSV-0072](#rsv-0072) | média | Aberta | Escopo da auditoria externa por IA nos pacotes L, ACH-27 e do quadro | — | Definir quem reproduz (decisão do Júlio). |
| [RSV-0078](#rsv-0078) | média | Aberta | Documentos da BCCT citam 26 fluidos; a tabela tem 240 | TER-001, ACH-15 | Aguardar autorização; decidir se entra na etapa R ou no Programa A. |
| [RSV-0082](#rsv-0082) | média | Aberta | Autoria, transição do lacre e grau do oráculo reservado são declarados, não provados | — | Definir o procedimento antes de lacrar casos reais. |
| [RSV-0088](#rsv-0088) | média | Aberta | C6 aceita combinação incoerente de tipo, família, transformação e unidade (V1 a V4 e V6) | V1, V2, V3, V4, V6 | R-A corrige antes do primeiro resultado real. |
| [RSV-0089](#rsv-0089) | média | Aberta | Valor e diferença de temperatura distinguidos pelo nome, com erro nos dois sentidos (V5) | V5a, V5b | R-A corrige antes do primeiro documento real de incerteza. |
| [RSV-0091](#rsv-0091) | média | Aberta | Monte Carlo recusa leituras correlacionadas que não são normais | RSV-0048 | Procurar na literatura metrológica um método para o erro comum do mesmo instrumento. |
| [RSV-0096](#rsv-0096) | média | Planejada | A métrica de acerto aceita falha repetida no vocabulário (I9-1) | I9-1 | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| [RSV-0037](#rsv-0037) | baixa | Aberta | Tempo de execução medido em contêiner não descreve evolução nem o celular | — | Nenhuma até haver necessidade. |
| [RSV-0054](#rsv-0054) | baixa | Aberta | CST-0001 e EQ-0002 · Classe dimensional genérica | CST-0001, EQ-0002, GRZ-0004 | Pesquisa; depende de autorização. |
| [RSV-0058](#rsv-0058) | baixa | Aberta | IAPS Skeleton Tables 1985 não consultadas | IAPWS-SR1-86-1992 | Pesquisa; depende de autorização. |
| [RSV-0060](#rsv-0060) | baixa | Aberta | R específico da IAPWS-95 × CODATA | IAPWS-R6-95-2018, CODATA-2022, IAPWS-G5-01-2026 | Nenhuma até haver entrada que use a IAPWS-95. |
| [RSV-0062](#rsv-0062) | baixa | Aberta | NISTIR p. 47 e p. 157 e referência sem falha | NIST-IR-7350-2006, CAU-0001, CAU-0002, CAU-0003 | Pesquisa; depende de autorização. |
| [RSV-0065](#rsv-0065) | baixa | Aberta | Restrições e hipóteses em texto livre | KF-9 | Depende de autorização. |
| [RSV-0068](#rsv-0068) | baixa | Planejada | Itens de aplicação sem esquema | J-12 | Não antecipar sem autorização. |
| [RSV-0069](#rsv-0069) | baixa | Aberta | CAU com nomes curtos de sintomas e falhas | J-10 | Depende de autorização. |
| [RSV-0098](#rsv-0098) | baixa | Aberta | Unidade desconhecida passa no contrato C4 e dá erro cru na leitura (I3-4) | I3-4 | Incluir na versão 0.4 dos contratos. |

## Corrigidas, aguardando reverificação (37)

| ID | Prioridade | Estado | Título | IDs históricos | Próxima ação |
|---|---|---|---|---|---|
| [RSV-0008](#rsv-0008) | alta | Corrigida — aguardando reverificação | K-AUD-01 · Aprovação sem comparação efetiva | K-AUD-01 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0010](#rsv-0010) | alta | Corrigida — aguardando reverificação | K-AUD-03 · Confusão entre VC1, VC2 e VC3 | K-AUD-03 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0012](#rsv-0012) | alta | Corrigida — aguardando reverificação | K-AUD-05 · Evidência de verificação insuficiente | K-AUD-05 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0013](#rsv-0013) | alta | Corrigida — aguardando reverificação | K-AUD-06 · Autorização e dependências | K-AUD-06 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0014](#rsv-0014) | alta | Corrigida — aguardando reverificação | K-AUD-07 · Revisão sem identificação documental adequada | K-AUD-07 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0015](#rsv-0015) | alta | Corrigida — aguardando reverificação | K-AUD-08 · Tolerâncias sem tipagem adequada | K-AUD-08 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0016](#rsv-0016) | alta | Corrigida — aguardando reverificação | K-AUD-09 · Escopo e domínio da validação | K-AUD-09, KP-03, AF-06, AF-07, AF-09 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0017](#rsv-0017) | alta | Corrigida — aguardando reverificação | K-AUD-10 · Confusão entre modelo científico e implementação (MOD-0001 × TER-002) | K-AUD-10, MOD-0001, TER-002 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0018](#rsv-0018) | alta | Corrigida — aguardando reverificação | KP-01 · Função declarada versus função executada | KP-01, AF-01, AF-02, K-AUD-05 | Aguardar reverificação; acompanhar os resíduos. |
| [RSV-0019](#rsv-0019) | alta | Corrigida — aguardando reverificação | KP-02 · Grandezas diferentes com a mesma dimensão | KP-02, AF-03, AF-04, AF-05 | Aguardar reverificação; acompanhar os resíduos. |
| [RSV-0020](#rsv-0020) | alta | Corrigida — aguardando reverificação | KP-03 · Pontos isolados versus intervalo contínuo | KP-03, AF-06, K-AUD-09 | Aguardar reverificação; acompanhar os resíduos. |
| [RSV-0021](#rsv-0021) | alta | Corrigida — aguardando reverificação | Harmonização BCCT-10 × BCCT-12 sobre níveis de validação | K-AUD-03, AF-08 | Aguardar reverificação. |
| [RSV-0022](#rsv-0022) | alta | Corrigida — aguardando reverificação | AF-01 · Identidade da função executada | AF-01, KP-01, K-AUD-05 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0026](#rsv-0026) | alta | Corrigida — aguardando reverificação | AF-05 · Relação e_um entre dimensões incompatíveis | AF-05, KP-02 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0027](#rsv-0027) | alta | Corrigida — aguardando reverificação | AF-06 · Espaçamento excessivo simulava validação abrangente | AF-06, KP-03, K-AUD-09 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0040](#rsv-0040) | alta | Corrigida — aguardando reverificação | AL-03 / ACH-27 · Índice heurístico apresentado como porcentagem | ACH-27, AL-03, DIA-008, DIA-011, IA-003 | Aguardar aprovação do Júlio e reverificação humana. |
| [RSV-0080](#rsv-0080) | alta | Corrigida — aguardando reverificação | Faltam GRZ para congelar documentos da bancada | — | Quem assumir a frente R-B confere GRZ-0016 a GRZ-0024 contra as fontes. |
| [RSV-0009](#rsv-0009) | média | Corrigida — aguardando reverificação | K-AUD-02 · Identificadores e rótulos ambíguos ou duplicados | K-AUD-02 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0011](#rsv-0011) | média | Corrigida — aguardando reverificação | K-AUD-04 · Exceção tratada como recusa correta | K-AUD-04 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0023](#rsv-0023) | média | Corrigida — aguardando reverificação | AF-02 · Hash das dependências | AF-02, KP-01, K-AUD-05 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0024](#rsv-0024) | média | Corrigida — aguardando reverificação | AF-03 · Sinônimos escapavam das regras de espécie | AF-03, KP-02 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0025](#rsv-0025) | média | Corrigida — aguardando reverificação | AF-04 · Relação e_um entre espécies incompatíveis | AF-04, KP-02 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0028](#rsv-0028) | média | Corrigida — aguardando reverificação | AF-07 · Estado compilado contradizia a abrangência declarada | AF-07, K-AUD-09 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0030](#rsv-0030) | média | Corrigida — aguardando reverificação | AF-09 · Limites de grade e escala computacional | AF-09, K-AUD-09, KF-10 | Aguardar reverificação; manter o teste de regressão. |
| [RSV-0041](#rsv-0041) | média | Corrigida — aguardando reverificação | ACH-27 · Exceções do AL-03 valiam para o arquivo inteiro | ACH-27, AL-03 | Aguardar reverificação. |
| [RSV-0074](#rsv-0074) | média | Corrigida — aguardando reverificação | Testes do quadro congelam os estados iniciais e exigem que problemas conhecidos continuem no código | — | Reverificação independente. |
| [RSV-0075](#rsv-0075) | média | Corrigida — aguardando reverificação | Teste do quadro falha em clone raso, como o da montagem do APK | — | Reverificação independente. Mesclar a cadeia de PRs com commit de mesclagem, sem squash. |
| [RSV-0077](#rsv-0077) | média | Corrigida — aguardando reverificação | PRs da BCCT sem integração contínua | — | Reverificação independente. |
| [RSV-0079](#rsv-0079) | média | Corrigida — aguardando reverificação | Observatório atribui à etapa L medições feitas depois dela | — | Reverificação independente. Ao encerrar a etapa R, congelar o instantâneo dela da mesma forma. |
| [RSV-0083](#rsv-0083) | média | Corrigida — aguardando reverificação | Resultado superado: dois casos de borda (A1 e A3) | A1, A3 | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| [RSV-0085](#rsv-0085) | média | Corrigida — aguardando reverificação | Limite da métrica deduzido do nome erra em nomes compostos (A4 e A5) | A4, A5 | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| [RSV-0086](#rsv-0086) | média | Corrigida — aguardando reverificação | Comparação de unidades recusa pares corretos (A6 e A7) | A6, A7 | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| [RSV-0087](#rsv-0087) | média | Corrigida — aguardando reverificação | Observatório conta falha esperada como teste que passou | — | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| [RSV-0045](#rsv-0045) | baixa | Corrigida — aguardando reverificação | Título “Diagnóstico provável” acima do índice | ACH-27 | Reverificação humana da tela. Registrar a nota de versão em src/ui/novidades.ts quando houver o número do APK. |
| [RSV-0073](#rsv-0073) | baixa | Corrigida — aguardando reverificação | Prefixo RSV registrado no BCCT-04, mas fora dos prefixos reservados do validador | — | Reverificação independente. |
| [RSV-0081](#rsv-0081) | baixa | Corrigida — aguardando reverificação | Wilson (1927), fonte primária do intervalo, ainda não aberta | — | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| [RSV-0084](#rsv-0084) | baixa | Corrigida — aguardando reverificação | Arquivo de contrato chamado só “-v1.yaml” é aceito (A2) | A2 | Reverificação humana ou procedimento independente aprovado pelo Júlio. |

## Limitações aceitas ou documentadas (3)

| ID | Prioridade | Estado | Título | IDs históricos | Próxima ação |
|---|---|---|---|---|---|
| [RSV-0070](#rsv-0070) | média | Limitação aceita/documentada | Forma não é conteúdo: esquema e compilador não verificam a ciência | — | Manter. |
| [RSV-0038](#rsv-0038) | baixa | Limitação aceita/documentada | Histórico com métricas ausentes deve ficar como “não medido” | — | Manter. |
| [RSV-0071](#rsv-0071) | baixa | Limitação aceita/documentada | BCCT fora do bundle do app (consumo mobile futuro) | — | Nenhuma até a aprovação das etapas de consumo. |

## Histórico resolvido (corrigidas e reverificadas) (0)

Nenhum cartão.

## Agrupados em outro cartão (0)

Nenhum cartão.

## IDs que só existem na conversa ou nos pacotes (7 cartões)

- RSV-0002: ACH-J02: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0003: ACH-J03: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0004: ACH-J04: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0005: ACH-J05: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0006: ACH-J06: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0032: OBS-L01: só na conversa ou nos pacotes de entrega, não no repositório
- RSV-0039: M02, M10: só na conversa ou nos pacotes de entrega, não no repositório

## Cartões

### RSV-0001

**ACH-J01 · Validação declarada sem evidência correspondente**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J01 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Uma declaração de validação pode ter sido aceita sem evidência correspondente, independente e suficiente. |
| Impacto | Validação declarada sem caso executado ou revisado infla o eixo VC e pode sustentar autorização indevida. |
| Condições de ocorrência | Entrada com nível de validação acima do que os casos CV executados e revisados demonstram. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); codigo: tools/bcct/compilador.ts (indício de mecanismo relacionado (não é reverificação): códigos do compilador 'vc-sem-evidencia' e 'vc2-sem-evidencia-independente' (tools/bcct/compilador.ts)) |
| Critério de encerramento | Exigir coerência entre o nível declarado e o caso executado/revisado; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0002

**ACH-J02 · Promoção a E2 sem os requisitos documentais**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J02 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | revisão/governança |
| Prioridade | média (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Conteúdo pode ter sido promovido a E2 sem os requisitos documentais correspondentes. |
| Impacto | Maturidade documental (eixo E) inflada; maturidade documental não é conhecimento validado. |
| Condições de ocorrência | Entrada marcada E2 sem os campos exigidos pelo BCCT-06 para esse nível. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); documento: bcct/esquemas/comum.schema.json (indício (não é reverificação): campos condicionais por nível nos esquemas (bcct/esquemas/comum.schema.json); exemplo: espécie obrigatória em E2 e E3 na GRZ (KP-02)) |
| Critério de encerramento | Recusar promoção a E2 sem os requisitos; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0003

**ACH-J03 · CAU em E3 sem fundamentação**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J03 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | ciência |
| Prioridade | alta (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Relação causal (CAU) pode chegar a E3 sem fundamentação, fontes, evidências, limites e condições de causalidade. |
| Impacto | Causalidade apresentada como estabelecida sem base, com risco para regras de diagnóstico que a usem. |
| Condições de ocorrência | CAU em E3 sem evidências a favor e contra, mecanismo, condições de validade ou limites. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); codigo: tools/bcct/compilador.ts (indício de mecanismo relacionado (não é reverificação): aviso 'cau-sem-evidencia-contra' do compilador; as CAU reais estão em E1 (bcct/causais/)) |
| Critério de encerramento | Conferir fundamentação, fontes, evidências, limites e condições; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0004

**ACH-J04 · Autorização prematura de conhecimento em E0**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J04 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | revisão/governança |
| Prioridade | alta (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Conhecimento ainda em E0 pode receber autorização de uso incompatível com a classe e os requisitos de uso. |
| Impacto | Conhecimento sem conteúdo documentado orientaria decisão operacional. |
| Condições de ocorrência | Entrada E0 com autorização A1 ou superior, ou dependência transitiva não autorizada. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); codigo: tools/bcct/compilador.ts (indício de mecanismo relacionado (não é reverificação): códigos 'x1-sem-e3', 'uso-sem-autorizacao', 'autorizacao-dependencia' e 'execucao-sem-autorizacao' do compilador (K-AUD-06)) |
| Critério de encerramento | Impedir a autorização incompatível; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0005

**ACH-J05 · Experiência de campo sem método de confirmação**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J05 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | dados e fontes |
| Prioridade | média (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Relato de experiência (EXP) pode ser tratado como evidência confirmada sem método e rastreabilidade. |
| Impacto | Relato anedótico entra como evidência de causa. |
| Condições de ocorrência | EXP com causa confirmada sem descrição de como a confirmação foi feita. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); documento: bcct/esquemas/exp.schema.json (indício (não é reverificação): no esquema bcct/esquemas/exp.schema.json, 'causa_confirmada' é obrigatório e 'confirmacao' (como a causa foi confirmada) não está em required: observação de leitura, não reverificação) |
| Critério de encerramento | Exigir método de confirmação e rastreabilidade; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0006

**ACH-J06 · Versões repetidas no histórico das entradas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J06 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O histórico de uma entrada pode aceitar versões duplicadas ou incoerentes. |
| Impacto | Rastreabilidade das mudanças comprometida; revisão pode apontar versão ambígua. |
| Condições de ocorrência | Duas linhas de histórico com a mesma versão, ou versão fora de ordem. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); codigo: tools/bcct/compilador.ts (indício de mecanismo relacionado (não é reverificação): códigos 'historico-versao' e 'revisao-versao-inexistente' do validador e do compilador) |
| Critério de encerramento | Testar duplicidade e coerência das versões; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0007

**ACH-J07 · Caminhos fora das raízes autorizadas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-J07 |
| Origem | Auditoria externa da etapa J (ChatGPT), recuperada da conversa; consolidação curta, não a reprodução das sondas originais · a confirmar · etapa J · procedência: conversa recuperada |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Referências a caminhos fora das raízes autorizadas podem passar, inclusive por normalização e travessia de diretórios. |
| Impacto | Execução ou leitura de arquivo fora do repositório pelo compilador. |
| Condições de ocorrência | Caminho com '..', caminho absoluto ou link simbólico que sai da raiz. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §2; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (os sete IDs não estavam no repositório até a etapa L); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §0, item 3 (a auditoria final da K+ não encontrou os IDs); codigo: tools/bcct/compilador.ts (indício de mecanismo relacionado (não é reverificação): códigos 'oraculo-caminho-invalido' e 'executor-fora-do-repositorio' do compilador) |
| Critério de encerramento | Testar normalização e travessia; repetir o cenário original e registrar o resultado. Não atribuir solução sem repetir os cenários originais. |
| Próxima ação | Obter as sondas originais da auditoria da J e reexecutá-las contra o compilador atual (depende de autorização). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (envio das sondas originais e autorização); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0008

**K-AUD-01 · Aprovação sem comparação efetiva**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-01 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Um caso CV podia ser dado como aprovado sem comparação real entre o resultado e o oráculo. |
| Impacto | Aprovação declarada no lugar de comparação executada. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-01); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-01'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-01) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0009

**K-AUD-02 · Identificadores e rótulos ambíguos ou duplicados**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-02 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Casos e verificações podiam ter rótulos duplicados ou ambíguos. |
| Impacto | Referências cruzadas podiam apontar para o caso errado. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-02); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-02'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-02) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0010

**K-AUD-03 · Confusão entre VC1, VC2 e VC3**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-03 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Os níveis de validação científica eram atribuídos sem os critérios do BCCT-10 §1.3; comparação entre modelos podia subir a VC. |
| Impacto | Validação inflada por comparação matemática ou computacional. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-03); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-03'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-03) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Classe e independência das comparações continuam declaradas pelo autor → RSV-0029 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0011

**K-AUD-04 · Exceção tratada como recusa correta**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-04 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Uma exceção qualquer do executor era contada como recusa correta fora do domínio. |
| Impacto | Falha de implementação passava por comportamento esperado. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-04); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-04'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. Acompanhamento: conferir também a recusa indevida dentro do domínio físico declarado. Não declarado como erro atual (a confirmar). |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-04) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Acompanhamento: conferir também a recusa indevida dentro do domínio físico declarado. Não declarado como erro atual (a confirmar). |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0012

**K-AUD-05 · Evidência de verificação insuficiente**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-05 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | software/compilador |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A evidência de verificação não era estruturada; título de teste com ID não prova execução. |
| Impacto | Verificação declarada sem execução comprovada. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-05); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-05'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-05) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Identidade da função executada → RSV-0018; Posição da função pelo V8 → RSV-0022; Fecho de importações → RSV-0023 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0013

**K-AUD-06 · Autorização e dependências**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-06 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | revisão/governança |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Autorização de uso não considerava as dependências diretas e transitivas. |
| Impacto | Entrada autorizada podia depender de conhecimento não autorizado. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-06); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-06'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-06) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0014

**K-AUD-07 · Revisão sem identificação documental adequada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-07 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | revisão/governança |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O registro de revisão não identificava o revisor de forma estruturada; IA podia figurar como revisor. |
| Impacto | Revisão simulada ou não rastreável. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-07); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-07'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-07) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Identificação documental sem autenticação criptográfica; revisão humana real ainda inexistente → RSV-0066 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0015

**K-AUD-08 · Tolerâncias sem tipagem adequada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-08 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | metrologia |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Tolerâncias não distinguiam erro computacional, erro de modelo e incerteza experimental. |
| Impacto | Comparações aprovadas com tolerância de natureza errada. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-08); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-08'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-08) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Orçamento de incerteza combinada continua pendente → RSV-0048 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0016

**K-AUD-09 · Escopo e domínio da validação**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-09, KP-03, AF-06, AF-07, AF-09 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A validação não declarava escopo; pontos isolados podiam sugerir validação abrangente. |
| Impacto | Validação de um ponto lida como validação de faixa. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-09); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-09'); commit: be76973 (etapa K+); teste: tests/bcct/complementacao.test.ts (describe 'K-AUD-09 · domínios'); teste: tests/bcct/correcoes-l.test.ts (AF-06, AF-07, AF-09) |
| Correção | commits be76973, 1530c7c, dc8cc5e, PR #95; testes: tests/bcct/adversariais.test.ts, tests/bcct/complementacao.test.ts, tests/bcct/correcoes-l.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. Correção em etapas: parcial na K+ (be76973), domínios estruturados na complementação (1530c7c) e AF-06/AF-07/AF-09 na L (dc8cc5e). |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-09) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Geometria da cobertura não prova validade física contínua → RSV-0033 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-13: Domínios estruturados (commit 1530c7c). [Corrigida — aguardando reverificação] · 2026-12-17: AF-06, AF-07 e AF-09 (commit dc8cc5e). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0017

**K-AUD-10 · Confusão entre modelo científico e implementação (MOD-0001 × TER-002)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-10, MOD-0001, TER-002 |
| Origem | Auditoria externa da etapa K; consolidação K+ · 2026-12-10 · etapa K · procedência: repositório e conversa |
| Categoria | ciência |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O registro associava o MOD-0001 (Clausius-Clapeyron) à implementação TER-002 como se fossem a mesma coisa. |
| Impacto | O erro do modelo seria atribuído ao método tabular do app, e vice-versa. |
| Condições de ocorrência | Registro e compilador anteriores à K+ (commit 5ab7803). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.3 (resultado por achado: K-AUD-10); teste: tests/bcct/adversariais.test.ts (describe 'K-AUD-10'); commit: be76973 (etapa K+) |
| Correção | commits be76973, PR #95; testes: tests/bcct/adversariais.test.ts; Testes que reproduziam o defeito falhavam antes da correção e passam depois (BCCT-14 §4.3); continuam passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada dos cenários originais por revisor humano ou procedimento independente aprovado pelo Júlio; o teste de regressão continua na suíte. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/adversariais.test.ts (describe K-AUD-10) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Entrada própria do método de interpolação e erro por fluido e faixa → RSV-0055 |
| Histórico | 2026-12-10: Corrigido na etapa K+ (commit be76973), com teste adversarial que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0018

**KP-01 · Função declarada versus função executada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | KP-01, AF-01, AF-02, K-AUD-05 |
| Origem | Pedido de complementação final da K+ (fragilidades KP) · 2026-12-13 · etapa K+ · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O registro de executores declarava a função do app usada num caso, mas nada conferia que era essa a função executada. |
| Impacto | Caso CV aprovado contra uma função diferente da que o app usa. |
| Condições de ocorrência | Compilador anterior à complementação final da K+ (commit be76973). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.3 (KP-01); teste: tests/bcct/complementacao.test.ts (describe 'KP-01'); teste: tests/bcct/correcoes-l.test.ts (AF-01, AF-02); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §1 (veredito da auditoria final da K+ (autoverificação por IA, não independente)) |
| Correção | commits 1530c7c, dc8cc5e, PR #95; testes: tests/bcct/complementacao.test.ts, tests/bcct/correcoes-l.test.ts; Corrigido progressivamente: complementação final da K+ (1530c7c) e correções AF da etapa L (dc8cc5e). Testes passam na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio; resíduos acompanhados nos cartões vinculados. |
| Próxima ação | Aguardar reverificação; acompanhar os resíduos. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/complementacao.test.ts (describe KP-01) e correcoes-l passam na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Procedência depende do inspetor do V8; não é autenticação criptográfica → RSV-0022; Fecho de importações sem node_modules → RSV-0023 |
| Histórico | 2026-12-13: Corrigido na complementação final da K+ (commit 1530c7c). [Corrigida — aguardando reverificação] · 2026-12-17: A auditoria final da K+ (por IA) apontou resíduos (AF-01, AF-02), corrigidos na etapa L (commit dc8cc5e). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0019

**KP-02 · Grandezas diferentes com a mesma dimensão**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | KP-02, AF-03, AF-04, AF-05 |
| Origem | Pedido de complementação final da K+ (fragilidades KP) · 2026-12-13 · etapa K+ · procedência: repositório |
| Categoria | metrologia |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Grandezas de espécies diferentes e mesma dimensão (pressão e densidade de energia, por exemplo) podiam ser trocadas. |
| Impacto | Relações e escopos herdados entre grandezas fisicamente distintas. |
| Condições de ocorrência | Compilador anterior à complementação final da K+ (commit be76973). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.3 (KP-02); teste: tests/bcct/complementacao.test.ts (describe 'KP-02'); teste: tests/bcct/correcoes-l.test.ts (AF-03, AF-04, AF-05); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §1 (veredito da auditoria final da K+ (autoverificação por IA, não independente)) |
| Correção | commits 1530c7c, dc8cc5e, PR #95; testes: tests/bcct/complementacao.test.ts, tests/bcct/correcoes-l.test.ts; Corrigido progressivamente: complementação final da K+ (1530c7c) e correções AF da etapa L (dc8cc5e). Testes passam na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio; resíduos acompanhados nos cartões vinculados. |
| Próxima ação | Aguardar reverificação; acompanhar os resíduos. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/complementacao.test.ts (describe KP-02) e correcoes-l passam na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Vocabulário de espécies precisa de manutenção para espécies novas → RSV-0024 |
| Histórico | 2026-12-13: Corrigido na complementação final da K+ (commit 1530c7c). [Corrigida — aguardando reverificação] · 2026-12-17: A auditoria final da K+ (por IA) apontou resíduos (AF-03, AF-04, AF-05), corrigidos na etapa L (commit dc8cc5e). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0020

**KP-03 · Pontos isolados versus intervalo contínuo**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | KP-03, AF-06, K-AUD-09 |
| Origem | Pedido de complementação final da K+ (fragilidades KP) · 2026-12-13 · etapa K+ · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Pontos isolados podiam ser lidos como validação de um intervalo contínuo. |
| Impacto | Cobertura de validação inflada. |
| Condições de ocorrência | Compilador anterior à complementação final da K+ (commit be76973). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.3 (KP-03); teste: tests/bcct/complementacao.test.ts (describe 'KP-03'); teste: tests/bcct/correcoes-l.test.ts (AF-06); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §1 (veredito da auditoria final da K+ (autoverificação por IA, não independente)) |
| Correção | commits 1530c7c, dc8cc5e, PR #95; testes: tests/bcct/complementacao.test.ts, tests/bcct/correcoes-l.test.ts; Corrigido progressivamente: complementação final da K+ (1530c7c) e correções AF da etapa L (dc8cc5e). Testes passam na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio; resíduos acompanhados nos cartões vinculados. |
| Próxima ação | Aguardar reverificação; acompanhar os resíduos. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/complementacao.test.ts (describe KP-03) e correcoes-l passam na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Validação física entre os pontos não está demonstrada → RSV-0033 |
| Histórico | 2026-12-13: Corrigido na complementação final da K+ (commit 1530c7c). [Corrigida — aguardando reverificação] · 2026-12-17: A auditoria final da K+ (por IA) apontou resíduos (AF-06), corrigidos na etapa L (commit dc8cc5e). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0021

**Harmonização BCCT-10 × BCCT-12 sobre níveis de validação**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-03, AF-08 |
| Origem | Divergência registrada na K+ (BCCT-14 §4.10, item 2) e decidida pelo Júlio · 2026-12-13 · etapa K+ · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O BCCT-10 §1.3 admitia VC2 por outra formulação; o BCCT-12 §7.9, regra 3, só deixava a VC subir com experimento ou campo. |
| Impacto | Comparação matemática, computacional ou cruzada podia ser lida como validação empírica. |
| Condições de ocorrência | Documentos anteriores à complementação final da K+. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.3 (Harmonização · níveis de validação); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.10 (divergência resolvida); teste: tests/bcct/complementacao.test.ts (describe 'Harmonização') |
| Correção | commits 1530c7c, PR #95; testes: tests/bcct/complementacao.test.ts; Classes de comparação implementadas; só evidência empírica adequada sobe a VC. Testes passam na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada; histórico da decisão preservado nos documentos. |
| Próxima ação | Aguardar reverificação. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/complementacao.test.ts (Harmonização) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Classe e independência da comparação continuam declaradas pelo autor → RSV-0029 |
| Histórico | 2026-12-13: Decisão do Júlio aplicada na complementação final da K+ (commit 1530c7c). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0022

**AF-01 · Identidade da função executada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-01, KP-01, K-AUD-05 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A procedência era o par (arquivo, nome): um método homônimo ou uma função renomeada recebia a declaração. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-01); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-01); teste: tests/bcct/correcoes-l.test.ts (describe com AF-01) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; A posição de declaração é conferida pelo V8. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-01) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Mecanismo documental dependente do inspetor do V8; não autentica criptograficamente a identidade |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0023

**AF-02 · Hash das dependências**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-02, KP-01, K-AUD-05 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O hash cobria só o arquivo da função; mudar uma dependência não mudava a evidência. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-02); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-02); teste: tests/bcct/correcoes-l.test.ts (describe com AF-02) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; A evidência guarda o fecho de importações locais. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-02) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | O fecho não inclui pacotes de node_modules e inclui import type; avaliar manifesto/lockfile e procedência transitiva quando pertinente |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0024

**AF-03 · Sinônimos escapavam das regras de espécie**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-03, KP-02 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Vocabulário de espécie aberto: “torque” com joule era aceito. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-03); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-03); teste: tests/bcct/correcoes-l.test.ts (describe com AF-03) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Vocabulário controlado com sinônimos. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-03) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Espécies novas exigem manutenção do vocabulário |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0025

**AF-04 · Relação e_um entre espécies incompatíveis**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-04, KP-02 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Pressão e_um densidade volumétrica de energia era aceito, e o escopo herdava a GRZ. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-04); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-04); teste: tests/bcct/correcoes-l.test.ts (describe com AF-04) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Erro e_um-especie-incompativel; herança bloqueada. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-04) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0026

**AF-05 · Relação e_um entre dimensões incompatíveis**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-05, KP-02 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | metrologia |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Pressão e_um frequência era aceito. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-05); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-05); teste: tests/bcct/correcoes-l.test.ts (describe com AF-05) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Erro e_um-dimensao-incompativel; herança bloqueada. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-05) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0027

**AF-06 · Espaçamento excessivo simulava validação abrangente**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-06, KP-03, K-AUD-09 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Dois pontos nos extremos com espaçamento máximo de 1000 K davam VC1 “abrangente”, sem erro. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-06); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-06); teste: tests/bcct/correcoes-l.test.ts (describe com AF-06) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Recusa de espaçamento maior ou igual à menor largura do domínio, aviso de célula ampla e R1 para interpolação. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-06) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Espaçamento logo abaixo do limite geométrico ainda pode passar; R1 é autorrevisão, não revisão científica independente → RSV-0033 |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0028

**AF-07 · Estado compilado contradizia a abrangência declarada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-07, K-AUD-09 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O aviso dizia “vale o declarado” e o estado mostrava “abrangente”. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-07); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-07); teste: tests/bcct/correcoes-l.test.ts (describe com AF-07) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Abrangência declarada e demonstrada separadas no estado e no relatório. O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-07) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0029

**AF-08 · Classe e independência das comparações declarativas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-08, K-AUD-03 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O compilador não comprova a origem do oráculo nem a independência experimental: classe de comparação e independência são declaradas pelo autor. |
| Impacto | Validação declarada sem conferência de independência |
| Condições de ocorrência | Toda comparação CV no registro. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-08); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-08); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (limitação) |
| Critério de encerramento | Fonte auditável e primária, revisão humana real e classificação conservadora registradas. |
| Próxima ação | Depende de revisor humano (R2). |
| Etapa prevista | Programa A (revisão humana R2) |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | aviso 'vc-nao-confirmada' do compilador continua ativo |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-17: Registrado na etapa L como limitação, sem correção no compilador (BCCT-14 §6.2). [Aberta] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0030

**AF-09 · Limites de grade e escala computacional**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-09, K-AUD-09, KF-10 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Grade 400 × 400 ficava “não calculada”: contavam-se cerca de (2n − 1)^k células. |
| Impacto | Evidência de verificação ou cobertura inflada pelo defeito. |
| Condições de ocorrência | Compilador do commit 1530c7c. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-09); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-09); teste: tests/bcct/correcoes-l.test.ts (describe com AF-09) |
| Correção | commits dc8cc5e, PR #95; testes: tests/bcct/correcoes-l.test.ts; Enumeração a partir dos pontos testados (custo pontos × (2^k − 1)). O teste falhava contra o compilador de 1530c7c e passa depois (BCCT-14 §6.2); continua passando na suíte de 2026-12-23. |
| Critério de encerramento | Reverificação registrada por revisor humano ou procedimento independente aprovado pelo Júlio. |
| Próxima ação | Aguardar reverificação; manter o teste de regressão. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/correcoes-l.test.ts (AF-09) passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Manter testes de desempenho e limites dimensionais sem extrapolar garantias |
| Histórico | 2026-12-17: Corrigido na etapa L (commit dc8cc5e), com teste que falhava antes. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0031

**AF-10 · Dado possivelmente participante do ajuste**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AF-10, CV-0004 |
| Origem | Auditoria final da K+ (autoverificação por IA, pacote BCCT-AUDITORIA-FINAL-K-PLUS.zip) · 2026-12-17 · etapa K+ final · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | “Participou do ajuste” é inferido da legenda da Fig. 1 de Saul e Wagner; falta conferir na referência 30 se Guildner et al. participou do ajuste. |
| Impacto | Se o dado participou do ajuste, a VC1 da PRP-0001 não é independente. |
| Condições de ocorrência | CV-0004 (ponto triplo, Guildner, Johnson e Jones). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (AF-10); pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md (AF-10); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (limitação) |
| Critério de encerramento | Referência 30 de Saul e Wagner conferida e a participação no ajuste registrada; até lá, classificação conservadora (dependente). |
| Próxima ação | Consultar a ref. 30 de Saul e Wagner (pesquisa: depende de autorização). |
| Etapa prevista | Programa A (consulta à fonte) |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | não se aplica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-17: Registrado na etapa L como limitação, sem correção no compilador (BCCT-14 §6.2). [Aberta] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0032

**OBS-L01 · Contagem histórica do I-21 agrupa e duplica entradas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | OBS-L01, I-21 |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | alta (documento de ressalvas) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A diferença J → K mostra “27 criadas”: 25 IDs, “+15 fonte” contado como um item e “+1 opo” além do OPO-0001 já listado (40 registros reais). De K+ final → L mostra “1 criada” para 58 nós de taxonomia. |
| Impacto | Indicador de evolução não confiável; cartões, gráficos e painel herdam a contagem. |
| Condições de ocorrência | Instantâneos com tipos agrupados (fontes, taxonomia, oportunidades). |
| Evidências | documento: docs/bcct/observatorio/diferencas.md (linhas “Entradas criadas (27)” e “Entradas criadas (1): +58 tx.”, conferidas em 2026-12-23); documento: docs/bcct/observatorio/resumo.md (linha do I-21); codigo: tools/bcct/observatorio.ts (cálculo das diferenças) |
| Critério de encerramento | Contagem por IDs reais ou por quantidades por classe, sem duplicação; entradas científicas, fontes, taxonomia e oportunidades separadas; instantâneos preservados; cartões, gráficos e painel corrigidos; testes de J→K e final→L. |
| Próxima ação | Correção depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | inconsistência reproduzida pela leitura dos relatórios gerados |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0033

**OBS-L02 · Pontos e espaçamento não demonstram validade contínua**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | OBS-L02, AF-06, KP-03, K-AUD-09 |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | metodologia de validação |
| Prioridade | alta (documento de ressalvas) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A geometria da cobertura é necessária, não suficiente: R1 e espaçamento declarado não confirmam a física entre os pontos. |
| Impacto | Cobertura regional ou abrangente poderia ser promovida só pela geometria. |
| Condições de ocorrência | Caso CV com interpolação declarada (nenhum caso real usa hoje). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (R1 é portão fraco; espaçamento no limite); codigo: tools/bcct/dominios.ts (cobertura geométrica); documento: bcct/propriedades/PRP-0001-saturacao-da-agua-iapws-sr1-86.yaml (VC1 só no ponto do CV-0004) |
| Critério de encerramento | Justificativa científica e numérica vinculada ao domínio: densidade de amostragem, erro de interpolação, regiões críticas e transições, testes independentes entre nós e limites da análise. Cobertura empírica nunca promovida só pela geometria. |
| Próxima ação | Pesquisa e correção dependem de autorização. |
| Etapa prevista | Etapa R ou Programa A, a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | RSV-0029 |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0034

**Situação de PQ, PB, LAC e ACH não estruturada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | documentação |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Os documentos não têm campo de situação para PQ, PB, LAC e ACH; “respondida” e “concluída” não são computáveis. |
| Impacto | Citar uma pesquisa pode ser lido como concluí-la. |
| Condições de ocorrência | BCCT-01, 03, 07 e 11. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (Situação de PQ, PB, LAC e ACH) |
| Critério de encerramento | Estado explícito e rastreável em cada PQ, PB, LAC e ACH, lido pelo Observatório. |
| Próxima ação | Depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0035

**Escala C3/C2 divergente entre documento e registro**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | C3 por “documento equivalente” fora do registro não é computável pelo Observatório. |
| Impacto | Maturidade de cobertura pode ficar inflada ou subcontada. |
| Condições de ocorrência | Disciplinas com documento equivalente fora de bcct/. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (Escala C); documento: docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md (escala C) |
| Critério de encerramento | Evidência, fonte e divergência registradas sem inflar maturidade. |
| Próxima ação | Depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0036

**I-04 · Âncoras e cobertura: o valor é limite superior**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | I-04 |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Uma entrada numa disciplina não demonstra que todas as suas âncoras foram pesquisadas. |
| Impacto | Cobertura de âncoras superestimada. |
| Condições de ocorrência | Nós com uma entrada e várias âncoras. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (Âncoras (I-04)); documento: docs/bcct/observatorio/resumo.md (I-04) |
| Critério de encerramento | Rótulo de limite superior no indicador e âncoras vinculadas a evidência individual. |
| Próxima ação | Depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0037

**Tempo de execução medido em contêiner não descreve evolução nem o celular**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Medidas isoladas, concorrência e ambiente variável não comprovam evolução de desempenho nem comportamento no celular. |
| Impacto | Tempo do vitest lido como desempenho do app. |
| Condições de ocorrência | Medição de npm test em contêiner (medicao-testes.json). |
| Evidências | documento: docs/bcct/observatorio/medicao-testes.json (campo procedencia); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §2.7 (item 8) |
| Critério de encerramento | Benchmark comparável, quando necessário, com procedimento e ambiente fixos. |
| Próxima ação | Nenhuma até haver necessidade. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0038

**Histórico com métricas ausentes deve ficar como “não medido”**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Limitação aceita/documentada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Métricas que não existiam numa etapa (a J não tinha compilador) não podem virar zero. |
| Impacto | Zero falso distorce a evolução. |
| Condições de ocorrência | Instantâneo da J. |
| Evidências | documento: docs/bcct/observatorio/historico.json (instantâneo J: compilador false, erros/avisos/casos null, com procedência; conferido em 2026-12-23) |
| Critério de encerramento | Regra permanente: manter null e a procedência; o cartão fica como guarda. |
| Próxima ação | Manter. |
| Etapa prevista | permanente |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | historico.json mantém null para a J (conferido) |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Limitação aceita/documentada] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Limitação aceita/documentada] |
| Atualizado | 2026-12-23 |

### RSV-0039

**Classificação de testes positivos, negativos e adversariais é aproximada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | M02, M10 |
| Origem | Auditoria externa da etapa L (ChatGPT), recuperada no documento de ressalvas · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A classificação dos testes por título ou palavra-chave é aproximada; as mutações M02 e M10 foram detectadas por um único teste cada na auditoria final da K+. |
| Impacto | Cobertura de regras superestimada; regra com um só teste é frágil. |
| Condições de ocorrência | Medição de testes do Observatório; regras com pouca redundância. |
| Evidências | pacote: BCCT-AUDITORIA-FINAL-K-PLUS.zip: 01-RELATORIO-DA-AUDITORIA.md §3 e §8 (M02 (limite do bloco de marcador) e M10 (regiões excluídas): 1 teste cada); codigo: tools/bcct/gerar.mjs (adversariais por lista de arquivos) |
| Critério de encerramento | Metadados explícitos de classificação e cobertura ampliada das regras com um só teste; situação atual de M02 e M10 reverificada. |
| Próxima ação | Reverificar M02 e M10 no compilador atual (a confirmar). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0040

**AL-03 / ACH-27 · Índice heurístico apresentado como porcentagem**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-27, AL-03, DIA-008, DIA-011, IA-003 |
| Origem | Alerta AL-03 do Observatório (etapa L), registrado como ACH-27 pelo Júlio · 2026-12-23 · etapa L · procedência: repositório |
| Categoria | interface |
| Prioridade | alta (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | App |
| Descrição | A pontuação heurística aparecia como porcentagem na tela do diagnóstico, na folha Contestar e no contexto da IA; o domínio real é [−1, +1]. |
| Impacto | Índice não calibrado lido como probabilidade, taxa de acerto ou confiança; índice negativo virava “−56%” com barra vazia. |
| Condições de ocorrência | Código do app até 64f27f2. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.10; documento: docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md (ACH-27); codigo: src/core/indiceHeuristico.ts; teste: tests/indice-heuristico.test.ts; pacote: BCCT-ACH-27.zip: 1-leia-primeiro/telas/ (fotos antes e depois); pacote: BCCT-ETAPA-L.zip: 6-evidencias/ach-27/ (testes e varredura antes e depois) |
| Correção | commits 825387d, PR #95; testes: tests/indice-heuristico.test.ts, tests/bcct/observatorio.test.ts; 5 testes de tela e IA falhavam no código antigo e passam no novo; varredura nova: 5 ocorrências em 64f27f2, 0 depois; impressão digital do motor igual (221.078 hipóteses e 1.566 contestações). |
| Critério de encerramento | Reverificação registrada por revisão humana da tela; a correção de apresentação não encerra a calibração (cartão do ACH-17). |
| Próxima ação | Aguardar aprovação do Júlio e reverificação humana. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio |
| Dependências | — |
| Verificação computacional | tests/indice-heuristico.test.ts passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Conferência externa (não conta como reverificação) | Auditoria por IA (ChatGPT) do pacote ACH-27: integridade, patches, telas e testes isolados. Não conta como reverificação (IA não valida). |
| Limitações residuais | Calibração não feita → RSV-0046; Varredura textual → RSV-0043; Renderização fora do npm test → RSV-0044; Título “Diagnóstico provável” (trocado em 2026-12-23, à espera de reverificação) → RSV-0045 |
| Histórico | 2026-12-23: Registrado como ACH-27 (commit 64f27f2). [Aberta] · 2026-12-23: Correção aprovada pelo Júlio e feita (commit 825387d, PR #95). [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] · 2026-12-23: O título citado nas limitações residuais foi trocado (RSV-0045). O estado deste cartão não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0041

**ACH-27 · Exceções do AL-03 valiam para o arquivo inteiro**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-27, AL-03 |
| Origem | Requisito 5 da aprovação do ACH-27 pelo Júlio · 2026-12-23 · etapa ACH-27 · procedência: repositório |
| Categoria | observatório |
| Prioridade | média (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | App |
| Descrição | LEGADO_PONTUACAO_PERCENTUAL dispensava arquivos inteiros: uma ocorrência nova num desses arquivos passava por legado. |
| Impacto | Regressão da apresentação poderia entrar sem alerta. |
| Condições de ocorrência | Varredura do AL-03 até 64f27f2. |
| Evidências | codigo: tools/bcct/observatorio.ts (EXCECOES_PONTUACAO_PERCENTUAL e classificarPontuacao); teste: tests/bcct/observatorio.test.ts (exceção vale por linha exata); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.10 |
| Correção | commits 825387d, PR #95; testes: tests/bcct/observatorio.test.ts; Lista vazia; correspondência por arquivo e trecho; outro trecho no mesmo arquivo não é dispensado. |
| Critério de encerramento | Reverificação registrada. |
| Próxima ação | Aguardar reverificação. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | tests/bcct/observatorio.test.ts passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Conferência externa (não conta como reverificação) | Teste isolado da auditoria por IA (ChatGPT) confirmou que outro trecho não é dispensado. Não conta como reverificação. |
| Limitações residuais | Duas linhas idênticas no mesmo arquivo seriam ambas dispensadas por uma exceção futura → RSV-0042 |
| Histórico | 2026-12-23: Corrigido no commit 825387d. [Corrigida — aguardando reverificação] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Corrigida — aguardando reverificação] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0042

**Exceção futura dispensaria todas as linhas idênticas do mesmo arquivo**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-27, AL-03 |
| Origem | Auditoria externa (ChatGPT) do pacote ACH-27 · 2026-12-23 · etapa ACH-27 · procedência: repositório e conversa |
| Categoria | observatório |
| Prioridade | média (documento de ressalvas) |
| Estado | Aberta |
| Programa | App |
| Descrição | classificarPontuacao compara arquivo e trecho: se uma exceção for criada, duas linhas textualmente idênticas no mesmo arquivo ficam ambas isentas. A lista atual é vazia. |
| Impacto | Melhoria de robustez; não bloqueia a etapa R. |
| Condições de ocorrência | Só com exceção aprovada e linha repetida. |
| Evidências | codigo: tools/bcct/observatorio.ts (classificarPontuacao usa excecoes.some(arquivo e trecho iguais); conferido por leitura em 2026-12-23); conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §6 |
| Critério de encerramento | Multiplicidade aprovada limitada, ou identidade contextual da ocorrência; teste adversarial de duplicação. |
| Próxima ação | Correção depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | comportamento confirmado por leitura do código; teste adversarial ainda não existe |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0043

**Varredura do AL-03 é só textual**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AL-03 |
| Origem | Limitação documentada na etapa L e no ACH-27 · 2026-12-17 · etapa L · procedência: repositório |
| Categoria | observatório |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | App |
| Descrição | Aliases, construção indireta ou outros padrões podem apresentar o índice como probabilidade sem casar com os três padrões textuais. |
| Impacto | Regressão de apresentação pode escapar do alerta. |
| Condições de ocorrência | Texto montado por funções, variáveis com outros nomes, traduções. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.7 (Varredura do AL-03); codigo: tools/bcct/observatorio.ts (REGRAS_PONTUACAO) |
| Critério de encerramento | Testes semânticos ou de integração e conferência humana, sem bloquear porcentagens legítimas (corrente da placa, CSS). |
| Próxima ação | Depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0044

**Renderização real das telas fora do npm test**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-27 |
| Origem | Limitação documentada no ACH-27 · 2026-12-23 · etapa ACH-27 · procedência: repositório |
| Categoria | interface |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | App |
| Descrição | A interface é conferida por funções de apresentação e leitura do fonte; a renderização no Chromium foi feita à parte e não roda na suíte. |
| Impacto | Regressão visual (por exemplo, o sentido da barra negativa) não seria pega pela suíte. |
| Condições de ocorrência | Mudanças de CSS ou de componente. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.10 (Limitações); pacote: BCCT-ETAPA-L.zip: 6-evidencias/ach-27/telas/foto.cjs |
| Critério de encerramento | Teste de componente/DOM ou E2E na suíte, com responsividade e barra negativa. |
| Próxima ação | Depende de autorização (nova dependência de teste). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0045

**Título “Diagnóstico provável” acima do índice**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-27 |
| Origem | Observação da correção do ACH-27 e proposta da auditoria externa · 2026-12-23 · etapa ACH-27 · procedência: repositório e conversa |
| Categoria | interface |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | App |
| Descrição | O título do cartão dizia “Diagnóstico provável”; passou a “Hipóteses de diagnóstico”, aprovado pelo Júlio na auditoria externa. |
| Impacto | “Provável” sugere probabilidade ao lado de um índice não calibrado. |
| Condições de ocorrência | Tela de resultado do diagnóstico. |
| Evidências | codigo: src/ui/ResultadoDiagnostico.tsx (título do cartão; dizia “Diagnóstico provável” até o commit 7b10283); teste: tests/titulo-do-diagnostico.test.ts; documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.10 (O que não muda) |
| Correção | commits 6858e60, PR #115; testes: tests/titulo-do-diagnostico.test.ts, tests/indice-heuristico.test.ts; Os 2 testes do título falhavam antes e passam depois; muda uma linha em src/ui; a impressão digital das saídas do motor continua igual. |
| Critério de encerramento | Reverificação registrada por uma pessoa que veja a tela no app. |
| Próxima ação | Reverificação humana da tela. Registrar a nota de versão em src/ui/novidades.ts quando houver o número do APK. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio |
| Dependências | — |
| Verificação computacional | tests/titulo-do-diagnostico.test.ts passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Fora do aprovado e sem mudança: a nota “Resultado provável. A decisão final é do técnico.” no fim da mesma tela, a dica “até três causas prováveis” (src/ui/dicas.ts) e a ajuda (src/ui/faq.ts), o texto “Falha provável:” do histórico de atendimentos e “Análise provável” na tela de equalização.; Sem nota em src/ui/novidades.ts: a versão é o número da montagem do APK, que ainda não existe. A tela não é renderizada nos testes (RSV-0044). |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] · 2026-12-23: Aprovada pelo Júlio na auditoria externa e corrigida (commit 6858e60, PR #115), sem mudar o motor de diagnóstico. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0046

**ACH-17 / PQ-05 · Índices do diagnóstico sem calibração nem dado de acerto**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-17, PQ-05, LAC-02, DIA-008 |
| Origem | Auditoria científica inicial (BCCT-01) e documento de ressalvas · 2026-12-09 · etapa anterior à Fase 1 · procedência: repositório |
| Categoria | diagnóstico |
| Prioridade | alta (documento de ressalvas) |
| Estado | Aberta |
| Programa | App |
| Descrição | Pesos, limiar de 0,4 e ajuste de ±0,3 não foram calibrados em campo; não há dado de acerto. A impressão digital do motor demonstra preservação do comportamento, não acurácia. |
| Impacto | Nenhuma afirmação de desempenho do diagnóstico pode ser feita; o índice não pode ser apresentado como probabilidade. |
| Condições de ocorrência | Todo uso do diagnóstico. |
| Evidências | documento: docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md (ACH-17); documento: docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md (PQ-05); documento: docs/bcct/BCCT-03-MAPA-DE-LACUNAS.md (LAC-02); teste: tests/indice-heuristico.test.ts (impressão digital do motor) |
| Critério de encerramento | Calibração demonstrada (dados rotulados, métricas por falha, falsos alarmes, incerteza, avaliação fora da amostra, revisão humana). |
| Próxima ação | Pesquisa PQ-05; depende de autorização. |
| Etapa prevista | Programa A (PQ-05) |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | RSV-0066 |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0047

**CV-0004 · Natureza da incerteza de referência (±0,010 Pa)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | CV-0004, AF-10, GUILDNER-JOHNSON-JONES-1976 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Falta confirmar no artigo de Guildner, Johnson e Jones se ±0,010 Pa é incerteza padrão ou expandida, o fator de abrangência e a composição isotópica da amostra. |
| Impacto | A tolerância do caso pode estar na natureza errada; independência não pode ser presumida. |
| Condições de ocorrência | CV-0004. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (item 2); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.9 (item 9); documento: bcct/validacao/casos/CV-0004-ponto-triplo-medido.yaml |
| Critério de encerramento | Artigo original consultado e as três informações registradas. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | RSV-0031 |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0048

**Orçamento de incerteza combinada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | PQ-01, PB-001, OPO-0001, LAC-03, K-AUD-08 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | metrologia |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Não há orçamento de incerteza combinada para as comparações de validação nem para as grandezas de campo (SA, SR, DTD, CTOA). |
| Impacto | Comparações e limiares sem incerteza propagada. |
| Condições de ocorrência | Toda comparação CV e todo índice de campo. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.10 (item 6); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.11 (item 5); documento: bcct/oportunidades/OPO-0001-incerteza-de-sa-sr-dtd-ctoa.yaml; documento: docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md (PQ-01) |
| Critério de encerramento | Metodologia GUM aplicada: incertezas dos instrumentos, propagação, correlações e hipóteses registradas. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] · 2026-12-25: A bancada da etapa R ganhou a ferramenta de propagação, pelo GUM e por Monte Carlo (PR 162). O orçamento continua por fazer: faltam as incertezas dos instrumentos, com fonte, e só foram usados dados fictícios. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0049

**PRP-0001 · VC1 pontual, sem revisão R2**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | PRP-0001, CV-0004 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | A única validação empírica do registro é pontual (T = 273,16 K) e está em R0; precisa de revisor humano R2. |
| Impacto | Nenhum conhecimento do registro tem validação empírica confirmada. |
| Condições de ocorrência | PRP-0001. |
| Evidências | documento: bcct/propriedades/PRP-0001-saturacao-da-agua-iapws-sr1-86.yaml (estado E3, VC1, A0, revisão R0; conferido em 2026-12-23); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.3 (KP-03 no registro real) |
| Critério de encerramento | Revisão R2 por humano registrada; nada é dado como concluído antes. |
| Próxima ação | Depende de revisor humano. |
| Etapa prevista | Etapa R / revisão humana |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | RSV-0066, RSV-0031 |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0050

**CAU-0003 a CAU-0005 · Sem busca de evidência contrária**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | CAU-0003, CAU-0004, CAU-0005 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | ciência |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | As três relações causais não têm busca de evidência contrária, de fatores de confusão nem de limites de generalização. |
| Impacto | Causalidade sem contraprova. |
| Condições de ocorrência | CAU-0003, CAU-0004 e CAU-0005 (E1). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (item 8); codigo: tools/bcct/compilador.ts (aviso 'cau-sem-evidencia-contra') |
| Critério de encerramento | Busca registrada nas entradas; o aviso só sai com a busca feita. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0051

**RIN-0001 · Não discrimina não condensáveis de sobrecarga**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | RIN-0001, CAU-0001, CAU-0003 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | diagnóstico |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | A regra não separa não condensáveis de sobrecarga; o teste discriminante proposto (pressão parada e equalizada contra a saturação) é hipótese sem fonte nem caso. |
| Impacto | Procedimento sem validação não pode ser habilitado. |
| Condições de ocorrência | RIN-0001. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (item 5); documento: bcct/regras/diagnostico/RIN-0001-nao-condensaveis.yaml |
| Critério de encerramento | Fonte e teste discriminante independentes; nenhum uso operacional antes. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0052

**Regra de inferência sem caso CV**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AL-05, RIN-0001 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | A RIN não tem caso CV vinculado, e as medições de apoio podem vir do mesmo transdutor. |
| Impacto | Regra sem verificação nem validação explícita. |
| Condições de ocorrência | Alerta AL-05 do Observatório. |
| Evidências | documento: docs/bcct/observatorio/resumo.md (AL-05) |
| Critério de encerramento | Caso CV explícito vinculado e evidências de transdutor revisadas. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0053

**19 itens legados com confiabilidade D ou E usados pelo app**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | AL-01 |
| Origem | Observatório (etapa L) · 2026-12-17 · etapa L · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | O Observatório lista 19 itens do app com confiabilidade D ou E em uso (autorização AL). |
| Impacto | Cálculos e diagnóstico em uso apoiados em informação de baixa confiabilidade. |
| Condições de ocorrência | Alerta AL-01. |
| Evidências | documento: docs/bcct/observatorio/resumo.md (AL-01: 19 itens, contados em 2026-12-23) |
| Critério de encerramento | Inventário revisado, priorizando cálculos e diagnóstico; nenhum aviso mascarado. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0054

**CST-0001 e EQ-0002 · Classe dimensional genérica**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | CST-0001, EQ-0002, GRZ-0004 |
| Origem | Complementação final da K+ · 2026-12-13 · etapa K+ final · procedência: repositório |
| Categoria | metrologia |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Faltam GRZ específicas para constante molar dos gases, entropia molar e capacidade térmica molar. |
| Impacto | Espécie física reduzida à dimensão. |
| Condições de ocorrência | CST-0001, EQ-0002 (GRZ-0004 é classe dimensional). |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.9 (item 8); documento: bcct/grandezas/GRZ-0004-grandeza-molar-por-temperatura.yaml |
| Critério de encerramento | GRZ específicas criadas e usadas. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0055

**TER-002 e TER-003 · Erro de interpolação e extrapolação não medido**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | TER-002, TER-003, MOD-0001, K-AUD-10 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | ciência |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Falta entrada própria do método de interpolação tabular, com erro por fluido, faixa, bolha/orvalho e perto do ponto crítico (onde o TER-003 extrapola até 6 K). Inclui a decisão pendente de autorização do MOD-0001 (A1 ou AL). |
| Impacto | Erro do cálculo P×T do app desconhecido nas regiões críticas. |
| Condições de ocorrência | Todo uso da tabela P×T. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.11 (item 1 (substitui §3.11 itens 7 e 8)); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (itens 7 e 8) |
| Critério de encerramento | Entrada do método criada; erro medido por fluido e faixa; aproximação de Clausius-Clapeyron separada do método tabular. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0056

**Resultados da água não se transferem a refrigerantes**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | CV-0002, MOD-0001 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | ciência |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Os números de erro do Clausius-Clapeyron são da água. |
| Impacto | Generalização indevida. |
| Condições de ocorrência | Uso dos resultados do piloto para refrigerantes. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (item 3) |
| Critério de encerramento | Casos próprios por fluido, composição e região de fase. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0057

**Circularidade dos dados de referência**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | SAUL-WAGNER-1987, IAPWS-SR1-86-1992, OSBORNE-STIMSON-GINNINGS-1939 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Os dados de referência foram reduzidos com a própria relação de Clapeyron e não a validam. |
| Impacto | Validação circular. |
| Condições de ocorrência | CV-0001 e afins. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (item 1) |
| Critério de encerramento | Conjunto com medição independente (ρ″ medido diretamente) identificado e consultado. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0058

**IAPS Skeleton Tables 1985 não consultadas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | IAPWS-SR1-86-1992 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | É a origem das incertezas do SR1-86 (§7) e não foi consultada. |
| Impacto | Características de incerteza afirmadas sem a fonte de origem. |
| Condições de ocorrência | Uso das incertezas do SR1-86. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (item 2) |
| Critério de encerramento | Fonte consultada antes de afirmar as características. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0059

**Consistência SR1-86 × IAPWS-95 a verificar nas fontes**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | IAPWS-SR1-86-1992, IAPWS-R6-95-2018 |
| Origem | Auditoria externa (ChatGPT), recuperada no documento de ressalvas · a confirmar · etapa K · procedência: conversa recuperada |
| Categoria | dados e fontes |
| Prioridade | média (decisão do Júlio) |
| Estado | A confirmar |
| Programa | Programa A |
| Descrição | Verificar a consistência publicada entre as formulações; concordância modelo × modelo ou com CoolProp é verificação cruzada, não validação nem orçamento de incerteza, e perto do ponto crítico exige tratamento próprio. |
| Impacto | Concordância entre modelos lida como validação. |
| Condições de ocorrência | Comparações entre formulações. |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §7; documento: bcct/fontes/IAPWS-R6-95-2018.yaml |
| Critério de encerramento | Consistência publicada localizada e registrada; não há afirmação no repositório até lá. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [A confirmar] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [A confirmar] |
| Atualizado | 2026-12-23 |

### RSV-0060

**R específico da IAPWS-95 × CODATA**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | IAPWS-R6-95-2018, CODATA-2022, IAPWS-G5-01-2026 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | metrologia |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | O R da IAPWS-95 difere em 1,1 × 10⁻⁵ do valor com CODATA 2022 e a massa molar do G5; para usar a formulação, vale o valor da formulação. |
| Impacto | Mistura de constantes produz inconsistência. |
| Condições de ocorrência | Uso da IAPWS-95. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (item 11) |
| Critério de encerramento | Regra registrada na entrada que usar a formulação. |
| Próxima ação | Nenhuma até haver entrada que use a IAPWS-95. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0061

**Conversões do app nos limites das tabelas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Em ponto flutuante, 0,01 °C + 273,15 dá um valor abaixo do ponto triplo. O compilador converte em decimal exato; as conversões do app nos limites das tabelas não foram examinadas. |
| Impacto | Um limite físico pode ser excluído por erro representacional. |
| Condições de ocorrência | Valores exatamente no limite das tabelas. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (item 6) |
| Critério de encerramento | Conversões do app conferidas nos extremos, sem presumir que a do compilador corrige a do app. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0062

**NISTIR p. 47 e p. 157 e referência sem falha**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | NIST-IR-7350-2006, CAU-0001, CAU-0002, CAU-0003 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Tensão textual na p. 47 sobre a sobrecarga; ponto inconsistente da condição 08 na p. 157 (provável erro de rótulo); referência sem falha não extraída. |
| Impacto | Magnitude das CAU é variação entre níveis, não efeito total. |
| Condições de ocorrência | CAU da NISTIR. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.11 (itens 3, 4 e 10) |
| Critério de encerramento | Trechos conferidos sem inventar correção de rótulo; referência sem falha extraída. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0063

**Generalização causal de um só equipamento de laboratório**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | CAU-0001, CAU-0002, CAU-0003, CAU-0004, CAU-0005 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | ciência |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | As CAU vêm de um equipamento (R410A, válvula termostática). |
| Impacto | Conhecimento universalizado sem base. |
| Condições de ocorrência | Outras tecnologias, fluidos e regimes. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (item 5) |
| Critério de encerramento | Dados de outras tecnologias, fluidos, condições e regimes, ou limite explícito nas entradas. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0064

**Fontes citadas e ainda não consultadas diretamente**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ASHRAE-SE-2004, CALLEN-1985, JCGM-101, GUILDNER-JOHNSON-JONES-1976, WAGNER-PRUSS-1993 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | ASHRAE SE 2004, Callen e JCGM 101 são alvos; Guildner et al. é usado por citação. WAGNER-PRUSS-1993 ganhou avaliação completa na L (versão 2). |
| Impacto | Fonte tratada como inspecionada sem ter sido. |
| Condições de ocorrência | Entradas que citam essas fontes. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (item 2); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.2 (WAGNER-PRUSS-1993 versão 2); documento: bcct/fontes/WAGNER-PRUSS-1993.yaml |
| Critério de encerramento | Cada fonte consultada e registrada, ou mantida explicitamente como alvo. |
| Próxima ação | Pesquisa; depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0065

**Restrições e hipóteses em texto livre**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | KF-9 |
| Origem | Complementação final da K+ · 2026-12-13 · etapa K+ final · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Programa A |
| Descrição | Hipóteses, condições de contorno, regiões excluídas, composição e restrições de aplicação ficam em texto. |
| Impacto | Domínio não verificável automaticamente nessas dimensões. |
| Condições de ocorrência | Entradas com restrições. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §5.9 (item 5) |
| Critério de encerramento | Estrutura definida quando necessária para a verificação de domínio. |
| Próxima ação | Depende de autorização. |
| Etapa prevista | Programa A |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0066

**Revisão humana real e autorização: tudo em R0/A0**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | K-AUD-07, AF-08, P-07 |
| Origem | Relatórios da Fase 1 e documento de ressalvas · 2026-12-10 · etapa K · procedência: repositório |
| Categoria | revisão/governança |
| Prioridade | alta (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | As entradas estão em R0/A0. Identificação documental do revisor não é autenticação; checagem de importações e identificação de revisores não provam independência causal ou experimental. Concordância entre IAs, compilação ou contagem de testes não substituem evidência independente. |
| Impacto | Nenhum conhecimento do registro tem revisão humana nem autorização A1. |
| Condições de ocorrência | Todo o registro. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §4.10 (itens 1, 3, 4 e 8); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §3.10 (itens 1 e 6) |
| Critério de encerramento | Revisão humana real, trilha e critérios registrados antes de qualquer A1; nenhum revisor ou aprovação simulados. |
| Próxima ação | Depende de revisores humanos. |
| Etapa prevista | Etapa R / revisão humana |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0067

**Bancada reservada de casos CV**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Etapa J (BCCT-14 §2.7, item 7) · 2026-12-09 · etapa J · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (decisão do Júlio) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Onde ficam os casos CV reservados, para que quem escreve as regras não os veja, é decisão da etapa R. |
| Impacto | Sem separação, há vazamento de respostas e a independência fica comprometida. |
| Condições de ocorrência | Casos com conjunto: reservado. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §2.7 (item 7); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (continua: decisão da etapa R) |
| Critério de encerramento | Oráculos e casos separados; versão, origem e critérios congelados antes de alterar algoritmo. |
| Próxima ação | Lacrar o primeiro conjunto quando houver casos, com guarda do Júlio. |
| Etapa prevista | Etapa R |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Planejada] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Planejada] · 2026-12-25: Planejamento da etapa R (BCCT-16 §5.2). O repositório é público e os agentes o leem inteiro, então caso reservado não pode ficar nele. Proposta de guarda fora do repositório, com lacre por hash; decisão do Júlio pendente. [Planejada] · 2026-12-25: O Júlio aprovou a guarda fora do repositório, com o conjunto vazio no início, e aceitou o formato do lacre (contrato C7, versão 0.2). Nenhum lacre real foi criado. O estado não mudou. [Planejada] |
| Atualizado | 2026-12-25 |

### RSV-0068

**Itens de aplicação sem esquema**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | J-12 |
| Origem | Etapa J · 2026-12-09 · etapa J · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Os itens de aplicação (TER, DIA, ...) ainda não têm esquema no registro. |
| Impacto | Itens do app fora da validação estrutural. |
| Condições de ocorrência | Arquivos de item no registro. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (J-12); codigo: tools/bcct/validador.ts (regra 'arquivo-sem-esquema') |
| Critério de encerramento | Esquema criado na etapa C do BCCT-05. |
| Próxima ação | Não antecipar sem autorização. |
| Etapa prevista | Etapa C do BCCT-05 |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Planejada] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Planejada] |
| Atualizado | 2026-12-23 |

### RSV-0069

**CAU com nomes curtos de sintomas e falhas**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | J-10 |
| Origem | Etapa J · 2026-12-09 · etapa J · procedência: repositório |
| Categoria | diagnóstico |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Causa e efeito das CAU usam nomes curtos até existir vocabulário estruturado de falhas e sintomas (distinto do vocabulário de espécies do AF-03). |
| Impacto | Rastreabilidade causal limitada. |
| Condições de ocorrência | Todas as CAU. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (J-10) |
| Critério de encerramento | Vocabulário estruturado criado e usado. |
| Próxima ação | Depende de autorização. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0070

**Forma não é conteúdo: esquema e compilador não verificam a ciência**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Etapa J · 2026-12-09 · etapa J · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (decisão do Júlio) |
| Estado | Limitação aceita/documentada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O JSON Schema e o compilador não conferem se uma equação está certa nem se a fonte diz o que a entrada afirma; regras fora do esquema só valem rodando o validador. |
| Impacto | Entrada bem formada pode estar errada. |
| Condições de ocorrência | Todo o registro. |
| Evidências | documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §2.7 (itens 5 e 6); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.3 (“por desenho”) |
| Critério de encerramento | Permanente: conteúdo é responsabilidade da revisão (R1 a R3) e da validação (VC). |
| Próxima ação | Manter. |
| Etapa prevista | permanente |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-09: Documentado na etapa J, apresentada ao Júlio. [Limitação aceita/documentada] · 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Limitação aceita/documentada] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Limitação aceita/documentada] |
| Atualizado | 2026-12-23 |

### RSV-0071

**BCCT fora do bundle do app (consumo mobile futuro)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Arquitetura (BCCT-12) e etapa J · 2026-12-09 · etapa J · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Limitação aceita/documentada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A BCCT roda só no desenvolvimento e não entra no bundle; isso é decisão de arquitetura, não defeito. |
| Impacto | Métricas no dispositivo ainda inexistem. |
| Condições de ocorrência | Implantação futura (etapas M a S do BCCT-12). |
| Evidências | documento: docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md (§16); documento: docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md §6.6 (nada da BCCT em dist/) |
| Critério de encerramento | Verificar implantação e métricas no dispositivo quando as etapas de consumo forem aprovadas. |
| Próxima ação | Nenhuma até a aprovação das etapas de consumo. |
| Etapa prevista | etapas M a S do BCCT-12 (sem aprovação) |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Limitação aceita/documentada] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Limitação aceita/documentada] |
| Atualizado | 2026-12-23 |

### RSV-0072

**Escopo da auditoria externa por IA nos pacotes L, ACH-27 e do quadro**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Documento de ressalvas (§8) · 2026-12-23 · etapa ACH-27 · procedência: conversa recuperada |
| Categoria | revisão/governança |
| Prioridade | média (decisão do Júlio) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A auditoria externa (ChatGPT) conferiu integridade, documentos, patches, telas e testes isolados; não reexecutou a suíte completa nem fez validação experimental. O relatório do Claude é evidência declarada de execução, não certificação. |
| Impacto | Correções contam como “corrigidas — aguardando reverificação”, nunca como reverificadas. |
| Condições de ocorrência | Pacotes L, ACH-27 e do Quadro de Ressalvas (commit 2640281, PR #115). |
| Evidências | conversa: BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026) §8; conversa: Mensagem do Júlio de 2026-12-25, sobre o alcance da auditoria no commit 2640281 (PR |
| Critério de encerramento | Reprodução independente da suíte e dos cenários registrada, quando apropriado. |
| Próxima ação | Definir quem reproduz (decisão do Júlio). |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão); execução a definir |
| Dependências | — |
| Verificação computacional | nenhuma específica |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Cartão criado na abertura do Quadro de Ressalvas, a partir do BCCT-Quadro-de-Ressalvas.md, rev. 01 (23/12/2026), conferido no repositório. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] · 2026-12-25: O Júlio confirmou que a auditoria externa contemplou o pacote correspondente ao commit 2640281 (PR #115), e não só o e63e020 (PR #95). A suíte completa não foi reexecutada independentemente pelo ChatGPT. O estado não mudou. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0073

**Prefixo RSV registrado no BCCT-04, mas fora dos prefixos reservados do validador**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Criação do Quadro de Ressalvas (BCCT-15 §6.4) · 2026-12-23 · etapa L · procedência: repositório |
| Categoria | revisão/governança |
| Prioridade | baixa (decisão do Júlio) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O prefixo RSV-nnnn estava registrado no BCCT-04 §1, item 6, mas não nos prefixos reservados do registro. Foi aplicada a opção B da proposta: reservado no validador e no esquema, com o compilador lendo os nomes dos cartões e sem relação do registro com cartão. |
| Impacto | Risco baixo de colisão entre uma chave de fonte e um ID de ressalva; nenhuma entrada do registro cita RSV hoje. |
| Condições de ocorrência | Só se alguém criar uma fonte com chave no formato RSV-nnnn. |
| Evidências | codigo: tools/bcct/validador.ts (RSV na lista APOIO); codigo: tools/bcct/catalogo.ts (IDs lidos dos nomes dos cartões); codigo: tools/bcct/compilador.ts (recusa relacao-com-ressalva); documento: bcct/esquemas/comum.schema.json (formaDeId com RSV; idApoio continua sem RSV); documento: docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md §1 (item 6, RSV-nnnn); documento: docs/bcct/BCCT-15-PROPOSTA-RSV-0073.md (justificativa, impactos, critérios CA-1 a CA-9 e o que foi implementado (§8)) |
| Correção | commits 4423f9f, PR #115; testes: tests/bcct/prefixo-rsv.test.ts, tests/bcct/esquemas.test.ts; CA-1 a CA-6 com testes que falhavam antes; CA-7: diagnósticos, estados e arestas do registro real iguais antes e depois; CA-8: npm test, tsc e build passam, sem BCCT em dist. |
| Critério de encerramento | Reverificação independente dos critérios CA-1 a CA-9 da proposta. |
| Próxima ação | Reverificação independente. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio |
| Dependências | — |
| Verificação computacional | tests/bcct/prefixo-rsv.test.ts e tests/bcct/esquemas.test.ts passam na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | A conferência diz que o cartão existe, não que ele trata do assunto citado. |
| Histórico | 2026-12-23: Aberto na criação do quadro. O prefixo foi acrescentado ao validador e retirado, porque o teste dos esquemas exige a mesma lista no esquema comum, que não foi autorizado mudar. [Aberta] · 2026-12-23: Prioridade proposta na criação do quadro aprovada pelo Júlio, junto com o quadro. O estado não mudou. [Aberta] · 2026-12-23: Proposta técnica escrita para a auditoria externa (BCCT-15-PROPOSTA-RSV-0073.md). Impactos medidos em cópia isolada. Nada implementado; o estado não mudou. [Aberta] · 2026-12-23: Júlio aprovou a opção B, com os critérios CA-1 a CA-9, e confirmou que o registro não cria relação com cartões. Implementada (commit 4423f9f, PR #115). [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0074

**Testes do quadro congelam os estados iniciais e exigem que problemas conhecidos continuem no código**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Auditoria externa do Quadro de Ressalvas, informada pelo Júlio · 2026-12-23 · etapa L · procedência: repositório e conversa |
| Categoria | metodologia de validação |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | tests/bcct/ressalvas.test.ts fixa a situação do dia da abertura (estados, número de achados, eixos vazios, nenhuma reverificação) e exige que o título “Diagnóstico provável” continue em src/ui. |
| Impacto | Corrigir um problema, reverificar uma correção, agrupar um cartão ou abrir um achado novo faz o npm test falhar, o que empurra para não atualizar o quadro ou para afrouxar o teste. |
| Condições de ocorrência | Qualquer mudança legítima de estado, ressalva nova ou correção autorizada. |
| Evidências | teste: tests/bcct/ressalvas.test.ts (regras permanentes; os blocos que congelavam estados estão no commit e63e020); teste: tests/bcct/fixtures/ressalvas-entregues-a-auditoria.json (retrato histórico dos 73 cartões entregues (commit 7b10283)); commit: e63e020 |
| Correção | commits 3de1e9f, PR #115; testes: tests/bcct/ressalvas.test.ts; Sete mudanças legítimas quebravam o teste antigo e passam no novo; asserções de estado trocadas por regras permanentes (eixos exigem pessoa e data, IA não conta, histórico só cresce). |
| Critério de encerramento | Evidências históricas separadas das regras permanentes de integridade, com teste mostrando que mudanças legítimas passam e que as indevidas continuam recusadas. |
| Próxima ação | Reverificação independente. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio |
| Dependências | — |
| Verificação computacional | tests/bcct/ressalvas.test.ts passa na suíte de 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | O retrato histórico cobre os 73 cartões entregues; cartões abertos depois só entram num retrato posterior.; As regras novas conferem que há data e que não é IA; não conferem se a pessoa citada existe nem se ela fez o que o cartão diz. |
| Histórico | 2026-12-23: Aberto a pedido do Júlio, depois da auditoria externa do quadro. Correção autorizada no mesmo pedido. [Aberta] · 2026-12-23: Corrigida (commit 3de1e9f, PR #115), com autorização do Júlio. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0075

**Teste do quadro falha em clone raso, como o da montagem do APK**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Verificação em clone raso feita ao preparar os ajustes da auditoria externa · 2026-12-23 · etapa L · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O teste confere no git se cada commit de correção existe. Num clone raso o histórico não está lá, e a conferência acusa commit inexistente. |
| Impacto | Depois de mesclado na main, o npm test da montagem do APK (.github/workflows/apk.yml, checkout sem histórico) falharia e nenhum APK sairia. |
| Condições de ocorrência | Clone raso (fetch-depth 1), que é o padrão do actions/checkout. |
| Evidências | codigo: tests/bcct/ressalvas.test.ts (conferência em commitsDoHistorico (tools/bcct/ressalvas.ts), com teste em repositório temporário); conversa: Reprodução de 2026-12-23 sobre o commit 7b10283, com 29 erros commit-inexistente |
| Correção | commits 3de1e9f, PR #115; testes: tests/bcct/ressalvas.test.ts; Clone raso confirma os commits que tem e avisa os que não baixou; histórico completo continua recusando commit inexistente. |
| Critério de encerramento | A suíte passa em clone raso, avisando os commits que não deu para conferir, e continua recusando commit inexistente onde há histórico completo. |
| Próxima ação | Reverificação independente. Mesclar a cadeia de PRs com commit de mesclagem, sem squash. |
| Etapa prevista | reverificação a definir |
| Responsável | Júlio |
| Dependências | — |
| Verificação computacional | falha reproduzida em clone raso; tests/bcct/ressalvas.test.ts passa depois |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Na montagem do APK (clone raso) os commits não são conferidos; a conferência vale onde há o histórico completo.; Se a cadeia de PRs for mesclada com squash, os commits citados nos cartões somem do histórico da main e a conferência volta a falhar. Mesclar com commit de mesclagem. |
| Histórico | 2026-12-23: Aberto ao reproduzir a falha em clone raso, durante os ajustes da auditoria externa. [Aberta] · 2026-12-23: Corrigida junto com a RSV-0074 (commit 3de1e9f, PR #115). O critério passou a pedir o aviso dos commits não conferidos. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-23 |

### RSV-0076

**ACH-02 · Na mesma tela, a lista de hipóteses e o simulador podem apontar causas diferentes**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | ACH-02 |
| Origem | Conferência da tela do resultado, ao verificar a RSV-0045; o problema já estava no BCCT-01 como ACH-02 · 2026-12-23 · etapa L · procedência: repositório |
| Categoria | diagnóstico |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | App |
| Descrição | O simulador do resultado escolhe o cenário por uma árvore própria, sem receber a hipótese da matriz do diagnóstico. |
| Impacto | O técnico vê duas causas diferentes para as mesmas leituras, o que pode reforçar a hipótese errada. |
| Condições de ocorrência | Reproduzido com R-410A, AC capilar, baixa 90 psig e 25 °C, alta 380 psig e 40 °C: a lista começa em “Pouco ar no condensador” e o simulador mostra “Falta de gás”. São valores de exemplo, não um caso de campo. |
| Evidências | codigo: src/core/simulador/mapper/DiagnosticToCircuitMapper.ts (escolherCenario); documento: docs/bcct/BCCT-01-AUDITORIA-CIENTIFICA.md (ACH-02); pacote: BCCT-QUADRO-DE-RESSALVAS.zip: evidencias/tela-do-resultado.png |
| Critério de encerramento | Decisão do Júlio; o simulador recebe a hipótese do diagnóstico, ou a tela diz que o desenho é ilustração, com teste. |
| Próxima ação | Aguardar decisão do Júlio; não alterar regras de diagnóstico sem aprovação. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | reproduzido no app construído em 2026-12-23 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-23: Aberto ao conferir a tela do resultado durante os ajustes da auditoria externa. Nada foi alterado. [Aberta] |
| Atualizado | 2026-12-23 |

### RSV-0077

**PRs da BCCT sem integração contínua**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Planejamento da etapa R (BCCT-16) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Os fluxos do GitHub não rodam nos PRs da BCCT: os testes são informados por quem fez o trabalho, em execução local. |
| Impacto | Com dois agentes, uma quebra pode ser integrada sem conferência automática. |
| Condições de ocorrência | PRs entre branches da BCCT, fora da main. |
| Evidências | documento: docs/bcct/BCCT-16-PROTOCOLO-MULTIAGENTE.md §6.5 (proposta de CI só de validação) |
| Correção | commits 4fa76ea, PR #154; testes: tests/bcct/ressalvas.test.ts; Fluxo bcct.yml roda testes, tipos, build e conferência do dist/ na branch de integração e nos PRs para ela. |
| Critério de encerramento | CI de validação rodando nas branches da BCCT, ou limitação aceita pelo Júlio. |
| Próxima ação | Reverificação independente. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | fluxo criado; a primeira execução fica registrada no PR 154 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Só cobre bcct/r-integracao e os PRs para ela. Os PRs 94, 95 e 115 continuam sem CI. |
| Histórico | 2026-12-25: Aberto na Fase 0 da etapa R. [Aberta] · 2026-12-25: CI de validação autorizada pelo Júlio e criada no commit 4fa76ea. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0078

**Documentos da BCCT citam 26 fluidos; a tabela tem 240**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | TER-001, ACH-15 |
| Origem | Planejamento da etapa R (BCCT-16) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A main ampliou src/data/saturacao.json para 240 fluidos. BCCT-01, 02, 03, 07, 08, 10, 11 e 13 ainda descrevem 26, inclusive em validações e conferências externas. |
| Impacto | As conferências descritas não cobrem os fluidos novos; ler o documento como atual superestima a cobertura. |
| Condições de ocorrência | Desde a incorporação da main na branch de integração. |
| Evidências | codigo: src/data/saturacao.json (240 fluidos); documento: docs/bcct/BCCT-02-INVENTARIO-DE-CONHECIMENTO.md (TER-001 com 26 fluidos) |
| Critério de encerramento | Documentos atualizados e a conferência de cada fluido novo descrita, com o que não foi conferido. |
| Próxima ação | Aguardar autorização; decidir se entra na etapa R ou no Programa A. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | contagem feita no arquivo em 2026-12-25 |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto na Fase 0 da etapa R. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0079

**Observatório atribui à etapa L medições feitas depois dela**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Conferência do Observatório regenerado na Fase 0 da etapa R · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | observatório |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O gerador grava sempre o instantâneo atual com o rótulo L. A cada regeneração, a linha da etapa L em resumo.md e a comparação em diferencas.md recebem a data e os testes do dia. |
| Impacto | A comparação entre etapas fica errada: em 2026-12-25 a linha L mostra 1446 testes, que incluem os testes do app vindos da main. A última medição sem a main, no PR 115, era de 1192. |
| Condições de ocorrência | Toda execução de npm run bcct:gerar depois do fim da etapa L. |
| Evidências | codigo: tools/bcct/observatorio.ts (rotuloAtual vale L por padrão); documento: docs/bcct/observatorio/resumo.md (linha L com a data e a medição de 2026-12-25) |
| Correção | commits 4fa76ea, PR #154; testes: tests/bcct/observatorio.test.ts; Etapa L congelada em historico.json com a medição do commit dc8cc5e (1136 testes); medições novas usam o rótulo R. |
| Critério de encerramento | Instantâneo da etapa L congelado em historico.json e medições novas com rótulo próprio, com teste. |
| Próxima ação | Reverificação independente. Ao encerrar a etapa R, congelar o instantâneo dela da mesma forma. |
| Etapa prevista | a definir pelo Júlio |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | tests/bcct/observatorio.test.ts confere que uma medição nova não altera a etapa L |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | O rótulo da etapa em andamento é fixo no código: esquecer de trocá-lo na etapa seguinte repete o defeito. |
| Histórico | 2026-12-25: Aberto na Fase 0 da etapa R. [Aberta] · 2026-12-25: Corrigida no commit 4fa76ea, dentro da Fase 1 aberta pelo Júlio. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0080

**Faltam GRZ para congelar documentos da bancada**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Contratos da Fase 1 da etapa R (guia, “Pendências de GRZ”) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O registro não tem GRZ para diferença de temperatura (superaquecimento, subresfriamento), pressão manométrica, diferença de pressão, corrente, tensão, potência elétrica, capacidade frigorífica, vazão mássica, COP e umidade. |
| Impacto | Oráculo, incerteza ou resultado com esses eixos pode ser proposto, mas não congelado, e sem congelar não há resultado que valha. São as grandezas centrais do diagnóstico. |
| Condições de ocorrência | Todo C2, C4 ou C6 com domínio nessas grandezas. |
| Evidências | documento: docs/bcct/coordenacao/contratos.md (seção “Pendências de GRZ”); codigo: tools/bcct/bancada/contratos.ts (regra dominio-pendente) |
| Correção | commits 9f35645, PR #162; testes: tests/bcct/bancada/grandezas-novas.test.ts, tests/bcct/bancada/grandezas-da-pq03.test.ts; As grandezas listadas têm GRZ (0013 a 0024), e um oráculo com esses eixos pode ser congelado. GRZ-0016 a GRZ-0024 ainda não foram conferidas por outra frente. |
| Critério de encerramento | GRZ necessárias à PQ-03 criadas no registro, com definição e fonte, e revisadas pela outra frente. |
| Próxima ação | Quem assumir a frente R-B confere GRZ-0016 a GRZ-0024 contra as fontes. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | a regra dominio-pendente recusa o congelamento, com teste |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Sem GRZ: vazão volumétrica, COP de aquecimento e umidade relativa ao gelo. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. GRZ-0013 a GRZ-0015 (diferença de temperatura, corrente e tensão) propostas no PR 160, à espera da conferência da R-B. As demais grandezas dependem de fonte da definição. [Em correção] · 2026-12-25: GRZ-0013 a GRZ-0015 conferidas pela R-B na brochura do SI e integradas. Fontes das definições que faltam registradas (PR 161). [Em correção] · 2026-12-25: GRZ-0016 a GRZ-0024 criadas pela R-A com as fontes do PR 161 e integradas (PR 162, autorizado pelo Júlio). Falta a conferência de outra frente. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0081

**Wilson (1927), fonte primária do intervalo, ainda não aberta**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Resposta da R-A e revisões da R-B na Fase 1 da etapa R · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | dados e fontes |
| Prioridade | baixa (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O intervalo de Wilson usado nos contratos cita a fonte primária como “a confirmar”. Nenhuma frente a abriu. |
| Impacto | A citação não pode ser usada em documento congelado. A conta em si é conferida: os limites resolvem a equação que define o intervalo. |
| Condições de ocorrência | Resultado C6 com intervalo de Wilson. |
| Evidências | documento: docs/bcct/coordenacao/contratos.md (seção “Fundamentos conferidos”); documento: docs/bcct/coordenacao/revisoes/F1-contratos-v0.2-por-r-b.md (seção 4) |
| Correção | commits 41e9c57, 42b229c, PR #161; testes: tests/bcct/bancada/contratos.test.ts; Artigo aberto pela R-B e registrado em bcct/fontes/WILSON-1927.yaml. A sessão integradora o releu inteiro e comparou com wilson95 em 1084 contagens: maior diferença de 2,2e-16. |
| Critério de encerramento | Fonte aberta e registrada em bcct/fontes/, com página conferida pela outra frente. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | comparação numérica de wilson95 com as fórmulas das pp. 209 e 211; o teste confere a equação que define o intervalo |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | A semi-largura R da p. 210 está impressa sem o fator λ, aparente erro de impressão. Usar a solução da p. 209. O DOI não foi conferido. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fonte aberta pela R-B. A comparação dela citava uma função inexistente e uma fórmula que não está assim no original; refeita pela sessão integradora, por ordem do Júlio. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0082

**Autoria, transição do lacre e grau do oráculo reservado são declarados, não provados**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Contratos da Fase 1 da etapa R (guia, “Limites conhecidos”) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | revisão/governança |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O validador confere a forma do que o documento declara. Não prova quem o escreveu, que a versão 2 do lacre partiu da versão 1, quem viu os casos nem o grau de um oráculo reservado antes da abertura. |
| Impacto | Uma declaração falsa, mas bem formada, passa. A independência do conjunto reservado depende do histórico do Git e da conferência na abertura. |
| Condições de ocorrência | Documentos reais C2 a C7, sobretudo o lacre. |
| Evidências | documento: docs/bcct/coordenacao/contratos.md (seção “Limites conhecidos”) |
| Critério de encerramento | Procedimento de abertura do lacre definido, com conferência do arquivo e do histórico do Git, ou limitação aceita pelo Júlio. |
| Próxima ação | Definir o procedimento antes de lacrar casos reais. |
| Etapa prevista | Antes do primeiro lacre real |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0067 |
| Verificação computacional | nenhuma possível no documento isolado |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Identificação documental não é autenticação criptográfica. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0083

**Resultado superado: dois casos de borda (A1 e A3)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | A1, A3 |
| Origem | Checagem da R-B sobre os contratos 0.2 (commit 981cdfb) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A1: resultado superado com escore calibrado é recusado se a fonte do oráculo da calibração deixou de ser vigente, porque a tolerância não chega ao segundo nível. A3: resultado superado aceita domínio avaliado nulo, só com pendências, e não é comparado com o oráculo; o mesmo vale para local de fonte “a confirmar”. |
| Impacto | A1 recusa documento correto. A3 deixa passar documento sem domínio, que não sustenta evidência vigente. |
| Condições de ocorrência | C6 com situação superado. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (A1 e A3; it.fails até a versão 0.2); documento: docs/bcct/coordenacao/revisoes/F1-checagem-n1-n7-por-r-b.md (seção 4) |
| Correção | commits 71e4bc2, PR #160; testes: tests/bcct/bancada/casos-de-borda-a1-a7.test.ts, tests/bcct/adversariais-r/contratos.test.ts; A1: a tolerância à fonte não vigente vale em qualquer nível citado por resultado superado. A3: superado tem as exigências do congelado. |
| Critério de encerramento | Os dois casos corrigidos, com teste, e conferidos pela R-B. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | testes passam na branch de integração; conferência da R-B em docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. Correção proposta no PR 160 (contratos 0.3), à espera da conferência da R-B. [Em correção] · 2026-12-25: Contratos 0.3 conferidos pela R-B (parecer “aceitar”), aceitos pelo Júlio e integrados. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0084

**Arquivo de contrato chamado só “-v1.yaml” é aceito (A2)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | A2 |
| Origem | Checagem da R-B sobre os contratos 0.2 (commit 981cdfb) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | baixa (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A regra do nome exige o final “-v<versão>.yaml”, mas não um nome antes dele. |
| Impacto | Nome que não identifica o documento. |
| Condições de ocorrência | Documento real gravado sem nome-base. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (A2; it.fails até a versão 0.2); documento: docs/bcct/coordenacao/revisoes/F1-checagem-n1-n7-por-r-b.md (seção 4) |
| Correção | commits 71e4bc2, PR #160; testes: tests/bcct/bancada/casos-de-borda-a1-a7.test.ts, tests/bcct/adversariais-r/contratos.test.ts; O nome do arquivo precisa de uma base que comece por letra ou algarismo. |
| Critério de encerramento | Nome-base obrigatório, com teste. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | testes passam na branch de integração; conferência da R-B em docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. Correção proposta no PR 160 (contratos 0.3), à espera da conferência da R-B. [Em correção] · 2026-12-25: Contratos 0.3 conferidos pela R-B (parecer “aceitar”), aceitos pelo Júlio e integrados. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0085

**Limite da métrica deduzido do nome erra em nomes compostos (A4 e A5)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | A4, A5 |
| Origem | Checagem da R-B sobre os contratos 0.2 (commit 981cdfb) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O validador deduz do nome se a métrica tem limite. A4: “brier-reducao-por-falha” e “rmse-reducao-relativa”, que podem ser negativas, são recusadas. A5: “rmse-razao” e “brier-multiclasse” negativos são aceitos. |
| Impacto | Recusa resultado correto ou deixa passar valor impossível. A convenção de nomes do guia evita os casos, mas depende de quem escreve. |
| Condições de ocorrência | C6 com métrica de nome composto. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (A4 e A5; it.fails até a versão 0.2); codigo: tools/bcct/bancada/medidas.ts (limitesDaMetrica); documento: docs/bcct/coordenacao/revisoes/F1-checagem-n1-n7-por-r-b.md (seção 4) |
| Correção | commits 71e4bc2, PR #160; testes: tests/bcct/bancada/casos-de-borda-a1-a7.test.ts, tests/bcct/adversariais-r/contratos.test.ts; O C6 declara familia_da_metrica e transformacao, e os limites saem delas. O nome só é conferido contra a família. |
| Critério de encerramento | Natureza da métrica declarada em campo próprio, e não deduzida do nome, com teste. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | testes passam na branch de integração; conferência da R-B em docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Combinações incoerentes de tipo, família, transformação e unidade ainda passam: RSV-0088. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. Correção proposta no PR 160 (contratos 0.3), à espera da conferência da R-B. [Em correção] · 2026-12-25: Contratos 0.3 conferidos pela R-B (parecer “aceitar”), aceitos pelo Júlio e integrados. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0086

**Comparação de unidades recusa pares corretos (A6 e A7)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | A6, A7 |
| Origem | Checagem da R-B sobre os contratos 0.2 (commit 981cdfb) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A6: g/cm3 com kg/L é recusado por arredondamento de ponto flutuante. A7: K com °C é recusado quando a grandeza não tem GRZ, embora passe com GRZ-0002. |
| Impacto | Documento correto é recusado. Nenhum erro de escala passa por esta causa. |
| Condições de ocorrência | C4 com unidade composta escrita de dois jeitos, ou temperatura sem GRZ. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (A6 e A7; it.fails até a versão 0.2); codigo: tools/bcct/bancada/medidas.ts (mesmaEscala e problemaDaUnidade); documento: docs/bcct/coordenacao/revisoes/F1-checagem-n1-n7-por-r-b.md (seção 4) |
| Correção | commits 71e4bc2, PR #160; testes: tests/bcct/bancada/casos-de-borda-a1-a7.test.ts, tests/bcct/adversariais-r/contratos.test.ts; A6: escala comparada com tolerância relativa de 1e-12. A7: leitura em °C aceita quando o nome indica valor de temperatura. |
| Critério de encerramento | Comparação com tolerância relativa e °C aceito na leitura de temperatura sem GRZ, com teste. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | testes passam na branch de integração; conferência da R-B em docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | A distinção entre valor e diferença de temperatura pelo nome ainda erra nos dois sentidos: RSV-0089. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. Correção proposta no PR 160 (contratos 0.3), à espera da conferência da R-B. [Em correção] · 2026-12-25: Contratos 0.3 conferidos pela R-B (parecer “aceitar”), aceitos pelo Júlio e integrados. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0087

**Observatório conta falha esperada como teste que passou**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | — |
| Origem | Regeneração do Observatório no aceite dos contratos 0.2 · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | observatório |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Corrigida — aguardando reverificação |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A medição lê o relatório JSON do vitest, que marca it.fails como aprovado. Em 2026-12-25 o Observatório mostra 1624 testes que passaram; são 1617 e mais 7 falhas esperadas (A1 a A7). |
| Impacto | O relatório parece sem pendência quando há lacunas conhecidas registradas em teste. |
| Condições de ocorrência | Toda medição com it.fails na suíte. |
| Evidências | documento: docs/bcct/observatorio/medicao-testes.json (campos total e passaram); codigo: tools/bcct/gerar.mjs (medição dos testes); teste: tests/bcct/adversariais-r/contratos.test.ts (sete it.fails) |
| Correção | commits 71e4bc2, PR #160; testes: tests/bcct/medicao.test.ts; O medidor separa falhas esperadas de testes que passaram, e o resumo do Observatório mostra as duas contagens. |
| Critério de encerramento | Falhas esperadas contadas e mostradas à parte, com teste. |
| Próxima ação | Reverificação humana ou procedimento independente aprovado pelo Júlio. |
| Etapa prevista | Início da Fase 2 da etapa R, se o Júlio a liberar |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0083 |
| Verificação computacional | testes passam na branch de integração; conferência da R-B em docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.2 (Fase 1 da etapa R). [Aberta] · 2026-12-25: Fase 2 aberta pelo Júlio. Correção proposta no PR 160; ainda não integrada. [Em correção] · 2026-12-25: Correção conferida pela R-B, integrada com autorização do Júlio e Observatório regenerado. [Corrigida — aguardando reverificação] |
| Atualizado | 2026-12-25 |

### RSV-0088

**C6 aceita combinação incoerente de tipo, família, transformação e unidade (V1 a V4 e V6)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | V1, V2, V3, V4, V6 |
| Origem | Conferência da R-B sobre os contratos 0.3 (commit 2ad5e96) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | V1: “brier-por-falha-multiclasse” declarada como brier-multiclasse é recusada. V2: proporção com família rmse é aceita. V3: calibração com família rmse é aceita, e a evidência de calibração não exige família nem transformação próprias. V4: logaritmo de Brier aceita valor positivo. V6: redução relativa, que é adimensional, aceita unidade kPa. |
| Impacto | Um resultado mal declarado passa no validador, ou um correto é recusado. Não existe resultado real gravado. |
| Condições de ocorrência | C6 com métrica contínua, de calibração ou transformada. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (V1 a V4 e V6, it.fails); documento: docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md (seção 4) |
| Critério de encerramento | As cinco combinações recusadas ou aceitas como devem, com teste. |
| Próxima ação | R-A corrige antes do primeiro resultado real. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | reproduzidos pela R-B e pela sessão integradora |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.3 (Fase 2 da etapa R). [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0089

**Valor e diferença de temperatura distinguidos pelo nome, com erro nos dois sentidos (V5)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | V5a, V5b |
| Origem | Conferência da R-B sobre os contratos 0.3 (commit 2ad5e96) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Sem GRZ, o validador decide pelo nome se a leitura pode estar em °C. V5a: “intervalo de temperatura” aceita °C, que é indevido para diferença. V5b: “temperatura de descarga com aumento de carga” é recusada em °C, embora seja um valor de temperatura. |
| Impacto | Pode deixar passar leitura de diferença declarada em °C ou recusar leitura legítima. Com GRZ-0002 ou GRZ-0013 o problema não existe. |
| Condições de ocorrência | C4 com temperatura sem GRZ. |
| Evidências | teste: tests/bcct/adversariais-r/contratos.test.ts (V5a e V5b, it.fails); codigo: tools/bcct/bancada/medidas.ts (ehValorDeTemperatura); documento: docs/bcct/coordenacao/revisoes/F2-conferencia-0.3-por-r-b.md (seção 4) |
| Critério de encerramento | Espécie da grandeza declarada, e não deduzida do nome, com teste. |
| Próxima ação | R-A corrige antes do primeiro documento real de incerteza. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | reproduzidos pela R-B e pela sessão integradora |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | Até lá, usar GRZ-0002 para valor e GRZ-0013 para diferença. |
| Histórico | 2026-12-25: Aberto no aceite dos contratos 0.3 (Fase 2 da etapa R). [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0090

**Tabela de sentidos sem versão final e correções da R-B sem segunda conferência**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | PQ-03 |
| Origem | Mensagem do Júlio de 2026-12-25 e correção do PR 161 · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | revisão/governança |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O Júlio informou que o Antigravity acabou. Ficaram pendentes a tabela de sentidos (PQ-03, parte 3 da F2-RB-1) e a segunda conferência do que a sessão integradora corrigiu na parte 2. A sessão integradora já leu o diagnóstico do app; se escrever a tabela, ela deixa de ser independente do que vai avaliar. |
| Impacto | Sem a tabela não há banco sintético conferido contra a literatura, que é o caminho crítico da etapa R (BCCT-16 §5.1). Tudo o que a R-A entregar daqui em diante fica sem revisão cruzada. |
| Condições de ocorrência | Enquanto não houver outra ferramenta ou pessoa na frente R-B. |
| Evidências | documento: docs/bcct/coordenacao/tarefas/F2-rb-2-fila-acumulada.md (tudo o que espera a R-B); documento: docs/bcct/coordenacao/tarefas/F2-rb-1-conferencia-e-fontes.md (parte 3, não iniciada); documento: docs/bcct/coordenacao/revisoes/F2-fontes-rsv0080-rsv0081-por-r-b.md (seção 4) |
| Critério de encerramento | Fila F2-RB-2 conferida, tabela de sentidos entregue e correções conferidas. |
| Próxima ação | Júlio roda a fase 1 da sessão cega da F2-RB-3 com o pacote 3.1; a fase 2 espera nova autorização dele; depois, conferir e apresentar o PR 175 ao Júlio. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | nenhuma |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | A fonte AHRI-210-240-2008 foi aberta só pela R-B: o site não respondeu na segunda conferência.; Esperam a R-B: GRZ-0016 a GRZ-0024, a propagação de incerteza (PR 162) e a atualização de JCGM-101.yaml, que ainda está como alvo; o documento já foi aberto pela R-A. |
| Histórico | 2026-12-25: Aberto na integração dos PRs 160 e 161. [Aberta] · 2026-12-25: PR 162 integrado sem revisão cruzada, por falta de executor na R-B. [Aberta] · 2026-12-25: O Júlio decidiu manter a frente R-B com o Antigravity: o que depende dela é pulado e se acumula na fila F2-RB-2 até ele voltar. [Aberta] · 2026-12-25: O Júlio informou que o Antigravity voltou. A fila passou a listar os documentos que repetem a matriz do diagnóstico, que ele não deve ler antes de entregar a tabela. [Aberta] · 2026-12-31: Fila F2-RB-2 entregue e conferida (PR 175, não integrado). O Júlio definiu que o Claude Code executa toda a Fase 2, com a tabela numa sessão separada e cega, e que o Codex audita. Título anterior: “Antigravity indisponível: tabela de sentidos sem executor e correções sem segunda conferência”. [Aberta] · 2027-01-01: A Coordenação auditou o pacote 1 da sessão cega e apontou quatro falsos aceites no teste de isolamento, reproduzidos pela integração. Pacote 3 montado, à espera de nova conferência e da autorização expressa do Júlio. Sessão não iniciada. [Aberta] · 2027-01-01: A Coordenação concluiu a conferência do pacote 3, e o Júlio informou o pré-teste aprovado no Windows 11. Ele autorizou só a fase 1 da sessão cega, com modelo fixado e esforço máximo High. Pacote 3.1 derivado do 3 com esse ajuste. Sessão não iniciada. [Aberta] |
| Atualizado | 2027-01-01 |

### RSV-0091

**Monte Carlo recusa leituras correlacionadas que não são normais**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | RSV-0048 |
| Origem | Construção da propagação de incerteza (PR 162) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metrologia |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Dois sensores do mesmo instrumento têm erros correlacionados. Quando só o limite de erro é declarado, a distribuição é retangular, e o JCGM 101 só dá a amostragem conjunta para a normal (6.4.8.4, nota 2, p. 24). O código recusa o caso. |
| Impacto | Superaquecimento, subresfriamento e diferenças de temperatura medidos com um só instrumento ficam sem Monte Carlo. A propagação do GUM, de primeira ordem, aceita a correlação. |
| Condições de ocorrência | Entradas com correlação diferente de zero e distribuição retangular, triangular, em U ou t de Student. |
| Evidências | codigo: tools/bcct/bancada/incerteza.ts (propagarMonteCarlo); teste: tests/bcct/bancada/incerteza.test.ts (correlação fora da normal é recusada) |
| Critério de encerramento | Método de amostragem escolhido, com fonte aberta e teste, ou o caso declarado fora do alcance da bancada. |
| Próxima ação | Procurar na literatura metrológica um método para o erro comum do mesmo instrumento. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | — |
| Verificação computacional | a recusa tem teste |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto na integração do PR 162. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0092

**Os valores da máquina sem falha não têm contrato nem fonte**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | RSV-0090 |
| Origem | Construção do gerador do banco sintético (PR 164) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Cada caso simulado soma o efeito da falha aos valores da máquina sem falha. A tabela de sentidos (C3) tem contrato; os valores de partida, não: nada exige fonte, autor ou condição deles. |
| Impacto | Um banco com valores de partida sem fonte herdaria números escolhidos por quem monta a bancada, e o resultado contra o diagnóstico dependeria deles. |
| Condições de ocorrência | Banco sintético com dados reais. Os testes atuais usam só valores fictícios marcados. |
| Evidências | codigo: tools/bcct/bancada/banco.ts (o campo referencias do pedido); documento: docs/bcct/coordenacao/r-a.md (pendências do gerador) |
| Critério de encerramento | Contrato para a máquina sem falha aceito pelo Júlio, com validação e teste, e o gerador aceitando dado real só por ele. |
| Próxima ação | A R-B confere o contrato C8 proposto (fila F2-RB-2, item 10) e busca os valores (item 7); depois, aceite do Júlio. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090 |
| Verificação computacional | o contrato proposto e a ligação com o gerador têm teste |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto na integração do PR 164. [Aberta] · 2026-12-25: Contrato C8 proposto pela R-A e integrado como proposta (PR 171). Recusa documento real até a conferência da R-B e o aceite do Júlio. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0093

**A tabela de sentidos não tem campo para o ponto de operação do ensaio**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | RSV-0092 |
| Origem | Proposta do contrato da máquina sem falha (PR 171) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | A C3 registra expansão, fluido, equipamento e regime, mas não as temperaturas, a umidade e as vazões impostas no ensaio. O C8 exige esses dados da máquina sem falha, e o gerador não tem com o que compará-los. |
| Impacto | A mesma máquina ensaiada a duas temperaturas externas pode ter o efeito de uma somado aos valores da outra, sem aviso. |
| Condições de ocorrência | Tabela real com a mesma máquina em mais de um ponto de operação e sem a diferença escrita em extras. |
| Evidências | codigo: tools/bcct/bancada/contratos/tabela-de-sentidos.schema.json (condicoes, sem ponto de operação); documento: docs/bcct/coordenacao/contratos.md (o que o C8 não resolve) |
| Critério de encerramento | C3 com ponto de operação obrigatório, em versão aceita, e o gerador recusando pontos diferentes, com teste. |
| Próxima ação | R-A propõe na versão 0.4, junto com V1 a V6; até lá, a R-B escreve o ponto em extras, nos dois documentos. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090 |
| Verificação computacional | nenhuma |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-25: Aberto na integração do PR 171. [Aberta] |
| Atualizado | 2026-12-25 |

### RSV-0094

**A propagação de primeira ordem não avisa quando não basta (I3-3)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | I3-3 |
| Origem | Conferência da R-B, fila F2-RB-2 (commit 1b680c4, PR 175) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | O aviso de modelo não linear só aparece quando a incerteza dá zero, e ignora os termos cruzados. No exemplo 9.3 do JCGM 101 a primeira ordem dá 0,0539 mg e o Monte Carlo da norma, 0,0754 mg, sem aviso. |
| Impacto | Incerteza subestimada em silêncio. |
| Condições de ocorrência | Modelo não linear na faixa da incerteza. |
| Evidências | codigo: tools/bcct/bancada/incerteza.ts (falsoZero e curvatura); documento: docs/bcct/coordenacao/revisoes/F2-achados-na-r-a-para-decisao.md (evidência e correção proposta) |
| Critério de encerramento | Aviso, e nenhum intervalo, quando a segunda ordem pesa, com o exemplo 9.3 em teste. |
| Próxima ação | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090 |
| Verificação computacional | reproduzido por teste da R-B; correção ensaiada em cópia descartável |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-31: Aberto com a correção aprovada pelo Júlio, para depois da integração do PR 175. [Planejada] |
| Atualizado | 2026-12-31 |

### RSV-0095

**O gerador inverte sentido, cria falha sem efeito e perde caso por redação (I4-1 a I4-3)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | I4-1, I4-2, I4-3 |
| Origem | Conferência da R-B, fila F2-RB-2 (commit 1b680c4, PR 175) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | I4-1: fração sobre valor de partida negativo inverte o sentido. I4-2: falha cujo efeito não tem número gera caso igual ao sem falha. I4-3: a definição escrita de outro jeito descarta o grupo. |
| Impacto | Caso errado, impossível de acertar ou perdido no banco sintético. |
| Condições de ocorrência | I4-1: magnitude relativa com partida não positiva. I4-2: efeito sem magnitude junto de indicador sem mudança. I4-3: textos diferentes em extras. |
| Evidências | codigo: tools/bcct/bancada/banco.ts (chave, semNumero e montagem do grupo); documento: docs/bcct/coordenacao/revisoes/F2-achados-na-r-a-para-decisao.md (evidência e correção proposta) |
| Critério de encerramento | Os três casos com teste, sem descartar falha medida sem efeito visível. |
| Próxima ação | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090, RSV-0093 |
| Verificação computacional | reproduzido por teste da R-B; correção ensaiada em cópia descartável |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-31: Aberto com a correção aprovada pelo Júlio, para depois da integração do PR 175. [Planejada] |
| Atualizado | 2026-12-31 |

### RSV-0096

**A métrica de acerto aceita falha repetida no vocabulário (I9-1)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | I9-1 |
| Origem | Conferência da R-B, fila F2-RB-2 (commit 1b680c4, PR 175) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | média (proposta na abertura do cartão) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Com a mesma falha declarada duas vezes, o limite de k é contornado. |
| Impacto | Acerto garantido sem mérito. |
| Condições de ocorrência | Vocabulário declarado com repetição. |
| Evidências | codigo: tools/bcct/bancada/metricas.ts (limite de k); documento: docs/bcct/coordenacao/revisoes/F2-achados-na-r-a-para-decisao.md (evidência e correção proposta) |
| Critério de encerramento | Vocabulário com repetição recusado, com teste. |
| Próxima ação | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090 |
| Verificação computacional | reproduzido por teste da R-B; correção ensaiada em cópia descartável |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-31: Aberto com a correção aprovada pelo Júlio, para depois da integração do PR 175. [Planejada] |
| Atualizado | 2026-12-31 |

### RSV-0097

**O contrato C8 aceita valor impossível e conversão errada, e recusa conversão certa (C8-1 a C8-6)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | C8-1, C8-2, C8-3, C8-4, C8-5, C8-6 |
| Origem | Conferência da R-B, fila F2-RB-2 (commit 1b680c4, PR 175) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | metodologia de validação |
| Prioridade | alta (proposta na abertura do cartão) |
| Estado | Planejada |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Passam pressão absoluta negativa, umidade relativa acima de 1, unidade desconhecida sem conversão e erro de conversão grande com expoente ou inteiro. É recusado arredondamento correto. |
| Impacto | Valor de partida errado poderia entrar no banco sintético. O contrato é proposta e recusa documento real. |
| Condições de ocorrência | Documento C8. |
| Evidências | codigo: tools/bcct/bancada/contratos.ts (maquina e conferirConversao); documento: docs/bcct/coordenacao/revisoes/F2-achados-na-r-a-para-decisao.md (evidência e correção proposta) |
| Critério de encerramento | Os seis casos com teste, e os 22 valores da máquina sem falha ainda aceitos. |
| Próxima ação | Corrigir em PR próprio depois da integração do PR 175, com teste escrito antes; auditoria do Codex. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0090, RSV-0092 |
| Verificação computacional | reproduzido por teste da R-B; correção ensaiada em cópia descartável |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-31: Aberto com a correção aprovada pelo Júlio, para depois da integração do PR 175. [Planejada] |
| Atualizado | 2026-12-31 |

### RSV-0098

**Unidade desconhecida passa no contrato C4 e dá erro cru na leitura (I3-4)**

| Campo | Valor |
|---|---|
| IDs históricos e relacionados | I3-4 |
| Origem | Conferência da R-B, fila F2-RB-2 (commit 1b680c4, PR 175) · 2026-12-25 · etapa R · procedência: repositório |
| Categoria | software/compilador |
| Prioridade | baixa (proposta na abertura do cartão) |
| Estado | Aberta |
| Programa | Fase 1 (registro e ferramentas) |
| Descrição | Um C4 válido, sem GRZ e com unidade que o validador não converte, gera erro interno que não diz qual entrada falhou. |
| Impacto | Mensagem confusa; nenhum número errado. |
| Condições de ocorrência | C4 com grz nulo e unidade fora de unidades.ts. |
| Evidências | codigo: tools/bcct/bancada/incerteza.ts (daLeitura); documento: docs/bcct/coordenacao/revisoes/F2-achados-na-r-a-para-decisao.md (evidência e correção proposta) |
| Critério de encerramento | C4 recusa a unidade desconhecida, com mensagem, na versão 0.4. |
| Próxima ação | Incluir na versão 0.4 dos contratos. |
| Etapa prevista | Fase 2 da etapa R |
| Responsável | Júlio (decisão) |
| Dependências | RSV-0088 |
| Verificação computacional | reproduzido por teste da R-B |
| Validação empírica | nenhuma |
| Revisão humana | nenhuma (R0) |
| Autorização de uso | não se aplica |
| Reverificação | nenhuma registrada |
| Limitações residuais | — |
| Histórico | 2026-12-31: Aberto. Fica para a versão 0.4 dos contratos. [Aberta] |
| Atualizado | 2026-12-31 |
