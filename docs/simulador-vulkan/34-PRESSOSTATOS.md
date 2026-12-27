# 34 — Pressostatos de alta: KP5 e ACB

**Situação (2026-12-27):** só a leitura da documentação e o inventário. Nada modelado, desenhado nem programado. O pedido chegou com a seção 1 (documentação) e parece interrompido; as demais seções aguardam o proprietário.

## 1. Pedido

Dois componentes para o simulador Vulkan, no mesmo padrão dos demais: **Danfoss KP5 060-117191**, pressostato mecânico de alta, e **Danfoss ACB**, compacto, "tipo cebolinha", com o 061F6050 como candidato, "sujeito à confirmação documental".

## 2. KP5 060-117191

**Código confirmado.** A ficha de 2026 informa que o 060-117166 também é vendido na Ásia com o código terminado em 91, ou seja, 060-117191. O código não aparece por extenso nas fichas; a página oficial dele diz que não faz parte do catálogo global.

| Dado | Valor | Origem |
|---|---|---|
| Faixa de regulagem (desarme) | 8 a 32 bar | ficha 2026, p. 3 |
| Diferencial | 1,8 a 6,0 bar, regulável | ficha 2026, p. 3 |
| Rearme | automático, em desarme menos diferencial | ficha 2026, p. 3 e 6 |
| Uma volta do eixo | cerca de 2,3 bar (faixa) e 0,3 bar (diferencial) | ficha 2026, p. 6 |
| Contato | SPDT: 1-2 abre quando a pressão sobe; 1-4 fecha e serve de sinal | guia de instalação |
| Carga | AC1 e AC3 16 A, AC15 10 A, 400 V | ficha 2026, p. 7 |
| Pressão máxima de teste (alta) | 35 bar | ficha 2026, p. 7 |
| Conexão | rosca 1/4 pol., sextavado de 12 mm | ficha e desenho cotado |
| Dimensões | 84 × 44 mm de caixa; 61 e 29 mm no desenho cotado | desenho cotado |

**Funcionamento (ficha, p. 10):** o fole empurra o braço principal contra a mola principal; o eixo de faixa regula essa mola e o eixo do diferencial, a outra. O contato vira de uma vez: o fole só anda quando a pressão chega ao ponto de desarme ou de rearme.

**STEP:** um sólido só, de 45,2 × 97,9 × 83,8 mm. Traz a caixa, a conexão e parte do fole. **Não traz mola, braço, eixos por dentro nem contatos**: o mecanismo será modelado por nós, a partir do corte da ficha, com medidas marcadas como inferidas ou estimadas.

## 3. ACB 061F6050

**Existe e é de alta pressão**, conforme a [página oficial](https://designcenter.danfoss.com/products/climate-solutions-for-cooling/switches/cartridge-pressure-switches/acb---ccb/p/061F6050) e a [ficha do ACB](https://assets.danfoss.com/documents/latest/230458/AI224286438133en-000902.pdf) (2022). Serve como referência.

| Dado | Valor | Origem |
|---|---|---|
| Pressão de atuação superior e inferior | 26,5 e 18 bar, fixas | página do código |
| Contato e rearme | SPST normalmente fechado, automático | página do código |
| Carga | 6 A, 250 V CA | página do código |
| Conexão | 1/4 pol. fêmea, com pino que abre a válvula de serviço | página e ficha |
| Proteção | IP65, com cabos | página do código |
| Pressão máxima de trabalho | 45 bar | página e ficha |
| Dimensões da versão equivalente | diâmetro 23,5 mm, corpo de 33 mm, sextavado de 14 mm, rosca 7/16-20 UNF | ficha, p. 6 |

**Funcionamento (ficha, p. 5):** a pressão empurra o diafragma, que levanta o eixo e a placa de contato; no normalmente fechado, o contato abre. O corte publicado é da versão de rearme manual; a automática não tem o botão.

**Divergências e lacunas**

- Pressão de ruptura: 200 bar na página e 140 bar na ficha.
- Cabo: 1 m na página e 1,5 m na tabela da ficha.
- Que 26,5 bar seja o desarme e 18 bar o rearme decorre do contato normalmente fechado; a página usa "superior" e "inferior".
- Tolerância dos pontos, curso do diafragma e forças: **a confirmar**. Não há STEP do ACB, e a pasta dele na biblioteca está vazia.

## 4. O que o simulador já tem

- Peças `pressostato_alta` e `pressostato_baixa`, desenhadas como caixas "A" e "B". Não há segundo pressostato de alta: KP5 e ACB juntos pedem uma peça nova.
- **Os cenários não têm pressão em bar.** O "condensador sujo" só acende o aviso de alta pressão. Nenhum estado para o compressor por pressostato.
- Sem uma pressão de referência não dá para afirmar que o contato abre em 26,5 bar.

## 5. Decisões do proprietário

1. **Pressão que aciona o contato.** (a) Regulador manual de pressão na própria peça, sem mexer na BCCT: recomendado para começar. (b) Pressão calculada pelo cenário: precisa de regra aprovada e com teste na BCCT.
2. **Onde ficam.** Recomendado: KP5 no lugar da caixa "A" e ACB na linha de descarga, junto ao compressor, como segunda proteção.
3. **Efeito no circuito.** Se o desarme para o compressor no desenho ou só mostra o contato abrindo.

## 6. Regras

Só no Vulkan; o Canvas 2D não muda. Nenhum CAD, figura ou logotipo do fabricante no repositório. Movimento cinemático, cores e tempos ilustrativos. Sem APK, merge ou publicação sem autorização.
