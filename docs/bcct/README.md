# BCCT · Base de Conhecimento Científico e Técnico

Índice dos documentos. Regras permanentes resumidas no [`CLAUDE.md`](../../CLAUDE.md) da raiz.

## Documentos

| Doc | Título | O que responde | Situação |
|---|---|---|---|
| [00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) | Diretriz científica estratégica | O que o Júlio determinou, e onde cada ponto virou regra. Versão 1 (seção 1), segunda diretriz (seção 4) e aprovação com autorização da Fase 1 (seção 7) | Diretriz em vigor (versões 1, 2 e 3) |
| [01](BCCT-01-AUDITORIA-CIENTIFICA.md) | Auditoria científica | O que está certo, errado ou frágil no app hoje (26 achados na auditoria inicial e o ACH-27, de 2026-12-23) | Aprovada como diagnóstico inicial |
| [02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) | Inventário do conhecimento | Os 130 itens que o código usa, com fonte, código, teste e classificação | Revisado (1.2) |
| [03](BCCT-03-MAPA-DE-LACUNAS.md) | Mapa de lacunas | O que o app ainda não sabe (34 lacunas) | Revisado (1.1) |
| [04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) | Índice mestre | Regras de ID (sem limite de quantidade) e índices cruzados | Revisado (2.3) |
| [05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) | Arquitetura do conhecimento | Rastreabilidade, governança, ciclo de vida, revisão externa | Revisado (2) |
| [06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md) | Padrão de documentação | Como escrever, classificar e citar; perfil de 28 aspectos; estados e relação causal | Revisado (2.1) |
| [07](BCCT-07-PLANO-DE-PESQUISA.md) | Plano de pesquisa · **Programa A** | As 30 perguntas para consolidar o que o app usa | Revisado (1.1); sem mudança na revisão 2 |
| [08](BCCT-08-MATRIZ-DE-VALIDACAO.md) | Matriz de validação | Como cada item é e deve ser validado; verificação × validação | Revisado (2.1); metas provisórias (P-08) |
| [09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) | Taxonomia científica enciclopédica | O mapa das 58 disciplinas e 542 subdisciplinas, desdobradas sem grau máximo | Aprovada (versão 2.1) |
| [10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) | Matriz de cobertura e Observatório | Estados do conhecimento, cobertura por disciplina, oportunidades e indicadores, sem percentuais | Proposta (versão 2.3) |
| [11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) | Plano de expansão · **Programa B** | Como pesquisar todas as disciplinas, com rigor e sem limite; ciclos pelas prioridades; descoberta de aplicações | Aprovado (versão 2.1) |
| [12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) | Arquitetura de consumo | Como a base cresce e chega ao celular sem pesar; respostas ARQ-01 a ARQ-10; motor universal de inferência | Aprovada (versão 2.4); etapas J, K e K+ (com a complementação final) executadas |
| [13](BCCT-13-RELATORIO-DA-SEGUNDA-REVISAO.md) | Relatório da segunda revisão | O que foi aceito, recusado ou modificado da revisão do ChatGPT; inconsistências; pendências; próxima etapa | Avaliado (1.1): decisões e autorização da Fase 1 |
| [14](BCCT-14-RELATORIO-DA-FASE-1.md) | Relatório da Fase 1 | O que cada etapa da Fase 1 (J, K, L, R) a consolidação K+ e a complementação final da K+ entregaram: arquivos, testes, resultados, limitações e critérios de aceitação | Etapas J, K, K+ (com a complementação final) e L apresentadas; R não iniciada, à espera da aprovação da L |
| [15](BCCT-15-QUADRO-DE-RESSALVAS.md) | Quadro de Ressalvas Científicas e Técnicas | Registro permanente das ressalvas de auditoria, revisão e etapa (achados, limitações, riscos, lacunas, verificações pendentes e correções), com cartões, estados, evidências e histórico; [quadro](ressalvas/quadro.md) e [painel](ressalvas/painel.html) gerados | Aprovado em 2026-12-23 (versão 1.3, depois da auditoria externa); [proposta da RSV-0073](BCCT-15-PROPOSTA-RSV-0073.md) implementada (opção B); atualizado a cada auditoria, revisão e etapa |
| [16](BCCT-16-PROTOCOLO-MULTIAGENTE.md) | Protocolo multiagente e plano da etapa R | Como Claude Code, Antigravity e ChatGPT trabalham na BCCT: base, branches, divisão, contratos, revisão cruzada; [estado corrente](coordenacao/ESTADO.md) | Fase 0 aceita e Fase 1 aberta (2026-12-25) |

## Registro legível por máquina

Os dados da base ficam em [`bcct/`](../../bcct/README.md), na raiz do repositório: esquemas JSON (etapa J) e as entradas reais do piloto (etapa K, consolidadas na K+ e na complementação final da K+). Os documentos desta pasta são a governança; o registro é o que o compilador lê ([BCCT-12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §5).

## Ordem de leitura sugerida

1. **00** (a diretriz) e **01** (o diagnóstico de partida).
2. **13** (o relatório da segunda revisão), depois **09**, **10**, **11** e **12**: a expansão proposta.
3. **14** (o relatório da Fase 1), para ver o que já virou infraestrutura.
4. **06** (o padrão) e [`bcct/README.md`](../../bcct/README.md), quando for escrever ou revisar uma entrada.
5. Os demais como referência.

## Como os documentos se ligam

```text
                 Diretriz (00)
                      │
        ┌─────────────┴─────────────┐
   Programa A                   Programa B
   auditoria (01)               taxonomia (09)
   inventário (02)              cobertura (10)
   lacunas (03)                 expansão (11)
   perguntas (07)                    │
   validação (08)                    │
        └─────────────┬─────────────┘
          um só registro e um só padrão
          IDs (04) · padrão (06)
          arquitetura (05 rastreabilidade, 12 consumo)
          relatório da 2.ª revisão (13) · Fase 1 (14)
                      │
        regra de ouro → código e testes do app
```

## Nesta etapa

Na Fase 1, o código do app mudou na correção do ACH-27, aprovada pelo Júlio em 2026-12-23: a apresentação da pontuação do diagnóstico (BCCT-14 §6.10); nenhum dado, fórmula ou regra de diagnóstico mudou. Depois da auditoria externa do Quadro de Ressalvas, mudou também o título do cartão de resultado do diagnóstico (BCCT-14 §6.13). A etapa J da Fase 1 criou a infraestrutura do registro legível por máquina ([`bcct/`](../../bcct/README.md): esquemas e validador), a etapa K, o piloto com as primeiras entradas reais e o compilador, a etapa K+ consolidou o compilador e os registros depois de uma auditoria externa, e a complementação final da K+ acrescentou domínios de validade estruturados, procedência verificada das implementações, identidade semântica das grandezas, cobertura efetiva da validação e as classes de comparação, e a etapa L corrigiu os achados da auditoria final da K+, levou a taxonomia ao registro como dado gerado e criou o Observatório ([`observatorio/`](observatorio/resumo.md): 21 indicadores, 12 alertas, 58 páginas de disciplina, fila de pesquisa, histórico e [painel HTML](observatorio/painel.html)) (relatório no [BCCT-14](BCCT-14-RELATORIO-DA-FASE-1.md)). Todas as entradas estão em A0: nenhuma foi autorizada para uso operacional. Os motores propostos no BCCT-12 ainda não existem. A implementação do Ecossistema de Adegas está pausada, com o plano do PR #92 preservado. As ressalvas de todas as auditorias até o ACH-27 estão no [Quadro de Ressalvas](BCCT-15-QUADRO-DE-RESSALVAS.md), que não autoriza correção nenhuma.
