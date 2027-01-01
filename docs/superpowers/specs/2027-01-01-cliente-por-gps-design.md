# Ligar a leitura ao cliente pelo GPS

Pedido do Júlio (2027-01-01): ao iniciar a leitura, salvar no cliente daquele endereço, achado pelo GPS. Abordagem escolhida por ele: **guardar a posição do cliente na primeira visita** (a outra, converter os endereços escritos num serviço de mapas, foi descartada: manda os endereços para fora e erra mais).

## Comportamento

- Ao começar uma gravação (neste celular), o app lê o GPS.
- Um único cliente a até 150 m, com no máximo um aparelho e GPS com margem de até 150 m: cria a visita (ou usa a das últimas 12 h daquele cliente), liga a gravação e mostra "Leitura ligada a X", com **Trocar**.
- Senão, pergunta o cliente ou aparelho (ou o nome de um novo) e guarda a posição no cliente que ainda não tem. "Agora não" não salva nada.
- Sem GPS ou sem permissão: nada muda.
- A posição fica só no celular (e na cópia de dados).

Escolhas minhas, a conferir: 150 m e 12 h.

## Não conferido

No celular, com GPS e instrumentos reais.
