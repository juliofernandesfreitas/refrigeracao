/** Geada da tela em escala: camada fina e translúcida com cristais, para a peça e o fluido continuarem à vista. */
import { aleatorio, type Ctx2D, type Ponto } from '../canvas/desenho';

/** Cristais sobre um tubo: poucos no meio, muitos nas bordas. */
export function pintarGeadaNoTubo(ctx: Ctx2D, pontos: readonly Ponto[], largura: number, semente: number): void {
  const r = aleatorio(semente);
  ctx.beginPath();
  pontos.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(226, 242, 255, 0.34)';
  ctx.lineWidth = largura + 9;
  ctx.stroke();
  const finos = new Path2D(), graos = new Path2D();
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1], b = pontos[i], d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 0.5) continue;
    const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    for (let n = d * 1.5; n > 0; n--) {
      const l = r() * d, lado = r() < 0.5 ? -1 : 1, v = lado * (largura / 2) * (1 - 0.6 * r() ** 2);
      const x = a.x + ux * l - uy * v, y = a.y + uy * l + ux * v;
      if (r() < 0.45) {
        const c = 3 + 8 * r(), g = (r() - 0.5) * 1.7, nx = -uy * lado, ny = ux * lado;
        finos.moveTo(x, y);
        finos.lineTo(x + (nx * Math.cos(g) - ny * Math.sin(g)) * c, y + (nx * Math.sin(g) + ny * Math.cos(g)) * c);
      } else {
        const q = 0.7 + 2 * r();
        graos.moveTo(x + q, y);
        graos.arc(x, y, q, 0, 2 * Math.PI);
      }
    }
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke(finos);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill(graos);
}
