# Modelagem dos equipamentos (CadQuery · OCCT · Blender)

Ferramentas **fora do aplicativo**: não entram no build, no APK nem na BCCT. A metodologia, o formato de
troca e as limitações estão em [`docs/simulador-vulkan/20-METODOLOGIA-GEOMETRICA.md`](../docs/simulador-vulkan/20-METODOLOGIA-GEOMETRICA.md).

| Arquivo | Papel |
|---|---|
| `nucleo.py` | Núcleo comum: sólidos, montagem, poses, cortes, exportação e interferências |
| `compressor/mtz80.py` | Danfoss Maneurop MTZ80-9VI (ilustrativo, geometria própria) |
| `gerar.py` | Linha de comando: malhas para o Blender e verificação de interferências |
| `render/blender.py` | Materiais, luz, câmera e anotações visuais (Cycles) |
| `desenho/tecnico.py` | Corte técnico vetorial a partir dos sólidos OCCT |
| `desenho/pranchas.py`, `desenho/exportar.cjs` | Pranchas com rótulos e conversão para JPEG |
| `render/camadas.py` | Camadas e mapa de identificadores para a interface em celular |
| `render/vista.py` | Empacota as camadas numa vista para o motor Vulkan ([`25`](../docs/simulador-vulkan/25-VISTA-EM-CAMADAS-NO-MOTOR.md)) |
| `render/trocador.py` | Condensador e evaporadora da tela em escala, em três imagens (corpo, hélice, grade): `python render/trocador.py <nome> <largura> <altura> <ventiladores> <diametro> <amostras> <saida>` |
| `movel/` | Peças móveis do compressor da tela em escala: `malha.py`, `render.py <parte> <escala> <amostras>` (partes `fundo`, `giro`, `pistoes`, `bielas`, `masc`, `masc2`) e `imagens.py`, nesta ordem, na mesma pasta de trabalho, com `n/`, `n/o/` e `n/pub/` criadas antes. `atlas.py` junta as imagens da tela em escala num arquivo só para o motor Vulkan (não precisa de Blender); rodar de novo sempre que uma delas mudar |
| `linha_liquido/` | Visor SGP 10s N e filtro DML 083S: modelos, renders, campo-guia ilustrativo, prévia e imagens do motor Vulkan (`motor.py`, depois de `campo.py`) ([`27`](../docs/simulador-vulkan/27-VISOR-E-FILTRO.md)) |
| `vet/` | Válvula de expansão TE2, bulbo, capilar e equalização: modelo, renders, campo-guia ilustrativo, prévia e as imagens do motor (`motor.py`) ([`29`](../docs/simulador-vulkan/29-VALVULA-DE-EXPANSAO.md)) |
| `vasos/` | Separador de óleo, acumulador de sucção e tanque de líquido vertical: modelo, renders, campo-guia ilustrativo, prévia e as imagens do motor (`motor.py`) ([`30`](../docs/simulador-vulkan/30-SEPARADOR-ACUMULADOR-RESERVATORIO.md), [`32`](../docs/simulador-vulkan/32-TANQUE-DE-LIQUIDO-VERTICAL.md)) |
| `solenoide/` | Válvula solenoide pilotada: modelo, campo-guia ilustrativo e prévia; as imagens usam `vasos/render.py` e entram no motor por `vasos/motor.py` ([`31`](../docs/simulador-vulkan/31-SOLENOIDE.md)) |
| `pressostatos/` | Pressostatos de alta KP5 e ACB: modelo, prévia e imagem do motor (`motor.py`); os renders usam `vasos/render.py` ([`34`](../docs/simulador-vulkan/34-PRESSOSTATOS.md)) |
| `pecas.json` | Grupos de peças: padrão do identificador, nome, princípio e afirmações com origem e fonte (lido também pelo app) |
| `parametros.json` | Medidas do modelo com origem, fonte e dependências (lido pelo modelo, pela prévia e pelo app) |
| `previa/` | Prévia da interface (protótipo em navegador; comandos em [`23`](../docs/simulador-vulkan/23-PREVIA-2B4B.md) §7) |

Comandos, a partir desta pasta, com `O` = pasta de saída (por exemplo `saida/`, que não é versionada):

```bash
python gerar.py interferencias 15
python gerar.py malhas hero 75 $O/malhas       # vistas: hero, hibrido, planta
python desenho/tecnico.py $O/tecnico.svg
```

Com o Python que tem o `bpy`:

```bash
python render/blender.py $O/malhas/hero_075    $O/realista.png realista 64 1400
python render/blender.py $O/malhas/hibrido_075 $O/hibrido.png  hibrido  48 1400
python render/blender.py $O/malhas/planta_040  $O/planta.png   planta   48 1200
python render/blender.py $O/malhas/hero_075    $O/valvulas.png valvulas 48 1600
for t in 000 090 180 270; do python render/blender.py $O/malhas/planta_$t $O/anim_$t.png planta 12 460; done
```

(`planta_000` a `planta_270` e `planta_040` saem de `gerar.py malhas planta <theta>`.)

```bash
python desenho/pranchas.py $O
node desenho/exportar.cjs ../docs/simulador-vulkan/propostas-a3 \
  $O/tecnico.svg p1-corte-tecnico.jpg 2000 1420 \
  $O/realista.svg p2-corte-realista.jpg 2400 1600 \
  $O/hibrido.svg p3-visualizacao-hibrida.jpg 2400 1940
```

`SO_ANCORAS=1` antes de `blender.py` recalcula só os pontos dos rótulos, sem renderizar de novo.
