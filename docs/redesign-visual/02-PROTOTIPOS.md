# Protótipos do redesenho visual: situação

Planejamento, inventário e diretrizes do Júlio: [`01-PLANEJAMENTO.md`](01-PLANEJAMENTO.md). Não é preciso reler o `src/` do aplicativo para continuar.

**Situação (30/12/2026), rodada 3:** onze versões da tela de medição, no claro e no escuro, com letra do sistema em 100%, 115% e 130%. **Parado, à espera da avaliação do Júlio.** As outras sete tarefas e o modo "Montar a minha" não começaram. Referência-base: `fa596df`.

| Versão | Como se organiza | Como se navega |
|---|---|---|
| **A1** e **A2** Bancada analógica e digital | Função do instrumento | Chave giratória |
| **B** Isoterma | Pergunta sobre o dado | Gráfico e folha |
| **C1** e **C2** Supervisório clássico e avançado | Lugar na planta plana | Níveis; trilho ou barra |
| **D** Visita | Etapa do serviço | Planos e botão central |
| **E** Central de engenharia | Mesa de painéis densos | Mesas no topo; cada painel amplia; busca sempre na base |
| **F** Espaço adaptativo | O usuário decide | Espaços por atividade; blocos que se arrastam, mudam de tamanho e de formato, e ficam salvos no aparelho |
| **H** Digital Twin, conceito | Distância até o equipamento | Modelo 3D que gira e aproxima; caminho do refrigerante, peça a peça |
| **I** Minimalismo técnico | Uma grandeza por vez | Rolagem por páginas; a altura da tela é a escala; toque revela conta, histórico e referência |
| **J** Futurismo científico | O ciclo numa órbita | Girar a órbita traz cada estado ao foco |

## Decisões do Júlio

- **Rodada 2 (30/12/2026):** manter as quatro identidades iniciais e ampliar as opções.
- **Rodada 3 (30/12/2026):** preservar as seis versões e criar E, F, H, I e J. Não existe proposta G. Corrigir a letra em 130% nas versões existentes.
- Todo `src/` citado aqui é o de `docs/redesign-visual/prototipo/`; o do aplicativo fica intacto.

## Abrir

`prototipo/propostas.html` abre direto no navegador, sem internet. No computador: as onze juntas, duas à escolha ou uma. No celular: uma por vez. Em Opções: leitura com desvios, dentro das faixas ou sem sinal; claro ou escuro; tamanho da letra; medidor de quadros; contador de toques. As rodadas 1 e 2 estão inteiras em `prototipo/referencia/`.

Remontar depois de mudar `prototipo/src/`: `node docs/redesign-visual/prototipo/montar.mjs`. Não entra no build do app.

| Arquivo | Conteúdo |
|---|---|
| `src/base.tsx` | Leituras simuladas, contas do núcleo (só importado), estado comum, histórico de 60 s, 37 funções, janelas, ícones |
| `src/a.tsx` a `src/d.tsx`, `src/a2.tsx`, `src/c2.tsx`, `src/pecas.tsx` | As seis versões da rodada 2 |
| `src/e.tsx`, `src/f.tsx`, `src/h.tsx`, `src/i.tsx`, `src/j.tsx` | As cinco da rodada 3 |
| `src/graficos.tsx` | Tendência, plano P×T e escada de temperaturas |
| `src/tela3d.ts` | Desenho 3D da H em WebGL, próprio e sem dependência |
| `src/entrada.tsx`, `src/comum.css` | Comparador, estilos comuns e ajustes de letra ampliada |
| `fontes/` | Dez famílias, com as licenças OFL |

Parâmetros para captura: `?so&parado&p=j&luz=escuro&cen=faixa&zoom=1.3`.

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
- **J:** o ângulo é o lugar no circuito, o raio é a temperatura, a espessura cresce com o logaritmo da pressão absoluta e a textura é a fase. São medidos ou calculados só os oito estados marcados; a ligação entre eles é visual, e a mudança de fase é desenhada em temperatura constante, com a evaporação no orvalho. Para fluidos com glide alto isso é uma simplificação. Os setores verdes são as faixas do perfil. Os pontos em movimento são ilustração, com aviso na tela.

## Verificado aqui (Chromium sem tela)

- Números iguais aos do núcleo nas onze versões, com desvios e dentro das faixas; sem sinal com a última leitura identificada.
- Busca com 37 funções, Voltar, 26 fluidos, 4 unidades e alvos de toque de 44 px ou mais em 412 e 330 px, sem erro.
- F: arrastar, redimensionar, adicionar, salvar um espaço e reencontrá-lo depois de recarregar. H: girar e trocar de nível. J: girar a órbita. I: ir de uma grandeza a outra.
- As seis versões da rodada 2, com letra em 100%, estão idênticas por comparação de imagem, no claro e no escuro.
- Contraste de pelo menos 4,5:1 entre as cores de texto e os fundos planos, nos dois temas. Texto sobre degradê, gráfico e 3D foi conferido só pelo olho.
- `npm test` do app: 1.456 testes passaram.

| Linha principal ocupada, **medida** neste Chromium, ms por s | A1 | A2 | B | C1 | C2 | D | E | F | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Lendo, sem toque | 10 | 25 | 7 | 24 | 10 | 154 | 7 | 7 | 24 | 9 | 84 |

D e J se movem sem parar enquanto leem. A 120 quadros por segundo, a **estimativa** é o dobro do valor medido a 60. A H só pinta quando a câmera se move ou a leitura muda; o custo dela girando não foi medido, porque aqui não há placa de vídeo. Nada disso prova 120 FPS no S25 Ultra.

## Letra do sistema em 130%

- As sobreposições e os cortes achados na rodada 2 foram corrigidos em A1, A2, B, C1, C2 e D.
- O texto comum cresce 30%. Para caber sem cortar, rótulos apertados crescem menos, em geral de 10% a 20%; números já grandes crescem até 10%; e textos dentro dos desenhos, de 3% a 12%.
- Em 130%, na C1, na E e na F parte do conteúdo de baixo pede rolagem. Na B, a folha sobe 68 px e o gráfico cede esse espaço, só com a letra ampliada.
- O comparador simula a letra do sistema. Falta conferir com o ajuste real do Android, e o app precisará limitar o crescimento dos números grandes do mesmo jeito.

## Pendências

- 120 FPS, consumo, leitura no sol, vibração e o 3D da H na placa de vídeo real: só no S25 Ultra.
- Em 330 px de largura há apertos conhecidos: na B, o seletor cobre parte de uma etiqueta; na C1, o botão de alternar fica justo. O S25 Ultra tem 412 px.
