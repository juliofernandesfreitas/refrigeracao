# Refrigeração Lab

APK de teste, separado do aplicativo oficial, para avaliar as 12 versões, o app com modos e o "Montar a minha" no Galaxy S25 Ultra. Fases 1 e 2 autorizadas pelo Júlio em 30/12/2026; fase 3 e APK 0.2, no mesmo dia. **Bluetooth real, mudança no aplicativo, publicação e mesclagem não estão autorizados.**

## Situação

| Fase | Estado |
|---|---|
| 1. Correção dos layouts | Pronta; defeitos achados no aparelho corrigidos na 0.2 |
| 2. Lab, painel de métricas e exportação | **Funcionou no S25 Ultra** (Lab 0.1) |
| 3. Testes de desempenho | APK 0.2 montado; **os testes ainda não rodaram em aparelho nenhum** |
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
- Certificado dos APK 0.1 e 0.2 (público), SHA-256: `f770ca1af17db4524191024db2a67ec42da392de8070b3511d27ff9ddfe19292`.
- Se o ambiente de montagem se perder, a chave se perde: gera-se outra e é preciso desinstalar o Lab antes de instalar a versão nova. As notas dentro do Lab somem; os relatórios em Downloads ficam.
- Se o Lab virar permanente, a chave deve ficar com o Júlio: num segredo do GitHub Actions cadastrado por ele (exige autorizar mudança na CI) ou no computador dele, assinando lá.

## Montar

```bash
LAB_CHAVE_DIR=/pasta/fora/do/repositorio docs/redesign-visual/lab/montar-apk.sh 0.2 2
```

O segundo número é o código da versão e precisa aumentar a cada APK entregue. O roteiro reprova a montagem se houver permissão, referência ao aplicativo oficial, modo de depuração ou assinatura igual à oficial.

## Avaliar outras telas no futuro

O conferidor, os testes, o painel e os relatórios não conhecem as versões. Para avaliar outras telas, troque a lista em [`cenas.tsx`](lab/web/cenas.tsx) e os gestos em [`roteiros.ts`](lab/web/roteiros.ts).

## Verificação (0.2)

| O quê | Resultado |
|---|---|
| Layout em 360 × 780 com as margens do S25 Ultra: 28 cenas, em pé e deitado, letra 100, 115 e 130%, claro (escuro e sem sinal só em pé) | Nenhum texto cortado ou sobreposto; nenhum alvo abaixo do mínimo |
| Contas, relógios, evidência e arquivo bruto (`web/testes.mjs`) | 23 testes passaram |
| Ensaios com celular imitado (`testes/ensaio.cjs`): evidência honesta e falsa, gestos das 12 versões, interrupção, fechamento no meio, retomada, aquecimento, carregador | 0 falhas |
| Bateria funcional das 12 versões | 0 falhas |
| Montagem, lint, testes unitários e inspeção do pacote | Aprovados |

Dois defeitos que podiam derrubar a D e a I1 ao trocar de tela foram achados e corrigidos.

**Não verificado:** os testes da fase 3 em aparelho real, em especial os toques enviados pelo Lab, a leitura do código na imagem da janela e o alinhamento dos relógios. O conferidor não julga leitura ao sol.

## Próximo passo

O Júlio roda Conferir a evidência, Interferência e Rápido e envia os arquivos. Com eles se confere se os números fazem sentido antes do Completo.
