/** Telas do teste "Conferir a evidência": código visual em ritmo conhecido e cargas conhecidas. */
import { useEffect, useRef } from 'preact/hooks';

export const BITS = 12, RITMOS = [120, 60, 30, 10, 0] as const;
export interface Marca { p: number; codigo: number }
export const marcasCodigo: Marca[] = [];

/** Faixa de células: branca, 12 bits, preta. Muda no ritmo pedido e em mais nada; com ritmo 0, fica imóvel. */
export function CodigoVisual({ ritmo }: { ritmo: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d', { alpha: false })!, n = BITS + 2; c.width = n * 8; c.height = 8; marcasCodigo.length = 0;
    let cod = 0, id = 0, prox = 0;
    const pinta = (p: number) => { for (let i = 0; i < n; i++) { x.fillStyle = i === 0 || (i < n - 1 && (cod >> (BITS - i)) & 1) ? '#fff' : '#000'; x.fillRect(i * 8, 0, 8, 8); } if (marcasCodigo.length < 60000) marcasCodigo.push({ p, codigo: cod }); cod = (cod + 1) % (1 << BITS); };
    pinta(performance.now()); if (!ritmo) return;
    const passo = 1000 / ritmo; prox = performance.now() + passo;
    // Meio milissegundo de folga: sem ela, um ritmo igual ao da tela perderia quadros por arredondamento.
    const f = (t: number) => { if (t >= prox - 0.5) { pinta(t); prox = Math.max(prox + passo, t); } id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [ritmo]);
  return <div class="ev-tela"><p>Conferindo a evidência</p><canvas ref={cv} class="ev-cod" aria-hidden="true" /><small>{ritmo ? `Código mudando ${ritmo} vezes por segundo` : 'Código parado'}</small></div>;
}

export type Carga = 'base' | 'js' | 'desenho' | 'memjs' | 'memgraf';
export const CARGAS: Record<Carga, { nome: string; olhar: string[] }> = {
  base: { nome: 'Sem carga', olhar: [] },
  js: { nome: 'JavaScript em metade de um núcleo', olhar: ['cpuPct'] },
  desenho: { nome: 'Desenho pesado na tela', olhar: ['cpuPct', 'gpu'] },
  memjs: { nome: '96 MB no JavaScript', olhar: ['rssMax', 'pss'] },
  memgraf: { nome: '96 MB em imagens', olhar: ['rssMax', 'graficos', 'pss'] },
};
/** Gera uma carga de tamanho conhecido enquanto está na tela. */
export function TelaCarga({ c }: { c: Carga }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let id = 0, t = 0, guarda: unknown[] = [];
    if (c === 'js') { const f = () => { const a = performance.now(); let s = 0; while (performance.now() - a < 8) s += Math.sqrt(s + 1); guarda[0] = s; t = window.setTimeout(f, 8); }; f(); }
    if (c === 'desenho') { const k = cv.current!, x = k.getContext('2d')!; k.width = innerWidth * devicePixelRatio; k.height = innerHeight * devicePixelRatio; let q = 0; const f = () => { q++; for (let i = 0; i < 24; i++) { const g = x.createRadialGradient(k.width / 2, k.height / 2, 0, k.width / 2 + Math.sin(q / 9 + i) * 300, k.height / 2, k.width); g.addColorStop(0, `hsla(${(q + i * 15) % 360} 70% 50% / .2)`); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, k.width, k.height); } id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); }
    if (c === 'memjs') guarda = Array.from({ length: 12 }, () => { const a = new Uint8Array(8 << 20); for (let i = 0; i < a.length; i += 1024) a[i] = i; return a; });
    if (c === 'memgraf') guarda = Array.from({ length: 6 }, (_, i) => { const k = document.createElement('canvas'); k.width = k.height = 2048; const x = k.getContext('2d')!; x.fillStyle = `hsl(${i * 60} 60% 50%)`; x.fillRect(0, 0, 2048, 2048); k.className = 'ev-tex'; k.style.left = `${i * 50}px`; cv.current!.parentElement!.append(k); return k; });
    return () => { cancelAnimationFrame(id); clearTimeout(t); guarda.forEach((g) => { if (g instanceof HTMLCanvasElement) { g.width = g.height = 0; g.remove(); } }); guarda = []; };
  }, [c]);
  return <div class="ev-tela"><canvas ref={cv} class="ev-cheio" aria-hidden="true" /><p>{CARGAS[c].nome}</p></div>;
}
export interface Percebido { carga: Carga; medidor: string; antes: number | null; com: number | null; percebeu: boolean | null; texto: string }
const LIM: Record<string, [string, number, string]> = { cpuPct: ['CPU do processo do Lab', 15, 'pontos'], gpu: ['Tempo de GPU da janela', 1, 'ms'], rssMax: ['Memória residente', 40, 'MB'], pss: ['Memória do processo (depois)', 40, 'MB'], graficos: ['Memória gráfica (depois)', 40, 'MB'] };
/** Diz o que cada medidor percebeu de uma carga conhecida. Perceber não prova cobertura completa; não perceber prova que falta. */
export function perceber(r: Partial<Record<Carga, Record<string, number | null>>>): Percebido[] {
  const o: Percebido[] = []; for (const [c, { olhar, nome }] of Object.entries(CARGAS) as [Carga, (typeof CARGAS)[Carga]][]) for (const m of olhar) {
    const a = r.base?.[m] ?? null, b = r[c]?.[m] ?? null, [n, min, un] = LIM[m], d = a == null || b == null ? null : b - a, f = (x: number) => x.toFixed(1).replace('.', ',').replace('-', '\u2212');
    o.push({ carga: c, medidor: n, antes: a, com: b, percebeu: d == null ? null : d >= min, texto: d == null ? `${nome}: ${n} sem leitura` : `${nome}: ${n} ${d >= min ? 'percebeu' : 'não percebeu'} (${d >= 0 ? '+' : ''}${f(d)} ${un})` });
  }
  return o;
}
