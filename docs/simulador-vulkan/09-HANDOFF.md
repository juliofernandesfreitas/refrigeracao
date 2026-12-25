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

- **Está na `main` e no app oficial:** V0.1 Partes 1 a 3 e V0.2 Parte 1 (simulador 2D em Vulkan no Laboratório: Consulta → Simulador → "Abrir simulador em Vulkan (Lab)"), gestos (ADR-016), paisagem e equipamentos redesenhados (ADR-017, cena versão 2) e o aviso de APK antigo.
- **Confirmado em aparelho (relato do proprietário, 2026-12-25):** com o APK 0.1.182 e as telas 0.1.183, o botão aparece e o simulador abre em tela cheia. Sem relato de desempenho.
- **Última entrega no app:** PR 173, Atualizações diz quando o APK está em dia (0.1.184).
- **Última implementação (só em `feat/simulador-vulkan`):** V0.2 **2A**, atualização dinâmica da cena (ADR-018, 2026-12-25). Sem teste em aparelho.
- **Prioridade (2026-12-25):** modo Ao vivo no Vulkan **adiado sem data**; Parte 2 dividida em 2A, 2B (interação com os componentes) e 2C (integração, refinamento e validação final), cronograma em [`03`](./03-PLANO-IMPLEMENTACAO.md) §1.1.
- **2B:** o proprietário aprovou as nove entregas do [plano](./planos/2026-12-25-v02-parte2b.md) (2026-12-25). **2B.1 implementada** em `feat/simulador-vulkan`: modelo técnico em `src/modelo-tecnico/` ([`15`](./15-MODELO-TECNICO.md), ADR-019). O app ainda não o usa. **2B.2 implementada**: cena versão 3 ([`16`](./16-CENA-VULKAN.md), ADR-020), só na branch; o app publicado segue na versão 2. **2B.3 implementada**: toque, destaque, cartão e inspeção ([`17`](./17-TOQUE-E-INSPECAO.md), ADR-021), só na branch, sem teste em aparelho. Da **2B.4** foram feitas a análise A1 ([`18`](./18-COMPRESSOR-MTZ80-9VI.md)) e a concepção mecânica A2 ([`19`](./19-CONCEPCAO-MECANICA-MTZ80.md)), ambas sem código, e a A3 com três propostas visuais ([`21`](./21-PROPOSTAS-VISUAIS-A3.md)) e a metodologia CadQuery/OCCT/Blender em [`modelagem/`](../../modelagem/) ([`20`](./20-METODOLOGIA-GEOMETRICA.md), ADR-022), sem código do app; 2B.5 a 2B.9 não iniciadas.
- **2B.4-B (2026-12-25):** prévia aprovada ([`23`](./23-PREVIA-2B4B.md)). No motor, só na branch: imagens em camadas, identificação por pixel, contorno, arquivo de vista e ciclo de vida ([`25`](./25-VISTA-EM-CAMADAS-NO-MOTOR.md)). **O app ainda não usa nada disso.** Decisões do proprietário: contorno preciso como destaque; textos revisados antes de integrar; a nova inspeção é opção a mais, sem remover a atual.
- **2B.4-B M5 (2026-12-25):** textos aprovados com ajustes e incluídos no app, só na branch ([`24`](./24-TEXTOS-INSPECAO.md)): vista do compressor de referência aberta pelo cartão do compressor, sem retirar a inspeção atual. Compilado, **não visto em aparelho**.
- **APK de teste 26122523 (2026-12-25):** 2B.4-B, de `69978ba`; conferido no computador, aguarda teste do proprietário no aparelho (roteiro no [`06`](./06-VALIDACAO-E-TESTES.md)).
- **Próxima tarefa:** nenhuma autorizada. Merge e publicação pedem autorização própria; a marca precisa ser verificada antes de distribuir ([`24`](./24-TEXTOS-INSPECAO.md) §4). PR 176 segue em rascunho.

---

## 4. Branch e Commit de Referência

- **Base atual:** `main` (`c9ab3ff`, PR 174), já contida em `feat/simulador-vulkan`.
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

- **APK de teste 26122519 (2026-12-25):** 2A a 2B.3, de `00e3cd9`; conferido no computador, testado pelo proprietário: quase tudo funcionou, menos o desenho, às vezes esticado ao girar. Corrigido depois no motor (teste nativo, `ctest` 8/8) e entregue no **APK de teste 26122520**, **confirmado no aparelho pelo proprietário**; a `main` segue sem a correção ([`06`](./06-VALIDACAO-E-TESTES.md)).
- **V0.2 2B.3 (2026-12-25):** `npm test` 1311/1311, `npm run build`, `ctest` 8/8, testes Kotlin, lint e `assembleDebug` aprovados; `assembleRelease` só pela CI ([`06`](./06-VALIDACAO-E-TESTES.md)).
- **V0.2 2B.2 (2026-12-25):** `npm test` 1292/1292, `npm run build` e `ctest` 8/8 aprovados; comparação de pixels com a versão 2 ([`06`](./06-VALIDACAO-E-TESTES.md)). Android montado só pela CI.
- **V0.2 2B.1 (2026-12-25):** testes do modelo técnico e do simulador 339/339, `tsc` e `npm run build` aprovados; suíte inteira, `ctest` e Gradle não repetidos (código deles não mudou).
- **V0.2 2A (2026-12-25):** Vitest 1242/1242, `ctest` 8/8, Kotlin e JNI compilados com 25 testes, sem montar APK ([`06`](./06-VALIDACAO-E-TESTES.md)). A CI roda a cada *push* na branch.
- **Último APK publicado:** PR 169, assinatura e auditoria conferidas ([`08`](./08-HISTORICO-ALTERACOES.md)).
- **Em aparelho (relatos do proprietário):** o simulador abre no app oficial (§3) e os gestos ficaram bons no APK de teste `versionCode` 26122507.
- **Não comprovado em aparelho:** paisagem, giro, animações, segundo plano, botão "Centralizar", atualização da cena (2A), 32 bits, desempenho, calor e bateria.

---

## 10. Erros Conhecidos

- R-01, G-01 e G-02 corrigidos ([`11`](./11-REVISAO-INDEPENDENTE.md)). A-01 a A-07 corrigidos na Parte 3 e A-08 em seguida. Em aberto: A-09 e A-10 ([`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §2).
- Os testes do visualizador exigem *locale* UTF-8 (`LANG=C.UTF-8`).
- Limitações conhecidas da PoC: se a GPU travar durante uma mudança de tamanho da janela, a tela congela até o *driver* responder, mas "Fechar" funciona; se o motor anterior nunca terminar, a PoC só reabre depois de reiniciar o app (`engine_busy`); o APK não empacota *Validation Layers*; o leitor de tela ainda alcança a WebView atrás da PoC.
- Avisos pré-existentes (não introduzidos): depreciações Kotlin do plugin BLE, `flatDir`, depreciações Gradle 9, *chunk* Vite > 500 kB.
- Corrigidos na Parte 1: mistura de cabeçalhos Bionic/glibc no teste de host; `./gradlew` deve ser executado dentro de `android/`.

---

## 11. Decisões Técnicas e Respectivas Justificativas

Formalizadas em [`05-DECISOES-TECNICAS.md`](./05-DECISOES-TECNICAS.md) (ADR-001 a ADR-021; 011: Parte 2; 012: *benchmarks* adiados; 013: integração com a `main`; 014: Parte 3; 015: V0.2 Parte 1; 016: gestos; 017: paisagem e equipamentos; 018: atualização dinâmica da cena; 019: modelo técnico; 020: cena versão 3; 021: toque e inspeção). Aplicadas na V0.1 Parte 1:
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

- **Sem explicação:** o app chegou a pedir o mesmo número de APK que o proprietário via como instalado ([`08`](./08-HISTORICO-ALTERACOES.md)).
- **Ao mudar `VERSAO_CENA`:** subir também `APK_COM_SIMULADOR_VULKAN` (`src/atualizacao/regras.ts`).
- **`apk.yml`:** não roda `auditar-apk.sh` antes de publicar; a proteção é a CI do PR. Depois da mudança do NDK e CMake, conferir se a branch `claude/publicar` (prévia do PR 23) se atualiza.
- **`REV-07`:** corrigida, salvo 08-B (soltar a *swapchain* em `onPause` na multijanela, a decidir com o aparelho). O relatório `13` está no PR 157, em rascunho.
- **2A, para quando houver aparelho e APK autorizados:** com a tela aberta, só o tema do aparelho muda a cena pela mão do usuário; o efeito completo só dá para ver com a 2B. O APK 0.1.182 não tem `updateScene`.
- **2A, ao integrar à `main`:** acrescentar a entrada em `novidades.ts` com o número do APK que sair; o *push* na `main` publica o APK.
- **2B.1, pendências:** nomes das sub-peças a confirmar com documentação; ventiladores, aletas, válvulas de serviço e lubrificação interna ainda fora do modelo; sem leitor em C++ ([`15`](./15-MODELO-TECNICO.md) §6).
- **2B.2, antes de qualquer integração à `main`:** a cena 3 exige motor novo. `APK_COM_SIMULADOR_VULKAN = 186` é provisório: trocar pelo número da montagem que sair. Se o PR 177 for publicado antes, o 186 será um APK ainda com a cena 2 e o valor terá de ser maior. No APK atual (cena 2), as telas novas deixam de oferecer o botão do Vulkan até instalar o APK novo; o Canvas 2D segue. Entrada em `novidades.ts` obrigatória.
- **2B.2, para a 2B.4:** o compressor do Canvas tem ciclo próprio (válvulas pela pressão), diferente da tabela de `src/mecanismos/`; unificar.
- **2B.3, pendências:** destaque em moldura (opção A) escolhido pelo proprietário em 2026-12-25; tela nativa (cartão, voltar, leitor de tela) sem teste em execução; conferir no APK de teste a lista do [`08`](./08-HISTORICO-ALTERACOES.md) (entrada da 2B.3).
- **Antes da 2B.5:** ficha do equilíbrio de forças da VET, com fonte e aprovação.
- **Testes e *benchmarks* físicos:** adiados sem data (ADR-012); a 02B não pode ser aprovada e a Etapa 03 segue bloqueada.
- **Dois motores 3D:** mantidos por ora; decisão em aberto.
- **Segurança:** há uma pendência de segurança na publicação do APK, anterior a este projeto, comunicada ao proprietário em 2026-12-25; os detalhes não ficam no repositório público. Perguntar a ele antes de tratar de assinatura ou distribuição.
- **Riscos:** fragmentação de drivers (mitigada por AVP 2022, lista de bloqueio e Canvas 2D), aquecimento, tamanho do APK.

---

## 14. Próxima Ação Exata

0. **2B.4-A2 concluída** (2026-12-25): [`19-CONCEPCAO-MECANICA-MTZ80.md`](./19-CONCEPCAO-MECANICA-MTZ80.md), com hierarquia, juntas, cinemática e diagramas próprios; parte da análise [`18`](./18-COMPRESSOR-MTZ80-9VI.md). Dimensões internas são propostas ou estimativas, não dados da Danfoss. Arquivos da Danfoss não entram no repositório. **2B.4-A3 entregue** (2026-12-25): três propostas em [`21`](./21-PROPOSTAS-VISUAIS-A3.md), geradas de um só modelo ([`20`](./20-METODOLOGIA-GEOMETRICA.md)). O proprietário **escolheu a proposta 3 (híbrida)** em 2026-12-25. **2B.4-B iniciada** (2026-12-25), só a **prévia para celular** e a avaliação técnica ([`23`](./23-PREVIA-2B4B.md)). **Não alterar o motor Vulkan antes da aprovação do proprietário**; sem APK, merge ou publicação. Diretriz permanente do refrigerante em [`22`](./22-DIRETRIZ-REFRIGERANTE.md).
Nada em execução. Ficam com o **proprietário**, quando quiser:

1. Conferir no aparelho a paisagem, o giro, as animações e o segundo plano.
2. Autorizar ou não o merge do PR 177 (só a correção do giro, para o app oficial; publica o app e o APK).
3. Decidir sobre o PR 157 (relatório da `REV-07`).
4. Avaliar a **prévia da 2B.4-B** e decidir os três pontos de [`23`](./23-PREVIA-2B4B.md) §5; depois, autorizar ou não a mudança no motor.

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
- V0.2 **2B.4 a 2B.9** e **2C**, o modo Ao vivo no Vulkan (adiado sem data), partes seguintes da V0.1, renderização avançada, **Vulkan Compute**, 3D novo e **motores científicos**;
- merge na `main`, APK (de produção ou de teste) e Releases;
- alterar o `apk.yml`, ou o comportamento da BCCT, do BLE ou do Wear OS;
- reiniciar o projeto, simplificar a arquitetura ou descartar funcionalidades;
- sobrescrever documentação histórica.

---

## 17. Coordenação, Economia de Cotas e Transferência

Passagem entre IAs e escolha de modelo e esforço: [`10`](./10-COORDENACAO-CHATGPT.md) §8 e §10. Ler só o que a tarefa pede.
