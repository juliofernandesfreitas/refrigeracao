# CLAUDE.md · Orientação permanente do repositório

Leia antes de qualquer trabalho neste repositório. Vale para toda sessão, de qualquer IA.

## O projeto

App de campo para técnicos de refrigeração e ar-condicionado: diagnóstico, tabela P×T, equalização, carga térmica, seleção de equipamentos, controladores, vácuo e simulador. PWA em Preact + Vite + TypeScript, empacotado para Android com Capacitor; funções de IA em `netlify/ia/`. Funciona sem internet. O dono do projeto e responsável técnico é o **Júlio**.

| Pasta | O que tem |
|---|---|
| `src/core/` | Cálculos e regras, sem interface |
| `src/ui/` | Telas (Preact) |
| `src/data/`, `assets/controladores/` | Dados (tabelas, catálogos) |
| `netlify/ia/` | Funções de IA |
| `tests/` | Testes (vitest) e fixtures |
| `tools/` | Geradores de tabelas e medições |
| `docs/teoria/` | Fichas de teoria, regras em uso, fontes, pendências |
| `bcct/` | Registro científico da BCCT, legível por máquina: esquemas JSON em `bcct/esquemas/` (etapa J); entradas reais do piloto (etapa K), consolidadas na etapa K+ (escopo de validação, registro de revisão, tolerâncias com tipo, evidências estruturadas) e na complementação final da K+ (domínios de validade, procedência das implementações, identidade semântica das grandezas, cobertura demonstrada, classes de comparação). Taxonomia gerada do BCCT-09 em `bcct/taxonomia/` (etapa L). Validador, compilador, implementações de referência e Observatório em `tools/bcct/`, testes em `tests/bcct/`. Guia em [`bcct/README.md`](bcct/README.md) |
| `docs/bcct/` | Base de Conhecimento Científico e Técnico (BCCT): diretriz, auditoria, taxonomia, planos, arquitetura, relatório da segunda revisão (BCCT-13), relatório da Fase 1 (BCCT-14), o Observatório gerado (`docs/bcct/observatorio/`, com o `painel.html`) e o Quadro de Ressalvas (BCCT-15: cartões em `docs/bcct/ressalvas/cartoes/`, quadro e painel gerados em `docs/bcct/ressalvas/`). Índice em [`docs/bcct/README.md`](docs/bcct/README.md) |

## Comandos

```bash
npm install
npm test            # vitest
npm run dev         # servidor local
npm run build       # tsc + build de produção
npm run tabelas     # regenera a tabela de saturação (precisa do CoolProp)
npm run bcct        # valida e compila o registro científico (bcct/) e roda os casos CV; também roda no npm test
npm run bcct:gerar  # regenera a taxonomia (bcct/taxonomia/), o Observatório (docs/bcct/observatorio/) e o Quadro de Ressalvas (docs/bcct/ressalvas/), medindo os testes
```

## Diretriz científica estratégica (permanente)

Texto completo e onde cada ponto virou regra: [`docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md`](docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) (versão 1 na seção 1; segunda diretriz, de 2026-12-09, na seção 4). Resumo do que vale sempre:

1. **Objetivo:** máxima profundidade científica, máxima abrangência multidisciplinar, máximo rigor técnico e expansão permanente do conhecimento. “Projeto 3 PhDs” foi só uma metáfora e **nunca** é um limite. Nenhuma disciplina é “suficiente” ou “esgotada”.
2. **Conhecimento antes da funcionalidade.** A base cresce também onde o app ainda não tem função. A pesquisa não serve só para corrigir ou criar funções: fundamentos físicos, matemáticos, científicos e interdisciplinares sem aplicação no app também são prioridade, sem limites artificiais (terceira mensagem, [BCCT-00](docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) §7). A enciclopédia vai ficar **dentro do app** (P-04), para depois.
3. **Dois programas, um registro.** Programa A, consolidação do que o app já usa ([BCCT-07](docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md), 30 perguntas). Programa B, expansão enciclopédica ([BCCT-11](docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)). Os dois usam os mesmos IDs e o mesmo padrão ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md)).
4. **Taxonomia** em 58 disciplinas, número que é ponto de partida e não teto, com profundidade aberta (D4, D5, D6… sem último grau) ([BCCT-09](docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md)). As 58 disciplinas e as 542 subdisciplinas, inclusive TX-51 a TX-58, foram aprovadas pelo Júlio em 2026-12-09 (P-01); os números descrevem o mapa atual e não são limites. Cada conceito segue o perfil de 28 aspectos ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11).
5. **Fontes:** priorizar literatura acadêmica, livros, teses, artigos revisados por pares, normas, bases científicas, resultados experimentais e manuais de fabricante. Avaliar metodologia, evidência, domínio de validade, condições experimentais e aplicabilidade. **A fonte mais recente não é automaticamente a melhor.**
6. **IA nunca é fonte.** Nenhuma resposta de IA (inclusive desta sessão) é fonte científica. Valor, página, norma ou DOI vindo de IA só entra depois de conferido na fonte. **Concordância entre IAs não é validação.** Nunca inventar referência, página ou valor: escreva “a confirmar”.
7. **Natureza do conhecimento:** classificar como consolidado, modelo aproximado, correlação empírica, heurística de campo, hipótese, controverso, pesquisa emergente ou não validado ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6).
8. **Direitos autorais:** citar e parafrasear; não reproduzir tabelas e textos de normas, handbooks e livros ([BCCT-11](docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §3.7).
9. **Sem percentual fictício.** Cobertura científica é descrita por níveis e listas ([BCCT-10](docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)), nunca por “% da disciplina”. Razões sobre conjuntos finitos do próprio app só com o denominador escrito. Os estados do conhecimento são seis eixos que não se somam (mapa, conteúdo, validação científica, execução, autorização, uso): **maturidade documental não é conhecimento validado**.
10. **Arquitetura** ([BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md)): a complexidade fica no build; o celular recebe pacotes compactos sob demanda. Nada da base entra no bundle principal. Referência de desempenho: Galaxy S25 Ultra a 120 Hz (8,33 ms por quadro), sem esquecer aparelhos mais simples. Evitar complexidade desnecessária. Estimativa de desempenho nunca é apresentada como medição.
11. **Prioridades científicas (segunda diretriz).** O Programa B concentra esforço em 22 áreas, que correspondem a 30 disciplinas marcadas no [BCCT-09](docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md), §2: termodinâmica (clássica, estatística e avançada), engenharia frigorífica, propriedades e equações de estado, fluidos refrigerantes, calor e massa, mecânica dos fluidos, multifásico, matemática, modelagem, diagnóstico de falhas, psicrometria, engenharia do conhecimento, IA aplicada, probabilidade e estatística, métodos numéricos, simulação, metrologia e instrumentação, elétrica e eletrônica, controle e automação, tribologia, materiais e engenharia mecânica. A expansão de TX-45 (segurança) não é prioridade, mas **os requisitos de segurança e as falhas críticas do Programa A continuam com precedência** (LAC-01, PQ-17).
12. **Verificação não é validação.** V1 a V3 verificam (o código faz o que a fonte diz); V4, V5 e o eixo VC validam (o resultado corresponde à realidade). Comparar um motor novo com o diagnóstico atual em modo sombra é **teste de regressão**. Pontuação heurística nunca é apresentada como probabilidade calibrada.
13. **Descoberta de aplicações.** Toda investigação termina com “isto abre alguma aplicação?”; a resposta vira oportunidade `OPO` ([BCCT-11](docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §15), que nunca é implementada sem aprovação.

## Regra de ouro

Nenhuma fórmula, faixa ou limite do código muda só porque entrou teoria nova. A ficha (`docs/teoria/fichas/`) aponta o impacto, **o Júlio aprova**, e só então o código muda, com teste. O Programa B nunca altera o código: o que ele encontrar vira achado ou lacuna do Programa A. Heurística não validada só orienta decisão operacional com autorização específica do Júlio, natureza explícita e limites de aplicação (P-07). Informação legada com inconsistência conhecida não é tratada como confiável: a pendência vai para o Programa A ([BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.6).

## Etapa atual (desde 2026-12-09)

Etapa de **revisão arquitetural e documentação científica**, agora com a **Fase 1 de execução autorizada** (terceira mensagem, [BCCT-00](docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) §7; [BCCT-13](docs/bcct/BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md) §6.8): etapas **J, K, L e R, nessa ordem, uma por vez**. Ao fim de cada uma, apresentar ao Júlio os arquivos criados, os testes executados, os resultados, as limitações e os critérios de aceitação atendidos, e **não começar a seguinte sem essa apresentação**. Situação: **J, K e K+ (consolidação da K depois de auditoria externa, com a complementação final) executadas e apresentadas ([BCCT-14](docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §2 a §5); L (correções da auditoria final da K+, taxonomia no registro e Observatório em [`docs/bcct/observatorio/`](docs/bcct/observatorio/resumo.md)) executada, apresentada (§6) e aprovada em 2026-12-25; R em andamento, por fases do [BCCT-16](docs/bcct/BCCT-16-PROTOCOLO-MULTIAGENTE.md): Fase 0 aceita e Fase 1 (contratos) encerrada em 2026-12-25, com o aceite do Júlio; Fase 2 (bancada, fontes e oráculos, em paralelo) aberta no mesmo dia, com os contratos 0.3 aceitos e, desde 2026-12-31, com toda a execução a cargo do Claude Code, a tabela da PQ-03 numa sessão separada e cega (RSV-0090) e a auditoria com o Codex; as fases 3 e 4 não foram liberadas.** Estado corrente da etapa R e decisões pendentes: [`docs/bcct/coordenacao/ESTADO.md`](docs/bcct/coordenacao/ESTADO.md). Os relatórios do Observatório e a taxonomia em `bcct/taxonomia/` são gerados: regenere com `npm run bcct:gerar`, nunca edite à mão.

Até o Júlio liberar outras etapas:

- não implementar funcionalidades novas;
- não alterar algoritmos, fórmulas ou regras de diagnóstico;
- não alterar interfaces;
- a Fase 1 não toca o app: só `bcct/`, `tools/bcct/`, `tests/bcct/` e os documentos. As exceções aprovadas são duas, ambas de 2026-12-23: o título do cartão de resultado do diagnóstico, que passou a “Hipóteses de diagnóstico” (RSV-0045; [BCCT-14](docs/bcct/BCCT-14-RELATORIO-DA-FASE-1.md), §6.13), e a correção do ACH-27 (§6.10). A do ACH-27 mudou só a apresentação da pontuação do diagnóstico: o índice heurístico de −1 a +1, em `src/core/indiceHeuristico.ts`. O motor não mudou. As etapas M, N, O, P, Q e S do [BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §16, continuam sem aprovação;
- não recriar componentes que já existem e não reformular o planejamento em geral, salvo impedimento arquitetural real.

## Quadro de Ressalvas (permanente)

O [Quadro de Ressalvas Científicas e Técnicas](docs/bcct/BCCT-15-QUADRO-DE-RESSALVAS.md) (BCCT-15), aprovado pelo Júlio em 2026-12-23, é o registro permanente das ressalvas de auditoria, revisão e etapa: achados, limitações, riscos, dívidas técnicas, lacunas, verificações pendentes e correções feitas. Ele é separado do quadro de ideias, que são os relatos do app enviados como chamados no GitHub.

- **Atualize o quadro a cada auditoria, revisão e etapa** (BCCT-15 §5). Antes de criar um cartão `RSV-nnnn`, procure o mesmo problema. Preserve os IDs originais em `ids_relacionados` e acrescente o evento no histórico. Nunca apague um cartão resolvido. Depois, rode `npm run bcct:gerar` e `npm test`.
- O quadro não autoriza correção: cartão aberto não vira funcionalidade sem aprovação do Júlio.
- Correção feita vai para “Corrigida — aguardando reverificação”. Só sobe para “reverificada” com reverificação humana ou procedimento independente aprovado, com data. Conferência por IA nunca conta.
- Mudar um cartão nunca altera validação, revisão ou autorização de uma entrada do registro.

## Ecossistema de Adegas: pausado

A implementação do Ecossistema de Adegas está **pausada**. O plano do [PR #92](https://github.com/juliofernandesfreitas/refrigeracao/pull/92) fica **intacto**: não editar, não descartar. A retomada depende do núcleo da arquitetura e do motor universal de inferência ([BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §15 e §16), não da conclusão da pesquisa.

## Convenções

- Textos, documentos e interface em português do Brasil. Unidades SI, vírgula decimal, pressão absoluta em kPa nos cálculos, K para diferenças de temperatura.
- IDs da BCCT: domínios do app (`TER-001`, `CTE-009`…), apoio (`ACH`, `LAC`, `PQ`, `VAL`, `F-nnn`), taxonomia (`TX-nn.m`) e os tipos novos (`CPT`, `EQ`, `MOD`, `PRP`, `RIN`, `CAU`, `CV`, `OPO`…). Um ID nunca é reaproveitado. A largura do número é mínima, não máxima (`EQ-9999` → `EQ-10000`), e a ordenação é numérica. Regras no [BCCT-04](docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md) e no [BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.
- Documento da BCCT revisado ganha uma linha no “Histórico de revisões”; o texto anterior importante fica citado ali.
- Antes de dizer que algo está pronto: `npm test` passando, e `npm run build` quando o código mudar.
