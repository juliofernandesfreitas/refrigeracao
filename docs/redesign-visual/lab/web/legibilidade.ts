/** Letra, contraste e alcance dos botões de uma tela, medidos no que o navegador desenhou. Vale para o Lab e para o aplicativo real. */
export interface Leitura {
  textos: number; /** Menor letra, em px do celular. */ menor: number | null; menores: string[]; /** Textos abaixo de 12 e de 14 px. */ abaixo12: number; abaixo14: number;
  /** Contraste só é calculado sobre fundo liso. Imagem, degradê e desenho ficam em `semConta`. */
  contaram: number; semConta: number; pior: number | null; fracos: string[]; nFracos: number;
  botoes: number; /** Botões com menos de 48 dp de desenho em algum lado; a área real de toque é conferida em Achados. */ pequenos: number;
  /** Botões a menos de 8 dp de outro: fácil acertar o vizinho. */ colados: number; /** Botões no terço de cima, longe do polegar com o celular numa mão só. */ noAlto: number;
}
type Cor = [number, number, number, number];
export function cor(s: string): Cor | null {
  let m = /^rgba?\(([^)]+)\)/.exec(s); if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; }
  m = /^color\(srgb ([^)]+)\)/.exec(s); if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1]; }
  return null;
}
const sobre = (a: Cor, b: Cor): Cor => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1) as Cor;
const lum = (c: Cor) => { const f = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
export const contraste = (a: Cor, b: Cor) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pai = (e: Element): Element | null => e.parentElement ?? ((e.getRootNode() as ShadowRoot).host ?? null);

/** Fundo liso por trás de um texto, somando as transparências. Nulo quando há imagem, degradê ou desenho no caminho. */
function fundo(e: Element): Cor | null {
  const pilha: Cor[] = [];
  for (let k: Element | null = e; k; k = pai(k)) {
    const s = (k.ownerDocument.defaultView ?? window).getComputedStyle(k); if (k instanceof (k.ownerDocument.defaultView as Window & typeof globalThis).SVGElement) return null;
    if (s.backgroundImage !== 'none' || Number(s.opacity) < 1) return null; const c = cor(s.backgroundColor); if (!c) return null; if (c[3] > 0) pilha.push(c); if (c[3] >= 1) break;
  }
  if (!pilha.length || pilha[pilha.length - 1][3] < 1) pilha.push([255, 255, 255, 1]);
  return pilha.reduceRight((b, a) => sobre(a, b));
}
export function analisar(raiz: Element | ShadowRoot): Leitura {
  const doc = raiz.ownerDocument!, W = doc.defaultView as Window & typeof globalThis, H = W.innerHeight, L = W.innerWidth, r: Leitura = { textos: 0, menor: null, menores: [], abaixo12: 0, abaixo14: 0, contaram: 0, semConta: 0, pior: null, fracos: [], nFracos: 0, botoes: 0, pequenos: 0, colados: 0, noAlto: 0 };
  const w = doc.createTreeWalker(raiz, W.NodeFilter.SHOW_TEXT), peq: [number, string][] = [], fr: [number, string][] = [];
  const some = (e: Element) => { for (let k: Element | null = e; k; k = pai(k)) { const s = W.getComputedStyle(k); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) <= 0.05) return true; } return false; };
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent?.trim(), e = n.parentElement; if (!t || !e || e.closest('style,script,.so-leitor,.sr-only,[aria-hidden=true]') || some(e)) continue;
    const q = doc.createRange(); q.selectNodeContents(n); const b = q.getBoundingClientRect(); if (b.width < 3 || b.height < 3 || b.right < 0 || b.left > L) continue;
    const s = W.getComputedStyle(e), m = (e as unknown as SVGGraphicsElement).getScreenCTM?.(), px = parseFloat(s.fontSize) * (m ? Math.hypot(m.a, m.b) : 1); r.textos++; if (px < 11.95) r.abaixo12++; if (px < 13.95) r.abaixo14++; peq.push([px, t.slice(0, 24)]);
    const f = fundo(e), c = f && cor(s.color); if (!f || !c) { r.semConta++; continue; } if (e.closest(':disabled,[aria-disabled=true]')) continue;
    const k = contraste(sobre(c, f), f), grande = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700); r.contaram++; r.pior = Math.min(r.pior ?? 99, k); if (k < (grande ? 3 : 4.5)) fr.push([k, t.slice(0, 24)]);
  }
  peq.sort((a, b) => a[0] - b[0]); r.menor = peq[0]?.[0] ?? null; r.menores = peq.filter((x) => x[0] < 13.95).slice(0, 4).map(([p, t]) => `${t}: ${p.toFixed(1).replace('.', ',')} px`);
  fr.sort((a, b) => a[0] - b[0]); r.nFracos = fr.length; r.fracos = fr.slice(0, 4).map(([k, t]) => `${t}: ${k.toFixed(1).replace('.', ',')} para 1`);
  const bs = [...raiz.querySelectorAll('button,a[href],select,input,[role=button]')].filter((x) => !some(x)).map((x) => x.getBoundingClientRect()).filter((x) => x.width > 1 && x.height > 1 && x.bottom > 0 && x.top < H && x.right > 0 && x.left < L);
  r.botoes = bs.length; r.pequenos = bs.filter((x) => x.width < 47.5 || x.height < 47.5).length; r.noAlto = bs.filter((x) => (x.top + x.bottom) / 2 < H / 3).length;
  r.colados = bs.filter((a, i) => bs.some((b, j) => i !== j && (a.width < 47.5 || a.height < 47.5) && Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom) < 8 && !(a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom) && !(b.left <= a.left && b.right >= a.right && b.top <= a.top && b.bottom >= a.bottom))).length;
  return r;
}
export const textoLeitura = (l: Leitura): string[] => [
  `Menor letra ${l.menor == null ? 'sem leitura' : `${l.menor.toFixed(1).replace('.', ',')} px`}; ${l.abaixo12} textos abaixo de 12 px e ${l.abaixo14} abaixo de 14, de ${l.textos}`,
  `Contraste fraco em ${l.nFracos} de ${l.contaram} textos sobre fundo liso${l.pior == null ? '' : `, pior ${l.pior.toFixed(1).replace('.', ',')} para 1`}; ${l.semConta} sobre desenho ou degradê, sem conta`,
  `${l.pequenos} de ${l.botoes} botões com menos de 48 dp no desenho; ${l.colados} deles colados em outro; ${l.noAlto} no terço de cima`,
];
