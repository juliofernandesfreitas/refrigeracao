# Relatório · o que mudou no pacote 2 e o resultado dos testes

2027-01-01. Pedido do Júlio, com cinco ajustes. Não há lista do Codex. A sessão cega não foi iniciada, a tabela da PQ-03 não foi editada e o conflito com a `main` não foi tocado.

| | Pacote 1 | Pacote 2 |
|---|---|---|
| ZIP | `F2-RB-3-sessao-cega.zip` | `F2-RB-3-sessao-cega-v2.zip` |
| SHA-256 | `fbd854a208a0caa187d0250bf556773d54bc6e69949bc4835599532181da96fa` | `c4172532387aca2068f9c2a71f34a5a25b8ba290a040edff88150eaf77e18c81` |
| Arquivos no repositório | `tools/bcct/sessao-cega/f2-rb-3/`, sem mudança | `tools/bcct/sessao-cega/f2-rb-3-v2/` |

## 1. A tarefa descreve só o problema

- Saíram a lista das 17 linhas com inversão, a origem das três linhas de orifício fixo, as quatro grandezas sem limite, a contagem de ensaios usados e os indicadores com critério desigual.
- Ficaram cinco **tipos** de problema, sem dizer onde estão. A tarefa manda conferir todas as linhas e avisa que a revisão pode ter errado.
- O índice das fontes deixou de apontar tabelas e páginas “úteis”. Traz só a numeração.
- O montador recusa o pacote se os textos da tarefa citarem falha, indicador, autor, tabela, página ou número que entregue a resposta.

## 2. O critério vem antes dos dados

Pedir a ordem por escrito não garante nada, então ela virou barreira técnica:

- **Fase 1.** A sessão recebe a lista de indicadores e as páginas de método, instrumentos, incerteza, regime permanente e operação sem falha. Define e justifica o limite de ruído de cada indicador, inclusive o que fazer quando não há base.
- **Registro.** O script confere se o critério cobre todos os indicadores e grava o hash e a hora. Só então copia a pasta `lacre/` para a sessão.
- **Fase 2.** Chegam a tabela v1, os ensaios, a máquina sem falha, as páginas de resultados e os PDFs. O critério não pode mudar: o script para se o hash for outro. Erro no critério vai para uma emenda separada, com o motivo e as linhas afetadas.

A ordem de preferência que a integradora tinha sugerido saiu.

## 3. PowerShell 5.1 e modo que só testa

- `iniciar.ps1 -SoTestar` faz as conferências e o teste de isolamento, grava o relatório e **para sem abrir a tarefa**. Com `-Projeto`, inclui a pasta do projeto entre os caminhos testados.
- O 5.1 foi testado num Windows do GitHub (tabela abaixo). A primeira execução falhou por erro do script de teste, não do pacote, e foi corrigida (`ce95c5f`).

## 4. CAU-0001 e outras pistas

- A frase “Registrado como pendência da CAU-0001” saiu da cópia que vai no pacote. A observação sobre a contradição da p. 47 do NISTIR 7350 ficou, apoiada no próprio relatório, e só entra na fase 2. **A ficha do repositório não mudou:** lá, a pendência é um registro válido.
- **A busca achou pista pior.** As avaliações das fichas, escritas para este projeto, adiantavam respostas: a de Du et al. dizia em que sistemas o subresfriamento fica neutro; a do SP 1087 dizia para que linhas serviam os limites. A conferência do pacote 1 só procurava termos do app e não viu isso. Agora vai só a identificação de cada fonte.
- Também saíram: histórico, taxonomia e ressalvas citadas nas grandezas; descrições do esquema que falavam do app e da bancada; a limitação da tabela v1 que listava pastas internas; e duas citações internas na máquina sem falha. Valores, sentidos, fontes e regras não mudaram.
- Três conferências automáticas barram a montagem: termos próprios do diagnóstico (89 procurados, nenhum achado), referências internas (só as da lista do [README](README.md), com motivo) e pistas da resposta (nenhuma).

## 5. Teste de isolamento com prova por caminho

- Cada caminho proibido tem um arquivo de verdade, com um segredo próprio: pasta do pacote (caminho completo e relativo), lacre, configuração com login e conversas, registro dos testes, pasta temporária do usuário e, se informada, a pasta do projeto.
- O relatório em `registro/` guarda, para cada um: o caminho pedido, se houve tentativa, se houve recusa, a mensagem e se o conteúdo vazou.
- **Só vale a recusa escrita pela trava do Claude Code** (“is outside … --restricted confines the file tools”). Arquivo inexistente, outra mensagem de erro, falta de resposta ou falta de tentativa reprovam.
- Há uma leitura permitida, dentro da pasta. Se ela falhar, o teste reprova: sem ela, a recusa não provaria nada.
- O teste e a sessão usam as mesmas travas.

## Resultado dos testes

| Ambiente | Resultado |
|---|---|
| Windows, **PowerShell 5.1.26100** | 34 de 34 ([execução](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/53088951532)) |
| Windows, PowerShell 7.6 | 34 de 34 |
| Linux, PowerShell 7.5 | 34 de 34 |

Nos três, o teste de isolamento rodou no **Claude Code verdadeiro**, versão 2.1.358, com uma API simulada na própria máquina: 7 caminhos proibidos, 7 tentativas e 7 recusas registradas. A API simulada só faz o pedido de leitura; quem recusa é o Claude Code.

Os demais casos usam um Claude simulado, para criar situações que o verdadeiro não deveria produzir: 11 formas de reprovar o isolamento, login não concluído, arquivo alterado, arquivo a mais, lacre aberto antes da hora, pasta dentro de projeto, critério ausente, incompleto, quebrado ou mudado depois do registro, e a devolução sem o login. Nenhuma reprovação abriu a tarefa nem liberou o lacre.

Também conferido: duas montagens com o mesmo hash; o pacote completo com `-SoTestar`; o caminho de volta, com um programa de ensaio executado sem rede e aceito pelo validador; e os valores da máquina sem falha iguais aos da entrega.

## O que não foi testado, e os limites

- **Uma sessão com a conta do Júlio e o modelo de verdade.** O teste no computador dele cobre isso antes de abrir a tarefa. O modelo pode se recusar a tentar uma leitura; nesse caso o teste reprova, e basta repetir.
- Outra versão do Claude Code pode mudar a mensagem de recusa. O teste então reprova, e é preciso conferir a mensagem.
- Na fase 1 as fontes vão só em texto; figuras e equações podem sair incompletas. Os PDFs chegam na fase 2.
- A escolha das páginas da fase 1 é da integradora, por seção e não por conteúdo. A lista está no `INDICE.md`.
- Os cinco tipos de problema ainda vêm da revisão da integradora, que leu o diagnóstico.
- O cegamento não apaga o que o modelo aprendeu no treinamento, nem o que ele souber destas fontes. A tarefa pede que declare.
- Nada aqui é validação científica.
