# 05 · Integração dos quatro modos no aplicativo

Estado em 2027-01-01: publicado na 0.1.219, com autorização do Júlio (PR 209, merge `66f88d2`, [Release apk-219](https://github.com/juliofernandesfreitas/refrigeracao/releases/tag/apk-219)). **Toda nova publicação depende de nova autorização expressa.**

## O que entrou

O tema **Modos** é a 12ª opção em Ajustes › Aparência.  Desde a 0.1.214, cada modo tem o próprio botão na lista, no grupo "Modos de medir" (`EscolhaTema.tsx`); por dentro continua sendo um tema só. Os 11 temas anteriores continuam iguais.

| Modo | Versões | Arquivos |
|---|---|---|
| Instrumentação | A1 Analógico, A2 Digital | `src/ui/modos/a.tsx`, `a2.tsx` |
| Supervisório | C2 Avançado (padrão), C1 Clássico | `c2.tsx`, `c.tsx`, `pecas.tsx` |
| Atendimento | D | `d.tsx` |
| Engenharia | E | `e.tsx`, `graficos.tsx` |

- **Identidade:** unificada ou de cada modo, no menu dos modos e em Ajustes › Aparência. Animação econômica ou contínua, nos mesmos lugares.
- **Só a tela inicial é nova.** Medir, Ferramentas, Serviços e Ajustes são as telas de sempre, com a cor do modo.

## Como funciona

- `TelaModos.tsx` junta o que o app já tem: leituras, manifold ao vivo, gravação, pausa e resultado. **Não há conexão, gravação, armazenamento de leitura nem conta nova.** `sessao.ts` só organiza os números que vêm de `src/core`.
- `funcoes.ts` liga as 39 funções às telas existentes. `tests/modos-funcoes.test.ts` falha se uma ferramenta ou ficha do app ficar sem caminho.
- Os módulos ficam em Shadow DOM, com estilos em `src/estilo/modos`. Não afetam os outros temas. As cores das telas comuns estão em `src/estilo/modos.css`.
- Cada modo é um arquivo carregado quando aparece; os outros são buscados com o app parado. Tudo entra no cache e abre sem internet.
- Escolhas em `refrigeracao.modos.v1`, que entra no backup pelo prefixo.
- Leitura ausente aparece como traço, e o aviso diz se o número é ao vivo, digitado, parado, sem sinal ou de teste.

## Verificado (Chromium, com os instrumentos de teste do próprio app)

| O quê | Resultado | Como repetir |
|---|---|---|
| Testes do projeto | 1.477 aprovados | `npm test` |
| Navegação, Voltar, leitura, pausa, gravação, persistência | 133 verificações, 0 falhas | `node tools/modos/navegacao.cjs` |
| Layout: seis versões, duas identidades, claro e escuro, três letras, em pé e deitado | 864 telas, 0 defeitos | `node tools/modos/conferir.cjs` |
| Os 11 temas, antes e depois | 194 telas sem mudança | `node tools/modos/temas.cjs <antes> <agora>` |
| Sem internet | os quatro abrem | `node tools/modos/semrede.cjs` |

Na comparação dos temas, quatro telas do Futuro e uma do Clean saíram diferentes na primeira passada. A versão antiga do Futuro difere **dela mesma** nesse ponto (até 3 níveis de cor em 255), e o Clean foi idêntico em três repetições: é variação de rasterização do navegador.

## Desempenho

Medido no Chromium do servidor, **não no celular**. Sem freio da CPU, a maior tarefa por leitura foi de 2,0 ms na A1, 3,6 na A2, 4,0 na C2 e 7,6 na D; ao abrir um detalhe, 6,1, 6,2, 6,5 e 12,3 ms. A 120 Hz, cada quadro tem 8,3 ms.

- A1 e A2: riscos, números e faixa só são refeitos quando mudam fluido, unidade, altitude ou alvo, e não a cada leitura.
- C2: tubos, máquinas e parede são montados uma vez; abrir janela não refaz a planta.
- A janela de detalhe não provoca recálculo do que está atrás dela.
- D: o canvas é desenhado por software neste navegador, o que domina a medida. No S25 Ultra, no Lab 0.4, a D perdeu 1 a 2 quadros na leitura e 3 a 6 nos gestos.

## APK de homologação

`0.1.211`, montado localmente do commit `5a113bb`, com a mesma chave do aplicativo e o identificador de teste (`app.refrigeracao.campo.teste`, nome Refri Teste). Instala ao lado do oficial, com dados próprios. Os testes de navegação passaram também sobre o conteúdo extraído do APK.

- Neste servidor foi preciso usar idioma UTF-8 (um teste nativo grava arquivo com acento) e o espelho do Maven Central no Google, por limite de acessos. O projeto não mudou por isso.

## Não verificado

- Bluetooth com instrumentos de verdade, 120 FPS, consumo, temperatura e leitura ao sol: só no celular.
- Instalação por cima de uma versão anterior e atualização a partir da `main`: o APK de homologação não se atualiza sozinho, de propósito.

## Ficou para depois

- As outras propostas (B, F, H, I1, I2 e J) e **Montar a minha** continuam em `prototipo/` e entram no Lab ampliado.
- A ampliação do Refrigeração Lab com o aplicativo real foi feita no Lab 0.5 (`04-LAB.md`).
- Problemas de lentidão, toque e leitura relatados nos temas atuais.
- Aplicativo separado para o Galaxy S24 FE, descrito abaixo.

## Decisão: versão separada para aparelho mais simples (31/12/2026)

O Júlio decidiu que as correções para o **Galaxy S24 FE**, de hardware inferior ao do S25 Ultra, irão para um **aplicativo oficial separado**, sem mudar o que ele usa.

- Os resultados do Lab devem ser separados por aparelho. O Lab 0.6 serve aos dois; o modelo já sai no relatório.
- Correção que só o S24 FE precisa vai para a versão separada. Correção que serve aos dois pode ir para o aplicativo atual, com autorização.
- Leituras, contas e motores científicos são os mesmos nas duas versões: só muda o que pesa na tela.
- Ainda não criado. Falta definir nome, identificador, distribuição e atualização automática, depois dos testes no S24 FE.

## 0.1.219: visual próprio no aplicativo inteiro (31/12/2026)

Pedido do Júlio: **quem escolhe o tema novo não quer ver o antigo.** Até a 0.1.218, só a tela inicial de cada modo era nova. Agora todas as telas têm o desenho do modo. **Publicado em 01/01/2027, com autorização do Júlio.**

**O que mudou**

- **Moldura própria** (`src/ui/modos/TelaModos.tsx`, `src/estilo/modos/casca.css`): barra, cabeçalho e navegação de cada versão ficam em todas as telas (disco, barra da planta, trilho lateral, etapas da visita, abas com busca).
- **Desenho próprio** (`src/ui/modos/telas/`): Ajustes, Medir, Vácuo, Ferramentas, Histórico, Resultado e visor do alicate. As demais telas usam as peças de cada versão (`telas.css`, `proprias.css`): listas, cartões, formulários, janelas, avisos, abas e confirmações.
- **Lógica única:** as contas, o estado, o Bluetooth e o armazenamento são os de antes. Os ganchos `useAjustes`, `useMedir` e `useVacuo` servem ao Manifold e aos modos.
- **Celular deitado:** o alto rola com a página e a navegação fica mais baixa.
- **Engenharia:** cartões Desvios e Tabela completa corrigidos na tela inicial.

**Verificado no Chromium, com os instrumentos de teste do app**

| O quê | Resultado | Comando |
|---|---|---|
| Nenhuma peça do tema antigo, texto cortado, botão menor que 48 dp ou contraste fraco | 414 telas (unificada, claro) e 276 (própria, escuro), sobre o conteúdo do APK. Também com letra 1,3 e deitado | `node tools/modos/todas.cjs` |
| Diferença para o Manifold, pela imagem | 402 telas: mudança mediana de 84% do quadro, a menor de 47% | `node tools/modos/comparar.cjs` |
| Nada do Manifold se perdeu | botões, campos e opções comparados pelo nome, sem falta | idem |
| Navegação e as 40 funções | 139 verificações, 0 falhas | `node tools/modos/navegacao.cjs` |
| Telas iniciais | 864, 0 com defeito | `node tools/modos/conferir.cjs` |
| Os 11 temas, contra a `main` e a 0.1.218 publicada | 194 telas por rodada: de 190 a 192 idênticas. As demais mudam de uma rodada para outra, com 1 a 3 níveis de cor em 255: variação do navegador | `node tools/modos/temas.cjs` |
| Sem internet | os quatro abrem | `node tools/modos/semrede.cjs` |
| Troca da 0.1.218 pela nova | 11 temas, leituras e gravação preservados | navegador, com o conteúdo dos dois APKs |
| Fluidez de Medir, Gráfico e Ajustes, a 60 Hz e com a CPU freada 4 vezes | nenhum quadro acima de 25 ms | medição avulsa |

**Limites conhecidos**

- As telas novas dão mais trabalho que as do Manifold: em Medir, de 51 a 112 ms por segundo, contra 35. A mais pesada é a A1.
- Na inicial da A1, "psig", "evapora" e "condensa" ficam dentro do mostrador com letra de cerca de 10,5 px.

**Não verificado:** Bluetooth com o manifold de verdade, 120 FPS, consumo e leitura ao sol. Só no celular.

**Próximo passo:** o Júlio avalia a 0.1.219 no celular. O APK publicado foi conferido: mesma assinatura da 0.1.218, código 219 e conteúdo igual ao da atualização automática.
