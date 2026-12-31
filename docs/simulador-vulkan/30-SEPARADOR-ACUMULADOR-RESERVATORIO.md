# 30 — Separador de óleo, acumulador de sucção e reservatório de líquido

> O reservatório deitado foi trocado pelo **tanque de líquido vertical** ([`32`](./32-TANQUE-DE-LIQUIDO-VERTICAL.md)). O que está aqui sobre ele vale para os APKs 0.1.195 e 0.1.196.

**Situação (2026-12-26):** no motor Vulkan, na câmara fria em escala, sempre em corte. Publicação autorizada pelo proprietário (§1), prevista no APK 0.1.195. Sem teste em aparelho. Canvas 2D, compressor e BCCT não mudaram.

![Circuito e as três peças de perto, desenhados pelo motor](propostas-30/no-simulador.jpg)

## 1. Autorização

- As três peças ficam na câmara fria; acumulador e separador podem ser desligados no menu "Peças". O reservatório fica sempre.
- Durante a prévia, o proprietário autorizou: "Quando terminar, você pode publicar, você pode mesclar e publicar já. O aplicativo sem pedir minha autorização, só faz." Vale só para esta entrega.
- Entre "sempre em corte" e "abre ao aproximar", foi adotada a primeira, a recomendada, **sem escolha expressa dele**: mostra o funcionamento já de longe e dispensa imagens da peça fechada.

## 2. Referências

| Peça | Referência | Fonte |
|---|---|---|
| Separador | Danfoss OUB 4 | [ficha AI213886423775en-000801](https://assets.danfoss.com/documents/162392/AI213886423775en-000801.pdf) |
| Acumulador | Sanhua ACM-P00127-181 | catálogo da série P |
| Reservatório | 17 l, volume publicado da unidade Danfoss 114N3626 | [`26`](./26-REAVALIACAO-GRAFICA.md) §13 |

Geometria própria. Nenhum CAD, figura ou logotipo de fabricante entra no repositório. Os modelos certos para este compressor e esta instalação são **a confirmar**.

## 3. Origem das medidas

Lista completa em [`pecas.py`](../../modelagem/vasos/pecas.py), com a origem de cada valor.

| Origem | Separador | Acumulador | Reservatório |
|---|---|---|---|
| Ficha (F) | altura 263 mm, flange 131 mm, alturas e avanço das conexões | altura 327,2 mm, diâmetro 127 mm, tubos de 22,4 mm, furo de óleo de 1,4 mm, tela | volume de 17 l |
| Medido no corte (I) | câmara, divisória, boia, malha | furo de equilíbrio | nenhuma |
| Estimado (E) ou proposto (P) | parede; curso da boia; conexão de óleo girada para o plano do corte | parede; posição dos tubos e do U | formato (541 × Ø200 mm), pescador e conexões |

O plugue fusível do acumulador não foi desenhado.

## 4. Verificação dos sólidos

Todos os sólidos são válidos e não há interferência acima de 1 mm³, com uma exceção: com a boia levantada, alavanca e agulha se sobrepõem em 1,7 mm³, no ponto em que se tocam.

## 5. No motor

- Separador e acumulador aparecem 1,25 vez maiores que o resto; o reservatório, na escala do circuito.
- As imagens saem de [`motor.py`](../../modelagem/vasos/motor.py); movimento e fluido são calculados em `native/shaders/vasos.glsl`.
- Caminhos, sondas, pressostatos, setas e áreas de toque mudam com a escolha do menu (`arranjoVulkan.ts`), nos quatro tamanhos dos trocadores ([`26`](./26-REAVALIACAO-GRAFICA.md) §18). Com o condensador reduzido, a descarga passa por cima do separador e desce entre os dois.
- Separador e acumulador entram na barra de peças quando ligados.

| O que varia | De onde vem | Nível |
|---|---|---|
| Vapor que chega e sai do acumulador e do reservatório | Estado do cenário no modelo do app | Do modelo |
| Boia, alavanca e agulha | Função só do nível de óleo | Cinemático; curso proposto |
| Ciclo do óleo no separador | Relógio da animação, 12 s | Ilustrativo |
| Nível do acumulador | Fundo com óleo; **cheio** no retorno de líquido | Ilustrativo |
| Nível do reservatório | Médio; baixo na falta de gás | Ilustrativo |
| Caminho do fluido | Campo por Laplace sobre a seção | Ilustrativo; não é velocidade nem vazão |

**Retorno de líquido com acumulador:** o cenário da BCCT mostra líquido chegando ao compressor e não foi alterado. Por isso o acumulador aparece cheio, sem conseguir segurar mais. A ficha da peça explica.

**APK antigo:** o motor do 0.1.193 ignora a marca `VASO` e mostra o desenho simples. Conferido com o motor atual sem as imagens, não com o do 0.1.193.

## 6. Como refazer

A partir de `modelagem/`, com as pastas de saída já criadas (`M` malhas, `R` renders, `P` prévia):

```bash
for p in separador acumulador tanque; do python -m vasos.gerar M $p; done
python vasos/render.py M R separador corte    # com o python do bpy; vistas e peças em render.py
for p in separador acumulador tanque; do python -m vasos.campo M P $p; done
python -m vasos.motor R P
```

## 7. Verificado e não verificado

**Verificado no computador (2026-12-26):** imagens das quatro escolhas do menu com os dois compressores (menos o semi-hermético sem as peças) e das peças de perto; trocadores em 80%, 60% e 50%; cenários normal, falta de gás e retorno de líquido; `ctest` 10 de 10, com um teste próprio das peças; `npm test`; `npm run build`.

**Não verificado:** S25 Ultra (aparência, toque, FPS, calor e memória). As imagens novas ocupam cerca de 56 MB de memória de vídeo (calculado pelo tamanho, não medido).

**A confirmar:** onde a linha de óleo entra no compressor (no desenho, ela chega por trás do cárter) e os modelos certos das peças.

**Próximo passo:** teste do proprietário no aparelho. Falta a solenoide, última das sete peças ([`28`](./28-SETE-COMPONENTES.md)).
