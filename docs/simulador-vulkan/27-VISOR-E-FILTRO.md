# 27 — Visor de líquido SGP 10s N e filtro secador DML 083S

**Situação (2026-12-26):** etapas A1 a A3 aprovadas pelo proprietário ("Aprovar C com B") e **etapa B construída na prévia** (§2.1), à espera da conferência dele. Etapas C a E **não autorizadas**. Nada mudou no app, no motor Vulkan, no Canvas 2D, no compressor nem na BCCT.

**Prévia interativa (privada do proprietário):** <https://claude.ai/artifact/3HtQtg7Ci4XQQ6qyM9wiTy>. Fonte versionada em [`modelagem/linha_liquido/`](../../modelagem/linha_liquido/).

## 1. Pedido

Reformular integralmente os dois componentes, com fidelidade construtiva, cortes, transparência seletiva, peças identificáveis e refrigerante em movimento contínuo. Durante a execução o proprietário reforçou: "quero que o visor de líquido funcione". Por isso a prévia abre no visor, já com o fluido passando.

## 2. Propostas

| Proposta | O que mostra | Imagem |
|---|---|---|
| **A · Corte vivo** | Meia seção com o fluido por dentro | ![A](propostas-27/a-corte-vivo-linha.jpg) |
| **B · Transparência seletiva** | Peça inteira cuja carcaça some por um controle | ![B](propostas-27/b-transparencia-filtro.jpg) |
| **C · Visão do técnico** | Em cima, o visor pelo vidro e o filtro por fora; embaixo, o corte no mesmo alinhamento | ![C](propostas-27/c-visao-do-tecnico-visor.jpg) |
| **Peças** (complemento) | Vista explodida, peça por peça | ![Peças](propostas-27/pecas-visor.jpg) |

**Escolha do proprietário (2026-12-26):** C com a transparência da B. A prévia agora só tem a vista final e as peças; as propostas A e B separadas ficam nestas imagens e no histórico do Git.

### 2.1 Vista definitiva (etapa B)

![Linha inteira, carcaças fechadas](propostas-27/final-linha.jpg)

![Filtro aproximado e obstruído](propostas-27/final-filtro.jpg)

![Visor aproximado, bifásico](propostas-27/final-visor.jpg)

- **Em cima, o que o técnico vê:** filtro de lado e visor pelo vidro. **Embaixo, o corte**, no mesmo alinhamento.
- **Abre ao aproximar:** com a linha inteira a carcaça fica fechada; ao aproximar, fica 85% transparente. O controle permite fixar outro valor.
- **O vidro não abre:** aro, etiqueta e disco continuam como em campo. Só o corpo e os tubos ficam transparentes.
- **Troca de ângulo:** entre as duas peças o tubo de cima fica opaco, porque ali a vista passa de lateral para superior.
- **Toque:** na linha inteira, aproxima o componente; de perto, identifica a peça.
- **Imagens:** seis vistas num atlas só (cor, dados e peça), no mesmo arranjo com margem que o atlas da tela em escala. O visor ganhou a vista `base`, o corpo sem a metade de cima.

## 3. Fontes e correspondência (A1)

Os arquivos ficam na biblioteca técnica do proprietário (Drive e estação local). **Nenhum CAD, figura ou logotipo do fabricante entra no repositório.**

| Componente | Referência | Fontes conferidas |
|---|---|---|
| Visor | SGP 10s N, 3/8 pol. ODF, 014L0182 | Ficha AI556919029172en-000201 (p. 8 umidade, p. 11 corte e materiais, p. 13 medidas); guia AN220886434888en-001101; CAD ID581368844151-0101 |
| Filtro | DML 083S, 3/8 pol. cobre puro, 023Z5058 | Ficha AI192386435941en-001405 (p. 2, 5, 7 e 13); capacidades AI192386435354en-US0801; notas AX268746791624en-000101; CAD ID572656931294-0101 |

- O CAD do visor é do SGP 10s **I**, que tem a mesma linha de medidas do 10s **N**. O suporte do indicador é branco no N e verde no I.
- L1 do SGP 10s é **8 mm**; 9 mm é do SGN 10s.
- **Correção de um modelo anterior da biblioteca:** o indicador de umidade é o **disco central**; o anel em volta é só a etiqueta de cores.
- O CAD do filtro só traz o exterior. O corte da ficha está em escala: comprimento da carcaça e diâmetro dão o mesmo fator (7,297 px/mm). As medidas internas foram tiradas dele.

## 4. Geometria (A2)

Modelos paramétricos em CadQuery/OCCT (metodologia do [`20`](./20-METODOLOGIA-GEOMETRICA.md)). Cada parâmetro leva a origem no próprio código: F fabricante, M medido no CAD, I inferido do corte, E estimado, P proposto.

| Conferência | Modelo | Fonte |
|---|---|---|
| Visor: comprimento × diâmetro × altura | 119,0 × 26,5 × 23,6 mm | 119 × 27 × 24 mm (ficha; o CAD também mede menos que 27 e 24) |
| Filtro: comprimento × diâmetro no cordão | 139,4 × 57,5 mm | 138,9 × 57,9 mm |
| Filtro: volume interno da carcaça | 0,170 l | 0,17 l |
| Filtro: superfície externa do núcleo | 128,6 cm² | 131 cm² |
| Sólidos inválidos; interferências acima de 0,05 mm³ | 0; 0 | – |

**Divergência em aberto:** o núcleo do modelo tem 105 cm³; a ficha atual dá 56 cm³ e um folheto antigo, 100 cm³. Hipótese (inferida): 56 cm³ é só o volume sólido deslocado, porque 0,17 l de carcaça menos 0,114 l de líquido dá 0,056 l.

**Estimado ou proposto:** espiras e fio da mola do visor; penetração do tubo no corpo; raios de canto; diâmetro dos furos da placa; forma em cruz da mola do filtro (a ficha só a mostra de perfil). A mola foi encurtada até o raio de 19,6 mm para não cortar a carcaça, cuja espessura é inferida.

## 5. Separação para os cinco motores

| Camada | Onde está | Quem usará |
|---|---|---|
| Geometria e materiais | `filtro_dml083s.py`, `visor_sgp10s.py` | geometria computacional |
| Volumes internos | `montagem.fluidos` (entrada, folga, cavidade, câmara, saída) | mecânica dos fluidos, transferência de calor |
| Trajetória do desenho | `campo.py` | só a representação gráfica |
| Propriedades do refrigerante | **nenhuma aqui**; virão da BCCT | termodinâmica |
| Aparência | `render.py`, `previa/` | renderizador |

Identificadores: `visor_liquido.*` e `filtro_secador.*`, os do modelo técnico.

## 6. O que é ilustrativo

- **Movimento do fluido:** campo-guia de Laplace sobre a geometria, com permeabilidades **arbitrárias**. Orienta o desenho; não é CFD, velocidade, pressão nem título.
- **Vapor:** bolsões irregulares junto ao alto do tubo e sob o vidro, sem bolhas redondas (preferência do proprietário).
- **Umidade, sujeira e dessecante usado:** controles visuais, sem ppm nem gramas. A frente azul no núcleo não é uma zona de transferência de massa calculada.
- **Refração:** deslocamento simplificado conforme o ângulo; não é traçado de raios.
- **Cores:** padrão do simulador para alta pressão. As faces cortadas têm a cor do metal, e não o vermelho do compressor, para não se confundirem com o líquido.

Regras de leitura mantidas: fase e umidade são **controles independentes**; bolha não prova falta de refrigerante (o fabricante cita também queda de pressão no filtro e falta de sub-resfriamento); ΔT acima de 2 K no filtro indica obstrução (BCCT).

## 7. Verificação

- **Verificado:** validade dos sólidos, interferências e medidas acima; página aberta no Chromium em 412, 860 e 1200 px, sem rolagem lateral nem erro; toque identificando peça e aproximando o componente, abertura da carcaça, zoom, arraste, pausa e condições; quadros em instantes diferentes mostram o fluido em movimento.
- **Não verificado:** celular real, FPS, calor e memória. A meta de 120 FPS no S25 Ultra depende de medição depois da etapa B.

## 8. Como refazer

A partir de `modelagem/`, com `O` = pasta de saída, um Python com CadQuery e outro com `bpy`:

```bash
python -m linha_liquido.gerar $O/m verificar
```

```bash
for a in "visor corte" "visor topo" "visor base" "visor pecas" "filtro corte" "filtro miolo" "filtro fechado" "filtro pecas"; do python linha_liquido/render.py $O/m $O/r $a 64; done
```

```bash
python linha_liquido/campo.py $O/r $O/p && cp linha_liquido/previa/* $O/p/
```

Crie `$O/m` antes. Sirva `$O/p` por HTTP para abrir a prévia. Os renders saem do Cycles na CPU.

## 9. Plano de integração (executado: ver §11)

| Assunto | Situação | Proposta |
|---|---|---|
| Posição no circuito | Hoje a linha passa **em pé** por filtro e visor (`arranjoEscala.ts`); a vista aprovada é **deitada** | **Decidido pelo proprietário (2026-12-26): trecho deitado.** Caminhos na §9.1 |
| Vista dupla | No circuito cabe uma peça, não duas vistas | Circuito inteiro: só a de cima. Ao aproximar, o corte aparece embaixo |
| Fase | `a0` e `a1` são controles da prévia | Receber da BCCT, pelos canais que `escoamentoCena.ts` já calcula |
| Umidade | O visor da cena já tem `umido` | Usar esse estado. Sujeira e dessecante só com origem no cenário |
| Memória | Calculado: cor 49 MB e dados 49 MB com versões reduzidas, 9 MB para as peças | Dados em meia resolução e peça no canal livre: cerca de 61 MB. O atlas atual do motor já usa cerca de 84 MB |
| Desempenho | Não medido | Medir no S25 Ultra antes de aprovar |
| Compatibilidade | APK antigo ignora campos novos da cena | Manter essa regra; o desenho novo exige APK novo |
| Arquivos compartilhados | Shaders, montador da cena, atlas e telas | Só com autorização |

### 9.1 Trecho deitado: caminhos possíveis

![Três posições do filtro e do visor no circuito](propostas-27/posicao-no-circuito.jpg)

Montagem sobre uma imagem do simulador, só para escolher a posição. Não é a tela nova.

| Opção | A favor | Contra |
|---|---|---|
| **1. Embaixo, saindo por cima do tanque, peças 1,8×** (recomendada) | Fluxo para a direita, como na vista aprovada; peças proporcionais ao tubo, que já é desenhado 2×; espaço livre para o corte ao aproximar | Abre exceção à regra "nenhum equipamento é aumentado" ([`26`](./26-REAVALIACAO-GRAFICA.md) §14): a ficha deve dizer o tamanho real |
| 2. Mesmo caminho, tamanho real | Mantém a regra da escala | As conexões ficam mais finas que o tubo ampliado e o visor fica muito pequeno |
| 3. Em cima, antes da válvula, tamanho real | Não mexe na saída do tanque; visor junto da válvula | Fluxo para a esquerda, que obriga a espelhar a vista e o corte; aperta a válvula; o solenoide passa a ficar antes do filtro |

**Mudanças que as opções 1 e 2 pedem** (plano original; a execução está na §11):

- `arranjoEscala.ts`: `linha_liquido` sobe em x ≈ 2745 até y ≈ 1075 e segue à direita até o filtro; `linha_liquido_apos_filtro` passa pelo visor, vai a x = 3390 e sobe. Mudam as caixas do filtro e do visor e os contatos do ΔT.
- Tanque: a saída passa para cima, com tubo que busca o líquido perto do fundo. Sem tanque no cenário, o mesmo caminho vira só uma curva.
- Rótulos, setas e toque em `conteudoEscala.ts`, `telaEscala.ts` e `cenaEscala.ts`.
- **Não muda:** ordem dos componentes, trechos e estados da BCCT; só o caminho desenhado.

**Só no Vulkan (proprietário, 2026-12-26):** o Canvas 2D não muda. Como `arranjoEscala.ts`, `conteudoEscala.ts` e `telaEscala.ts` também servem ao Canvas, o caminho novo entra por um arranjo próprio do Vulkan ([`28`](./28-SETE-COMPONENTES.md) §5).

**A confirmar:** o DML 083S e o visor são de 3/8 pol.; a bitola real da linha de líquido deste cenário não foi conferida.

## 10. Próximos passos

1. Teste no S25 Ultra, com APK autorizado à parte: aparência, toque, FPS, calor e memória.
2. Conferir a bitola real da linha de líquido do cenário (as peças são de 3/8 pol.).
3. Umidade e dessecante saturado: o shader já desenha, mas nenhum cenário da BCCT liga esses estados. Criar um pede aprovação.

## 11. Integração no Vulkan (2026-12-26)

![Circuito, filtro de perto e filtro obstruído, desenhados pelo motor no computador](propostas-27/no-simulador.jpg)

**Autorização do proprietário:** "Integrar na posição 1", só na branch, sem APK nem merge; e "A modificação é para ser executada só no Vulkan". O Canvas 2D não muda.

| Parte | Onde |
|---|---|
| Caminho, caixas, ΔT, setas, rótulos e textos da ficha, só do Vulkan | `src/ui/simulador/native/arranjoVulkan.ts` |
| Formas da cena | `cenaEscala.ts`: `pintarPescador`, `pintarLinhaLiquido` |
| Desenho das peças e do fluido | `native/shaders/linha_liquido.glsl` |
| Imagens e constantes geradas | `modelagem/linha_liquido/motor.py` → `camara-fria-linha*` e `linha_liquido_atlas.glsl` |
| Três texturas novas (bindings 4 a 6) | `imagem.hpp` (`LiquidLinePictures`), `scene_renderer.cpp`, `renderer.*`, JNI e `ImagensEscala.kt` |

- **Compartilhado com o Canvas:** `arranjoEscala.ts` só passou a exportar `montarTracado` (com trechos opcionais) e `X_LIQUIDO`. O traçado do Canvas é o mesmo, e um teste confere.
- **Marcas novas da cena** (versão 4 mantida): `LINHA_LIQUIDO` 524288 e `REPETE` 1048576. No APK antigo a forma nova tem alfa zero e aparecem os desenhos simples, no lugar novo.
- **Origem de cada estado:** vapor antes e depois do filtro, geada e obstrução vêm do cenário. Quanto de sujeira aparece, manchas, veios e o caminho interno são ilustrativos.
- **Toque:** enquadra a peça e o corte. A carcaça abre e o corte surge entre 1,8× e 3× de aproximação, sem parar a animação.
- **Exceção de escala:** as duas peças ficam 1,8 vez maiores que o resto; a ficha diz o tamanho real.
- **Memória (calculada):** cerca de 32 MB de cor, 8 MB de dados e 0,4 MB de campo-guia, com as versões reduzidas. Cerca de 0,95 MB a mais no APK.
