import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { Cartao } from './campos';
import { Icone } from './comp/Icone';
import { useCamada } from './comp/camadas';
import { FUNCOES_BORNE, type Controlador } from '../core/controladores/tipos';
import { MONTAGENS, type CircuitoControlador, type Montagem, type OpcoesDiagrama, type Potencia } from '../core/diagramas/tipos';
import { mapaDeBornes, montagemInfo, montarEsquema, normalizarOpcoes, opcoesEfetivas, opcoesPadrao } from '../core/diagramas/montagem';
import { validarCircuito } from '../core/diagramas/validar';
import { desenhar, type Desenho, type Regiao } from '../core/diagramas/desenho';
import { entregarArquivo, gerarArquivo, nomeDoArquivoDiagrama, type FormatoExportacao } from '../core/diagramas/exportar';

/** Escolhas que valem para todos os modelos (tipo de montagem e de potência) ficam guardadas no celular. */
const CHAVE = 'refrigeracao.diagrama.v1';

function lerEscolhas(): Partial<OpcoesDiagrama> {
  try { return (JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<OpcoesDiagrama>) ?? {}; } catch { return {}; }
}

type Atalho = 'geral' | 'comando' | 'caixa' | 'sensores' | 'potencia';
const ATALHOS: { id: Atalho; nome: string }[] = [
  { id: 'geral', nome: 'Visão geral' }, { id: 'comando', nome: 'Comando' }, { id: 'caixa', nome: 'Bornes' },
  { id: 'sensores', nome: 'Sensores' }, { id: 'potencia', nome: 'Potência' },
];

interface Comando { n: number; regiao?: Regiao }

/**
 * Consulta › Controladores › Diagrama elétrico dos modelos com circuito cadastrado: escolhe a tensão, o circuito de
 * potência e a montagem; mostra o desenho em SVG com zoom por gestos, giro de 90°, tela cheia e destaque dos bornes,
 * e exporta em SVG, PNG ou PDF. Só mostra "bornes conferidos" quando a ficha do manual bate com o desenho.
 */
export function DiagramaEletrico({ c, circuito }: { c: Controlador; circuito: CircuitoControlador }) {
  const [opcoes, setOpcoes] = useState<OpcoesDiagrama>(() => normalizarOpcoes(circuito, { ...opcoesPadrao(circuito), ...lerEscolhas() }));
  useEffect(() => { setOpcoes((o) => normalizarOpcoes(circuito, o)); }, [circuito]);
  const escolher = (p: Partial<OpcoesDiagrama>) => setOpcoes((o) => {
    const n = normalizarOpcoes(circuito, { ...o, ...p });
    // Guarda só o que o técnico escolheu agora (a carga direta força monofásico, sem apagar a escolha de potência).
    const antes = lerEscolhas();
    try { localStorage.setItem(CHAVE, JSON.stringify({ potencia: p.potencia ?? antes.potencia ?? n.potencia, montagem: p.montagem ?? n.montagem })); } catch { /* sem armazenamento */ }
    return n;
  });

  const validacao = useMemo(() => validarCircuito(circuito, c), [circuito, c]);
  const efetivas = opcoesEfetivas(circuito, opcoes);
  const esquema = useMemo(() => montarEsquema(circuito, c, opcoes), [circuito, c, opcoes]);
  const desenho = useMemo(() => desenhar(circuito, esquema, validacao, c.conferencia.versaoManual), [circuito, esquema, validacao, c]);
  const mapa = useMemo(() => mapaDeBornes(circuito, esquema, c), [circuito, esquema, c]);

  const [selecao, setSelecao] = useState<string | null>(null);
  const [rotacao, setRotacao] = useState(0);
  const [cheia, setCheia] = useState(false);
  const [comando, setComando] = useState<Comando>({ n: 0 });
  const [msg, setMsg] = useState('');
  const [gerando, setGerando] = useState<FormatoExportacao | null>(null);
  useCamada(cheia, () => setCheia(false));
  useEffect(() => { setSelecao(null); }, [c.id, opcoes]);

  const alternar = (g: string) => setSelecao((s) => (s === g ? null : g));
  const ajustar = () => setComando((k) => ({ n: k.n + 1 }));
  const irPara = (a: Atalho) => setComando((k) => ({ n: k.n + 1, regiao: desenho.regioes[a] }));
  const girar = () => { setRotacao((r) => (r + 90) % 360); setComando((k) => ({ n: k.n + 1 })); };

  const montagem = montagemInfo(opcoes.montagem);
  const bornesSel = selecao ? mapa.find((m) => `b${m.n}` === selecao) : undefined;
  const ramoSel = selecao ? esquema.ramos.find((r) => r.grupo === selecao) : undefined;
  const infoSelecao = bornesSel
    ? `Borne ${bornesSel.n} · ${FUNCOES_BORNE[bornesSel.funcao as keyof typeof FUNCOES_BORNE] ?? bornesSel.funcao}: ${bornesSel.destino}`
    : ramoSel ? `${ramoSel.titulo}: ${ramoSel.carga.rotulo}${ramoSel.serie.length ? ` em série com ${ramoSel.serie.map((s) => s.rotulo).join(', ')}` : ''}.`
      : selecao === 'L' ? 'Linha L (fase) do comando.' : selecao === 'N' ? 'Neutro N do comando.' : selecao ? `Destaque: ${selecao}.` : '';

  const exportar = async (f: FormatoExportacao) => {
    setGerando(f); setMsg('');
    try {
      const blob = await gerarArquivo(desenho.svg, desenho.largura, desenho.altura, f, esquema.titulo);
      const nome = nomeDoArquivoDiagrama(circuito.semCompressor ? [c.marca, c.modelo, 'cargas diretas', esquema.tensaoRotulo] : [c.marca, c.modelo, montagem.nome.replace(/\(.*\)/, ''), esquema.tensaoRotulo, efetivas.potencia === 'tri' ? 'trifasico' : 'monofasico'], f);
      setMsg(await entregarArquivo(blob, nome, esquema.titulo));
    } catch (e) { setMsg((e as Error).message || 'Não foi possível gerar o arquivo.'); }
    setGerando(null);
  };

  const palco = (alto: string) => (
    <Palco desenho={desenho} selecao={selecao} aoTocar={alternar} rotacao={rotacao} comando={comando} alto={alto} />
  );
  const barra = (
    <>
      <div class="diag-ferramentas" role="toolbar" aria-label="Ferramentas do diagrama">
        <button type="button" class="chip" onClick={ajustar}>Ajustar</button>
        <button type="button" class="chip" onClick={girar}>Girar 90°</button>
        <button type="button" class="chip" onClick={() => setCheia(!cheia)} aria-pressed={cheia}>{cheia ? 'Fechar tela cheia' : 'Tela cheia'}</button>
      </div>
      <div class="diag-atalhos" role="group" aria-label="Ir para um trecho do circuito">
        {ATALHOS.map((a) => <button type="button" class="chip" onClick={() => irPara(a.id)}>{a.nome}</button>)}
      </div>
    </>
  );

  return (
    <>
      {validacao.validado ? (
        <div class="diag-selo diag-selo-ok" role="status">
          <Icone nome="ok" />
          <div>
            <strong>Bornes conferidos no manual</strong>
            <span>{c.conferencia.versaoManual ?? c.conferencia.fonte}. Os componentes externos são uma montagem típica sugerida: dimensione para a instalação.</span>
          </div>
        </div>
      ) : (
        <div class="alerta critico" role="alert">
          <Icone nome="alerta" />
          <div>
            <p><strong>Diagrama NÃO validado.</strong> Não ligue o equipamento por este desenho.</p>
            <ul>{validacao.erros.map((e) => <li>{e}</li>)}</ul>
          </div>
        </div>
      )}

      <Cartao titulo="Montagem">
        <p class="ctrl-rotulo" id="dg-tensao">{circuito.alimentacaoCargas ? 'Alimentação do controlador' : 'Tensão de comando'}</p>
        <div class="chips" role="group" aria-labelledby="dg-tensao">
          {circuito.tensoes.map((t) => (
            <button type="button" class={`chip chip-grande${opcoes.tensao === t.id ? ' ativo' : ''}`} aria-pressed={opcoes.tensao === t.id} onClick={() => escolher({ tensao: t.id })}>{t.rotulo}</button>
          ))}
        </div>
        {circuito.tensoes.find((t) => t.id === opcoes.tensao)?.nota && <p class="nota">{circuito.tensoes.find((t) => t.id === opcoes.tensao)!.nota}</p>}

        {circuito.semCompressor ? (
          <p class="nota">Este controlador não tem saída de compressor definida no manual: cada saída liga a sua carga direto no relé. Não há escolha de montagem nem de circuito de potência.</p>
        ) : (
          <>
          <p class="ctrl-rotulo" id="dg-pot">Circuito de potência do compressor</p>
          <div class="chips" role="group" aria-labelledby="dg-pot">
            {(['mono', 'tri'] as Potencia[]).map((p) => (
              <button type="button" class={`chip chip-grande${efetivas.potencia === p ? ' ativo' : ''}`} aria-pressed={efetivas.potencia === p} disabled={p === 'tri' && opcoes.montagem === 'carga_direta'} onClick={() => escolher({ potencia: p })}>{p === 'mono' ? 'Monofásico' : 'Trifásico'}</button>
            ))}
          </div>

          {opcoes.montagem === 'carga_direta' && <p class="nota">Na carga direta o compressor é monofásico: o relé do controlador não comanda motor trifásico.</p>}

          <p class="ctrl-rotulo" id="dg-mont">Como o compressor é comandado</p>
          <div class="chips" role="group" aria-labelledby="dg-mont">
            {MONTAGENS.map((m) => (
              <button type="button" class={`chip chip-grande${opcoes.montagem === m.id ? ' ativo' : ''}`} aria-pressed={opcoes.montagem === m.id} onClick={() => escolher({ montagem: m.id as Montagem })}>{m.nome}</button>
            ))}
          </div>
          <p class="nota">{montagem.resumo}</p>
          </>
        )}
      </Cartao>

      <section class="diag-quadro" aria-label="Diagrama elétrico">
        {barra}
        {cheia ? <div class="diag-vazio">Diagrama aberto em tela cheia.</div> : palco('min(72vh, 620px)')}
        <p class="diag-info" aria-live="polite">{infoSelecao || 'Toque num borne ou num componente para destacar o circuito. Arraste para mover; dois dedos ou duplo toque para ampliar.'}</p>
      </section>

      {cheia && createPortal(
        <div class="diag-tela" role="dialog" aria-modal="true" aria-label="Diagrama elétrico em tela cheia">
          <div class="diag-tela-topo">
            <strong>{esquema.titulo}</strong>
            <button type="button" class="botao botao-principal botao-pilula" onClick={() => setCheia(false)}>Fechar</button>
          </div>
          {barra}
          {palco('100%')}
          <p class="diag-info" aria-live="polite">{infoSelecao || 'Toque num borne ou componente para destacar o circuito.'}</p>
        </div>,
        document.body,
      )}

      <Cartao titulo="Mapa de bornes">
        <p class="nota">Toque num borne para ver para onde ele vai e destacar o circuito no desenho.</p>
        <ul class="diag-mapa">
          {mapa.map((m) => (
            <li>
              <button type="button" class={`diag-borne${selecao === `b${m.n}` ? ' ativo' : ''}`} aria-pressed={selecao === `b${m.n}`} onClick={() => alternar(`b${m.n}`)}>
                <span class={`ctrl-num ctrl-f-${m.funcao}`}>{m.n}</span>
                <span class="diag-borne-txt">
                  <strong>{FUNCOES_BORNE[m.funcao as keyof typeof FUNCOES_BORNE] ?? m.funcao}</strong>
                  <span>{m.destino}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao titulo="Pendências de validação elétrica">
        <ul class="diag-pend">
          {circuito.pendencias.map((p) => <li>{p}</li>)}
          <li>Componentes externos (disjuntores, contatoras, proteções): montagem típica sugerida, que não vem do manual do controlador. Dimensione conforme a carga e a instalação.</li>
          {esquema.avisos.map((a) => <li>{a}</li>)}
        </ul>
      </Cartao>

      <Cartao titulo="Exportar o diagrama">
        <div class="diag-export">
          {(['png', 'pdf', 'svg'] as FormatoExportacao[]).map((f) => (
            <button type="button" class="botao botao-secundario" disabled={gerando !== null} onClick={() => exportar(f)}>{gerando === f ? 'Gerando…' : f.toUpperCase()}</button>
          ))}
        </div>
        <p class="nota">Sai com a tensão, a potência e a montagem escolhidas, as pendências e a situação da validação.</p>
        {msg && <p class="nota" role="status">{msg}</p>}
      </Cartao>
    </>
  );
}

/** Área do desenho: arrastar, pinça, duplo toque, roda do mouse e toque para destacar. */
function Palco({ desenho, selecao, aoTocar, rotacao, comando, alto }: {
  desenho: Desenho; selecao: string | null; aoTocar: (g: string) => void; rotacao: number; comando: Comando; alto: string;
}) {
  const area = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 320, h: 400 });
  const [v, setV] = useState({ k: 0, x: 0, y: 0 });
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ moveu: 0, inicio: 0, alvo: null as EventTarget | null, d0: 0, k0: 1, ultimoToque: { t: 0, x: 0, y: 0 } });
  const W = desenho.largura, H = desenho.altura;
  const girado = rotacao % 180 !== 0;

  const encaixar = (w: number, h: number, r?: Regiao) => {
    const dw = girado ? (r?.h ?? H) : (r?.w ?? W);
    const dh = girado ? (r?.w ?? W) : (r?.h ?? H);
    const k = Math.min(w / dw, h / dh) * (r ? 0.96 : 0.98);
    if (!r) return { k, x: 0, y: 0 };
    // Centro do trecho em relação ao centro do desenho, girado.
    const dx = r.x + r.w / 2 - W / 2, dy = r.y + r.h / 2 - H / 2;
    const rad = (rotacao * Math.PI) / 180;
    const rx = dx * Math.cos(rad) - dy * Math.sin(rad), ry = dx * Math.sin(rad) + dy * Math.cos(rad);
    return { k, x: -rx * k, y: -ry * k };
  };

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const medir = () => setTam({ w: Math.max(120, el.clientWidth), h: Math.max(120, el.clientHeight) });
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Ajusta sozinho na primeira vez, ao girar, ao pedir um atalho e quando o desenho muda de tamanho.
  useEffect(() => { setV(encaixar(tam.w, tam.h, comando.regiao)); }, [comando.n, tam.w, tam.h, W, H]);

  // Destaque: tudo que não pertence ao grupo escolhido fica apagado.
  useEffect(() => {
    const raiz = folha.current;
    if (!raiz) return;
    raiz.querySelectorAll('[data-g]').forEach((el) => {
      const toks = (el.getAttribute('data-g') ?? '').split(' ');
      el.classList.toggle('dim', !!selecao && !toks.includes(selecao));
    });
  }, [selecao, desenho.svg]);

  const zoomEm = (px: number, py: number, fator: number) => setV((a) => {
    const base = encaixar(tam.w, tam.h).k;
    const k = Math.min(base * 12, Math.max(base * 0.4, a.k * fator));
    const f = k / a.k;
    const cx = tam.w / 2 + a.x, cy = tam.h / 2 + a.y;
    return { k, x: px - (px - cx) * f - tam.w / 2, y: py - (py - cy) * f - tam.h / 2 };
  });

  const posicao = (e: PointerEvent) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  const aoPressionar = (e: PointerEvent) => {
    area.current!.setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, posicao(e));
    const g = gesto.current;
    if (ptrs.current.size === 1) { g.moveu = 0; g.inicio = Date.now(); g.alvo = e.target; }
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      g.d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      g.moveu = 99;
    }
  };
  const aoMover = (e: PointerEvent) => {
    const antes = ptrs.current.get(e.pointerId);
    if (!antes) return;
    const agora = posicao(e);
    const g = gesto.current;
    if (ptrs.current.size === 1) {
      const dx = agora.x - antes.x, dy = agora.y - antes.y;
      g.moveu += Math.abs(dx) + Math.abs(dy);
      if (g.moveu > 6) setV((a) => ({ ...a, x: a.x + dx, y: a.y + dy }));
    } else if (ptrs.current.size === 2) {
      const ids = [...ptrs.current.keys()];
      const outro = ptrs.current.get(ids.find((i) => i !== e.pointerId)!)!;
      const d1 = Math.hypot(agora.x - outro.x, agora.y - outro.y) || 1;
      const d0 = Math.hypot(antes.x - outro.x, antes.y - outro.y) || 1;
      const meio = { x: (agora.x + outro.x) / 2, y: (agora.y + outro.y) / 2 };
      const meioAntes = { x: (antes.x + outro.x) / 2, y: (antes.y + outro.y) / 2 };
      zoomEm(meio.x, meio.y, d1 / d0);
      setV((a) => ({ ...a, x: a.x + meio.x - meioAntes.x, y: a.y + meio.y - meioAntes.y }));
    }
    ptrs.current.set(e.pointerId, agora);
  };
  const aoSoltar = (e: PointerEvent) => {
    const g = gesto.current;
    const sozinho = ptrs.current.size === 1;
    const p = ptrs.current.get(e.pointerId);
    ptrs.current.delete(e.pointerId);
    if (!sozinho || !p || g.moveu > 6) return;
    // Toque: duplo toque amplia ou volta; toque simples destaca.
    const agora = Date.now();
    const u = g.ultimoToque;
    if (agora - u.t < 320 && Math.hypot(p.x - u.x, p.y - u.y) < 30) {
      g.ultimoToque = { t: 0, x: 0, y: 0 };
      const base = encaixar(tam.w, tam.h).k;
      if (v.k > base * 1.5) setV(encaixar(tam.w, tam.h)); else zoomEm(p.x, p.y, 2.6);
      return;
    }
    g.ultimoToque = { t: agora, x: p.x, y: p.y };
    const alvo = (g.alvo as Element | null)?.closest?.('[data-g]');
    if (!alvo) return;
    const borne = alvo.getAttribute('data-borne');
    const toks = (alvo.getAttribute('data-g') ?? '').split(' ').filter(Boolean);
    aoTocar(borne ? `b${borne}` : toks[0]);
  };
  const aoRolar = (e: WheelEvent) => {
    e.preventDefault();
    const r = area.current!.getBoundingClientRect();
    zoomEm(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
  };
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const f = (e: WheelEvent) => aoRolar(e);
    el.addEventListener('wheel', f, { passive: false });
    return () => el.removeEventListener('wheel', f);
  });

  const k = v.k || encaixar(tam.w, tam.h).k;
  const transformacao = `translate(${tam.w / 2 + v.x}px, ${tam.h / 2 + v.y}px) rotate(${rotacao}deg) scale(${k}) translate(${-W / 2}px, ${-H / 2}px)`;
  return (
    <div class="diag-palco" ref={area} style={`height:${alto}`} role="group" aria-label="Área do diagrama"
      onPointerDown={aoPressionar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={(e) => ptrs.current.delete(e.pointerId)}>
      <div class="diag-folha" ref={folha} style={`width:${W}px;height:${H}px;transform:${transformacao}`} dangerouslySetInnerHTML={{ __html: desenho.svg }} />
    </div>
  );
}
