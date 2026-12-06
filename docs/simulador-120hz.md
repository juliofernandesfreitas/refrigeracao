# Simulador: circuito refinado e 120 FPS

Resumo do que mudou, de como foi medido e do teste que falta fazer no Galaxy S25 Ultra.

## O que mudou

### Circuito
- **Líquido → mistura → vapor.** Cada partícula tem um limiar de vapor próprio. Quando o título passa dele, ela encolhe e volta como bolha (sem piscar nem trocar de cor de repente). As bolhas crescem com o título e, perto do vapor saturado, se esticam em riscos. Na sucção, o líquido vira gotículas.
- **Sem bolha antes da válvula.** Velocidade e aparência das partículas são suavizadas só rio abaixo (`suavizarParaTras`): o flash gas começa na expansão, nunca antes dela.
- **Curvas contínuas.** As partículas andam num trajeto de cantos arredondados (raio 0,01). Nas curvas das serpentinas não há mais quina nem salto.
- **Compressor alternativo sincronizado** (`cicloAlternativo`). Pistão, biela e palhetas seguem o ciclo real:
  - re-expansão do espaço morto, depois sucção (a palheta abre ~40° depois do ponto morto superior e fecha no inferior);
  - compressão, depois descarga (abre ~45° antes do ponto morto superior e fecha nele);
  - a abertura de cada palheta acompanha a vazão, e as marcas de gás no cilindro se aproximam quando ele comprime;
  - nenhum valor salta de um décimo de grau para o outro.
- **VET viva** (`aberturaVET`, `desenharVETMovel`):
  - o diafragma arqueia, a haste e a agulha se afastam da sede, a mola resiste e o jato passa pela folga;
  - a câmara do bulbo muda de cor com a temperatura que ele sente;
  - no hunting, a abertura oscila ¼ de período adiantada da frente de evaporação (o atraso do bulbo que sustenta a oscilação).

### Desempenho
- **Uma base opaca em cache** (fundo, ventiladores, tubos e peças). O quadro copia essa base uma vez e só redesenha "remendos", recortados, onde algo se mexe por baixo das peças: os ventiladores girando e, no hunting, o evaporador. Antes eram três cópias da tela inteira por quadro.
- Os remendos copiam só o pedaço das camadas que cai neles. O recorte é alinhado a pixels inteiros, e os remendos fora da tela (com zoom) são pulados.
- Base e tela com `alpha: false`: a cópia não precisa misturar transparência.
- Partículas desenhadas em lote: uma pintura por cor, em vez de uma por partícula.
- **Repintura nítida do zoom espalhada em 6 quadros**: tubos, peças e base, cada uma pintada e depois rasterizada. Antes, um quadro só pagava tudo.
- O contador de FPS atualiza o texto direto no elemento, sem re-renderizar o componente.

### Mesma velocidade a 60 e a 120 Hz
- A física das partículas anda em passos fixos de 1/240 s: 4 passos por quadro a 60 Hz, 2 a 120 Hz. Tempo, partículas e abertura da VET chegam ao mesmo lugar nas duas taxas, e há teste para isso.
- **Câmera lenta** = fluido a ¼ e zoom no tempo real; o zoom continua respondendo.
- **Pausa** = velocidade 0. O laço segue vivo, mas só desenha enquanto o zoom, um gesto ou a repintura nítida pedem. Parado, não gasta nada.

## Ambiente de teste

- **Navegador:** Chromium 158 sem tela (headless), no contêiner de desenvolvimento, com 4 núcleos Intel Xeon de 2,3 GHz e raster por software.
- **CPU 1×** é a máquina como está. **CPU 4×** é a mesma CPU 4 vezes mais lenta (`Emulation.setCPUThrottlingRate`), simulando um aparelho fraco sem GPU. Não substitui o S25 Ultra, que rasteriza na GPU.
- **Cena:** canvas de 768 × 768, preset câmara fria de resfriados, 600 quadros a 120 Hz por cena. "Pintado" é o tempo do quadro com a rasterização forçada.
- **Comando:** `node tools/medir-simulador/medir.mjs 768 1,4`.
- **Variação:** ±15% entre execuções. O hunting a 4× deu 8,3, 8,4 e 9,2 ms em três rodadas.

### Antes × depois (ms por quadro: média | p95 | pior)

Orçamento a 120 FPS: 8,33 ms por quadro. O "depois" desenha mais coisa que o "antes": 240 partículas em vez de 170, o mecanismo do compressor completo e a VET animada.

| Cena | CPU 1× antes | CPU 1× depois | CPU 4× antes | CPU 4× depois |
|---|---|---|---|---|
| Circuito inteiro · Normal | 1,45 \| 1,6 \| 3,3 | 1,21 \| 1,6 \| 3,3 | 6,48 \| 8,6 \| 11,3 | 6,98 \| 8,0 \| 9,7 |
| Zoom no compressor · Normal | 0,86 \| 1,1 \| 2,9 | 0,79 \| 1,1 \| 1,2 | 3,82 \| 5,8 \| 10,5 | 3,67 \| 4,5 \| 7,6 |
| Zoom no compressor · câmera lenta | 0,72 \| 0,8 \| 1,4 | 0,81 \| 0,9 \| 1,8 | 3,54 \| 5,2 \| 7,0 | 3,65 \| 4,4 \| 5,4 |
| Circuito inteiro · Hunting | 2,11 \| 2,8 \| 5,8 | 2,04 \| 2,4 \| 3,6 | 11,54 \| 14,9 \| 24,2 | 9,20 \| 10,4 \| 31,1 |
| Zoom na VET · Hunting | 1,41 \| 1,8 \| 2,3 | 1,00 \| 1,1 \| 1,5 | 7,65 \| 8,7 \| 17,4 | 4,27 \| 5,1 \| 6,6 |
| Pico da repintura nítida (zoom parou) | 6,91 \| 16,5 \| 16,5 | 4,62 \| 9,8 \| 9,8 | 30,56 \| 36,5 \| 36,5 | 20,11 \| 26,4 \| 26,4 |

**Leitura:**
- **CPU 1×:** todas as cenas ficam bem abaixo de 8,33 ms, e o pico da repintura nítida caiu de 16,5 para 9,8 ms.
- **CPU 4×:**
  - o hunting e o zoom na VET ficaram de 20% a 45% mais baratos;
  - o circuito Normal ficou empatado, dentro da variação, mesmo desenhando mais;
  - o pior caso que sobra é a primeira rasterização das peças numa escala de zoom nova (texto num tamanho novo). Ele acontece uma vez, quando o zoom para.

## Verificação feita aqui

- **Comandos:**
  - `npm ci`: ok.
  - `npm test`: 44 arquivos, 500 testes passando.
  - `npm run build`: ok.
  - `npm run android`: build e `cap sync` ok. Sem SDK Android no contêiner, então o APK não foi gerado.
- **Testes novos** (`tests/simulador-canvas-ritmo.test.ts`):
  - equivalência 60 × 120 Hz;
  - câmera lenta com zoom em tempo real;
  - pausa congelando sem redesenhar;
  - ciclo do compressor contínuo e coerente;
  - VET adiantada ¼ de período e diafragma ligado à agulha;
  - trajeto sem quinas;
  - suavização causal;
  - contador mostrando 60 e 120 FPS.
- **Regressão no HTML offline,** aberto por `file://` com a rede bloqueada (zero pedidos de rede, zero erros):
  - 6 equipamentos × 7 cenários;
  - toque no compressor (zoom e ficha da peça);
  - pinça com dois dedos;
  - botão 100%;
  - câmera lenta;
  - pausa (imagem congelada e contador "Pausado") e retomada;
  - retrato (412 × 915) e paisagem (915 × 412).
- **App (build de produção):**
  - Mais › Simulador abre o Laboratório;
  - "Ao vivo (manifold)" mostra o aviso de que precisa do APK com Bluetooth, como esperado no navegador;
  - volta ao Laboratório normalmente.

## Pendente: ensaio no Galaxy S25 Ultra

O aparelho físico não estava disponível aqui. Instale o APK gerado deste commit e faça o ensaio abaixo. Use "Suavidade de movimento: Adaptável" e, se possível, o "Exibir taxa de atualização" das opções do desenvolvedor.

1. **30 s do circuito inteiro.** Câmara fria de resfriados, cenário Normal, velocidade Normal, sem zoom.
2. **30 s com zoom no compressor.** Toque no compressor. Faça 15 s em Normal e 15 s em Câmera lenta, mexendo na pinça durante a câmera lenta.
3. **30 s de Hunting na VET.** Cenário Efeito hunting, toque na VET. O diafragma e a agulha devem abrir e fechar a cada 6 s, junto com a frente de evaporação.

Anote para cada um:
- a taxa da tela (deve ficar em 120 Hz);
- o FPS do contador do simulador (canto do canvas, por exemplo "120 FPS · 1,2 ms (pior 3,4)");
- o tempo de quadro médio e o pior que o contador mostra.

**Passou se:** o FPS fica em 118–120 e o tempo médio fica bem abaixo de 8,33 ms, com o "pior" raramente acima disso. Se a taxa cair para 60 Hz, o movimento deve continuar na mesma velocidade física, só menos fluido.

## Ferramentas

- `node tools/medir-simulador/medir.mjs [lado] [lentidões]`: mede as cenas de `tools/medir-simulador/cenas.ts` no Chromium sem tela.
- `node tools/html-offline/montar.mjs`: gera `dist-offline/Simulador-de-Refrigeracao.html`, o Laboratório num arquivo único que abre sem internet (JS, CSS e imagens embutidos, com a licença MIT do Preact).
