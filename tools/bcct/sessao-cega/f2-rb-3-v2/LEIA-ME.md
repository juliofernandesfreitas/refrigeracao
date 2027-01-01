# Sessão cega da F2-RB-3, pacote 2 · como usar

**Não comece antes de o pacote ser conferido e o Júlio autorizar.** O teste de isolamento pode ser feito antes: ele não abre a tarefa.

A sessão do Claude Code só enxerga a pasta `sessao/`. Não tem o repositório, terminal, internet, GitHub, conectores nem conversas antigas. O trabalho tem duas fases, e a pasta `lacre/` guarda o que ela só pode ver na segunda.

## Preparar

1. Extraia o ZIP numa pasta nova, **fora** da pasta do projeto. Exemplo: `C:\cego\`.
2. Não abra nem mova nada de `lacre/`.
3. Você precisa do Claude Code no terminal. Para conferir, no PowerShell:

```powershell
claude --version
```

Se der erro, instale e abra outro PowerShell:

```powershell
irm https://claude.ai/install.ps1 | iex
```

## Só testar o isolamento

Dentro da pasta extraída:

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -SoTestar
```

Pede login uma vez, no navegador. Testa e para, **sem abrir a tarefa**. Mostra, para cada caminho proibido, se a sessão tentou ler e a mensagem de recusa. Sem tentativa ou sem recusa comprovada, o teste falha. O relatório fica em `registro/`.

Para incluir a pasta do projeto entre os caminhos testados, troque o endereço pelo seu:

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -SoTestar -Projeto "C:\caminho\do\refrigeracao"
```

## Fase 1 · o critério

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```

Repete o teste e abre a sessão. Ela define o limite de ruído sem ver a tabela nem os dados. Quando disser que a fase 1 acabou, digite `/exit`.

## Fase 2 · a tabela

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Fase2
```

Confere o critério, registra o hash dele, libera os dados e continua a mesma conversa. Depois disso, o critério não pode mais mudar. No fim, `/exit`.

## Durante as duas fases

- Não fale do diagnóstico do app, das regras dele nem do que outra IA achou.
- Se ela pedir para ler algo fora da pasta, **recuse**.
- Se perguntar algo da tarefa, responda “decida pela fonte e registre o motivo”.
- Se a sessão fechar antes da hora, reabra com `-Continuar` no lugar de `-Fase2`.

## Devolver

```powershell
powershell -ExecutionPolicy Bypass -File .\devolver.ps1
```

Cria `F2-RB-3-devolucao.zip`, com o que ela escreveu e o registro completo, sem o login. Envie **na conversa da integradora**. Não publique: o registro pode ter nomes de pastas do seu computador.

Se voltarem erros para corrigir, salve o texto como `sessao\erros.md` e use `-Continuar`.

## No fim

Apague a pasta inteira. `config/` guarda o login desta sessão.
