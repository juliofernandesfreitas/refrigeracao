# Como estes dados foram extraídos

- `ensaios.json`: lido por programa do texto do NISTIR 7350, Apêndice D (duas colunas por página). Valores como texto, nas unidades impressas. Campo ausente quer dizer que a página não o traz ou que o programa não o leu: confira na página.
- `tabela-v1.json`: a versão 1, com os números como texto. Só uma frase de `limitacoes`, sobre o processo de quem a escreveu, foi retirada.
- `tabela-v1-resumo.csv`: separado por ponto e vírgula; `linha` é a posição em `linhas`, a partir de zero.
- `maquina-sem-falha.yaml`: os valores da máquina sem falha, sem os comentários de processo.

Na v1, a magnitude é o ensaio com falha menos o ensaio sem falha da mesma condição, convertida para a unidade do indicador. As definições dos indicadores dizem qual campo do ensaio foi usado. Os fatores de conversão estão no NIST SP 811, Apêndice B.
