# BCCT · Base de Conhecimento Científico e Técnico

Índice dos documentos. Regras permanentes resumidas no [`CLAUDE.md`](../../CLAUDE.md) da raiz.

## Documentos

| Doc | Título | O que responde | Situação |
|---|---|---|---|
| [00](BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md) | Diretriz científica estratégica | O que o Júlio determinou, e onde cada ponto virou regra | Diretriz em vigor |
| [01](BCCT-01-AUDITORIA-CIENTIFICA.md) | Auditoria científica | O que está certo, errado ou frágil no app hoje (26 achados) | Aprovada como diagnóstico inicial |
| [02](BCCT-02-INVENTARIO-DE-CONHECIMENTO.md) | Inventário do conhecimento | Os 130 itens que o código usa, com fonte, código, teste e classificação | Revisado (1.1) |
| [03](BCCT-03-MAPA-DE-LACUNAS.md) | Mapa de lacunas | O que o app ainda não sabe (34 lacunas) | Revisado (1.1) |
| [04](BCCT-04-INDICE-MESTRE-CIENTIFICO.md) | Índice mestre | Regras de ID e índices cruzados | Revisado (1.1) |
| [05](BCCT-05-ARQUITETURA-DO-CONHECIMENTO.md) | Arquitetura do conhecimento | Rastreabilidade, governança, ciclo de vida, revisão externa | Revisado (1.1) |
| [06](BCCT-06-PADRAO-DE-DOCUMENTACAO.md) | Padrão de documentação | Como escrever, classificar e citar; perfil de 28 aspectos | Revisado (1.1) |
| [07](BCCT-07-PLANO-DE-PESQUISA.md) | Plano de pesquisa · **Programa A** | As 30 perguntas para consolidar o que o app usa | Revisado (1.1) |
| [08](BCCT-08-MATRIZ-DE-VALIDACAO.md) | Matriz de validação | Como cada item é e deve ser validado | Revisado (1.1) |
| [09](BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md) | Taxonomia científica enciclopédica | O mapa das 50 disciplinas, desdobradas | Proposta |
| [10](BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md) | Matriz de cobertura e Observatório | O que a base tem de cada disciplina, sem percentuais | Proposta |
| [11](BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md) | Plano de expansão · **Programa B** | Como pesquisar todas as disciplinas, com rigor e sem limite | Proposta |
| [12](BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md) | Arquitetura de consumo | Como a base cresce e chega ao celular sem pesar | Proposta |

## Ordem de leitura sugerida

1. **00** (a diretriz) e **01** (o diagnóstico de partida).
2. **09**, **10**, **11** e **12**: a expansão proposta nesta etapa.
3. **06** (o padrão), quando for escrever ou revisar uma entrada.
4. Os demais como referência.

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
                      │
        regra de ouro → código e testes do app
```

## Nesta etapa

Nenhum arquivo de código, dado, fórmula ou regra de diagnóstico foi alterado. O registro legível por máquina e os motores propostos no BCCT-12 ainda não existem. A implementação do Ecossistema de Adegas está pausada, com o plano do PR #92 preservado.
