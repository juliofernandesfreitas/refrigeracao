/** Conferidor de layout: textos que se cruzam, textos cortados sem rolagem e alvos de toque pequenos. Serve a qualquer tela HTML. */
export interface Achados { sobrepostos: string[]; cortados: string[]; alvos: string[] }
/** Mínimos da área de toque, em unidades lógicas: qualquer botão e ação de campo (usada com luva ou em pé). */
export const ALVO = { geral: 48, campo: 56 };
interface Texto { q: DOMRect; x0: number; x1: number; y0: number; y1: number; cortado: Element | null; s: string; el: Element }

const classe = (e: Element) => (e.closest('[class]')?.getAttribute('class') ?? e.tagName).split(' ')[0];
const janela = (e: Element) => e.ownerDocument.defaultView ?? window;
const visivel = (e: Element, raiz: Element) => { for (let k: Element | null = e; k && k !== raiz; k = k.parentElement) { const c = getComputedStyle(k); if (c.visibility === 'hidden' || +c.opacity <= 0.05) return false; } return true; };

/** Parte visível de um retângulo e quem o corta sem dar rolagem. */
function recorte(el: Element, q: DOMRect) {
  let { left, right, top, bottom } = q, cortado: Element | null = null, rola = false;
  for (let k: Element | null = el; k && k !== el.ownerDocument.documentElement; k = k.parentElement) {
    const c = getComputedStyle(k), cx = c.overflowX !== 'visible', cy = c.overflowY !== 'visible'; if (!cx && !cy) continue;
    const z = k.getBoundingClientRect(), sx = /auto|scroll/.test(c.overflowX) && k.scrollWidth > k.clientWidth + 1, sy = /auto|scroll/.test(c.overflowY) && k.scrollHeight > k.clientHeight + 1;
    if (!rola && ((cx && !sx && (q.right > z.right + 2 || q.left < z.left - 2)) || (cy && !sy && (q.bottom > z.bottom + 3 || q.top < z.top - 3)))) cortado ??= k;
    if (sx || sy) rola = true;
    left = Math.max(left, z.left); right = Math.min(right, z.right); top = Math.max(top, z.top); bottom = Math.min(bottom, z.bottom);
  }
  return { left, right, top, bottom, cortado };
}

/** Área que responde ao toque: anda do centro para fora enquanto o ponto ainda pertence ao botão. Inclui áreas ampliadas por ::before. */
export function areaDeToque(b: Element): { l: number; a: number } {
  const { innerWidth, innerHeight } = janela(b);
  const v = b.getBoundingClientRect(); if (v.top < 0 || v.bottom > innerHeight || v.left < 0 || v.right > innerWidth) b.scrollIntoView({ block: 'center', inline: 'center' });
  const r = b.getBoundingClientRect(), x = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2, y = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2;
  const meu = (px: number, py: number) => { const e = (b.getRootNode() as Document | ShadowRoot).elementFromPoint(px, py); return !!e && (e === b || b.contains(e)); };
  // Fora da parte visível não há como sondar: vale o retângulo do botão.
  if (r.bottom < 1 || r.top > innerHeight - 1 || r.right < 1 || r.left > innerWidth - 1 || !meu(x, y)) return { l: r.width, a: r.height };
  const anda = (dx: number, dy: number) => { let n = 0; while (n < 60 && meu(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
  // Um botão parcialmente fora da tela ou coberto por uma barra fixa conta pelo desenho inteiro: a rolagem o descobre.
  return { l: Math.max(r.width, Math.min(120, anda(-1, 0) + anda(1, 0) + 1)), a: Math.max(r.height, anda(0, -1) + anda(0, 1) + 1) };
}

/** `campo` reconhece, pelo rótulo, as ações usadas em campo. */
export function conferir(raiz: Element, campo?: RegExp): Achados {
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
    if (b.closest('.a-roda') || !visivel(b, raiz)) continue;
    const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const nome = (b.getAttribute('aria-label') ?? b.textContent ?? '').trim(), min = campo?.test(nome) ? ALVO.campo : ALVO.geral;
    if (r.width >= min - 0.5 && r.height >= min - 0.5) continue;
    const t = areaDeToque(b); if (t.l < min - 0.5 || t.a < min - 0.5) A.add(`${nome.replace(/[\d−,.]+/g, '#').slice(0, 26)} (${classe(b)}): ${Math.round(t.l)} × ${Math.round(t.a)}, mínimo ${min}`);
  }
  return { sobrepostos: [...S], cortados: [...C], alvos: [...A] };
}
