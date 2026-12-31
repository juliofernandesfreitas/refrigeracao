# 19 · Concepção construtiva e mecânica do MTZ80-9VI (etapa 2B.4-A2)

**Data:** 2026-12-25 · **Situação:** concepção proposta, sem código. Parte da [análise A1](18-COMPRESSOR-MTZ80-9VI.md), que não é repetida aqui.

**Nenhuma dimensão interna deste documento é especificação da Danfoss.** Os CAD disponíveis são só o envelope. O que está dentro da carcaça foi lido de ilustrações do fabricante, deduzido ou proposto.

| Marca | Significado |
|---|---|
| **F** | Publicado pelo fabricante (fontes em [`18`](18-COMPRESSOR-MTZ80-9VI.md)) |
| **M** | Medido por nós nos STEP do fabricante |
| **C** | Calculado a partir de F ou M |
| **I** | Inferido de ilustrações do fabricante; a confirmar |
| **E** | Estimado por nós (fotogrametria de ilustração, sem margem de erro determinada; a marca “±20 %” anterior não tinha fundamento e foi retirada em 2026-12-25) |
| **P** | Proposto por nós; parâmetro livre |

Diagramas próprios: [corte vertical](diagramas/mtz80-a2-corte.svg) e [planta dos cilindros](diagramas/mtz80-a2-planta.svg).

## 1. Arranjo geral

Motor **em cima**, bomba de compressão **embaixo**, virabrequim **vertical**, dois cilindros **horizontais em V a 90°** sobre um **único moente**, conjunto motor-bomba **suspenso em três molas** dentro da carcaça, que fica na pressão de sucção. (I, pelas figuras do Guia de Aplicação, p. 5 a 7; o número de cilindros é F.)

### Alternativas consideradas

| Arranjo | Situação |
|---|---|
| V a 90°, um moente, duas bielas lado a lado | **Adotado.** É o que as figuras sugerem. A resultante de inércia de 1ª ordem tem módulo constante e gira com a manivela, então um contrapeso a equilibra (§6.4). |
| Opostos a 180°, dois moentes | Descartado: não combina com as figuras. |
| Paralelos ou em linha | Descartado: idem, e exigiria moentes defasados. |

### Sistema de referência

- Origem no eixo da carcaça, no plano de apoio dos coxins (base).
- **Z** para cima; **h** é a altura acima da base (h = z).
- **X** no eixo do cilindro 1; **Y** a 90° no sentido anti-horário visto de cima.
- Azimutes nas coordenadas do STEP de visualização única (M). O sentido de giro real do virabrequim é **a confirmar**; θ positivo é convenção.

## 2. Envelope e posições usadas (M e F)

| Item | Valor | Origem |
|---|---|---|
| Diâmetro externo do corpo · altura | 288 · 413 mm | F |
| Raio interno: carcaça inferior · superior · parede | 138,2 · 140,9 · 2,7 a 3,0 mm | M |
| Fundo interno no eixo · teto interno | h 14,9 · h 410,4 | M |
| Pinos das molas: raio · azimutes · altura | 117,5 mm · 45°, 165°, −75° · h 42 a 78 | M (função de sede de mola: I) |
| Conexão de sucção · de descarga | h 265 · h 74 | F |
| Saída interna do tubo de descarga | azimute −165°, h 74 | M |
| Laço do tubo de descarga no fundo · subida | h 48 a 63 · até h 147 em az. 144°, raio 115 | M |
| Visor de óleo | azimute −45°, h 64 | M |
| Terminal hermético | azimute −127°, h 98 | M |
| Poço do aquecedor PTC do cárter | azimute 15°, h 51 | M (função: F) |

**Nível de óleo (C, aproximado):** 1,8 L no fundo medido atinge h ≈ 62 a 64, o centro do visor. Coerente com o nível recomendado de ¼ a ¾ do visor (F). Não desconta as peças submersas.

## 3. Hierarquia mecânica e identificadores

Segue a regra do [modelo técnico](15-MODELO-TECNICO.md): ponto é hierarquia, `_` separa palavras, número final é instância, identificador publicado não muda. Nomes marcados com ● já existem no modelo.

```text
compressor ●
├─ carcaca ●
│  ├─ inferior · superior · solda
│  ├─ base ── pe_1..3 ── coxim_1..3
│  ├─ olhal
│  ├─ conexao_succao · conexao_descarga · schrader
│  ├─ visor_oleo · conexao_equalizacao
│  ├─ terminal_hermetico ── caixa_terminal
│  └─ poco_aquecedor_ptc
├─ suspensao
│  └─ pino_1..3 · mola_1..3 · batente_superior
├─ motor ●
│  ├─ estator ●  ── pacote · enrolamento_superior · enrolamento_inferior
│  ├─ rotor ●
│  ├─ suporte        (entre o estator e o cárter)
│  ├─ parafuso_1..4
│  ├─ protetor       (no ponto neutro)
│  └─ chicote        (até o terminal)
├─ bloco             (cárter de alumínio, com os dois cilindros)
│  ├─ cilindro_1 · cilindro_2
│  ├─ mancal_superior · mancal_inferior
│  └─ assento_mola_1..3
├─ virabrequim_conjunto
│  ├─ virabrequim ●  ── moente · canal_oleo
│  ├─ contrapeso
│  └─ pescador_oleo
├─ biela_1 · biela_2
├─ pistao_1 · pistao_2  ── anel · pino · tampao_pino
├─ cabecote_1 · cabecote_2
│  ├─ junta · espacador_succao
│  ├─ placa_valvulas ●  ── placa_interna · placa_externa · rebite_1..4
│  ├─ valvula_succao ●
│  ├─ valvula_descarga ●  ── mola · alojamento
│  └─ tampa · parafuso_1..n
├─ descarga_interna
│  ├─ silencioso_1 · silencioso_2
│  ├─ valvula_alivio (IPRV)
│  ├─ coletor        (junção em Y)
│  └─ tubo_descarga
├─ carter ●          (reservatório de óleo no fundo da carcaça)
│  └─ oleo
└─ acessorios
   └─ aquecedor_ptc · aquecedor_correia · jaqueta_acustica   (acessórios, fora do conjunto interno)
```

Os identificadores completos levam o prefixo do pai: `compressor.motor.estator`, `compressor.cabecote_1.valvula_succao`.

**Compatibilidade.** O modelo atual de compressor alternativo tem um `cilindro`, um `pistao`, uma `biela`, uma `placa_valvulas` e uma de cada válvula, sem número. O MTZ80 entra como **variante nova** (hermético, 2 cilindros), com peças numeradas; a variante genérica fica como está. Nada publicado é renomeado, e o `tipo` continua `pistao`, `biela` etc. (o modelo já o tira do identificador). A decisão final e o teste ficam para a 2B.4-B.

## 4. Os oito conjuntos

### 4.1 Carcaça e estrutura

- Duas calotas estampadas soldadas (M), base com três pés no raio 157 a 120° (F) e coxins de borracha.
- Conexões, visor, terminal e poço PTC nas posições da §2.
- Fixa; é a referência de todos os movimentos.
- Representação: corte com transparência seletiva; espessura 2,7 a 3,0 mm (M).

### 4.2 Motor elétrico

- Trifásico de indução, código 9: 380 V, 60 Hz (F). **2 polos** (C: 3500 rpm a 60 Hz).
- Estator preso ao suporte por 4 parafusos; rotor no virabrequim, sem mancal próprio acima (I).
- Enrolamento 1,33 Ω entre fases, protetor interno no ponto neutro (F).

| Estimativa (E) | mm |
|---|---|
| Diâmetro externo do estator | 150 (140 a 150) |
| Diâmetro do rotor | 70 (60 a 75) |
| Altura do pacote | 95 a 100 |
| Pacote, de h … a h … | 195 a 290 |
| Cabeças de bobina | h 160 a 195 e 290 a 330 |

### 4.3 Virabrequim, bielas, pistões e cilindros

Deslocamento **135,78 cm³/rev** (F), logo **67,89 cm³ por cilindro** (C). Diâmetro e curso não são publicados: **o diâmetro D é o parâmetro livre** e o curso sai dele, s = 4·Vc/(π·D²).

| Parâmetro (P, salvo indicação) | Variante A | **Nominal** | Variante C |
|---|---|---|---|
| Diâmetro D | 46 | **50** | 54 |
| Curso s (C) | 40,85 | **34,58** | 29,64 |
| Raio da manivela r = s/2 | 20,43 | **17,29** | 14,82 |
| D/s | 1,13 | **1,45** | 1,82 |
| Biela L (entre centros) | 62 | **62** | 62 |
| λ = r/L | 0,329 | **0,279** | 0,239 |
| Pino ao topo do pistão h_c ≈ 0,50·D | 23 | **25** | 27 |
| Saia abaixo do pino b ≈ 0,35·D | 16,1 | **17,5** | 18,9 |
| Diâmetro do cabeçote D_c ≈ 1,4·D | 64 | **70** | 76 |
| Face externa do cabeçote (raio) | 127,9 | **126,8** | 126,3 |
| Velocidade média do pistão a 3500 rpm (C) | 4,8 m/s | **4,0 m/s** | 3,5 m/s |

Folga no ponto morto superior 0,5 mm e espessura placa + cabeçote 22 mm (P). Moente Ø 25 a 30 mm, comprimento axial ≈ 32 mm para as duas bielas (E).

**Restrições geométricas** (vibração livre g = 5 mm):

1. Cabeçote dentro da carcaça: r + L + h_c + 0,5 + 22 ≤ √((138,2 − g)² − (D_c/2)²).
2. Pistões do V não se tocam no centro: L > r + D/2 + b.

Para D = 50: **59,8 ≤ L ≤ 63,7**. L = 62 atende às três variantes (faixas: 59,5 a 63,3; 59,8 a 63,7; 60,7 a 63,4). A janela é estreita: é uma restrição forte, não uma medida.

**Alturas dos eixos (P):** cilindro 1 em h 112 e cilindro 2 em h 96 (16 mm de defasagem, as duas bielas lado a lado).

### 4.4 Mancais, contrapeso e suspensão

- Mancal **inferior** abaixo do moente e mancal **superior** acima dele, no bloco (I). Os dois de deslizamento (I). Rotor em balanço acima do mancal superior.
- Contrapeso em setor, solidário ao eixo, oposto ao moente, acima das bielas (I); h 145 a 157, raio 45 (E).
- Três molas helicoidais de compressão sobre os pinos do raio 117,5 (M e I): topo h ≈ 109, base h ≈ 35 (E). Batentes limitam o deslocamento no transporte (I).

### 4.5 Cabeçotes e válvulas

Pilha em cada cilindro, do pistão para fora (I, vista explodida, Guia de Aplicação p. 6):

```text
bloco → junta → espaçador de sucção → válvula de sucção (anelar)
     → placa de válvulas → válvula de descarga (anelar) + mola + alojamento
     → junta → tampa do cabeçote → parafusos
```

- Válvula de sucção **anelar, periférica**; descarga **anelar, central**. É o desenho que distingue esta família de lâminas simples.
- Curso (abertura) das válvulas: **não publicado**. Representar com 1 a 2 mm exagerados e dizer que é ilustrativo.
- O modelo genérico chama as duas de `valvula_*`; a forma (anelar ou lâmina) é atributo da variante, não identificador.

### 4.6 Circuito interno de refrigerante

```text
conexao_succao (h 265)
  → volume da carcaça (baixa pressão) → resfria o motor
  → entrada de sucção alta no conjunto → passagem interna (a confirmar)
  → cabecote_n: valvula_succao (periférica) → cilindro_n
  → valvula_descarga (central) → cabecote_n
  → silencioso_n  (IPRV em um deles: alta → carcaça)
  → coletor (Y) → tubo_descarga → laço no óleo → conexao_descarga (h 74)
```

| Ligação | Meio | Estado |
|---|---|---|
| `conexao_succao:saida > carcaca:interior` | refrigerante, baixa | `linha_succao` |
| `carcaca:interior > cabecote_n:succao` | idem | interno |
| `cabecote_n:descarga > silencioso_n:entrada` | refrigerante, alta | interno |
| `silencioso_n:saida > coletor:entrada_n` | idem | interno |
| `coletor:saida > tubo_descarga:entrada` | idem | interno |
| `tubo_descarga:saida > conexao_descarga:entrada` | idem | `linha_descarga` |
| `valvula_alivio:saida > carcaca:interior` | alta → baixa | só quando aberta |

A IPRV abre com diferencial de 30 bar e fecha em 8 bar (F). São constantes do fabricante, para exibição; nenhum limite da BCCT muda.

### 4.7 Lubrificação

```text
carter (1,8 L, POE 175PZ) → pescador_oleo na ponta inferior do eixo
  → canal helicoidal no virabrequim → mancal_inferior → moente e cabeças de biela
  → mancal_superior → saída no topo do eixo → escorre de volta ao cárter
pinos e paredes dos cilindros: salpico
```

- Bomba centrífuga no eixo e canal helicoidal: I (figura de corte). Distribuição para cada mancal e salpico: P.
- `retorno_oleo` do modelo atual: o MTZ80 tem conexão de **equalização de óleo** (h 68, F), para montagem em paralelo, e o óleo do sistema volta pela sucção. A porta `retorno_oleo` fica para a variante genérica; como mapear é decisão da 2B.4-B.
- O óleo aquece o bastante para o laço de descarga passar por ele (I); sem temperatura calculada.

### 4.8 Proteções e acessórios

| Item | Onde | Origem |
|---|---|---|
| Protetor térmico e de sobrecorrente interno | enrolamento, ponto neutro | F |
| IPRV (alívio alta → baixa) | silencioso | F (posição: I) |
| Aquecedor PTC do cárter (autorregulável, 27 W) | poço na carcaça, junto ao óleo | F |
| Aquecedor de cárter tipo correia | por fora, o mais perto possível do cárter de óleo | F |
| Jaqueta acústica | externa, acessório | F |

Não representar como internos os aquecedores e a jaqueta. Estado aberto/fechado do protetor e da IPRV vem de entrada de estado; o mecanismo não decide quando abrem.

## 5. Juntas, graus de liberdade e eixos

| Peça | Junta | GL | Eixo | Depende de |
|---|---|---|---|---|
| Conjunto motor-bomba | 3 molas | até 6, pequenos | — | estado (opcional) |
| Virabrequim + rotor + contrapeso + pescador | rotativa nos 2 mancais | **1: θ** | Z | entrada |
| Biela 1, cabeça grande | rotativa no moente | 0 (dependente) | Z | θ |
| Biela 1, cabeça pequena | rotativa no pino | 0 | Z | θ |
| Pistão 1 | prismática no cilindro | 0 | X | θ |
| Biela 2 e pistão 2 | idem | 0 | Z e Y | θ − 90° |
| Válvula de sucção e de descarga (×2) | prismática com batente | 1 cada | X ou Y | estado; na animação, calendário ilustrativo |
| IPRV | prismática com mola | 1 | radial do silencioso | estado |
| Protetor | aberto/fechado | discreto | — | estado |
| Molas | deformação | 0 | Z | posição do conjunto |

O mecanismo de compressão tem **um único grau de liberdade**: tudo o que se move nele sai de θ.

## 6. Relações cinemáticas

### 6.1 Posição (sem descentramento do cilindro, hipótese P)

Para o cilindro i, com eixo no azimute αᵢ (α₁ = 0°, α₂ = 90°) e φᵢ = θ − αᵢ:

```text
xᵢ(θ) = r·cos φᵢ + √(L² − r²·sin² φᵢ)        distância do pino ao eixo do virabrequim
yᵢ(θ) = r·(1 − cos φᵢ) + L·(1 − √(1 − λ²·sin² φᵢ))    deslocamento a partir do PMS
βᵢ(θ) = asin(λ·sin φᵢ)                         inclinação da biela (máx. 16,2° no nominal)
Vᵢ(θ) = V_morto + (π·D²/4)·yᵢ(θ)
```

É a mesma biela-manivela de `src/mecanismos/alternativo.ts`, em milímetros e com duas fases.

### 6.2 Velocidade

```text
ẏ = r·ω·( sin φ + λ·sin 2φ / (2·√(1 − λ²·sin² φ)) )
```

A 3500 rpm (ω = 366,5 rad/s, 58,3 Hz): média 4,0 m/s, máxima 6,6 m/s no nominal (C sobre P).

A animação normalmente roda **muito mais devagar** que o real; a escala de tempo é parâmetro visível, não altera grandezas exibidas.

### 6.3 Fases

PMS do pistão 1 em θ = 0°, do pistão 2 em θ = 90°. Admissão, compressão e descarga de cada um seguem defasadas em 90°. As janelas de abertura das válvulas **pela pressão** pertencem à 2B.4-D, lendo o estado da BCCT; até lá são janelas fixas e **ilustrativas**, como hoje. O volume morto é parâmetro desconhecido: nunca alimenta a BCCT.

### 6.4 Equilíbrio (1ª ordem)

Com a massa alternativa m de cada pistão (mais a parte da biela):

```text
F₁ = m·r·ω²·cos θ · x̂ ;  F₂ = m·r·ω²·sin θ · ŷ
F₁ + F₂ = m·r·ω²·(cos θ, sin θ)      módulo constante, alinhado ao moente
```

Logo o contrapeso oposto ao moente cancela a 1ª ordem: m_cp·r_cp = (m + m_rot)·r, com m_rot o moente e as duas cabeças grandes. Restam a 2ª ordem (módulo √2·m·r·ω²·λ·cos 2θ) e o momento pela defasagem axial de 16 mm e pela altura do contrapeso: são o motivo físico da suspensão. Massas não são conhecidas; isto é qualitativo.

## 7. Verificação espacial

Cilindros, cabeçotes e molas foram modelados como sólidos simples e cruzados com as peças dos STEP (carcaça, pinos, tubo, visor, terminal, poço):

| Ensaio | Resultado |
|---|---|
| Eixos em h 112/96, V a 0°/90°, folga 3 mm, D = 46 e 50 | sem interferência |
| Idem, D = 54 | sem interferência sem folga; toque desprezível (< 0,01 cm³) no tubo de descarga com folga de 3 mm |
| Eixos em h 100/84 | interfere com o tubo de descarga em todo azimute testado |

Posição adotada: **eixos em h 112 e 96, V com α = 0° e 90°**, o que deixa as molas a pelo menos 45° dos cilindros.

**Não verificado:** colisão com motor, silenciosos, suporte e contrapeso (formas próprias ainda não construídas); folga dinâmica do conjunto nas molas além de 3 mm; o moente e as bielas em 3D ao longo de θ.

## 8. Fidelidade por elemento

| Elemento | Nível agora | Para subir |
|---|---|---|
| Envelope e conexões | geométrico, medido | — |
| Biela-manivela e fases | `cinematico` | D, s e L do fabricante ou medidos em peça |
| Válvulas, gás, óleo, molas | `ilustrativo` | 2B.4-D com estado da BCCT e hipóteses declaradas |
| Vibração da suspensão | `ilustrativo` | massas e rigidez (indisponíveis) |

Nenhum elemento é `fisico_simplificado` ou `quantitativo_validado` nesta etapa.

## 9. Reuso no Vulkan 2D e no 3D

```text
dados do mecanismo (peças, juntas, parâmetros, fonte de cada número)
        ▼
função pura  θ → poses {id, posição, ângulo}        (sem pixels, sem cores, sem termodinâmica)
        ▼                                   ▼
adaptador 2D (projeção em corte X–Z       adaptador 3D (mesmas poses,
e planta X–Y; tabelas de movimento        malhas por id)
da cena, ADR-020)
BCCT ──(somente leitura: estado do circuito)──► camadas de cor, fluxo e rótulos
```

- Um identificador, uma peça, nas duas representações; toque e inspeção ([`17`](17-TOQUE-E-INSPECAO.md)) continuam valendo.
- Unidades em **mm** no mecanismo; a escala é do adaptador.
- A cena 2D atual recebe movimentos em tabelas amostradas. A 2B.4-B decide se o V a 90° cabe nesse formato (cilindro 2 visto em projeção) ou se pede campo novo.
- O mecanismo não calcula pressão, temperatura, vazão nem rendimento, e nada dele volta para a BCCT.
- Geometria própria, desenhada por nós: nenhum CAD, figura ou render da Danfoss entra no repositório.

## 10. Divergências preservadas e itens a confirmar

As divergências da A1 continuam registradas, sem escolha:

| Grandeza | Valor 1 | Valor 2 |
|---|---|---|
| Temperatura máx. de descarga | 135 °C (Guia de Instalação p. 12) | 130 °C (Guia de Aplicação p. 55) |
| Massa líquida | 40 kg (Guia de Aplicação p. 16) | 42 kg (página do produto) |
| Volume livre baixa/alta | 16,9 / 0,8 L (Guia de Aplicação p. 11) | 16,5 / 0,6 L (página) |
| Lista de refrigerantes | difere entre guia e página | — |

**A confirmar** (bastaria um compressor aberto, uma lista de peças ou o fabricante): D e curso; comprimento de biela; azimute dos cilindros; alturas internas; passagem de sucção; sentido de giro; número de parafusos e rebites; caixa terminal do código 9; forma exata do circuito de óleo.

## 11. Próximo passo

2B.4-A3 (concepção gráfica e propostas visuais, com opções em prévia), **só com autorização do proprietário**.
