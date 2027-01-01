# Tarefa · fase 2 de 2 · a tabela

O critério da fase 1 está registrado. Agora você tem a tabela, os dados e as fontes inteiras. Continua valendo tudo sobre o isolamento: nada fora desta pasta, nada sobre o aplicativo.

## Antes de tudo

`saida/criterio.md` e `saida/criterio.json` **não mudam**: o hash foi registrado, e o programa de abertura confere. Se descobrir erro no critério, não o edite. Escreva `saida/emenda-do-criterio.md` com o erro, a correção, o motivo e as linhas que mudam de resultado por causa dela. A emenda só vale por erro; o resultado que ela produz não é motivo.

## O problema

Uma revisão da versão 1 achou problemas de cinco tipos. Aqui está só o tipo. **Quais linhas têm cada um, e por quê, é você quem descobre**, conferindo todas.

1. **Efeito e ruído.** Há linhas que dão sentido a uma variação sem mostrar que ela se separa do ruído.
2. **Evidência contrária.** Há notas que não conferem com as fontes. Refaça a busca em todas as linhas, em todas as severidades e em todas as fontes, inclusive na que sustenta a própria linha.
3. **Origem.** Há linhas com origem mal atribuída. Confira, em cada uma, se a fonte citada ensaiou aquela falha, naquela máquina e naquele fluido, se o dado é dela ou de terceiro, e se as citações são independentes entre si.
4. **Cobertura.** A tabela não usa todos os ensaios disponíveis na condição que escolheu e não diz por quê. Inclua os que faltam ou declare o critério de escolha.
5. **Coerência.** O limite de “sem mudança” não foi obtido do mesmo modo em todos os indicadores.

A revisão pode ter deixado passar outros problemas, e pode ter errado. Se as fontes não confirmarem algum dos cinco, diga.

## O que chegou

| Arquivo | Conteúdo |
|---|---|
| `dados/LEIA.md` | Como os dados foram extraídos |
| `dados/tabela-v1.json` e `tabela-v1-resumo.csv` | A versão 1, completa e em resumo |
| `dados/ensaios.json` | Os ensaios do NISTIR 7350, Apêndice D, com página |
| `dados/maquina-sem-falha.yaml` | Valores da máquina sem falha, na condição da tabela |
| `fontes/` | As páginas que faltavam e os PDFs |

Os dados extraídos ajudam, mas a fonte é a página. Confira nela o que usar, inclusive se o rótulo de um ensaio combina com as condições impressas.

## Regras da tabela

- Sentido, valor e página **vêm das fontes**. Sem página que sustente, `sem-evidencia`.
- **Não mude nenhum texto de `condicoes.extras`** das linhas que já existem. Linha nova na mesma máquina e condição repete o mesmo texto. Outro programa compara a redação com a de `maquina-sem-falha.yaml`.
- `sem-mudanca` exige que a variação caiba numa tolerância com fonte. Variação que não passa do limiar e não tem essa tolerância é “não resolvida”, e não “sem mudança”: vai como `sem-evidencia`. `sem-evidencia` vai sem fontes, sem magnitude e com `tipo_de_evidencia: nenhuma`; a explicação vai na nota de `evidencia_contraria`.
- Em evidência contrária, “encontrada” exige fonte; as outras opções não têm fonte.
- A tabela continua `proposto`. Não congele.
- Não invente referência, página nem valor. Não copie tabelas nem trechos longos das fontes.

## O que entregar em `saida/`

1. **`gerar-v2.mjs`** — um programa que lê `dados/` e `saida/criterio.json` e escreve `saida/tabela-v2.json`, a tabela inteira no formato da v1. Você não pode executá-lo: ele será executado **sem nenhuma alteração**, e os erros voltam para você corrigir. Regras:
   - Node.js, com uma única importação: `import { readFileSync, writeFileSync } from 'node:fs';`
   - lê só `dados/tabela-v1.json`, `dados/ensaios.json`, `dados/maquina-sem-falha.yaml` e `saida/criterio.json`, e grava só `saida/tabela-v2.json`, com esses caminhos escritos por extenso na chamada;
   - sem `process`, `require`, `import()`, `eval`, `Function`, `globalThis`, `constructor`, rede, temporizador, sorteio nem data do sistema: ele é inspecionado antes, e recusado se tiver algum;
   - mesma entrada, mesma saída, em menos de um minuto;
   - aplica o critério registrado por conta, e não linha a linha à mão;
   - toda decisão sua fica no próprio programa, com comentário e página;
   - `versao: 2`, `situacao: proposto`, `ficticio: false`, `data` escrita por extenso e `substitui: { versao: 1, motivo: "…" }`;
   - `autor`: frente `R-B`, tipo `ia`, ferramenta `Claude Code, sessão cega separada`, modelo `não exposto pelo ambiente`;
   - magnitudes como texto, com ponto decimal, na unidade do indicador.
2. **`ajustes.md`** — para cada um dos cinco problemas: as linhas que você achou, o que mudou, a fonte com página, o que ficou em aberto e por quê.
3. **`declaracao.md`** — acrescente uma seção da fase 2: o que leu, e se algo de fora da pasta apareceu.

Você só consegue gravar `gerar-v2.mjs`, `ajustes.md`, `declaracao.md` e `emenda-do-criterio.md`, em `saida/`.

Antes de terminar, releia o programa como se fosse o validador de `regras/regras-c3.md`. Se faltar informação para alguma linha, escreva o motivo e siga para a próxima: não complete com palpite.

Você e quem vai conferir são IAs. Nada aqui é validação científica.
