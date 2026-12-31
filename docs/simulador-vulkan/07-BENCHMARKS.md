# 07 — Benchmarks e Validação Empírica de Desempenho (Incluindo Protocolo da Etapa 02A)

> [!IMPORTANT]
> **Regra Inviolável:** Nenhum número de benchmark pode ser inventado, extrapolado ou apresentado como medição real sem execução efetiva e reprodutível. Metas de orçamento ($8{,}33\text{ ms}$ a 120 FPS) são **requisitos-alvo [ESTIMATIVA]**, nunca resultados comprovados até medição física no dispositivo.

---

> [!NOTE]
> **2026-12-25 — coleta adiada pelo proprietário (ADR-012).** Nenhuma medição foi feita no Galaxy S25 Ultra. O procedimento abaixo continua válido para quando for retomado. O teste funcional do APK no aparelho também está adiado.

## 1. Hardware de Referência Oficial

- **Dispositivo:** Samsung Galaxy S25 Ultra
- **SoC:** Qualcomm Snapdragon 8 Elite (*for Galaxy*, SM8750-AB, 3 nm N3E)
- **CPU:** 2× Oryon Prime + 6× Oryon Performance (24 MB L2)
- **GPU:** Qualcomm Adreno 830 (arquitetura fatiada de 3 fatias, 12 MB GMEM/L2, Vulkan 1.3/1.4)
- **Tela:** 6,9" Dynamic LTPO AMOLED 2X, **QHD+ 3120 × 1440 px**, 1–120 Hz adaptável, até 2600 nits
- **Pacote do app:** `app.refrigeracao.campo` (commit de baseline `3cd7f5e` na `main`)
- **Meta condicionada à validação empírica:** **120 FPS sustentáveis ($8{,}33\text{ ms}$/quadro)** em Tier 3, com degradação térmica suave via ADPF sem travamentos nem queda abrupta de fluidez.

---

## 2. Baseline Histórico Existente no Repositório (NÃO é medição no S25 Ultra)

**[FATO COMPROVADO]** Os únicos números já medidos presentes no repositório provêm de [`docs/simulador-120hz.md`](../simulador-120hz.md) (motor **Canvas 2D atual** em **Chromium 158 headless com rasterização por software em 4 núcleos Intel Xeon 2,3 GHz**, canvas `768 × 768`, 600 quadros a 120 Hz, comando `node tools/medir-simulador/medir.mjs 768 1,4`, variação ±15%):

| Cena (Canvas 2D Atual — Software Raster) | CPU 1× (média \| p95 \| pior, ms) | CPU 4× (média \| p95 \| pior, ms) |
|---|---|---|
| Circuito inteiro · Normal | 1,21 \| 1,6 \| 3,3 | 6,98 \| 8,0 \| 9,7 |
| Zoom no compressor · Normal | 0,79 \| 1,1 \| 1,2 | 3,67 \| 4,5 \| 7,6 |
| Zoom no compressor · câmera lenta | 0,81 \| 0,9 \| 1,8 | 3,65 \| 4,4 \| 5,4 |
| Circuito inteiro · Hunting | 2,04 \| 2,4 \| 3,6 | 9,20 \| 10,4 \| 31,1 |
| Zoom na VET · Hunting | 1,00 \| 1,1 \| 1,5 | 4,27 \| 5,1 \| 6,6 |
| Pico da repintura nítida (zoom parou) | 4,62 \| 9,8 \| 9,8 | 20,11 \| 26,4 \| 26,4 |

**Observação crítica:** Esses números **não representam** o Samsung Galaxy S25 Ultra (que rasteriza em GPU a QHD+ 3120×1440).

---

## 3. ETAPA 02A — Procedimento Detalhado e Reproduzível de Baseline Empírico no Samsung Galaxy S25 Ultra Físico

Este procedimento mede o **simulador atual (Canvas 2D em WebView/Capacitor, commit `3cd7f5e`)** antes de qualquer implementação Vulkan, fornecendo a linha de base científica e de engenharia contra a qual a PoC (Etapa 02B) e as etapas seguintes serão comparadas objetivamente.

### 3.1 Matriz de Ferramentas Recomendadas

| Ferramenta | Plataforma | Métricas Coletadas | Observação de Uso |
|---|---|---|---|
| **ADB (`adb shell dumpsys`)** | PC (USB ou Wi-Fi ADB) | `gfxinfo framestats` (P50/P90/P95/P99, jank), `meminfo` (PSS/Graphics/WebView/Native), `thermalservice`, `battery` (temp/corrente/tensão), `batterystats`, `display` (QHD+/Hz), `bluetooth_manager` | Leve, reproduzível e 100% automatizável via script quando o aparelho está conectado ao PC. |
| **Perfetto (`perfetto` + `ui.perfetto.dev`)** | Dispositivo Android + PC | **FrameTimeline** (ExpectedVsync vs. ActualPresent, jank de app vs. SurfaceFlinger), **latência de toque** (`InputDispatcher → WebView → FrameTimeline`), CPU por núcleo (Oryon Prime/Perf + frequências), GPU frequency/counters, thermal/power rails, WebView/Chromium slices | Ferramenta padrão oficial do Android 15/16 para análise temporal de precisão de microssegundos. |
| **Android GPU Inspector (AGI)** | PC (Windows/Linux/macOS) + S25 Ultra | Contadores de hardware da GPU Adreno (ocupação %, banda de memória, estágios de renderização, tempo de GPU por quadro), *System Profile* detalhado | Requer Depuração USB e confirmação se o build do app permite profiling (`debuggable` ou `profileable` — no baseline de release atual, usar System Profile / Perfetto caso `profileable` não esteja no manifest). |
| **Qualcomm Snapdragon Profiler** | PC + S25 Ultra | Métricas específicas da Adreno 830 (*Rendering Stages*, GMEM loads/stores, shader busy, memória LPDDR5X, temperatura/clocks do SoC) | Ideal para comparar o baseline WebView/Skia contra a PoC Vulkan TBDR/GMEM na Etapa 02B. |
| **Samsung GPUWatch** *(nativo no S25 Ultra)* | Próprio aparelho (Opções do Desenvolvedor) | Overlay ao vivo sem PC: API gráfica ativa, FPS instantâneo/médio, % CPU, % GPU, resolução da superfície | Ótimo para verificação visual rápida em campo e conferência imediata de 120 Hz + QHD+. |
| **Chrome DevTools (`chrome://inspect`)** | PC + Chrome + USB | Profiling interno do Chromium WebView (tempo JS na main thread, `requestAnimationFrame`, GC pauses, Raster/Paint, memória JS Heap) | Útil para diagnosticar gargalos internos do Canvas 2D (ex.: pico de repintura do zoom). |
| **Contador embutido do app (`MedidorCadencia`)** | Próprio aparelho | FPS efetivamente desenhado pelo simulador + tempo médio e pior tempo JS por quadro (canto superior esquerdo do canvas) | Já existe em [`RefrigerationCanvas.tsx`](../../src/ui/simulador/canvas/RefrigerationCanvas.tsx) e funciona sem nenhum PC conectado. |

### 3.2 Divisão Clara: Participação Manual do Usuário × Execução Automatizável

| Atividade | Requer Participação Manual do Usuário? | Pode Ser Automatizada (via ADB/Script)? |
|---|---|---|
| Configurar o Galaxy S25 Ultra em **QHD+ (`3120 × 1440`)**, **Suavidade de movimento: Adaptável (120 Hz)**, modo de desempenho padrão e brilho fixo (50% e 100%) | **Sim (obrigatório)** | Verificação pode ser automatizada via `adb shell wm size` / `dumpsys display` |
| Habilitar Depuração USB (e/ou GPUWatch + "Exibir taxa de atualização") e autorizar o PC via RSA | **Sim (obrigatório)** | Não |
| Instalar o APK do commit `3cd7f5e` e abrir o app em `Ajustes › Aparência › Taxa da tela = 120 Hz` e conferir `Ajustes › Sobre` | **Sim (obrigatório)** | Abertura do pacote pode ser automatizada (`am start`), conferência visual recomendada |
| Ligar e conectar o **manifold Elitech LMG-10W**, o **vacuômetro Testo 552** e o **Galaxy Watch (Wear OS)** | **Sim (obrigatório)** — hardware físico externo | Monitoramento de logs BLE/Wear OS pode ser automatizado via `adb logcat` |
| Executar gestos reais de pinça contínua ($1\times \to 6\times$), arrasto, toque em peças e bloqueio/desbloqueio da tela (para testar `InstrumentosService`) | **Sim (recomendado)** para latência real de dedo/multitoque | Gestos sintéticos simples (`input swipe`/`tap`) são automatizáveis, mas **pinça multitoque realista exige participação humana** (ou `sendevent` específico) |
| Coletar snapshots periódicos de `gfxinfo`, `meminfo`, `thermalservice`, `battery`, `batterystats`, e gravar traces **Perfetto** de 60 s / 15 min | **Não** (após conectar USB e iniciar o cenário) | **Sim (100% automatizável via ADB/Perfetto CLI)** |
| Consolidar percentis P50/P90/P95/P99, calcular taxa de jank e preencher a tabela oficial em `07-BENCHMARKS.md` | **Não** (usuário apenas envia os arquivos `.pftrace` / `.txt` coletados) | **Sim (100% automatizável via Python/Perfetto SQL)** |

---

### 3.3 Pré-Condições Controladas do Ensaio (Ambiente Reproduzível)

Antes de iniciar qualquer cenário de medição no Galaxy S25 Ultra:
1. **Bateria e energia:** Bateria entre **50% e 90%**, **desconectado do carregador** durante o ensaio térmico e energético (para não somar calor de carregamento à bateria nem distorcer `current_now`/`batterystats`). Se usar ADB durante o teste térmico/energético, preferir **ADB sobre Wi-Fi (`adb connect`)** para manter o cabo USB desconectado!
2. **Estado térmico inicial:** Aparelho em repouso por 10 minutos à temperatura ambiente (registrar temperatura ambiente em °C e temperatura inicial da bateria via `dumpsys battery` — ideal $\le 32\,^\circ\text{C}$ e `ThermalStatus = NONE`).
3. **Configurações de tela:**
   - `Configurações › Visor › Resolução da tela`: **QHD+ (3120 × 1440)**;
   - `Configurações › Visor › Suavidade do movimento`: **Adaptável (até 120 Hz)**;
   - No app `Refrigeração`: `Ajustes › Aparência › Taxa da tela = 120 Hz` e tema **Escuro** (repetir amostra crítica no tema **Clean** sob brilho 100% para cenário de sol);
   - Brilho fixo (desligar brilho adaptável durante o ensaio): **50%** para os cenários B1–B6 e **100%** (simulando campo sob sol) no cenário B7 (térmico 15 min).
4. **Sem apps concorrentes:** Fechar outros apps em segundo plano; desativar downloads/atualizações automáticas; manter modo "Economia de energia" desligado.

### 3.4 Roteiro de Cenários de Coleta (Baseline B1 a B8)

| ID | Cenário | Duração | Tema / Brilho | Interação / Condição | O Que Mede Principalmente |
|---|---|---|---|---|---|
| **B0** | **Verificação de Ambiente** | 10 s | — | `Ajustes › Sobre` + `dumpsys display` | Confirma QHD+ `3120 × 1440`, `120 Hz` ativo, DPR reportado e versão exata do WebView Chromium. |
| **B1** | **Circuito inteiro · Normal** | 60 s | Escuro / 50% | Laboratório: Câmara Fria Resfriados, Normal, 100%, sem tocar | FPS base, P50/P95/P99, CPU/GPU, PSS em regime estacionário. |
| **B2** | **Circuito inteiro · Hunting** | 60 s | Escuro / 50% | Laboratório: Câmara Fria Resfriados, Efeito Hunting, 100% | Pior carga contínua atual (remendo do evaporador + VET oscilando). |
| **B3** | **Zoom, Pinça e Repintura Nítida** | 60 s | Escuro / 50% | Tocar Compressor → aguardar 2 s → pinça contínua $1\times \leftrightarrow 6\times$ e arrasto por 30 s → soltar e repetir na VET (5 ciclos) | **Latência de interação**, *jank* durante gesto e **pico de repintura nítida** (0,12 s após parar o zoom — gargalo G2). |
| **B4** | **Câmera lenta + Pinça simultânea** | 45 s | Escuro / 50% | Zoom no Compressor em Câmera lenta (`0.25×`) com pinça/arrasto contínuo | Desacoplamento velocidade física vs. fluidez da câmera. |
| **B5** | **Modo Pausa (Ocioso 0 FPS)** | 30 s | Escuro / 50% | Clicar em `Pausar` e não tocar na tela | Confirma queda de CPU/GPU para ~0%, FPS desenhado = 0 e redução da taxa LTPO da tela. |
| **B6** | **Coexistência BLE + Wear OS + Tela Bloqueada** | 120 s | Escuro / 50% | Conectar **Elitech LMG-10W** (+ **Testo 552** se disponível) + **Galaxy Watch**; rodar `Simulador › Ao vivo (manifold)` por 60 s; bloquear a tela por 60 s e desbloquear | Impacto de callbacks BLE 1 Hz + `RelogioPlugin` no frame pacing; validação de que `InstrumentosService` mantém coleta e gravação sem queda em tela bloqueada. |
| **B7** | **Ensaio Térmico & Energético Sustentado (Campo)** | **15 min** | Clean / 100% (e/ou Escuro / 50%) | Hunting contínuo (ou Ao Vivo BLE) por 15 min **sem cabo USB** (usar ADB Wi-Fi) | Curva de aquecimento (min 0, 3, 6, 9, 12, 15), `ThermalStatus`, `ThermalHeadroom`, eventual *thermal throttling* (queda 120→60 Hz ou aumento de P95), corrente/potência (mA/mW) e consumo em % de bateria. |
| **B8** | **Regressão de Memória (Navegação)** | 60 s | Escuro / 50% | Abrir e fechar o simulador 5 vezes alternando entre Diagnóstico, Tabela P×T, Controladores e Simulador | Verifica ausência de vazamento de memória (PSS/WebView/Canvas) antes da introdução do código nativo. |

---

### 3.5 Comandos ADB e Configuração Perfetto (Reproduzíveis)

#### A. Conferência inicial do dispositivo (Cenário B0)
```bash
# Confirmar resolução física QHD+ e densidade
adb shell wm size
adb shell wm density
adb shell dumpsys display | grep -E "mActiveMode|mSupportedModes|mRefreshRate|mBaseDisplayInfo" | head -n 20

# Confirmar versão do Android, kernel, página de memória (4KB ou 16KB) e WebView Chromium
adb shell getprop ro.build.version.release
adb shell getprop ro.build.version.sdk
adb shell getconf PAGE_SIZE
adb shell dumpsys package com.google.android.webview | grep versionName | head -n 2
adb shell dumpsys package app.refrigeracao.campo | grep -E "versionCode|versionName" | head -n 3
```

#### B. Coleta de FPS, Percentis, Jank, Memória, Térmica e Bateria por Cenário (B1–B8)
```bash
# 1. Zerar contadores gráficos e de bateria antes do cenário
adb shell dumpsys gfxinfo app.refrigeracao.campo reset
adb shell dumpsys batterystats --reset

# 2. [Executar o cenário por 60 s no aparelho]

# 3. Coletar percentis de tempo de quadro (P50/P90/P95/P99), jank e histograma completo
adb shell dumpsys gfxinfo app.refrigeracao.campo framestats > baseline_B1_gfxinfo.txt

# 4. Coletar memória detalhada (PSS, WebView, Graphics, Native Heap)
adb shell dumpsys meminfo app.refrigeracao.campo > baseline_B1_meminfo.txt

# 5. Coletar estado térmico e bateria (temperatura em décimos de °C, corrente em µA, tensão em mV)
adb shell dumpsys thermalservice > baseline_B1_thermal.txt
adb shell dumpsys battery > baseline_B1_battery.txt
adb shell dumpsys batterystats app.refrigeracao.campo > baseline_B1_batterystats.txt
```

#### C. Gravação de Trace Perfetto (FrameTimeline + Input Latency + CPU/GPU + Thermal + WebView)
Salvar a configuração abaixo localmente (fora do repositório ou na pasta temporária do PC) como `perfetto_s25u_baseline.pbtxt` e enviar ao dispositivo via `adb shell perfetto`:

```protobuf
duration_ms: 60000
buffers: { size_kb: 131072 fill_policy: RING_BUFFER }
buffers: { size_kb: 8192   fill_policy: DISCARD }

data_sources: {
  config {
    name: "linux.ftrace"
    ftrace_config {
      ftrace_events: "sched/sched_switch"
      ftrace_events: "sched/sched_waking"
      ftrace_events: "power/cpu_frequency"
      ftrace_events: "power/cpu_idle"
      ftrace_events: "power/gpu_frequency"
      ftrace_events: "kgsl/kgsl_pwr_set_state"
      ftrace_events: "thermal/thermal_temperature"
      atrace_categories: "gfx"
      atrace_categories: "view"
      atrace_categories: "webview"
      atrace_categories: "input"
      atrace_categories: "wm"
      atrace_categories: "am"
      atrace_categories: "power"
      atrace_apps: "app.refrigeracao.campo"
    }
  }
}
data_sources: { config { name: "android.surfaceflinger.frametimeline" } }
data_sources: { config { name: "android.gpu.memory" } }
data_sources: {
  config {
    name: "android.power"
    android_power_config {
      battery_poll_ms: 1000
      battery_counters: BATTERY_COUNTER_CHARGE
      battery_counters: BATTERY_COUNTER_CAPACITY_PERCENT
      battery_counters: BATTERY_COUNTER_CURRENT
      battery_counters: BATTERY_COUNTER_CURRENT_AVG
      collect_power_rails: true
    }
  }
}
```

Execução via ADB (PC conectado ao S25 Ultra):
```bash
adb shell perfetto --txt -c - -o /data/misc/perfetto-traces/s25u_B1.pftrace < perfetto_s25u_baseline.pbtxt
adb pull /data/misc/perfetto-traces/s25u_B1.pftrace ./s25u_B1.pftrace
```
O arquivo `.pftrace` é inspecionado em `https://ui.perfetto.dev` (ou analisado via `trace_processor_shell` com queries SQL sobre `actual_frame_timeline_slice`, `expected_frame_timeline_slice`, `android_input_event` e `counter` de energia/térmica).

#### D. Coleta Simplificada Sem PC (Caso o Usuário Faça um Primeiro Ensaio Rápido)
Se quiser registrar uma primeira amostra sem conectar o PC:
1. Ativar `Opções do desenvolvedor › Exibir taxa de atualização` e `GPUWatch` (selecionando `app.refrigeracao.campo`);
2. Anotar os valores do `MedidorCadencia` no canto do canvas (`XXX FPS · X,X ms (pior Y,Y)`), a taxa exibida pela tela (`120` vs `60`), a % de bateria no início e fim dos 15 min e eventual aquecimento percebido;
3. Para a **aprovação formal da Etapa 02A**, recomenda-se executar ao menos os cenários **B0, B1, B2, B3, B6 e B7 com ADB + Perfetto** para obter P50/P95/P99, *jank*, PSS, latência de toque e curva térmica exatos.

---

### 3.6 Medidas da própria PoC (Parte 3)

O botão "Medidas" da PoC mostra CPU, GPU, apresentação e fluidez em separado e as grava no *logcat* (campos em [`14`](./14-INSTRUCOES-ANTIGRAVITY.md) §3). Desligado por padrão. As ferramentas de coleta e análise da 02B estão encomendadas ao Antigravity.

---

## 4. Tabela de Medições Reais no Samsung Galaxy S25 Ultra (Preenchimento Exclusivo com Dados Coletados)

| Data | Etapa / Commit | Motor / Cenário | Resolução / Hz | FPS Médio / 1% Low | Frame Time (P50 / P90 / P95 / P99 / Máx ms) | Jank (%) | Latência Toque (ms) | CPU / GPU (%) | Temp. Bat. (°C) / ThermalStatus | Consumo (mA / mW) | PSS Total / Graphics (MB) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B1 · Normal* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B2 · Hunting* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B3 · Zoom/Pinça* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B5 · Pausa (0 FPS)* | QHD+ / LTPO | — | — | — | — | — | — | — | — |
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B6 · BLE + Wear OS* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *02A — Baseline (`3cd7f5e`)* | *B7 · Térmico 15 min* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *02B — PoC Vulkan* | *2D + 3D + Compute 10k* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *04 — Vulkan 2D MSDF* | *C1–C3* | QHD+ / 120 | — | — | — | — | — | — | — | — |
| *Pendente* | *05 — Vulkan 3D PBR* | *C4–C5* | QHD+ / 120 | — | — | — | — | — | — | — | — |
