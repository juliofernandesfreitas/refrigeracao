# Base de teoria do app

Aqui fica toda a teoria técnica que o app deve levar em conta: normas, apostilas, tabelas de fabricante, regras de campo do Júlio. Cada assunto vira uma **ficha** curta, com a fonte e o que ela muda (ou não) nos cálculos.

**Regra de ouro:** nenhuma fórmula, faixa ou limite do código muda só porque entrou teoria nova. A ficha aponta o impacto, o Júlio aprova, e só então o código é alterado (com teste).

## Diretriz científica e BCCT

Desde 2026-12-09 vale a [diretriz científica estratégica](../bcct/BCCT-00-DIRETRIZ-CIENTIFICA-ESTRATEGICA.md): a base de conhecimento busca máxima profundidade e abrangência, sem limite artificial, com rigor de fontes (resposta de IA nunca é fonte; a fonte mais recente não é automaticamente a melhor; sem percentual fictício de completude). As fichas desta pasta continuam sendo a camada de **decisão**: é por elas que o conhecimento chega ao código, pela regra de ouro. A organização científica, os planos de pesquisa (Programa A e Programa B) e a arquitetura estão em [`docs/bcct/`](../bcct/README.md). Resumo das regras no [`CLAUDE.md`](../../CLAUDE.md).

## Como mandar material

Mande no thread "Reunir teoria técnica do app", do jeito que for mais fácil:

- **PDF, foto de página ou tabela:** anexe e diga de onde é (livro, fabricante, norma, curso).
- **Regra de campo sua:** escreva como falaria para um ajudante. Ex.: "em câmara de congelado com VET, SA no evaporador eu deixo entre 4 e 6 K".
- **Correção:** diga qual número do app está errado e qual é o certo (veja [regras-em-uso.md](regras-em-uso.md)).

Não precisa organizar nada. Eu leio, resumo numa ficha, comparo com o que o app já faz e digo se muda algum cálculo.

## Arquivos

| Arquivo | O que tem |
|---|---|
| [INDEX.md](INDEX.md) | Índice mestre dos 6 blocos de teoria: ficha, especificação e o que cada um muda no código |
| [regras-em-uso.md](regras-em-uso.md) | Todo número e fórmula que o app usa hoje, com a fonte e onde está no código |
| [fontes.md](fontes.md) | Lista das referências (normas, apostilas, fabricantes) |
| [pendencias.md](pendencias.md) | Pontos a confirmar e teoria que ainda falta para as próximas etapas |
| [carga-termica/](carga-termica/) | Especificações longas de carga térmica, adegas e seleção de equipamentos |
| [fichas/](fichas/) | Uma ficha por assunto; modelo em [fichas/_modelo.md](fichas/_modelo.md) |

Os originais (PDFs, fotos) ficam na pasta do projeto, em `teoria/originais/`, e não no repositório.

## Situação das fichas

| Situação | Significado |
|---|---|
| Recebida | Material chegou, ainda não comparado com o app |
| Analisada | Comparada com o app; impacto descrito, aguardando o Júlio |
| Aprovada | Júlio aprovou a mudança; falta aplicar no código |
| Aplicada | Já está no app (com versão e PR) |
| Só referência | Não muda cálculo; serve de consulta ou texto de ajuda |

## Índice de fichas

| # | Assunto | Fonte | Situação |
|---|---|---|---|
| [F-001](fichas/F-001-expansao-vet-orificio.md) | Dispositivos de expansão (VET, orifício, VEE) e catálogo Danfoss/Elgin | Texto do Júlio, conferido com catálogos Danfoss e Elgin | Aplicada (P1, P3, P5, P6, P7) |
| [F-002](fichas/F-002-carga-termica-camara.md) | Carga térmica de câmara: produto, respiração, cargas internas, degelo e fechamento (Bloco 5) | Bloco 5 do Júlio (ASHRAE Refrigeration Ch. 19 e 24) | Aplicada (domínio, sem tela) |
| F-003 a F-006 | Blocos 1 a 4 | Em PRs abertos; ver [INDEX.md](INDEX.md), seção 3 | Analisada |
| [F-007](fichas/F-007-adegas-selecao-equipamentos-normas.md) | Adegas, seleção de equipamentos, condensação em vidros e normas (Bloco 6) | Bloco 6 do Júlio (Heatcraft, ABNT, ANVISA, RTCBMRS) | Analisada |
