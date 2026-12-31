# 20 — Metodologia de produção geométrica e gráfica (CadQuery · OCCT · Blender)

**Data:** 2026-12-25 · **Etapa:** 2B.4-A3, a pedido do proprietário · **Decisão:** [ADR-022](05-DECISOES-TECNICAS.md) · **Código:** [`modelagem/`](../../modelagem/)

Vale para o MTZ80-9VI e para os próximos equipamentos. É ferramenta de produção, **fora do aplicativo**: não altera o app, o APK, o renderizador Vulkan nem a BCCT.

## 1. Divisão de papéis

| Ferramenta | Faz | Não faz |
|---|---|---|
| **CadQuery** | descreve cada peça de forma paramétrica, em um módulo por equipamento | aparência |
| **OCCT** (via CadQuery/OCP) | guarda os sólidos B-rep; corta, projeta arestas ocultas, mede volumes e interferências | simulação física |
| **Blender** (`bpy`, Cycles) | materiais, texturas procedurais, luz, câmera, render e detalhes visuais (fios finos, setas, gotas) | criar ou mover peça mecânica |

## 2. Fluxo

```text
parâmetros com origem (F M C I E P)
        ▼
compressor/mtz80.py ──► Montagem OCCT: um sólido por identificador, construído uma vez
        │                    + poses(θ): função pura, só posição de cada corpo móvel
        ├──► desenho/tecnico.py ──► seções e arestas vetoriais (SVG)
        ├──► gerar.py malhas ──► .npz (triângulos, marca de corte) + manifesto .json
        │            └──► render/blender.py ──► imagens e pontos dos rótulos
        └──► gerar.py interferencias ──► volumes comuns ao longo de θ
BCCT: intocada. Nada daqui volta para ela.
```

## 3. Regras

1. **Fonte única.** A forma de uma peça existe só no módulo do equipamento. O Blender e o desenho técnico recebem o resultado; ninguém remodela.
2. **Identificadores** são os da [concepção A2](19-CONCEPCAO-MECANICA-MTZ80.md) §3, com o prefixo do pai.
3. **Movimento é pose.** `poses(θ)` devolve a posição de `virabrequim`, `biela_n` e `pistao_n`; o sólido não é refeito a cada quadro. As relações são as de [`19`](19-CONCEPCAO-MECANICA-MTZ80.md) §6.
4. **Corte é vista.** O corte é uma operação feita na saída; o sólido inteiro continua disponível.
5. **Material é nome lógico** (`bloco`, `cobre`, `valvula`…). Cada saída decide a aparência.
6. **Origem do número** acompanha parâmetros e peças. Cota sem fonte é estimada ou proposta, nunca apresentada como do fabricante.
7. **Geometria própria.** Nenhum CAD, figura ou render do fabricante entra no repositório.

## 4. Formato de troca e reaproveitamento

| Saída | Conteúdo | Reaproveitamento previsto (não implementado) |
|---|---|---|
| `.npz` + `.json` | vértices e triângulos por peça, marca de face de corte, material, origem, corpo móvel, juntas, parâmetros, trajetos | **3D:** converter para glTF por identificador, com as mesmas poses |
| SVG do corte | polígonos de seção por identificador e arestas visíveis | **2D:** triangular as seções e simplificar as linhas para o formato da cena ([`16`](16-CENA-VULKAN.md)) |
| PNG do Blender | imagem e posição projetada de cada rótulo | **2D pré-renderizado:** fundo e *sprites* (pede recurso novo no motor, ver [`21`](21-PROPOSTAS-VISUAIS-A3.md) §5) |

O nome do identificador é o mesmo em todas, para toque e inspeção ([`17`](17-TOQUE-E-INSPECAO.md)) continuarem valendo.

## 5. Como estender a outro equipamento

Criar um módulo que devolva uma `Montagem` (por exemplo `vet/…`, `condensador/…`, `evaporador/…`):

1. `PARAMETROS` com valor, origem e nota;
2. peças com os identificadores do [modelo técnico](15-MODELO-TECNICO.md);
3. `poses(m, estado)`: na VET, a abertura da agulha; no ventilador, o ângulo;
4. `cortes_da_vista(m, vista)` e `ancoras(m, estado)`.

`nucleo.py`, a exportação, a verificação de interferências e os materiais do Blender são reaproveitados. **Ainda não provado:** só o MTZ80 foi feito. `gerar.py`, `tecnico.py`, `blender.py` e as pranchas têm trechos específicos dele (vistas, rótulos, setores, explosão do cabeçote), a separar quando o segundo equipamento chegar.

## 6. Verificação feita

| Ensaio | Resultado |
|---|---|
| Validade dos sólidos (OCCT) | 118 peças, nenhuma inválida |
| Interferência móvel × fixo e móvel × móvel, θ de 0° a 345° a cada 15°, limite 1 mm³ | nenhum par |

A primeira passagem da verificação achou oito colisões, todas em formas propostas nesta etapa (pino do pistão na direção errada, saia do pistão no mancal, parafusos da biela no bloco, canal de óleo na bucha) e um sólido inválido (contrapeso). Foram corrigidas. A verificação cobre o item que a A2 deixou em aberto para motor, silenciosos, suporte, contrapeso, bielas e moente, **nas formas ilustrativas daqui**.

## 7. Limitações

- **Ilustrativo.** Nenhum elemento é `fisico_simplificado` nem `quantitativo_validado`. Válvulas, gás e óleo não têm física.
- **Parametrização parcial.** Só os parâmetros principais são nomeados; muitas cotas de detalhe são números no código do módulo. Mudar D, curso ou altura dos eixos ajusta pistões e cinemática, mas não garante que o resto acompanhe: rodar as interferências de novo.
- **Interferência** não compara peças fixas entre si nem peças do mesmo corpo, não mede folga mínima, e olha posições discretas. Não vale para tolerância de fabricação.
- **Precisão:** a do kernel OCCT sobre os nossos números; a incerteza real é a das estimativas, que não foi determinada. As malhas têm tolerância de 0,12 mm.
- **Molas, canais de óleo e tubos** são varreduras simplificadas; os fios do enrolamento existem só no Blender, sobre a envoltória do CAD.
- **Sem geração nativa:** o OCCT não vai para o Android; o app, no futuro, receberia só o resultado (malhas, polígonos ou imagens). Nada disso foi convertido nem testado no aparelho.
- **Desenho técnico:** as linhas ao fundo vêm de um HLR por malha, com muitos segmentos curtos; não é desenho de fabricação nem segue norma.
- **Ambiente:** sem GPU nos ambientes de execução usados; os renders são em CPU (quatro núcleos). Versões: `cadquery 2.8.0`, `bpy 5.3.1`, Python 3.13.
- **Licenças** das ferramentas (CadQuery, OCCT, Blender) não foram reavaliadas; nada delas é redistribuído no app.
