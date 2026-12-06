# Base de teoria do app

Aqui fica toda a teoria técnica que o app deve levar em conta: normas, apostilas, tabelas de fabricante, regras de campo do Júlio. Cada assunto vira uma **ficha** curta, com a fonte e o que ela muda (ou não) nos cálculos.

**Regra de ouro:** nenhuma fórmula, faixa ou limite do código muda só porque entrou teoria nova. A ficha aponta o impacto, o Júlio aprova, e só então o código é alterado (com teste).

## Como mandar material

Mande no thread "Reunir teoria técnica do app", do jeito que for mais fácil:

- **PDF, foto de página ou tabela:** anexe e diga de onde é (livro, fabricante, norma, curso).
- **Regra de campo sua:** escreva como falaria para um ajudante. Ex.: "em câmara de congelado com VET, SA no evaporador eu deixo entre 4 e 6 K".
- **Correção:** diga qual número do app está errado e qual é o certo (veja [regras-em-uso.md](regras-em-uso.md)).

Não precisa organizar nada. Eu leio, resumo numa ficha, comparo com o que o app já faz e digo se muda algum cálculo.

## Arquivos

| Arquivo | O que tem |
|---|---|
| [propostas-diagnostico.md](propostas-diagnostico.md) | Tudo o que está sugerido para mudar no diagnóstico, com o porquê, a prioridade e a ordem de aplicação |
| [regras-em-uso.md](regras-em-uso.md) | Todo número e fórmula que o app usa hoje, com a fonte e onde está no código |
| [fontes.md](fontes.md) | Lista das referências (normas, apostilas, fabricantes) |
| [pendencias.md](pendencias.md) | Pontos a confirmar e teoria que ainda falta para as próximas etapas |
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
| [F-002](fichas/F-002-metrologia-ciclo-bolha-orvalho.md) | Metrologia, ciclo e regra bolha/orvalho (Bloco 1 de 6) | Texto do Júlio, conferido com a tabela CoolProp do app | Analisada |
| [F-003](fichas/F-003-expansao-fluidos-co2-compressor.md) | Expansão por dispositivo, fluidos, CO₂ transcrítico, envelope do compressor e óleo POE (Bloco 2 de 6) | Texto do Júlio, conferido com o código e a tabela do app | Analisada |
| [F-004](fichas/F-004-matriz-falhas-gnc-protocolo.md) | Matriz de 9 falhas com pontuação e desempates, não condensáveis, protocolo de 8 passos, normas (Bloco 3 de 6) | Texto do Júlio (CALMAC / RMA citados) | Analisada |
