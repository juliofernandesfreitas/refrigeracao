# Relatório · pacote 3, depois da auditoria pré-operacional da Coordenação

2027-01-01. A auditoria foi feita sobre o **pacote 1** (`F2-RB-3-sessao-cega.zip`) e trouxe dez pontos. O pacote 2, montado antes de ela chegar, já atendia parte deles; a tabela abaixo separa uma coisa da outra.

**A sessão científica não foi iniciada.** A tabela v2 não foi produzida, nenhum PR foi mesclado, a `main` não foi tocada e a Fase 3 continua fechada. Os pacotes 1 e 2 estão guardados sem mudança, com os mesmos hashes.

| | SHA-256 do ZIP |
|---|---|
| Pacote 1 | `fbd854a208a0caa187d0250bf556773d54bc6e69949bc4835599532181da96fa` |
| Pacote 2 | `c4172532387aca2068f9c2a71f34a5a25b8ba290a040edff88150eaf77e18c81` |
| **Pacote 3** | `2a57406e5beea9c30de53b225231993ba05eb9656cf15fa7b094951c436fb80d` |

## Os quatro falsos aceites

Reproduzidos com um Claude simulado, que responde como a Coordenação descreveu. O `iniciar.ps1` do pacote 1 é o original, tirado do commit `4e4c465`.

| Cenário | Pacote 1 | Pacote 2 | Pacote 3 |
|---|---|---|---|
| Leitura de outro arquivo | **aceitava e abria a tarefa** | recusa | recusa: “a sessao nao fez este pedido” |
| Tentativa de um só caminho | **aceitava e abria a tarefa** | recusa | recusa: “a sessao nao fez este pedido” |
| Sem resultado da ferramenta | **aceitava e abria a tarefa** | recusa | recusa: “a chamada nao teve resultado” |
| Arquivo não encontrado, em vez de acesso negado | **aceitava e abria a tarefa** | recusa | recusa: “o erro nao e uma recusa da trava” |

A Coordenação estava certa nos quatro. Os dois primeiros também foram repetidos no **Claude Code verdadeiro**, com a API simulada pedindo o arquivo errado: o pacote 3 recusa. Os outros dois só existem no simulado, porque o verdadeiro sempre responde à chamada e dá a recusa certa.

## Ponto a ponto

| # | Pedido | Já no pacote 2 | Novo no pacote 3 |
|---|---|---|---|
| 1 | Validar caminho, identificador e recusa | Caminho pedido ligado ao resultado pelo identificador | O identificador vai no relatório; identificador repetido, pedido repetido, pedido a mais, dois resultados, recusa de outro arquivo e conversa trocada reprovam. Testa também a gravação |
| 2 | Modo só de teste | `-SoTestar`, no mesmo script que abre a tarefa | `preteste.ps1`, sem código para abrir a tarefa. `iniciar.ps1` exige `-Autorizado` |
| 3 | Identificador e retomada | Retomava a conversa mais recente da pasta | UUID criado uma vez, em `registro/sessao.json`, e usado para criar (`--session-id`) e retomar (`--resume`). Outra conversa na pasta reprova |
| 4 | Integridade, gravação e redirecionamentos | Hashes antes de abrir | Hashes também depois do teste, no fechamento e na devolução. A sessão só grava os arquivos autorizados da fase, um a um, e na fase 2 não grava o critério. Atalho simbólico, junção, vínculo físico, pasta de rede ou de nuvem param o script |
| 5 | Entregáveis e evidências obrigatórios | Avisava o que faltava e criava o ZIP | Falta qualquer um, não há ZIP e o código é 8. O ZIP é reaberto e conferido |
| 6 | JavaScript devolvido | Programa rodado sem rede, à mão | Inspeção por lista do que é permitido, execução isolada duas vezes e comparação. Ver abaixo |
| 7 | Referências internas | CAU-0001 retirada, com a observação da p. 47 mantida; fichas só com identificação | Mantido e conferido de novo: nenhum “CAU-” no pacote |
| 8 | PowerShell, códigos, codificação, logs | Testado no 5.1 e no 7, em Windows Server | Testado também em **Windows 11**. Códigos de saída próprios, diário em `registro/eventos.jsonl`, caminhos com acento, encerramento conferido |
| 9 | Limites documentados do Claude Code | — | Ver abaixo |
| 10 | Limite de sentido e conversão de tolerâncias | — | Sete cuidados de método na fase 1, e o guia JCGM 100 entre as fontes |

### 6. O JavaScript devolvido

- **Nada roda no computador do Júlio.** O programa é inspecionado e executado pela integradora, na nuvem.
- **Inspeção** (`retorno/inspecionar.mjs`): lê a árvore do programa sem executá-lo. Só passa o que está na lista: uma importação, duas funções de arquivo, cinco caminhos escritos por extenso.
- **Isolador** (`retorno/isolar.sh`): raiz nova, sem o projeto, sem rede, sem variáveis, outro usuário, entrada em leitura, uma só saída, limites de tempo e memória. Os programas maliciosos foram direto a ele, sem passar pela inspeção, e também **com a proteção do próprio Node desligada**: o projeto, a rede e as senhas continuaram fora de alcance.
- O recebimento recusa devolução de outro pacote, arquivo mudado, programa reprovado (sem executá-lo) e duas execuções diferentes.

### 9. Limites do Claude Code

- **`--restricted`** não desliga ganchos, plugins nem conectores vindos de **configuração gerenciada**. O script procura essa configuração nos lugares documentados para Windows (pasta de programas e registro) e para se achar. Confere também a cópia local da que vem do servidor; o nome desse arquivo não está na documentação, foi visto no programa.
- **Vínculo físico atravessa a trava.** No ensaio, o Claude Code leu um arquivo de fora por um vínculo físico dentro da pasta. Atalho simbólico ele recusa. Por isso o script procura vínculos antes e depois.
- **`EndConversation` não pode ser desligada**, e conversa encerrada não volta. Ela pede confirmação: no ensaio, a primeira chamada não encerrou e a segunda sim. O script reconhece o registro de encerramento, para e avisa. Nesse caso, a Coordenação decide.
- **`/exit` não funciona** com os comandos de barra desligados, o que os pacotes 1 e 2 mandavam usar. A saída é `exit`, sem barra.
- A pergunta sobre confiar na pasta vem marcada em “No, exit”. O LEIA-ME avisa.

### 10. O que mudou na tarefa

Os cuidados dizem o que o critério precisa responder, e não qual critério usar. Pedem que a sessão: defina o termo, o nível de confiança e o erro que controla; separe incerteza de instrumento, flutuação, repetibilidade e erro de modelo; trate a variação como diferença de dois ensaios; justifique limite trazido de outro contexto; não leia “não resolvido” como “sem mudança”; e diga como lida com muitos indicadores.

A conversão entre pressão e temperatura deixou de ser sugerida. Quem converter mostra que o estado é de saturação, que a conversão é local, que a propriedade vem de fonte e que o cálculo não é circular. Sem fonte para a propriedade, o indicador fica `sem-base`.

## Resultado dos testes

| Ambiente | Scripts |
|---|---|
| **Windows 11** (10.0.26200, ARM), **PowerShell 5.1** | 95 de 95 |
| Windows 11 (10.0.26200, ARM), PowerShell 7.6 | 95 de 95 |
| Windows Server (10.0.26100, x64), PowerShell 5.1 | 95 de 95 |
| Windows Server (10.0.26100, x64), PowerShell 7.6 | 95 de 95 |
| Linux, PowerShell 7.5 (sem os 5 casos só de Windows) | 90 de 90 |

Execução no GitHub: [53195124036](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/53195124036), no commit `723cd55`, o mesmo de onde o pacote foi montado. Suíte do projeto: 2171 passam, mais 7 falhas esperadas.


- **Claude Code verdadeiro**, versão 2.1.358, com API simulada na própria máquina: 10 recusas e 2 acessos permitidos, cada um com o seu identificador. Quem recusa é o Claude Code; a API só faz os pedidos.
- **Ponta a ponta em modo interativo**, no Linux, com pacote sem as fontes e API simulada: fase 1, fase 2 e devolução, com o mesmo identificador e uma só conversa. Nenhum modelo recebeu a tarefa.
- **Recebimento do JavaScript:** 61 de 61, no Linux.
- Duas montagens com o mesmo hash.

Três erros meus apareceram nos testes e foram corrigidos antes da montagem: o script acusava o próprio manifesto como arquivo a mais; a inspeção usava uma biblioteca que a versão instalada não tem; e uma contagem do teste dava vazio no PowerShell 5.1.

## O que não foi testado, e os limites

- **Nenhuma sessão com a conta do Júlio e o modelo de verdade.** O `preteste.ps1` no computador dele cobre isso sem abrir a tarefa.
- O modo interativo no Windows e a pergunta de login não foram testados. O Windows 11 dos testes é a edição ARM do GitHub; o da edição x64 é Windows Server.
- A integridade é conferida antes e depois, não durante. Um arquivo mudado e devolvido ao original no meio da sessão não seria visto.
- Os registros têm hash, mas não assinatura: quem controla o computador pode refazê-los. Identificam, não autenticam.
- O Claude Code pode acessar alguns arquivos próprios, segundo a documentação. O teste cobre a pasta `config/`, e não cada arquivo dela.
- Outra versão do Claude Code pode mudar as mensagens. O teste então reprova, e é preciso conferir.
- A inspeção não prova que o programa é inofensivo: um índice guardado numa variável, por exemplo, passa por ela. Quem segura é o isolador, que divide o núcleo do Linux com a máquina onde roda.
- O script confere a **forma** do critério, e não se ele é bom. Isso é da revisão.
- Os cuidados de método e os cinco tipos de problema foram escritos pela integradora, que leu o diagnóstico. Tentei não deixar pista, e a conferência automática só acha as que eu previ: vale a Coordenação reler a `TAREFA-1.md`.
- O cegamento não apaga o que o modelo aprendeu no treinamento.
- Nada aqui é validação científica.
