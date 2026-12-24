/**
 * Gráfico do alicate: abre ao tocar no número grande e fecha em Voltar (ou no botão voltar do celular).
 * Dois desenhos das mesmas leituras (Linha e Tela 3D), tabela, pausa, zoom, tela cheia e planilha.
 */
import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { textoDoVisor } from '../../bluetooth/cms061';
import type { SituacaoAlicate } from '../../bluetooth/alicateAoVivo';
import {
  JANELAS_S, JANELA_PADRAO, SALTO_MS, csvDoAlicate, eixoDoValor, referenciaDaCor, textoDaJanela, trechosDoGrafico, type Amostra, type HistoricoAlicate, type PontoAlicate,
} from '../../core/historicoAlicate';
import { fmt } from '../campos';
import { useCamada } from '../comp/camadas';
import { entregarCsv } from '../entregarCsv';
import { criarLinha } from './linha';
import type { Desenho, Rotulos } from './quadro';
import { CAMERA_DE_FRENTE, CAMERA_PADRAO, criarTela3D, limitarCamera, type Camera, type Tela3D } from './tela3d';

type Modelo = 'linha' | '3d';
const CHAVE_MODELO = 'refrigeracao.alicate-grafico.v1';
const lerModelo = (): Modelo => { try { return localStorage.getItem(CHAVE_MODELO) === 'linha' ? 'linha' : '3d'; } catch { return '3d'; } };
/** A borda direita fica um pouco atrás da hora certa: a linha desliza lisa entre uma leitura e outra. */
const ATRASO_MS = 350;
const ZOOM_MAX = 32;

/** O que o dedo e os botões mudam; vive fora do desenho para sobreviver à tela cheia. */
interface Vista { janela: number; zoom: number; volta: number; camera: Camera; alvo: Camera | null; marca: Amostra | null; lo: number; hi: number; chave: string }
const vistaNova = (): Vista => ({ janela: JANELAS_S[JANELA_PADRAO] * 1000, zoom: 1, volta: 0, camera: { ...CAMERA_PADRAO }, alvo: null, marca: null, lo: 0, hi: 0, chave: '' });

const hora = (t: number, ms = false) => {
  const d = new Date(t), h = d.toLocaleTimeString('pt-BR', { hour12: false });
  return ms ? `${h},${String(Math.floor(d.getMilliseconds() / 100))}` : h;
};
const casasDaMarca = (marcas: number[]) => Math.min(4, Math.max(0, ...marcas.map((v) => (String(v).split('.')[1] ?? '').length)));

function Miniatura({ m }: { m: Modelo }) {
  return m === 'linha'
    ? (
      <svg viewBox="0 0 120 56" aria-hidden="true">
        <path d="M0 14h120M0 28h120M0 42h120" stroke="#2C3949" />
        <path d="M22 48V9h5v20c14 10 26 2 40 4s28-3 53 0v15z" fill="#FFB43C" opacity=".45" />
        <path d="M0 48h22V9h5v20c14 10 26 2 40 4s28-3 53 0" fill="none" stroke="#FFD23F" stroke-width="3" stroke-linejoin="round" />
      </svg>
    )
    : (
      <svg viewBox="0 0 120 56" aria-hidden="true">
        <path d="M18 4l84-3v34l-84 6zM18 16l84-4M18 28l84-5M39 3v36M60 3v35M81 2v34" fill="none" stroke="#1F6FC0" />
        <path d="M26 8l10 5v14l-10-5z" fill="#FF3355" />
        <path d="M36 26c18 8 40-1 74-6l-14-7c-28 3-50 11-70 8z" fill="#D9B400" />
        <path d="M36 13v35l74-13V20c-34 5-56 14-74 6z" fill="#B98A00" opacity=".8" />
        <path d="M14 52l22-4V13c1 24 30 14 74 7" fill="none" stroke="#FFF08A" stroke-width="2.600" stroke-linejoin="round" />
      </svg>
    );
}

/** O desenho em si: um quadro novo a cada ~33 ms ao vivo, ou só quando algo muda na pausa. */
function Palco({ modelo, historico, vista, aoFalhar }: { modelo: Modelo; historico: HistoricoAlicate; vista: { current: Vista }; aoFalhar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), textos = useRef<HTMLDivElement>(null), balao = useRef<HTMLDivElement>(null), vazio = useRef<HTMLParagraphElement>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const el = caixa.current!, cv = canvas.current!;
    const d: Desenho | null = modelo === '3d' ? criarTela3D(cv) : criarLinha(cv);
    if (!d) { aoFalhar(); return; }
    let quadro = 0, ultimo = 0, assinatura = '', perdido = false, amostras: Amostra[] = [], unidade = '', casas = 2, meia = 0;
    const medir = () => { if (el.clientWidth && el.clientHeight) { d.tamanho(el.clientWidth, el.clientHeight); meia = el.clientWidth / 2; assinatura = ''; } };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);

    const escrever = (r: Rotulos, de: number, ate: number) => {
      const cs = casasDaMarca(r.valores.map((x) => x.v)), v = vista.current, aoVivo = historico.pausadoEm === null && v.volta === 0;
      // De lado, os números do eixo se apertam: mostra um sim, um não.
      const juntos = r.valores.length > 2 && Math.abs(r.valores[0].y - r.valores[1].y) < 17;
      const itens = [
        ...r.valores.filter((_, i) => !juntos || i % 2 === 0).map((x) => ({ x: x.x, y: x.y, c: x.x < meia ? 'esq' : 'dir', t: `${fmt(x.v, cs)} ${unidade}` })),
        ...r.tempos.map((x) => ({ x: x.x, y: x.y, c: modelo === 'linha' ? ['ini', 'meio', 'fim'][x.f * 2] : 'meio',
          t: !aoVivo ? hora(de + (ate - de) * x.f) : x.f === 1 ? 'agora' : x.f === 0 ? `há ${textoDaJanela(v.janela / 1000)}` : textoDaMeia(v.janela / 2000) })),
      ];
      const pai = textos.current!;
      while (pai.children.length < itens.length) pai.append(document.createElement('span'));
      [...pai.children].forEach((e, i) => {
        const s = e as HTMLElement, it = itens[i];
        s.hidden = !it;
        if (!it) return;
        if (s.textContent !== it.t) s.textContent = it.t;
        s.className = it.c;
        // Perto da borda, o texto encosta nela em vez de sair cortado.
        const n = s.offsetWidth + 5, L = meia * 2;
        const x = it.c === 'meio' ? Math.max(n / 2, Math.min(L - n / 2, it.x)) : it.c === 'esq' || it.c === 'fim' ? Math.max(n, it.x) : Math.min(L - n, it.x);
        s.style.left = `${x.toFixed(1)}px`; s.style.top = `${it.y.toFixed(1)}px`;
      });
    };

    const desenhar = (agora: number) => {
      quadro = requestAnimationFrame(desenhar);
      const v = vista.current;
      if (perdido || document.hidden || (agora - ultimo < 30 && !v.alvo)) return;
      ultimo = agora;
      if (v.alvo) {
        const c = v.camera, a = v.alvo, k = 0.18;
        v.camera = { az: c.az + (a.az - c.az) * k, el: c.el + (a.el - c.el) * k, dist: c.dist + (a.dist - c.dist) * k };
        if (Math.abs(a.az - v.camera.az) + Math.abs(a.el - v.camera.el) + Math.abs(a.dist - v.camera.dist) < 0.1) { v.camera = { ...a }; v.alvo = null; }
      }
      const pts = historico.pontos, fim = pts.at(-1), parado = historico.pausadoEm;
      const ate = (parado ?? Date.now() - ATRASO_MS) - v.volta, de = ate - v.janela;
      const nova = `${parado === null ? agora : ''}|${v.volta}|${v.janela}|${v.zoom}|${v.camera.az}|${v.camera.el}|${v.camera.dist}|${v.marca?.t}|${pts.length}|${v.hi}|${v.lo}`;
      if (nova === assinatura) return;
      assinatura = nova;
      const fator = fim?.fator ?? 1;
      unidade = fim?.unidade ?? ''; casas = fim?.casas ?? 2;
      const trechos = trechosDoGrafico(pts, de, ate, Math.max(120, Math.round(meia * 1.2))).map((a) => a.map((p) => ({ t: p.t, v: p.v / fator })));
      amostras = trechos.flat();
      vazio.current!.hidden = amostras.length > 0;
      const valores = amostras.map((p) => p.v), eixo = eixoDoValor(valores, valores.at(-1) ?? null, v.zoom, casas);
      // A escala muda devagar em vez de pular; ao trocar de função, vai direto.
      const chave = `${fim?.chave}${unidade}`;
      if (v.chave !== chave || v.hi <= v.lo) { v.lo = eixo.lo; v.hi = eixo.hi; if (v.chave !== chave) v.marca = null; v.chave = chave; }
      const perto = (a: number, b: number) => (Math.abs(b - a) < (eixo.hi - eixo.lo) * 0.002 ? b : a + (b - a) * 0.22);
      v.lo = perto(v.lo, eixo.lo); v.hi = perto(v.hi, eixo.hi);
      if (v.marca && (v.marca.t < de || v.marca.t > ate)) v.marca = null;
      const marcas = eixo.marcas.filter((x) => x >= v.lo - 1e-9 && x <= v.hi + 1e-9);
      if (modelo === '3d') (d as Tela3D).camera = v.camera;
      escrever(d.desenhar({ de, ate, trechos, eixo: { lo: v.lo, hi: v.hi, marcas }, ref: referenciaDaCor(valores), marca: v.marca }), de, ate);
      const b = balao.current!;
      b.hidden = !v.marca;
      if (v.marca) {
        const p = d.onde(v.marca);
        b.textContent = `${fmt(v.marca.v, Math.min(casas, 4))} ${unidade} · ${hora(v.marca.t, true)}`;
        b.style.left = `${Math.max(88, Math.min(el.clientWidth - 88, p.x)).toFixed(1)}px`; b.style.top = `${(modelo === '3d' ? 48 : p.y < 58 ? p.y + 60 : p.y).toFixed(1)}px`;
      }
    };
    quadro = requestAnimationFrame(desenhar);

    // Dedo: um gira (3D) ou anda no tempo (linha, na pausa); dois aproximam; um toque marca a leitura.
    const dedos = new Map<number, { x: number; y: number }>();
    let andou = 0, abertura = 0;
    const local = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const vao = () => { const [a, b] = [...dedos.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
    const desce = (e: PointerEvent) => { if (!dedos.size) andou = 0; dedos.set(e.pointerId, local(e)); abertura = vao(); if (dedos.size > 1) andou = 99; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      const antes = dedos.get(e.pointerId);
      if (!antes) return;
      const p = local(e), dx = p.x - antes.x, dy = p.y - antes.y, v = vista.current;
      dedos.set(e.pointerId, p); andou += Math.hypot(dx, dy);
      if (dedos.size > 1) {
        const a = vao();
        if (abertura > 0 && a > 0) {
          if (modelo === '3d') { v.alvo = null; v.camera = limitarCamera({ ...v.camera, dist: (v.camera.dist * abertura) / a }); }
          else v.zoom = Math.max(1, Math.min(ZOOM_MAX, (v.zoom * a) / abertura));
        }
        abertura = a;
      } else if (andou > 8) {
        if (modelo === '3d') { v.alvo = null; v.camera = limitarCamera({ ...v.camera, az: v.camera.az + dx * 0.35, el: v.camera.el + dy * 0.3 }); }
        else if (historico.pausadoEm !== null) {
          const primeiro = historico.pontos[0]?.t ?? historico.pausadoEm;
          v.volta = Math.max(0, Math.min(Math.max(0, historico.pausadoEm - primeiro - v.janela / 2), v.volta + (dx / el.clientWidth) * v.janela));
        }
      }
    };
    const sobe = (e: PointerEvent) => {
      if (!dedos.delete(e.pointerId)) return;
      abertura = vao();
      if (e.type !== 'pointerup' || dedos.size || andou > 8) return;
      const p = local(e);
      let melhor: Amostra | null = null, menor = Infinity;
      for (const a of amostras) { const s = d.onde(a), k = (s.x - p.x) ** 2 + ((s.y - p.y) ** 2) * 0.15; if (k < menor) { menor = k; melhor = a; } }
      const v = vista.current;
      // Tocar de novo na mesma leitura tira a marca.
      v.marca = melhor && v.marca && Math.abs(d.onde(v.marca).x - p.x) < 14 ? null : melhor;
    };
    el.addEventListener('pointerdown', desce); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', sobe); el.addEventListener('pointercancel', sobe);
    // O Android pode tomar a placa de vídeo com o app em segundo plano: monta de novo quando ela volta.
    const caiu = (e: Event) => { e.preventDefault(); perdido = true; };
    const voltou = () => setTentativa((n) => n + 1);
    cv.addEventListener('webglcontextlost', caiu); cv.addEventListener('webglcontextrestored', voltou);
    return () => {
      cancelAnimationFrame(quadro); obs.disconnect();
      el.removeEventListener('pointerdown', desce); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', sobe); el.removeEventListener('pointercancel', sobe);
      cv.removeEventListener('webglcontextlost', caiu); cv.removeEventListener('webglcontextrestored', voltou);
      if (!perdido) d.soltar();
    };
  }, [modelo, tentativa]);

  return (
    <div class={`alg-palco ${modelo === '3d' ? 'tres' : 'linha'}`} ref={caixa} role="img" aria-label={modelo === '3d' ? 'Gráfico em 3D das leituras do alicate' : 'Gráfico de linha das leituras do alicate'}>
      <canvas ref={canvas} key={modelo} />
      <div class="alg-textos" ref={textos} aria-hidden="true" />
      <p class="alg-vazio" ref={vazio} hidden>Sem números para desenhar neste trecho.</p>
      <div class="alg-balao" ref={balao} hidden />
    </div>
  );
}
const textoDaMeia = (s: number) => (s < 60 ? `${fmt(s, s % 1 ? 1 : 0)} s` : `${fmt(s / 60, s % 60 ? 1 : 0)} min`);

const PAGINA = 60;
function Tabela({ pontos }: { pontos: readonly PontoAlicate[] }) {
  const [n, setN] = useState(PAGINA);
  if (!pontos.length) return <p class="nota">Nenhuma leitura guardada ainda.</p>;
  return (
    <div class="alg-tabela">
      <table>
        <thead><tr><th>Nº</th><th>Função</th><th>Valor</th><th>Hora</th></tr></thead>
        <tbody>{pontos.slice(-n).reverse().map((p) => <tr key={p.n}><td>{p.n}</td><td>{p.nome}</td><td><b>{p.texto}</b> {p.unidade}</td><td>{hora(p.t, true)}</td></tr>)}</tbody>
      </table>
      {pontos.length > n && <button type="button" class="botao botao-secundario" onClick={() => setN(n + PAGINA)}>Mostrar mais antigas</button>}
    </div>
  );
}

export function GraficoAlicate({ s, historico, aoFechar }: { s: SituacaoAlicate; historico: HistoricoAlicate; aoFechar: () => void }) {
  const vista = useRef<Vista>(null as unknown as Vista);
  vista.current ??= vistaNova();
  const [modelo, setModelo] = useState<Modelo>(lerModelo);
  const [tabela, setTabela] = useState(false);
  const [cheia, setCheia] = useState(false);
  const [deFrente, setDeFrente] = useState(false);
  const [sem3d, setSem3d] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [msg, setMsg] = useState('');
  const [, redesenhar] = useState(0);
  const relogio = useRef<ReturnType<typeof setTimeout>>();
  useCamada(true, aoFechar);
  useCamada(tabela, () => setTabela(false));
  useCamada(cheia, () => setCheia(false));
  useEffect(() => { window.scrollTo(0, 0); return () => clearTimeout(relogio.current); }, []);

  const v = vista.current, l = s.estado === 'lendo' ? s.leitura : null, pausado = historico.pausadoEm !== null;
  const escolher = (m: Modelo) => { setModelo(m); v.marca = null; try { localStorage.setItem(CHAVE_MODELO, m); } catch { /* sem espaço */ } };
  const indice = JANELAS_S.findIndex((x) => x * 1000 === v.janela);
  const mudarJanela = (d: number) => { v.janela = JANELAS_S[Math.max(0, Math.min(JANELAS_S.length - 1, indice + d))] * 1000; redesenhar((n) => n + 1); };
  const mudarZoom = (k: number) => { v.zoom = Math.max(1, Math.min(ZOOM_MAX, v.zoom * k)); redesenhar((n) => n + 1); };
  const normal = () => { Object.assign(v, { ...vistaNova(), camera: v.camera, alvo: { ...CAMERA_PADRAO }, lo: v.lo, hi: v.hi, chave: v.chave }); setDeFrente(false); redesenhar((n) => n + 1); };
  const pausar = () => {
    if (pausado) { historico.retomar(); v.volta = 0; } else historico.pausar(Date.now() - ATRASO_MS);
    redesenhar((n) => n + 1);
  };
  const apagar = () => {
    clearTimeout(relogio.current);
    if (!confirmar) { setConfirmar(true); relogio.current = setTimeout(() => setConfirmar(false), 4000); return; }
    historico.apagar(); v.marca = null; v.volta = 0; setConfirmar(false); setMsg('Leituras apagadas.');
  };
  const planilha = async () => setMsg(await entregarCsv(csvDoAlicate(historico.pontos), `Alicate-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`, 'Leituras do alicate'));

  const tela = (
    <div class={`alg${cheia ? ' cheia' : ''}`}>
      <div class="alg-topo">
        <button type="button" class="alg-botao azul" onClick={() => (cheia ? setCheia(false) : tabela ? setTabela(false) : aoFechar())}>‹ Voltar</button>
        {!tabela && modelo === '3d' && (
          <button type="button" class="alg-botao" aria-pressed={deFrente} onClick={() => { v.alvo = { ...(deFrente ? CAMERA_PADRAO : CAMERA_DE_FRENTE) }; setDeFrente(!deFrente); }}>{deFrente ? 'Ver em 3D' : 'Ver de frente'}</button>
        )}
        {!tabela && !cheia && <button type="button" class="alg-botao" onClick={() => setCheia(true)}>Tela cheia</button>}
      </div>
      <div class="alg-visor">
        <div class="alg-numero">
          <p class="alg-valor" aria-label={l ? `${l.nome}: ${l.texto} ${l.unidade}` : 'Sem leitura'}>{l ? textoDoVisor(l) : '—'}<small>{l?.unidade}</small></p>
          <p class="alg-funcao">{l ? l.nome : s.reconectando ? 'Reconectando ao alicate…' : 'Alicate desconectado'}{pausado && <b>Pausado</b>}</p>
        </div>
        {tabela ? <Tabela pontos={historico.pontos} /> : <Palco modelo={modelo} historico={historico} vista={vista} aoFalhar={() => { setSem3d(true); setModelo('linha'); }} />}
      </div>
      {!tabela && (
        <>
          {!cheia && (
            <div class="alg-modelos" role="group" aria-label="Modelo do gráfico">
              {([['linha', 'Linha'], ['3d', 'Tela 3D']] as const).map(([m, nome]) => (
                <button type="button" key={m} class={modelo === m ? 'ativo' : ''} aria-pressed={modelo === m} disabled={m === '3d' && sem3d} onClick={() => escolher(m)}><Miniatura m={m} />{m === '3d' && sem3d ? '3D: celular não aceita' : nome}</button>
              ))}
            </div>
          )}
          <div class="alg-ajustes">
            <div role="group" aria-label="Tempo na tela"><button type="button" aria-label="Menos tempo" disabled={indice <= 0} onClick={() => mudarJanela(-1)}>−</button><span><small>Tempo</small>{textoDaJanela(v.janela / 1000)}</span><button type="button" aria-label="Mais tempo" disabled={indice >= JANELAS_S.length - 1} onClick={() => mudarJanela(1)}>+</button></div>
            <div role="group" aria-label="Zoom do valor"><button type="button" aria-label="Menos zoom" onClick={() => mudarZoom(0.5)}>−</button><button type="button" class="um" onClick={normal}><small>Zoom</small>1:1</button><button type="button" aria-label="Mais zoom" onClick={() => mudarZoom(2)}>+</button></div>
          </div>
        </>
      )}
      {!cheia && (
        <>
          <div class="alg-acoes">
            <button type="button" class="alg-botao" onClick={() => setTabela(!tabela)}>{tabela ? 'Gráfico' : 'Tabela'}</button>
            <button type="button" class={`alg-botao${pausado ? ' amarelo' : ''}`} onClick={pausar}>{pausado ? 'Continuar' : 'Pausar'}</button>
            <button type="button" class="alg-botao" disabled={!historico.pontos.length} onClick={() => void planilha()}>Planilha</button>
            <button type="button" class={`alg-botao${confirmar ? ' vermelho' : ''}`} disabled={!historico.pontos.length} onClick={apagar}>{confirmar ? 'Apagar tudo?' : 'Apagar'}</button>
          </div>
          {msg && <p class="nota" role="status">{msg}</p>}
          <p class="nota">{tabela ? 'A leitura mais nova fica em cima.' : modelo === '3d' ? 'Arraste para girar, abra dois dedos para aproximar e toque na linha para ver o valor e a hora.' : 'Toque na linha para ver o valor e a hora. Na pausa, arraste para o lado para ver leituras mais antigas.'} O app guarda a última hora de leituras enquanto estiver aberto. São cerca de 5 leituras por segundo: para o pico exato da partida, use a tecla Pico de partida.</p>
        </>
      )}
    </div>
  );
  return cheia ? createPortal(tela, document.body) : tela;
}
