/** Gestos de cada cena, sempre iguais. Cada passo confere se a ação aconteceu; se não, o trecho não vale. Para outras telas, troque junto com cenas.tsx. */
import { ensaio } from './ponte';
import { acha, desvio } from './oficial';

export type Gesto = { toca: string } | { arrasta: string; dx?: number; dy?: number; ms?: number };
/** `muda`: seletor cujo estado (rolagem, atributos e texto) precisa mudar; `abre`/`fecha`: seletor que precisa surgir ou sumir. */
export type Acao = Gesto & { nome: string; /** Só faz se houver o que rolar: nem todo tema tem a mesma altura de página. */ seRolar?: boolean; muda?: string; abre?: string; fecha?: string };

const detalhe = (alvo: string): Acao[] => [{ nome: 'abrir detalhe', toca: alvo, abre: '.fo' }, { nome: 'fechar detalhe', toca: '.fo-x', fecha: '.fo' }];
const rolar = (alvo: string, d = 0.5): Acao[] => [{ nome: 'rolar para baixo', arrasta: alvo, dy: -d, ms: 380, muda: alvo }, { nome: 'rolar para cima', arrasta: alvo, dy: d, ms: 380, muda: alvo }];
export const ROTEIROS: Record<string, Acao[]> = {
  a1: [{ nome: 'girar a chave', arrasta: '.a-chave', dx: -0.3, ms: 320, muda: '.a-roda' }, { nome: 'voltar a chave', arrasta: '.a-chave', dx: 0.3, ms: 320, muda: '.a-roda' }, ...detalhe('.jan'), ...detalhe('.a-p')],
  a2: [{ nome: 'girar a chave', arrasta: '.a-chave', dx: -0.3, ms: 320, muda: '.a-roda' }, { nome: 'voltar a chave', arrasta: '.a-chave', dx: 0.3, ms: 320, muda: '.a-roda' }, ...detalhe('.rg'), ...detalhe('.ft')],
  b: [{ nome: 'aproximar na baixa', toca: '.b-vistas button:nth-child(2)', muda: '.b-vistas' }, { nome: 'voltar a tudo', toca: '.b-vistas button:nth-child(1)', muda: '.b-vistas' }, { nome: 'abrir a tabela', arrasta: '.b-puxa', dy: -8, ms: 380, muda: '.b-folha' }, { nome: 'fechar a tabela', arrasta: '.b-puxa', dy: 8, ms: 380, muda: '.b-folha' }, ...detalhe('.b-tres button')],
  c1: [...rolar('.c-tela', 0.35), ...detalhe('.c-b'), { nome: 'subir um nível', toca: '.c-trilha button:first-child', muda: '.c-tela' }, { nome: 'voltar à câmara', toca: '.c-eqp', muda: '.c-tela' }],
  c2: [...detalhe('.md2'), { nome: 'abrir desvios', toca: '.q2-b', abre: '.fo' }, { nome: 'fechar desvios', toca: '.fo-x', fecha: '.fo' }, ...detalhe('.md2:nth-child(3)')],
  d: [{ nome: 'próxima etapa', arrasta: '.d-trilho', dx: -0.7, ms: 300, muda: '.d-trilho' }, { nome: 'etapa anterior', arrasta: '.d-trilho', dx: 0.7, ms: 300, muda: '.d-trilho' }, ...detalhe('.d-heroi'), ...detalhe('.d-sr')],
  e: [...rolar('.e-corpo'), ...detalhe('.e-pr'), ...rolar('.e-corpo')],
  f: [...rolar('.f-corpo'), ...detalhe('.f-b'), ...rolar('.f-corpo')],
  h: [{ nome: 'girar o modelo', arrasta: '.h-cv', dx: 0.45, ms: 600, muda: '.h-lns' }, { nome: 'girar de volta', arrasta: '.h-cv', dx: -0.45, ms: 600, muda: '.h-lns' }, { nome: 'aproximar da unidade', toca: '.h-niv button:nth-child(2)', muda: '.h-niv' }, { nome: 'voltar ao local', toca: '.h-niv button:nth-child(1)', muda: '.h-niv' }, ...detalhe('.h-vs button')],
  i1: [{ nome: 'próxima grandeza', arrasta: '.i-tr', dy: -0.6, ms: 300, muda: '.i-tr' }, { nome: 'grandeza anterior', arrasta: '.i-tr', dy: 0.6, ms: 300, muda: '.i-tr' }, { nome: 'aprofundar', toca: '.i-num', muda: '.i-pg' }, { nome: 'recolher', toca: '.i-num', muda: '.i-pg' }],
  i2: [{ nome: 'próxima grandeza', arrasta: '.i2-g', dx: -0.5, ms: 260, muda: '.pi2' }, { nome: 'grandeza anterior', arrasta: '.i2-g', dx: 0.5, ms: 260, muda: '.pi2' }, ...detalhe('.i2-p button')],
  j: [{ nome: 'próximo estado', toca: '.j-seg', muda: '.j-lente' }, { nome: 'estado anterior', toca: '.j-ant', muda: '.j-lente' }, { nome: 'girar a órbita', arrasta: '.j-orb', dy: 0.42, dx: 0, ms: 420, muda: '.j-gira' }, ...detalhe('.j-nuc')],
};

/** Nos 11 temas do aplicativo, o mesmo percurso: trocar de aba e rolar as páginas. */
const aba = (n: number): Acao => ({ nome: `abrir a aba ${n}`, toca: `.nav-inferior button:nth-of-type(${n}),.mf-nav button:nth-of-type(${n})`, muda: '.nav-inferior,.mf-nav' });
const rolarPagina: Acao[] = [{ nome: 'rolar para baixo', arrasta: 'main', dy: -0.5, ms: 380, muda: 'html', seRolar: true }, { nome: 'rolar para cima', arrasta: 'main', dy: 0.5, ms: 380, muda: 'html', seRolar: true }];
const TEMA: Acao[] = [aba(2), ...rolarPagina, aba(3), ...rolarPagina, aba(4), aba(1)];
/** O app com quatro modos usa os gestos da versão que está dentro dele, no estudo (q-) e no aplicativo (o-). */
export const roteiroDe = (cena: string): Acao[] => (cena.startsWith('t-') ? TEMA : ROTEIROS[cena.replace(/^[qo]-/, '').replace(/-p$/, '')] ?? []);

const marca = (e: Element | null) => { if (!e) return ''; if (e.tagName === 'HTML') return String(Math.round(e.scrollTop)); const r = e.getBoundingClientRect(); return [e.scrollTop, e.scrollLeft, Math.round(r.top), Math.round(r.height), e.getAttribute('style'), e.getAttribute('data-k'), e.getAttribute('data-n'), e.innerHTML.length, [...e.querySelectorAll('[aria-current],[aria-pressed=true],[aria-expanded=true]')].map((x) => x.textContent).join(), [...e.querySelectorAll('path')].slice(0, 6).map((p) => p.getAttribute('d')).join(), e.closest('.rola')?.scrollTop].join('|'); };

/** Executa um passo e devolve o que falhou, ou null. `pausa` obedece à interrupção do ensaio. */
export async function executar(a: Acao, palco: Element, pausa: (ms: number) => Promise<void>): Promise<string | null> {
  const sel = 'toca' in a ? a.toca : a.arrasta, el = acha(palco, sel);
  if (!el) return `${a.nome}: alvo ${sel} não encontrado`;
  const D = desvio(palco, el), rolo = el.ownerDocument.scrollingElement; if (a.seRolar && rolo && rolo.scrollHeight - rolo.clientHeight < 60) return null;
  // Coordenadas do Lab: a tela do aplicativo fica dentro de uma moldura.
  const caixa = () => { const q = el.getBoundingClientRect(); return new DOMRect(q.left + D.x, q.top + D.y, q.width, q.height); };
  let r = caixa(); if (!a.seRolar && (r.bottom > innerHeight - 8 || r.top < 8)) { el.scrollIntoView({ block: 'nearest' }); await pausa(60); r = caixa(); }
  const topo = Math.max(r.top, 0), base = Math.min(r.bottom, innerHeight), x = Math.min(innerWidth - 40, Math.max(40, 'arrasta' in a && a.arrasta === '.j-orb' ? r.left + r.width * 0.86 : (r.left + r.right) / 2)), y = 'arrasta' in a && a.arrasta === '.j-orb' ? r.top + r.height * 0.3 : (topo + base) / 2;
  const alvo = a.muda ? acha(palco, a.muda) : null, antes = marca(alvo);
  if ('toca' in a) await ensaio.gesto({ x, y, ms: 60 });
  else {
    // Deslocamento em fração do alvo, sempre dentro da tela e longe das bordas dos gestos do Android.
    const dx = (a.dx ?? 0) * r.width, dy = (a.dy ?? 0) * (base - topo), x0 = dx ? Math.max(48, Math.min(innerWidth - 48, x - dx / 2)) : x, y0 = dy && base - topo > 120 ? y - dy / 2 : y;
    await ensaio.gesto({ x: x0, y: y0, x2: Math.max(40, Math.min(innerWidth - 40, x0 + dx)), y2: Math.max(60, Math.min(innerHeight - 60, y0 + dy)), ms: a.ms ?? 300 });
  }
  await pausa(520);
  if (a.abre && !acha(palco, a.abre)) return `${a.nome}: não abriu`;
  if (a.fecha && acha(palco, a.fecha)) return `${a.nome}: não fechou`;
  if (a.muda && marca(acha(palco, a.muda)) === antes) return `${a.nome}: nada mudou`;
  return null;
}
