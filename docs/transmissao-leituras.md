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
| `src/transmissao/pagina/`, `acompanhar.html` | Página do visitante; `npm run visitante` a monta em um arquivo só (`vite.visitante.config.ts`) |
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
- **Um arquivo de regras para o banco inteiro.** Publicar regras troca todas. Em 31/12/2026 o banco tinha só as regras padrão, com
  tudo bloqueado, então `servidor/regras.json` libera só a transmissão. Quando o relógio (PR #163) for publicado, junte a parte dele
  (`pares`) a este arquivo e publique as duas juntas; publicar só a dele derruba a transmissão.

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
   Android do PR #163; a web pode precisar de um app Web). Publicar `servidor/regras.json`.
2. **Publicar a página no Firebase Hosting** (escolha do Júlio em 31/12/2026). Endereço: `https://refrigeracao-relogio.web.app/acompanhar.html`.
   Vai só esse arquivo; o app e o porteiro da Netlify não mudam. A produção da Netlify foi descartada porque estava na versão de 05/12/2026.
   Num computador com o Node 22 e a conta Google do projeto, nesta branch:

   ```bash
   npm ci && npm run visitante
   ```

   ```bash
   npx firebase-tools login
   ```

   ```bash
   npx firebase-tools deploy --only hosting
   ```

   Se o Hosting ainda não estiver ligado, abra Hosting no console e toque em "Começar" antes. O `firebase.json` não tem as regras do
   banco de propósito, para a publicação da página nunca trocá-las. Para tirar do ar: `npx firebase-tools hosting:disable`.
3. **APK de teste** e os testes em celular acima. Autorizar a conta do celular em `tecnicos`.
4. **Merge**, que publica o app e o APK. Conferir antes o número da versão em `src/ui/novidades.ts`.
