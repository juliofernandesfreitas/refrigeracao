# 09 — Handoff (estado atual do simulador Vulkan)

> [!IMPORTANT]
> Ponto de partida para qualquer agente de IA nesta frente. As regras permanentes estão em [`AGENTS.md`](../../AGENTS.md) e não se repetem aqui. Este arquivo diz **o estado atual**; o histórico está no [`08`](./08-HISTORICO-ALTERACOES.md). Onde o [`04`](./04-ESTADO-ATUAL.md) ou o [`10`](./10-COORDENACAO-CHATGPT.md) disserem outra coisa sobre estado ou branch, vale este. Confira o `git log` antes de confiar no texto.

---

## 1. Objetivo Geral do Projeto

Evoluir o simulador existente no aplicativo **Refrigeração** (`juliofernandesfreitas/refrigeracao`) para uma **plataforma modular gráfica, física, termodinâmica e computacional especializada em engenharia de refrigeração**, com alto potencial de expansão a longo prazo, utilizando **Motor Vulkan nativo customizado em C++20 / SPIR-V (Vulkan Graphics + Vulkan Compute) via Plugin Capacitor**, mantendo:
- Preservação integral de todas as funcionalidades do aplicativo atual (Diagnóstico, Equalizar, Controladores, Carga Térmica, Gravações, BLE Elitech LMG-10W e Testo 552, `InstrumentosService`, Wear OS em [`relogio/`](../../relogio/));
- Preservação integral da **BCCT** ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/), [`docs/teoria/`](../teoria/)) como fonte científica soberana e independente da renderização;
- Preservação integral do simulador **Canvas 2D atual** ([`src/ui/simulador/canvas/`](../../src/ui/simulador/canvas/)) como fallback universal;
- Meta de **120 FPS ($8{,}33\text{ ms}$/quadro) em QHD+ (`3120 × 1440`) no Samsung Galaxy S25 Ultra (Snapdragon 8 Elite / Adreno 830)**, **condicionada à validação empírica em hardware real**.

---

## 2. Arquitetura Aprovada e Estratégia de Entregas Incrementais

Arquitetura aprovada: **Alternativa C Refinada** ([`02`](./02-ARQUITETURA-VULKAN.md)). Etapas e versões: [`03`](./03-PLANO-IMPLEMENTACAO.md) e [`10`](./10-COORDENACAO-CHATGPT.md) §5. A primeira versão utilizável (V0.2) usa a BCCT existente, sem depender dos motores científicos.

---

## 3. Etapa Atual e Última Atividade Concluída

**Atualizado em 2026-12-26 (UTC). No app oficial: APK 0.1.190 (PR 180, `bdd3ce6`), com o fluido por estado físico, Estados e Tubos no Vulkan ([`26`](./26-REAVALIACAO-GRAFICA.md) §17). Falta o teste no aparelho.** Os gestos do 0.1.188 foram testados pelo proprietário ("Funcionou").

> [!IMPORTANT]
> **Tela cheia horizontal em escala: P1 (Canvas 2D) e P2 (a mesma cena no Vulkan) na `main` e no APK 0.1.186** ([`26`](./26-REAVALIACAO-GRAFICA.md) §14 e §15; próxima ação no §14 deste arquivo). Sem teste em aparelho.

| Onde | O que tem |
|---|---|
| **`main` e app oficial desde o APK 0.1.186** | tudo desta tabela e da seguinte |
| **App oficial até o APK 0.1.185** | V0.1 Partes 1 a 3; V0.2 Parte 1, no Laboratório (Consulta → Simulador → "Abrir simulador em Vulkan (Lab)"); gestos (ADR-016); paisagem e equipamentos da cena versão 2 (ADR-017). Ainda **com** a falha do desenho esticado ao girar |

| Entrega na branch | Situação | Documento |
|---|---|---|
| 2A, cena atualizada com a tela aberta | implementada | ADR-018 |
| 2B.1, modelo técnico | implementada; a cena usa os mesmos identificadores, mas o app ainda não usa a montagem nem o estado do modelo | [`15`](./15-MODELO-TECNICO.md) |
| 2B.2, cena versão 3 | implementada | [`16`](./16-CENA-VULKAN.md) |
| 2B.3, toque, moldura, cartão e inspeção | implementada | [`17`](./17-TOQUE-E-INSPECAO.md) |
| Correção do giro | implementada e **confirmada no aparelho**; também isolada no PR 177, para a `main` | [`06`](./06-VALIDACAO-E-TESTES.md) |
| 2B.4-A1 a A3, compressor MTZ80-9VI: análise, concepção e propostas | concluídas; proposta híbrida escolhida | [`18`](./18-COMPRESSOR-MTZ80-9VI.md) a [`21`](./21-PROPOSTAS-VISUAIS-A3.md) |
| 2B.4-B, vista em camadas do compressor de referência (M1 a M5) | implementada no motor e no app; **reprovada pelo proprietário na aparência** (2026-12-26); substituição proposta no [`26`](./26-REAVALIACAO-GRAFICA.md) | [`23`](./23-PREVIA-2B4B.md) a [`25`](./25-VISTA-EM-CAMADAS-NO-MOTOR.md) |
| 2B.4-B M6, APK de teste 26122523 | testado no S25 Ultra: **não satisfez** na qualidade gráfica e na apresentação do compressor; desempenho não relatado | [`06`](./06-VALIDACAO-E-TESTES.md) |
| Tela cheia em escala, P1 (Canvas 2D, escolha do motor, compressor hermético animado) | implementada; sem teste em aparelho | [`26`](./26-REAVALIACAO-GRAFICA.md) §14 |
| Tela cheia em escala, P2 (a mesma cena no motor Vulkan, cena versão 4, controles nativos) | implementada; sem teste em aparelho; exige APK novo | [`26`](./26-REAVALIACAO-GRAFICA.md) §15 |
| 2B.4-C a E, 2B.5 a 2B.9, 2C | não iniciadas, não autorizadas | [plano](./planos/2026-12-25-v02-parte2b.md) |

O modo Ao vivo no Vulkan foi **retomado pelo proprietário em 2026-12-28** (ver o fim desta seção).

---

**2026-12-26:** esconder o menu e tocar no tubo na tela em escala em Vulkan, publicado no APK 0.1.191 (última entrada do [`08`](./08-HISTORICO-ALTERACOES.md)), aguardando teste no aparelho. Nova publicação pede nova autorização. Onde esta seção divergir do `08`, vale o `08`.

**2026-12-26, visor e filtro secador:** o proprietário respondeu "Deu certo" ao APK 0.1.191. Do visor SGP 10s N e do filtro DML 083S, ele aprovou a proposta C com a transparência da B, e a etapa B está construída em prévia privada, à espera da conferência dele ([`27`](./27-VISOR-E-FILTRO.md)). A integração está na entrada seguinte.

**2026-12-26, visor e filtro no circuito:** integrados na posição 1, **só no Vulkan**, na branch `feat/simulador-vulkan` ([`27`](./27-VISOR-E-FILTRO.md) §11). Posições próprias do Vulkan ficam em `src/ui/simulador/native/arranjoVulkan.ts`; o Canvas 2D não muda. Na `main` (`89ac3ca`, PR 183) e publicado no APK 0.1.192, com autorização. Próxima ação: teste do proprietário no S25 Ultra.

**2026-12-26, sete componentes** (VET, bulbo, equalização, acumulador, separador de óleo, reservatório e solenoide): inventário, lacunas e plano no [`28`](./28-SETE-COMPONENTES.md). **A mudança vale só para o Vulkan; o Canvas 2D não muda.** Entrega 1 (VET TE2, bulbo e equalização): proposta B no motor ([`29`](./29-VALVULA-DE-EXPANSAO.md) §8) e publicada no APK 0.1.193, sem teste em aparelho.

**2026-12-26, navegação nova:** barra de peças, ajustes, tamanho dos trocadores, cartão curto, dois toques e pausa ([`26`](./26-REAVALIACAO-GRAFICA.md) §18), para o APK 0.1.195. **Para uma peça nova entrar na barra e nos ajustes, veja o fim daquela seção.** Seguir o refrigerante e mapa pequeno (§19) publicados no APK 0.1.196 (PR 187), sem teste em aparelho.

**2026-12-26, separador de óleo, acumulador e reservatório**, com o menu "Peças" (PR 186) ligado ao desenho: no motor, só no Vulkan ([`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md)), com publicação autorizada no APK 0.1.195. Publicado e conferido (PR 185, `7ea3638`). Sem teste em aparelho. Das sete peças falta a solenoide.

**2026-12-26, solenoide:** prévia pronta, fora do app ([`31`](./31-SOLENOIDE.md)); perguntado sobre A ou B, o proprietário respondeu "Não precisa de prévia não, só já pode publicar" (publicado o 0.1.197, sem a solenoide). A B está no motor, sempre ligada, porque nenhum cenário a desliga. Publicada e conferida no APK 0.1.198 (PR 189, `e77ffa2`), sem teste nosso em aparelho. **O proprietário relatou que o simulador não abre nessa versão**; a causa não está confirmada. Correção preventiva de memória e tempo de abertura publicada no APK 0.1.199 (PR 190, `d628de7`; `08`). **Ele relatou que também não funcionou**: ler [`33`](./33-RELATORIO-ATUALIZACAO-E-ABERTURA.md) antes de mexer; nenhuma peça nova até abrir no aparelho. O diagnóstico da abertura e a atualização pelo próprio app foram publicados no 0.1.200 em 2026-12-26 (`33` §5); o diagnóstico do S25 Ultra mostrou o driver recusando o `scene.frag`, e a correção (sete programas menores, `33` §6) foi publicada no APK 0.1.201 e aguarda o teste no aparelho. Na branch, sem publicar por ordem do proprietário: a opção "Fora de escala" em Ajustes e o jato da válvula, o acumulador e o óleo circulando, e o interior do acumulador e do tanque de líquido refeito (2026-12-27, fim do `08`). Menos a opção, tudo isso muda o motor e exige APK novo. Peça nova entra em família própria. Outra publicação pede nova autorização.

**2026-12-26, tanque de líquido vertical:** no motor, só no Vulkan, entre o condensador e o filtro ([`32`](./32-TANQUE-DE-LIQUIDO-VERTICAL.md)). Trocou o deitado. Publicado e conferido no APK 0.1.197 (PR 188, `50cd76c`), sem teste em aparelho.

**2026-12-27, APK 0.1.202 publicado** (PR 193, `652f604`), autorizado pelo proprietário ("pode publicar") depois de ter mandado não gerar: "Fora de escala", tubos na bitola das peças, óleo circulando e o funcionamento da válvula, do separador, do acumulador e do tanque (últimas entradas do [`08`](./08-HISTORICO-ALTERACOES.md)). Assinatura conferida; sem teste em aparelho.

**2026-12-27, pressostatos KP5 e ACB:** no motor, só no Vulkan e só em "Fora de escala" ([`34`](./34-PRESSOSTATOS.md) §8). Publicado e conferido no APK 0.1.203 (PR 194, `f3f2ab5`), autorizado ("Publicar o 0.1.203"); a autorização valeu só para ele. Sem teste em aparelho. Aguarda o teste do proprietário e o resto do pedido.

**2026-12-27, tela em pé:** só em "Fora de escala" ([`35`](./35-TELA-EM-PE.md)). Publicada e conferida no APK 0.1.204 (PR 195, `0f37d58`), autorizada ("Publicar o 0.1.204"); a autorização valeu só para ele. Sem teste em aparelho.

**2026-12-27, Vulkan dentro da página e escolha em Ajustes:** ([`36`](./36-VULKAN-NA-PAGINA.md)). No Laboratório, o desenho em pé aparece no quadro do Canvas quando Vulkan é o escolhido; o cabeçalho de velocidade ficou menor. Publicação autorizada pelo proprietário para esta entrega (APK 0.1.205). **Sem teste em aparelho**: o próximo passo é ele conferir no S25 Ultra a abertura, a rolagem, os toques e o cartão.

**2026-12-28, Ao vivo (manifold) no Vulkan:** o modo Ao vivo usa o quadro em Vulkan da página ([`37`](./37-AO-VIVO-NO-VULKAN.md)), só telas, sem mudança no motor. Publicado e conferido no APK 0.1.206 (PR 198, `09edf73`), autorizado ("Publicar o 0.1.206"); a autorização valeu só para ele. O proprietário testou em 2026-12-28 e relatou "Funcionou", sem detalhar fluidez, calor, reconexão nem o tempo de 5 s.

---

## 4. Branch e Commit de Referência

- **Base atual:** `main` (`8721b6b`, PR 176), já contida em `feat/simulador-vulkan` (conferido em 2026-12-26).
- **Último commit de código:** o da P2 da tela em escala, junto com este registro (confira com `git log`); antes dele, `1449434` (P1).
- **APK de teste 26122523:** de `69978ba`, anterior à tela em escala.
- **PRs:** 176 incorporado; 177 fechado sem merge (a correção do giro entrou pelo 176); 157 (relatório da `REV-07`) aberto em rascunho.
- **Branch da frente:** `feat/simulador-vulkan`; atualizar a partir da `main` antes de trabalhar.
- **Preservar os *merge commits*:** nunca *squash* ou *rebase*.
- **Branches antigas** (`claude/zealous-maxwell-3om0h6`, `claude/simulador-integracao-main`): não apagar sem autorização.

---

## 5. Arquivos Criados, Modificados ou Removidos

Cada entrega tem a lista na sua entrada do [`08`](./08-HISTORICO-ALTERACOES.md).

---

## 6. Alterações Ainda Não Commitadas

Conferir com `git status`; ao passar o trabalho adiante, não deixar nada sem commit.

---

## 7. Dependências e Versões

- **Web/App ([`package.json`](../../package.json)):** o simulador não acrescentou dependências npm. Principais: `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`.
- **Android:** AGP `8.13.0`, Gradle `8.14.3`, **Kotlin `2.4.21`** (projeto Android; `relogio/` segue em `2.2.21`), `minSdk 24`, `targetSdk 36`, `compileSdk 37` em `:app` e `:visualizador` (instalar `platforms;android-37.0`), Java 21, Filament `1.81.1`.
- **Nativo:** Android NDK `28.2.13676358`, CMake `3.31.6`, `c++_shared`, C++20, `-fno-fast-math`, `-Wl,-z,max-page-size=16384`, ABI `arm64-v8a`. `volk` `vulkan-sdk-1.3.275.0` e VMA `v3.2.1` baixados pelo CMake com SHA-256; shaders por `glslc`/`spirv-opt` (do NDK no Android). `GLM` e `SwappyVk` previstos para as partes seguintes.
- **Instalados no ambiente remoto (VM):** `npm ci`, NDK e CMake via `sdkmanager`; `mesa-vulkan-drivers`, `vulkan-validationlayers`, `libvulkan-dev`, `glslc` e `spirv-tools` via `apt`.

---

## 8. Comandos de Verificação

```bash
npm ci
npm test
npm run android
node tools/html-offline/montar.mjs
cmake -S native -B native/build-host -DCMAKE_BUILD_TYPE=Debug && cmake --build native/build-host && ctest --test-dir native/build-host
cd android && LANG=C.UTF-8 ./gradlew assembleDebug assembleRelease testDebugUnitTest :visualizador:testReleaseUnitTest lintDebug
ANDROID_HOME=... tools/simulador/auditar-apk.sh android/app/build/outputs/apk/*/*.apk
```

Telas do simulador entram no HTML offline: rodar `montar.mjs` antes do PR.

---

## 9. Resultados dos Testes

**Estado atual (P2 da tela em escala):**

| Verificação | Resultado |
|---|---|
| `npm test` | 1361/1361, 104 arquivos, em 2026-12-26 |
| `npm run build` e HTML offline | aprovados em 2026-12-26 |
| `ctest` (lavapipe, *Validation Layers*) | 10/10 em 2026-12-26 |
| Android no computador | `externalNativeBuildDebug`, `testDebugUnitTest` e `lintDebug` aprovados; nenhum APK gerado |
| CI | conferir no PR 176; antes: `ff88893` aprovada nas duas execuções |
| Aparelho | **não testado**; o último relato é do APK 26122523 (não satisfez na aparência) |

**APK de teste atual:** `Refrigeração-Vulkan-V0.2-Parte2B4B-TESTE.apk`, `versionCode` 26122523, de `69978ba`, "Refrigeração Vulkan" (`.vulkanteste`), SHA-256 `ec8b7b1fa2fafd11e9542f58b7c9a70f4180f0b0844c96bba7f0e3ace3b0e8ab`. Entregue ao proprietário; o arquivo não fica no repositório. Dados e roteiro no [`06`](./06-VALIDACAO-E-TESTES.md).

**Entregas anteriores:**

- **APK de teste 26122519 (2026-12-25):** 2A a 2B.3, de `00e3cd9`; conferido no computador, testado pelo proprietário: quase tudo funcionou, menos o desenho, às vezes esticado ao girar. Corrigido depois no motor (teste nativo, `ctest` 8/8) e entregue no **APK de teste 26122520**, **confirmado no aparelho pelo proprietário**; a `main` segue sem a correção ([`06`](./06-VALIDACAO-E-TESTES.md)).
- **V0.2 2B.3 (2026-12-25):** `npm test` 1311/1311, `npm run build`, `ctest` 8/8, testes Kotlin, lint e `assembleDebug` aprovados; `assembleRelease` só pela CI ([`06`](./06-VALIDACAO-E-TESTES.md)).
- **V0.2 2B.2 (2026-12-25):** `npm test` 1292/1292, `npm run build` e `ctest` 8/8 aprovados; comparação de pixels com a versão 2 ([`06`](./06-VALIDACAO-E-TESTES.md)). Android montado só pela CI.
- **V0.2 2B.1 (2026-12-25):** testes do modelo técnico e do simulador 339/339, `tsc` e `npm run build` aprovados; suíte inteira, `ctest` e Gradle não repetidos (código deles não mudou).
- **V0.2 2A (2026-12-25):** Vitest 1242/1242, `ctest` 8/8, Kotlin e JNI compilados com 25 testes, sem montar APK ([`06`](./06-VALIDACAO-E-TESTES.md)). A CI roda a cada *push* na branch.
- **Último APK oficial publicado:** 0.1.186, da `main` em `8721b6b`, com tudo até a tela em escala; mesma assinatura do 0.1.185, conferida.
- **Em aparelho (relatos do proprietário):** o simulador abre no app oficial (§3) e os gestos ficaram bons no APK de teste `versionCode` 26122507.
- **Não comprovado em aparelho (sem relato item a item):** vista em camadas do compressor, paisagem, animações, segundo plano, "Centralizar", atualização da cena (2A), leitor de tela, 32 bits, desempenho, calor e bateria.

---

## 10. Erros Conhecidos

- R-01, G-01 e G-02 corrigidos ([`11`](./11-REVISAO-INDEPENDENTE.md)). A-01 a A-07 corrigidos na Parte 3 e A-08 em seguida. Em aberto: A-09 e A-10 ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §2).
- Os testes do visualizador exigem *locale* UTF-8 (`LANG=C.UTF-8`).
- Limitações conhecidas da PoC: se a GPU travar durante uma mudança de tamanho da janela, a tela congela até o *driver* responder, mas "Fechar" funciona; se o motor anterior nunca terminar, a PoC só reabre depois de reiniciar o app (`engine_busy`); o APK não empacota *Validation Layers*; o leitor de tela ainda alcança a WebView atrás da PoC.
- Avisos pré-existentes (não introduzidos): depreciações Kotlin do plugin BLE, `flatDir`, depreciações Gradle 9, *chunk* Vite > 500 kB.
- **Até o APK 0.1.185:** o desenho pode ficar esticado ao girar; corrigido no 0.1.186.
- Corrigidos na Parte 1: mistura de cabeçalhos Bionic/glibc no teste de host; `./gradlew` deve ser executado dentro de `android/`.

### 10.1 Limitações gráficas e de interação conhecidas

Situação da tela **anterior** (cena versão 3), que segue nas montagens sem escala; a câmara fria usa a tela em escala, com limites próprios no [`26`](./26-REAVALIACAO-GRAFICA.md) §14 e §15. Vêm dos documentos e da leitura do código; **não são opinião do proprietário nem resultado de teste no aparelho**; o relato dele está no [`26`](./26-REAVALIACAO-GRAFICA.md) §1.

**Circuito (cena versão 3)**

- Desenho ilustrativo, composto só de cápsulas, caixas, arcos, quadriláteros e letras. Os acabamentos de corte e metal da 2B.2 existem no motor, mas **nenhum desenho do app os usa**.
- Só o compressor alternativo semi-hermético tem corte animado (`temCorte`), 1 das 21 combinações; o Canvas anima os sete princípios.
- VET sem diafragma nem agulha móveis (o Canvas tem). Só há tabela de movimento para o alternativo (`src/mecanismos/`), e o Canvas usa outra conta para as válvulas.
- Circuito único: sem distribuidor, ramais paralelos nem retorno de óleo. Condensação, evaporação e abertura da VET são fixadas por cenário, ilustrativas.

**Toque e inspeção ([`17`](./17-TOQUE-E-INSPECAO.md))**

- "Inspecionar" só amplia as formas do circuito (até 7 vezes): peça simples continua simples, e capilares e ligações podem sair da tela.
- Linha bifásica, sub-peças do compressor nas câmaras e motor de passo não se escolhem; linhas e pontos de medição não têm inspeção.
- Dois destaques diferentes: moldura no circuito e contorno da peça na vista em camadas. Dois caminhos no compressor: "Inspecionar" e "Ver por dentro".

**Vista em camadas ([`25`](./25-VISTA-EM-CAMADAS-NO-MOTOR.md), [`23`](./23-PREVIA-2B4B.md) §6)**

- Só existe para o compressor, e mostra sempre o mesmo modelo de referência (MTZ80-9VI), seja qual for o da montagem.
- O conjunto em corte é imagem de um só ângulo: não gira nem anima. O mecanismo anima só em vista de cima, sem sombra entre as peças, com a luz girando junto e as válvulas paradas.
- Imagens de 1080 pixels de largura: numa tela de 1440 já há ampliação de cerca de 1,3×; acima de 2× amolecem, e o contorno fica levemente serrilhado a 3×. Imagens maiores custam memória (1440: × 1,8; 2160: × 4).
- Transparência por camada, não por peça. Peça escondida na mesma imagem não é alcançável, e as pequenas podem ser difíceis de tocar.
- Setas de fluxo ilustrativas; ainda não há volumes de fluido ([`22`](./22-DIRETRIZ-REFRIGERANTE.md) §3).

**Desempenho:** a meta de 120 FPS não está comprovada, e o custo das camadas transparentes não foi medido.

---

## 11. Decisões Técnicas e Respectivas Justificativas

Formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) (ADR-001 a ADR-023; 011: Parte 2; 012: *benchmarks* adiados; 013: integração com a `main`; 014: Parte 3; 015: V0.2 Parte 1; 016: gestos; 017: paisagem e equipamentos; 018: atualização dinâmica da cena; 019: modelo técnico; 020: cena versão 3; 021: toque e inspeção; 022: geometria única em CadQuery/OCCT; 023: tela em escala e cena versão 4). Aplicadas na V0.1 Parte 1:
- `dlopen` dinâmico de `libvulkan.so` e `dlsym` de ADPF (REV-01) — `minSdk 24` sem falha de carregamento;
- Kotlin `2.2.21` + `c++_shared` (REV-02), ELF 16 KB verificado (REV-03);
- Plugin opcional: a camada TypeScript cai no Canvas 2D se o plugin, a `.so` ou a ABI faltarem, ou em timeout de 3 s; opção manual de forçar Canvas 2D via `localStorage`;
- O simulador continua no Canvas 2D (`rendererReady=false`), também em GPUs Tier 3; só a PoC de laboratório desenha em Vulkan.

---

## 12. Hipóteses Ainda Não Validadas

1. Desempenho real do Canvas 2D no Galaxy S25 Ultra em QHD+ 120 Hz (Etapa 02A);
2. Detecção correta da Adreno 830 como Tier 3 no aparelho físico;
3. A PoC girar, ir para segundo plano e voltar sem falha no aparelho (abrir já foi confirmado);
4. Sentido correto da *pre-rotation* no aparelho (conferido só por pixels no computador);
5. Viabilidade de ≥ 118 FPS na PoC completa;
6. PSS combinado WebView + Vulkan com BLE ativo;
7. Comportamento térmico sustentado por 15 min;
8. Em multijanela no Android 7–9, a tela da PoC pode ficar preta enquanto o app está sem foco;
9. Recuperação da perda da GPU no *driver* da Adreno, aviso térmico do Android e avisos por `eventfd` no aparelho;
10. Efeito real da redução de ritmo na temperatura e na bateria.

---

## 13. Pendências e Riscos

- **Aviso de APK antigo, quarta reclamação do proprietário (2026-12-26), em aberto:** o app manda instalar um APK que ele tem como já instalado. Ver a última entrada do [`08`](./08-HISTORICO-ALTERACOES.md) antes de mexer; não responder só repetindo o aviso do app. Atualizações e Simulador passaram a usar a mesma regra (0.1.188).
- **Tela cheia com montagem sem medidas:** abria o desenho antigo sem aviso; corrigido no 0.1.188.
- **Fluido e escala ajustável:** proposta em [`26`](./26-REAVALIACAO-GRAFICA.md) §16, aguardando aprovação do proprietário. Não implementar antes.
- **Navegação por gestos em Vulkan (publicada no APK 0.1.188, PR 179, `82256fc`):** deslize passa de peça ou volta ao circuito inteiro. O proprietário testou em 2026-12-26 e relatou: "Funcionou". Sensibilidade, fluidez e FPS não foram detalhados nem medidos. O proprietário pediu para mexer só no Vulkan: o Canvas 2D fica como está.
- **Ao mudar `VERSAO_CENA`:** subir também `APK_COM_SIMULADOR_VULKAN` (`src/atualizacao/regras.ts`).
- **`apk.yml`:** não roda `auditar-apk.sh` antes de publicar; a proteção é a CI do PR. Depois da mudança do NDK e CMake, conferir se a branch `claude/publicar` (prévia do PR 23) se atualiza.
- **`REV-07`:** corrigida, salvo 08-B (soltar a *swapchain* em `onPause` na multijanela, a decidir com o aparelho). O relatório `13` está no PR 157, em rascunho.
- **2A, para quando houver aparelho e APK autorizados:** com a tela aberta, só o tema do aparelho muda a cena pela mão do usuário; o efeito completo só dá para ver com a 2B. O APK 0.1.182 não tem `updateScene`.
- **2A, ao integrar à `main`:** acrescentar a entrada em `novidades.ts` com o número do APK que sair; o *push* na `main` publica o APK.
- **2B.1, pendências:** nomes das sub-peças a confirmar com documentação; ventiladores, aletas, válvulas de serviço e lubrificação interna ainda fora do modelo; sem leitor em C++ ([`15`](./15-MODELO-TECNICO.md) §6).
- **Antes de qualquer integração à `main`:** a cena 4 exige motor novo. `APK_COM_SIMULADOR_VULKAN = 186` é provisório: trocar pelo número da montagem que sair. O último APK oficial é o 0.1.185: se o PR 177 for publicado antes, o 186 será um APK ainda com a cena 2 e o valor terá de ser maior. No APK atual (cena 2), as telas novas deixam de oferecer o botão do Vulkan até instalar o APK novo; o Canvas 2D segue. Entrada em `novidades.ts` obrigatória.
- **2B.2, para a 2B.4:** o compressor do Canvas tem ciclo próprio (válvulas pela pressão), diferente da tabela de `src/mecanismos/`; unificar.
- **2B.4-B, pendências:** teste no aparelho; nitidez das imagens (1080, 1440 ou 2160) a decidir depois dele; verificação da marca antes de distribuir ([`24`](./24-TEXTOS-INSPECAO.md) §4); entrada em `novidades.ts` e número do APK ao integrar.
- **2B.3, pendências:** destaque em moldura (opção A) escolhido pelo proprietário em 2026-12-25; tela nativa (cartão, voltar, leitor de tela) sem teste em execução; conferir no APK de teste a lista do [`08`](./08-HISTORICO-ALTERACOES.md) (entrada da 2B.3).
- **Antes da 2B.5:** ficha do equilíbrio de forças da VET, com fonte e aprovação.
- **Testes e *benchmarks* físicos:** adiados sem data (ADR-012); a 02B não pode ser aprovada e a Etapa 03 segue bloqueada.
- **Dois motores 3D:** mantidos por ora; decisão em aberto.
- **Segurança:** há uma pendência de segurança na publicação do APK, anterior a este projeto, comunicada ao proprietário em 2026-12-25; os detalhes não ficam no repositório público. Perguntar a ele antes de tratar de assinatura ou distribuição.
- **Riscos:** fragmentação de drivers (mitigada por AVP 2022, lista de bloqueio e Canvas 2D), aquecimento, tamanho do APK.

---

## 14. Próxima Ação Exata

**Atual (2026-12-26):** aguardar o proprietário conferir a vista definitiva do visor e do filtro e escolher a posição no circuito: ele decidiu por um trecho deitado, com três caminhos em imagem ([`27`](./27-VISOR-E-FILTRO.md) §2.1, §9.1 e §10). As etapas C a E só começam com autorização. O texto abaixo é da etapa anterior.

**Frente dos sete componentes:** válvula, bulbo e equalização publicados no APK 0.1.193. Próximo: prévia do separador de óleo, do acumulador e do reservatório na câmara fria ([`28`](./28-SETE-COMPONENTES.md) §7). O menu para ligar e desligar as peças fica com outra sessão, na branch `feat/menu-pecas-vulkan`.

**Testar o fluido novo no S25 Ultra, com o APK oficial 0.1.190**, publicado com autorização do proprietário.

Para quem assumir:

1. Ler este arquivo e o [`26`](./26-REAVALIACAO-GRAFICA.md) §16 e §17. Conferir `git fetch` e `git log`.
2. Conferir no aparelho: FPS e calor com o circuito inteiro e de perto, botões Estados e Tubos, legenda, deslize entre etapas, botão Voltar e troca de cenário com a legenda aberta.
3. Corrigir o que ele relatar. Outra publicação pede nova autorização.

Decidido por ele: equipamentos em escala; hermético como **opção selecionável**, sem mudar os perfis da BCCT; sem CFD nem motor científico novo.

**Decisões que ficam com o proprietário:**

1. Relato do teste no S25 Ultra e o que corrigir primeiro.
2. PR 157 (relatório da `REV-07`).
3. Uso do nome Danfoss Maneurop MTZ80-9VI, a verificar antes de distribuir ([`24`](./24-TEXTOS-INSPECAO.md) §4).

---

## 15. Instruções para Reprodução do Ambiente

```bash
git fetch origin && git checkout feat/simulador-vulkan && git merge origin/main
npm ci
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6" "platforms;android-37.0"   # Android SDK com cmdline-tools
sudo apt-get install -y mesa-vulkan-drivers vulkan-validationlayers libvulkan-dev glslc spirv-tools
npm test
cmake -S native -B native/build-host && cmake --build native/build-host && ctest --test-dir native/build-host
npm run android
cd android && ./gradlew assembleDebug
```

**Só em ambiente com rede restrita:** liberar `jitpack.io`. Se `repo.maven.apache.org` for bloqueado, salve fora do repositório como `mirror.init.gradle` e use `./gradlew -I mirror.init.gradle ...`:

```groovy
def troca = { repos ->
    repos.withType(org.gradle.api.artifacts.repositories.MavenArtifactRepository).configureEach { r ->
        if (r.url.toString().contains('repo.maven.apache.org')) r.url = 'https://maven-central.storage-download.googleapis.com/maven2/'
    }
}
beforeSettings { s -> troca(s.pluginManagement.repositories) }
allprojects { troca(buildscript.repositories); troca(repositories) }
```

**APK de teste** (só com autorização): `tools/simulador/apk-vulkan-teste.sh`, "Refrigeração Vulkan" (`.vulkanteste`), sempre com a mesma chave própria, que se pede ao proprietário; nunca gerar outra nem versionar.

---

## 16. Restrições e Autorizações Vigentes

Regras gerais de autorização em [`AGENTS.md`](../../AGENTS.md). Autorizações anteriores, já cumpridas: [`10`](./10-COORDENACAO-CHATGPT.md) §6 e [`08`](./08-HISTORICO-ALTERACOES.md).

**Sem autorização no momento:**
- V0.2 **2B.4-C a E**, **2B.5 a 2B.9** e **2C**, o Ao vivo no Vulkan em tela cheia ([`37`](./37-AO-VIVO-NO-VULKAN.md), opção B), partes seguintes da V0.1, renderização avançada, **Vulkan Compute**, 3D novo e **motores científicos**;
- merge na `main`, APK (de produção ou de teste) e Releases;
- alterar o `apk.yml`, ou o comportamento da BCCT, do BLE ou do Wear OS;
- reiniciar o projeto, simplificar a arquitetura ou descartar funcionalidades;
- sobrescrever documentação histórica.

---

## 17. Coordenação, Economia de Cotas e Transferência

Passagem entre IAs e escolha de modelo e esforço: [`10`](./10-COORDENACAO-CHATGPT.md) §8 e §10. Ler só o que a tarefa pede.
