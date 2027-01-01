# Sessão cega da F2-RB-3, pacote 3.1 · como usar

**Autorizada pelo Júlio: só a fase 1**, com o modelo `claude-opus-5-6` e esforço `high`, no máximo. A fase 2 espera outra autorização. O script já fixa o modelo e o esforço, na abertura e nas retomadas.

Use uma pasta nova: não copie arquivos do pacote 3. O login é pedido de novo.

A sessão do Claude Code só enxerga a pasta `sessao/`. O trabalho tem duas fases, e `lacre/` guarda o que ela só pode ver na segunda.

## Preparar

1. Windows 11. Extraia o ZIP numa pasta nova, num disco local, **fora** da pasta do projeto e do OneDrive. Exemplo: `C:\cego\`.
2. Não abra nem mova nada de `lacre/`, `config/` e `registro/`.
3. Você precisa do Claude Code no terminal. Para conferir, no PowerShell:

```powershell
claude --version
```

Precisa ser 2.1.316 ou mais; o pacote foi testado na 2.1.358. Se for menor:

```powershell
claude update
```

Se der erro, instale e abra outro PowerShell:

```powershell
irm https://claude.ai/install.ps1 | iex
```

## Pré-teste, sem abrir a tarefa

Dentro da pasta extraída:

```powershell
powershell -ExecutionPolicy Bypass -File .\preteste.ps1
```

Pede login uma vez, no navegador. Para incluir a pasta do projeto entre os caminhos testados, troque o endereço pelo seu:

```powershell
powershell -ExecutionPolicy Bypass -File .\preteste.ps1 -Projeto "C:\caminho\do\refrigeracao"
```

Ele mostra cada pedido, a chamada que o atendeu e a recusa. Se um pedido não for feito, for trocado, ficar sem resposta ou receber outro erro, o pré-teste reprova. O modelo às vezes pula uma linha: nesse caso, rode de novo.

## Com a autorização · fase 1

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Autorizado -Fase 1
```

Na primeira vez, o Claude Code pergunta o tema das cores e se você confia na pasta. Atenção: nessa pergunta, a opção marcada é **“No, exit”**. Desça com a seta até **“Yes, I trust this folder”** e aperte Enter. Se sair sem querer, use o comando de retomar, mais abaixo.

Quando a sessão disser que a fase 1 acabou, digite `exit`, **sem barra**, e aperte Enter.

## Fase 2 · só com nova autorização do Júlio

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Autorizado -Fase 2
```

Confere e registra o critério, libera os dados e abre **a mesma conversa**, pelo identificador. No fim, `exit`.

Se a janela fechar antes da hora, ou se a integradora mandar erros para corrigir (salve como `sessao\erros.md`):

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Autorizado -Retomar
```

## Durante as duas fases

- Não fale do diagnóstico do app, das regras dele nem do que outra IA achou.
- Se perguntar algo da tarefa, responda “decida pela fonte e registre o motivo”.
- Para sair, digite `exit` ou aperte Ctrl+C duas vezes. Os comandos com barra, como `/exit`, estão desligados nesta sessão.
- **Não peça para encerrar a conversa**: a sessão tem uma ferramenta para isso que não pode ser desligada, e a conversa encerrada não volta.
- **Não mude o modelo nem o esforço.** Não use Alt+P, que troca o modelo. Se alguma resposta sair com outro modelo ou outro esforço, o script para com o código 9 no fechamento, e a Coordenação decide.
- Deixe uma janela só. Duas abertas na mesma conversa misturam o registro.

## Devolver

```powershell
powershell -ExecutionPolicy Bypass -File .\devolver.ps1
```

Só cria o arquivo se todos os entregáveis e todas as evidências estiverem lá; senão, lista o que falta. Envie o `F2-RB-3-devolucao-….zip` **na conversa da integradora**. Não publique: o registro tem nomes de pastas do seu computador.

**Não execute o `gerar-v2.mjs` no seu computador.** Ele é inspecionado e executado pela integradora, num ambiente isolado.

## Códigos de saída

| Código | Significa |
|---|---|
| 0 | Certo |
| 2 | Uso errado, ou falta a autorização |
| 3 | Arquivo do pacote mudou, falta ou sobra |
| 4 | Ambiente: pasta, disco, redirecionamento, versão, login ou configuração gerenciada |
| 5 | Isolamento não comprovado |
| 6 | Critério ausente ou incompleto |
| 7 | Conversa: identificador, retomada ou encerramento |
| 8 | Devolução recusada |
| 9 | Modelo ou esforço diferente do autorizado |

## No fim

Depois que a integradora confirmar o recebimento, apague a pasta inteira. `config/` guarda o login desta sessão.
