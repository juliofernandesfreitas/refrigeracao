# 09 — Handoff (Registro Autocontido de Continuidade entre Agentes de IA)

> [!IMPORTANT]
> **LEITURA OBRIGATÓRIA PARA QUALQUER AGENTE (Google Antigravity, Claude Code, OpenAI Codex, ChatGPT, Gemini):**  
> Este arquivo foi redigido para permitir a continuidade integral do projeto utilizando **exclusivamente o repositório e a pasta `docs/simulador-vulkan/`**, sem depender de nenhum histórico de conversa anterior. **A pasta não existe na `main`**: ela está em `feat/simulador-vulkan` (seção 4). Antes de executar qualquer ação, leia este arquivo na íntegra e verifique a seção **16. Restrições e Autorizações Vigentes**.

---

## 1. Objetivo Geral do Projeto

Evoluir o simulador existente no aplicativo **Refrigeração** (`juliofernandesfreitas/refrigeracao`) para uma **plataforma modular gráfica, física, termodinâmica e computacional especializada em engenharia de refrigeração**, com alto potencial de expansão a longo prazo, utilizando **Motor Vulkan nativo customizado em C++20 / SPIR-V (Vulkan Graphics + Vulkan Compute) via Plugin Capacitor**, mantendo:
- Preservação integral de todas as funcionalidades do aplicativo atual (Diagnóstico, Equalizar, Controladores, Carga Térmica, Gravações, BLE Elitech LMG-10W e Testo 552, `InstrumentosService`, Wear OS em [`relogio/`](../../relogio/));
- Preservação integral da **BCCT** ([`src/core/`](../../src/core/), [`src/data/`](../../src/data/), [`docs/teoria/`](../teoria/)) como fonte científica soberana e independente da renderização;
- Preservação integral do simulador **Canvas 2D atual** ([`src/ui/simulador/canvas/`](../../src/ui/simulador/canvas/)) como fallback universal;
- Meta de **120 FPS ($8{,}33\text{ ms}$/quadro) em QHD+ (`3120 × 1440`) no Samsung Galaxy S25 Ultra (Snapdragon 8 Elite / Adreno 830)**, **condicionada à validação empírica em hardware real**.

---

## 2. Arquitetura Aprovada e Estratégia de Entregas Incrementais

- **Arquitetura aprovada:** **Alternativa C Refinada** ([`02-ARQUITETURA-VULKAN.md`](./02-ARQUITETURA-VULKAN.md)) — 7 motores especializados desacoplados (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom`, `gfx::render2d`, `gfx::render3d`), núcleo científico portátil C++20/WASM, Vulkan Graphics + Compute otimizado para TBDR/GMEM (12 MB na Adreno 830), bibliotecas consolidadas (`volk`, VMA, AGDK `SwappyVk`, GLM, `fastgltf`, `meshoptimizer`, `libktx`, `msdf-atlas-gen`, `SPIRV-Reflect`, Catch2), plugin Capacitor em Kotlin `2.2.21` + JNI `DirectByteBuffer` + `SurfaceView`, suporte a N0/N1/N2 e extensibilidade N3.
- **Estratégia de entregas incrementais ([`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md)):** **a primeira versão utilizável não dependerá da conclusão dos cinco motores científicos.**
  1. **Etapa 02A — Baseline Empírico** no Samsung Galaxy S25 Ultra físico ([`07-BENCHMARKS.md`](./07-BENCHMARKS.md));
  2. **V0.1 (Etapa 02B) — PoC Mínima Vulkan + Capacitor** (Plugin, Kotlin `2.2.21`, JNI, C++20, NDK r28+ 16 KB, CMake, `SurfaceView`, inicialização Vulkan, `capabilities()`, 2D + 3D mínimos TBDR/MSAA 4×, Compute 10k partículas, lifecycle, `SwappyVk`, ADPF via `dlsym`, `DEVICE_LOST`, fallback Canvas 2D, regressão zero BCCT/BLE/Wear OS — [`03-PLANO-IMPLEMENTACAO.md`](./03-PLANO-IMPLEMENTACAO.md));
  3. **V0.2 — Simulador 2D Vulkan utilizando a BCCT existente** *(primeira versão utilizável, sem depender dos 5 motores científicos em C++20)*;
  4. **V0.3 — Expansão gráfica 3D** (motor 3D PBR conectado inicialmente à BCCT existente);
  5. **V0.4 — Integração progressiva dos motores científicos** (`sci::thermo`, `sci::heat`, `sci::fluid`, `sci::numerics`, `sci::geom` + `ciclo-props.bin`);
  6. **V1.0 — Consolidação dos sete motores** (`sci::*` + `gfx::*`, parque 3D completo, gráficos $\log(P)\text{–}h$/$P\text{–}V$ e extensibilidade N3).

---

## 3. Etapa Atual e Última Atividade Concluída

- **Etapa atual:** V0.1 Partes 1, 2 e 3 e **V0.2 Parte 1** em `feat/simulador-vulkan`; sem teste em aparelho.
- **Última atividade concluída:** V0.2 Parte 1, o primeiro simulador Vulkan 2D a partir da BCCT, no Laboratório (ADR-015, [`08`](./08-HISTORICO-ALTERACOES.md)). Antes, as correções da `REV-07`; o relatório `13-REV-07.md` está no PR 157, em rascunho.
- **Em andamento, com o Antigravity:** ferramentas de medição ([`14`](./14-INSTRUCOES-ANTIGRAVITY.md)).
- **Depois disso (2026-12-25):** navegação por gestos e tela adaptativa (ADR-016), autorizada e concluída. Em seguida o proprietário pediu o APK de teste (`versionCode` 26122507, [`06`](./06-VALIDACAO-E-TESTES.md)); e relatou: "Gestos ficaram bons" (sem relato separado sobre paisagem, segundo plano ou desempenho).
- **Depois (2026-12-25):** paisagem alargada e condensador, evaporador e compressor alternativo semi-hermético redesenhados (ADR-017, cena versão 2), aprovados pelo proprietário sobre a prévia; **ainda sem APK**.
- **Próxima tarefa do Claude Code:** nenhuma autorizada. A Parte 2 da V0.2, as partes seguintes da V0.1 e outro APK dependem de autorização.
- **Adiado, não aprovado:** teste funcional do APK e *benchmarks* físicos (ADR-012).

---

## 4. Branch e Commit de Referência

- **Branch a usar:** `feat/simulador-vulkan`.
- **Checkpoint:** o commit de *merge* das correções da `REV-07` com `bd8e420` (V0.1 Parte 3, A-08 e cache de *pipeline*).
- **Contém** a `main` até `e2c1af1`. Os vínculos com ela dependem dos *merge commits*: nunca *squash* ou *rebase*.
- **CI:** aprovada em `bd8e420` ([execução 51725180803](https://github.com/juliofernandesfreitas/refrigeracao/actions/runs/51725180803)).
- **Branches anteriores** (`claude/zealous-maxwell-3om0h6` e `claude/simulador-integracao-main`): mantidas; não apagar sem autorização.

---

## 5. Arquivos Criados, Modificados ou Removidos

- **Integração:** ver a entrada correspondente em [`08-HISTORICO-ALTERACOES.md`](./08-HISTORICO-ALTERACOES.md); as Partes 1 e 2 estão nas entradas anteriores.
- **Parte 3:** lista na última entrada do [`08`](./08-HISTORICO-ALTERACOES.md).
- **BCCT, BLE, `InstrumentosService`, `relogio/` e `android/visualizador/`:** idênticos à `main`. O Canvas 2D ganhou só a propriedade `suspenso`; o `apk.yml`, só a etapa do NDK e do CMake.
- **Removidos:** nenhum.

---

## 6. Alterações Ainda Não Commitadas

- **Nenhuma** após o commit/push desta etapa.

---

## 7. Dependências e Versões

- **Web/App ([`package.json`](../../package.json)):** sem novas dependências npm. `preact ^10.29.8`, `typescript ^7.0.2`, `vite ^7.3.8`, `vitest ^5.1.2`, `@capacitor/core ^8.3.7`, `@capacitor/android ^8.3.7`, `@capacitor-community/bluetooth-le ^8.4.0`, `@capgo/capacitor-updater ^8.54.2`.
- **Android:** AGP `8.13.0`, Gradle `8.14.3`, **Kotlin `2.4.21`** (projeto Android; `relogio/` segue em `2.2.21`), `minSdk 24`, `targetSdk 36`, `compileSdk 37` em `:app` e `:visualizador` (instalar `platforms;android-37.0`), Java 21, Filament `1.81.1`.
- **Nativo:** Android NDK `28.2.13676358`, CMake `3.31.6`, `c++_shared`, C++20, `-fno-fast-math`, `-Wl,-z,max-page-size=16384`, ABI `arm64-v8a`. `volk` `vulkan-sdk-1.3.275.0` e VMA `v3.2.1` baixados pelo CMake com SHA-256; shaders por `glslc`/`spirv-opt` (do NDK no Android). `GLM` e `SwappyVk` previstos para as partes seguintes.
- **Instalados no ambiente remoto (VM):** `npm ci`, NDK e CMake via `sdkmanager`; `mesa-vulkan-drivers`, `vulkan-validationlayers`, `libvulkan-dev`, `glslc` e `spirv-tools` via `apt`.

---

## 8. Comandos Executados na Sessão

```bash
git merge origin/main                      # na branch de trabalho
npm ci && npm test && npm run android && node tools/html-offline/montar.mjs
cmake -S native -B native/build-host -DCMAKE_BUILD_TYPE=Debug && cmake --build native/build-host && ctest --test-dir native/build-host
sdkmanager "ndk;28.2.13676358" "cmake;3.31.6" "platforms;android-37.0"
cd android && LANG=C.UTF-8 ./gradlew assembleDebug assembleRelease testDebugUnitTest :visualizador:testReleaseUnitTest lintDebug
ANDROID_HOME=... tools/simulador/auditar-apk.sh android/app/build/outputs/apk/*/*.apk
```

---

## 9. Resultados dos Testes

- **Paisagem e equipamentos redesenhados (2026-12-25):** `ctest` 8/8 (também com ASan + UBSan), Vitest 1132, testes JVM, compilação nativa e *lint* aprovados; nada em aparelho.
- **Gestos e tela adaptativa (2026-12-25):** `ctest` 7/7 (também com ASan + UBSan), testes JVM 25/25, compilação nativa e *lint* aprovados; nada em aparelho. Detalhes em [`06`](./06-VALIDACAO-E-TESTES.md).
- **V0.2 Parte 1:** `ctest` 7/7 (também com ASan + UBSan), Vitest 1121, Gradle com *release*, *lint* e auditoria dos APKs aprovados; detalhes em [`06`](./06-VALIDACAO-E-TESTES.md).
- **Parte 3 (`ccb541a`):** `ctest` 5/5, *sanitizers* limpos, Vitest 1106, Gradle, lint e auditoria dos APKs aprovados; detalhes em [`06`](./06-VALIDACAO-E-TESTES.md). Execuções anteriores no mesmo documento.
- **Não comprovado:** instalação e execução em aparelho (inclusive em 32 bits), JNI, `SurfaceView`, gestos, rotação, segundo plano, visualizador 3D, BLE, Wear OS em campo, desempenho.

---

## 10. Erros Conhecidos

- R-01, G-01 e G-02 corrigidos ([`11`](./11-REVISAO-INDEPENDENTE.md)). A-01 a A-07 corrigidos na Parte 3 e A-08 em seguida. Em aberto: A-09 e A-10 ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §2).
- Os testes do visualizador exigem *locale* UTF-8 (`LANG=C.UTF-8`).
- Limitações conhecidas da PoC: se a GPU travar durante uma mudança de tamanho da janela, a tela congela até o *driver* responder, mas "Fechar" funciona; se o motor anterior nunca terminar, a PoC só reabre depois de reiniciar o app (`engine_busy`); o APK não empacota *Validation Layers*; o leitor de tela ainda alcança a WebView atrás da PoC.
- Avisos pré-existentes (não introduzidos): depreciações Kotlin do plugin BLE, `flatDir`, depreciações Gradle 9, *chunk* Vite > 500 kB.
- Corrigidos na Parte 1: mistura de cabeçalhos Bionic/glibc no teste de host; `./gradlew` deve ser executado dentro de `android/`.

---

## 11. Decisões Técnicas e Respectivas Justificativas

Formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) (ADR-001 a ADR-017; 011: Parte 2; 012: *benchmarks* adiados; 013: integração com a `main`; 014: Parte 3; 015: V0.2 Parte 1; 016: gestos; 017: paisagem e equipamentos). Aplicadas na V0.1 Parte 1:
- `dlopen` dinâmico de `libvulkan.so` e `dlsym` de ADPF (REV-01) — `minSdk 24` sem falha de carregamento;
- Kotlin `2.2.21` + `c++_shared` (REV-02), ELF 16 KB verificado (REV-03);
- Plugin opcional: a camada TypeScript cai no Canvas 2D se o plugin, a `.so` ou a ABI faltarem, ou em timeout de 3 s; opção manual de forçar Canvas 2D via `localStorage`;
- O simulador continua no Canvas 2D (`rendererReady=false`), também em GPUs Tier 3; só a PoC de laboratório desenha em Vulkan.

---

## 12. Hipóteses Ainda Não Validadas

1. Desempenho real do Canvas 2D no Galaxy S25 Ultra em QHD+ 120 Hz (Etapa 02A);
2. Detecção correta da Adreno 830 como Tier 3 no aparelho físico;
3. A PoC abrir, girar, ir para segundo plano e voltar sem falha no aparelho;
4. Sentido correto da *pre-rotation* no aparelho (conferido só por pixels no computador);
5. Viabilidade de ≥ 118 FPS na PoC completa;
6. PSS combinado WebView + Vulkan com BLE ativo;
7. Comportamento térmico sustentado por 15 min;
8. Em multijanela no Android 7–9, a tela da PoC pode ficar preta enquanto o app está sem foco;
9. Recuperação da perda da GPU no *driver* da Adreno, aviso térmico do Android e avisos por `eventfd` no aparelho;
10. Efeito real da redução de ritmo na temperatura e na bateria.

---

## 13. Pendências e Riscos

- **A-08 (obrigatória antes da `main`): corrigida** em `feat/simulador-vulkan`; o `apk.yml` ainda não rodou com a mudança, porque ele publica. No dia da integração à `main`:
  - o `apk.yml` mudou, então o Actions não consegue atualizar a branch `claude/publicar` (aviso no próprio arquivo): refazê-la à mão uma vez, senão a atualização pela prévia do PR 23 para sem alarme. O APK e a branch `atualizacoes` não dependem disso;
  - a validação e a publicação usam a mesma imagem (`ubuntu-latest`, hoje `ubuntu-26.04`);
  - o `apk.yml` não roda `auditar-apk.sh` antes de publicar; a proteção é a CI do PR;
- **`REV-07`:** corrigida, salvo 08-B (soltar a *swapchain* em `onPause` na multijanela, a decidir com o aparelho); 09 documentado (um `Engine` por vez);
- **Teste funcional** da PoC e do app integrado no Galaxy S25 Ultra: **adiado, não aprovado**;
- **Benchmarks físicos (02A e 02B):** adiados — a 02B não pode ser aprovada e a Etapa 03 segue bloqueada (ADR-012);
- **Dois motores 3D:** mantidos temporariamente; decisão definitiva em aberto;
- **`AGENTS.md` na `main`:** análise separada; não criar;
- **Partes seguintes da V0.1:** 3D, *compute*, `SwappyVk`, `APerformanceHint`;
- **Revisão do código da Parte 2 e da integração:** feita em 2026-12-25 ([`11`](./11-REVISAO-INDEPENDENTE.md)); R-02 corrigida, com o disparo por PR ainda não observado na prática (nenhum PR para a `main` foi aberto);
- **Segurança:** há uma pendência de segurança na publicação do APK, anterior a este projeto, comunicada ao proprietário em 2026-12-25; os detalhes não ficam no repositório público. Perguntar a ele antes de tratar de assinatura ou distribuição;
- **Riscos:** fragmentação de drivers (mitigada por AVP 2022 + blocklist + fallback), aquecimento (ADPF), tamanho do APK.

---

## 14. Próxima Ação Exata

0-A. **Gestos aprovados pelo proprietário** no `versionCode` 26122507. Quando puder, confirmar também a paisagem, o segundo plano e o botão "Centralizar" (ADR-016).
0-B. **Proprietário:** decidir se quer um APK de teste com a ADR-017 (o instalado, `versionCode` 26122507, não a tem) e, no aparelho, conferir a paisagem, o giro e as animações.
0. **Proprietário:** quando quiser, instalar um APK de teste (§15) e abrir Consulta → Simulador → "Abrir simulador em Vulkan (Lab)"; decidir sobre a Parte 2 da V0.2. O PR 159 (`feat/simulador-vulkan` → `main`, rascunho) **agora inclui a V0.2**.
1. **Antigravity:** ferramentas de medição, pelas instruções de [`14`](./14-INSTRUCOES-ANTIGRAVITY.md).
2. **Proprietário:** decidir sobre o PR 157 (só o relatório `13`).
3. **Proprietário:** decidir sobre a parte seguinte da V0.1, o teste no aparelho (sem data) e o critério A-10.
4. **Antes de qualquer merge na `main`:** providências do `apk.yml` (§13), CI verde, teste no aparelho, `REV-07` fechada e autorização expressa.

---

## 15. Instruções para Reprodução do Ambiente

```bash
git fetch origin && git checkout feat/simulador-vulkan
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

**APK de teste que instala ao lado do app atual** (compilação local; o sufixo `.teste` da `main` só vale no GitHub Actions). Salve como `poc-suffix.init.gradle`, rode `npm run android` e depois `VERSAO_NOME=poc-vulkan ./gradlew -I poc-suffix.init.gradle assembleDebug`:

```groovy
allprojects { p ->
    p.plugins.withId('com.android.application') {
        p.android.buildTypes.debug.applicationIdSuffix = '.poc'
    }
}
```

No app de teste, desligar a atualização automática: um pacote web mais novo da `main` esconderia o botão da PoC.

---

## 16. Restrições e Autorizações Vigentes

- **APK experimental (2026-12-25, autorizado):** "Refrigeração Vulkan" (`.vulkanteste`), sempre montado por `tools/simulador/apk-vulkan-teste.sh` com a **mesma chave própria** (pedir ao proprietário; nunca gerar outra nem versionar). Detalhes no [`08`](./08-HISTORICO-ALTERACOES.md). Não é o APK de produção.
- **AUTORIZADO:** documentação em `docs/simulador-vulkan/`; script de baseline 02A; **V0.1 — Partes 1 e 2** (ver ADR-011 sobre a autorização da Parte 2); **integração da `main` em branch de trabalho e CI de validação** (ADR-013), com commit, *push* e PR em rascunho; **revisão dos PRs 151 e 152** e **correção de G-01, G-02 e R-01** na branch do PR 152 (2026-12-25, concluídas, [`11`](./11-REVISAO-INDEPENDENTE.md)); **incorporação dos PRs 151 e 152 em `feat/simulador-vulkan`** com *merge commits* (2026-12-25, concluída); **R-02, V0.1 Parte 3 com as condições do proprietário e encaminhamento da `REV-07` e das ferramentas de medição ao Antigravity** (2026-12-25; R-02 e Parte 3 concluídas).
- **AUTORIZADO em 2026-12-25, concluído:** V0.2 Parte 1 (simulador 2D em Vulkan a partir da BCCT, no Laboratório).
- **AUTORIZADO em 2026-12-25, concluído:** corrigir a interface em paisagem e reformular a navegação por gestos (ADR-016). **Sem novo APK de distribuição, sem merge na `main`, sem Vulkan Compute nem 3D.** Depois o proprietário autorizou o APK experimental com essas mudanças (`versionCode` 26122507, gerado); outro exige nova autorização.
- **AUTORIZADO em 2026-12-25:** merge do PR 159 na `main` ("pode mesclar na versão final, não quero ter 2 app"), o que publica o APK oficial e a Release pelo `apk.yml`, ainda sem o desenho novo testado em aparelho. Vale para esta integração.
- **NÃO AUTORIZADO ATÉ NOVA AUTORIZAÇÃO EXPRESSA:**
  - partes seguintes da V0.2;
  - reiniciar o projeto, simplificar a arquitetura ou descartar funcionalidades;
  - partes seguintes da V0.1, renderização avançada, **Vulkan Compute**, **motores científicos**;
  - outros merges na `main`, outros APKs de produção e Releases;
  - alterar o `apk.yml` além da etapa do NDK e do CMake (autorizada e feita em 2026-12-25);
  - alterar comportamento da BCCT, BLE ou Wear OS;
  - sobrescrever documentação histórica;
  - inventar medições;
  - registrar credenciais ou segredos.
- **ADIADO PELO PROPRIETÁRIO:** benchmarks físicos (ADR-012) e teste funcional do APK no Galaxy S25 Ultra.
- **DECIDIDO:** manter os dois motores 3D por enquanto; não criar arquivos na `main`; sem merge automático.
- **ENCERRAMENTO (2026-12-25):** sem merges, sem Parte 3, sem novas implementações; PRs 151 e 152 em rascunho; revisão independente por outra IA. Depois disso, o proprietário autorizou a revisão (feita pelo Claude Code) e as correções; Em seguida autorizou incorporar os PRs 151 e 152 só em `feat/simulador-vulkan`; `main`, publicação de APK e exclusão de branches continuam sem autorização. A Parte 3 foi autorizada depois, no mesmo dia.

---

## 17. Coordenação, Economia de Cotas e Transferência

Tudo em [`10-COORDENACAO-CHATGPT.md`](./10-COORDENACAO-CHATGPT.md): decisões (§4), etapas (§5), autorizações (§6), benchmarks adiados (§7), modelo e esforço por tipo de tarefa (§8), próxima tarefa com instrução pronta (§9) e passagem entre ChatGPT, Gemini, Claude Code, Antigravity e Codex (§10).

Regra do proprietário: **nada essencial pode depender só do histórico de conversa de uma IA**; documentação em português, versionada no GitHub.
