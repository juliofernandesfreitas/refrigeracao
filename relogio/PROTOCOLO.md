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
  "vacuometro": { "conectado": true, "micron": 1250, "bateria": 64 }
}
```

- Pressões em **psi relativo**, temperaturas em **°C**, SA e SR em **K**, vácuo em **mícron**.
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
- Versões publicadas (GitHub Releases `relogio-N`): `src/relogio/versoes.ts`.
- Tela: Aparelhos › Relógio (`src/ui/RelogioTela.tsx`).
