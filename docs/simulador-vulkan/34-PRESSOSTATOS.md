# 34 — Pressostatos de alta: KP5 e ACB

**Situação (2026-12-27):** os dois estão no motor Vulkan (§8) e **publicados no APK 0.1.203**, por ordem do proprietário ("Levar ao simulador"; "Publicar o 0.1.203"). Sem teste em aparelho. O pedido chegou com a seção 1 (documentação) e parece interrompido; as demais seções aguardam o proprietário.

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

1. **Pressão que aciona o contato: decidido, regulador de pressão** ("Regulador de pressão", 2026-12-27), sem mexer na BCCT. A pressão calculada pelo cenário ficou de fora; exigiria regra aprovada e com teste.
2. **Onde ficam: decidido.** KP5 no lugar da caixa "A" e ACB na linha de descarga, perto do compressor.
3. **Efeito no circuito: decidido.** O desarme para o compressor no desenho.

As duas últimas vêm da resposta "Levar ao simulador" (2026-12-27) à proposta com esses pontos, só na branch.

## 6. Regras

Só no Vulkan; o Canvas 2D não muda. Nenhum CAD, figura ou logotipo do fabricante no repositório. Movimento cinemático, cores e tempos ilustrativos. Sem APK, merge ou publicação sem autorização.

## 7. Prévia

Código em `modelagem/pressostatos/`: `pecas.py` (sólidos próprios, com a origem de cada medida), `gerar.py` (verificação e malhas) e `previa/`. As imagens usam `modelagem/vasos/render.py` e não são versionadas.

**O que mostra:** um regulador de 0 a 35 bar aciona os dois. No KP5, o fole empurra o estribo, o braço gira e o contato passa de 1-2 para 1-4; desarme e diferencial são reguláveis e mexem nas molas. No ACB, o diafragma inverte a curva, o eixo levanta a lâmina e o contato abre. Um esquema mostra os dois em série com a bobina do contator.

**Regra dos contatos:** abre em `pressão ≥ desarme`, fecha em `pressão ≤ rearme` e, entre os dois, fica como estava. No KP5, rearme = desarme − diferencial.

**Origem do que aparece**

| Item | Origem |
|---|---|
| Faixas, pontos de atuação, terminais, sentido do contato | Publicado |
| Caixa, conexão e eixos do KP5 | Publicado ou medido no STEP |
| Fole, molas, braço, blocos, diafragma, eixo e lâmina | Inferido dos cortes publicados |
| Cursos (1,2 mm no KP5; diafragma de 0,9 mm para cada lado no ACB), forma do gatilho, tempo do estalo, faísca | Proposto ou ilustrativo; os cursos estão ampliados |
| KP5 em 24 bar com diferencial de 4 bar | Exemplo; não é recomendação de regulagem |

**Limitações:** não calcula força de mola, de fole nem de diafragma. O regulador manda na pressão: ela não cai sozinha quando o compressor para. As tolerâncias dos pontos não são simuladas.

## 8. No simulador

**Onde aparece:** só no Vulkan e só em "Fora de escala". Nas opções em escala continua a caixa "A", porque o proprietário pediu para deixá-las quietas e falta espaço ali. O pressostato de baixa segue como caixa "B". O Canvas 2D e a BCCT não mudaram.

**O que faz**

- De longe, a vista externa; ao aproximar, o corte com as peças móveis da §7. Na tampa do KP5, os ponteiros seguem a regulagem.
- Tocar num deles abre o cartão com o regulador de pressão (0 a 35 bar, começa em 14) e o estado do contato; no KP5, também o desarme e o diferencial. O regulador está também em Ajustes, e "Voltar ao padrão" o restaura.
- Qualquer um aberto para o compressor, o fluido e o ventilador do condensador. O da evaporadora continua.
- Um aviso no alto diz quem abriu; o toque nele baixa a pressão até religar.

**Proposto por nós, a confirmar pelo proprietário:** o ventilador da evaporadora continuar e o do condensador parar junto com o compressor.

**Partes do código**

| Parte | Arquivo |
|---|---|
| Imagens (2400 × 2144, 230 kB; cerca de 27 MB na placa de vídeo) | `modelagem/pressostatos/motor.py` → `camara-fria-pressostatos.webp` e `native/shaders/pressostatos_atlas.glsl` |
| Desenho e movimento | `native/shaders/pressostatos.glsl`, família 7 de `scene.frag` (32 kB) |
| Estalo e parada | `Engine::setPressure`, `Mechanism::setRunning` |
| Regra dos contatos, com memória | `RegulagemPressao.kt` (testada em `RegulagemPressaoTest.kt`) |
| Regulador e aviso | `ReguladorView.kt`, `ControlesEscala.kt` |
| Limites, exemplo de regulagem e textos | `src/ui/simulador/native/pressostatos.ts` |
| Lugar no desenho | `pressostatosDe` em `arranjoVulkan.ts` |

**Limitações:** as da §7 valem aqui. A cor e as etapas do refrigerante são do cenário e não mudam com o regulador; parado, o fluido congela, sem equalizar as pressões.

**Verificado:** testes de TypeScript, Kotlin e do motor (contagens no [`08`](./08-HISTORICO-ALTERACOES.md)); imagens do motor com os contatos fechados e abertos; as montagens com e sem peças opcionais, sem sobreposição.

**Não verificado:** nada no S25 Ultra. As telas nativas (regulador, aviso, ajustes) compilam, mas não foram vistas em funcionamento.
