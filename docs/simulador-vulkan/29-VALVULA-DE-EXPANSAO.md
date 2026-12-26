# 29 — Válvula de expansão TE2, bulbo e equalização externa

**Situação (2026-12-26):** a proposta B está integrada ao motor Vulkan na branch `feat/simulador-vulkan` (§8), sem APK, merge nem teste em aparelho. O cálculo físico (etapa D) **não está autorizado**. Canvas 2D, compressor e BCCT não mudaram. As seções 1 a 7 descrevem a prévia.

**Prévia interativa (privada do proprietário):** <https://claude.ai/artifact/KK44K7zWjMw14AVgkzGYQK>. Fonte em [`modelagem/vet/`](../../modelagem/vet/).

**Autorização:** à pergunta "Começo pela VET TE2 com bulbo e equalização, em prévia?", o proprietário respondeu "Pode ser" (entrega 1 do [`28`](./28-SETE-COMPONENTES.md) §7). Vale só para a prévia; a do motor está no §8.

## 1. Referência

Danfoss **TE2 068Z3445** (R404A/R507A, equalização externa), fichas AI556829249127en-000101 (corte da p. 11 e cotas da p. 16) e AI241486443133en-001404. Geometria própria; nenhum CAD, figura ou logotipo do fabricante entra no repositório.

O corte da ficha é da T2, com equalização interna. Ele está em escala: 9,49 px/mm conferem com as cotas de 30, 35 e 50 mm. Na TE2, a câmara da mola é separada da saída e recebe a tomada externa; por isso o piso dessa câmara é **proposto** (P).

## 2. Origem das medidas

Lista completa, com origem por medida, em `PARAMETROS` de [`te2.py`](../../modelagem/vet/te2.py).

| Origem | O que |
|---|---|
| Ficha (F) | 30, 35, 35, 54 e 34 mm do eixo às pontas; conexões de 3/8", 1/2" e 1/4"; bulbo de 50 × 14,5 mm |
| Medido no corte (I) | Corpo, câmara, guia, haste, cartucho, filtro, parafuso, elemento, diafragma, capilar enrolado |
| Estimado (E) | Espiras das molas, espessura do diafragma, porca e flange |
| Proposto (P) | Curso de 0,9 mm, furo e aresta da sede, cone, guias da agulha, piso da câmara, tubo de sucção de 7/8", evaporador reduzido |

## 3. Verificação dos sólidos

- 27 grupos de peças na válvula e 9 no circuito, todos sólidos válidos.
- Nenhuma interferência acima de 0,02 mm³, com a válvula fechada e aberta, dentro do circuito e entre circuito e válvula. Na posição aberta, diafragma e molas ficam fora da conta, porque se deformam.
- Envoltória do corpo: x de −34,9 a 54,0; y de −20,5 a 34,0; z de −35,0 a 30,0 mm. Confere com as cotas (0,1 mm a menos na tampa).
- Regiões de fluido separadas por cálculo sobre a seção: líquido, expandido, câmara de equalização e carga. A entrada chega à saída só pela sede; a câmara e a carga não tocam o escoamento.

## 4. Propostas

| Proposta | O que mostra | Imagem |
|---|---|---|
| **A · Sempre em corte** | Tudo cortado o tempo todo | ![A](propostas-29/a-corte.jpg) |
| **B · Abre ao aproximar** | Fechado de longe; o corte aparece ao aproximar | ![B](propostas-29/b-abre.jpg) |
| **C · Externa ao lado do corte** | Corte no circuito e válvula fechada ao lado, na mesma escala | ![C](propostas-29/c-lado.jpg) |

**Recomendação: B**, a mesma ideia já escolhida no visor e no filtro.

![Válvula em corte](propostas-29/valvula.jpg)
![Orifício](propostas-29/orificio.jpg)

## 5. O que se move e com que fundamento

| Parte | Nível | Regra |
|---|---|---|
| Diafragma, apoio, haste, agulha e molas | Cinemático | Posição é função só da abertura e do ajuste |
| Abertura | Ilustrativo, com sentido correto | carga − equalização − mola, **sem unidade**. Bulbo mais quente abre; pressão de equalização maior ou mola mais apertada fecha |
| Escoamento | Ilustrativo | Caminho por Laplace sobre a seção; não é velocidade nem vazão |
| Fim da evaporação no tubo | Ilustrativo | Recua quando o superaquecimento sobe |
| Resposta do bulbo | Ilustrativo | Mais lenta que a da pressão; tempo escolhido para a tela |
| Equalização e capilar | Só pressão | **Nenhum escoamento**; muda apenas o tom |

A carga do bulbo tem cor própria (magenta). O refrigerante segue o padrão do simulador: vermelho no líquido de alta, azul na mistura e ciano no vapor de baixa.

**Falta para um cálculo de verdade (etapa D):** área efetiva do diafragma, rigidez das molas, curso, curva de pressão da carga e constante de tempo do bulbo. Nada disso está nas fichas consultadas; exige fonte e ficha aprovada na BCCT.

## 6. Como refazer

A partir de `modelagem/`, com as pastas de saída já criadas (`M` malhas, `R` renders, `P` prévia):

```bash
python -m vet.gerar M verificar
for v in fundo moveis fora det_fundo det_moveis circuito_corte circuito_fora; do python vet/render.py M R $v 28; done   # com o python do bpy
python -m vet.campo M R P
python -m vet.empacotar R P
cp vet/previa/* P/
```

`requisitos.txt` mais `scipy` e `pillow`. Imagens geradas não são versionadas, salvo as desta página.

## 7. Verificado e não verificado

**Verificado:** sólidos, interferências e cotas (§3); sentido de cada força em toda a faixa dos controles (bulbo mais quente nunca fecha; equalização ou mola maior nunca abre) e soma das forças igual a zero; toque identifica a peça certa; prévia aberta no Chromium do computador em 1100 e 390 px de largura, sem rolagem lateral; `npm test` (1376 testes).

**Não verificado:** celular real, FPS e calor. `npm run build` não foi rodado: nada em `src/` ou `native/` mudou.

**Limites conhecidos:** a linha de equalização entra por trás do corpo, então a chegada dela à câmara não aparece no corte; o encontro do tubo de saída com o do evaporador tem um pequeno degrau de diâmetro.

**Continuação:** a proposta B foi autorizada e está no motor (§8).

## 8. Integração no Vulkan

**Autorização do proprietário (2026-12-26):** "Pode", à pergunta de qual proposta levar ao motor, só na branch, sem APK nem merge. Seguiu a recomendada, a **B**: fechada de longe, em corte ao aproximar. O Canvas 2D não muda.

![Circuito, válvula de perto, bulbo e falta de gás, desenhados pelo motor](propostas-29/no-simulador.jpg)

**No circuito** (`arranjoVulkan.ts`): peças 1,8× maiores que o resto, como o filtro e o visor. O líquido entra por baixo e a mistura sai para o evaporador. O bulbo fica no trecho deitado da sucção, antes da tomada de equalização.

**No motor:** as peças são imagens do modelo próprio, geradas por `modelagem/vet/motor.py`; o movimento e o fluido são calculados no shader (`native/shaders/valvula.glsl`). O corte abre entre os zooms 1,8 e 3.

| O que varia | De onde vem | Nível |
|---|---|---|
| Abertura e oscilação | `aberturaVET`, a mesma do Canvas 2D | Qualitativo |
| Vapor antes e depois da sede | Estado do cenário no modelo do app | Do modelo |
| Diafragma, haste, agulha e molas | Função só da abertura | Cinemático; curso proposto |
| Carga do bulbo | Equilíbrio carga = equalização + mola, sem unidade | Ilustrativo |
| Setas das forças | O mesmo equilíbrio; somem no retorno de líquido | Ilustrativo |
| Caminho do fluido | Campo-guia do §5 | Ilustrativo |

A linha de equalização e o capilar não têm escoamento desenhado.

**APK antigo:** as telas podem se atualizar antes do APK. O motor do 0.1.192 não tem as imagens e mostra o desenho simples no lugar; conferido abrindo a cena nova nesse motor.

**Verificado (2026-12-26, no computador):** imagens de todos os trechos em zoom de 1 a 16, no cenário normal, com falta de gás e com retorno de líquido; `ctest` 10 de 10, com um teste próprio da válvula; `npm test` 1381; `npm run build`.

**Não verificado:** S25 Ultra (aparência, toque, FPS, calor e memória). A imagem nova ocupa cerca de 31 MB a mais de memória de vídeo (calculado pelo tamanho, não medido).

**Limites:**

- No desenho, o capilar é mais longo que o 1,5 m da ficha, porque contorna o evaporador em escala.
- A equalização entra por trás do corpo: a chegada à câmara não aparece no corte.
- Montagem com equalização interna usa o mesmo corpo, sem a linha externa.
- O toque identifica a válvula e o bulbo, mas ainda não cada peça interna.
- Não há cálculo novo: a etapa D segue dependendo de fonte e ficha aprovada na BCCT (§5).

**Próximo passo:** APK para o teste no aparelho, com autorização.
