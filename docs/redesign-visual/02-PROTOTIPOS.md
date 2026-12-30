# Protótipos do redesenho visual: situação

Planejamento, inventário e diretrizes do Júlio: [`01-PLANEJAMENTO.md`](01-PLANEJAMENTO.md). Não é preciso reler o `src/` do aplicativo para continuar.

**Situação (30/12/2026), rodada 4:** doze versões da tela de medição, o estudo do aplicativo único com modos e o "Montar a minha". Parecer de arquitetura em [`03-PARECER-ARQUITETURA.md`](03-PARECER-ARQUITETURA.md). O teste no S25 Ultra mostrou sobreposições e cortes; eles foram corrigidos e a avaliação passa a ser pelo APK [`Refrigeração Lab`](04-LAB.md). As outras sete tarefas não começaram, e nada foi implementado no aplicativo. Referência-base: `fa596df`.

| Versão | Como se organiza | Como se navega |
|---|---|---|
| **A1** e **A2** Bancada analógica e digital | Função do instrumento | Chave giratória |
| **B** Isoterma | Pergunta sobre o dado | Gráfico e folha |
| **C1** e **C2** Supervisório clássico e avançado | Lugar na planta plana | Níveis; trilho ou barra |
| **D** Visita | Etapa do serviço | Planos e botão central |
| **E** Central de engenharia | Mesa de painéis densos | Mesas no topo; cada painel amplia; busca sempre na base |
| **F** Espaço adaptativo | O usuário decide | Espaços por atividade; blocos que se arrastam, mudam de tamanho e de formato, e ficam salvos no aparelho |
| **H** Digital Twin, conceito | Distância até o equipamento | Modelo 3D que gira e aproxima; caminho do refrigerante, peça a peça |
| **I1** Minimalismo técnico e **I2** Foco | Uma grandeza por vez | I1: páginas, e a altura da tela é a escala. I2: tela toda, com último minuto ao fundo, as parcelas da conta e "De longe", com o número deitado |
| **J** Futurismo científico | O ciclo numa órbita | Girar a órbita traz cada estado ao foco |

## Decisões do Júlio

- **Rodada 2 (30/12/2026):** manter as quatro identidades iniciais e ampliar as opções.
- **Rodada 3 (30/12/2026):** preservar as seis versões e criar E, F, H, I e J. Não existe proposta G. Corrigir a letra em 130% nas versões existentes.
- **Rodada 4 (30/12/2026):** não descartar nenhuma. Estudar um aplicativo único com sete modos (proposta inicial, não decisão). Refinar E, F, H, I e J; criar o "Montar a minha". Não implementar em produção.
- Todo `src/` citado aqui é o de `docs/redesign-visual/prototipo/`; o do aplicativo fica intacto.

## Abrir

`prototipo/propostas.html` abre direto no navegador, sem internet. Três partes: **Versões**, **App com modos** e **Montar a minha**. No computador, as versões aparecem todas juntas, duas à escolha ou uma; no celular, uma por vez. Em Opções: leitura com desvios, dentro das faixas ou sem sinal; claro ou escuro; tamanho da letra; medidor de quadros; contador de toques. As rodadas 1, 2 e 3 estão inteiras em `prototipo/referencia/`.

Remontar depois de mudar `prototipo/src/`: `node docs/redesign-visual/prototipo/montar.mjs`. Não entra no build do app.

| Arquivo | Conteúdo |
|---|---|
| `src/base.tsx` | Leituras simuladas, contas do núcleo (só importado), estado comum, histórico de 60 s, 37 funções, janelas, ícones |
| `src/a.tsx` a `src/d.tsx`, `src/a2.tsx`, `src/c2.tsx`, `src/pecas.tsx` | As seis versões da rodada 2 |
| `src/e.tsx`, `src/f.tsx`, `src/h.tsx`, `src/i.tsx`, `src/j.tsx` | As cinco da rodada 3 |
| `src/graficos.tsx` | Tendência, plano P×T e escada de temperaturas |
| `src/tela3d.ts` | Desenho 3D da H em WebGL, próprio e sem dependência |
| `src/i2.tsx`, `src/orbita.ts` | Modo Foco; regras do desenho da órbita, testáveis |
| `src/modos.tsx`, `src/minha.tsx`, `src/identidade.ts` | App com modos; híbrido; troca de cores e letra, com as paletas lidas do CSS de cada proposta |
| `src/entrada.tsx`, `src/comum.css` | Comparador, estilos comuns e ajustes de letra ampliada |
| `fontes/` | Dez famílias, com as licenças OFL |

Parâmetros para captura: `?so&parado&p=j&luz=escuro&cen=faixa&zoom=1.3`, `?so&parado&v=modos&modo=cien&uni`, `?so&parado&v=minha&mm=11000111`.

## O que mudou na rodada 4

- **E:** cartões com material, cor por família, área nos gráficos e painel principal com anel das cinco avaliações. O relevo do painel é só desenho.
- **F:** intensidade das cores (Viva, Média, Suave, Neutra), estilo dos blocos (Cheio, Contorno, Tarja, Relevo) e cantos, para tudo ou bloco a bloco. O padrão é o visual original.
- **H:** geometria refeita (pás torcidas, grades, válvulas de serviço, carcaça com solda, distribuidor, bulbo com abraçadeiras, painéis com junta) e sombra projetada, calculada uma vez. Continua ilustrativo e sem ler as medidas.
- **I:** a I1 ganhou só o botão Mínimo / Foco; a I2 é nova.
- **J:** as regras do desenho foram separadas e testadas. **Corrigido:** a fase de cada trecho era fixa; agora é decidida pelas medidas, e sem superaquecimento ou sub-resfriamento maior que zero o trecho aparece como "fase não provada". A tela ganhou escala de cor, escala de espessura e "Como ler".
- **App com modos:** sete modos num só aplicativo, com identidade própria ou única.
- **Montar a minha:** oito peças (instrumento, avaliações, gráfico extra, navegação, cores, letra, ícones e movimento), aviso de compatibilidade, código de oito caracteres e combinações salvas.

## Decisões de rigor

- SA do evaporador e SA total na sucção são sempre dois valores. Evaporação pelo orvalho; sub-resfriamento pela bolha.
- Pressão não recebe rótulo próprio: a avaliação é a do núcleo, por DTD (baixa) e CTOA (alta). A faixa verde da A1 e da A2 é essa mesma faixa convertida em pressão.
- Tocar num número mostra se é medido ou calculado, a conta e a origem da faixa. Toda tela traz "Dados simulados".
- **C2, três desenhos para três coisas:**
  - **Local da medição:** ponto neutro no tubo.
  - **Desvio operacional:** etiqueta âmbar na grandeza calculada, ligada aos pontos que a formam. Não marca a peça.
  - **Hipótese de defeito:** só na lista, sempre "não confirmada", com o que combina, o que contraria e como verificar (textos do núcleo). Na planta, só depois do toque, como contorno tracejado neutro. Falta ou excesso de fluido e não condensáveis não apontam peça.
- Os desenhos da C2 não mudam com a medida. Filtro e visor são típicos e não têm valor; o visor não mostra bolha nem cor de umidade. Só os ventiladores giram, com o aviso "Desenho e animação ilustrativos".
- Os desvios não têm prioridade: não há critério técnico para isso no app.
- **E:** o painel "Desvios" mede quantas larguras da própria faixa cada grandeza passou do limite. Serve para comparar tamanho, não gravidade, e a tela diz isso.
- **H:** é só imagem. O modelo não lê as medidas, não simula e não muda com o estado. "Por dentro" mostra um interior genérico de compressor. Os pontos ficam no local de cada medição; o desvio aparece na etiqueta da grandeza, sem pintar a peça.
- **J:** o ângulo é o lugar no circuito, o raio é a temperatura, a espessura cresce com o logaritmo da pressão absoluta e a textura é a fase. São medidos ou calculados só os oito estados marcados; a ligação entre eles é visual, a condensação vai do orvalho à bolha, e a evaporação é desenhada na temperatura de orvalho. Para fluidos com glide alto isso é uma simplificação. Os setores verdes são as faixas do perfil. Os pontos em movimento são ilustração, com aviso na tela.

## Verificado aqui (Chromium sem tela)

- Números iguais aos do núcleo nas doze versões, com desvios e dentro das faixas; sem sinal com a última leitura identificada.
- Busca com 37 funções, Voltar, 26 fluidos, 4 unidades, gestos próprios e alvos de toque de 44 px ou mais em 412 e 330 px, sem erro.
- A1, A2, B, C1, C2, D e F idênticas às da rodada 3 por comparação de imagem, nos dois temas; na I1 só o botão de alternar mudou.
- App com modos: fluido, unidade, leitura parada, grandeza em foco e posição mantidos nos sete modos; memória estável em 35 trocas.
- Montar a minha: as 315 combinações de instrumento, avaliações e navegação abertas uma a uma, com cores únicas e sem gráfico extra. 7 são bloqueadas pela regra (colunas de fluido com trilho lateral). Das 308 restantes, 268 cabem na tela e 40 pedem rolagem; nenhuma passa da largura. As trocas de cor, letra, ícone e gráfico extra foram conferidas só por amostra.
- F: contraste de 5,7:1 ou mais em todos os blocos, nas 32 misturas de tema, intensidade e estilo.
- J: raio, espessura, pressão por trecho e fases testados por conta.
- Contraste de pelo menos 4,5:1 entre as cores de texto e os fundos planos. Texto sobre degradê, gráfico e 3D foi conferido só pelo olho.
- `npm test` do app: 1.456 testes passaram.

| Linha principal ocupada, **medida** neste Chromium, ms por s | A1 | A2 | B | C1 | C2 | D | E | F | H | I1 | I2 | J |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Lendo, sem toque | 10 | 25 | 7 | 24 | 10 | 154 | 9 | 5 | 90 | 11 | 6 | 93 |

A1, A2, B, C1, C2 e D são da rodada 3, porque não mudaram. D e J se movem sem parar enquanto leem; a 120 quadros por segundo, a **estimativa** é o dobro do valor medido a 60. A H só pinta quando a câmera se move ou a leitura muda, e aqui o 3D é feito por software. Nada disso prova 120 FPS no S25 Ultra.

## Letra do sistema em 130%

- As sobreposições e os cortes achados na rodada 2 foram corrigidos em A1, A2, B, C1, C2 e D.
- O texto comum cresce 30%. Para caber sem cortar, rótulos apertados crescem menos, em geral de 10% a 20%; números já grandes crescem até 10%; e textos dentro dos desenhos, de 3% a 12%.
- Em 130%, na C1, na E e na F parte do conteúdo de baixo pede rolagem. Na B, a folha sobe 68 px e o gráfico cede esse espaço, só com a letra ampliada.
- O comparador simula a letra do sistema; o Refrigeração Lab usa a do Android de verdade.

## Pendências

- 120 FPS, consumo, leitura no sol, vibração e o 3D da H na placa de vídeo real: só no S25 Ultra.
- Conferido de 360 px de largura para cima. O S25 Ultra tem 412 px, ou 384 px com o zoom da tela aumentado (a confirmar no aparelho).
