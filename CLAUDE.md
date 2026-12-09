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
| `docs/bcct/` | Base de Conhecimento Científico e Técnico (BCCT): diretriz, auditoria, taxonomia, planos, arquitetura. Índice em [`docs/bcct/README.md`](docs/bcct/README.md) |

## Comandos

```bash
npm install
npm test            # vitest
npm run dev         # servidor local
npm run build       # tsc + build de produção
npm run tabelas     # regenera a tabela de saturação (precisa do CoolProp)
```

## Diretriz científica estratégica (permanente)

Texto completo e onde cada ponto virou regra: [`docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md`](docs/bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md). Resumo do que vale sempre:

1. **Objetivo:** máxima profundidade científica, máxima abrangência multidisciplinar, máximo rigor técnico e expansão permanente do conhecimento. “Projeto 3 PhDs” foi só uma metáfora e **nunca** é um limite. Nenhuma disciplina é “suficiente” ou “esgotada”.
2. **Conhecimento antes da funcionalidade.** A base cresce também onde o app ainda não tem função. A enciclopédia para o usuário está aprovada como conceito, para depois.
3. **Dois programas, um registro.** Programa A, consolidação do que o app já usa ([BCCT-07](docs/bcct/BCCT-07-PLANO-DE-PESQUISA.md), 30 perguntas). Programa B, expansão enciclopédica ([BCCT-11](docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md)). Os dois usam os mesmos IDs e o mesmo padrão ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md)).
4. **Taxonomia** em 50 disciplinas ([BCCT-09](docs/bcct/BCCT-09-TAXONOMIA-CIENTIFICA-ENCICLOPEDICA.md)); cada conceito segue o perfil de 28 aspectos ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §11).
5. **Fontes:** priorizar literatura acadêmica, livros, teses, artigos revisados por pares, normas, bases científicas, resultados experimentais e manuais de fabricante. Avaliar metodologia, evidência, domínio de validade, condições experimentais e aplicabilidade. **A fonte mais recente não é automaticamente a melhor.**
6. **IA nunca é fonte.** Nenhuma resposta de IA (inclusive desta sessão) é fonte científica. Valor, página, norma ou DOI vindo de IA só entra depois de conferido na fonte. **Concordância entre IAs não é validação.** Nunca inventar referência, página ou valor: escreva “a confirmar”.
7. **Natureza do conhecimento:** classificar como consolidado, modelo aproximado, correlação empírica, heurística de campo, hipótese, controverso, pesquisa emergente ou não validado ([BCCT-06](docs/bcct/BCCT-06-PADRAO-DE-DOCUMENTACAO.md), §3.6).
8. **Direitos autorais:** citar e parafrasear; não reproduzir tabelas e textos de normas, handbooks e livros ([BCCT-11](docs/bcct/BCCT-11-PLANO-DE-EXPANSAO-ENCICLOPEDICA.md), §3.7).
9. **Sem percentual fictício.** Cobertura científica é descrita por níveis e listas ([BCCT-10](docs/bcct/BCCT-10-MATRIZ-DE-COBERTURA-CIENTIFICA.md)), nunca por “% da disciplina”. Razões sobre conjuntos finitos do próprio app só com o denominador escrito.
10. **Arquitetura** ([BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md)): a complexidade fica no build; o celular recebe pacotes compactos sob demanda. Nada da base entra no bundle principal. Referência de desempenho: Galaxy S25 Ultra a 120 Hz (8,33 ms por quadro), sem esquecer aparelhos mais simples. Evitar complexidade desnecessária.

## Regra de ouro

Nenhuma fórmula, faixa ou limite do código muda só porque entrou teoria nova. A ficha (`docs/teoria/fichas/`) aponta o impacto, **o Júlio aprova**, e só então o código muda, com teste. O Programa B nunca altera o código: o que ele encontrar vira achado ou lacuna do Programa A.

## Etapa atual (desde 2026-12-09)

Etapa de **revisão arquitetural e documentação científica**. Até o Júlio liberar a próxima etapa:

- não implementar funcionalidades novas;
- não alterar algoritmos, fórmulas ou regras de diagnóstico;
- trabalhar nos documentos da BCCT e na arquitetura proposta.

## Ecossistema de Adegas: pausado

A implementação do Ecossistema de Adegas está **pausada**. O plano do [PR #92](https://github.com/juliofernandesfreitas/refrigeracao/pull/92) fica **intacto**: não editar, não descartar. A retomada depende do núcleo da arquitetura e do motor universal de inferência ([BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §15 e §16), não da conclusão da pesquisa.

## Convenções

- Textos, documentos e interface em português do Brasil. Unidades SI, vírgula decimal, pressão absoluta em kPa nos cálculos, K para diferenças de temperatura.
- IDs da BCCT: domínios do app (`TER-001`, `CTE-009`…), apoio (`ACH`, `LAC`, `PQ`, `VAL`, `F-nnn`), taxonomia (`TX-nn.m`) e os tipos novos (`CPT`, `EQ`, `MOD`, `PRP`, `RIN`, `CV`…). Um ID nunca é reaproveitado. Regras no [BCCT-04](docs/bcct/BCCT-04-INDICE-MESTRE-CIENTIFICO.md) e no [BCCT-12](docs/bcct/BCCT-12-ARQUITETURA-DE-CONSUMO-DO-CONHECIMENTO.md), §4.
- Documento da BCCT revisado ganha uma linha no “Histórico de revisões”; o texto anterior importante fica citado ali.
- Antes de dizer que algo está pronto: `npm test` passando, e `npm run build` quando o código mudar.
