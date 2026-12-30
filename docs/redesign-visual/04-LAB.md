# Refrigeração Lab

APK de teste, separado do aplicativo oficial, para avaliar as 12 versões, o app com modos e o "Montar a minha" no Galaxy S25 Ultra. Autorizado pelo Júlio em 30/12/2026, fases 1 e 2. **A fase 3 (testes de desempenho) e o Bluetooth real não estão autorizados.**

## Situação

| Fase | Estado |
|---|---|
| 1. Correção dos layouts | Pronta |
| 2. Lab, painel de métricas e exportação | APK 0.1 montado; **ainda não executado em aparelho nenhum** |
| 3. Testes de desempenho | Aguarda o relatório de disponibilidade do S25 Ultra e autorização |
| 4. Bluetooth real | Não autorizado |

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
- **Conferir layout:** percorre as telas e aponta texto sobreposto, texto cortado e botão com menos de 44 px.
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
- Certificado do APK 0.1 (público), SHA-256: `f770ca1af17db4524191024db2a67ec42da392de8070b3511d27ff9ddfe19292`.
- Se o ambiente de montagem se perder, a chave se perde: gera-se outra e é preciso desinstalar o Lab antes de instalar a versão nova. As notas dentro do Lab somem; os relatórios em Downloads ficam.
- Se o Lab virar permanente, a chave deve ficar com o Júlio: num segredo do GitHub Actions cadastrado por ele (exige autorizar mudança na CI) ou no computador dele, assinando lá.

## Montar

```bash
LAB_CHAVE_DIR=/pasta/fora/do/repositorio docs/redesign-visual/lab/montar-apk.sh 0.1 1
```

O segundo número é o código da versão e precisa aumentar a cada APK entregue. O roteiro reprova a montagem se houver permissão, referência ao aplicativo oficial, modo de depuração ou assinatura igual à oficial.

## Avaliar outras telas no futuro

O conferidor, o painel e os relatórios não conhecem as versões. Para avaliar outras telas, troque a lista em [`cenas.tsx`](lab/web/cenas.tsx).

## Verificação

| O quê | Resultado |
|---|---|
| Texto sobreposto ou cortado, em Chromium sem tela: 12 versões, os 7 modos e 7 combinações do híbrido, de 360 a 412 px, letra 100, 115 e 130% (deitado: versões e modos; tema escuro e sem sinal: versões) | 0 achados em 543 telas |
| Bateria funcional das rodadas anteriores, 12 versões | 0 falhas |
| Página do Lab com aparelho imitado, inclusive respostas vazias e erro geral | 0 falhas |
| Montagem, lint, 4 testes unitários e inspeção do pacote | Aprovados |
| Testes do repositório (`npm test`) | Aprovados |

**Não verificado:** execução em aparelho real (o ambiente não tem emulador), resposta de cada métrica no S25 Ultra, salvar e enviar relatório, foto da tela e giro automático. O conferidor não detecta botão coberto por outro nem julga leitura ao sol. A tela deitada das 12 versões é só funcional, sem desenho próprio.

## Próximo passo

O Júlio instala o APK, roda o painel de métricas e envia o relatório. Com ele se decide a fase 3.
