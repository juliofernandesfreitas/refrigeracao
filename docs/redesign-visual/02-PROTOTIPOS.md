# Protótipos das quatro propostas: situação

Planejamento, inventário e diretrizes do Júlio: [`01-PLANEJAMENTO.md`](01-PLANEJAMENTO.md). Não é preciso reler `src/` para continuar.

**Situação (30/12/2026):** base comum, comparador e tarefa 2 (medição ao vivo) prontos nas quatro. **Parado, à espera da avaliação do Júlio.** Referência-base: `fa596df`.

## Abrir

`prototipo/propostas.html` abre direto no navegador, sem internet. No celular, uma proposta por vez; no computador, as quatro lado a lado. Em Opções: leitura com desvios, dentro das faixas ou sem sinal; claro ou escuro; medidor de quadros; contador de toques.

Remontar depois de mudar `prototipo/src/`: `node docs/redesign-visual/prototipo/montar.mjs`. Não entra no build do app.

| Arquivo | Conteúdo |
|---|---|
| `src/base.tsx` | Leituras simuladas, contas do núcleo (só importado), 37 funções com o lugar de cada uma nas quatro propostas, janelas, ícones |
| `src/a` a `src/d` (`.tsx`, `.css`) | Bancada, Isoterma, Supervisório, Visita |
| `src/entrada.tsx`, `src/comum.css` | Comparador e estilos comuns |
| `fontes/` | Saira, Anek Latin, Archivo, Mona Sans e STIX Two, com as licenças OFL |

Parâmetros do endereço para captura: `?so&parado&p=a&luz=escuro&cen=faixa`.

## Decisões de rigor

- SA do evaporador e SA total na sucção são sempre dois valores. Evaporação pelo orvalho; sub-resfriamento pela bolha.
- Pressão não recebe rótulo próprio: a avaliação é a do núcleo, por DTD (baixa) e CTOA (alta), com valor e faixa. A faixa verde da Bancada é essa mesma faixa convertida em pressão.
- Na Visita, a altura é temperatura: em cada tubo, na pressão daquele lado, abaixo da saturação é líquido e acima é vapor. Bolhas, vidro e cobre são ilustração, com aviso na tela.
- Tocar num número mostra se é medido ou calculado, a conta e a origem da faixa.
- Toda tela traz "Dados simulados". Cliente e equipamentos são fictícios.

## Verificado aqui (Chromium sem tela)

- Os números das quatro conferem com o núcleo nos dois casos.
- Busca com as 37 funções, abrir função, Voltar, gestos principais, 26 fluidos em unidades diferentes, sem erro. Depois desses testes só o CSS mudou, conferido por captura.
- `npm test` do app: 1.456 testes passaram. Nenhum arquivo fora desta pasta mudou.

| Desempenho | Bancada | Isoterma | Supervisório | Visita |
|---|---|---|---|---|
| Linha principal ocupada, **medida** neste Chromium | 8 ms/s | 5 ms/s | 17 ms/s | 135 ms/s |

A Visita anima sem parar enquanto lê (cerca de 2,2 ms por quadro a 60 por segundo). A 120 por segundo, a **estimativa** é o dobro do trabalho por segundo. Nada disso prova 120 FPS no S25 Ultra.

## Não verificado

- 120 FPS, consumo, leitura no sol e vibração: dependem do S25 Ultra.
- Letra do sistema aumentada.
- Em 330 px de largura há ajustes pendentes: na Isoterma, o botão de aproximar cobre uma cota; na Visita e no Supervisório, parte do conteúdo pede rolagem.

## Falta

Tarefas 1 e 3 a 8, e o modo "Montar a minha". "Ver diagnóstico" e as funções da busca mostram só o caminho.
