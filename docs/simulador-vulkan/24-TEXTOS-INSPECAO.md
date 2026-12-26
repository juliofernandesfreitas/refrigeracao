# 24 · Textos da inspeção do compressor de referência (MTZ80-9VI)

**Data:** 2026-12-25 · **Situação:** incluídos no app (só na branch `feat/simulador-vulkan`), com os ajustes pedidos pelo proprietário. Sem APK, merge ou publicação.

Fonte única: [`modelagem/pecas.json`](../../modelagem/pecas.json) e [`modelagem/parametros.json`](../../modelagem/parametros.json). Este documento é a cópia para leitura; o app lê os dois arquivos ([`fichaMtz80.ts`](../../src/ui/simulador/native/fichaMtz80.ts)). Nada vem da BCCT nem a altera.

## 1. Ajustes pedidos em 2026-12-25

| Pedido | Como ficou |
|---|---|
| Classificação por extenso, com cores distintas | etiqueta em cada afirmação e medida (tabela abaixo) |
| Rastreabilidade | cada afirmação e medida tem fonte, mostrada no cartão |
| Publicado, calculado, inferido, estimado e proposto | uma classificação por afirmação; “Medido no arquivo 3D” se manteve como sexta |
| Cálculo que depende de estimativa ou proposta | o cartão diz de qual (também por dependência indireta) |
| Sem margem de incerteza sem base | retirado o “±20 %”; só fica a margem publicada da resistência (1,33 Ω ±7 %) |
| Danfoss Maneurop MTZ80-9VI como referência, sem logotipo ou aprovação | rodapé do cartão; ver §4 |
| Didático, com aprofundamento | “Como funciona (princípio geral)” e botão “Aprofundar” com as medidas |
| BCCT preservada | nenhum arquivo dela mudou |

“Como funciona” é princípio geral de compressores, sem classificação: não é dado deste modelo.

## 2. Classificações

| Etiqueta no app | Cor |
|---|---|
| Publicado pelo fabricante | verde `#4ADE80` |
| Medido no arquivo 3D | azul `#38BDF8` |
| Calculado | violeta `#A78BFA` |
| Inferido de ilustração | amarelo `#FACC15` |
| Estimado | laranja `#FB923C` |
| Proposto para o desenho | rosa `#F472B6` |

## 3. Peças

### Pistão 1

*Como funciona:* Num compressor alternativo, o pistão vai e volta dentro do cilindro: num curso admite o gás e, no outro, comprime e expulsa.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | O compressor é alternativo hermético, com dois cilindros. | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 16 |
| Proposto para o desenho | Forma e medidas do pistão. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Diâmetro do cilindro, Curso do pistão, Do pino ao topo, Saia abaixo do pino, Folga no ponto morto superior.

### Pistão 2

*Como funciona:* Num compressor alternativo, o pistão vai e volta dentro do cilindro: num curso admite o gás e, no outro, comprime e expulsa.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | No V a 90° com um só moente, este pistão chega ao ponto morto superior 90° depois do pistão 1. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma e medidas do pistão. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Diâmetro do cilindro, Curso do pistão, Do pino ao topo, Saia abaixo do pino, Folga no ponto morto superior.

### Biela 1

*Como funciona:* A biela transforma o giro do virabrequim no vaivém do pistão.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | As duas bielas dividem o mesmo moente. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Comprimento entre centros adotado no desenho. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Biela entre centros, Raio da manivela.

### Biela 2

*Como funciona:* A biela transforma o giro do virabrequim no vaivém do pistão.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | As duas bielas dividem o mesmo moente. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Comprimento entre centros adotado no desenho. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Biela entre centros, Raio da manivela.

### Óleo e lubrificação

*Como funciona:* O óleo lubrifica as partes móveis, ajuda na vedação e retira calor.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Óleo POE 175PZ, 1,8 L. | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 13 e 16 |
| Inferido de ilustração | Pescador na ponta do eixo e canal helicoidal levam o óleo aos mancais. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Calculado | Nível de óleo desenhado, calculado a partir do volume. | Cálculo nosso com o volume publicado e o fundo medido |

Medidas em “Aprofundar”: Nível de óleo no desenho.

### Contrapeso

*Como funciona:* Uma massa oposta ao moente compensa parte das forças de inércia e reduz a vibração.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Há um contrapeso oposto ao moente, acima das bielas. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Estimado | Forma e tamanho. | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |

### Virabrequim

*Como funciona:* O virabrequim recebe o giro do motor. O moente, fora do centro, dá o vaivém às bielas.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Eixo vertical, com um único moente. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Calculado | Curso e raio da manivela, obtidos da cilindrada e do diâmetro adotado. | Cálculo nosso a partir da cilindrada publicada (Guia, p. 16) e do diâmetro proposto |

Medidas em “Aprofundar”: Raio da manivela, Curso do pistão, Deslocamento por rotação.

### Válvulas do cabeçote 1

*Como funciona:* As válvulas abrem e fecham pela diferença de pressão: a de sucção deixa o gás entrar e a de descarga deixa sair.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Sucção anelar na periferia e descarga anelar no centro. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | A abertura não é animada: depende das pressões, que este desenho não calcula. | Escolha nossa para o desenho (documento 19) |

### Válvulas do cabeçote 2

*Como funciona:* As válvulas abrem e fecham pela diferença de pressão: a de sucção deixa o gás entrar e a de descarga deixa sair.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Sucção anelar na periferia e descarga anelar no centro. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | A abertura não é animada: depende das pressões, que este desenho não calcula. | Escolha nossa para o desenho (documento 19) |

### Cabeçote 1

*Como funciona:* O cabeçote fecha o topo do cilindro e separa o gás que entra do gás que sai.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Há um cabeçote sobre cada cilindro. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma das juntas, tampa e parafusos. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Placa e cabeçote.

### Cabeçote 2

*Como funciona:* O cabeçote fecha o topo do cilindro e separa o gás que entra do gás que sai.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Há um cabeçote sobre cada cilindro. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma das juntas, tampa e parafusos. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Placa e cabeçote.

### Cilindro 1

*Como funciona:* O cilindro é a câmara onde o gás é comprimido.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | O compressor tem dois cilindros. | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 16 |
| Inferido de ilustração | Os dois cilindros formam um V a 90°. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Diâmetro do cilindro adotado no desenho. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Diâmetro do cilindro, Altura dos eixos, Ângulo dos cilindros.

### Cilindro 2

*Como funciona:* O cilindro é a câmara onde o gás é comprimido.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | O compressor tem dois cilindros. | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 16 |
| Inferido de ilustração | Os dois cilindros formam um V a 90°. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Diâmetro do cilindro adotado no desenho. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Diâmetro do cilindro, Altura dos eixos, Ângulo dos cilindros.

### Suspensão

*Como funciona:* Molas isolam da carcaça a vibração do conjunto motor e bomba.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | O conjunto é suspenso em três molas. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Medido no arquivo 3D | Posição dos três pinos internos, tomados como assentos das molas. | Arquivos 3D de envelope do fabricante: forma medida, função deduzida por nós |

Medidas em “Aprofundar”: Raio das molas, Posição das molas.

### Bloco e mancais

*Como funciona:* O bloco sustenta os cilindros e os mancais do virabrequim.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Dois mancais de deslizamento, um abaixo e outro acima do moente. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma do bloco. | Escolha nossa para o desenho (documento 19) |

### Enrolamento do motor

*Como funciona:* Os enrolamentos do estator criam o campo magnético girante que move o rotor.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Motor trifásico, 380 V e 60 Hz (código 9). | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 46 |
| Publicado pelo fabricante | Resistência de enrolamento: 1,33 Ω (±7 %). | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 44 |
| Inferido de ilustração | O gás de sucção passa pelo motor e o resfria. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |

### Estator

*Como funciona:* O estator é a parte fixa do motor elétrico.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Estimado | Diâmetro e altura do pacote de chapas. | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |

Medidas em “Aprofundar”: Diâmetro do estator, Pacote, de… a… de altura.

### Rotor

*Como funciona:* O rotor é a parte do motor que gira e aciona o virabrequim.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | O rotor é montado no próprio virabrequim. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Estimado | Diâmetro e altura. | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |

Medidas em “Aprofundar”: Diâmetro do rotor, Pacote, de… a… de altura.

### Protetor interno

*Como funciona:* Um protetor interrompe a alimentação quando a temperatura ou a corrente passam do limite dele.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Protetor interno no ponto neutro do motor (ligação estrela). | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 45 |
| Proposto para o desenho | O desenho não decide quando ele atua. | Escolha nossa para o desenho (documento 19) |

### Suporte do motor

*Como funciona:* O suporte fixa o motor ao conjunto.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | O estator é preso a um suporte. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma do suporte. | Escolha nossa para o desenho (documento 19) |

### Válvula de alívio interna

*Como funciona:* A válvula de alívio interna liga o lado de alta ao de baixa quando a diferença de pressão fica excessiva.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Abre com diferencial de 30 bar e fecha em 8 bar (valores só para consulta). | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 47 |
| Inferido de ilustração | Posição no silencioso. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |

### Silencioso 1

*Como funciona:* O silencioso amortece a pulsação e o ruído do gás descarregado.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Quantidade, forma e posição dos silenciosos. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Estimado | Dimensões dos silenciosos. | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |

Medidas em “Aprofundar”: Diâmetro do silencioso.

### Silencioso 2

*Como funciona:* O silencioso amortece a pulsação e o ruído do gás descarregado.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Quantidade, forma e posição dos silenciosos. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Estimado | Dimensões dos silenciosos. | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |

Medidas em “Aprofundar”: Diâmetro do silencioso.

### Coletor

*Como funciona:* O coletor reúne num só tubo o gás dos dois lados.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Inferido de ilustração | Une as saídas dos dois silenciosos. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Proposto para o desenho | Forma do coletor. | Escolha nossa para o desenho (documento 19) |

### Tubo de descarga

*Como funciona:* O tubo de descarga leva o gás em alta pressão até a conexão externa.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Medido no arquivo 3D | Trecho interno de tubo, em laço na parte baixa da carcaça. | Arquivos 3D de envelope do fabricante: forma medida, função deduzida por nós |
| Proposto para o desenho | Ligação do tubo com o coletor. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Altura da descarga.

### Conexões

*Como funciona:* As conexões ligam o compressor às linhas de sucção e descarga e dão acesso para serviço.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Sucção Rotalock 1¾" e descarga Rotalock 1¼". | Desenho dimensional Danfoss 8502012 G |
| Publicado pelo fabricante | Schrader 1/4" e equalização de óleo 3/8". | Desenho dimensional Danfoss 8502012 G |
| Proposto para o desenho | Posição em volta da carcaça da conexão de equalização. | Escolha nossa para o desenho (documento 19) |

Medidas em “Aprofundar”: Altura da sucção, Altura da descarga.

### Terminal elétrico

*Como funciona:* O terminal hermético leva eletricidade para dentro da carcaça sem deixar o refrigerante sair.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Medido no arquivo 3D | Caixa elétrica e terminal de três pinos. | Arquivos 3D de envelope do fabricante: forma medida, função deduzida por nós |
| Proposto para o desenho | Forma simplificada no desenho. | Escolha nossa para o desenho (documento 19) |

### Base e coxins

*Como funciona:* Pés e coxins fixam o compressor e reduzem a vibração passada à base.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Três pés com coxins de borracha. | Desenho dimensional Danfoss 8502012 G |

### Carcaça

*Como funciona:* Num compressor hermético, motor e bomba ficam dentro de uma carcaça soldada.

| Classificação | Afirmação | Fonte |
|---|---|---|
| Publicado pelo fabricante | Altura total de 413 mm e diâmetro de 288 mm. | Desenho dimensional Danfoss 8502012 G |
| Medido no arquivo 3D | Duas calotas estampadas. | Arquivos 3D de envelope do fabricante, medidos por nós |
| Inferido de ilustração | O interior da carcaça fica na pressão de sucção. | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |

Medidas em “Aprofundar”: Altura total, Diâmetro externo.

### Medidas

| Medida | Valor | Classificação | Depende de | Fonte |
|---|---|---|---|---|
| Diâmetro do cilindro | 50,0 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Curso do pistão | 34,58 mm | Calculado | Deslocamento por rotação, Diâmetro do cilindro | Cálculo nosso a partir da cilindrada publicada (Guia de Aplicação AB196386425654pt-BR, p. 16) e do diâmetro proposto |
| Do pino ao topo | 25,0 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Saia abaixo do pino | 17,5 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Folga no ponto morto superior | 0,5 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Biela entre centros | 62,0 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Raio da manivela | 17,29 mm | Calculado | Curso do pistão | Cálculo nosso: metade do curso (documento 19) |
| Nível de óleo no desenho | 63,0 mm | Calculado | Usa o volume publicado de 1,8 L e o fundo medido, e despreza as peças submersas (simplificação nossa). | Arquivos 3D de envelope do fabricante, medidos por nós |
| Deslocamento por rotação | 135,78 cm³ | Publicado pelo fabricante |  | Guia de Aplicação Danfoss AB196386425654pt-BR, p. 16 |
| Placa e cabeçote | 22,0 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Altura dos eixos | 112,0 / 96,0 mm | Proposto para o desenho |  | Escolha nossa para o desenho (documento 19) |
| Ângulo dos cilindros | 0,0 / 90,0 ° | Inferido de ilustração |  | Figuras do Guia de Aplicação, p. 5 a 7, sem cotas (leitura nossa) |
| Raio das molas | 117,5 mm | Medido no arquivo 3D |  | Arquivos 3D de envelope do fabricante: forma medida, função deduzida por nós |
| Posição das molas | 45,0 / 165,0 / -75,0 ° | Medido no arquivo 3D |  | Arquivos 3D de envelope do fabricante: forma medida, função deduzida por nós |
| Diâmetro do estator | 150,0 mm | Estimado |  | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |
| Pacote, de… a… de altura | 195,0 / 290,0 mm | Estimado |  | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |
| Diâmetro do rotor | 70,0 mm | Estimado |  | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |
| Diâmetro do silencioso | 43,0 mm | Estimado |  | Estimativa nossa sobre ilustração do fabricante, sem margem de erro determinada |
| Altura da descarga | 74,0 mm | Publicado pelo fabricante |  | Desenho dimensional Danfoss 8502012 G |
| Altura da sucção | 265,0 mm | Publicado pelo fabricante |  | Desenho dimensional Danfoss 8502012 G |
| Altura total | 413,0 mm | Publicado pelo fabricante |  | Desenho dimensional Danfoss 8502012 G |
| Diâmetro externo | 288,0 mm | Publicado pelo fabricante |  | Desenho dimensional Danfoss 8502012 G |

## 4. Uso da marca (verificar antes de distribuir)

Consultado em 2026-12-25. **Não é parecer jurídico.**

- **Termos do fabricante** ([designcenter.danfoss.com/terms](https://designcenter.danfoss.com/terms), lidos diretamente): permitem ver e baixar para uso pessoal e não comercial; copiar ou distribuir o conteúdo para fim público ou comercial pede autorização escrita; nada ali licencia marca; links para páginas internas também pedem aprovação prévia. A página [danfoss.com/en/terms](https://www.danfoss.com/en/terms/) não pôde ser aberta daqui; um resumo de busca indica o mesmo sobre marcas e conteúdo.
- **Lei 9.279/1996, art. 132, IV** (conhecido por resumo de busca; o texto oficial não pôde ser aberto daqui): o titular não pode impedir a citação da marca em publicação sem conotação comercial e sem prejuízo ao caráter distintivo. “Conotação comercial” não tem definição legal, e um app distribuído ao público pode não se encaixar.
- **O que o app faz por precaução:** cita o nome só como referência técnica, sem logotipo, sem link, sem figura, CAD ou texto copiado, e diz que não há vínculo nem aprovação.
- **Pendente antes de distribuir:** confirmar com um profissional ou pedir autorização à Danfoss; a alternativa é trocar o nome por uma descrição genérica (um texto em `fichaMtz80.ts`, `inspecaoVulkan.ts` e nestes dados).
- **Atenção:** o repositório é público e os documentos já citam o modelo.
