# Transmissão das leituras para outro celular (piloto)

Situação em 31/12/2026: **publicada no app 0.1.213**, com as regras e a página no Firebase. Acompanhar dentro do app (abaixo) saiu
no 0.1.215. O relógio usa o mesmo banco por outro caminho (`relogio/PROTOCOLO.md`).

## Como funciona

1. O celular do técnico recebe o manifold, o vacuômetro e o alicate por Bluetooth, como sempre. A transmissão é só mais um
   ouvinte dessas leituras: não abre outra conexão.
2. Em Aparelhos › Transmitir, ele escolhe 1, 4 ou 12 horas. O app sorteia um código de 128 bits e cria `assistir/{código}` no banco.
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
- **Envio:** cada medição nova sai na hora, até umas duas por segundo; sem medição nova, a cada 2 s com instrumento ligado e a cada 10 s
  sem. Só com internet e só a última leitura. Não espera a confirmação de uma para mandar a próxima, mas com 8 sem resposta pula: não há
  fila. O banco recusa leitura medida há mais de 15 s.
- **Atraso** (pior caso no emulador, com atraso de rede simulado; não é medida em celular): com 300 ms em cada sentido, manifold 2,2 s, vácuo
  1,7 s e alicate 1,3 s. O manifold mede uma vez por segundo. Entre dois celulares, o Júlio mediu 5 a 10 s no 0.1.215 e cerca de 3 s no 0.1.216.
- **Tela apagada ou outro app:** com a página escondida, o Firebase espera até 5 minutos para reconectar depois de qualquer queda. Por isso o app
  vigia sozinho: sem conexão, ou com ela muda há 8 s, larga e abre outra, chamado pelas leituras do Bluetooth. No Android,
  `SegundoPlano.semPausa` diz ao WebView que a janela segue visível, para ele não segurar nem congelar a página.
- **Diário** (`src/transmissao/registro.ts`): anota no celular quando o Bluetooth, o app ou a internet pararam, para a tela Transmitir mostrar.
- **Prazo:** o limite de 12 h está em `HORAS` (`sessao.ts`) e nas regras do banco. Ao aumentar, publique as regras antes do app: com as antigas, o
  banco recusa o prazo maior, e o app mostra a mesma mensagem de celular não autorizado.
- **Recusa do banco** só encerra a transmissão quando é de três leituras frescas seguidas. As que ficaram presas numa queda voltam recusadas por
  serem velhas, e até o 0.1.216 isso podia encerrar a sessão.
- **Quem transmite:** só a conta anônima que estiver em `tecnicos/{conta}: true`, cadastrada à mão no console. O app mostra a conta
  quando ela é recusada. Limpar os dados do app cria outra conta.
- **O que vai:** leituras, gás e a altitude usada nas contas. Sem cliente, endereço, localização nem identificação dos aparelhos. Na página, pressão em psi.
- **Um arquivo de regras para o banco inteiro.** Publicar regras troca todas. `servidor/regras.json` traz a parte do relógio (`pares`,
  PR #163) e a da transmissão (`tecnicos` e `assistir`); é igual nas duas branches. Publique sempre o arquivo inteiro.
- **Ordem combinada com o Júlio em 31/12/2026:** o relógio (PR #163) entra antes da transmissão.

## Acompanhar dentro do app

Quem tem o app pode abrir o link em Aparelhos › Transmitir › Acompanhar outro celular (colando ou fotografando o QR code).

- `src/transmissao/acompanhar.ts` recebe e confere campo a campo; `src/transmissao/index.ts` entrega às telas.
- A troca de origem fica nos três módulos por onde todas as telas leem (`manifoldDeFora`, `vacuometroDeFora`, `alicateDeFora`). Painel, gráfico,
  diagnóstico, gravação e relógio de quem acompanha não sabem a diferença. `src/bluetooth/origem.ts` impede as duas origens juntas.
- O pacote leva também `bruto`: as leituras como o instrumento mandou, para as contas serem refeitas com o gás e a altitude de lá. A página
  do navegador ignora esse campo, e as regras do banco não mudam. Celular com app anterior a esta versão não manda `bruto`: quem acompanha é
  avisado para pedir a atualização.
- Leitura parada: a faixa fica amarela depois de 6 s e o valor sai das telas depois de 15 s. Os campos já preenchidos no Diagnóstico ficam,
  como acontece quando o manifold daqui desconecta.
- O alicate atualiza a cada segundo, e não 5 vezes por segundo; mínimo e máximo contam desde que a pessoa começou a acompanhar.
- Gravações saem marcadas com `deOutroCelular`.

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

**Verificado em 31/12/2026:** testes automáticos; regras no emulador oficial; no navegador, com instrumentos de mentira, a transmissão e o
acompanhamento dentro do app entre dois aplicativos abertos (QR fotografado, atraso, volta, recarga, encerramento, gravação e instrumentos nos
dois lados).

**Não verificado:** transmissão com a tela bloqueada, pelo 4G e com o app fechado à força; consumo de
dados com o custo da conexão.

## Próximas etapas, cada uma com autorização do Júlio

1. **Em aberto:** depois de publicada a 0.1.217, o Júlio relatou em 31/12/2026 que a transmissão ainda para com a tela bloqueada
   (versão do APK instalado não confirmada). Causa ainda não conhecida;
   o diário (0.1.218) é para achá-la. O atraso ficou em uns 3 s. A parte nativa (`semPausa`) só foi compilada, não testada em aparelho. O acompanhamento dentro do app (0.1.215) já
   funcionou entre dois celulares em 31/12/2026, com 5 a 10 s de atraso.
2. Se a página do visitante mudar, publicar de novo, num computador com a conta Google do projeto:

   ```bash
   npm ci && npm run visitante
   ```

   ```bash
   npx firebase-tools login
   ```

   ```bash
   npx firebase-tools deploy --only hosting
   ```

   O `firebase.json` não tem as regras do banco de propósito, para a publicação da página nunca trocá-las. As regras são coladas no console.
   Para tirar a página do ar: `npx firebase-tools hosting:disable`.
