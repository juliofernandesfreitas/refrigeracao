/** Conferidor de layout: textos que se cruzam, textos cortados sem rolagem e alvos de toque pequenos. Serve a qualquer tela HTML. */
export interface Achados { sobrepostos: string[]; cortados: string[]; alvos: string[] }
interface Texto { q: DOMRect; x0: number; x1: number; y0: number; y1: number; cortado: Element | null; s: string; el: Element }

const classe = (e: Element) => (e.closest('[class]')?.getAttribute('class') ?? e.tagName).split(' ')[0];
const visivel = (e: Element, raiz: Element) => { for (let k: Element | null = e; k && k !== raiz; k = k.parentElement) { const c = getComputedStyle(k); if (c.visibility === 'hidden' || +c.opacity <= 0.05) return false; } return true; };

/** Parte visível de um retângulo e quem o corta sem dar rolagem. */
function recorte(el: Element, q: DOMRect) {
  let { left, right, top, bottom } = q, cortado: Element | null = null, rola = false;
  for (let k: Element | null = el; k && k !== document.documentElement; k = k.parentElement) {
    const c = getComputedStyle(k), cx = c.overflowX !== 'visible', cy = c.overflowY !== 'visible'; if (!cx && !cy) continue;
    const z = k.getBoundingClientRect(), sx = /auto|scroll/.test(c.overflowX) && k.scrollWidth > k.clientWidth + 1, sy = /auto|scroll/.test(c.overflowY) && k.scrollHeight > k.clientHeight + 1;
    if (!rola && ((cx && !sx && (q.right > z.right + 2 || q.left < z.left - 2)) || (cy && !sy && (q.bottom > z.bottom + 3 || q.top < z.top - 3)))) cortado ??= k;
    if (sx || sy) rola = true;
    left = Math.max(left, z.left); right = Math.min(right, z.right); top = Math.max(top, z.top); bottom = Math.min(bottom, z.bottom);
  }
  return { left, right, top, bottom, cortado };
}

export function conferir(raiz: Element): Achados {
  const T: Texto[] = [], w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const s = n.textContent?.trim(), el = n.parentElement; if (!s || !el) continue;
    // data-aud="fora" e a chave giratória: cortes que fazem parte do desenho.
    if (el.closest('style,.so-leitor,[data-aud=fora],.a-roda') || !visivel(el, raiz)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const q of r.getClientRects()) {
      if (q.width < 3) continue;
      const m = (el as unknown as SVGGraphicsElement).getScreenCTM?.(), fs = parseFloat(getComputedStyle(el).fontSize) * (m ? Math.hypot(m.a, m.b) : 1), meio = (q.top + q.bottom) / 2, c = recorte(el, q);
      // Usa a altura da tinta das letras, não a da linha, para não acusar números grandes à toa.
      T.push({ q, x0: c.left + 1, x1: c.right - 1, y0: Math.max(c.top, meio - fs * 0.36), y1: Math.min(c.bottom, meio + fs * 0.42), cortado: c.cortado, s: s.slice(0, 22), el });
    }
  }
  const opacoSobre = (a: Element, b: Element) => { for (let k: Element | null = b; k && !k.contains(a); k = k.parentElement) if (!/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(getComputedStyle(k).backgroundColor)) return true; return false; };
  const S = new Set<string>(), C = new Set<string>(), A = new Set<string>();
  T.forEach((a, i) => {
    if (a.cortado && !a.el.closest('[aria-hidden=true]')) C.add(`${a.s} (${classe(a.el)} em ${classe(a.cortado)})`);
    for (let j = i + 1; j < T.length; j++) { const b = T[j]; if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2 && !opacoSobre(a.el, b.el) && !opacoSobre(b.el, a.el)) S.add(`${a.s} × ${b.s} (${classe(a.el)}, ${classe(b.el)})`); }
  });
  for (const b of raiz.querySelectorAll('button,a[href],select,input')) {
    if (b.closest('.a-roda') || !visivel(b, raiz)) continue; const r = b.getBoundingClientRect();
    if (r.width > 0 && (r.width < 44 || r.height < 44)) A.add(`${(b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 22)} (${classe(b)}): ${Math.round(r.width)} × ${Math.round(r.height)}`);
  }
  return { sobrepostos: [...S], cortados: [...C], alvos: [...A] };
}
