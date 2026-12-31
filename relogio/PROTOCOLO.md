# Relógio ↔ celular (Data Layer do Wear OS)

O app do relógio (pasta `relogio/`) usa o **mesmo pacote** (`app.refrigeracao.campo`) e a **mesma chave**
do app do celular. Sem isso a Data Layer não junta os dois.

O celular acha o relógio pela capacidade `refrigeracao_relogio` (`res/values/wear.xml`).

## Leituras ao vivo (celular → relógio)

Mensagem (`MessageClient`) no caminho `/refrigeracao/leituras`, cerca de 1 por segundo, com JSON em UTF-8:

```json
{
  "v": 1,
  "t": 1796700000000,
  "manifold": {
    "conectado": true, "nome": "Hulter HT5EF", "fluido": "R410A",
    "pBaixa": 119.0, "pAlta": 336.0, "tBaixa": 9.5, "tAlta": 38.0,
    "satBaixa": 4.1, "satAlta": 43.3, "sa": 5.4, "sr": 5.3, "bateria": 82
  },
  "vacuometro": { "conectado": true, "micron": 1250, "bateria": 64 },
  "alicate": {
    "conectado": true, "posicao": "aac", "funcao": "Corrente alternada", "texto": "12,34", "valor": 12.34, "unidade": "A",
    "casas": 2, "escala": 20, "min": 9.8, "max": 15.1, "auto": true, "avisos": ["HOLD"]
  }
}
```

- Pressões em **psi relativo**, temperaturas em **°C**, SA e SR em **K**, vácuo em **mícron**.
- **Alicate:** `valor`, `escala`, `min` e `max` vão na `unidade` do visor, com `casas` decimais. `texto` é o do visor ("OL" na
  sobrecarga, com `valor` null). `posicao`: `adc`, `aac`, `vdc`, `vac`, `mvdc`, `mvac`, `ohm`, `continuidade`, `diodo`,
  `cap`, `hz`, `ncv` ou null. `avisos`: `HOLD`, `MAX`, `MIN`, `REL`, `BORNE`, `BATERIA`, `INRUSH`. O alicate lê umas 5 vezes por segundo; vai 1.
  `idadeMs` (só quando passa de 1 s): há quanto tempo o alicate leu. O relógio soma o tempo do caminho e, acima de 8 s, mostra
  "Leitura atrasada". Enquanto o app passa por outras funções do alicate, vai só `conectado`.
- **Vacuômetro:** a idade do `micron` conta da última pressão; temperatura nova não a renova.
- Qualquer campo pode faltar ou vir `null`: o relógio mostra `--`.
- O relógio **não calcula** nada: saturação, SA e SR já vêm prontos do celular (uma fonte só de verdade).
- Sem mensagem por 5 s, o relógio mostra "SEM SINAL DO CELULAR" e apaga os números.
- **Pela internet:** sem Bluetooth, o Google entrega a mensagem pela internet (4G ou Wi-Fi do relógio; precisa da
  "Conexão remota" ligada no Galaxy Wearable). O celular sabe pelo `isNearby()` do nó, manda `"internet": true`
  e passa a enviar a cada 2 s (parado, a cada 6 s). Com `internet`, o relógio espera 15 s antes de "sem sinal"
  e mostra "Pela internet".
- **Nunca dado velho como ao vivo:** o celular só manda leitura com menos de 5 s (senão vai só `conectado`, sem números),
  um envio de cada vez (sem fila). O relógio descarta mensagem com `t` mais de 15 s atrás ou mais velho que a última
  recebida (a internet pode atrasar ou trocar a ordem).

## Pelo nosso servidor (longe do Bluetooth)

Ordem: **Bluetooth**, depois o **nosso servidor** (Firebase Realtime Database), depois o caminho do Google (acima).
O conteúdo das mensagens é o mesmo nos três. O relógio aceita só a leitura mais nova, venha de onde vier.

O par se forma sozinho, perto e com internet, uma vez, por DataItem (a Data Layer só liga aparelhos do mesmo dono):

1. O relógio cria uma conta anônima e grava `/refrigeracao/relogio/par` com `uid`.
2. O celular cria a dele, autoriza a do relógio no banco e grava `/refrigeracao/celular/par` com `uid` e `em`.

No banco, tudo fica em `pares/{uid do celular}`:

| Onde | Quem grava | O quê |
|---|---|---|
| `relogios/{uid}` | celular | `true`: relógio autorizado |
| `leitura` | celular | o pacote de leituras em texto, só o último; apagado ao fim do uso ou na queda da conexão |
| `pedido/{uid}` | relógio | hora do servidor, renovada a cada 30 s com o app à vista; vale 90 s |
| `comando/{uid}`, `quedas/{uid}` | relógio | as mesmas mensagens da Data Layer |

- O relógio só conecta com o app à vista e mais de 5 s sem Bluetooth. O celular só conecta com o relógio longe **e**
  instrumento ligado ou teste rodando, e só manda se houver pedido. Falhou: usa o caminho do Google por 10 s.
- Comandos vão pelos dois caminhos da internet; o celular reconhece o repetido pelo `id`.
- Com a tela do relógio apagada, longe, os avisos ainda dependem do caminho do Google (o aviso próprio é a próxima etapa).
- Segurança: `servidor/regras.json`, conferidas por `servidor/relogio/testar-regras.mjs`. Os dados do projeto que estão no
  código (`CaminhoProprio.java` e `CaminhoProprio.kt`) só identificam o servidor; não são senha.

- O banco tem um arquivo de regras só, e publicar troca todas: `servidor/regras.json` traz a parte do relógio (`pares`) e a da
  transmissão para outro celular (`tecnicos` e `assistir`, PR #205). Publique sempre o arquivo inteiro.

## Testes de campo e alertas (rodam no celular)

O pacote de leituras leva também `testes`: o estado dos dois testes, os ajustes em uso, os 10 eventos mais novos e a
resposta ao último comando. O relógio **só mostra**; quem julga é o celular (`src/core/testesCampo.ts`).

```json
"testes": {
  "estanqueidade": { "estado": "rodando", "canal": "hp", "inicio": 1796700000000, "decorridoMs": 61000, "inicial": 300.0, "atual": 299.1,
                     "semLeitura": false, "falhas": 1, "falhaMs": 7000, "maiorFalhaMs": 7000 },
  "vacuo": { },
  "ajustes": { "alertasAtivos": true, "hpMax": 450, "estanqDuracaoMin": 15, "estanqLado": "HP" },
  "eventos": [{ "id": "hpMax-1796700000000", "chave": "hpMax", "nivel": "Perigo", "titulo": "Pressão alta (HP)",
                "detalhe": "460,0 psi", "momento": 1796700000000, "valor": "460,0 psi", "limite": "limite: 450,0" }],
  "ultimoComando": { "id": "k3f9", "ok": false, "motivo": "Sem leitura de pressão" }
}
```

(`vacuo` tem os mesmos campos de `estanqueidade`; `ajustes` vai completo, ver `AjustesTestes`.)

- `estado`: `pronto`, `rodando`, `pausado`, `aprovado`, `reprovado` ou `inconclusivo`.
- Mais de 5 s sem leitura do instrumento é falha. Falhas acima de 10 % da duração, ou leitura que não volta em 2 min
  depois do fim: `inconclusivo`. Leitura real que comprove a reprovação vale sempre. Queda entre celular e relógio não conta.
- Celular antigo não manda `testes`: o relógio pede para atualizar o app do celular. Relógio antigo ignora o campo.

### Comandos (relógio → celular)

Mensagem no caminho `/refrigeracao/comando`:

```json
{ "id": "k3f9", "t": 1796700000000, "tipo": "teste", "teste": "estanqueidade", "acao": "iniciar", "ajustes": { } }
{ "id": "k3fa", "t": 1796700000000, "tipo": "ajustes", "ajustes": { } }
```

O `teste` leva os ajustes junto, para começar certo mesmo se a outra mensagem atrasar. `ajustes` vale mesmo atrasado (o relógio é
o dono), menos quando é mais velho que o último recebido; `teste` com mais de 6 s é recusado.

- `acao`: `iniciar`, `pausar`, `retomar` ou `zerar`. `ajustes` vai completo.
- `id` repetido não age duas vezes. Comando com `t` mais de 6 s atrás é recusado ("Comando atrasado"); o relógio desiste
  de esperar aos 8 s, e assim nenhum teste começa depois de ele avisar que ficou sem resposta.
- A resposta vem em `ultimoComando`, no pacote seguinte (mandado na hora).

### Quedas de sinal (relógio → celular)

Quando o sinal volta, o relógio conta a queda na mensagem `/refrigeracao/quedas`:

```json
{ "quedas": [{ "id": "r-1796700000000", "caminho": "bluetooth", "inicio": 1796700000000, "fim": 1796700018000 }] }
```

- É queda: mais de 5 s sem mensagem (15 s pela internet), com instrumento ligado ou teste rodando na última notícia.
  Mais de 2 h é app fechado ou aparelho desligado: não conta.
- O relógio repete a cada 10 s até o pacote de leituras trazer o `id` em `quedasRecebidas` (lista de textos).
  Para celular antigo (sem `testes`) não manda.
- O celular junta a elas as quedas entre o instrumento e ele (mais de 5 s sem leitura) e guarda as 500 mais novas em
  `refrigeracao.quedas.v1` (`src/relogio/quedas.ts`). Os dois trechos caindo juntos indicam que o app do celular parou.

## Versão do relógio (relógio → celular)

Ao abrir, o relógio grava o DataItem `/refrigeracao/relogio/versao` com `versaoCodigo` (long) e `versaoNome` (string).
O celular lê esse item para saber se precisa mandar atualização.

## Atualização pelo Bluetooth (celular → relógio)

1. O celular baixa o APK do relógio do Releases do GitHub (tag `relogio-N`, arquivo `Refrigeracao-Relogio-0.1.N.apk`).
2. Abre um canal (`ChannelClient.openChannel`) no caminho `/refrigeracao/apk` e manda o arquivo (`sendFile`).
3. O relógio grava, confere pacote, versão maior e mesma assinatura, e mostra o aviso "Atualizar o app?".
4. Um toque instala (PackageInstaller). Depois da primeira vez o Android pode dispensar a confirmação.

Na primeira vez, o relógio precisa da permissão "instalar apps desconhecidos". Se o relógio não tiver essa tela:

```
adb shell appops set app.refrigeracao.campo REQUEST_INSTALL_PACKAGES allow
```

## Atualização pela internet do próprio relógio

Ao abrir (no máximo a cada 6 h) ou no botão "Procurar" da tela de atualização, o relógio consulta
`api.github.com/repos/juliofernandesfreitas/refrigeracao/releases`, pega a maior tag `relogio-N` final com APK e N maior
que o instalado, baixa pela internet dele e segue o passo 3 acima (`atualizacao/BuscaInternet.kt`).
Só funciona enquanto o repositório estiver público.

## Atualização por depuração sem fio (celular → relógio)

Feita só pelo app do celular (ADB por Wi-Fi, pareado uma vez com o código do relógio).
Não depende de nada no relógio e serve também para a primeira instalação.

## Onde fica no app do celular

- Ponte nativa: `android/app/src/main/java/app/refrigeracao/campo/RelogioPlugin.java` (plugin "Relogio").
- Pacote de leituras: `src/relogio/pacote.ts`; envio a cada segundo: `src/relogio/ponte.ts`.
- Testes e comandos: `src/relogio/testes.ts` e `src/core/testesCampo.ts` (guardados em `refrigeracao.testes.v1`).
- Versões publicadas (GitHub Releases `relogio-N`): `src/relogio/versoes.ts`.
- Tela: Aparelhos › Relógio (`src/ui/RelogioTela.tsx`; testes e quedas em `src/ui/RelogioRegistro.tsx`).
