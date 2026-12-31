# 06 — Estratégia de Validação e Registro de Testes

**Referência:** [`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md), [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md) e [`07-BENCHMARKS.md`](./07-BENCHMARKS.md)  
**Sequência atual:** Etapa 02A (Baseline) → Etapa 02B (PoC Vulkan) → Etapa 03 (5 Motores Científicos) → Etapas 04–07.  
**Status atual:** suítes da V0.1 e da integração com a `main` executadas no ambiente remoto; nenhuma validação em aparelho físico (histórico na seção 2).

---

## 1. Matriz Obrigatória de Validação (6 Camadas)

| Camada | Ferramenta / Ambiente | Critério Objetivo de Aprovação | Etapa de Ativação |
|---|---|---|---|
| **1. Regressão Integral do App & BCCT** | `npm test` (Vitest) + `npm run build` + Playwright HTML offline (`file://`) | 100% dos testes existentes passando (13 arquivos `tests/simulador-*.test.ts`, `saturacao.test.ts`, `diagnostico.test.ts`, `elitech.test.ts`, `testo552.test.ts`); 0 erros e 0 pedidos de rede no HTML offline | Todas as etapas (a partir de 02B) |
| **2. Validação da PoC Vulkan, Lifecycle & Resiliência** | Vulkan Validation Layers (debug) + `spirv-val` + `llvm-objdump` / `zipalign -c -P 16` + testes de estresse de lifecycle + `simulateDeviceLost()` | **0 erros/warnings** nas Validation Layers; alinhamento ELF **16 KB** aprovado em todas as `.so`; 20 ciclos abrir/fechar + 10 rotações + 5 bloqueios de tela com **0 crashes, 0 ANRs, delta PSS $\le 5\text{ MB}$**; `VK_ERROR_DEVICE_LOST` executando fallback limpo para Canvas 2D; `dlsym` ADPF sem falha em API 24–32 | **Etapa 02B** |
| **3. Coexistência BLE + Wear OS + Fallback** | S25 Ultra físico + **Elitech LMG-10W** (+ **Testo 552**) + **Galaxy Watch** + dispositivo legado/Web | Zero desconexões BLE induzidas pelo motor Vulkan; `InstrumentosService` mantendo gravação em tela bloqueada com 0% de uso GPU Vulkan; `RelogioPlugin` entregando pacotes ao Wear OS sem interrupção; fallback Canvas 2D automático em Web/PWA, HTML offline e aparelho sem AVP 2022 | **Etapas 02A e 02B+** |
| **4. Validação Empírica de Desempenho & Térmica (S25 Ultra)** | Perfetto (`ATrace` + *FrameTimeline*) + AGI + Snapdragon Profiler + `VkQueryPool` + `SwappyStats` + `dumpsys` | **02A:** Baseline real coletado (B0–B8). **02B:** $\ge 118\text{ FPS}$, P95 $\le 7{,}5\text{ ms}$, P99 $\le 8{,}33\text{ ms}$, 0 stores de MSAA/Depth em LPDDR5X, 0 pico de zoom $> 8{,}33\text{ ms}$, PSS PoC $\le +40\text{ MB}$ | **Etapas 02A, 02B, 04 e 05** |
| **5. Validação Científica & Numérica (`refrigeracao_sci_core`)** | `ctest` (Catch2 Host Linux com ASan/UBSan) + testes WASM | Paridade vs. [`saturacao.ts`](../../src/core/saturacao.ts) $\le 10^{-4}\text{ K}$ nos 26 fluidos; erro vs. CoolProp $< 0{,}3\%$ em $h, s$ e $< 0{,}005$ em $x_4$; conservação $|q_c - (q_e + w)|/q_c < 10^{-4}$; ODE de *hunting* estável por 10.000 passos; zero `NaN`/`Inf` | **Etapa 03+** |
| **6. Compatibilidade Multi-Dispositivo** | Dispositivo intermediário 60 Hz (AVP 2022) + dispositivo legado (API 24–29) | Execução estável em Tier 1–2 no intermediário e fallback Canvas 2D transparente no legado | **Etapas 02B, 04 e 05** |

---

## 2. Histórico de Execuções de Testes

| Data | Branch / Commit | Comando Executado | Resultado | Observações |
|---|---|---|---|---|
| 2026-12-24 | `feat/simulador-vulkan` (`f4e2b93` / base `3cd7f5e`) | *(Nenhuma execução de código — etapas exclusivamente documentais)* | N/A | Referência anterior registrada em [`docs/simulador-120hz.md`](../simulador-120hz.md): `npm test` com 44 arquivos / 500 testes passando. |

| 2026-12-25 | `claude/zealous-maxwell-3om0h6` (V0.1 Parte 2) | `ctest` (host, lavapipe + *Validation Layers*) | 4/4 aprovados | Lógica pura (161 verificações), desenho fora da tela (51), ciclo de vida do motor em superfície *headless* (79). Zero mensagens das camadas. Repetido com AddressSanitizer/UBSan (sem detecção de vazamentos) aprovado; com ThreadSanitizer e LeakSanitizer os relatos apontaram só o driver lavapipe e a camada de validação. ASan/UBSan repetidos sobre o código final; ThreadSanitizer e LeakSanitizer são de antes dos ajustes finais (remoção de um *callback* sem uso no motor e *shader*). |
| 2026-12-25 | idem | `npm test`, `npm run build`, `node tools/html-offline/montar.mjs` | 77 arquivos / 960 testes; build e HTML offline aprovados | 4 testes novos da ponte. O HTML offline foi montado, sem a verificação com Playwright da camada 1. |
| 2026-12-25 | idem | `./gradlew assembleDebug assembleRelease testDebugUnitTest lintDebug` | BUILD SUCCESSFUL; 1 teste unitário Android; lint sem itens novos | `.spv` nos dois APKs; todas as `.so` com `LOAD` alinhado a 16 KB; `zipalign -c -P 16 4` aprovado; sem `libvulkan.so` no `NEEDED`. **Não executado em aparelho nem em emulador.** |

| 2026-12-25 | `claude/simulador-integracao-main` (integração com a `main`, `dd8d55f`) | `npm test`, `npm run android`, `montar.mjs`, `ctest` | 88 arquivos / 1104 testes; HTML offline montado; `ctest` 4/4 | *Sanitizers* não repetidos: o código nativo do simulador não mudou na integração. |
| 2026-12-25 | idem | `./gradlew assembleDebug assembleRelease testDebugUnitTest :visualizador:testReleaseUnitTest lintDebug` | BUILD SUCCESSFUL; `:app` 1 teste; visualizador 32 (debug) e 32 (release); lint sem itens novos (6 erros antigos ocultos por *baseline*) | Na primeira execução, `ZipSeguroTest.nomesComAcentoDoWindowsAntigo` **falhou**: o contêiner usava *locale* POSIX. Com `LANG=C.UTF-8` passou. |
| 2026-12-25 | idem | `tools/simulador/auditar-apk.sh` e comparação com APK só da `main` | Aprovada: 12 `.so` de 64 bits com 16 KB em cada APK; mesmas permissões, SDKs e componentes da `main` | A comparação achou o APK integrado sem `armeabi-v7a`/`x86`/`x86_64`; corrigido em `ecfec5c`. O script reprova um APK sem `armeabi-v7a`. **Nada executado em aparelho ou emulador.** |

| 2026-12-25 | idem (`f74f617`), GitHub Actions `ubuntu-24.04` | `.github/workflows/simulador.yml` | **Aprovado** | Primeira execução completa: testes web, `ctest` 4/4, HTML offline, `assembleDebug`/`assembleRelease`, testes unitários, lint e auditoria dos APKs. Sem aparelho. Nova execução em `687c5bd` (só documentação): **aprovada**. |

*(Atualizar esta tabela obrigatoriamente a cada execução de testes a partir das Etapas 02A e 02B.)*

---

## Revisão de 2026-12-25 — ThreadSanitizer

`vk_engine_surface_test` compilado com `-fsanitize=thread` fora do repositório: 3 execuções, 79/79, sem avisos. O driver (`libvulkan_lvp`), as *Validation Layers* e o LLVM não são instrumentados: os acessos feitos de dentro deles foram suprimidos (`called_from_lib`) e as bibliotecas, mantidas carregadas por `LD_PRELOAD`. Sem supressão, os 204 avisos das 3 execuções passavam todos por essas bibliotecas. Não cobre JNI nem Android.

## Correções de 2026-12-25 (G-01, G-02, R-01)

Testes que falharam antes e passam depois: falhas injetadas em `vkGetSwapchainImagesKHR` e p95 publicado pelo motor (`vk_engine_surface_test`, 119/119), `vk_engine_logic_test` e `ActivityPodeReceberPocTest` (JVM, `testDebugUnitTest`). `ctest` 4/4 também com ASan/UBSan (`detect_leaks=0`). Validação completa e CI: [`11`](./11-REVISAO-INDEPENDENTE.md) §4.

## Parte 3 de 2026-12-25 (`ccb541a`)

| Verificação | Resultado |
|---|---|
| `ctest` (lavapipe + *Validation Layers*) | 5/5: lógica 184, desenho 51, superfície 126 e recuperação **241** verificações; zero mensagens das camadas |
| Falhas injetadas | perda em cerca, aquisição, envio e apresentação; em pausa; em segundo plano; durante a recuperação; segunda perda; GPU presa; falta de memória; janela perdida |
| Encerramento com a GPU presa (espera simulada de 1,5 s) | quem chama volta no limite de 250 ms; a janela só é solta no fim; uma espera em vez de duas |
| Medidas desligadas | 0 `VkQueryPool` criados e 0 `vkCmdWriteTimestamp`, por contagem de chamadas |
| Teste adversarial | 12 rodadas de 60 comandos em ordem aleatória, com falhas no meio: sem travamento e sem janela retida |
| Três cópias do teste de recuperação ao mesmo tempo | 241/241 em cada uma |
| ASan, UBSan e LeakSanitizer | sem erros nem vazamentos, com o *driver* mantido carregado (`LD_PRELOAD`); sem isso, o relatório acusa blocos do próprio *driver* |
| ThreadSanitizer | 0 avisos com os acessos do `lavapipe`, das *Validation Layers* e da `libLLVM` suprimidos; uma corrida proposital, com as mesmas supressões, é detectada |
| Vitest | 88 arquivos / 1106 testes |
| Canvas no Chromium, com ponte nativa simulada | com a PoC aberta: 0 quadros agendados e 0 desenhos em 1 s (antes e depois: 60 quadros); zoom de 164% e cartão aberto preservados; redesenho correto após mudar o tamanho da janela; idem com "menos movimento". Conferência avulsa, fora do repositório |
| Gradle | `assembleDebug`, `assembleRelease`, `testDebugUnitTest` (`:app`: 8), `:visualizador:testReleaseUnitTest` e `lintDebug`: aprovados |
| Auditoria dos APKs | aprovada; reprova o APK de depuração renomeado para *release* e o contrário |
| CI (`simulador.yml`) | aprovada em `ccb541a` ([execução 51719827500](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51719827500)) |

O teste de "sair da pausa devolve a taxa cheia" passou na primeira escrita mesmo sem a correção; foi refeito até falhar sem ela.

**Não verificado:** JNI, `eventfd` no `Looper`, `SurfaceView`, aviso térmico e recuperação na Adreno. A camada JNI/Kotlin só foi compilada e passou no lint; nada rodou em aparelho ou emulador.

## A-08 de 2026-12-25 — etapa do NDK e do CMake no `apk.yml`

O comando foi extraído do próprio `apk.yml` e executado no computador, em SDKs vazios.

| Ensaio | Resultado |
|---|---|
| Ferramentas do SDK 12.0 (imagem `ubuntu-24.04`) e 20.0 (`ubuntu-26.04`) | instaladas as duas versões exatas |
| Versão inexistente; máquina sem rede | a etapa falha (código 1) e o workflow para antes de publicar |
| `assembleRelease` **sem** NDK e CMake, *download* automático desligado | falha: "NDK not configured" |
| `assembleRelease` só com o que a etapa instalou, *download* automático desligado | aprovado; auditoria do APK aprovada |
| Vitest | 89 arquivos / 1109 testes |

**Não verificado:** o `apk.yml` no GitHub, a compilação em `ubuntu-26.04` e a assinatura do app (o ensaio usou a chave de depuração).

## Validação em `ubuntu-latest` de 2026-12-25 (`bd8e420`)

| Verificação | Resultado |
|---|---|
| Primeira execução no `ubuntu-26.04` ([51724405630](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51724405630)) | **reprovada**: 2 verificações do cache de *pipeline* (causa em [`08`](./08-HISTORICO-ALTERACOES.md)) |
| Reprodução em Ubuntu 26.04.1 no ambiente remoto | mesmas 2 falhas antes; superfície 126/126 e recuperação 248/248 depois |
| Ubuntu 24.04 | `ctest` 5/5 |
| ASan/UBSan e ThreadSanitizer (superfície e recuperação) | sem avisos, nas condições da Parte 3 |
| CI no `ubuntu-26.04` | **aprovada** em todas as etapas, inclusive `assembleRelease` e auditoria dos APKs ([51725180803](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51725180803)) |

## Correções da `REV-07` (2026-12-25)

Linux com `lavapipe` e *Validation Layers*: `ctest` 5/5, repetido 5 vezes sem falha; 5/5 com ASan + UBSan (`detect_leaks=0`); Vitest 1107 (1111 após o *merge* com `06ebe00`); `tsc --noEmit` limpo. Kotlin e JNI: compilação conferida só pela CI. Nada foi testado em aparelho.

## V0.2 Parte 1 (2026-12-25)

Computador (Linux, `lavapipe`, *Validation Layers*). **Nada foi executado em aparelho ou emulador.**

| Verificação | Resultado |
|---|---|
| Vitest | 90 arquivos / 1121 testes; `tsc --noEmit` limpo |
| `ctest` | 7/7, sem mensagens de validação; 7/7 também com ASan + UBSan (`detect_leaks=0`) |
| Desenho da cena (`vk_scene_render_test`) | referência e três cenários gerados pelo TypeScript (falta de gás, condensador sujo no tema escuro, retorno de líquido): fundo do tema, cor do fluido em ≥ 95% dos tubos descobertos, texto, animação e *pre-rotation* 90/180/270 |
| Gradle | `assembleDebug`, `assembleRelease`, `testDebugUnitTest`, `lintDebug` e `:visualizador:testReleaseUnitTest` aprovados |
| `auditar-apk.sh` (depuração e *release*) | aprovada; quatro *shaders* no APK, motor só `arm64-v8a` |
| HTML offline | montado |
| App no Chromium com ponte nativa simulada | o botão aparece, envia a cena de "Falta de gás" (60 KB) sem erro de página, e o renderizador nativo desenha os mesmos bytes |

**Não verificado:** JNI e Kotlin em execução (só compilação e *lint*), abrir a tela no Galaxy S25 Ultra, gestos, rotação, legibilidade do texto na tela do aparelho e desempenho.

## APK experimental no celular (2026-12-25)

Relato do proprietário sobre o APK `versionCode` 26122506 (commit `c0fe4fc`): **"instalou e abriu"**. Em seguida, sobre a tela "Abrir simulador em Vulkan (Lab)": **"desenhou o circuito"** (primeira execução do motor Vulkan em aparelho relatada). Ainda sem relato sobre fluxo animado, legibilidade, gestos, rotação, segundo plano, "Fechar" e desempenho; nada disso conta como verificado.

### Duas gravações de tela enviadas pelo proprietário (2026-12-25, `versionCode` 26122506)

Observado em quadros extraídos dos vídeos (cenário "Câmara Fria de Resfriados · Normal"):

- circuito desenhado, fluxo e ventiladores animados, textos nítidos com zoom, arrasto, "Medidas" e "Fechar" funcionando;
- "Teste PoC Vulkan" também desenhou;
- leituras mostradas pelo próprio app em retrato (não é *benchmark* controlado, e havia gravação de tela): 120 FPS a 120 Hz, 1440×3120, CPU 0,10–0,14 ms, GPU 0,54–0,58 ms, quadros atrasados 0,0–0,8 %;
- **defeito:** deitado (3120×1440, giro 90°), o título e o painel de medidas cobrem o condensador, o tanque e o filtro, e os botões cobrem o evaporador;
- não observado: ida para a tela inicial e retorno.


## Navegação por gestos e tela adaptativa (2026-12-25)

Testes escritos antes da implementação e vistos falhar. Linux com `lavapipe`; Android só compilado e testado na JVM.

| Verificação | Resultado |
|---|---|
| `ctest` (câmera: área livre, pinça ancorada, folga, giro; inércia e animações; motor: movimento autônomo, segundo plano, área livre, toque no mesmo quadro; desenho fora das margens) | 7/7; 7/7 também com ASan + UBSan (`detect_leaks=0`) |
| `testDebugUnitTest` (gestos: 12; disposição da tela: 5; anteriores: 8) | 25/25 |
| `externalNativeBuildDebug`/`Release`, `compileReleaseKotlin`, `lintDebug` | aprovados; seis funções JNI novas presentes na `.so` `arm64-v8a` |
| Prévia renderizada no computador (cena de referência, 1440×3120 e 3120×1440) | circuito fora das áreas de título e botões; botões e título desenhados de forma aproximada |

**Não verificado:** tudo o que depende de aparelho — sensação dos gestos, latência percebida, inércia, disposição real dos botões, barras do sistema, giro, gestos do sistema cancelando o toque e a meta de 120 FPS (não houve nova medição). Nenhum APK de distribuição foi gerado.

### APK experimental com os gestos (2026-12-25, `versionCode` 26122507)

Pedido pelo proprietário depois do relatório acima. Montado de `fef3227` por `tools/simulador/apk-vulkan-teste.sh V0.2-Parte1`. Conferido no computador: `applicationId` `.vulkanteste`, nome "Refrigeração Vulkan", mesmo certificado do `versionCode` 26122506 (atualiza por cima), funções JNI novas na `.so` `arm64-v8a`, `auditar-apk.sh` aprovada. SHA-256 do arquivo: `89b18a32bec014629fd9379c346ffb1492eccff70a9595da8f60df0ab0a4dcae`. **Aguarda teste no aparelho.**

**Relato do proprietário (2026-12-25), em resposta à entrega do `versionCode` 26122507:** "Gestos ficaram bons". Não houve relato separado sobre paisagem, segundo plano, "Centralizar" nem medições; esses itens continuam sem confirmação em aparelho.


## Paisagem alargada e equipamentos redesenhados (2026-12-25)

Testes escritos antes da implementação e vistos falhar. Linux com `lavapipe`; Android compilado e testado na JVM.

| Verificação | Resultado |
|---|---|
| Vitest (`npm test`): arranjo de paisagem, um e dois ventiladores, marcas do compressor, rótulos sem sobreposição em todos os equipamentos, cenários e posições, contorno de alerta, pedido com as duas cenas | 1132/1132; `tsc` e `vite build` aprovados |
| `ctest` (inclui cada movimento novo do *shader* em instantes conhecidos, a cena de paisagem desenhada e a troca de cena ao girar, também depois de reanexar a superfície) | 8/8; 8/8 também com ASan + UBSan (`detect_leaks=0`) |
| `testDebugUnitTest`, `externalNativeBuildDebug`/`Release`, `compileReleaseKotlin`, `lintDebug` | aprovados |
| Prévia renderizada no computador pelo código real (paisagem e retrato, temas escuro e claro, seis equipamentos, cenários com alerta) | conferida a olho e enviada ao proprietário |

**Não verificado:** tudo o que depende de aparelho — a paisagem real, a fluidez das animações, a troca de cena ao girar, o consumo e a temperatura. Nenhum APK foi gerado.


---

## V0.2 2A — atualização dinâmica da cena (2026-12-25)

Ambiente: contêiner remoto, lavapipe com *Validation Layers*. **Nada executado em aparelho ou emulador.**

| Verificação | Resultado |
|---|---|
| `npm test` | 1242/1242 |
| `ctest` (host) | 8/8, sem mensagens das *Validation Layers* |
| `npm run android` e `montar.mjs` | Concluídos |
| `./gradlew :app:compileDebugKotlin :app:externalNativeBuildDebug :app:testDebugUnitTest` (espelho do Maven Central, [`09`](./09-HANDOFF.md) §15) | Aprovado, 25 testes; **nenhum APK montado** |
| `llvm-nm` na `.so` | `nativePocUpdateScene` exportada |
| Navegador com a ponte do Capacitor imitada | Cenário e tema novos enviados; igual não reenviado; rejeição sem erro; nada depois de fechar |

O que os testes novos cobrem:

- imagem idêntica entre trocar a cena no mesmo desenho (menor, maior que o *buffer*, original) e desenhar do zero;
- uma só montagem do *pipeline* depois de mais de 100 trocas, com quadros em voo;
- zoom e posição iguais antes e depois; pausado redesenha e volta a parar;
- troca antes da superfície, deitado, em segundo plano e sem superfície;
- giro que chega junto com a cena (o teste falha sem a correção no laço do motor);
- ponte: um envio por vez, só o mais novo, APK sem `updateScene`, nada depois de fechar.

**Não verificado:** aparelho real, desempenho e a recuperação de uma GPU perdida no instante da troca (só leitura de código).
## V0.2 2B.1 — modelo técnico (2026-12-25)

Ambiente: contêiner remoto. **Nada executado em aparelho ou emulador.** Só os testes relevantes, a pedido do proprietário.

| Verificação | Resultado |
|---|---|
| `npx vitest run tests/modelo-tecnico.test.ts tests/simulador` | 339/339 (16 arquivos) |
| `npx tsc --noEmit` e `npm run build` | Aprovados |
| `git diff` em `src/core/`, `src/data/`, `native/`, `android/` | Vazio |

Os testes do modelo cobrem: esquema e topologia em 144 montagens (6 equipamentos × 6 expansões × 4 conjuntos de acessórios) e nas 21 combinações de compressor × 5 expansões; identificadores congelados; equalização, VEE, distribuidor e coletor, ramal aberto e percursos de óleo; alertas iguais aos do estado do circuito; origem das grandezas; e que toda peça tocável do Canvas tem identificador.

**Não executado:** a suíte inteira (`npm test`), `ctest` e Gradle — nenhum código deles mudou; a CI roda no *push*.

## V0.2 2B.2 — cena versão 3 (2026-12-25)

Ambiente: contêiner remoto, Vulkan por *software* (lavapipe). **Nada executado em aparelho ou emulador.**

| Verificação | Resultado |
|---|---|
| `npm test` | 1292/1292 (99 arquivos) |
| `npm run build` | Aprovado |
| `ctest` (host) | 8/8 |
| Comparação de pixels com a versão 2 | 48 cenas (6 equipamentos × 4 cenários × retrato e paisagem) × 6 instantes, sem mensagens das *Validation Layers* |
| `git diff` em `src/core/`, `src/data/` e no Canvas 2D | Vazio |

**Comparação de pixels:** em t = 0, todos os pixels iguais. Nos outros cinco instantes, 77 120 de 510 312 960 pixels diferem (0,015% do total), no máximo 7/255, em 16 das 48 cenas. A causa atribuída é a interpolação da tabela no lugar da conta direta nas peças móveis do compressor; não foi conferido pixel a pixel que só elas diferem.

Os testes novos cobrem: formas, partes, áreas e movimentos da cena; peças tocáveis do Canvas com área; *layout* binário; recusa de índices e tipos inválidos; arco, quadrilátero, caixa girada, acabamentos, movimentos por tabela, giro e percurso de quadrilátero.

**Não executado:** montagem do Android (a CI faz no *push*), aparelho real, desempenho (inclusive o custo do *buffer* e do *fragment shader* maior) e a aparência dos acabamentos novos em uma tela real: nenhum desenho do app os usa ainda.

---

## V0.2 2B.3 — toque e inspeção (2026-12-25)

Ambiente: contêiner remoto, Vulkan por *software* (lavapipe). **Nada executado em aparelho ou emulador.**

| Verificação | Resultado |
|---|---|
| `npm test` | 1311/1311 (100 arquivos) |
| `npm run build` | Aprovado |
| `ctest` (host) | 8/8 |
| `:app:testDebugUnitTest lintDebug assembleDebug` | Aprovado; lint sem aviso novo |
| `git diff` em `src/core/`, `src/data/` e `docs/teoria/` | Vazio |

Os testes novos cobrem: peça sob o ponto (menor área, folga, fora de tudo); moldura no tema claro e escuro e com a mesma espessura em zoom 1 e 4; toque com zoom e deslocamento, depois de giro e de troca de cena; duplo toque sem escolher; inspeção guardando e devolvendo o enquadramento; PoC sem peças; toque simples, duplo, arrasto e cancelamento no Kotlin; posição do cartão em retrato e paisagem; cartão de toda peça tocável em 6 equipamentos e todos os cenários; cena de inspeção nos dois arranjos; eventos da ponte.

**Não executado nesta sessão:** `assembleRelease` (a CI faz no *push*), a tela nativa em si (cartão, botões e voltar só foram compilados), leitor de tela, aparelho real e desempenho. A prévia enviada ao proprietário usa o renderizador real para o desenho; o cartão nela é uma simulação em HTML.

---

## APK de teste da V0.2 2A a 2B.3 (2026-12-25)

Autorizado pelo proprietário. Montado de `00e3cd9` por `tools/simulador/apk-vulkan-teste.sh V0.2-Parte2B3`.

| Item | Valor |
|---|---|
| Arquivo | `Refrigeração-Vulkan-V0.2-Parte2B3-TESTE.apk` (50 MB) |
| Versão | `versionCode` 26122519, `versionName` 0.2.26122519 |
| `applicationId` | `app.refrigeracao.campo.vulkanteste`, nome "Refrigeração Vulkan" |
| Certificado | mesmo dos anteriores (SHA-256 `b5b57f1f…6190a`), assinatura v2 |
| SHA-256 do arquivo | `3140f708b5f8f82272cc64056942c475ed53093fc7b7e9a9605618b6bd79516d` |

Conferido no computador: identificador, versão, certificado, as cinco funções JNI da 2B.3 na `.so` `arm64-v8a`, textos do cartão no pacote web e `auditar-apk.sh` aprovada. A cena é a versão 3 na web e no motor, e o app de teste não se atualiza pela `main`. **Não instalado em aparelho por nós.**

**Roteiro de teste no aparelho:**

1. Instalar por cima do "Refrigeração Vulkan" anterior, sem desinstalar; o app oficial não muda.
2. Consulta → Simulador → "Abrir simulador em Vulkan (Lab)": desenho e movimento do compressor.
3. Tocar em compressor, condensador, filtro, VET, bulbo, pressostato e SH/SC: moldura e cartão; tocar fora fecha.
4. Duplo toque dá zoom sem abrir cartão; arrasto e pinça não selecionam; com zoom, o toque continua certo.
5. "Inspecionar" e "Voltar ao circuito"; voltar do Android: cartão, inspeção, tela.
6. Girar com cartão e com inspeção abertos; "Centralizar"; ir para segundo plano e voltar.
7. Mudar equipamento e cenário e reabrir; ligar "Explicar ao Cliente" e tocar numa peça.

---

## Retorno do aparelho (26122519) e correção do giro (2026-12-25)

O proprietário testou no Galaxy S25 Ultra e relatou que quase tudo funcionou. **Falha:** ao virar para a horizontal, o desenho às vezes ficava esticado na largura e achatado, por baixo dos botões; virar de novo corrigia, e a falha voltava em outra virada.

**Causa mais provável:** o motor usava o `currentExtent` do Vulkan como tamanho da janela. Se o Android ainda informava o tamanho antigo logo após o giro, a imagem era criada na medida da tela em pé e nada pedia outra depois (o Android não avisa diferença só de tamanho). A captura é compatível: margens não aplicadas e proporção de retrato esticada.

**Correção:** `rhi::surfaceState` passa a usar o tamanho informado pela tela (`surfaceChanged`). Teste `rotationWithStaleSystemSize` em `vk_engine_surface_test`: falhou antes e passou depois; `ctest` 8/8. O trecho é o mesmo do app oficial na `main`, que não recebeu a correção.

**Não verificado no aparelho:** depende de um novo APK de teste. Se a falha aparecer no 26122519, "Medidas" mostra o tamanho usado pelo motor; `1440×3120` com o aparelho deitado confirma a causa.

---

## APK de teste com a correção do giro (2026-12-25)

Autorizado pelo proprietário. Montado de `624d50c` por `tools/simulador/apk-vulkan-teste.sh V0.2-Parte2B3-giro`.

| Item | Valor |
|---|---|
| Arquivo | `Refrigeração-Vulkan-V0.2-Parte2B3-giro-TESTE.apk` (50 MB) |
| Versão | `versionCode` 26122520, `versionName` 0.2.26122520 |
| `applicationId` | `app.refrigeracao.campo.vulkanteste` |
| Certificado | o mesmo (SHA-256 `b5b57f1f…6190a`) |
| SHA-256 do arquivo | `873c2834fdb621082c8b457684fd0d75f84a56754b1c20f666cc226c6d8ed44f` |

Conferido no computador: identificador, versão, certificado, `.so` `arm64-v8a` diferente da do 26122519 e `auditar-apk.sh` aprovada. **Não instalado em aparelho por nós.**

**Teste no aparelho:** abrir o simulador em Vulkan e virar entre vertical e horizontal várias vezes, inclusive rápido, com cartão e com inspeção abertos, e voltando do segundo plano. O desenho não pode esticar nem passar por baixo dos botões; se passar, tocar em "Medidas" e enviar a captura.

---

## Giro confirmado no aparelho (2026-12-25)

Depois de receber o APK de teste 26122520 e o roteiro do giro, o proprietário relatou: "deu certo". O desenho esticado ao virar o aparelho fica dado por corrigido na `feat/simulador-vulkan`. O relato não detalha item por item do roteiro, e o desempenho não foi medido. O app oficial (`main`) segue sem a correção.

---

## APK de teste da 2B.4-B (2026-12-25)

Autorizado pelo proprietário (APK e leitura da chave). Montado de `69978ba` por `tools/simulador/apk-vulkan-teste.sh V0.2-Parte2B4B`.

| Item | Valor |
|---|---|
| Arquivo | `Refrigeração-Vulkan-V0.2-Parte2B4B-TESTE.apk` |
| Versão | `versionCode` 26122523, `versionName` 0.2.26122523 |
| `applicationId` | `app.refrigeracao.campo.vulkanteste` |
| Certificado | o mesmo (SHA-256 `b5b57f1f…6190a`), assinatura v2 |
| SHA-256 do arquivo | `ec8b7b1fa2fafd11e9542f58b7c9a70f4180f0b0844c96bba7f0e3ace3b0e8ab` |

Conferido no computador: identificador, versão, certificado, imagens da vista, funções JNI novas, texto do botão no pacote web e `auditar-apk.sh` aprovada. **Não instalado em aparelho por nós.** Uso só para teste do proprietário; a marca segue a verificar antes de distribuir ([`24`](24-TEXTOS-INSPECAO.md) §4).

**Roteiro no aparelho:**

1. Instalar por cima do "Refrigeração Vulkan", sem desinstalar.
2. Simulador em Vulkan → tocar no compressor → "Ver por dentro (modelo de referência)".
3. Tocar em peças: contorno, etiquetas de origem legíveis, fontes e "Aprofundar".
4. "Ver mecanismo"/"Ver conjunto", "Pausar", "Ocultar setas" e a barra de opacidade.
5. Zoom, arrasto, giro da tela (vista e cartão abertos), segundo plano e "Voltar ao circuito".
6. "Inspecionar" do compressor continua como antes.

---

## Conferência na passagem de coordenação (2026-12-26)

Sobre `ff88893`, cujo código é o de `69978ba` (o do APK 26122523). Nenhum código mudou.

| Verificação | Resultado |
|---|---|
| `npm test` | 1320/1320 (101 arquivos) |
| CI `simulador.yml` | aprovada: [51866336727](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51866336727) e [51866339252](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51866339252) |
| `npm run build` e `ctest` 9/9 | de 2026-12-25; não repetidos |

**Não verificado:** a 2B.4-B em aparelho. Não havia relato sobre o APK 26122523 até este registro. **Relato de 2026-12-26:** testado pelo proprietário no S25 Ultra; não satisfez na qualidade gráfica e na apresentação do compressor ([`26`](26-REAVALIACAO-GRAFICA.md)). Desempenho não relatado.
