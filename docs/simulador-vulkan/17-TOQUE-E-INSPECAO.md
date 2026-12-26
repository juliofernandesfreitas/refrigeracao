# 17 — Toque, cartão de informações e inspeção no simulador em Vulkan (V0.2 2B.3)

Decisão em ADR-021 ([`05`](./05-DECISOES-TECNICAS.md)). O app publicado não tem nada disto: exige um APK com o motor novo.

## 1. O que a pessoa faz

| Gesto | Resultado |
|---|---|
| Toque numa peça | Moldura na hora; o cartão abre depois da janela do duplo toque |
| Toque fora de qualquer peça | Tira a moldura e o cartão |
| "×" do cartão ou voltar do Android | Fecha o cartão (no circuito, a moldura sai junto) |
| "Inspecionar" no cartão | Vista só daquela peça, ampliada |
| "Voltar ao circuito" ou voltar do Android | Volta ao circuito, no enquadramento de antes |
| Duplo toque | Zoom, como antes; não escolhe peça |
| Arrastar e pinça | Como antes; não escolhem peça |

Ordem do voltar do Android: cartão, inspeção, tela.

## 2. Quem faz o quê

| Camada | Arquivo | Papel |
|---|---|---|
| Kotlin | `GestosCircuito.kt` | Distingue toque simples de duplo toque, arrasto e pinça |
| Kotlin | `SimuladorSurfaceHost.kt`, `CartaoPeca.kt`, `LayoutSimulador.cartao` | Mostra o cartão do lado oposto ao toque e controla o voltar |
| C++ | [`selecao.hpp`](../../native/vk_engine/render2d/selecao.hpp), `engine.cpp` | Converte o ponto (com zoom e deslocamento), acha a menor área sob o dedo, desenha a moldura e troca de vista |
| TypeScript | [`inspecaoVulkan.ts`](../../src/ui/simulador/native/inspecaoVulkan.ts) | Monta o texto do cartão e a cena de inspeção |

O nativo não conhece refrigeração: devolve o identificador do modelo técnico ([`15`](./15-MODELO-TECNICO.md)) e recebe texto e cena prontos.

**Ponte:** eventos `selected` (com `part`), `inspect` (com `part`) e `inspectClosed`; métodos `showCard` e `openInspection`. `showCard` só vale se a peça ainda for a escolhida.

## 3. O que o cartão mostra

- Os mesmos textos do cartão do Canvas (`infoDoAlvo`, catálogo da BCCT). Nenhum texto técnico novo sobre refrigeração.
- "Faixas típicas" sai rotulada como **referência, não medidas**.
- Alerta do cenário começa com "Cenário simulado".
- Rodapé fixo: desenho ilustrativo (e movimento cinemático, quando a peça o tem), nome do cenário, "nada aqui é medição deste equipamento" e a origem dos textos.
- No modo "Explicar ao Cliente", só o texto simples.

Nenhuma leitura de instrumento aparece no cartão: o botão do Vulkan só existe no explorador, sem leituras ao vivo.

## 4. Inspeção individual

- São as formas da peça (e das sub-peças) na cena do circuito, ampliadas e centradas. **Nenhum equipamento foi redesenhado.**
- O enquadramento usa a área de toque: capilares e ligações longas podem sair da tela.
- Ampliação limitada a 7 vezes. Peças que são um símbolo simples (VET, pressostatos) continuam simples.
- Linhas e pontos de medição não têm inspeção.
- A moldura não aparece na inspeção. Zoom, arrasto, pinça e "Centralizar" funcionam.

## 5. Destaque

Moldura com as cores de foco do Canvas (um teste compara os dois arquivos), com espessura igual em qualquer zoom (marca `TELA` no `scene.vert`, só em formas criadas pelo motor; o formato RSC1 continua na versão 3). **Estilo escolhido pelo proprietário** em 2026-12-25, sobre prévia: a moldura (opção A), em vez da moldura com o resto escurecido (B) ou do preenchimento translúcido (C).

**2B.4-B:** o cartão do compressor também abre a vista em camadas de um compressor de referência ([`25`](./25-VISTA-EM-CAMADAS-NO-MOTOR.md)); os textos dela não são do catálogo da BCCT ([`24`](./24-TEXTOS-INSPECAO.md)).

## 6. Limites conhecidos

- Peças sem área de toque na cena não se escolhem: linha bifásica, sub-peças do compressor nas câmaras e o motor de passo da válvula eletrônica.
- O cartão aberto não se reescreve se o circuito mudar; o usuário não muda o circuito com a tela aberta.
- Nada foi testado em aparelho.
