# App do relógio (Wear OS)

App nativo (Kotlin + Jetpack Compose) para o Galaxy Watch. O app do celular é web (Capacitor) e não roda
no relógio, que não tem WebView. Este app só **mostra** o que o celular manda; todo cálculo fica no celular.

- Visual: "Refri Watch Pro", com **14 temas** escolhidos no próprio relógio (Sistema → Tema). Medidas em % da
  largura da tela (`tema/Medidas.kt`), como o `cqw` do protótipo: o mesmo desenho serve no Watch 7 de 40 e 44 mm.
- Build separado do app do celular: mexer aqui nunca quebra o APK do celular.
- Montagem: `.github/workflows/relogio.yml` gera `Refrigeracao-Relogio-0.1.N.apk` em Releases (tag `relogio-N`).
- Comunicação e atualização: ver `PROTOCOLO.md`.

## Temas

**Aro, Cor cheia, Ciclo e Manômetro** (`temas/visual/`) são os temas de letra grande. São 8 páginas: Pressões,
Superaquecimento e sub-resfriamento, Vácuo, Estanqueidade, Alicate, Medidas (gráfico, temperaturas, mínimo, média e
máximo, baterias), Alertas e Ajustes.

- Tudo é desenhado numa grade de 480 × 480 (`Grade.kt`), que é a tela de 44 mm; em 40 mm encolhe junto.
- `Cara.kt` tem a letra e as cores de cada um; `Dados.kt` e `Visores.kt`, o que mostrar (com testes em
  `DadosVisuaisTest`); `Aro.kt`, `Cheia.kt`, `Ciclo.kt` e `Manometro.kt`, o desenho; `Listas.kt`, as páginas de lista.
- Pressão de alta acima do limite toma a tela inteira até tocar em Fechar. Não aparece com o teste de estanqueidade
  em andamento, em que a pressão alta é de propósito.
- A escala verde de temperatura do Manômetro só aparece para fluidos de temperatura única (R-22, R-32, R-134a,
  R-290, R-404A, R-410A, R-507A, R-1234yf). Nos outros a mesma pressão tem duas temperaturas.
- Fontes com licença OFL: Barlow Semi Condensed, Sofia Sans Extra Condensed, Lexend e B612.

Os outros: Tema Original (HUD Ciano), **Leitura Fácil**, Samsung 01 a 05 e Garmin 01, 03 e 05. Cada um tem as mesmas 11 páginas
(deslizar ou girar o aro): Painel, Manifold, Manifold 02, Temperaturas, Alicate, Estanqueidade,
Vacuômetro, Alertas, Sistema, Tile e Mostrador.

- **Leitura Fácil** (`temas/leitura/`): feito para ler de relance. Cada tela mostra no máximo dois números
  grandes (cerca de 3× a letra dos outros temas) e o essencial logo abaixo; os detalhes ficam rolando a tela.
  Botões redondos grandes nos testes. A página "Tile" vira "Resumo" (LP, HP, vácuo e SH). O "Tamanho do texto"
  não muda este tema, que já é grande.
- **Alicate**: o que está no visor do alicate amperímetro (corrente e tensão, contínua e alternada, resistência e as outras
  funções), com o mínimo e o máximo e um arco com a escala. Mostra HOLD, REL, INRUSH e bateria fraca; "OL" vira "Acima da escala" e
  borne errado aparece por extenso. O desenho aprovado e o motivo de cada escolha estão em `docs/relogio-alicate.md`. A letra já é
  grande: o "Tamanho do texto" não muda esta página.
- Os temas Garmin são só identidade visual; o app roda no Galaxy Watch.
- **Tile** e **Mostrador** são páginas do app com o desenho de um bloco e de um mostrador; não são um Tile
  nem um mostrador (watch face) do sistema.
- Gerenciador de temas: miniaturas dos temas, prévia das páginas, Aplicar (fica gravado) e Restaurar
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
  estanqueidade, vácuo, alertas e ajustes gravados.
- `temas/`: pager, gerenciador de temas e telas sobrepostas (`AppRelogio.kt`, `Sobrepostas.kt`), estilos
  (`Tema.kt`, `Estilos.kt`), peças comuns (`comum/`), as 11 páginas do original (`original/`) e as 11 páginas
  dos oito temas novos (`novos/`, ligadas por `samsung/` e `garmin/`).

## Testes

`gradle testDebugUnitTest` roda os testes do monitor, o teste do gerenciador de temas e tira as fotos
de todas as páginas de todos os temas em 44 mm (`app/build/capturas/`), em 40 mm (`app/build/capturas-40mm/`) e em 44 mm com
o texto Máximo (`app/build/capturas-maximo/`). As fotos
são do Robolectric no computador; não substituem o teste no relógio.
