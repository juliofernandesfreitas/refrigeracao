# 21 — Propostas visuais do MTZ80-9VI (2B.4-A3)

**Data:** 2026-12-25 · **Situação:** o proprietário **escolheu a proposta 3 (híbrida)** em 2026-12-25; 2B.4-B iniciada pela [prévia](23-PREVIA-2B4B.md) · **Método:** [`20`](20-METODOLOGIA-GEOMETRICA.md) · **Base:** [`18`](18-COMPRESSOR-MTZ80-9VI.md), [`19`](19-CONCEPCAO-MECANICA-MTZ80.md)

As três usam **o mesmo modelo** (mesmas peças, identificadores e poses). O que muda é a linguagem visual. Representação **ilustrativa**, sem simulação física; geometria própria.

## 1. Proposta 1 — Corte técnico de engenharia

![P1](propostas-a3/p1-corte-tecnico.jpg)

- Corte X–Z pelo cilindro 1, planta em h = 104 com os dois cilindros, detalhe das válvulas, 20 chamadas com identificador e cotas coloridas por origem.
- **Gerado de verdade:** seções e arestas saem dos sólidos (OCCT). É vetor, amplia sem perder.
- **Força:** leitura mecânica e honestidade das cotas; é a mais próxima do motor 2D atual.
- **Fraqueza:** pouca sensação de profundidade; linhas ao fundo carregadas; o cilindro 2 só aparece na planta.

## 2. Proposta 2 — Corte industrial realista

![P2](propostas-a3/p2-corte-realista.jpg)

- Corte em setor com carcaça pintada, faces vermelhas, motor com chapas e fios, tubos de cobre, molas, óleo; cabeçote 1 explodido como vista complementar.
- **Gerado de verdade:** as duas imagens (Blender/Cycles, 64 e 48 amostras). **Conceitual:** textos da prancha.
- **Força:** aparência construtiva, profundidade, reconhecimento da máquina real.
- **Fraqueza:** peças se escondem; o moente e as bielas quase não aparecem nesta câmera; é a mais cara para animar e pesada no aparelho.

## 3. Proposta 3 — Visualização híbrida (recomendada)

![P3](propostas-a3/p3-visualizacao-hibrida.jpg)

- Carcaça em transparência, uma cor viva por conjunto, rótulos, gás em azul (baixa) e laranja (alta), planta complementar e quatro quadros do ciclo.
- **Gerado de verdade:** a imagem 3D, a planta e os quadros em θ = 0°, 90°, 180°, 270°. **Conceitual:** rótulos, toque para destacar, transparência regulável e animação contínua.
- **Força:** une realismo e didática; o conjunto por cor já é a unidade de destaque e de inspeção.
- **Fraqueza:** mais informação na tela; no celular os rótulos terão de aparecer por toque, não todos juntos.

**Recomendação:** proposta 3, usando a planta em corte para a animação e o detalhe de válvulas da proposta 1 na inspeção. **Escolha do proprietário (2026-12-25): proposta 3.** O complemento com as vistas da proposta 1 segue como sugestão, a decidir na 2B.4-B.

## 4. Dimensões: o que é verificado, estimado e proposto

| Origem | Exemplos |
|---|---|
| **F** fabricante (verificado) | Ø 288, altura 413, sucção h 265, descarga h 74, equalização h 68, cilindrada |
| **M** medido no STEP (verificado) | carcaça, pinos das molas R 117,5 a 45°/165°/−75°, visor, terminal, caminho final do tubo de descarga |
| **C** calculado | curso 34,58 e r 17,29 (com D = 50), face do cabeçote 126,8, nível de óleo ≈ 63 |
| **I** inferido | V a 90°, suporte do motor, ordem da pilha de válvulas |
| **E** estimado (sem margem determinada) | estator Ø 150, rotor Ø 70, pacote de chapas, silenciosos, molas, contrapeso |
| **P** proposto | D = 50, biela L = 62, alturas dos eixos 112 e 96, pino, saia, azimute da equalização |

Sentido de giro, número de parafusos e rebites, circuito de óleo e passagem de sucção continuam **a confirmar**.

**Diferenças em relação ao documento 19**, para decisão na 2B.4-B: subpeças novas `bloco.mancal_*.bucha`, `biela_n.parafuso`, `cabecote_n.junta_tampa`, `carcaca.visor_oleo.vidro`, `motor.estator.enrolamento_ranhuras` e `abas`, `motor.rotor.gaiola`, `descarga_interna.silencioso_n.{tubo_interno,chicana,entrada}`. Os `acessorios` externos não foram modelados. A conexão de equalização entrou no modelo depois das imagens (atrás, fora do quadro das vistas em corte).

## 5. Viabilidade no renderizador Vulkan atual

Análise do código; **nada foi implementado nem medido em aparelho**. O motor hoje desenha formas 2D por distância (cápsula, caixa, arco, quadrilátero), um atlas só para o texto, acabamentos procedurais, transparência e tabelas de movimento (64 movimentos, 128 quadros, 8 canais), com limite de 8000 formas e 200 rótulos. Não tem imagem colorida, *sprite*, malha 3D nem iluminação.

| Proposta | Com o motor atual | Recurso adicional | Risco |
|---|---|---|---|
| **1** | **Parcial.** A seção A tem 117 faces (cerca de 1 600 triângulos, cada um como quadrilátero): cabe. As 14 475 arestas de fundo das duas vistas **não cabem** | conversor de SVG para a cena; contornos simplificados; possível forma "polígono" para evitar frestas | baixo a médio |
| **2** | **Não** | textura RGBA e forma *sprite* (o motor já cria texturas, inclusive RGBA 1D); imagens pré-renderizadas em camadas (fundo fixo + peças móveis em vista ortogonal); APK novo | médio a alto: cada camada de tela cheia são cerca de 9,6 MB sem compressão; 128 quadros inteiros seriam inviáveis |
| **3** | **Parcial.** Cores, transparência, destaque e movimento existem; o volume realista não | o da proposta 2 para o visual renderizado; ou versão vetorial com degradês (acabamento "metal" existente), sem pré-render | médio |

Em vista de perspectiva, mover um *sprite* não reproduz o movimento real; a animação pré-renderizada deve usar a planta ou o corte em vista **ortogonal**, onde pistão é translação e biela é translação com rotação, o que as tabelas atuais já exprimem. Sombras e oclusões gravadas na imagem ficam aproximadas.

## 6. O que não foi feito

Nenhum código do aplicativo, do motor ou da BCCT; nenhum APK, merge ou teste em aparelho; o PR 177 não foi tocado; a 2B.4-B não foi iniciada.
