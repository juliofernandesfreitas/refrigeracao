# 26 · Reavaliação gráfica: o compressor dentro do circuito

**Data:** 2026-12-26 · **Situação:** proposta, revisão 2 **aguardando aprovação do proprietário**. O §11 traz a revisão e **vale sobre o que for diferente nos §§3 a 10**. Só documento e imagens: nenhum código, APK, merge ou publicação.
**Origem:** o proprietário testou o APK 26122523 no S25 Ultra e **não ficou satisfeito com a qualidade gráfica nem com a apresentação do compressor**.

## 1. O que ele pediu

- Simulador 2D sofisticado, detalhado, realista e com fundamento científico.
- Compressor funcionando **no circuito** desde a abertura.
- Tocar no compressor só aproxima e centraliza a câmera, com suavidade, como no Canvas 2D.
- O mesmo mecanismo segue em movimento: sem trocar de cena, parar a animação ou abrir outra representação. Sem depender de "Ver mecanismo".
- Fim da aparência de fotografia ampliada: peças 2D animáveis independentes, nitidez, profundidade, materiais e acabamento industrial.
- Reaproveitar a geometria própria do MTZ80 e deixar o caminho aberto para o 3D, sem antecipá-lo.
- Não reformular agora toda a navegação e os gestos; BCCT intacta; meta de 120 FPS sem declarar o que não foi medido.

## 2. Análise: por que ficou assim

Leitura do código em `53d384a`. Nenhuma medição no aparelho.

| O que se vê | Causa |
|---|---|
| Dois compressores que não conversam | O circuito desenha um compressor com cápsulas e caixas (`equipamentosCena.ts`); o MTZ80 detalhado vive em outra cena, aberta pelo cartão (`openDetail`) |
| Aparência de fotografia | O conjunto em corte é **uma imagem só**, em perspectiva, com a luz pronta e congelada em θ = 75°. Nada dentro dela se move |
| Mecanismo separado do compressor | As peças móveis só existem na vista de cima. Nessa vista não aparecem motor, óleo nem silenciosos |
| Perde nitidez ao ampliar | Imagem de 1080 px numa tela de 1440, e nenhum contorno independente dela |
| Pode cintilar quando pequena | As texturas têm um só nível de tamanho (`mipLevels = 1`): reduzir a imagem para o tamanho do circuito pula pixels |
| O toque abre em vez de aproximar | O motor mostra moldura e cartão; "Inspecionar" e "Ver por dentro" trocam a cena (`applyDetail`) e reposicionam a câmera (`setWorld`) |
| A câmera nativa não sabe focar uma peça | `CameraMotion` tem inércia, duplo toque e restaurar. Falta "ir até esta caixa", que o Canvas tem (`focarCaixa`) |

**O que serve e fica:** sólidos com identificadores estáveis e `poses(θ)`; forma "imagem" com atlas, toque por pixel e contorno; tabela de movimentos (128 posições por volta); câmera, gestos e ciclo de vida. O problema está na **vista escolhida** e na **separação das cenas**, não no motor.

## 3. A vista que resolve

![Corte em quarto, estilo recomendado](propostas-26/a-industrial.jpg)

**Corte em quarto, visto de frente pela bissetriz dos cilindros, em projeção ortográfica.** Os cilindros do MTZ80 formam um V a 90° na horizontal. Retirando só o quarto entre eles e olhando a 45°, aparecem juntos: motor, eixo, virabrequim, bielas, **os dois pistões**, válvulas, silenciosos, molas e óleo.

Vantagem técnica: em projeção ortográfica, o que era movimento em 3D vira operação 2D simples.

| Peça | No espaço | Na tela | Exato? |
|---|---|---|---|
| Pistões | deslizam na horizontal | andam na horizontal, com 0,707 do curso (cos 45°) | sim |
| Moente | gira em torno do eixo | vai e volta na horizontal | sim |
| Eixo | gira sobre si | parado; só o canal de óleo anda | sim |
| Biela | gira e desloca | cabeça e pé andam na horizontal; a haste encurta e alonga | cabeça e pé sim; haste quase |
| Rotor | gira sobre si | desenho das barras corre sobre o cilindro | sim |
| Braços e contrapeso | giram em torno do eixo | sequência curta de quadros | por quadro |

Não é preciso desenhar em 3D, e nada é inventado para "parecer" que se move: posição e ordem vêm de `poses(θ)`.

## 4. Arquitetura gráfica: opções

| | A. Tudo vetorial | B. Tudo iluminado em tempo real | **C. Peças pré-iluminadas + contorno vetorial (recomendada)** |
|---|---|---|---|
| Como é | seções do OCCT viram malha 2D com degradês | cada peça leva cor, relevo e material; o *shader* calcula a luz | cada peça é uma imagem do Cycles, com o contorno guardado como campo de distância |
| Nitidez | máxima | a da imagem | contorno nítido em qualquer zoom; textura com dois níveis de detalhe |
| Realismo | ilustração técnica | bom, mas perde reflexos e sombras suaves | o mais alto: metal, sombra e reflexo calculados com calma, no computador |
| Custo por quadro | geometria nova e outro *pipeline* | 3 a 4 leituras de textura por pixel | 1 a 2 leituras; *pipeline* atual |
| Risco | alto | médio | baixo: usa a forma "imagem" que já existe |

**Por que a luz pronta não repete o erro:** o que dava cara de fotografia era a cena inteira numa imagem só. Aqui cada peça é separada, e a luz não gira junto com ela.

**Conferência feita (θ = 210°):** peças montadas (esquerda) contra o render completo (direita).

![Peças montadas contra render completo](propostas-26/conferencia-210.jpg)

- **As posições coincidem** a olho em todas as peças.
- **O sombreado não é idêntico:** diferença média de 10,7 em 255, com 8 % dos pixels acima de 40. Ela se concentra no topo polido dos pistões, que espelha o que está perto, e na sombra do vão do rotor. Parte é ruído das poucas amostras.
- **Correção prevista na E1:** duas imagens por pistão (perto e longe da válvula) misturadas pela posição, e acabamento menos espelhado. O canal de mistura já existe na tabela de movimentos.

Reflexo calculado na hora (relevo por pixel) fica como etapa opcional, só se o ganho for visível.

### Como fica por dentro

```text
CadQuery/OCCT ── identificadores, poses(θ), corte em quarto
      │
Blender/Cycles ── cor de cada peça · contorno · mapa de toque
      │
atlas único (2 níveis de detalhe, versões reduzidas) ── no APK
      │
cena do circuito (RSC1 v4) ── formas de hoje + formas "imagem" do compressor
      │
mesma cena, mesmo relógio, mesma câmera ── o toque só move a câmera
```

| Mudança no motor | Por quê |
|---|---|
| Formas de imagem na cena do circuito, com atlas pelo nome (`RSC1` versão 4) | hoje o formato recusa imagens no circuito |
| Versões reduzidas das texturas (*mipmaps*) | compressor pequeno sem cintilar |
| Quadro da sequência na tabela de movimentos (há um canal reservado) | braços e contrapeso |
| Desenho enrolado em cilindro | rotor e canal de óleo |
| Contorno por campo de distância | nitidez no zoom; é a técnica já usada nas letras |
| "Ir até a caixa" em `CameraMotion` | mesma suavidade do Canvas (aproximação exponencial, τ = 0,12 s) |

**Memória estimada (cálculo, não medição):** a 4 px/mm, que é a escala do compressor focado numa tela de 1440, são cerca de 5,2 milhões de pixels: 27 MiB sem compressão ou 6,7 MiB em ASTC 4×4, com as versões reduzidas. O nível de detalhe do mecanismo (8 px/mm) soma cerca de 1,2 MiB em ASTC. O suporte a ASTC no aparelho será consultado na abertura; sem ele, vai sem compressão. As duas vistas de hoje (conjunto e mecanismo) somam cerca de 14 MiB de cor.

**120 FPS:** a proposta acrescenta poucas formas, mas várias camadas sobrepostas quando o compressor enche a tela. **O custo é desconhecido até medir no S25 Ultra**; se passar do orçamento de 8,3 ms, o primeiro corte é juntar as camadas fixas.

**3D futuro:** sólidos, identificadores, `poses(θ)`, materiais e parâmetros são os mesmos. O corte em quarto e as imagens são só mais uma saída. Nenhuma linha de 3D entra agora.

## 5. Propostas visuais

Mesma geometria e mesma vista; muda o acabamento.

| A. Industrial realista (**recomendada**) | B. Peça didática cortada | C. Cor por função |
|---|---|---|
| ![A](propostas-26/a-industrial.jpg) | ![B](propostas-26/b-didatica.jpg) | ![C](propostas-26/c-funcao.jpg) |
| cada corte com o aspecto do próprio material | faces cortadas em vermelho | laranja no mecanismo, azul no rotor, vermelho na descarga, magenta nas válvulas, verde na suspensão |
| mais sofisticada; menos imediata para leigo | leitura rápida do que foi cortado; o vermelho domina | mais didática; menos realista |

A proposta C pode virar, mais tarde, um modo "cores por função" sobre a A. Não entra no plano agora.

![No circuito e aproximado](propostas-26/circuito.jpg)

**Protótipo descartável:** circuito, toque e câmera do Canvas 2D, com o desenho do compressor trocado. Serve para julgar aparência e movimento; não é o motor Vulkan e não mede desempenho. Página privada do proprietário: https://claude.ai/artifact/26hKF2ySCmfHiCU4ybuF9P

**Limites das prévias:** os tubos do circuito encontram a carcaça no topo e na base, mas no MTZ80 as conexões ficam atrás, a 265 mm (sucção) e 74 mm (descarga); as barras claras do rotor são ilustrativas; pressostatos e etiquetas de alta e baixa foram afastados para o compressor maior caber, o que na E4 precisa de arranjo próprio em retrato e paisagem; não há gás em movimento nem abertura das válvulas; a passagem entre quadros do virabrequim ainda se nota de perto. O perfil da carcaça foi suavizado só na cópia de prova.

## 6. Ciência: o que se pode afirmar

- **Cinemático:** pistões, bielas e virabrequim, pela relação biela-manivela ([`19`](19-CONCEPCAO-MECANICA-MTZ80.md) §6), sobre medidas em parte propostas.
- **Ilustrativo:** válvulas, gás, óleo em movimento, barras do rotor e cores.
- **Câmera lenta, sempre declarada:** a animação dá cerca de 1 volta por segundo; o compressor real gira a 3500 rpm a 60 Hz.
- **Origem das medidas:** externas do fabricante; internas estimadas, inferidas ou propostas (`parametros.json`). O cartão continua dizendo isso.
- **BCCT:** nenhuma mudança. O desenho lê o estado do cenário (óleo, retorno de líquido, descarga quente), como hoje.

## 7. Onde o MTZ80 aparece

O MTZ80 é **alternativo hermético** comercial (R-404A entre outros, [`18`](18-COMPRESSOR-MTZ80-9VI.md)). Nenhuma montagem pronta do app combina com ele:

| Montagem | Compressor no app | MTZ80 serve? |
|---|---|---|
| Câmara fria de resfriados | alternativo semi-hermético | só se a construção mudar para hermético |
| Geladeira doméstica | alternativo hermético | **não**: é um compressor de outro porte |
| Demais | rotativo, parafuso, aberto, semi-hermético | não |

Trocar o desenho sem trocar o compressor seria mostrar uma coisa e nomear outra. Opções:

1. **Recomendada:** a câmara fria passa a abrir com alternativo **hermético**. É mudança de uma palavra em `src/core/simulador/model/equipmentPreset.ts`, que pertence à BCCT: **exige aprovação expressa e teste**. O semi-hermético continua disponível no seletor.
2. Deixar a montagem como está: o MTZ80 só aparece quando a pessoa escolhe "Hermético" numa montagem comercial.

A geladeira mantém o desenho atual nas duas opções.

## 8. Toque

| Gesto | Hoje | Proposta |
|---|---|---|
| Toque no compressor | moldura e cartão; "Inspecionar" e "Ver por dentro" abrem outra cena | a câmera aproxima e centraliza acima de um cartão compacto; o mecanismo continua |
| Toque com o compressor aproximado | — | destaca a peça tocada (contorno) e o cartão mostra o texto dela |
| Toque fora, "×" ou voltar | tira a moldura | fecha o cartão, como hoje; "Centralizar" volta ao circuito inteiro |
| Pinça, arrasto, duplo toque | — | sem mudança |

No compressor, os botões "Inspecionar" e "Ver por dentro" deixam de aparecer. Nas outras peças nada muda agora.

## 9. Plano em etapas pequenas

Cada etapa pede autorização própria, termina com teste e deixa o app funcionando.

| Etapa | Entrega | Como se confere | Mexe em |
|---|---|---|---|
| **E1. Vista e peças** | corte em quarto no modelo, perfis suaves, peças separadas, atlas e mapa de toque | peças montadas comparadas com o render inteiro em 8 posições; movimento contra `poses(θ)` | `modelagem/` |
| **E2. Imagens no circuito** | cena versão 4 com imagens, versões reduzidas das texturas | testes no lavapipe com Validation Layers; as cenas atuais idênticas | `native/`, serializador |
| **E3. Movimento** | quadros do virabrequim e desenho enrolado do rotor | imagens do motor contra as do E1 | `native/` |
| **E4. Compressor no circuito** | MTZ80 funcionando desde a abertura, tubos ligados nas conexões certas, óleo e alertas do cenário | testes da cena; imagens em retrato, paisagem, claro e escuro | `src/ui/simulador/native/` |
| **E5. Toque que aproxima** | "ir até a caixa", cartão compacto, sem troca de cena | teste de que tempo e cena não mudam no foco | motor, Kotlin, TS |
| **→ APK de teste** | com autorização | aparência, toque e **medição de quadros e memória no S25 Ultra** | |
| **E6. Nitidez no zoom** | contorno por campo de distância e nível de detalhe do mecanismo | comparação a 4× e 8× | `modelagem/`, `native/` |
| **E7. Vida** (opcional) | reflexo que corre no metal, gás e óleo ilustrativos | prévia antes; custo medido | a definir |
| **E8. Limpeza** | retirar a vista separada do MTZ80 e as imagens antigas do APK | testes e tamanho do APK | app e motor |

O APK vem antes de E6 e E7 de propósito: se a direção não agradar no aparelho, o que se perde é pouco.

**Freitas04:** útil em E1 e E6, para renderizar com muitas amostras em CUDA. Não foi usado nesta análise: as prévias saíram na CPU do ambiente em nuvem, cerca de 9 s por quadro do mecanismo. A leitura das regras da estação ficou bloqueada nesta sessão, e nada foi executado lá além de listar pastas e consultar a placa de vídeo.

## 10. Decisões do proprietário

1. Aprovar a prévia revisada (§11).
2. ~~Onde o MTZ80 aparece~~: **decidido em 2026-12-26**. O hermético continua opção selecionável e os perfis padrão da BCCT não mudam (opção 2 do §7).
3. Autorizar a E1.

## 11. Revisão 2 (2026-12-26)

O proprietário testou a primeira prévia e **ainda não ficou satisfeito**. Pediu ajustes antes de aprovar a E1, uma nova prévia antes de mexer no Vulkan, e nada de CFD, motores científicos novos, APK ou merge.

Prévia revisada, na mesma página privada: https://claude.ai/artifact/26hKF2ySCmfHiCU4ybuF9P

![Circuito e compressor aproximado, revisão 2](propostas-26/rev2-circuito.jpg)

### 11.1 O que mudou em cada pedido

| Pedido | Na prévia revisada |
|---|---|
| Velocidade e controle | abre em 1,5 volta por segundo (antes 0,4); controle contínuo de 0,05 a 8, quatro atalhos, pausa e giro à mão, grau a grau |
| Sem cara de vídeo em *loop* | **não há mais sequência de quadros**: a posição de cada peça é calculada no instante; gás e óleo não se repetem a cada volta |
| Peças independentes e sincronizadas | pistões, bielas (cabeça e haste), moente, braços, contrapeso, eixo, rotor e válvulas são elementos próprios, comandados por **um único ângulo** |
| Integração ao circuito | os tubos terminam nas conexões, cortadas ao meio; o fluido entra pela parede da carcaça e sai por ela. Nada passa por trás |
| Percurso interno | sucção → carcaça e motor → válvula de sucção → câmara → válvula de descarga → cabeçote → silencioso → coletor → tubo → conexão |
| Refrigerante, óleo e metal | refrigerante nas cores que o app já usa (ciano, violeta, laranja), óleo amarelo com superfície móvel, metal neutro; cobre só em fios e tubos |
| Profundidade e acabamento | carcaça mais aberta, quinas chanfradas, marcas de usinagem, oclusão nos cantos, duas faixas de luz, fundo a 6 px/mm |
| Movimento contínuo | mesmo ângulo e mesma cena durante toque, pinça e arrasto |
| Ilustrativo, estimado, calculado | quadro na própria página; legenda de cores; o painel mostra fase e curso de cada cilindro |

### 11.2 Como o mecanismo é desenhado

Substitui a "sequência curta de quadros" do §3 e dos passos E1 e E3.

- **Pistões e cabeças de biela:** imagens que andam na horizontal. Cada pistão mistura duas luzes, perto e longe da válvula.
- **Haste:** imagem esticada entre o moente e o pino.
- **Braços e contrapeso:** contornos em planta, girados pelo ângulo; só as faces voltadas para quem olha viram retângulos. A cor vem de uma faixa pré-iluminada, consultada pela direção da face, e por isso **a luz fica parada e a peça gira**.
- **Eixo e rotor:** imagem parada; o canal de óleo e as barras correm sobre ela.
- **Gás na câmara:** a espessura vista é a do volume entre pistão e válvula; cor e densidade são ilustrativas.

No Vulkan isso cabe em retângulos, uma faixa de cor e poucas máscaras, sem 3D em tempo real. Custo no S25 Ultra: **a medir**.

### 11.3 Calculado, estimado, ilustrativo

| Classe | O quê |
|---|---|
| Calculado | posição de pistões, bielas e virabrequim; defasagem de 90°; porcentagem do curso |
| Do fabricante | corpo externo, alturas das conexões, 3500 rpm a 60 Hz |
| Estimado | medidas internas; curso obtido da cilindrada publicada e do diâmetro proposto; nível de óleo |
| Ilustrativo | partículas, cores, velocidade e densidade do gás; momento e curso das válvulas (ampliado); óleo em movimento; barras do rotor; sentido de giro |
| A confirmar | entrada do gás de sucção no cabeçote ([`19`](19-CONCEPCAO-MECANICA-MTZ80.md) §4.6) |

**Simplificações declaradas:** as duas conexões foram rebatidas para o plano do desenho (na peça ficam atrás), nas alturas reais; parte do laço de descarga no óleo some no corte.

### 11.4 Verificado e não verificado

- **Verificado no Chromium** (430 × 1000, toque simulado): abre sem erros; o curso dos pistões continua mudando durante toque e pinça; sem rolagem lateral. A posição dos pinos dos pistões é igual à do modelo CAD (`posicao_pino`) nos 360 graus.
- **Não verificado:** motor Vulkan, S25 Ultra, quadros por segundo e consumo. O contêiner não tem placa de vídeo.
- **Arranjo:** as linhas de sucção e descarga mudaram de caminho **só na cópia da prévia**; os rótulos dos pressostatos foram encurtados. A E4 precisa resolver isso no app, em retrato e paisagem. O traçado fica em `src/core/simulador/physics/CircuitPathSampler.ts`, da BCCT: a E4 deve usar um traçado próprio do simulador nativo **ou** pedir aprovação.
- Os scripts da prévia são descartáveis e não estão no repositório.

### 11.5 Plano ajustado

- **E1:** corte composto, peças separadas, faixa de cor do conjunto girante, máscaras e trajetos do gás; sem quadros do mecanismo.
- **E3:** passa a incluir faces giratórias e a relação biela-manivela no motor, além de velocidade ajustável e pausa.
- **E4:** passa a incluir as conexões ligadas e o percurso interno do refrigerante e do óleo, ilustrativos. A antiga E7 fica só com reflexos que correm no metal.

## 12. Pedido novo: escolha do motor e tela cheia horizontal (2026-12-26)

> **As opções A e B abaixo foram recusadas pelo proprietário**: o compressor aparecia maior que a evaporadora. Ele quer o desenho **em escala**. Vale o §13.

**Pedido do proprietário:** no app, poder escolher entre **Canvas 2D** e **Vulkan**; ter opção de **tela cheia**; na tela cheia, **redimensionar as peças**; começar pela versão **horizontal**. Ele não respondeu, nessa mensagem, à aprovação da revisão 2 nem à autorização da E1.

**Hoje:** o Vulkan só abre em tela cheia, por um botão separado, e já tem um arranjo horizontal próprio (`arranjoCena.ts`). O Canvas 2D não tem tela cheia: é sempre o quadrado do circuito dentro da página.

**Entendimento proposto, a confirmar:** as peças mudam de tamanho e de lugar sozinhas para ocupar a tela deitada, com o mesmo arranjo nos dois motores. Tocar numa peça aproxima a câmera, como no §8.

| Opção A: em volta | Opção B: lado a lado (recomendada) |
|---|---|
| ![A](propostas-26/horizontal-a-em-volta.jpg) | ![B](propostas-26/horizontal-b-lado-a-lado.jpg) |
| Mesma ordem da tela em pé: condensador em cima, evaporador embaixo, compressor à direita | Evaporador, compressor e condensador da esquerda para a direita; linha de líquido embaixo |

As imagens são montagens para escolha, na proporção aproximada do S25 Ultra. Não são o app funcionando.

**Limites:** nada implementado. O traçado de qualquer das opções deve ficar no simulador, sem mudar `CircuitPathSampler.ts` (BCCT). O Vulkan continua dependendo de APK e placa de vídeo compatíveis; sem isso, só o Canvas 2D fica disponível. A versão em pé fica para depois.

## 13. Tela cheia horizontal em escala (2026-12-26)

**Correção do proprietário:** "eu quero em escala; não tem como um motor ser maior que uma evaporadora". Vira requisito: **nenhuma peça é aumentada para mostrar detalhe**. Para ver o mecanismo, a câmera aproxima.

![Tela inteira, em escala](propostas-26/horizontal-escala.jpg)

![Mesma cena, aproximada](propostas-26/horizontal-escala-perto.jpg)

### Medidas usadas

| Peça | Medida (mm) | Origem |
|---|---|---|
| Compressor MTZ80 | 413 de altura, Ø 288 | Danfoss ([`18`](18-COMPRESSOR-MTZ80-9VI.md) §4) |
| Unidade condensadora Danfoss Optyma OP-HGZC0700UWJ300Q (compressor MTZ80-3VM) | 1199 × 800 × 671; 2 ventiladores Ø 450; tanque de 17 L; sucção 7/8", líquido 1/2"; 13,4 kW em R-449A, média temperatura | [Danfoss Design Center, 114N3626](https://designcenter.danfoss.com/products/climate-solutions-for-cooling/condensing-units/optyma/optyma/p/114N3626) |
| Evaporadora Bohn BMA450 | comprimento 2420; 3 ventiladores Ø 457; 45 000 BTU/h (13,2 kW) com 10 °F de diferença | [manual Bohn BMA, 2008](https://www.manualslib.com/manual/67166/Bohn-Bma.html), p. 4, 10 e 12, lido por extração de texto |
| Altura da evaporadora | 635 (25") | anúncio de distribuidor ([URI](https://www.uri.com/retired-and-closeouts/bma450ba-zidBMA450BA-product)), visto só no resultado da busca; **a confirmar** no desenho do fabricante |

A BMA450 foi escolhida por ter capacidade próxima à do compressor (13,6 kW em R-404A a −6,7 °C, no [`18`](18-COMPRESSOR-MTZ80-9VI.md) §3.4). É referência de **tamanho**, não seleção de equipamento: as condições dos catálogos são diferentes.

**Estimado ou simplificado:**

- o condensador ocupa toda a frente da unidade (1199 × 671); a medida só da serpentina não foi encontrada;
- a unidade foi "aberta": na máquina real, compressor e tanque ficam na mesma base, junto do condensador;
- tanque com Ø 200 × 541, calculado para cerca de 17 L;
- filtro, visor, solenoide e VET com tamanho aproximado, a confirmar no catálogo;
- tubos cerca de 2 vezes mais grossos que o real, para o fluido aparecer; número de passes ilustrativo;
- distâncias entre os equipamentos encurtadas;
- pressostatos ainda fora desta imagem.

**Outras montagens** (geladeira, parafuso, transporte): cada uma precisa das próprias medidas antes de receber escala. A escala da câmara fria não serve para elas.

**Situação:** aprovada pelo proprietário em 2026-12-26 ("Aprovar e programar"); ver §14.

---

## 14. Tela cheia em escala no app (Canvas 2D)

**Autorização:** "Aprovar e programar" (2026-12-26). Sem APK, sem merge. Plano: [`planos/2026-12-26-tela-cheia-em-escala.md`](planos/2026-12-26-tela-cheia-em-escala.md).

![Tela cheia no app, captura do Chromium](propostas-26/app-tela-cheia.jpg)

![Compressor aproximado, na mesma cena](propostas-26/app-tela-cheia-perto.jpg)

**Onde fica:** Consulta → Simulador → Laboratório: escolha **Canvas 2D / Vulkan** e botão **Abrir em tela cheia**. O modo Ao vivo e o Diagnóstico não mudaram.

**Como funciona**

- **Escala:** posições em milímetros em `src/ui/simulador/escala/arranjoEscala.ts`; medidas, fonte e classe em `medidas.ts`. Nenhum equipamento é aumentado; só os tubos têm o dobro da grossura. Exceção, só no Vulkan: filtro secador e visor, 1,8× ([`27`](./27-VISOR-E-FILTRO.md) §11).
- **Sempre deitada:** com o celular em pé ou o giro travado, a tela é girada 90° e o toque acompanha.
- **Toque:** a câmera aproxima e centraliza; compressor, fluido e ventiladores não param nem recomeçam. Pinça, arrasto e "Circuito inteiro" também funcionam.
- **Compressor hermético:** cada peça é posta pelo ângulo do virabrequim (WebGL2), sem sequência de quadros. Velocidade de 0,05 a 8 voltas por segundo; pausado, gira à mão. Refrigerante, óleo e nomes ligam e desligam.
- **Fluido:** fase, título e cor vêm da BCCT para o mesmo trecho; a posição na tela é do simulador. As partículas são ilustrativas.
- **Ficha da peça:** textos da BCCT, medida com a origem e o que é real ou ilustrativo na animação.

**Limites**

- **Hermético só nesta tela.** O perfil da câmara fria continua semi-hermético na BCCT; o menu "Compressor" volta a ele, com o desenho antigo na caixa de 314 × 400 mm (a confirmar).
- **Só a câmara fria tem escala.** As outras montagens abrem com o desenho quadrado e o aviso "Sem escala".
- **"Vulkan"** abre a mesma cena desde a P2 (§15). Exige APK novo; no APK atual a escolha avisa que falta instalar.
- Sem WebGL2, o compressor aparece parado e a tela avisa.
- Quadros por segundo e aparência no S25 Ultra: **não medidos**.

## 15. A mesma tela no motor Vulkan (P2)

![Tela em escala desenhada pelo motor Vulkan no computador](propostas-26/vulkan-tela-cheia.jpg)

![Compressor aproximado pelo motor, na mesma cena](propostas-26/vulkan-tela-cheia-perto.jpg)

As duas imagens saem do motor Vulkan rodando no computador (lavapipe), não do aparelho.

**Como funciona**

- **Mesmos dados da P1:** posições, medidas, cores, rótulos e textos vêm de `src/ui/simulador/escala/`. O TypeScript monta a cena versão 4 ([`16`](16-CENA-VULKAN.md) §6) e o motor só desenha.
- **Compressor:** desenhado no motor pelo ângulo do virabrequim (`mecanismo.hpp`), com as mesmas contas da tela Canvas 2D; 48 posições são comparadas em teste.
- **Toque:** a câmera aproxima e centraliza dentro da mesma cena. Trocar de cenário, compressor ou velocidade não reinicia nada.
- **Controles nativos** sobre o desenho: cenário, compressor, velocidade, pausa, refrigerante, óleo, medidas, circuito inteiro, "Sobre a peça" e Sair. A ficha abre à direita e a peça vai para o meio do que sobra.
- **Sempre deitada:** a tela trava na horizontal enquanto está aberta e devolve a posição ao sair.

**Diferenças para o Canvas 2D**

- Não tem "Nomes" das peças internas nem o giro à mão com o mecanismo pausado; a ficha não mostra a fase de cada cilindro.
- O contorno dos alertas não anima. A VET é mais simples, com a abertura parada.
- No semi-hermético, a velocidade do desenho antigo é comprimida, e o toque abre a ficha direto.
- A velocidade escolhida em um motor não passa para o outro. Para trocar de motor, sai-se da tela.

**Custo calculado, não medido:** imagens com cerca de 84 MB na memória gráfica e 64 MB na do aparelho enquanto a tela está aberta; 1,2 MB a mais no APK.

**Não verificado:** S25 Ultra, 120 FPS, consumo, calor, pinça com dedos reais, controles nativos em execução (compilam e passam nos testes de unidade e no lint) e leitor de tela.

## 16. Proposta: comportamento do fluido e escala ajustável (2026-12-26)

**Pedido do proprietário:** poder mudar a escala; e melhorar muito o comportamento do fluido, "o máximo possível com o que temos hoje". **Situação:** prévia aprovada ("Programar no Vulkan", 2026-12-26) e implementada no motor (§17).

![Prévia do fluido: circuito, entrada do evaporador, fim da evaporação e fim da condensação](propostas-26/fluido-proposta.jpg)

**Mudanças de estado (pedido seguinte do proprietário):** a prévia acompanha uma porção do gás pelo circuito, ou para em nove etapas: vapor quente, começo da condensação, condensando, últimas bolhas, líquido, expansão, fervendo, últimas gotas e vapor frio. Mostra o nome do estado, a proporção em massa de líquido e vapor do modelo do app e setas ilustrativas de calor saindo no condensador e entrando no evaporador.

![Mudanças de estado: condensando, últimas bolhas, expansão e fervendo](propostas-26/fluido-estados.jpg)

**Segunda versão ("consegue melhorar ainda mais?"):** profundidade no tubo e no tanque (parede de trás e superfície do líquido); bolhas que nascem na parede, crescem e sobem; gotas que se formam na parede do condensador e escorrem; vapor desenhado mais rápido que o líquido; espuma nas golfadas; jato na saída da válvula. Tudo ilustrativo. O código está em [`propostas-26/fluido-previa/`](propostas-26/fluido-previa/index.html) (abrir por um servidor local) e compara as três versões.

**Correção pedida pelo Júlio (as bolhas pareciam refrigerante de garrafa):** saíram as bolhas redondas, soltas e com contorno. No lugar, bolhas miúdas coladas na parede, que deslizam e se juntam, e bolsões de vapor irregulares, esticados pelo fluxo. Não voltar às bolhas redondas. Continua ilustrativo.

**Segunda correção pedida pelo Júlio (bolhas escorrendo):** saíram as gotas que desciam pela parede do condensador; no lugar, uma película fina que corre com o fluxo. No evaporador, as bolhas miúdas nascem em pontos fixos, crescem e se soltam, sem andar em fila pela parede.

**O que muda no desenho:** hoje o tubo tem uma cor só por trecho, com círculos e traços. Na proposta, líquido e vapor ocupam lugares separados no tubo: líquido embaixo nos trechos horizontais e película na parede, com ondas, golfadas, bolhas, gotas e névoa conforme a fase e o título.

| Caminho | Resultado | Custo | Situação |
|---|---|---|---|
| A. Desenho por pixel no sombreador, guiado por fase e título | o da prévia | só os pixels dos tubos; a medir no aparelho | **recomendado** |
| B. Partículas em Vulkan Compute | mais gotas soltas, pouca diferença na tela inteira | mais bateria e código; pede autorização | depois, se A não bastar |
| C. CFD | escoamento calculado | inviável no circuito inteiro em tempo real no celular; não autorizado | descartado |

**Origem:** fase e título vêm da BCCT, ponto a ponto. Quantidade de líquido desenhada, espessura da película, forma e tamanho de ondas, bolhas e gotas, e velocidade são **ilustrativos**. Calcular a fração de vazio e o regime de escoamento seria motor científico novo: pede autorização, fonte e teste.

**Escala:** a prévia muda a grossura dos tubos (1 a 2,4 vezes a atual, que já é cerca de 2 vezes a real) sem mexer nos equipamentos. Falta o proprietário confirmar se é essa a escala que quer mudar.

**Não verificado:** quadros por segundo e consumo no S25 Ultra.

## 17. O fluido no motor Vulkan (2026-12-26)

![Tela em escala e detalhes do fluido, desenhados pelo motor Vulkan no computador](propostas-26/fluido-no-motor.jpg)

Imagem do motor rodando no computador (lavapipe), não do aparelho. O Canvas 2D não mudou.

**O que há na tela**

- **Fluido:** o desenho do caminho A da §16, por pixel, em `native/shaders/escoamento.glsl`. As duas correções do Júlio valem: sem bolhas redondas soltas e sem gotas escorrendo.
- **Estados:** botão com "Seguir o refrigerante" e as etapas do cenário (nove no Normal). A câmera vai ao ponto, um anel o marca, e a legenda mostra o estado, a explicação e a parcela de líquido e vapor em massa. Deslizar para o lado troca de etapa; para baixo, volta ao circuito inteiro.
- **Tubos:** 1×, 1,5×, 2× e 2,4×. Só o desenho dos tubos engrossa; equipamentos e medidas ficam como estão.
- **Setas de calor:** saem no condensador e entram no evaporador, só com Estados aberto.

**Como funciona**

- `escoamentoCena.ts` transforma a fase e o título da BCCT em oito canais de aparência, um conjunto a cada 40 mm do caminho, no buffer de movimentos que já existia ([`16`](16-CENA-VULKAN.md) §7).
- A cena continua na **versão 4**: o APK 0.1.188 ignora os campos novos e desenha como antes. O fluido novo só aparece com APK novo.

**Origem:** fase, título e parcela em massa vêm da BCCT. Ondas, golfadas, bolhas, gotas, película, névoa, jato, setas de calor e velocidade são **ilustrativos**.

**Não verificado:** S25 Ultra, FPS, consumo e calor. O custo por pixel é maior que o do desenho anterior e precisa ser medido no aparelho.

## 18. Navegação nova e tamanho dos trocadores (2026-12-26)

Pedido do proprietário: navegação menos rústica e poder reduzir a evaporadora e o condensador. Desenho aprovado antes em imagem. **Só no Vulkan; o Canvas 2D não muda.**

![Barra aberta, barra escondida, cartão curto e ajustes](propostas-26/navegacao.webp)

| Item | Como ficou | Onde |
|---|---|---|
| Barra de peças | ordem do refrigerante, linha com a cor dele, "!" na peça com alerta; a setinha esconde e mostra, e a escolha fica guardada | `BarraPecas.kt`, `barraPecas.ts` |
| Ajustes | painel à direita: compressor, tamanho, grossura dos tubos, velocidade, refrigerante, óleo, medidas, gestos e "Voltar ao padrão" | `PainelAjustes.kt` |
| Tamanho | 100%, 80%, 60% e 50% para os dois trocadores e os tubos deles; o resto continua em escala | `arranjoVulkan(k)` |
| Cartão curto | alerta, como o refrigerante entra e sai, uma frase; "Ver detalhes" abre a ficha | `CartaoCurto.kt` |
| Dois toques | na peça, aproxima; de novo nela, amplia mais; na serpentina, vale a peça inteira; no fundo, circuito inteiro | `Engine::doubleTapOnScale` |
| Pausa e olho | sempre à vista; o olho esconde todos os botões | `ControlesEscala.kt` |

- **De onde vêm os dados:** fase, cor e alerta vêm do estado da BCCT, pela mesma tabela do caminho. A frase é a da ficha da peça.
- **Tamanho reduzido é só desenho:** o texto da barra de escala avisa, e as medidas escritas são as reais. O tempo do refrigerante no trecho reduzido segue o comprimento desenhado, que já é ilustrativo.
- **Para uma peça nova entrar** (separador, acumulador, reservatório): uma linha em `PECAS_DA_BARRA`, uma miniatura 192×132 em `assets/cenas/pecas/` e, se tiver liga/desliga, um menu em `pedidoEmEscala`. Todo menu depois do primeiro aparece sozinho em Ajustes (até 8 menus). Sem miniatura, a peça aparece só com o nome.
- **APK antigo:** ignora a barra e o cartão curto e mostra o tamanho como mais um menu.

## 19. Seguir o refrigerante e mapa pequeno (2026-12-26)

![Seguindo o refrigerante, com o mapa no canto](propostas-26/seguir-e-mapa.webp)

- **Seguir / Parar:** botão azul no fim da barra de peças. Começa na saída da peça escolhida (`parts[].at`), no ponto já marcado ou no compressor. Usa o acompanhamento que já existia em Estados; se a animação estiver pausada, ela volta a andar.
- **Mapa pequeno** (`MapaCircuito.kt`): aparece só de perto. Mostra o caminho com a cor do refrigerante, o retângulo do que está na tela e o ponto acompanhado. Tocar ou arrastar nele leva a câmera.
- **Dados:** `mapaDoCircuito` manda um ponto a cada 50 mm do desenho, tirado da mesma tabela do caminho. O motor informa a câmera por `nativePocCamera`. Peça grande nova (separador, acumulador) entra em `caixas`, nessa função; o caminho entra sozinho.
