/**
 * Registra quando a página tem algo se movendo: animação ou transição em curso, quadro pedido pelo conteúdo, dedo na tela ou rolagem.
 * Serve para provar uma pausa. Só um intervalo em que nada disso existia pode deixar de contar como quadro perdido.
 */
const ROLAGEM_MS = 200, DEDO_MS = 120;
export interface Rastreio { /** Chamar a cada volta da tela, com o instante da página. */ olha: (p: number) => void; fim: () => [number, number][] }

export function rastrear(): Rastreio {
  const W = window, raf = W.requestAnimationFrame, caf = W.cancelAnimationFrame, animar = Element.prototype.animate;
  const ped = new Set<number>(), an = new Set<Animation>(), mud: [number, number][] = []; let dedo = 0, ate = 0;
  const poe = (l: Animation[]) => l.forEach((a) => { if (a.timeline === document.timeline) an.add(a); });
  const novo = (e: Event) => { const t = e.target; if (t instanceof Element) poe(t.getAnimations({ subtree: true })); };
  const desce = () => { dedo++; }, sobe = () => { dedo = Math.max(0, dedo - 1); ate = Math.max(ate, performance.now() + DEDO_MS); }, rola = () => { ate = Math.max(ate, performance.now() + ROLAGEM_MS); };
  W.requestAnimationFrame = (f) => { const id = raf.call(W, (t) => { ped.delete(id); f(t); }); ped.add(id); return id; };
  W.cancelAnimationFrame = (id) => { ped.delete(id); caf.call(W, id); };
  Element.prototype.animate = function (...x: Parameters<Element['animate']>) { const a = animar.apply(this, x); poe([a]); return a; };
  const O = { capture: true, passive: true } as const, L: [string, (e: Event) => void][] = [['transitionrun', novo], ['animationstart', novo], ['touchstart', desce], ['touchend', sobe], ['touchcancel', sobe], ['scroll', rola]];
  L.forEach(([n, f]) => document.addEventListener(n, f, O)); poe(document.getAnimations());
  return {
    olha: (p) => { let v = ped.size > 0 || dedo > 0 || p < ate ? 1 : 0; for (const a of an) { if (a.playState === 'finished' || a.playState === 'idle') an.delete(a); else if (a.playState === 'running') v = 1; } if (!mud.length || mud[mud.length - 1][1] !== v) mud.push([p, v]); },
    fim: () => { W.requestAnimationFrame = raf; W.cancelAnimationFrame = caf; Element.prototype.animate = animar; L.forEach(([n, f]) => document.removeEventListener(n, f, O)); return mud; },
  };
}
