/**
 * Registra quando a página tem algo se movendo: animação ou transição em curso, quadro pedido pelo conteúdo, dedo na tela ou rolagem.
 * Serve para provar uma pausa. Só um intervalo em que nada disso existia pode deixar de contar como quadro perdido.
 */
const ROLAGEM_MS = 200, DEDO_MS = 120;
export interface Rastreio { /** Chamar a cada volta da tela, com o instante da página. */ olha: (p: number) => void; fim: () => [number, number][] }

type Janela = Window & typeof globalThis;
/** `W` é a janela onde o conteúdo vive: a do Lab ou a do aplicativo real. `extras` são as telas isoladas (Shadow DOM), cujos avisos não chegam ao documento. */
export function rastrear(W: Janela = window, extras: ShadowRoot[] = []): Rastreio {
  const document = W.document, raf = W.requestAnimationFrame, caf = W.cancelAnimationFrame, Element = W.Element, animar = Element.prototype.animate, raizes: (Document | ShadowRoot)[] = [document, ...extras];
  const ped = new Set<number>(), an = new Set<Animation>(), mud: [number, number][] = []; let dedo = 0, ate = 0;
  const poe = (l: Animation[]) => l.forEach((a) => { if (a.timeline === document.timeline) an.add(a); });
  const novo = (e: Event) => { const t = e.target; if (t instanceof Element) poe(t.getAnimations({ subtree: true })); };
  // O mesmo toque passa pela tela isolada e pelo documento: conta uma vez.
  let ult: Event | null = null; const vez = (e: Event) => { if (e === ult) return false; ult = e; return true; };
  const desce = (e: Event) => { if (vez(e)) dedo++; }, sobe = (e: Event) => { if (!vez(e)) return; dedo = Math.max(0, dedo - 1); ate = Math.max(ate, performance.now() + DEDO_MS); }, rola = () => { ate = Math.max(ate, performance.now() + ROLAGEM_MS); };
  W.requestAnimationFrame = (f) => { const id = raf.call(W, (t) => { ped.delete(id); f(t); }); ped.add(id); return id; };
  W.cancelAnimationFrame = (id) => { ped.delete(id); caf.call(W, id); };
  Element.prototype.animate = function (...x: Parameters<Element['animate']>) { const a = animar.apply(this, x); poe([a]); return a; };
  const O = { capture: true, passive: true } as const, L: [string, (e: Event) => void][] = [['transitionrun', novo], ['animationstart', novo], ['touchstart', desce], ['touchend', sobe], ['touchcancel', sobe], ['scroll', rola]];
  raizes.forEach((r) => { L.forEach(([n, f]) => r.addEventListener(n, f, O)); poe(r.getAnimations()); });
  return {
    olha: (p) => { let v = ped.size > 0 || dedo > 0 || p < ate ? 1 : 0; for (const a of an) { if (a.playState === 'finished' || a.playState === 'idle') an.delete(a); else if (a.playState === 'running') v = 1; } if (!mud.length || mud[mud.length - 1][1] !== v) mud.push([p, v]); },
    fim: () => { W.requestAnimationFrame = raf; W.cancelAnimationFrame = caf; Element.prototype.animate = animar; raizes.forEach((r) => L.forEach(([n, f]) => r.removeEventListener(n, f, O))); return mud; },
  };
}
