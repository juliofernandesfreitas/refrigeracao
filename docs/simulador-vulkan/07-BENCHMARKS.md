# 07 — Benchmarks e Validação Empírica de Desempenho

> [!IMPORTANT]
> **Regra Inviolável:** Nenhum número de benchmark pode ser inventado, extrapolado ou apresentado como medição real sem execução efetiva e reprodutível. Metas de orçamento ($8{,}33\text{ ms}$ a 120 FPS) são **requisitos-alvo [ESTIMATIVA]**, nunca resultados comprovados até medição física no dispositivo.

---

## 1. Hardware de Referência Oficial

- **Dispositivo:** Samsung Galaxy S25 Ultra
- **SoC:** Qualcomm Snapdragon 8 Elite (*for Galaxy*, SM8750-AB, 3 nm N3E)
- **CPU:** 2× Oryon Prime + 6× Oryon Performance (24 MB L2)
- **GPU:** Qualcomm Adreno 830 (arquitetura fatiada de 3 fatias, 12 MB GMEM/L2, Vulkan 1.3/1.4)
- **Tela:** 6,9" Dynamic LTPO AMOLED 2X, **QHD+ 3120 × 1440 px**, 1–120 Hz adaptável, até 2600 nits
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

## 3. Protocolo Oficial de Medição no Samsung Galaxy S25 Ultra Físico

Para toda etapa com entrega gráfica (e para o baseline inicial da Etapa 02), registrar obrigatoriamente:
1. **Ambiente:** Temperatura ambiente (°C), brilho da tela (ex.: 50% interno e 100% simulando sol), resolução do sistema (`QHD+ 3120 × 1440`), taxa configurada (`120 Hz`, "Suavidade de movimento: Adaptável"), modo de energia, BLE conectado/desconectado.
2. **Ferramentas:** Perfetto (`ATrace` + *FrameTimeline*), Android GPU Inspector (AGI), Snapdragon Profiler (*Rendering Stages* / GMEM stores), `VkQueryPool` (timestamps GPU), `SwappyStats` e logs ADPF (`AThermal_getThermalHeadroom` / `ThermalStatus`).
3. **Cenários padronizados (mínimo 60 s cada + ensaio térmico de 15 min contínuos):**
   - C1: Circuito inteiro 2D · Câmara fria · Normal · 120 Hz;
   - C2: Zoom contínuo $1\times \to 6\times \to 16\times$ no compressor (verificar ausência de pico de repintura);
   - C3: Hunting na VET com 15.000 partículas Compute + Diagrama $\log(P)\text{–}h$ ativo;
   - C4: Inspeção 3D PBR em corte (Compressor Alternativo + VET) em QHD+ com MSAA 4×;
   - C5: Ensaio térmico sustentado de 15 minutos com manifold BLE (Elitech LMG-10W) conectado a 1 Hz.

---

## 4. Tabela de Medições Reais no Samsung Galaxy S25 Ultra

| Data | Etapa / Commit | Motor / Cena | Resolução | FPS Médio / 1% Low | Frame Time (P50 / P95 / P99 / Máx ms) | GPU / CPU (ms) | GMEM Stores Extras | Temp. Bat. / ADPF Status | PSS (MB) |
|---|---|---|---|---|---|---|---|---|---|
| *Pendente* | *Baseline Canvas 2D (`3cd7f5e`)* | *A executar no S25 Ultra físico* | QHD+ | — | — | — | — | — | — |
| *Pendente* | *Etapa 03 (Vulkan 2D MSDF)* | *A executar após autorização* | QHD+ | — | — | — | — | — | — |
| *Pendente* | *Etapa 04 (Vulkan Compute + P-h)* | *A executar após autorização* | QHD+ | — | — | — | — | — | — |
| *Pendente* | *Etapa 05 (Vulkan 3D PBR)* | *A executar após autorização* | QHD+ | — | — | — | — | — | — |
