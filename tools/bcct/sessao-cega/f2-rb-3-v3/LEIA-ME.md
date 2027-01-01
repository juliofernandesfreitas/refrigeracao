# Sessão cega da F2-RB-3, pacote 3 · como usar

**A tarefa só começa com a autorização expressa do Júlio**, depois da conferência da Coordenação. O pré-teste pode ser feito antes: ele não abre a tarefa.

A sessão do Claude Code só enxerga a pasta `sessao/`. O trabalho tem duas fases, e `lacre/` guarda o que ela só pode ver na segunda.

## Preparar

1. Windows 11. Extraia o ZIP numa pasta nova, num disco local, **fora** da pasta do projeto e do OneDrive. Exemplo: `C:\cego\`.
2. Não abra nem mova nada de `lacre/`, `config/` e `registro/`.
3. Você precisa do Claude Code no terminal. Para conferir, no PowerShell:

```powershell
claude --version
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

## Com a autorização · fase 2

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

## No fim

Depois que a integradora confirmar o recebimento, apague a pasta inteira. `config/` guarda o login desta sessão.
