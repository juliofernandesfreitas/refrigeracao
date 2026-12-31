# 23 — 2B.4-B: prévia da interface para celular e avaliação técnica

**Depois (2026-12-25):** prévia aprovada e implementada no motor e no app, na branch ([`25`](25-VISTA-EM-CAMADAS-NO-MOTOR.md)). O texto abaixo é o registro da prévia.

**Situação na entrega (2026-12-25):** prévia entregue. **Aguarda aprovação do proprietário antes de qualquer mudança no motor Vulkan.** Sem código do app, APK, merge na `main` ou publicação.

## 1. Autorização

O proprietário autorizou somente o **início** da 2B.4-B, com a proposta híbrida ([`21`](21-PROPOSTAS-VISUAIS-A3.md)) como referência visual, começando pela prévia. Diretrizes: geometria CadQuery/OCCT como fonte; imagens em camadas permitidas se modulares e sem fechar o caminho para animação completa, inspeção e 3D; realismo da proposta 2, clareza da 1 e didática da 3; rótulos por seleção e transparência configurável; meta de 120 FPS sem afirmar desempenho antes do aparelho; BCCT, Canvas e funções atuais intactos. Também registrou a diretriz permanente do refrigerante ([`22`](22-DIRETRIZ-REFRIGERANTE.md)).

## 2. O que a prévia é

Um protótipo **em navegador** (HTML e Canvas 2D), em tela de celular, feito só para decidir a interface. **Não é o renderizador Vulkan** e não mede desempenho. Fontes: [`modelagem/previa/`](../../modelagem/previa/) e [`modelagem/render/camadas.py`](../../modelagem/render/camadas.py).

| Conjunto em corte | Peça selecionada | Carcaça a 55% |
|---|---|---|
| ![](previa-2b4b/1-conjunto.jpg) | ![](previa-2b4b/2-peca-selecionada.jpg) | ![](previa-2b4b/3-carcaca-transparente.jpg) |

| Mecanismo | Paisagem | Contornos técnicos |
|---|---|---|
| ![](previa-2b4b/4-mecanismo.jpg) | ![](previa-2b4b/5-paisagem.jpg) | ![](previa-2b4b/6-contornos-tecnicos.jpg) |

| Recurso | Como funciona | Vem de |
|---|---|---|
| Toque numa peça | contorno, rótulo com linha de chamada e cartão | mapa de identificadores renderizado junto com a imagem |
| Cartão | identificador, função e dimensões com a origem (fabricante, medido, calculado, inferido, estimado, proposto) | `PARAMETROS` do modelo, sem redigitar valores |
| Transparência | carcaça de 0 a 100%; demais peças esmaecidas de 10 a 100%; contrapeso de 0 a 100% | camadas separadas |
| Filtros | pistões e bielas, virabrequim, cilindros e válvulas, motor, descarga, óleo, suspensão | identificadores |
| Contornos técnicos | linhas nas fronteiras entre peças (clareza da proposta 1) | o mesmo mapa |
| Fluxo do gás | setas, marcadas como ilustrativas | camada própria |
| Mecanismo | pistões, pinos, bielas, virabrequim e contrapeso animados em vista de cima | tabela de movimento de `poses(θ)` (72 quadros) |

## 3. Solução escolhida: camadas pré-renderizadas mais dados

```text
modelagem (CadQuery/OCCT)  ── sólidos, identificadores, parâmetros, poses(θ)
      ├─ Blender ── imagens em camadas + mapa de identificadores
      └─ dados   ── manifesto (camadas, ordem, escala) + tabela de movimento
motor/interface ── desenha camadas, transforma as móveis, consulta o mapa no toque
```

Modularidade: a imagem é **uma das saídas** do modelo, não o modelo. Um equipamento novo entra com os seus sólidos, grupos e manifesto; o código de desenho não muda. Para 3D, os mesmos sólidos exportam malhas, e os identificadores e `poses(θ)` continuam valendo (conversão para o formato do motor 3D: não implementada nem testada).

### 3.1 Pesos medidos

| Item | Arquivo (WebP/PNG) | Na memória gráfica em RGBA8 |
|---|---|---|
| Conjunto: corte, carcaça fechada e fluxo (1080×1317 cada) | 145 KB | 16,3 MB |
| Mecanismo: fundo e 8 camadas móveis recortadas | 98 KB | 4,7 MB |
| Mapas de identificadores (3) | 68 KB | 15,3 MB em RGBA8; cerca de 3,9 MB com 1 byte por pixel |

A compressão de textura ASTC reduziria a memória visual a uma fração disso (**a confirmar** no motor e no aparelho).

### 3.2 O que o motor Vulkan precisará ganhar (depois da aprovação)

Levantado por leitura do código, sem alterar nada:

| Necessidade | Hoje | Mudança |
|---|---|---|
| Imagens coloridas | uma textura só, o atlas de letras (`scene.frag`, binding 0) | textura RGBA adicional (atlas ou vetor de camadas) |
| Forma "imagem" | cápsula, caixa, arco, quadrilátero e glifo | tipo novo, com recorte no atlas |
| Movimento | tabela de 128 quadros com translação, giro e opacidade, até 64 movimentos | **reaproveitada**; o giro passa a valer para os cantos da imagem |
| Carregamento | a cena é um arquivo de formas (versão 3) | versão nova com referência às imagens; decodificar WebP no Android e entregar os pixels ao motor |
| Toque | menor área retangular sob o dedo (`selecao.hpp`) | consulta ao mapa de identificadores |
| Transparência ajustável | cor por instância; trocar instâncias espera a GPU | valor uniforme por camada, sem recriar o buffer |
| Destaque | moldura (estilo A) | contorno da própria peça (ver §5) |

Ordem proposta, cada passo verificável: textura e forma "imagem" com teste nativo; cena e manifesto; toque e cartão; APK de teste (só com autorização).

## 4. Desempenho

**Nada foi medido em aparelho.** A meta segue 120 FPS (8,3 ms por quadro). A favor: poucas formas por quadro (3 camadas grandes no conjunto; 1 grande e 8 pequenas no mecanismo) e movimento por tabela, sem reconstruir geometria. Riscos: preenchimento de várias camadas transparentes em tela cheia, memória de textura e tempo de abertura ao decodificar.

## 5. Decisões que ficam com o proprietário

1. **Destaque:** a prévia contorna a própria peça, na cor de foco atual. O estilo aprovado para o circuito é a moldura retangular; numa peça de imagem, o contorno é mais preciso.
2. **Textos do cartão:** são **novos**, curtos, redigidos a partir de [`19`](19-CONCEPCAO-MECANICA-MTZ80.md). Na 2B.3 valia "nenhum texto técnico novo, só o catálogo da BCCT". Precisam da sua revisão antes de entrar no app.
3. **Onde entra no app:** substituir o compressor atual da inspeção por esta tela, ou oferecer como um botão a mais. A prévia não decide isso.

## 6. Limites da prévia e da abordagem

- O **conjunto em corte é uma imagem de um só ângulo** (θ = 75°): não gira nem anima. Animação completa em perspectiva e rotação livre pedem malhas (3D).
- No mecanismo, as peças **não projetam sombra umas nas outras** e a iluminação gira junto com a peça.
- **Válvulas não abrem** na animação: a janela ilustrativa é da 2B.4-D.
- Esmaecer as demais peças não é ver através delas; ver o interior de uma peça pede camadas a mais.
- A vista de cima é menos realista que a vista em perspectiva.
- Ampliar além de cerca de 1,5 vez perde nitidez; zoom maior pede imagens maiores ou por partes.
- Os identificadores são os da A2; a correspondência com o modelo técnico do app (`src/modelo-tecnico/`) é tarefa da implementação.
- O toque e a interface foram testados só em Chromium, com o tamanho de tela de um celular.

## 7. Reproduzir

Com os ambientes de [`modelagem/requisitos.txt`](../../modelagem/requisitos.txt), a partir de `modelagem/`:

```bash
for v in "hero 75" "fechado 75" "mecanismo 0"; do python gerar.py malhas $v saida/malhas; done
python gerar.py movimento saida/camadas
python render/camadas.py saida/malhas saida/camadas geral 1080       # ambiente do bpy
python render/camadas.py saida/malhas saida/camadas mecanismo 1080   # ambiente do bpy
python -I previa/montar.py saida/camadas saida/previa.html           # requer Pillow
node previa/capturar.cjs "$PWD/saida/previa.html" saida              # capturas (Playwright)
```
