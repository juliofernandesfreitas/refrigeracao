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

## Atualização por depuração sem fio (celular → relógio)

Feita só pelo app do celular (ADB por Wi-Fi, pareado uma vez com o código do relógio).
Não depende de nada no relógio e serve também para a primeira instalação.

## Onde fica no app do celular

- Ponte nativa: `android/app/src/main/java/app/refrigeracao/campo/RelogioPlugin.java` (plugin "Relogio").
- Pacote de leituras: `src/relogio/pacote.ts`; envio a cada segundo: `src/relogio/ponte.ts`.
- Versões publicadas (GitHub Releases `relogio-N`): `src/relogio/versoes.ts`.
- Tela: Aparelhos › Relógio (`src/ui/RelogioTela.tsx`).
