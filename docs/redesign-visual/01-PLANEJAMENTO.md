# Reformulação visual do app Refrigeração: planejamento (etapa 1)

## Contexto

O Júlio quer uma identidade visual nova, original e profissional, criada do zero, sem usar os outros aplicativos dele (nem a Central do PC) como referência. Hoje o app acumulou 11 temas, 5 estilos de barra e duas organizações de navegação. O resultado esperado é uma só identidade, escolhida depois de comparar quatro protótipos interativos.

**Decisões do Júlio (30/12/2026):**
- Quatro **experiências de uso** diferentes, cada uma com navegação, hierarquia, gestos e distribuição próprios. As organizações atuais de 4 e 5 abas não limitam nada. A navegação definitiva só é escolhida depois dos protótipos.
- Todas as funções continuam existindo. Cenários e dados são os mesmos nas quatro.
- Skills ausentes: usar equivalentes, sem instalar nada.
- Fontes gratuitas (OFL): podem ser baixadas e embutidas **só no protótipo**, sem mexer no `package.json`.

**Autorizado pelo Júlio (30/12/2026):** documentar e construir os quatro protótipos, o comparador e o modo "Montar a minha", só em `docs/redesign-visual/`, na branch `claude/sharp-archimedes-8l4u9c`, com commits, push e PR em rascunho.
**Não autorizado:** publicação externa dos protótipos, merge, mudança em `src/`, APK, release.
**Parada obrigatória:** base comum e tarefa 2 das quatro propostas; mostrar as quatro ao Júlio e **esperar a avaliação** antes das demais tarefas.

### Referência-base

`fa596dfc9213638f9556faca3a88d7ba9bfeb53a` (merge do PR 203, 30/12/2026). É o início da branch e a `main` atual no GitHub. A cópia local de `origin/main` está atrasada (`54df6a2`): comparar com ela mostraria 23 arquivos que não são deste projeto. O diff próprio é sempre `git diff fa596df..HEAD`.

### Diretrizes do Júlio para os protótipos

1. **Liberdade criativa máxima** nas quatro.
2. **O conceito não pode esconder funções.** Em todas: busca de todas as funções a um toque de qualquer tela e nenhuma função a mais de três toques. Vale mais que a pureza do conceito.
3. **Prioridades:** excelência gráfica, ergonomia, fluidez, personalização e sofisticação.
4. **Rigor nas grandezas.** SA do evaporador e SA total na sucção são sempre dois valores com nome próprio; "SA" sozinho não aparece. Evaporação usa orvalho; o SR usa bolha. Pressão manométrica com a unidade (psig). Temperatura em °C, diferença em K.
5. **Nada simulado parece medição real.** Marca fixa "Dados simulados" em todas as telas e capturas; "Ilustração" na coluna da D e no sinótico da C. Medido, calculado e ilustrativo têm tratamento visual diferente.
6. **Nada é "normal" sem justificativa.** Cada situação mostra a faixa e a origem dela (ex.: "dentro da faixa do perfil, 0 a 3 K"). Sem faixa, mostra só o valor. Pressões não recebem rótulo sem a referência usada pelo núcleo.
7. **Os 11 temas atuais ficam** até decisão posterior.
8. **Meta de 120 FPS**, separando o que foi medido (onde e como) do que é estimativa.
9. **Economia:** sem releituras, pesquisas repetidas nem skills novas.

## 1. Inventário

### Funções que toda proposta precisa alcançar

| Grupo | Funções |
|---|---|
| Medir | Manifold ao vivo, leituras digitadas, leitura por foto (IA), vacuômetro, alicate, gravações e gráfico, relógio, captura Bluetooth |
| Entender | Resultado, contestar, debate com IA, sintomas, como medir, estática, equalizar |
| Consultar | P×T e régua, ficha do fluido, linha de líquido, VET, faixas, compressores, controladores (parâmetros e diagramas), carga térmica, vinhos, projetos 3D, simulador (Canvas e Vulkan) |
| Registrar | Agenda, atendimentos, equipamentos, ficha, comparação entre visitas |
| App | Fluido, sistema, unidade e altitude; aparência, barra, dados, relatos, ajuda, novidades, atualização, sobre |

### Como está feito hoje

- **Estilos:** 19 arquivos em `src/estilo/`, 4.076 linhas (300 KB). `tokens.css` centraliza cor, letra, espaço e toque, mas há cerca de 570 cores fixas diferentes entre `src/estilo` e `src/ui` (parte é desenho técnico e simulador) e 56 linhas com estilo direto no componente.
- **Temas:** `src/ui/tema.ts` aplica `data-theme`, `data-visual` e `data-hud` no `<html>`. Manifold, New e Central mudam também a estrutura das telas.
- **Navegação:** `src/ui/App.tsx` (710 linhas) guarda estado, histórico do botão Voltar e as duas organizações. Fichas em `fichas.ts`, `barra.ts` e `manifold/telas.ts`.
- **Ícones:** dois conjuntos misturados, `comp/Icone.tsx` (traço 2,2) e `new/glifos.ts` (Lucide, traço 1,9).
- **Desempenho:** o tema Futuro usa `backdrop-filter`; o New e os da Central já evitam desfoque por causa dos 120 Hz.

### O que dá para reaproveitar

| Estrutura | Onde |
|---|---|
| Tokens e troca de tema por atributo | `estilo/tokens.css`, `ui/tema.ts` |
| Geometria de arco, curvas e séries (já testada) | `ui/new/geometria.ts`, `ui/new/series.ts` |
| Componentes de base | `comp/Folha`, `Menu`, `SubAbas`, `Mostrador`, `EtiquetaEstado`, `Expansivel`, `Chave`, `CampoNumero` em `campos.tsx` |
| Lista de funções com busca e apelidos | `ui/manifold/telas.ts` (`GRUPOS_FERRAMENTAS`, `buscarFerramentas`) |
| Contas de tela prontas, sem desenho | `ui/leituras.ts`, `ui/manifold/contas.ts` |
| Medidor da taxa real da tela | `ui/taxaTela.ts` |

**Limite achado:** o núcleo tem saturação P×T, mas não tem entalpia do refrigerante. Nenhuma proposta usa diagrama P-h, que exigiria dado científico novo. A Proposta B usa o plano P×T, com os dados que já existem.

## 2. As quatro propostas

**Regras comuns:** baixa é azul e alta é vermelho, como as mangueiras. Estado sempre com palavra e forma, nunca só cor. Toque mínimo de 48 px, 56 px nas ações de campo. Números alinhados (algarismos tabulares). Sem rosa nem roxo. Botão Voltar do Android em tudo. Todo gesto tem um botão equivalente.

As paletas abaixo já foram conferidas: no mínimo 5:1 contra o fundo em todas as cores listadas, e 12:1 na cor principal de leitura.

### A · Bancada (instrumentação industrial)

- **Ideia:** o celular vira **um único instrumento**. Não há abas nem páginas: gira-se uma chave seletora e o mostrador troca de função.
- **Elemento marcante:** manômetro com a temperatura de saturação impressa por dentro da escala, como nos manifolds analógicos. Trocar o fluido "reimprime" a escala.
- **Navegação:** chave giratória em arco na base, ao alcance do polegar: Pressões, Vácuo, Elétrica, Consulta, Serviço, Ajustes. Deslizar o mostrador troca a escala dentro da função.
- **Gestos:** girar com encaixe e vibração; segurar o mostrador congela a leitura (HOLD); o resultado sai como uma etiqueta impressa.
- **Cores:** claro, esmalte `#F4F7F5`, tinta `#14201C`, verde-máquina `#1F6B57`, latão `#8A6100`, `#0B5FC0`, `#C8201E`. Escuro, preto puro, com lume `#E4F2D6`, `#5CC2A0`, `#E3B23C`, `#5AA9FF`, `#FF6B5E`.
- **Letra:** Saira, com largura variável, no espírito das gravações de painel.

```
┌────────────────────┐
│ R-404A   Câmara  ● │
│   ╭──────╮╭──────╮ │
│   │ 40   ││ 215  │ │
│   │ -13,8││ 34,1 │ │
│   ╰──────╯╰──────╯ │
│SAev 16,8 SAtot 29,8│
│ [HOLD]   [Laudo]   │
│   Vác ╲ Pressões ╱ │
│  ─────( ◉ )─────   │
└────────────────────┘
```

### B · Isoterma (painéis científicos)

- **Ideia:** o **gráfico é a tela**. Tudo o que o app sabe é um ponto, uma curva ou um intervalo que se toca.
- **Elemento marcante:** plano P×T com as curvas de bolha e orvalho do fluido e os dois pontos vivos. O SA do evaporador e o SA total são duas **distâncias horizontais** separadas até a curva de orvalho; o SR é a distância até a curva de bolha. O gráfico avisa que os dois pontos de baixa usam a mesma pressão medida na sucção, sem descontar a perda na linha.
- **Navegação:** gráfico sempre presente e uma folha arrastável com três alturas. Quatro perguntas na base: Agora, Comparar, Consultar, Registrar. A agenda usa o mesmo eixo, com dias no lugar de temperatura.
- **Gestos:** pinça aproxima, arrastar lê qualquer valor da curva, deslizar no eixo do tempo volta na gravação.
- **Cores:** claro, `#FFFFFF`, petróleo `#06222E`, ciano-petróleo `#00708A`, laranja `#A35200`, `#0F5FD0`, `#C92A1B`. Escuro, `#00141C`, `#E3F4F8`, `#2CC4D9`, `#FFC23D`, `#62AEFF`, `#FF7A66`.
- **Letra:** Anek Latin, com STIX Two itálica só nos símbolos físicos (*T*, *p*, Δ*T*), como em publicação científica.

```
┌────────────────────┐
│ p                  │
│ │          ╱╱  ●   │
│ │       ╱╱         │
│ │    ╱╱|←─ SA ─→●  │
│ └──────────────  T │
│ ══════ folha ═════ │
│ SA evap. 16,8 K    │
│ SA total 29,8 K    │
│ Agora Comparar Con…│
└────────────────────┘
```

### C · Supervisório (monitoramento técnico)

- **Ideia:** a **planta é o menu**. Cada função mora no componente a que pertence: compressores e corrente no compressor, VET e faixas na válvula, linha de líquido no tubo, controladores no quadro, carga térmica na câmara.
- **Elemento marcante:** sinótico do sistema em cinza calmo, onde **cor viva só aparece quando algo está fora**. Segue a filosofia de telas industriais de alto desempenho (ISA-101; detalhes da norma a confirmar).
- **Navegação:** quatro níveis, com aproximação contínua: todos os equipamentos, sistema, componente, detalhe. Faixa de alarmes fixa no topo e trilho lateral do lado do polegar, que pode trocar de lado. Lista "Todas as funções" com busca.
- **Gestos:** pinça sobe e desce de nível; tocar no componente abre a ficha dele; deslizar o alarme reconhece.
- **Cores:** claro, `#D3D8DA`, `#15191B`, `#3F4A50`. Escuro, `#0B0E10`, `#DDE2E4`, `#93A0A7`. Vivas só no evento: `#A81410`, `#6B4300` e `#0B4FA8` no claro; `#FF6A5C`, `#FFD02E` e `#6BB0FF` no escuro.
- **Letra:** Archivo, com largura variável para etiquetas densas.

```
┌────────────────────┐
│▲ SA evap. acima    │
│ Clientes › Câmara 1│
│  ┌─ Condensador ─┐ │▌
│  │    34,1 °C    │ │▌
│ ⧖ VET        ⊙ Comp│▌
│  │ -13,8 °C  ▲   │ │▌
│  └─ Evaporador ──┘ │▌
│SA evap ▕▒▒███●▏16,8│
└────────────────────┘
```

### D · Visita (sofisticação premium)

- **Ideia:** o app acompanha o **atendimento**, não uma lista de ferramentas. A tela se recompõe conforme a etapa: Chegar, Medir, Entender, Agir, Registrar. É uma sequência real do serviço, e dá para pular etapas.
- **Elemento marcante:** uma coluna de refrigerante em cobre e vidro, com líquido, bolhas ou vapor conforme a condição medida. É ilustração e será identificada assim.
- **Navegação:** planos em profundidade no lugar de abas, com um botão central que abre busca e todas as funções. Consultas abrem por cima sem perder a visita.
- **Gestos:** deslizar entre etapas com física de mola; o número tocado se expande e vira a própria tela de detalhe; puxar para baixo devolve.
- **Cores:** claro, gelo `#E8F2F5`, `#04212B`, cobre `#9A4A1C`, turquesa `#00706B`, `#0A5CC9`, `#C3261D`. Escuro, preto puro, `#EAF7FA`, cobre `#F0A878`, turquesa `#35D6C4`, `#4FB0FF`, `#FF6F61`.
- **Letra:** Mona Sans, com números largos.

```
┌────────────────────┐
│ Câmara 1           │
│  ╔══╗   SA evap.   │
│  ║░░║   16,8 K     │
│  ║°°║   total 29,8 │
│  ║▓▓║              │
│  ╚══╝   SR  0,1 K  │
│ 40 psig   215 psig │
│ ●──◉──○──○──○      │
│       ( ⌕ )        │
└────────────────────┘
```

### Por que não são o mesmo layout

| | A | B | C | D |
|---|---|---|---|---|
| Organiza por | Função do instrumento | Pergunta sobre o dado | Lugar na planta | Etapa do serviço |
| Navega com | Chave giratória | Gráfico e folha | Níveis e trilho lateral | Planos e botão central |
| Densidade | Média | Alta | Alta | Baixa |
| Rolagem ao medir | Nenhuma | Na folha | Nenhuma | Nenhuma |
| Ponto fraco provável | Funções raras ficam fundas | Curva de aprendizado | Tela estreita para o sinótico | Efeitos pedem mais da bateria |

## 3. Tarefas e telas dos protótipos

A comparação é por **oito tarefas iguais**, porque as telas agora têm estruturas diferentes. O protótipo conta os toques de cada uma.

| # | Tarefa | O que põe à prova |
|---|---|---|
| 1 | Abrir e ver se os instrumentos estão conectados | Primeira impressão |
| 2 | Ler pressões, saturação, SA e SR ao vivo | Leitura no sol, a um braço de distância |
| 3 | Entender o diagnóstico e as hipóteses | Hierarquia de informação densa |
| 4 | Ver a tendência e comparar com a última visita | Gráficos |
| 5 | Consultar a pressão de um fluido numa temperatura | Consulta rápida |
| 6 | Achar um parâmetro de controlador | Função rara, busca |
| 7 | Registrar a visita e ver a agenda | Formulário, lista, teclado |
| 8 | Reagir a sinal perdido e a alerta, e trocar tema ou unidade | Estados ruins e ajustes |

O simulador aparece só como entrada, com imagem parada. O motor não é tocado. As demais funções aparecem no índice de cada proposta, com o caminho até elas.

**Dados demonstrativos**, com cliente fictício porque o repositório é público, e números gerados pelo próprio núcleo:
- **Com defeito (já calculado):** câmara de resfriados, R-404A, nível do mar. Baixa 40 psig, alta 215 psig, sucção 16 °C, líquido 34 °C, saída do evaporador 3 °C, descarga 96 °C, câmara 4 °C, ar do condensador 28 °C. Resulta em evaporação −13,8 °C, condensação 34,1 °C (bolha), SA do evaporador 16,8 K (faixa do perfil 3 a 6 K), SA total na sucção 29,8 K (faixa 8 a 17 K), SR 0,1 K (faixa 0 a 3 K). Primeira hipótese: válvula de expansão travada fechada ou bulbo sem carga.
- **Dentro das faixas:** mesmo sistema, com leituras a ajustar até o núcleo não apontar desvio. A primeira tentativa não deu. A tela diz "dentro das faixas do perfil", nunca só "normal".
- **Sem sinal:** última leitura congelada, com o horário.

## 4. Execução dos protótipos

1. **Registrar a etapa 1** em `docs/redesign-visual/01-PLANEJAMENTO.md` (este conteúdo), com commit, push e PR em rascunho. Essa branch não publica nada.
2. **Base comum** em `docs/redesign-visual/prototipo/`: dados gerados pelo núcleo, relógio de leituras simuladas, contador de toques, e um contrato em que cada proposta entrega sete peças: navegação e layout, instrumento, gráfico, cores, letra, ícones, movimento.
3. **Tarefa 2 das quatro propostas**, clicável, com imagem comparativa enviada na conversa. **Parar aqui e esperar a avaliação.**
4. **Demais tarefas** (depois do retorno do Júlio), claro e escuro, uma proposta por vez, com commit ao fim de cada uma.
5. **Comparador e híbrido:** alternar proposta, tarefa e tema; ver lado a lado; e o modo "Montar a minha", que escolhe cada uma das sete peças e gera um código curto da combinação.
6. **Revisão e entrega:** um HTML único que abre sem internet, enviado como arquivo nesta conversa, sem publicar em lugar nenhum. Resultado em `02-PROTOTIPOS.md`.

Montagem com o `esbuild` e o Preact que já estão no projeto. Nada entra em `package.json`, `src/` ou no build do app.

**Movimento e energia:** animar só `transform` e `opacity`; sem `backdrop-filter`; nada se move entre leituras, exceto a coluna da D, que para com a tela oculta, sem sinal ou com "reduzir movimento". Preto puro no escuro de A e D. Meta de 8,3 ms por quadro (120 FPS). Medida no Chromium daqui não vale como prova no S25 Ultra.

## 5. Skills

| Pedida | Situação | Uso |
|---|---|---|
| frontend-design | Disponível | Direção visual das quatro |
| ui-ux-pro-max | Não instalada nem no catálogo | `design-system`, `accessibility-review`, `design-critique` e `dataviz` |
| webapp-testing | Não instalada nem no catálogo | Chromium e Playwright já presentes |

## 6. Complexidade, riscos e recursos

| Etapa | Complexidade | Recursos |
|---|---|---|
| Protótipos | Alta | Cerca de 1 a 1,5 hora de trabalho meu, uma sessão, sem subagentes. É a etapa que mais gasta cota. |
| Design System do escolhido | Média | Uma sessão curta |
| Aplicar no app | Alta | Várias sessões, por grupo de telas. Estimar depois da escolha. |

| Risco | Como tratar |
|---|---|
| Navegação nova mexe em `App.tsx`, no Voltar do Android e nos links externos | Só depois da escolha, com autorização própria; entra como opção ao lado das atuais até ser aprovada no celular |
| Híbrido com peças que não combinam | Navegação e layout são uma peça só; o comparador avisa quando uma combinação não foi conferida |
| 120 Hz e bateria não podem ser medidos aqui | Medidor de quadros no protótipo; o Júlio confere no S25 Ultra |
| Letra e sinótico apertados em 412 px | Conferir em 412 e 330 px e com letra do sistema em 130% |
| Cores fixas espalhadas atrasam a aplicação | Trocar por tokens, grupo a grupo, sem mudar o simulador |
| Conflito com frentes abertas (`feat/simulador-vulkan`, `bcct/**`, relógio) | Protótipo só em pasta nova; nenhuma dessas frentes é tocada |

**Fica para decidir depois da escolha:** o que fazer com os 11 temas atuais. Até lá, todos ficam como estão.

## 7. Verificação

- **Dados:** os números na tela conferem com a saída de `src/core/diagnostico.ts`, nas quatro propostas.
- **Funcional:** Playwright faz as oito tarefas nas quatro propostas, sem erro no console e com Voltar funcionando.
- **Funções:** o índice de cada proposta é comparado com a lista da seção 1; nenhuma pode faltar.
- **Visual:** capturas em 412 px e 330 px, claro e escuro, revistas uma a uma.
- **Acessibilidade:** contraste mínimo de 4,5:1 no texto, alvos de 48 px, foco visível, "reduzir movimento".
- **Híbrido:** conferir as quatro puras e uma amostra de misturas, dizendo quais.
- **App intacto:** `git diff --stat fa596df..HEAD` só pode mostrar `docs/redesign-visual/`.
- **Não será verificado aqui:** 120 Hz, consumo e leitura no sol. Dependem do teste no aparelho.
