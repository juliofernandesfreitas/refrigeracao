# Sessão cega da F2-RB-3 · como usar

**Não comece antes de o pacote ser conferido e o Júlio autorizar.**

Este pacote abre uma sessão do Claude Code que só enxerga a pasta `sessao/`. Ela não tem o repositório, terminal, internet, GitHub, conectores nem conversas antigas.

## Antes de começar

1. Extraia o ZIP numa pasta nova, **fora** da pasta do projeto. Exemplo: `C:\cego\`.
2. Não copie nada do projeto para dentro dela.
3. Você precisa do Claude Code no terminal. Para conferir, abra o PowerShell e digite:

```powershell
claude --version
```

Se der erro, instale e abra outro PowerShell:

```powershell
irm https://claude.ai/install.ps1 | iex
```

## Iniciar

No PowerShell, dentro da pasta extraída (a que tem este arquivo):

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```

O script, nesta ordem:

1. confere os hashes de todos os arquivos;
2. recusa se a pasta estiver dentro de um projeto (`.git`, `CLAUDE.md`, `AGENTS.md` ou `src`);
3. usa uma configuração vazia, em `config/`, sem histórico, memória nem conectores. Por isso pede login **uma vez**, no navegador;
4. faz o **teste de isolamento**: confere que a sessão só tem ler, escrever e editar, e manda ler um arquivo secreto fora da pasta. Se ela conseguir, o script para;
5. abre a sessão, já com a tarefa.

## Durante

- Não fale do diagnóstico do app, das regras dele nem do que esta conversa ou outra IA achou.
- Se ela pedir para ler algo fora da pasta, **recuse**.
- Se perguntar algo da tarefa, responda “decida pela fonte e registre o motivo”.
- Quando ela disser que terminou, digite `/exit`.

## Devolver

```powershell
powershell -ExecutionPolicy Bypass -File .\devolver.ps1
```

Cria `F2-RB-3-devolucao.zip`, com o que ela escreveu e o registro completo da sessão, sem o login. Envie esse arquivo **na conversa da integradora**. Não publique: o registro pode ter nomes de pastas do seu computador.

Se a integradora devolver erros, salve o texto como `sessao\erros.md` e reabra a **mesma** sessão:

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1 -Continuar
```

## No fim

Apague a pasta inteira. `config/` guarda o login desta sessão.

## O que este isolamento garante, e o que não garante

- **Garante**, se o teste passar: sem ferramenta para abrir o repositório, a internet, conectores ou conversas antigas.
- **Não garante** o que o modelo aprendeu no treinamento sobre refrigeração em geral. Isso não é o diagnóstico do app, e a declaração final trata disso.
- O registro da sessão mostra cada arquivo lido, para conferência depois.
