/**
 * Cenas fixas para medir o custo de cada quadro do simulador (mesma cena antes e depois de cada mudança).
 * Roda no navegador; o tools/medir-simulador/medir.mjs abre esta página e chama window.medir().
 */
import { EQUIPMENT_PRESETS, estadoDoCenario, type DiagnosticScenarioId } from '../../src/core/simulador';
import { MotorCanvasFrigorifico } from '../../src/ui/simulador/canvas/RefrigerationCanvas';

export interface Cena {
  readonly nome: string;
  readonly cenario: DiagnosticScenarioId;
  /** Peça em foco (zoom), ou null para o circuito inteiro. */
  readonly foco: string | null;
  /** Velocidade da animação (1 normal, 0.25 câmera lenta). */
  readonly velocidade: number;
}

export const CENAS: readonly Cena[] = [
  { nome: 'Circuito inteiro · Normal', cenario: 'NORMAL', foco: null, velocidade: 1 },
  { nome: 'Zoom no compressor · Normal', cenario: 'NORMAL', foco: 'compressor', velocidade: 1 },
  { nome: 'Zoom no compressor · câmera lenta', cenario: 'NORMAL', foco: 'compressor', velocidade: 0.25 },
  { nome: 'Circuito inteiro · Hunting', cenario: 'EFEITO_HUNTING', foco: null, velocidade: 1 },
  { nome: 'Zoom na VET · Hunting', cenario: 'EFEITO_HUNTING', foco: 'expansao', velocidade: 1 },
];

function estatistica(ms: number[]) {
  const o = [...ms].sort((a, b) => a - b);
  const q = (f: number) => o[Math.min(o.length - 1, Math.floor(f * o.length))];
  const media = o.reduce((s, x) => s + x, 0) / o.length;
  return { media: +media.toFixed(3), p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), max: +o[o.length - 1].toFixed(3) };
}

/** Mede n quadros a dt fixo (1/hz). "gravar": só as chamadas JS; "pintado": com a rasterização forçada. */
async function medirCena(c: Cena, lado: number, hz: number, n: number) {
  const tela = document.getElementById('tela') as HTMLCanvasElement;
  tela.width = lado; tela.height = lado;
  const ctx = tela.getContext('2d', { alpha: false })!;
  const preset = EQUIPMENT_PRESETS.camara_fria_resfriados;
  const estado = estadoDoCenario(c.cenario, { fluido: preset.fluidoId, expansao: preset.expansao, compressor: preset.compressor });
  const motor = new MotorCanvasFrigorifico();
  motor.configurar({ estado, acessorios: preset.acessorios, tema: 'escuro' });
  motor.redimensionar(lado);
  if (c.foco) {
    const caixa = motor.caixaDoAlvo(c.foco);
    if (caixa) { motor.definirFoco(caixa); motor.focarCaixa(caixa, true); }
  }
  const dt = 1 / hz;
  // Aquecimento: deixa o JIT assentar e o zoom repintar nítido.
  for (let k = 0; k < 90; k++) motor.quadro(ctx, dt, c.velocidade);
  ctx.getImageData(0, 0, 1, 1);
  const gravar: number[] = [], pintado: number[] = [];
  for (let k = 0; k < n; k++) {
    const t0 = performance.now();
    motor.quadro(ctx, dt, c.velocidade);
    const t1 = performance.now();
    ctx.getImageData(0, 0, 1, 1); // força o desenho do quadro (inclui a rasterização)
    const t2 = performance.now();
    gravar.push(t1 - t0);
    pintado.push(t2 - t0);
    if (k % 30 === 29) await new Promise((r) => setTimeout(r, 0));
  }
  return { cena: c.nome, lado, hz, gravar: estatistica(gravar), pintado: estatistica(pintado) };
}

/** Custo da repintura nítida quando o zoom para (um quadro só, o pico). */
async function medirNitido(lado: number) {
  const tela = document.getElementById('tela') as HTMLCanvasElement;
  const ctx = tela.getContext('2d', { alpha: false })!;
  const preset = EQUIPMENT_PRESETS.camara_fria_resfriados;
  const estado = estadoDoCenario('NORMAL', { fluido: preset.fluidoId, expansao: preset.expansao, compressor: preset.compressor });
  const picos: number[] = [];
  for (let r = 0; r < 8; r++) {
    const motor = new MotorCanvasFrigorifico();
    motor.configurar({ estado, acessorios: preset.acessorios, tema: 'escuro' });
    motor.redimensionar(lado);
    motor.quadro(ctx, 1 / 120);
    const caixa = motor.caixaDoAlvo(r % 2 ? 'compressor' : 'expansao')!;
    motor.focarCaixa(caixa, true);
    let maior = 0;
    for (let k = 0; k < 40; k++) {
      const t0 = performance.now();
      motor.quadro(ctx, 1 / 120);
      ctx.getImageData(0, 0, 1, 1);
      maior = Math.max(maior, performance.now() - t0);
    }
    picos.push(maior);
  }
  return { cena: 'Pico ao repintar nítido (zoom parado)', lado, pintado: estatistica(picos) };
}

declare global { interface Window { medir: (lado: number, hz: number, n: number) => Promise<unknown[]> } }

window.medir = async (lado, hz, n) => {
  const saida: unknown[] = [];
  for (const c of CENAS) saida.push(await medirCena(c, lado, hz, n));
  saida.push(await medirNitido(lado));
  return saida;
};
