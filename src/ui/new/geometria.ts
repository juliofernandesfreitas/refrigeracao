/**
 * Desenho do tema New (só geometria e séries; nenhuma regra de diagnóstico).
 * Manômetro em arco de 266° (de 137° a 403°, sentido horário), como no protótipo do Galaxy S25 Ultra,
 * e curvas suaves com buracos onde o instrumento ficou sem sinal.
 */

/** Centro do arco no viewBox 0 0 196 182 dos manômetros. */
export const CX = 98;
export const CY = 99;
export const ANG_INICIO = 137;
export const ANG_FIM = 403;

const n2 = (x: number) => x.toFixed(2);

/** Ponto do círculo de raio r no ângulo a (graus, 0° = direita, sentido horário). */
export function polar(r: number, a: number, cx = CX, cy = CY): [number, number] {
  const rad = (a * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/** Caminho SVG do arco de raio r entre os ângulos a e b. */
export function arco(r: number, a: number, b: number, cx = CX, cy = CY): string {
  const [x0, y0] = polar(r, a, cx, cy);
  const [x1, y1] = polar(r, b, cx, cy);
  return `M ${n2(x0)} ${n2(y0)} A ${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${n2(x1)} ${n2(y1)}`;
}

/** Fração 0 a 1 do valor na escala [0, fundo], presa nas pontas. */
export function fracaoEscala(valor: number | null, fundo: number, inicio = 0): number {
  if (valor === null || !Number.isFinite(valor) || fundo <= inicio) return 0;
  return Math.min(1, Math.max(0, (valor - inicio) / (fundo - inicio)));
}

/** Ângulo do ponteiro (ponta do arco aceso) para a fração f. */
export const anguloDe = (f: number) => ANG_INICIO + (ANG_FIM - ANG_INICIO) * Math.min(1, Math.max(0, f));

export interface Traco { d: string; grosso: boolean; aceso: boolean }

/** Marcas do mostrador: `n` divisões, a cada `cada` uma maior; acesas até a fração f. */
export function tracos(n: number, f: number, cada = 5, r: [number, number, number] = [74, 70, 79]): Traco[] {
  const out: Traco[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ANG_INICIO + ((ANG_FIM - ANG_INICIO) * i) / n;
    const grosso = i % cada === 0;
    const [x0, y0] = polar(grosso ? r[1] : r[0], a);
    const [x1, y1] = polar(r[2], a);
    out.push({ d: `M ${n2(x0)} ${n2(y0)} L ${n2(x1)} ${n2(y1)}`, grosso, aceso: i / n <= f + 1e-9 });
  }
  return out;
}

/**
 * Curva suave (Bézier cúbica, como no protótipo) pelos pontos; null parte a curva em pedaços
 * (o instrumento ficou sem sinal: a linha para em vez de inventar o trecho).
 * Devolve um caminho por pedaço, com os pontos já na tela.
 */
export function curvas(valores: readonly (number | null)[], x: (i: number) => number, y: (v: number) => number): { linha: string; inicio: [number, number]; fim: [number, number] }[] {
  const pedacos: number[][] = [];
  let atual: number[] = [];
  valores.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) { if (atual.length) pedacos.push(atual); atual = []; } else atual.push(i);
  });
  if (atual.length) pedacos.push(atual);
  return pedacos.map((idx) => {
    const p = idx.map((i) => [x(i), y(valores[i] as number)] as [number, number]);
    let d = `M${n2(p[0][0])} ${n2(p[0][1])}`;
    if (p.length === 1) d += ` L${n2(p[0][0] + 0.5)} ${n2(p[0][1])}`;
    for (let k = 1; k < p.length; k++) {
      const a = p[Math.max(0, k - 2)], b = p[k - 1], c = p[k], e = p[Math.min(p.length - 1, k + 1)];
      const passo = (c[0] - b[0]) / 3;
      d += ` C${n2(b[0] + passo)} ${n2(b[1] + (c[1] - a[1]) / 6)} ${n2(c[0] - passo)} ${n2(c[1] - (e[1] - b[1]) / 6)} ${n2(c[0])} ${n2(c[1])}`;
    }
    return { linha: d, inicio: p[0], fim: p[p.length - 1] };
  });
}

/** Área sob uma curva (fecha o caminho na base `yBase`). */
export function areaSob(linha: string, xIni: number, xFim: number, yBase: number): string {
  return `${linha}L${n2(xFim)} ${n2(yBase)}L${n2(xIni)} ${n2(yBase)}Z`;
}

/** Topo "redondo" da escala do gráfico: o próximo múltiplo de `passo` acima de max × folga. */
export function topoEscala(max: number, passo: number, minimo: number, folga = 1.1): number {
  if (!Number.isFinite(max) || max <= 0) return minimo;
  return Math.max(minimo, Math.ceil((max * folga) / passo) * passo);
}

/**
 * Série em janelas iguais (um valor por balde, o último que caiu nele), do instante `de` até `ate` (s).
 * Balde sem leitura vira null: o gráfico mostra o buraco de quando o instrumento caiu.
 * Os pontos chegam em ordem de tempo (como a gravação guarda).
 */
export function baldes<P extends readonly [number, ...unknown[]]>(pontos: readonly P[], de: number, ate: number, n: number): (P | null)[] {
  const out: (P | null)[] = new Array(n).fill(null);
  if (n <= 0 || ate <= de) return out;
  const largura = (ate - de) / n;
  // Busca binária do primeiro ponto da janela: gravações longas têm dezenas de milhares de pontos.
  let lo = 0, hi = pontos.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (pontos[m][0] < de) lo = m + 1; else hi = m; }
  for (let i = lo; i < pontos.length; i++) {
    const t = pontos[i][0];
    if (t > ate) break;
    const k = Math.min(n - 1, Math.floor((t - de) / largura));
    out[k] = pontos[i];
  }
  return out;
}

/**
 * Variação em 1 minuto: último valor menos o valor de ~60 s antes (o mais perto entre 45 e 75 s antes).
 * null quando não há leitura nesse intervalo (gravação curta ou buraco).
 */
export function variacaoMinuto(pontos: readonly (readonly [number, number | null, ...unknown[]])[]): number | null {
  let ult = -1;
  for (let i = pontos.length - 1; i >= 0; i--) if (pontos[i][1] !== null) { ult = i; break; }
  if (ult < 0) return null;
  const [t1, v1] = pontos[ult];
  let melhor: number | null = null, dist = Infinity;
  for (let i = ult - 1; i >= 0; i--) {
    const dt = t1 - pontos[i][0];
    if (dt > 75) break;
    const v = pontos[i][1];
    if (dt >= 45 && v !== null && Math.abs(dt - 60) < dist) { dist = Math.abs(dt - 60); melhor = v; }
  }
  return melhor === null ? null : (v1 as number) - melhor;
}

/** hh:mm:ss de uma duração em segundos (cronômetro laranja). */
export function cronometro(s: number): string {
  const t = Math.max(0, Math.floor(s));
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map((x) => String(x).padStart(2, '0')).join(':');
}

/** hh:mm:ss da hora local de um instante (ms). */
export function horaLocal(ms: number): string {
  const d = new Date(ms);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':');
}
