# App do relógio (Wear OS)

App nativo (Kotlin + Jetpack Compose) para o Galaxy Watch. O app do celular é web (Capacitor) e não roda
no relógio, que não tem WebView. Este app só **mostra** o que o celular manda; todo cálculo fica no celular.

- Visual: "Refri Watch Pro", com **10 temas** escolhidos no próprio relógio (Sistema → Tema). Medidas em % da
  largura da tela (`tema/Medidas.kt`), como o `cqw` do protótipo: o mesmo desenho serve no Watch 7 de 40 e 44 mm.
- Build separado do app do celular: mexer aqui nunca quebra o APK do celular.
- Montagem: `.github/workflows/relogio.yml` gera `Refrigeracao-Relogio-0.1.N.apk` em Releases (tag `relogio-N`).
- Comunicação e atualização: ver `PROTOCOLO.md`.

## Temas

Tema Original (HUD Ciano), **Leitura Fácil**, Samsung 01 a 05 e Garmin 01, 03 e 05. Cada tema tem as mesmas 11 páginas
(deslizar ou girar o aro): Painel, Manifold, Manifold 02, Temperaturas, Estanqueidade, Vacuômetro, Elevação,
Alertas, Sistema, Tile e Mostrador.

- **Leitura Fácil** (`temas/leitura/`): feito para ler de relance. Cada tela mostra no máximo dois números
  grandes (cerca de 3× a letra dos outros temas) e o essencial logo abaixo; os detalhes ficam rolando a tela.
  Botões redondos grandes nos testes. A página "Tile" vira "Resumo" (LP, HP, vácuo e SH). O "Tamanho do texto"
  não muda este tema, que já é grande.
- **Elevação** é o teste de subida do vácuo com a bomba isolada (Δµ, taxa em µ/min, inicial, atual, limite e
  tempo). Das imagens de altitude ficou só o visual.
- Os temas Garmin são só identidade visual; o app roda no Galaxy Watch.
- **Tile** e **Mostrador** são páginas do app com o desenho de um bloco e de um mostrador; não são um Tile
  nem um mostrador (watch face) do sistema.
- Gerenciador de temas: miniaturas dos 9 temas, prévia das 11 páginas, Aplicar (fica gravado) e Restaurar
  original. Trocar de tema só troca o desenho: cronômetros, testes, alertas e histórico continuam.
- Números nunca são inventados: os ponteiros e arcos andam suaves até a leitura nova, mas o número mostrado é
  sempre a leitura real. Sem dado do celular aparece "--" e o aviso "Sem sinal do celular".
- Economia de energia (Sistema): fundo preto, sem animação, sem ponteiro de segundos. Alto contraste: cores
  mais fortes no tema original.
- Tamanho do texto (Sistema): Normal, Grande (1,2×) ou Máximo (1,4×). Em Grande e Máximo a página inteira
  aumenta e rola na vertical; cada linha encolhe só o que precisa para caber no círculo na altura em que está
  (cabeçalho e rodapé ficam no tamanho Normal). O Mostrador não muda. Em Normal o desenho é o de sempre.
- Na primeira abertura depois de instalar, o app mostra a lista dos temas uma vez.

## Pastas

- `tema/`: cores, fontes (Space Grotesk e JetBrains Mono, licença OFL), medidas e peças do tema original.
- `dados/`: leituras vindas do celular e o serviço que recebe.
- `atualizacao/`: recebe o APK novo, confere e instala.
- `monitor/`: o que não depende do tema: histórico (30 min), MIN/AVG/MAX, cronômetro, testes de
  estanqueidade, vácuo e elevação, alertas e ajustes gravados.
- `temas/`: pager, gerenciador de temas e telas sobrepostas (`AppRelogio.kt`, `Sobrepostas.kt`), estilos
  (`Tema.kt`, `Estilos.kt`), peças comuns (`comum/`), as 11 páginas do original (`original/`) e as 11 páginas
  dos oito temas novos (`novos/`, ligadas por `samsung/` e `garmin/`).

## Testes

`gradle testDebugUnitTest` roda os testes do monitor, o teste do gerenciador de temas e tira as 110 fotos
(10 temas × 11 páginas) em 44 mm (`app/build/capturas/`), em 40 mm (`app/build/capturas-40mm/`) e em 44 mm com
o texto Máximo (`app/build/capturas-maximo/`). As fotos
são do Robolectric no computador; não substituem o teste no relógio.

## Mostrador e complicações

- `app/.../complicacoes/`: o app oferece nove complicações: Pressão de baixa, Pressão de alta, EV
  (evaporação), CO (condensação), Superaquecimento, Subresfriamento e Vácuo (texto curto, texto longo e
  "valor na faixa", para arcos, anéis e agulhas), Fluido (texto) e Gráfico das pressões (imagem dos
  últimos 10 min, `Tendencia.kt`, um ponto a cada 5 s guardado mesmo com o app fechado).
  `Complicacoes.avisar` (a cada mensagem do celular) pede redesenho só do número que mudou, no máximo a
  cada 3 s; o gráfico, a cada 30 s. A cada 5 min o sistema pergunta de novo (vira "--" se o celular parou
  de mandar). Escalas: baixa 0–250 psi, alta 0–600 psi, EV −40–40 °C, CO 0–80 °C, SA/SR 0–20 K, vácuo
  0–100 % do caminho 25.000 → 500 µ em escala logarítmica.
- `mostrador/`: os mostradores no Watch Face Format 2, um APK sem código para cada (um "sabor" do Gradle
  por mostrador, `src/<sabor>/res`): `hud` (pacote `app.refrigeracao.campo.mostrador`), `manometros`,
  `cronografo`, `gelo`, `aco` e `corrida` (`app.refrigeracao.campo.mostrador.<sabor>`), todos com a mesma
  chave. Os quadros já vêm com as complicações do app (`primaryProvider`); o app lista os pacotes em
  `SAFE_WATCH_FACES`, então não pede permissão (mostrador novo = sabor novo + pacote nessa lista).
  - `colecao.py` desenha os cinco novos uma vez só: o que fica parado (aro, números, grade, rótulos) vira
    `fundo.png`; os ponteiros viram PNG; o que mexe (agulhas e anéis girando pela leitura, números, hora
    digital, data) vai para o `watchface.xml`; a prévia junta tudo. Depois `node mostrador/render.cjs
    [pasta]` faz os PNG (e a folha com todas as prévias). Não editar XML nem PNG à mão.
  - `gerar.py` faz o HUD (a prévia dele sai de `opcoes/`, `faces.py` + `node previa.cjs`).
  - Ponteiro dos segundos: `Sweep` 10 vezes por segundo (liso, como mecânico); some no modo sempre ligado.
    Som de tique-taque não existe para mostrador de terceiros (só nos da própria Samsung).
  - Desenhos próprios, sem nome ou logo de marca de relógio.
- O `relogio.yml` confere cada `watchface.xml` com o validador oficial (github.com/google/watchface)
  e publica `Relogio-Mostrador-<sabor>-0.1.N.apk` na mesma Release `relogio-N` (o nome fica depois do APK
  do app na ordem alfabética do GitHub: o relógio até a 0.1.20 pega o primeiro .apk). O celular faz um
  botão por mostrador (`src/relogio/versoes.ts`, nomes em `NOMES_MOSTRADOR`).
- Instalar: Aparelhos › Relógio › Depuração sem fio › "Instalar <mostrador> pelo Wi-Fi", ou pelo PC
  com `adb install Relogio-Mostrador-<sabor>-0.1.N.apk`.
