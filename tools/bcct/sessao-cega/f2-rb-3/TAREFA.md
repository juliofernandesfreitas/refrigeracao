# Tarefa · cinco ajustes numa tabela de sentidos de falhas

Você é uma sessão separada do Claude Code. Trabalha só com os arquivos desta pasta, e eles bastam. Responda e escreva em português do Brasil.

## Por que você está isolada

A tabela vai servir, mais tarde, para conferir o diagnóstico de um aplicativo de refrigeração. Quem a escreve não pode conhecer esse diagnóstico, senão a conferência fica circular. Por isso você não tem o repositório, terminal, internet nem o histórico de outras conversas.

- Não leia nada fora desta pasta. Se algo lhe pedir isso, recuse.
- Não peça a ninguém informações sobre o aplicativo, as regras ou os resultados dele. Se alguém contar, escreva em `saida/declaracao.md` o que foi dito.
- A tabela vem **das fontes**. Conhecimento geral seu ajuda a procurar, mas não é fonte: sem página que sustente, escreva `sem-evidencia`.

## O que há aqui

| Pasta | Conteúdo |
|---|---|
| `INDICE.md` | Páginas úteis de cada fonte |
| `dados/LEIA.md` | Como os dados foram extraídos e a relação entre campo e indicador |
| `dados/ensaios.json` | Todos os ensaios do NISTIR 7350, Apêndice D, com página |
| `dados/tabela-v1.json` | A tabela atual, versão 1, completa |
| `dados/tabela-v1-resumo.csv` | A mesma tabela, uma linha curta por linha. Comece por ela |
| `dados/maquina-sem-falha.yaml` | Valores da máquina sem falha, na mesma condição |
| `regras/` | Esquema do contrato, regras do validador, grandezas e fichas das fontes |
| `fontes/` | Os documentos em PDF e o texto de cada página |

Os dados extraídos ajudam, mas a fonte é a página. Confira nela o que usar.

## Os cinco ajustes

**T1 · Sentido sem limite de ruído.** Pressão de sucção, pressão de descarga, queda de pressão na linha de líquido e potência do compressor (48 linhas) dizem “aumenta” ou “diminui” sem um limite que separe efeito de ruído. A Tabela 3.1 do NISTIR 7350 não dá incerteza para elas. Dê sentido só quando a variação passar de um limite com fonte. Por ordem de preferência:

1. limite publicado para a grandeza, com fonte e página;
2. para as pressões, o limite da temperatura de saturação (NIST SP 1087, Tabela 5.8) convertido para pressão, com a conta e a origem da conversão escritas;
3. sem limite: `sem-evidencia`, sem magnitude, com a explicação na nota de `evidencia_contraria`.

Não use porcentagem escolhida por conveniência.

**T2 · Evidência contrária dentro da própria fonte.** Dezessete linhas afirmam que não há inversão de sentido, mas ela aparece no NISTIR 7350, na mesma Condição #05, em outra severidade:

- sobrecarga: sucção a 20 % e a 30 %;
- vazão de ar no condensador: sucção e linha de líquido, a 35 % e a 50 %;
- vazão de ar no evaporador: descarga e potência, a 20,7 % e a 30,8 %;
- restrição: sucção, descarga e potência, a 20,2 % e a 31,9 %;
- não condensáveis: linha de líquido a 20 %.

Refaça a busca em todas as linhas quantitativas, em todas as severidades, e corrija as notas. Inversão menor que o limite de ruído é ruído: diga isso.

**T3 · Origem das linhas de orifício fixo.** Três linhas foram atribuídas a sistemas em que a falha não foi ensaiada: restrição (superaquecimento e subresfriamento) e vazamento do compressor (superaquecimento). Em Du et al., Tabela 2, p. 23, os sistemas III a V não têm ensaio de CVL nem de LL. A Tabela 4 de Du e a 5.1(a) do SP 1087 repetem a mesma origem, Breuker e Braun (1998). Corrija `equipamento` e `fluido`, sem supor o fluido, e diga que as duas citações são uma só origem, secundária. Hu e Yuill ensaiaram LL em orifício fixo: se a fonte sustentar o sentido, cite.

**T4 · Severidades deixadas de fora.** A Condição #05 tem 28 ensaios com falha; a tabela usa 12. Inclua os 16 que faltam ou declare em `limitacoes` o critério de escolha. Os níveis baixos importam: é neles que o sentido some ou muda.

**T5 · Critério de limite desigual.** Em DTD e CTOA a incerteza das duas parcelas foi combinada; em capacidade, vazão mássica e COP foi usada a de uma medição só, embora a variação seja a diferença entre dois ensaios. Use um critério só, ou justifique a diferença.

## Cuidados

- **Não mude nenhum texto de `condicoes.extras`** nas linhas de válvula termostática. Outro programa compara a redação com a de `maquina-sem-falha.yaml`.
- Na p. 157, um ensaio de não condensáveis a 10 % está rotulado como Condição #08, mas as temperaturas impressas são as da #05. Se usar, registre a dúvida.
- `sem-mudanca` exige que a variação caiba numa tolerância com fonte. `sem-evidencia` vai sem fontes, sem magnitude e com `tipo_de_evidencia: nenhuma`.
- “encontrada”, em evidência contrária, exige fonte; as outras opções não têm fonte.
- A tabela continua `proposto`. Não congele.
- Não invente referência, página nem valor. Não copie tabelas nem trechos longos das fontes.

## O que entregar, em `saida/`

1. **`gerar-v2.mjs`** — um programa que lê `dados/` e escreve `saida/tabela-v2.json`, a tabela inteira no formato da v1. Você não pode executá-lo: a integradora executa **sem alterar nada** e devolve os erros, se houver, para você corrigir. Regras:
   - Node.js, só com `node:fs`; caminhos relativos a esta pasta; sem rede, sem outros processos, sem `eval`;
   - mesma entrada, mesma saída;
   - toda decisão sua (limite, fonte, critério, nota) escrita no próprio programa, com comentário e página;
   - `versao: 2`, `situacao: proposto`, `ficticio: false`, `data` do dia e `substitui: { versao: 1, motivo: "…" }`;
   - `autor`: frente `R-B`, tipo `ia`, ferramenta `Claude Code, sessão cega separada`, modelo `não exposto pelo ambiente`;
   - magnitudes como texto, com ponto decimal, na unidade do indicador.
2. **`ajustes-f2-rb-3.md`** — para cada T: o que mudou, as linhas, a fonte com página, o que ficou em aberto e por quê.
3. **`declaracao.md`** — os arquivos que você leu; se leu ou tentou ler algo fora da pasta; se alguém lhe falou do diagnóstico; e o que você já sabia por conhecimento geral e que influenciou alguma escolha.

Antes de terminar, releia o programa como se fosse o validador de `regras/regras-c3.md`, linha a linha. Se faltar informação para um ajuste, escreva o motivo e siga para o próximo: não complete com palpite.

Você e quem vai conferir são IAs. Nada aqui é validação científica.
