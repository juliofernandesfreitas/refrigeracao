import { useEffect, useRef, useState } from 'preact/hooks';
import { Cartao } from './campos';
import { Icone } from './comp/Icone';
import type { Controlador, DesenhoLigacao } from '../core/controladores/tipos';

/**
 * Desenhos fixos da ligação, recortados do manual oficial de cada modelo (assets/controladores/<marca>/bornes/).
 * Entram no pacote do app, então abrem sem internet. Nada aqui é desenhado pelo app: é a figura do fabricante,
 * com a numeração, a ordem e as lacunas dos bornes como estão no manual. Tocar abre a figura em tela cheia com zoom.
 */
const ARQUIVOS = import.meta.glob('../../assets/controladores/*/bornes/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const URL_POR_NOME: Record<string, string> = Object.fromEntries(
  Object.entries(ARQUIVOS).map(([caminho, url]) => [caminho.split('/').pop() ?? '', url]),
);

/** Endereço do desenho no pacote (ou undefined se o arquivo não existir). */
export function urlDoDesenho(arquivo: string): string | undefined {
  return URL_POR_NOME[arquivo];
}

export function DesenhosLigacao({ c }: { c: Controlador }) {
  const desenhos = c.ligacao.desenhos ?? [];
  const [aberto, setAberto] = useState<DesenhoLigacao | null>(null);
  const revisao = c.conferencia.versaoManual ?? 'revisão não informada';
  return (
    <Cartao titulo="Desenho de ligação do manual" classe="ctrl-desenhos-cartao">
      <p class="nota">Figura do manual oficial ({revisao}), sem redesenho: a numeração, a ordem e os bornes sem uso estão como o fabricante desenhou. Toque para ampliar.</p>
      {desenhos.map((d) => {
        const url = urlDoDesenho(d.arquivo);
        return (
          <figure class="ctrl-desenho-manual" key={d.arquivo}>
            {url ? (
              <button type="button" class="ctrl-desenho-botao" onClick={() => setAberto(d)} aria-label={`Ampliar: ${d.titulo}`}>
                <img src={url} alt={`${d.titulo}, desenho do manual, página ${d.pagina}`} loading="lazy" decoding="async" />
              </button>
            ) : <p class="nota">Desenho {d.arquivo} não encontrado no pacote.</p>}
            <figcaption>
              <strong>{d.titulo}</strong>
              <span class="nota"> · manual {revisao}, página {d.pagina}</span>
              {d.nota && <><br /><span class="nota">{d.nota}</span></>}
            </figcaption>
          </figure>
        );
      })}
      {aberto && <VisorDesenho d={aberto} revisao={revisao} aoFechar={() => setAberto(null)} />}
    </Cartao>
  );
}

type Vista = { k: number; x: number; y: number };

/** Tela cheia com pinça, arrasto, duplo toque, roda do mouse e botões de zoom. */
function VisorDesenho({ d, revisao, aoFechar }: { d: DesenhoLigacao; revisao: string; aoFechar: () => void }) {
  const area = useRef<HTMLDivElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const toque = useRef({ t: 0, x: 0, y: 0, moveu: 0 });
  const [v, setV] = useState<Vista>({ k: 1, x: 0, y: 0 });

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);

  const zoomEm = (px: number, py: number, fator: number) => setV((a) => {
    const k = Math.min(6, Math.max(1, a.k * fator));
    const f = k / a.k;
    if (k === 1) return { k: 1, x: 0, y: 0 };
    return { k, x: px - (px - a.x) * f, y: py - (py - a.y) * f };
  });
  const posicao = (e: PointerEvent) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; };

  const aoPressionar = (e: PointerEvent) => {
    area.current!.setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, posicao(e));
    if (ptrs.current.size === 1) toque.current.moveu = 0; else toque.current.moveu = 99;
  };
  const aoMover = (e: PointerEvent) => {
    const antes = ptrs.current.get(e.pointerId);
    if (!antes) return;
    const agora = posicao(e);
    if (ptrs.current.size === 1) {
      const dx = agora.x - antes.x, dy = agora.y - antes.y;
      toque.current.moveu += Math.abs(dx) + Math.abs(dy);
      setV((a) => (a.k > 1 ? { ...a, x: a.x + dx, y: a.y + dy } : a));
    } else if (ptrs.current.size === 2) {
      const outroId = [...ptrs.current.keys()].find((i) => i !== e.pointerId)!;
      const outro = ptrs.current.get(outroId)!;
      const d0 = Math.hypot(antes.x - outro.x, antes.y - outro.y) || 1;
      const d1 = Math.hypot(agora.x - outro.x, agora.y - outro.y) || 1;
      zoomEm((agora.x + outro.x) / 2, (agora.y + outro.y) / 2, d1 / d0);
    }
    ptrs.current.set(e.pointerId, agora);
  };
  const aoSoltar = (e: PointerEvent) => {
    const p = ptrs.current.get(e.pointerId);
    const sozinho = ptrs.current.size === 1;
    ptrs.current.delete(e.pointerId);
    if (!p || !sozinho || toque.current.moveu > 6) return;
    const t = Date.now(), u = toque.current;
    if (t - u.t < 320 && Math.hypot(p.x - u.x, p.y - u.y) < 30) {
      toque.current.t = 0;
      if (v.k > 1.5) setV({ k: 1, x: 0, y: 0 }); else zoomEm(p.x, p.y, 2.5);
      return;
    }
    Object.assign(toque.current, { t, x: p.x, y: p.y });
  };
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomEm(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, Math.exp(-e.deltaY * 0.0015));
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, []);

  const url = urlDoDesenho(d.arquivo);
  return (
    <div class="ctrl-visor" role="dialog" aria-modal="true" aria-label={d.titulo}>
      <div class="ctrl-visor-topo">
        <p><strong>{d.titulo}</strong><br /><span class="nota">Manual {revisao}, página {d.pagina}</span></p>
        <button type="button" class="botao botao-texto" onClick={aoFechar} aria-label="Fechar"><Icone nome="fechar" /></button>
      </div>
      <div class="ctrl-visor-area" ref={area}
        onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={(e) => ptrs.current.delete(e.pointerId)}>
        {url && <img src={url} alt={d.titulo} draggable={false} style={`transform:translate(${v.x}px, ${v.y}px) scale(${v.k})`} />}
      </div>
      <div class="ctrl-visor-botoes">
        <button type="button" class="botao botao-secundario" onClick={() => zoomEm(0, 0, 1 / 1.6)} aria-label="Reduzir">−</button>
        <button type="button" class="botao botao-secundario" onClick={() => setV({ k: 1, x: 0, y: 0 })}>Ajustar</button>
        <button type="button" class="botao botao-secundario" onClick={() => zoomEm(0, 0, 1.6)} aria-label="Ampliar">+</button>
      </div>
    </div>
  );
}
