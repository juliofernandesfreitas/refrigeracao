# Refrigeração Lab

APK de teste, separado do aplicativo oficial, para avaliar as 12 versões, o app com modos e o "Montar a minha" no Galaxy S25 Ultra. Fases 1 e 2 autorizadas pelo Júlio em 30/12/2026; fase 3 e APK 0.2, no mesmo dia; correções e APK 0.3, também em 30/12/2026; app de quatro modos e APK 0.4 em 31/12/2026. **Bluetooth real, mudança no aplicativo, publicação e mesclagem não estão autorizados.**

## Situação

| Fase | Estado |
|---|---|
| 1. Correção dos layouts | Pronta; defeitos achados no aparelho corrigidos na 0.2 |
| 2. Lab, painel de métricas e exportação | **Funcionou no S25 Ultra** (Lab 0.1) |
| 3. Testes de desempenho | Rodaram no S25 Ultra com os Labs 0.2 e 0.3 |
| 4. App com quatro modos | APK 0.4 montado; **falta a avaliação no S25 Ultra** |
| 4. Bluetooth real | Não autorizado |

## O que o S25 Ultra respondeu (Lab 0.1, Android 17, WebView 159)

- **Tela útil:** 360 × 780, densidade 4, 32 px em cima e 15 embaixo, letra em 115%. O zoom da tela está aumentado.
- **Responde:** quadros da janela, GPU por quadro, instante de apresentação, engasgos do sistema, vsync, corrente (µA, nova a cada 0,3 s), tensão, carga, temperatura da bateria, estado e folga térmica, CPU e memória do processo do Lab, rastro do sistema.
- **Não oferece:** folga de CPU e GPU, energia por componente, energia restante, dados do processo isolado da página.
- **Navegação:** Voltar, giro, saída e volta, tela dividida e mudança de letra, sem reiniciar.
- **Leitura dos números:** o tempo de quadro da janela (mediana de 10,6 ms) não é atraso, porque o Android prepara quadros em paralelo; o prazo informado foi de 25 ms. O tempo de GPU não é uso da GPU. Dois testes de 8 s da versão D não provam 120 FPS.

## Fase 3: método

- **Relógio único:** tudo no relógio monotônico do Android. O da página é alinhado no começo e no fim de cada trecho; a incerteza fica registrada e, acima de 1 ms, as amostras da página saem como parcialmente medidas.
- **Mesmo intervalo:** todas as fontes ligam antes e desligam depois do trecho; as contas só usam o que está dentro. A leitura completa de memória pesa e por isso é feita logo depois, com nome próprio.
- **Bruto preservado:** uma linha por amostra, com ensaio, sessão, trecho, fonte, instante em ns, valor, unidade e confiabilidade. O dicionário das fontes vai no JSON. `testes/recalcular.mjs` refaz o resumo a partir do bruto.
- **Evidência:** o teste "Conferir a evidência" desenha um código em ritmos conhecidos e verifica se os quadros apresentados acompanham o conteúdo da página. Enquanto não confirmar, a medida se chama "Janela na tela".
- **Três medidas separadas:** JavaScript, janela e apresentação nunca se substituem.
- **Cobertura:** CPU, GPU e memória são parcialmente medidas. O teste de carga conhecida diz o que cada medidor percebeu; perceber não prova cobertura completa.
- **Quadro perdido:** buraco de até 100 ms depois de pelo menos três quadros no ritmo da tela. É critério do Lab, não do Android; os engasgos do sistema aparecem à parte.
- **Três repetições são preliminares:** o Lab mostra as faixas e nunca aponta vencedora. Com três repetições, cerca de 1 em cada 10 comparações separa as faixas só por acaso.
- **Condições:** brilho fixo só no Lab; não mede no carregador, em economia de energia, em tela dividida, quente (nível 2 ou mais) ou com bateria abaixo de 20%.
- **Interromper e continuar:** toque ou Voltar pausa. Cada trecho é gravado na hora e a ordem sorteada é mantida.

### Usar

Testes de desempenho › **Conferir a evidência**, depois **Interferência** e **Rápido**. Só depois o Completo.

## Fase 1: o que estava errado e o que mudou

As versões tinham sido conferidas só em 412 × 848 px. No aparelho, as barras do navegador deixam menos altura e a letra do Android aumentava sem as versões saberem.

- Cada versão tem uma **altura mínima**: abaixo dela, a tela rola inteira em vez de espremer. As listas internas mantêm a própria rolagem.
- A **letra do Android** (até 130%) chega às versões, que se reorganizam. Acima de 130%, aparecem em 130% e o Lab avisa.
- **Áreas seguras** da câmera e da barra de gestos respeitadas; **deitado** funciona com a coluna centralizada e rolagem.
- **B:** as etiquetas do gráfico reservam lugar e nenhum texto entra por cima. **H:** as etiquetas encolhem juntas se forem se tocar.
- As janelas de detalhe abrem sempre na parte visível, mesmo com a tela rolada.

O ajuste está em [`tamanho.css`](prototipo/src/tamanho.css) e em `Rola`, em [`base.tsx`](prototipo/src/base.tsx).

## O que o Lab faz

- **Avaliar em tela cheia:** alça na borda direita abre tema, letra, leitura simulada, nota, problemas e foto.
- **Conferir layout:** percorre as telas e aponta texto sobreposto, texto cortado e alvo de toque menor que 48 dp, ou 56 dp nas ações de campo.
- **Navegação do Android:** percebe Voltar, giro, saída e volta, tela dividida e mudança de letra.
- **Painel de métricas:** testa por 8 segundos o que o aparelho responde. Não mede o desempenho das versões.
- **Relatórios:** JSON (`refrigeracao-lab/1`) e texto, em Downloads › Refrigeração Lab. Funciona sem computador e sem permissão.

## Regras das métricas

- Etiquetas: medida, parcialmente medida, calculada, estimada e indisponível. O catálogo e a regra estão em [`metricas.ts`](lab/web/metricas.ts); a parte Android só devolve o valor bruto.
- Valor ausente nunca vira zero: sai como indisponível, com o motivo.
- **A cadência do JavaScript não prova quadro na tela.** O painel mostra três evidências: a página pediu, o Android desenhou e o quadro foi apresentado (`SurfaceControl.TransactionStats`, Android 15). Sem a terceira, o resultado é parcialmente medido.
- No Android 16, o painel também testa a classificação de engasgos do próprio sistema (`registerOnJankDataListener`).
- Potência só é calculada se a corrente vier claramente em µA.

## Separação do aplicativo oficial

Pacote `app.refrigeracao.lab`, projeto próprio em [`lab/android`](lab/android), ícone roxo. Sem permissão, link, serviço, relógio ou atualizador. Do repositório, usa só o Capacitor de `node_modules` e, para as contas, o núcleo `src/core`, sem alterar nada.

Sem a permissão de internet, a página abre só com os arquivos de dentro do APK. Se não abrir em 12 segundos, aparece uma tela com o motivo e o botão "Abrir só as telas".

## Chave de assinatura

- Chave **descartável**, criada pelo roteiro numa pasta fora do repositório, com senha sorteada que não é mostrada. Não está no repositório nem na conversa.
- Certificado dos APK 0.1 a 0.4 (público), SHA-256: `f770ca1af17db4524191024db2a67ec42da392de8070b3511d27ff9ddfe19292`.
- Se o ambiente de montagem se perder, a chave se perde: gera-se outra e é preciso desinstalar o Lab antes de instalar a versão nova. As notas dentro do Lab somem; os relatórios em Downloads ficam.
- Se o Lab virar permanente, a chave deve ficar com o Júlio: num segredo do GitHub Actions cadastrado por ele (exige autorizar mudança na CI) ou no computador dele, assinando lá.

## Montar

```bash
LAB_CHAVE_DIR=/pasta/fora/do/repositorio docs/redesign-visual/lab/montar-apk.sh 0.4 4
```

O segundo número é o código da versão e precisa aumentar a cada APK entregue. O roteiro reprova a montagem se houver permissão, referência ao aplicativo oficial, modo de depuração ou assinatura igual à oficial.

## Avaliar outras telas no futuro

O conferidor, os testes, o painel e os relatórios não conhecem as versões. Para avaliar outras telas, troque a lista em [`cenas.tsx`](lab/web/cenas.tsx) e os gestos em [`roteiros.ts`](lab/web/roteiros.ts).

## Resultados do Lab 0.2 no S25 Ultra (30/12/2026)

Arquivos enviados pelo Júlio: três Conferir a evidência, uma Interferência e um Rápido. O resumo refeito das amostras brutas bate com o exportado. Os arquivos não estão no repositório.

- **Erro do Lab na evidência, corrigido no 0.3.** O veredito foi "não corresponde", mas a conta estava errada: consultas que caem no mesmo quadro recebem do Android o mesmo instante, e cada resposta contava como um quadro. Com instantes distintos, nos três testes: 120, 60, 30, 10 e 0 mudanças por segundo deram 120, 60, 30, 10 e 0 quadros na tela, com 240 de 240 códigos lidos em ordem. **A apresentação corresponde ao conteúdo da página.** Quadros perdidos e intervalos já ignoravam repetições e não mudaram.
- **Rápido, uma repetição: aponta onde olhar, não compara versões.** A A2 perdeu 36 quadros em 8 s, com CPU de 86% de um núcleo e 3,4 W. C2, D e J desenham 120 quadros por segundo o tempo todo (2,0 a 2,9 W). A1 e I1 animam cerca de metade do tempo (1,6 a 1,8 W). B, C1, E, F, H e I2 ficam quase paradas (1,0 a 1,6 W). Com a leitura parada, 11 das 12 não desenham nada.
- **D e E, três repetições com a leitura mudando:** D de 2,35 a 2,77 W; E de 1,05 a 1,27 W. Diferença observada, a confirmar.
- **Interferência:** medir não cria quadros, mas custa cerca de 6 pontos de CPU. Compare CPU só no mesmo nível de medição.
- **GPU por quadro não compara versões:** a mesma D deu 3,3 e 7 ms.
- **O JavaScript da página não aparece na CPU do Lab** (carga conhecida não percebida nos três testes).
- **Layout:** 1 aviso em 336 telas, com uma janela de detalhe aberta na primeira tela. A causa provável é um toque durante a conferência, que não era bloqueado.

## O que mudou no Lab 0.3

- Evidência por instantes distintos; a conferência já guardada no celular é reavaliada sozinha. O atraso informa só o limite que se pode provar.
- A2: a fita da escala é uma camada pronta que desliza. No Chromium, em 6 s: recálculos de layout de 68 para 6 e pintura de 44 para 23 ms, com o mesmo desenho. **O ganho no S25 Ultra ainda não foi medido.**
- Teste **Comparação**: 12 versões, um tema, três repetições, leitura mudando e gestos. São cerca de 16 min de medição, mais as esperas para esfriar (no Rápido, somaram cerca de 5 min para 12 telas).
- "Parar daqui a 10 min": para entre uma versão e outra e guarda o ponto. Pausa mínima entre telas de 8 para 4 s; a regra de esfriar não mudou.
- Painel: GPU por quadro só como informação; quadros fora do prazo separados entre movimento e primeiro quadro depois de pausa; aviso de que a CPU não inclui o JavaScript.
- Avaliação guiada das 12, com andamento e continuação. Tocar de novo na nota não a apaga mais.
- Toques bloqueados durante a conferência de layout.

## Verificação (0.3)

- Dados reais: os três testes de evidência passam a "corresponde"; nenhum número de quadros perdidos mudou; 120 trechos recalculados do bruto sem diferença.
- Contas: 28 testes. Celular imitado: evidência, roteiros, retomada, condições, partes, reavaliação e avaliação guiada. Evidência falsa continua recusada, também com instantes repetidos.
- Layout: 336 telas (28 cenas, dois temas, três letras, em pé e deitado) sem texto ruim e sem alvo pequeno.
- **Não verificado:** o Lab 0.3 em aparelho real.

## Resultados do Lab 0.3 no S25 Ultra (30/12/2026)

Completo (288 trechos), Alternância, Duração com a E e Conferir a evidência. Os 349 trechos conferem com os dados brutos. No Completo, 9 trechos interrompidos foram refeitos e nenhum saiu aquecido. **O Completo teve ventilador; a Duração, não.** A evidência voltou a corresponder ao conteúdo.

| Versão | Quadros perdidos, leitura mudando (8 s) | Com gestos (12 s) | Potência, leitura mudando |
|---|---|---|---|
| A1 | 2 a 6 | 3 a 13 | 0,99 a 2,98 W |
| A2 | 61 a 72 no Lab 0.3; **0 a 2 sem as pausas da animação** | 85 a 95; **2 a 7 sem as pausas** | 1,42 a 2,09 W |
| C1 | 0 | 1 a 10 | 0,75 a 1,65 W |
| C2 | 0 | 0 a 1 | 1,65 a 2,25 W |
| D | 0 a 3 | 9 a 14 | 1,83 a 2,61 W |
| E | 0 | 0 a 8 | 0,58 a 1,51 W |

- **Falha de contagem ainda presente no Lab 0.3.** A fita da A2 desliza por 0,9 s e descansa até a leitura seguinte. Esse descanso de 67 a 92 ms fica abaixo do limite de 100 ms e conta como perda. A separação acima foi feita à parte, por tamanho do buraco (até 50 ms ou acima), e é provisória: a regra definitiva precisa provar que não havia quadro em andamento, para não esconder engasgo real. Os números originais ficam nos arquivos.
- Alternância: 200 trocas, 18 a 22 ms no meio, 55 ms na pior, memória sem crescimento.
- Duração, E por 30 minutos: bateria de 33,3 a 34,4 °C, sem quadro perdido.
- C2 e D desenham 120 quadros por segundo o tempo todo com a leitura mudando. Potência de trecho curto variou muito e serve só como sinal.

## Decisões do Júlio para o Lab 0.4

- App com quatro modos: Instrumentação (A1, A2), Supervisório (C2, C1), Atendimento (D) e Engenharia (E). As outras versões, os testes e os relatórios continuam no Lab.
- Meta de 120 FPS em animações, transições e interações. Economia só do que é desenhado sem necessidade.
- Corrigir a contagem sem mascarar engasgos e com rastreabilidade. Teste Finalistas de cerca de 10 minutos, sem repetir os já feitos.
- Sessão compartilhada, carregamento sob demanda e separação entre visual, navegação, cálculo e aquisição de dados.
- Sem integração com o aplicativo oficial, Bluetooth, CI, mesclagem ou publicação.

## O que mudou no Lab 0.4

O Júlio dispensou a escolha pelas prévias e pediu as duas identidades no aplicativo.

- **App com quatro modos** (`prototipo/src/quatro.tsx`): Instrumentação, Supervisório, Atendimento e Engenharia. No menu de modos ficam identidade (unificada ou de cada modo), tema e animação; a escolha é guardada no aparelho. Outra versão entra com uma linha na lista `QUATRO`.
- **Arquitetura:** a leitura, o fluido, a unidade e a pausa vêm da sessão comum; as contas continuam no núcleo, só lidas; o módulo de medir só é montado quando escolhido. No Lab o código dos módulos vai num arquivo só; dividir o carregamento do código fica para a integração.
- **Encaixe em 360 × 780:** com a barra de modos, a C2 deixava os comandos fora da tela. Agora C2, A1 e A2 cabem inteiras até a letra de 115%; a 130%, rolam.
- **Animação econômica** (padrão no app de quatro modos): ventiladores e bolhas andam na taxa cheia e descansam 6 s depois do último toque ou mudança de situação, desacelerando. Em descanso, a tela só é desenhada quando a leitura muda. A contínua continua disponível, e as 12 versões avulsas usam a contínua, para comparar com os testes antigos.
- **D:** abrir um detalhe fotografava a página inteira; agora só o cartão se move. Vidro, vapor e cobre ficam prontos, e o deslize entre etapas não redesenha a tela. No Chromium, o pior intervalo ao abrir o detalhe caiu de 50 para 17 ms.
- **A2:** mudança menor que um ponto da tela não vira animação; as demais duram conforme o salto.
- **Contagem de quadros, regra 2:** a página registra quando algo se move (animação, quadro pedido, dedo, rolagem). De cada buraco só se desconta o tempo comprovadamente parado, mais dois quadros de arranque; o excesso continua contando. Buracos acima de 100 ms em movimento aparecem à parte. A contagem antiga vai junto, e os testes anteriores mantêm os números, com aviso.
- **Teste Finalistas:** as seis telas do app, três repetições, cerca de 8 min mais as esperas para esfriar.
- Continuam no Lab: as 12 versões, os sete modos, o Montar a minha, os testes e os relatórios guardados.

## Verificação (0.4)

- Contas: 33 testes, incluindo engasgo no meio da animação, emendado no descanso e travamento longo, todos ainda contados. Os 345 trechos reais do Rápido e do Completo, refeitos, dão os mesmos números de antes.
- Celular imitado, 0 falhas: quatro modos, descanso, Finalistas, evidência reavaliada, avaliação guiada, partes, condições, retomada e gestos das versões alteradas.
- Bateria funcional das três versões alteradas (A2, C2 e D): 140 verificações, 0 falhas.
- Layout: 492 telas (41 cenas), em pé e deitado, três letras, claro e escuro: nenhum texto cortado e nenhum alvo pequeno.
- **Não verificado:** o Lab 0.4 em aparelho real, em especial 120 quadros por segundo, consumo e a regra 2 no WebView do S25 Ultra. O Chromium de teste anda a 60.

## Resultados do Finalistas (Lab 0.4, 31/12/2026)

36 trechos, sem interrupção. Só as amostras brutas foram enviadas; as telas foram separadas pelo padrão dos gestos. **A1 e A2 não puderam ser distinguidas.** Identidade usada e uso de ventilador não foram informados.

| Tela | Perdidos, leitura ao vivo (8 s) | Com gestos (12 s) |
|---|---|---|
| C2 | 0 | 2 a 8 (antes, 0 a 1) |
| E | 0 | 0, e até 6 no pior caso |
| C1 | 0 | 1, e até 6 no pior caso |
| D | 1 a 2 | 3 a 6 (antes, 9 a 14) |
| A1 e A2 | 0 a 2 | 6 a 14, e até 31 no pior caso |

- **Erro da regra 2 no Lab 0.4, corrigido no código.** O atraso entre a página e a tela saía da mediana das respostas; com a tela parada, o pedido espera o próximo desenho e a mediana chegava a 100 ms, quando o real é de 17 a 33. Descanso contava como perda. **Os quadros perdidos que o Lab 0.4 mostra no celular para A1 e A2 não valem.**
- Agora há três números: perdidos (certos), incertos (ao lado de um descanso longo) e a contagem antiga. Os dados brutos não mudam e podem ser recalculados com `lab/testes/recalcular.mjs`.
- C2 e D passaram de 120 para cerca de 76 quadros desenhados por segundo com a leitura mudando, por causa da animação que descansa.
- Um trecho da C2 marcou 8,7 W com a CPU do Lab baixa: foi outra atividade do celular e o consumo foi descartado.

### Limitações de todos os resultados do Lab
- Um aparelho só, três repetições no máximo: mostra variação, não prova superioridade.
- Telas de estudo com leitura simulada. O aplicativo oficial tem Bluetooth, gravação e dados reais por trás.
- Temperatura e ventilador mudaram entre os testes; potência de trecho curto é só sinal.
- CPU não inclui o JavaScript da página; GPU por quadro não compara versões.

## Encerramento

Em 31/12/2026 o Júlio encerrou a fase experimental e autorizou a integração dos quatro modos no aplicativo oficial. **Não haverá outro APK do Lab só para a medição.** O Lab, as 12 versões, os sete modos e o Montar a minha ficam aqui para uso futuro. A integração está em `05-INTEGRACAO.md`.

## Lab 0.5: o aplicativo real entra no Lab

Autorizado em 31/12/2026, depois da entrega do aplicativo para homologação. Mesma chave e mesmo pacote do 0.4: instala por cima, sem perder notas, testes nem dados brutos.

**O que dá para abrir, avaliar, conferir e medir**

| Família | Telas | Como é feita |
|---|---|---|
| Aplicativo real | Uso livre, os 11 temas e os quatro modos (6 telas, nas duas identidades) | A própria montagem do aplicativo (`dist/`), numa moldura, com os instrumentos de teste dele |
| Estudos | As 12 versões, os quatro modos do 0.4, os sete modos | Telas do protótipo, com leitura simulada |
| Montar a minha | As peças e as combinações prontas | Protótipo |

- **Isolamento.** O Lab não pede Bluetooth nem internet, e guarda os dados na pasta dele. A ponte do Android é trocada por uma que só tem o botão Voltar (`montar-web.mjs`).
- **Condições iguais.** Cada tela medida abre com o mesmo fluido, sistema, leituras e sem gravação aberta. O que a pessoa deixou no uso livre volta depois.
- **Teste novo, Aplicativo real:** temas e modos, três vezes em ordem sorteada, com leitura e gestos. Pode ser feito em partes.

**Diagnóstico ampliado**

- **Onde trava:** quadros perdidos, incertos e pior intervalo por gesto (`porGesto`, em `resultado.ts`).
- **Calor e consumo:** temperatura, folga térmica e potência na ordem em que o teste foi feito, para ver se foi a posição, e não a tela, que esquentou. Também mostra quanto a bateria esquentou em cada trecho.
- **Ergonomia e legibilidade** (`legibilidade.ts`), em Conferir layout: menor letra, contraste WCAG AA sobre fundo liso, botões abaixo de 48 dp, botões colados e botões no terço de cima. No aplicativo real, passa por todas as abas.
- A contagem de quadros corrigida não mudou. O rastreio de movimento passou a enxergar a moldura e a tela isolada dos modos.

**Primeiros achados nos temas atuais, no computador (a confirmar no celular)**

- Claro, Clean, Futuro e New têm dois pontos de 10 px que piscam sem parar enquanto o manifold está ligado e gravando. No Circuito, o fluxo do desenho corre sempre. Isso mantém a tela compondo quadros o tempo todo.
- Sete temas têm botões de 44 dp no topo e nas fichas (Limpar, Dicas, Leituras, Estática), abaixo dos 48. No Manifold e nos da Central, os botões "onde medir" têm 36 dp de altura.

**Limites**

- O aplicativo real faz contas, gravação e leitura; os estudos só desenham. **Não compare uma família com a outra.**
- A moldura fica entre as barras do Android. No aplicativo instalado, a cor do topo vai até a borda da tela.
- As partes nativas do aplicativo (simulador Vulkan, visualizador 3D, Bluetooth, câmera) não existem no Lab.
- Contraste sobre degradê, foto ou desenho não é calculado; a conta é da tela, sem sol.

**Verificado no Chromium, com celular imitado:** 34 contas; 52 verificações nas 17 telas reais; os ensaios anteriores do Lab sem falha. **Não verificado:** nada disto rodou ainda no celular.

Para montar: `npm run build` e depois `docs/redesign-visual/lab/montar-apk.sh 0.5 5`.

## Lab 0.6: Teste do servidor

Pedido pelo Júlio em 31/12/2026. Instala por cima do 0.5, com a mesma chave. Leva cerca de 2 min, em duas partes (`lab/web/servidor.ts`):

- **Servidor do relógio** (Firebase, `servidor/regras.json`): resposta, regras de acesso, 60 leituras do celular ao relógio (uma por segundo), 10 comandos na volta, queda da internet e retomada. Usa três contas anônimas criadas na hora, com mensagens inventadas, e apaga tudo no fim. Se for interrompido, apaga na próxima abertura. Não toca no par do relógio de verdade.
- **Atualização:** os três endereços do aplicativo, o pacote e o hash dele, e a Release com APK.

**Internet:** o Lab passou a pedir `INTERNET` e `ACCESS_NETWORK_STATE`. O aplicativo embutido continua sem acesso, por uma regra de conteúdo (CSP) na página dele, para as medições não mudarem. O endereço e a identificação do servidor são lidos do código do aplicativo na montagem.

**Resultado contra os servidores reais, em 31/12/2026, pelo computador**

- O servidor do relógio responde e cria contas, mas **recusa todas as gravações: as regras ainda não foram publicadas no Firebase.** Falta publicar `servidor/regras.json`; até lá, o relógio longe do celular segue pelo caminho do Google. Por isso, as leituras, os comandos e a retomada só foram verificados no servidor imitado.
- Atualização certa: o endereço principal respondeu, o hash do pacote conferiu e a Release tem APK. O endereço reserva do Netlify está com a versão de 05/12/2026; o aplicativo usa sempre o mais novo.

**Limites:** mede do celular ao servidor e de volta. Não testa o relógio, o pareamento nem a troca do Bluetooth para a internet.

**Verificado:** 39 contas e 13 verificações com servidor imitado (certo, regras fechadas, perda, lentidão, hash errado, sem endereço, interrupção e queda da internet). Não verificado no celular.

## Lab 0.7: conferência das telas completas dos modos

Instala por cima do 0.6, com a mesma chave. Leva dentro o aplicativo 0.1.219, com o visual próprio em todas as telas.

- **Conferir layout, Aplicativo real:** além dos 11 temas, abre 20 funções em cada versão dos modos, nas duas identidades, claro e escuro, e acusa qualquer sobra do tema antigo. São mais telas que antes: conte cerca de 8 minutos.
- Os testes de desempenho, o Finalistas e o Teste do servidor não mudaram. **Não é preciso repetir a bateria já feita.**

**Verificado no Chromium:** 3 verificações, 0 falhas, com todas as telas. Não verificado no celular.

## Lab 0.8: mais métricas, apagar relatórios, monitor da transmissão e teste de bateria

Pedido pelo Júlio em 01/01/2027. Instala por cima do 0.7, com a mesma chave, sem permissão nova.

- **Painel de métricas:** de 33 para 92, com filtro por assunto e "Só as que responderam". Entraram P95, P99 e pior valor, as partes do quadro da janela, CPU por linha de execução, velocidade dos núcleos, memória em partes, corrente e potência médias e de pico, autonomia, ciclos e saúde da bateria, previsão térmica e dados da tela (`Extras.java`, `metricas.ts`). O que o celular não informa sai como "Indisponível", com o motivo.
- **Comparar antes e depois** (`historico.tsx`): guarda os 10 últimos testes do painel, com nome opcional, e mostra o que subiu ou desceu. Um teste contra outro é indício, não prova.
- **Testes de desempenho:** 20 indicadores a mais no painel comparativo e na planilha, com filtro por assunto. Saem do que já era guardado: valem para testes antigos, e **a coleta não mudou**.
- **Relatórios:** "Apagar" em cada um e "Apagar todos", com confirmação. Apaga o arquivo em Downloads, e só os que esta instalação do Lab criou.
- **Monitor da transmissão** (`monitor.ts`): a partir do link, mostra quanto tempo a transmissão mandou sinal até parar, e por quê. Sem leitura nova por 15 s (`VALE_MS`, o limite do aplicativo) o sinal é dado como parado; a duração vai até a última leitura recebida. Separa encerrada, prazo, celular que calou, queda da internet daqui e instrumento sem medida. Se o Android pausar o Lab, o trecho sai como não observado. Só lê; o código do link não é guardado nem vai ao relatório.
- **Teste de bateria** (`bateria.ts`): 15, 30 ou 60 min na mesma tela, brilho em 50%, uma leitura a cada 30 s. Dá mAh, mWh, potência média, temperatura e autonomia estimada. Carregador, pausa ou saída da tela deixam o teste parcial.

**Limites:** o teste de bateria mede o celular inteiro, e não percebe se o Android baixar o brilho por calor. Para vigiar a transmissão com a tela bloqueada, o Lab precisa estar em outro celular. "Encerrada" e "prazo acabou" só se separam quando alguma leitura chegou, porque é por ela que o Lab acerta o relógio.

**Verificado no Chromium, com celular e servidor imitados:** 51 contas; 30 verificações novas (painel, comparação, apagar, bateria, monitor) e 49 dos ensaios anteriores, sem falha. **Não verificado no celular:** quais métricas respondem, o apagar no Android, a transmissão real e o gasto de bateria.

**Próximo passo:** o Júlio instalar e usar. Não é preciso repetir a bateria de desempenho já feita.

## Lab 0.9: Foco e câmara fria 3D

Instala por cima do 0.8, com a mesma chave. Leva dentro o aplicativo com o modo Foco (Grande e Mínimo) e a versão 3D do Supervisório (`05-INTEGRACAO.md`). As três entram em Aplicativo real, no Conferir layout e nos testes de desempenho, com as mesmas contas de antes.

**Próximo passo:** o Júlio girar a câmara no celular e dizer se fica fluida. Não é preciso repetir a bateria já feita.
