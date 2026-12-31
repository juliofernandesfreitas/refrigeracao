# 18 · Compressor Danfoss Maneurop MTZ80-9VI: análise documental e geométrica (2B.4-A1)

Feita em 2026-12-25. Só documentos: nenhum código, renderizador, BCCT ou APK mudou.

**Marcas usadas:** **[F]** informado pelo fabricante · **[M]** medido nos arquivos CAD · **[C]** calculado · **[I]** inferência a confirmar.

## 1. Resposta curta

- Os dois CAD são **modelos de envelope**: carcaça, pés, conexões, caixa elétrica e um tubo interno de descarga. **Não há motor, virabrequim, bielas, pistões, cilindros, válvulas, molas nem silenciador** [M] (conferido por corte e por separação peça a peça).
- A carcaça externa pode ser reproduzida com fidelidade. **Todo o mecanismo terá de ser reconstruído**, usando como guia as figuras do fabricante, que não têm cotas.
- **Curso, diâmetro do cilindro, biela, volume morto e inércias não são publicados** nos arquivos analisados.
- Os arquivos são protegidos: **não entram no repositório** (seção 9).

## 2. Inventário da documentação

Arquivos do `MTZ80-9VI.zip`, fornecido pelo Júlio e mantido fora do repositório. Os quatro desenhos têm o mesmo nome-base, "Desenho CAD 2D de visualização única e múltipla".

| Arquivo | Conteúdo | SHA-256 (início) |
|---|---|---|
| `.jpg` | Desenho dimensional `8502012 G`, "2 cylinders, with oil equalization", 2339×1656 | `b941343b…` |
| `.pdf` | O mesmo desenho em A4 (AutoCAD, 2005) | `0be277ee…` |
| `.step` | Montagem `8502012_ASM` (Pro/ENGINEER, 2011-09-23) | `722d765c…` |
| `.stp` | Montagem `8502017P01_ASM` (Creo, 2022-06-07) | `b62eaa81…` |
| `Guia de Aplicação.pdf` | `AB196386425654pt-BR1901`, 2026.12, 68 páginas | `a4d2e663…` |
| `Guia de Instalação.pdf` | `8510196-AF`, 2026.05, 16 páginas, vários idiomas (português nas p. 12–13) | `72bc3373…` |

Fonte complementar: página oficial do produto em `designcenter.danfoss.com` (consultada em 2026-12-25; "Página" abaixo).

Citações: "GA p. N" = página N do PDF do Guia de Aplicação; "GI p. N" = Guia de Instalação; "Des." = desenho `8502012 G`.

Leitura: desenho e texto do GA p. 1–55; das p. 56–68, só o que trata do MTZ080 e dos acessórios; GI em português. Os envelopes (GA p. 24–33) são gráficos: só o de R404A/R407A (p. 26) foi examinado, e **nenhum foi digitalizado**.

## 3. Dados técnicos comprovados

### 3.1 Identificação e mecânica

| Dado | Valor | Fonte |
|---|---|---|
| Tipo | Alternativo hermético, velocidade fixa | Página; GA p. 5 |
| Cilindros | 2 | Página; GA p. 16 |
| Deslocamento | 135,78 cm³/rev; 23,63 m³/h a 2900 rpm | GA p. 16 |
| Por cilindro | 67,89 cm³ | [C] 135,78 ÷ 2 |
| Rotação a 60 Hz | 3500 rpm | Página |
| Óleo | POE 175PZ, 1,8 L | GA p. 13 e 16; Página |
| Volume livre | GA: 16,9 L (baixa) e 0,8 L (alta), para 2 cilindros. Página: 16,5 L e 0,6 L | **Divergem** |
| Massa líquida | GA p. 16: 40 kg. Página: 42 kg (bruta 44,5 kg) | **Divergem** |

### 3.2 Elétrica (código 9: 380 V, 3 fases, 60 Hz)

| Dado | Valor | Fonte |
|---|---|---|
| Faixa de tensão | 342–418 V | GA p. 46; Página |
| LRA / MCC / MOC | 102 A / 22,5 A / 20,9 A | GA p. 44; Página |
| Resistência de enrolamento | 1,33 Ω (±7 %) | GA p. 44; Página |
| Proteção | Protetor interno no ponto neutro (estrela) | GA p. 45 |
| Partidas | Máximo de 12 por hora | GA p. 48 |

### 3.3 Limites e operação

| Dado | Valor | Fonte |
|---|---|---|
| Pressão máxima de serviço | baixa 22,6 bar(g); alta 29,4 bar | GA p. 11; Página |
| Válvula interna de alívio | abre a 30 bar de diferencial; fecha a 8 bar | GA p. 47 |
| Temperatura máxima de descarga | GI p. 12: manter abaixo de 135 °C. GA p. 55: 130 °C | **Divergem** |
| Superaquecimento na sucção | 10 K ideal; cerca de 30 K máximo | GA p. 55 |
| Refrigerantes (guia, família MTZ) | R134a, R404A, R507A, R407A/C/F, R438A, R448A, R449A, R452A, R513A, R454A, R454C, R455A | GA p. 1 e 12 |
| Refrigerantes (página, este modelo) | R134a, R404A, R407A/C/F, R448A, R449A, R452A, R513A | Página |
| Potência sonora, MTZ080, R404A, 60 Hz | 82 dB(A) | GA p. 51 |

### 3.4 Desempenho publicado

As tabelas do GA p. 17–23 são do **MTZ080-4**, não do código 9. Exemplo, R404A, coluna ARI 60 Hz (To −6,7 °C, Tc 48,9 °C, SC 0 K, SH 11,1 K): 13 610 W de capacidade e 7,81 kW de potência (GA p. 17). **A validade desses números para o -9 é "a confirmar"** no Coolselector ou na ficha do modelo. Nada disso entra na BCCT sem autorização.

## 4. Geometria verificável

Cotas em mm, do desenho `8502012 G`. A coluna CAD mostra a conferência no `.stp`.

| Cota | Desenho | CAD |
|---|---|---|
| Altura total com coxins | 413 | 413,4 ✔ |
| Diâmetro da carcaça | 288 | 287,8 ✔ (aba da calota inferior: 294,2) |
| Eixo da sucção, Rotalock 1¾" | 265 de altura; raio 179 | 265 ✔ |
| Eixo da descarga, Rotalock 1¼" | 74; raio 176 | 74 ✔ |
| Schrader 1/4" | 252 | 252 ✔ |
| Equalização de óleo 3/8" | 68 | não conferido |
| Pés (3), em relação aos eixos | (60; 145), (156; 21), (96; 125) | centros em raio 157, a 120° ✔ (nos dois CAD) |
| Coxim | Ø 31,75; alturas 23 e 15; parafuso M8×40 | peça `5603004`, Ø 31,8 ✔ |
| Caixa elétrica | largura 82; de 32 a 98 de altura; 188 do eixo | não conferido |

O raio 179 da sucção e o 176 da descarga são do desenho; não foram remedidos no CAD. O GA p. 36 dá duas alternativas de caixa elétrica (188 ou 196) e **não lista o MTZ080 código 9** nessa tabela: a caixa do -9 está "a confirmar".

## 5. Inventário dos componentes do CAD

Os arquivos trazem só números de peça, sem descrição. **A função é [I]**, deduzida de forma, posição e desenho; a existência e as medidas são [M].

| Peça (`.stp`; no `.step` sem sufixo ou outro número) | Qtd | Função provável [I] |
|---|---|---|
| `5312013P05` | 1 | Calota superior (corpo alto da carcaça) |
| `5312271P03` | 1 | Calota inferior com ressaltos (cárter externo) |
| `5313066` (`.step`: `5313003`) | 1 | Tubo interno de descarga, em laço na parte baixa |
| `5311020P02` | 3 | Pinos internos, provavelmente assentos das molas de suspensão |
| `5312623P01` (`5312034`) | 3 | Pés |
| `5603004P02` | 3 | Coxins de borracha |
| `5312052P02` | 1 | Olhal de içamento |
| `5312084` + `VIS` | 1 | Caixa elétrica e parafuso |
| `5606023P01` / `6405006P01` | 1 + 1 | Tampa da caixa e grampo |
| `7315031P02` (`7315030`) | 1 | Terminal hermético de 3 pinos |
| `5311025P01` e `P02`, `5311021P01`, `5311609`, `5311089P01` | — | Conexões Rotalock e bocais de sucção e descarga |
| `5607001P01`/`P02`, `5106005P02`/`P03` | — | Juntas e discos de vedação das conexões (no `.stp`) |
| `5321274P02`, `5607006P01`, `6204036P01`/`P02` | — | Visor de óleo, anel de vedação e conexões sextavadas; atribuição individual "a confirmar" |
| `6807027P01`, `6807054P01`, `5311363P01` | — | Tampas/porcas, Schrader e equalização; atribuição "a confirmar" |
| `5311698P01`, `5312478P01` | 1 + 1 | Alojamento na calota inferior e suporte; "a confirmar" |
| `5302006` (3), `6101007`, `6301002`, `6302001`, `6201005` (só `.step`) | — | Ferragens de montagem (parafuso, bucha, arruelas, porca) |

### Hierarquia [M]

```
8502017P01_ASM (.stp)                    8502012_ASM (.step)
├─ 5314205P03_ASM  carcaça inferior      ├─ 5314014P02_ASM  carcaça inferior
│   ├─ calota, pinos, pés, terminal      │   ├─ calota, pinos, pés, terminal
│   ├─ 5314003P01_ASM  caixa elétrica    │   ├─ 5314003_ASM  caixa elétrica
│   └─ 5314206P01_ASM  tubo interno      │   └─ 5314016_ASM  tubo interno
├─ 5314210P01_ASM  calota superior       ├─ 5314210_ASM  calota superior
├─ 5316683P02/P03_ASM  conexões          │
└─ coxins, juntas, tampa, grampo         └─ conexões, coxins, tampa, ferragens
```

## 6. Diferenças entre os dois CAD [M]

| | `.step` | `.stp` |
|---|---|---|
| Montagem | `8502012_ASM`, 2011 | `8502017P01_ASM`, 2022 |
| Sólidos / cascas abertas e fechadas / faces | 41 / 56 / 1696 | 43 / 54 / 2117 |
| Caixa envolvente (mm) | 365,5 × 327,5 × 421,5 | 323,2 × 319,8 × 413,4 |
| Eixo vertical | calota superior para −Z | calota superior para +Z |
| Origem | no eixo da carcaça | eixo da carcaça deslocado cerca de (22,4; 22,4) |
| Só neste | ferragens de montagem de um pé | juntas, discos e anel de vedação |
| Tubo interno | `5313003`, 18,2 cm³ | `5313066`, 14,5 cm³ |

Os dois passaram na verificação de validade do OpenCascade. `8502012g` é o desenho citado pela Página e pelo `.jpg`/`.pdf`. **Se `8502017P01` corresponde ao MTZ80-9VI de fábrica está "a confirmar"**: nenhum CAD cita o modelo, e o desenho vale para toda a família de 2 cilindros. Proposta: usar o `.stp` para a silhueta (mais novo e com altura igual à do desenho), conferindo cada cota com o desenho.

## 7. Aproveitamento no Vulkan 2D e no 3D

| Item | Situação |
|---|---|
| Silhueta frontal, lateral e superior | Possível: desenho cotado e projeção do CAD |
| Corte vertical e horizontal da carcaça | Possível: a carcaça é sólida com parede [M]; espessura nominal "a confirmar" |
| Conexões, pés, coxins, caixa, visor, olhal | Possível |
| Tubo interno de descarga | Trajeto disponível, com duas versões |
| 3D futuro | Malha externa pode ser derivada do CAD **somente com permissão escrita**; sem ela, remodelar a partir das cotas |
| Mecanismo interno | Não há geometria |

O corte e as prévias desta etapa foram gerados com CadQuery/OpenCascade e entregues ao Júlio na conversa. **Não estão no repositório.**

## 8. O que precisa ser reconstruído

Existência comprovada pelas figuras do GA p. 5–7; **formas, medidas e posições são [I]**:

- Motor: estator, rotor, enrolamentos, suporte, 4 parafusos, batente, fios e protetor interno.
- Bloco: cárter, 2 cilindros, virabrequim, 2 bielas, pinos e tampões, pistões e anéis.
- Válvulas circulares: sucção, espaçador, descarga, placas interna e externa, mola, rebites, carcaça e junta do cabeçote.
- Cabeçotes, silenciador, válvula interna de alívio, entrada de sucção alta, molas de suspensão, tubo de descarga, pescador e bomba de óleo, aquecedor PTC.

Funções descritas pelo fabricante: motor 100 % resfriado pelo gás de sucção, descarga passando por silenciador e aquecendo o óleo (GA p. 5–6); peças de alumínio no suporte do motor, cárter, pistões e bielas (GA p. 7).

### Informações ausentes ou não verificáveis

Diâmetro e curso; comprimento da biela e excentricidade; volume morto; folgas; áreas, aberturas e rigidez das válvulas; posição angular dos cilindros; número de anéis; sentido de rotação; escorregamento e curva do motor; massas e inércias; vazão e trajeto do óleo; materiais além dos citados; coeficientes de desempenho (polinômios) do -9.

**Consequência:** a animação interna poderá ser ilustrativa ou cinemática, nunca apresentada como geometria real do MTZ80. Qualquer par diâmetro × curso que dê 67,89 cm³ é estimativa e deve aparecer como tal. Para avançar: pedir à Danfoss vista explodida, lista de peças ou CAD interno, ou medir um compressor desmontado.

## 9. Licença e distribuição

- Os termos do site oficial (`designcenter.danfoss.com/pt-br/terms`, consultados em 2026-12-25) autorizam ver, imprimir e baixar para uso **pessoal e não comercial**, e proíbem copiar, republicar ou distribuir os conteúdos para fins públicos e comerciais, ou usá-los em outro site, sem permissão por escrito.
- Os guias trazem "© Danfoss". O ZIP não tem arquivo de licença, e os STEP não têm cláusula no cabeçalho, o que **não** equivale a permissão.
- Este repositório é público e o app é distribuído. Portanto **não entram** nele: CAD, PDFs, desenho, figuras, malhas, renderizações do CAD nem a marca.
- Entram: dados factuais citados e, no futuro, desenho próprio. Se o desenho próprio reproduzir de perto a aparência do produto, ou citar a marca no app, convém pedir autorização. Isto não é parecer jurídico.

## 10. Próximo passo

Aguardar autorização do Júlio para a **2B.4-A2** (concepção construtiva e hierarquia mecânica). Pontos a decidir nela: tratamento das cotas internas ausentes; pedido à Danfoss; como o app identifica o que é ilustrativo.

## 11. O que foi e não foi verificado

- Verificado: leitura dos arquivos conforme a seção 2; hierarquia, contagens, medidas, cortes e validade dos CAD; cotas marcadas com ✔.
- Não verificado: cotas marcadas "não conferido"; envelopes; páginas do GA sobre pedidos e embalagem na íntegra; atribuição de função das peças; aplicação dos dados do -4 ao -9. Nenhum teste do app foi executado, porque nenhum código mudou.
