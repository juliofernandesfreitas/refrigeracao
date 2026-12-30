# Protótipos do redesenho visual: situação

Planejamento, inventário e diretrizes do Júlio: [`01-PLANEJAMENTO.md`](01-PLANEJAMENTO.md). Não é preciso reler o `src/` do aplicativo para continuar.

**Situação (30/12/2026), rodada 2:** seis versões da tela de medição, no claro e no escuro. **Parado, à espera da avaliação do Júlio.** As outras sete tarefas e o modo "Montar a minha" não começaram. Referência-base: `fa596df`.

| Versão | Rodada 2 |
|---|---|
| **A1** Bancada analógica | Preservada. Ganhou o botão Analógico / Digital |
| **A2** Bancada digital | Nova: fitas verticais móveis, escala que se ajusta, tendência de 10 s e réguas segmentadas |
| **B** Isoterma refinada | Só acabamento. Geometria igual à da rodada 1, conferida por teste |
| **C1** Supervisório clássico | Preservado. Ganhou o botão Clássico / Avançado |
| **C2** Supervisório avançado | Novo: componentes e tubulação desenhados em detalhe, planta na largura toda |
| **D** Visita | Preservada, sem diferença |

## Decisão do Júlio (30/12/2026)

Manter as quatro identidades e ampliar as opções, sem substituir as versões da rodada 1. Todo `src/` citado aqui é o de `docs/redesign-visual/prototipo/`; o do aplicativo fica intacto.

## Abrir

`prototipo/propostas.html` abre direto no navegador, sem internet. No computador: as seis juntas, duas à escolha ou uma. No celular: uma por vez. Em Opções: leitura com desvios, dentro das faixas ou sem sinal; claro ou escuro; medidor de quadros; contador de toques. A rodada 1 está inteira em `prototipo/referencia/`.

Remontar depois de mudar `prototipo/src/`: `node docs/redesign-visual/prototipo/montar.mjs`. Não entra no build do app.

| Arquivo | Conteúdo |
|---|---|
| `src/base.tsx` | Leituras simuladas, contas do núcleo (só importado), estado comum, histórico de 60 s, 37 funções, janelas, ícones |
| `src/a.tsx`, `src/a2.tsx` | Bancada: casca e A1; painel da A2 |
| `src/b.tsx` | Isoterma |
| `src/c.tsx`, `src/c2.tsx`, `src/pecas.tsx` | C1; C2; desenhos dos componentes, separados para uso futuro |
| `src/d.tsx` | Visita |
| `src/entrada.tsx`, `src/comum.css` | Comparador e estilos comuns |
| `fontes/` | Saira, Anek Latin, Archivo, Mona Sans e STIX Two, com as licenças OFL |

Parâmetros para captura: `?so&parado&p=c2&luz=escuro&cen=faixa`.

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

## Verificado aqui (Chromium sem tela)

- Números iguais aos do núcleo nas seis versões, nos casos com desvios e dentro das faixas; sem sinal com a última leitura identificada.
- Busca com 37 funções, Voltar, 26 fluidos, 4 unidades, alvos de toque de 44 px ou mais, sem erro.
- Trocar A1/A2 e C1/C2 mantém fluido, unidade e leitura parada.
- A1 e C1 comparadas por imagem com a rodada 1: só o botão de alternar mudou. D idêntica.
- Contraste de pelo menos 4,5:1 entre as cores de texto e os fundos planos de cada tema. Texto sobre degradê e desenho foi conferido só pelo olho.
- `npm test` do app: 1.456 testes passaram.

| Desempenho | A1 | A2 | B | C1 | C2 | D |
|---|---|---|---|---|---|---|
| Linha principal ocupada, **medida** neste Chromium, ms por s | 9 | 19 | 7 | 17 | 8 | 133 |

Na C2, os ventiladores giram fora da linha principal, e esse custo não aparece na tabela. Na D, a **estimativa** a 120 quadros por segundo é o dobro do valor medido a 60. Nada disso prova 120 FPS no S25 Ultra.

## Pendências

- 120 FPS, consumo, leitura no sol e vibração: só no S25 Ultra.
- **Letra do sistema em 130%:** na D, os textos ao lado da coluna se sobrepõem; na A1, na B e na C2, parte do conteúdo de baixo pede rolagem ou fica cortada. A corrigir na versão escolhida.
- **Largura de 330 px:** na B, o seletor cobre parte de uma etiqueta; na C1, o botão de alternar fica apertado. O S25 Ultra tem 412 px.
