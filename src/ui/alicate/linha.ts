/** Gráfico "Linha": linha amarela com preenchimento embaixo. */
import type { Amostra } from '../../core/historicoAlicate';
import type { Desenho, PontoTela, QuadroGrafico, Rotulos } from './quadro';

const M = { e: 54, d: 20, c: 14, b: 32 };

export function criarLinha(canvas: HTMLCanvasElement): Desenho | null {
  const c = canvas.getContext('2d');
  if (!c) return null;
  let W = 1, H = 1, dpr = 1;
  let onde = (_p: Amostra): PontoTela => ({ x: 0, y: 0 });
  return {
    tamanho(l, a) {
      W = l; H = a; dpr = Math.min(3, devicePixelRatio || 1);
      canvas.width = Math.round(l * dpr); canvas.height = Math.round(a * dpr);
    },
    desenhar(q: QuadroGrafico): Rotulos {
      const x = (t: number) => M.e + ((t - q.de) / (q.ate - q.de)) * (W - M.e - M.d);
      const y = (v: number) => H - M.b - ((v - q.eixo.lo) / (q.eixo.hi - q.eixo.lo)) * (H - M.b - M.c);
      onde = (p) => ({ x: x(p.t), y: y(p.v) });
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      c.lineWidth = 1; c.strokeStyle = '#2C3949';
      c.beginPath();
      for (const v of q.eixo.marcas) { const k = Math.round(y(v)) + 0.5; c.moveTo(M.e, k); c.lineTo(W - M.d, k); }
      c.stroke();

      c.save();
      c.beginPath(); c.rect(M.e - 3, M.c - 4, W - M.e - M.d + 6, H - M.b - M.c + 8); c.clip();
      const base = y(Math.max(q.eixo.lo, Math.min(q.eixo.hi, 0)));
      const g = c.createLinearGradient(0, M.c, 0, H - M.b);
      g.addColorStop(0, 'rgba(255,190,60,.62)'); g.addColorStop(1, 'rgba(255,170,50,.10)');
      for (const a of q.trechos) {
        const caminho = () => a.forEach((p, i) => (i ? c.lineTo(x(p.t), y(p.v)) : c.moveTo(x(p.t), y(p.v))));
        c.beginPath(); caminho();
        c.lineTo(x(a.at(-1)!.t), base); c.lineTo(x(a[0].t), base); c.closePath();
        c.fillStyle = g; c.fill();
        c.beginPath(); caminho();
        if (a.length === 1) c.lineTo(x(a[0].t) + 0.1, y(a[0].v));
        c.lineWidth = 3.2; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#FFD23F'; c.stroke();
      }
      if (q.marca) {
        const p = onde(q.marca);
        c.beginPath(); c.moveTo(p.x, M.c); c.lineTo(p.x, H - M.b);
        c.lineWidth = 1.5; c.strokeStyle = '#F6F9FF'; c.setLineDash([4, 4]); c.stroke(); c.setLineDash([]);
        bola(p, 5.5, '#F6F9FF');
      }
      c.restore();
      const fim = q.trechos.at(-1)?.at(-1);
      if (fim && fim.v >= q.eixo.lo && fim.v <= q.eixo.hi) {
        const p = onde(fim);
        c.beginPath(); c.arc(p.x, p.y, 11, 0, 7); c.fillStyle = 'rgba(255,210,63,.3)'; c.fill();
        bola(p, 6, '#FFD23F');
      }
      return {
        valores: q.eixo.marcas.map((v) => ({ v, x: M.e - 10, y: y(v) })),
        tempos: [0, 0.5, 1].map((f) => ({ f, x: M.e + f * (W - M.e - M.d), y: H - M.b + 17 })),
      };
      function bola(p: PontoTela, r: number, cor: string) {
        c!.beginPath(); c!.arc(p.x, p.y, r, 0, 7); c!.fillStyle = cor; c!.fill(); c!.lineWidth = 2; c!.strokeStyle = '#0D131B'; c!.stroke();
      }
    },
    onde: (p) => onde(p),
    soltar() { /* nada preso */ },
  };
}
