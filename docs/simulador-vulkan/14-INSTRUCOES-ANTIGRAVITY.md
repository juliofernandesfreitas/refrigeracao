# 14 — Instruções para o Antigravity (`REV-07` e ferramentas de medição)

**Data:** 2026-12-25 · **Autorização:** proprietário, 2026-12-25 (ADR-014)

Duas tarefas, **nesta ordem**, cada uma numa branch própria. Nenhuma toca nos arquivos em que o Claude Code trabalha, então podem correr em paralelo com as próximas partes da V0.1.

| | Tarefa 1: `REV-07` | Tarefa 2: ferramentas de medição |
|---|---|---|
| Branch | `antigravity/rev-07` | `antigravity/medicao-02b` |
| Começa | já | depois de entregar a `REV-07` |
| Arquivos | só `docs/simulador-vulkan/13-REV-07.md` | só `tools/medir-simulador/` e `docs/simulador-vulkan/15-FERRAMENTAS-MEDICAO.md` |
| Entrega | PR em rascunho para `feat/simulador-vulkan` | PR em rascunho para `feat/simulador-vulkan` |

**Mudança em relação a [`12`](./12-ANALISE-PROXIMAS-ETAPAS.md) §4.1:** a versão congelada passou de `316516d` para `ccb541a`, que já contém a Parte 3. Revisar a versão antiga gastaria a revisão em código que mudou; assim, uma passada só cobre tudo.

**Mudou depois da versão congelada:** `bd8e420` impede o motor de gravar um cache de *pipeline* truncado pelo *driver* (`savePipelineCache`). A versão a revisar continua `ccb541a`; um achado sobre isso já está corrigido.

**Fechamento da `REV-07`:** cada achado reproduzido ou refutado com evidência; altos e médios corrigidos com teste; aceite do proprietário. Concordância entre IAs não é validação. As correções são feitas pelo Claude Code, numa única passada.

---

## 1. Tarefa 1 — `REV-07` (copiar e colar)

```text
Faça a revisão independente REV-07 do simulador Vulkan do repositório
https://github.com/juliofernandesfreitas/refrigeracao

Use um modelo que não seja da família Claude, com o raciocínio mais alto.

  git fetch origin
  git checkout -b antigravity/rev-07 ccb541a338886a1c9bf42ed18072c2f44e4d2466

Revise exatamente esse commit. O código já traz a V0.1 Parte 3 (recuperação da
GPU, medidas e ritmo adaptativo); os documentos dele ainda a descrevem como não
iniciada, porque foram atualizados depois. Leia antes, em docs/simulador-vulkan/:
09-HANDOFF.md, 05-DECISOES-TECNICAS.md e 11-REVISAO-INDEPENDENTE.md. Não
repita os achados do 11. NÃO leia, antes de entregar, o 12 nem a pasta
planos/: trazem a análise de quem escreveu o código, e a sua revisão precisa
ser independente.

ESCOPO
- native/vk_engine/, native/shaders/, native/tests/
- android/app/src/main/cpp/jni_entry.cpp
- os arquivos Kotlin em .../campo/simulador/
- src/ui/simulador/native/ e a propriedade "suspenso" de
  src/ui/simulador/canvas/RefrigerationCanvas.tsx
- o commit 338a587 (conflitos com a main)
A Parte 1 (3075d01) foi feita no Antigravity: aponte o que vir nela, mas
marque como "autor = revisor".

PROCURE, NESTA ORDEM
1. Recuperação da GPU: perda em cada chamada, segunda perda, perda durante a
   recuperação, superfície destruída no meio, tentativas sem fim.
2. Interface: algum caminho em que a thread principal do Android espere a GPU
   além dos 250 ms previstos? Uso de memória já liberada quando o motor
   termina depois de a tela fechar?
3. Concorrência entre a interface, a thread de desenho, a thread que encerra
   o motor e a JNI: corridas, deadlock, aviso que chega tarde. Os ponteiros
   do volk são globais: dois motores podem coexistir?
4. Sincronização Vulkan: cercas, semáforos, imagens da swapchain, layouts,
   destruição com trabalho pendente, escrita e leitura dos timestamps.
5. Ciclo de vida: rotação, segundo plano, multijanela, Activity recriada.
6. Vazamentos: ANativeWindow, descritores de arquivo, objetos Vulkan,
   listeners.
7. Ritmo reduzido (repouso e calor): pode ficar preso na taxa baixa, oscilar
   ou atrasar o toque no uso normal?
8. Custo por quadro que não produz imagem, com as medidas desligadas.
9. Testes nativos: algum passa sem provar o que diz?

CADA ACHADO: arquivo e linha, cenário de falha passo a passo, gravidade
(crítica, alta, média, baixa), "reproduzido" ou "só lido", e correção
proposta. Sem achado de estilo. Se não encontrar nada num item, diga o que
conferiu nele. Não invente achado para preencher.

PARA REPRODUZIR NO COMPUTADOR (Linux ou WSL):
  sudo apt-get install -y mesa-vulkan-drivers vulkan-validationlayers \
    libvulkan-dev glslc spirv-tools
  cmake -S native -B native/build-host
  cmake --build native/build-host -j
  ctest --test-dir native/build-host --output-on-failure
Testes que você escrever para reproduzir ficam fora do commit; cole o trecho
essencial no documento.

ENTREGA: só docs/simulador-vulkan/13-REV-07.md, em português, com:
resumo; tabela de achados; detalhe de cada um; o que foi conferido sem
achado; o que não deu para verificar; modelo e ferramenta usados. PR em
rascunho para feat/simulador-vulkan.

PROIBIDO: alterar código ou outros documentos; merge; tocar na main; publicar
APK ou Release; apagar branches; inventar medições; registrar segredos ou
dados pessoais (o repositório é público). Há uma pendência de segurança na
publicação do APK já comunicada ao proprietário: não a detalhe no
repositório; se encontrar algo sobre assinatura ou chaves, avise só a ele.
```

---

## 2. Tarefa 2 — ferramentas de medição (copiar e colar, depois da Tarefa 1)

```text
Desenvolva as ferramentas de medição da Etapa 02B do simulador Vulkan do
repositório https://github.com/juliofernandesfreitas/refrigeracao

  git fetch origin
  git checkout -b antigravity/medicao-02b origin/feat/simulador-vulkan

Leia, em docs/simulador-vulkan/: 09-HANDOFF.md, 07-BENCHMARKS.md, 12 §6 e
14 §3. Leia também tools/medir-simulador/coletar-baseline-s25u.ps1, que já
existe: siga o mesmo padrão e reaproveite, não o reescreva.

OBJETIVO: o proprietário liga o Galaxy S25 Ultra ao PC Windows, roda um
comando, segue instruções simples na tela e recebe um relatório. Ele não é
programador.

ENTREGUE em tools/medir-simulador/:
1. medir-02b.ps1 (Windows PowerShell 5.1 e PowerShell 7):
   - acha o aparelho por ADB (cabo ou Wi-Fi) e confere resolução, taxa da
     tela, bateria, brilho, economia de energia e estado térmico; avisa e
     para se a condição invalidar o ensaio;
   - confere se o app instalado é release (medir em debug é inválido) e
     registra versão e commit;
   - conduz os cenários: cena parada, zoom e arrasto, pausa, 15 minutos
     sustentados; com e sem "Medidas", para achar o custo do diagnóstico;
   - captura Perfetto, o registro "RefSimMedidas" (14 §3), memória, bateria e
     temperatura;
   - só leitura: não instala app nem muda configuração do aparelho.
2. perfetto-02b.pbtxt e consultas .sql para o trace_processor.
3. analisar-02b (Python só com a biblioteca padrão, ou PowerShell): gera
   relatorio.md e resumo.json com MÉTRICAS SEPARADAS:
   - CPU: trabalho por quadro (P50, P95, P99);
   - GPU: trabalho por quadro, com a frequência da GPU ao lado;
   - apresentação: quadros que chegaram à tela, atrasados e perdidos;
   - fluidez: intervalo entre quadros (média, P95, P99, 1% pior);
   - térmica: temperatura, estado térmico e ritmo pedido pelo motor ao longo
     do tempo; memória; consumo estimado.
   Dado ausente sai como "não medido", nunca zero. Cada número diz a origem.
   Critérios, em 12 §6.1, mostrados como PROPOSTOS: o aceite deles é do
   proprietário. Intervalo e trabalho nunca se misturam: a 120 Hz o intervalo
   ideal é 8,33 ms.
4. Testes automáticos com amostras FABRICADAS e identificadas como tais no
   nome do arquivo e no conteúdo: entrada boa, ausência de cada fonte,
   aparelho a 60 Hz, app em debug, registro cortado, separador decimal do
   Windows em português.
5. docs/simulador-vulkan/15-FERRAMENTAS-MEDICAO.md: passo a passo para leigo.

ATENÇÃO
- Superfícies Vulkan podem não aparecer no FrameTimeline como as do sistema.
  Prepare a alternativa pelo SurfaceFlinger e registre como "a confirmar no
  aparelho". Não afirme que funciona sem ter medido.
- Ensaio de 15 minutos: ADB por Wi-Fi, sem cabo carregando.
- Relatórios saem em relatorios/ (já no .gitignore) e podem trazer número de
  série: remova-o do relatório e não envie relatórios ao GitHub.

PROIBIDO: alterar native/, android/, src/, .github/ ou outros documentos;
preencher 07-BENCHMARKS.md; inventar medições; merge; tocar na main; publicar
APK ou Release; registrar segredos ou dados pessoais. Se faltar algo no app
para medir, descreva no 15: quem altera é o Claude Code.

Entregue com PR em rascunho para feat/simulador-vulkan.
```

---

## 3. O que o app oferece para medir

- Botão **Medidas** na tela da PoC (Consulta › Simulador › Laboratório › Teste PoC Vulkan). Desligado por padrão. Ligado, o repouso não reduz a taxa, para não falsear o ensaio; o limite por calor continua.
- Com ele ligado, uma linha por segundo no *logcat*, etiqueta `RefSimMedidas`, em JSON:

| Campo | Significado |
|---|---|
| `cpuMs`, `cpuP95Ms` | CPU: gravar e enviar os comandos, sem esperas |
| `gpuMs`, `gpuP95Ms` | GPU: trabalho do quadro, 1 a cada 8; **ausente** se a GPU não tiver relógio ou ainda não houver amostra |
| `waitMs`, `waitP95Ms` | apresentação: tempo da CPU esperando a fila e a tela |
| `fps`, `frameP95Ms`, `latePercent` | fluidez: intervalo entre quadros; `latePercent` é a parte acima de 1,5 vez o período esperado |
| `targetFps`, `pace` | ritmo pedido: `0`/`full` (acompanha a tela), `idle` ou `thermal` |
| `displayHz`, `thermalStatus`, `width`, `height`, `transformDegrees` | condição do ensaio |
| `frameCount`, `deviceLosses`, `stalls` | contadores |

- As janelas têm até 240 quadros. As médias e os P95 são **vistos pelo app**; o que de fato apareceu na tela só o Perfetto ou o SurfaceFlinger mostram.
- "Simular perda da GPU" existe só no APK de depuração, que não serve para medir desempenho.
