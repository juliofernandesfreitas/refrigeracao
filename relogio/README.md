# App do relógio (Wear OS)

App nativo (Kotlin + Jetpack Compose) para o Galaxy Watch. O app do celular é web (Capacitor) e não roda
no relógio, que não tem WebView. Este app só **mostra** o que o celular manda; todo cálculo fica no celular.

- Visual: protótipo "Refri Watch Pro" (Lovable), tema original **HUD Ciano**. Medidas em % da largura da tela
  (`tema/Medidas.kt`), como o `cqw` do protótipo.
- Build separado do app do celular: mexer aqui nunca quebra o APK do celular.
- Montagem: `.github/workflows/relogio.yml` gera `Refrigeracao-Relogio-0.1.N.apk` em Releases (tag `relogio-N`).
- Comunicação e atualização: ver `PROTOCOLO.md`.

## Pastas

- `tema/`: cores, fontes (Space Grotesk e JetBrains Mono, licença OFL), moldura HUD, cabeçalho, botões.
- `dados/`: leituras vindas do celular e o serviço que recebe.
- `atualizacao/`: recebe o APK novo, confere e instala.
- `telas/`: telas do relógio.
