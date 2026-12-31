# Transmissão das leituras para outro celular (piloto)

Situação em 31/12/2026: **etapa 1 pronta na branch, testada só no emulador.** Nada foi publicado no Firebase, a página continua
fechada e não há APK. O relógio está fora do escopo.

## Como funciona

1. O celular do técnico recebe o manifold, o vacuômetro e o alicate por Bluetooth, como sempre. A transmissão é só mais um
   ouvinte dessas leituras: não abre outra conexão.
2. Em Aparelhos › Transmitir, ele escolhe 1, 2 ou 4 horas. O app sorteia um código de 128 bits e cria `assistir/{código}` no banco.
3. O visitante abre o link no navegador, sem conta. O código vai depois do `#`, que o navegador não manda ao servidor da página.
4. Encerrar apaga a sessão. O app só diz "encerrada" com a confirmação do servidor; sem internet, fica "Encerramento pendente"
   e continua tentando, inclusive na próxima vez que abrir.

| Onde | O quê |
|---|---|
| `src/transmissao/sessao.ts` | Abrir, mandar, retomar e encerrar (sem rede nem Bluetooth, para testar) |
| `src/transmissao/firebase.ts` | Ligação com o banco, carregada só ao transmitir |
| `src/transmissao/pacote.ts` | Leituras com a idade de cada medição; reaproveita `src/relogio/pacote.ts` sem mudá-lo |
| `src/transmissao/pagina/`, `acompanhar.html` | Página do visitante, montada em um arquivo só |
| `src/ui/Transmissao.tsx` | Tela do técnico e a faixa "Transmitindo" |
| `servidor/regras.json` | Regras do banco |

## Regras que valem

- **Leitura atrasada:** a idade é da medição, na hora do servidor. Até 6 s "Ao vivo"; de 6 a 15 s em amarelo com o tempo; depois, "--".
  A página refaz a conta a cada segundo, mesmo sem chegar nada. Mais de 30 s sem nada do técnico: aviso no alto.
- **Envio:** a cada 2 s com instrumento ligado e a cada 10 s sem, só com internet e só a última leitura. Não há fila, e o banco
  recusa leitura medida há mais de 15 s.
- **Quem transmite:** só a conta anônima que estiver em `tecnicos/{conta}: true`, cadastrada à mão no console. O app mostra a conta
  quando ela é recusada. Limpar os dados do app cria outra conta.
- **O que vai:** só leituras e gás. Sem cliente, endereço, localização nem identificação dos aparelhos. Pressão em psi.
- **Um arquivo de regras para o banco inteiro.** Publicar regras troca todas. `servidor/regras.json` leva junto a parte do relógio
  (`pares`), copiada do PR #163 (commit `44eb947`). Se ela mudar lá, atualize aqui antes de publicar.

## Limites conhecidos

- Quem tiver o link vê até o fim, mesmo que o receba de outra pessoa.
- Quando só o prazo vence, o banco recusa novos acessos mas não derruba quem já está com a página aberta. Ela se encerra pela hora, e
  não chega leitura nova. Encerrar pelo botão derruba na hora.
- Se o app for fechado à força, a última leitura fica no banco até ele abrir de novo. Depois do prazo ninguém a lê.

## Como testar

```bash
npx vitest run tests/transmissao.test.ts
```

```bash
node servidor/testar-regras.mjs /tmp/db.jar
```

Para ver no navegador: `VITE_EMULADOR=1 npm run dev` e abrir com `?bt=falso`, com o emulador de contas na porta 9099 e o do banco na 9000.

**Verificado em 31/12/2026:** testes automáticos; regras no emulador oficial; e, no navegador com instrumentos de mentira, conta não
autorizada, transmissão ao vivo, técnico sem internet, volta sozinha, app recarregado, encerramento e nova tentativa de acesso.

**Não verificado:** nada em celular real (4G, tela bloqueada, app fechado à força, compartilhar pelo Android) nem no banco de verdade
com as regras novas. O consumo de dados com o custo da conexão não foi medido.

## Próximas etapas, cada uma com autorização do Júlio

1. **Firebase (console):** confirmar plano Spark sem cartão, login anônimo ligado, restrições da chave (a que está no código é a do app
   Android do PR #163; a web pode precisar de um app Web) e quais regras estão no ar. Publicar `servidor/regras.json`.
2. **Endereço da página: a decidir.** O plano era a Netlify, mas a produção `refrigeracao-y7jo` estava na versão de 05/12/2026 em
   31/12/2026: a `main` não chega lá sozinha.
   - Firebase Hosting: publica só `dist/acompanhar.html`, sem mexer no porteiro. Pede um comando num computador com a conta do projeto.
   - Netlify: publicar a produção (gasta créditos do plano) e liberar só `/acompanhar.html` e `/acompanhar` em `netlify/edge-functions/porteiro.ts`.
   - Nos dois casos, o endereço fica em `SITE`, em `src/transmissao/link.ts`.
3. **APK de teste** e os testes em celular acima. Autorizar a conta do celular em `tecnicos`.
4. **Merge**, que publica o app e o APK. Conferir antes o número da versão em `src/ui/novidades.ts`.
