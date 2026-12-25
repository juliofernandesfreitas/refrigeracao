/**
 * Gráfico do alicate: abre ao tocar no número grande e fecha em Voltar (ou no botão voltar do celular).
 * Cinco desenhos das mesmas leituras. A engrenagem guarda as configurações: modelo, tempo, zoom, posição, planilha e apagar.
 */
import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { escalaDe, modoManual, textoDoVisor } from '../../bluetooth/cms061';
import type { SituacaoAlicate } from '../../bluetooth/alicateAoVivo';
import {
  ANTES_DA_PARTIDA_MS, alisar, DEPOIS_DA_PARTIDA_MS, JANELAS_S, JANELA_PADRAO, csvDoAlicate, eixoDoValor, partidasDe, referenciaDaCor, semTremor, textoDaJanela, trechosDaPressao, trechosDoGrafico, valorEm,
  type Amostra, type HistoricoAlicate, type Partida, type PontoAlicate,
} from '../../core/historicoAlicate';
import { psiPara } from '../../bluetooth/painel';
import { UNIDADES, type UnidadePressao } from '../../core/unidades';
import { fmt } from '../campos';
import { Folha } from '../comp/Folha';
import { useCamada } from '../comp/camadas';
import { entregarCsv } from '../entregarCsv';
import { criarLinha } from './linha';
import { CAMERAS, criarCena3D, type Cena3D } from './cenas3d';
import { CAMERA_DE_FRENTE, limitarCamera, type Camera } from './motor3d';
import { pressoes } from './pressoes';
import type { VisorDesenhado } from './pecas';
import type { Canal, Desenho, Modelo, Rotulos } from './quadro';
import img3d from './img/grafico_3d.webp';
import imgAlicate from './img/grafico_alicate.webp';
import imgCanais from './img/grafico_canais.webp';
import imgLinha from './img/grafico_linha.webp';
import imgPartidas from './img/grafico_partidas.webp';

const CHAVE_MODELO = 'refrigeracao.alicate-grafico.v1', CHAVE_TRAVA = 'refrigeracao.alicate-trava.v1';
const lerTrava = () => { try { return localStorage.getItem(CHAVE_TRAVA) === '1'; } catch { return false; } };
const lerModelo = (): Modelo => { try { return MODELOS.find((m) => m.id === localStorage.getItem(CHAVE_MODELO))?.id ?? '3d'; } catch { return '3d'; } };
const cameraDe = (m: Modelo): Camera => ({ ...CAMERAS[m === 'linha' ? '3d' : m].camera });
/** A borda direita fica um pouco atrás da hora certa: a linha desliza lisa entre uma leitura e outra. */
const ATRASO_MS = 350;
const ZOOM_MAX = 32;

/** O que o dedo e os botões mudam; vive fora do desenho para sobreviver à tela cheia. */
interface Vista { janela: number; zoom: number; volta: number; camera: Camera; alvo: Camera | null; marca: Amostra | null; lo: number; hi: number; chave: string }
const vistaNova = (m: Modelo): Vista => ({ janela: JANELAS_S[JANELA_PADRAO] * 1000, zoom: 1, volta: 0, camera: cameraDe(m), alvo: null, marca: null, lo: 0, hi: 0, chave: '' });

const hora = (t: number, ms = false) => {
  const d = new Date(t), h = d.toLocaleTimeString('pt-BR', { hour12: false });
  return ms ? `${h},${String(Math.floor(d.getMilliseconds() / 100))}` : h;
};
const casasDaMarca = (marcas: number[]) => Math.min(4, Math.max(0, ...marcas.map((v) => (String(v).split('.')[1] ?? '').length)));

const MODELOS: { id: Modelo; nome: string; img: string }[] = [
  { id: 'linha', nome: 'Linha', img: imgLinha }, { id: '3d', nome: 'Tela 3D', img: img3d }, { id: 'partidas', nome: 'Partidas', img: imgPartidas },
  { id: 'alicate', nome: 'Alicate', img: imgAlicate }, { id: 'canais', nome: '3 canais', img: imgCanais },
];

/** O desenho em si: um quadro novo a cada ~33 ms ao vivo, ou só quando algo muda na pausa. */
function Palco({ modelo, historico, vista, visor, travado, unidade: uniPressao, aoFalhar }: {
  modelo: Modelo; /** Travado: o dedo não gira nem aproxima o 3D, e a página rola por cima dele. */ travado: boolean; historico: HistoricoAlicate; vista: { current: Vista }; visor: VisorDesenhado; unidade: UnidadePressao; aoFalhar: () => void;
}) {
  const visorAgora = useRef(visor);
  visorAgora.current = visor;
  const trava = useRef(travado);
  trava.current = travado;
  const legenda = useRef<HTMLDivElement>(null);
  const tres = modelo !== 'linha';
  const caixa = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), textos = useRef<HTMLDivElement>(null), balao = useRef<HTMLDivElement>(null), vazio = useRef<HTMLParagraphElement>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const el = caixa.current!, cv = canvas.current!;
    const d: Desenho | null = modelo === 'linha' ? criarLinha(cv) : criarCena3D(cv, modelo);
    if (!d) { aoFalhar(); return; }
    let quadro = 0, ultimo = 0, assinatura = '', perdido = false, amostras: Amostra[] = [], unidade = '', casas = 2, meia = 0, partidas: Partida[] = [], partidasAte = -1;
    const rotuloPressao = UNIDADES.find((x) => x.id === uniPressao)!.rotulo, casasPressao = uniPressao === 'bar' || uniPressao === 'kgfcm2' ? 1 : 0;
    const medir = () => { if (el.clientWidth && el.clientHeight) { d.tamanho(el.clientWidth, el.clientHeight); meia = el.clientWidth / 2; assinatura = ''; } };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);

    const escrever = (r: Rotulos, de: number, ate: number, topos: Record<'corrente' | 'alta' | 'baixa', string>) => {
      const cs = casasDaMarca(r.valores.map((x) => x.v)), v = vista.current, aoVivo = historico.pausadoEm === null && v.volta === 0;
      // De lado, os números do eixo se apertam: mostra um sim, um não.
      const juntos = r.valores.length > 2 && Math.abs(r.valores[0].y - r.valores[1].y) < 17;
      const itens = [
        ...r.valores.filter((_, i) => !juntos || i % 2 === 0).map((x) => ({ x: x.x, y: x.y, c: x.x < meia ? 'esq' : 'dir', t: `${fmt(x.v, cs)} ${unidade}` })),
        ...r.tempos.map((x) => ({ x: x.x, y: x.y, c: modelo === 'linha' ? ['ini', 'meio', 'fim'][x.f * 2] : 'meio',
          t: modelo === 'partidas' ? ['partida', '5 s', '10 s'][r.tempos.indexOf(x)] : !aoVivo ? hora(de + (ate - de) * x.f) : x.f === 1 ? 'agora' : x.f === 0 ? `há ${textoDaJanela(v.janela / 1000)}` : textoDaMeia(v.janela / 2000) })),
        ...(r.topos ?? []).map((x) => ({ x: x.x, y: x.y, c: `${x.x < meia ? 'ini' : 'fim'} ${x.canal}`, t: topos[x.canal] })),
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
        const x = it.c === 'meio' ? Math.max(n / 2, Math.min(L - n / 2, it.x)) : it.c === 'esq' || it.c.startsWith('fim') ? Math.max(n, it.x) : Math.min(L - n, it.x);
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
      let ate = (parado ?? Date.now() - ATRASO_MS) - v.volta, de = ate - v.janela;
      const nova = `${parado === null ? agora : ''}|${v.volta}|${v.janela}|${v.zoom}|${v.camera.az}|${v.camera.el}|${v.camera.dist}|${v.marca?.t}|${pts.length}|${v.hi}|${v.lo}|${modelo === 'alicate' ? visorAgora.current.texto : ''}`;
      if (nova === assinatura) return;
      assinatura = nova;
      const fator = fim?.fator ?? 1;
      unidade = fim?.unidade ?? ''; casas = fim?.casas ?? 2;
      const colunas = Math.max(120, Math.round(meia * 1.2));
      let trechos: Amostra[][];
      if (modelo === 'partidas') {
        // Procura partidas só quando chega leitura nova, não a cada quadro.
        if (partidasAte !== (fim?.n ?? 0)) {
          partidasAte = fim?.n ?? 0;
          partidas = partidasDe(pts).map((p) => ({ ...p, pico: p.pico / fator, pontos: p.pontos.map((a) => ({ t: a.t, v: a.v / fator })) }));
        }
        const nova = partidas[0];
        if (nova) { de = nova.t0 - ANTES_DA_PARTIDA_MS; ate = nova.t0 + DEPOIS_DA_PARTIDA_MS; }
        trechos = nova ? [nova.pontos.map((a) => ({ t: nova.t0 + a.t, v: a.v }))] : [];
      } else trechos = trechosDoGrafico(pts, de, ate, colunas).map((a) => a.map((p) => ({ t: p.t, v: p.v / fator })));
      amostras = trechos.flat();
      // Um ponto a cada ~3 pixels: com poucas leituras na tela, a curva sai lisa em vez de quebrada em quinas.
      const passo = ((ate - de) / Math.max(1, meia * 2)) * 3, liso = (a: Amostra[], altura: number) => alisar(semTremor(a, altura * 0.009), passo);
      const canal = (lado: 'alta' | 'baixa'): Canal => {
        if (modelo !== 'canais') return { trechos: [], topo: 1 };
        const t = trechosDaPressao(pressoes.pontos, lado, de, ate, colunas).map((a) => a.map((p) => ({ t: p.t, v: psiPara(p.v, uniPressao) })));
        return { trechos: t, topo: eixoDoValor(t.flat().map((p) => p.v), null, 1, casasPressao).hi };
      };
      const alta = canal('alta'), baixa = canal('baixa'), semPressao = modelo === 'canais' && !alta.trechos.length && !baixa.trechos.length;
      const aviso = modelo === 'partidas' && !partidas.length ? 'Nenhuma partida ainda. Coloque o alicate no fio com o compressor parado e ligue: cada partida vira uma onda.'
        : semPressao ? 'Conecte o manifold para ver as pressões de alta e baixa junto da corrente.' : !amostras.length ? 'Sem números para desenhar neste trecho.' : '';
      const va = vazio.current!;
      va.hidden = !aviso;
      if (va.textContent !== aviso) va.textContent = aviso;
      const valores = modelo === 'partidas' ? partidas.flatMap((p) => p.pontos.map((a) => a.v)) : amostras.map((p) => p.v), eixo = eixoDoValor(valores, amostras.at(-1)?.v ?? null, v.zoom, casas);
      // A escala muda devagar em vez de pular; ao trocar de função, vai direto.
      const chave = `${modelo}${fim?.chave}${unidade}`;
      if (v.chave !== chave || v.hi <= v.lo) { v.lo = eixo.lo; v.hi = eixo.hi; if (v.chave !== chave) v.marca = null; v.chave = chave; }
      const perto = (a: number, b: number) => (Math.abs(b - a) < (eixo.hi - eixo.lo) * 0.002 ? b : a + (b - a) * 0.22);
      v.lo = perto(v.lo, eixo.lo); v.hi = perto(v.hi, eixo.hi);
      if (v.marca && (v.marca.t < de || v.marca.t > ate)) v.marca = null;
      const marcas = eixo.marcas.filter((x) => x >= v.lo - 1e-9 && x <= v.hi + 1e-9);
      if (tres) (d as Cena3D).camera = v.camera;
      escrever(d.desenhar({ de, ate, trechos: trechos.map((a) => liso(a, v.hi - v.lo)), eixo: { lo: v.lo, hi: v.hi, marcas }, ref: referenciaDaCor(valores), marca: v.marca, partidas: modelo === 'partidas' ? partidas.map((p) => ({ ...p, pontos: liso(p.pontos, v.hi - v.lo) })) : partidas, alta: { ...alta, trechos: alta.trechos.map((a) => liso(a, alta.topo * 0.4)) }, baixa: { ...baixa, trechos: baixa.trechos.map((a) => liso(a, baixa.topo * 0.4)) }, visor: visorAgora.current }), de, ate,
        { corrente: `${fmt(eixo.hi, casasDaMarca([eixo.hi]))} ${unidade}`, alta: `${fmt(alta.topo, 0)} ${rotuloPressao}`, baixa: `${fmt(baixa.topo, 0)} ${rotuloPressao}` });
      const cv2 = Math.min(casas, 4), ler = (n: number | null | undefined, c: number, u: string) => (n === null || n === undefined ? '—' : `${fmt(n, c)} ${u}`);
      const itens: [string, string, string][] = modelo === 'partidas' && partidas.length
        ? [['Pico da última', ler(partidas[0].pico, cv2, unidade), ''], [partidas.length > 1 ? `Média das ${partidas.length}` : 'Média', ler(partidas.reduce((a, p) => a + p.pico, 0) / partidas.length, cv2, unidade), 'verde'], ['Pico mais alto', ler(Math.max(...partidas.map((p) => p.pico)), cv2, unidade), 'vermelho']]
        : modelo === 'canais' ? [[fim?.nome.startsWith('Corrente') === false ? 'Alicate' : 'Corrente', ler(v.volta === 0 && fim ? (fim.v === null ? null : fim.v / fator) : amostras.at(-1)?.v, cv2, unidade), 'corrente'], ['Alta', ler(alta.trechos.at(-1)?.at(-1)?.v, casasPressao, rotuloPressao), 'alta'], ['Baixa', ler(baixa.trechos.at(-1)?.at(-1)?.v, casasPressao, rotuloPressao), 'baixa']] : [];
      const le = legenda.current!, chaveLegenda = JSON.stringify(itens);
      if (le.dataset.v !== chaveLegenda) {
        le.dataset.v = chaveLegenda; le.hidden = !itens.length;
        le.replaceChildren(...itens.map(([n, x, c]) => { const e = document.createElement('div'), b = document.createElement('b'); e.textContent = n; b.textContent = x; b.className = c; e.append(b); return e; }));
      }
      const b = balao.current!;
      b.hidden = !v.marca;
      if (v.marca) {
        const p = d.onde(v.marca);
        const pa = valorEm(alta.trechos, v.marca.t), pb = valorEm(baixa.trechos, v.marca.t);
        const junto = pa !== null || pb !== null ? ` · alta ${pa === null ? '—' : fmt(pa, casasPressao)} · baixa ${pb === null ? '—' : fmt(pb, casasPressao)}` : '';
        b.textContent = `${fmt(v.marca.v, cv2)} ${unidade}${junto} · ${hora(v.marca.t, true)}`;
        b.style.left = `${Math.max(b.offsetWidth / 2 + 4, Math.min(el.clientWidth - b.offsetWidth / 2 - 4, p.x)).toFixed(1)}px`; b.style.top = `${(tres ? 48 : p.y < 58 ? p.y + 60 : p.y).toFixed(1)}px`;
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
      if (tres && trava.current) { abertura = vao(); return; }
      if (dedos.size > 1) {
        const a = vao();
        if (abertura > 0 && a > 0) {
          if (tres) { v.alvo = null; v.camera = limitarCamera({ ...v.camera, dist: (v.camera.dist * abertura) / a }); }
          else v.zoom = Math.max(1, Math.min(ZOOM_MAX, (v.zoom * a) / abertura));
        }
        abertura = a;
      } else if (andou > 8) {
        if (tres) { v.alvo = null; v.camera = limitarCamera({ ...v.camera, az: v.camera.az + dx * 0.35, el: v.camera.el + dy * 0.3 }); }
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
  }, [modelo, tentativa, uniPressao]);

  return (
    <div class={`alg-palco ${tres ? 'tres' : 'linha'}${tres && travado ? ' travado' : ''}`} ref={caixa} role="img" aria-label={tres ? 'Gráfico em 3D das leituras do alicate' : 'Gráfico de linha das leituras do alicate'}>
      <canvas ref={canvas} key={modelo} />
      <div class="alg-textos" ref={textos} aria-hidden="true" />
      <p class="alg-vazio" ref={vazio} hidden />
      <div class="alg-legenda" ref={legenda} hidden />
      <div class="alg-balao" ref={balao} hidden />
    </div>
  );
}
const textoDaMeia = (s: number) => (s < 60 ? `${fmt(s, s % 1 ? 1 : 0)} s` : `${fmt(s / 60, s % 60 ? 1 : 0)} min`);

function Engrenagem() {
  // Oito dentes em volta do anel.
  const dentes = Array.from({ length: 8 }, (_, i) => <rect key={i} x="10.2" y="1.6" width="3.6" height="5" rx="1.1" transform={`rotate(${i * 45} 12 12)`} />);
  return <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">{dentes}<circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" stroke-width="3.4" /></svg>;
}

function Cadeado({ fechado }: { fechado: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
      <rect x="4.5" y="10.8" width="15" height="10.4" rx="2.4" fill="currentColor" stroke="none" />
      <path d={fechado ? 'M8 11V7.5a4 4 0 0 1 8 0V11' : 'M8 11V6.8a4 4 0 0 1 7.6-1.7'} />
    </svg>
  );
}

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

export function GraficoAlicate({ s, historico, unidade, aoFechar }: { s: SituacaoAlicate; historico: HistoricoAlicate; unidade: UnidadePressao; aoFechar: () => void }) {
  const vista = useRef<Vista>(null as unknown as Vista);
  const [modelo, setModelo] = useState<Modelo>(lerModelo);
  vista.current ??= vistaNova(modelo);
  const [config, setConfig] = useState(false);
  const [tabela, setTabela] = useState(false);
  const [cheia, setCheia] = useState(false);
  const [deFrente, setDeFrente] = useState(false);
  const [sem3d, setSem3d] = useState(false);
  const [travado, setTravado] = useState(lerTrava);
  const [confirmar, setConfirmar] = useState(false);
  const [msg, setMsg] = useState('');
  const [, redesenhar] = useState(0);
  const relogio = useRef<ReturnType<typeof setTimeout>>();
  useCamada(true, aoFechar);
  useCamada(tabela, () => setTabela(false));
  useCamada(cheia, () => setCheia(false));
  useEffect(() => { window.scrollTo(0, 0); return () => clearTimeout(relogio.current); }, []);

  const v = vista.current, l = s.estado === 'lendo' ? s.leitura : null, pausado = historico.pausadoEm !== null;
  const escolher = (m: Modelo) => { setModelo(m); v.marca = null; v.alvo = null; v.camera = cameraDe(m); setDeFrente(false); try { localStorage.setItem(CHAVE_MODELO, m); } catch { /* sem espaço */ } };
  const indice = JANELAS_S.findIndex((x) => x * 1000 === v.janela);
  const mudarJanela = (d: number) => { v.janela = JANELAS_S[Math.max(0, Math.min(JANELAS_S.length - 1, indice + d))] * 1000; redesenhar((n) => n + 1); };
  const mudarZoom = (k: number) => { v.zoom = Math.max(1, Math.min(ZOOM_MAX, v.zoom * k)); redesenhar((n) => n + 1); };
  const normal = () => { Object.assign(v, { ...vistaNova(modelo), camera: v.camera, alvo: cameraDe(modelo), lo: v.lo, hi: v.hi, chave: v.chave }); setDeFrente(false); redesenhar((n) => n + 1); };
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

  const escala = l ? escalaDe(l) : null;
  const visor: VisorDesenhado = {
    texto: l ? textoDoVisor(l) : '—', unidade: l?.unidade ?? '', nome: l?.nome ?? '', manual: !!l && modoManual(l), escala, parte: escala && l?.valor != null ? Math.min(1, Math.abs(l.valor / escala)) : 0,
  };
  const virar = (frente: boolean) => { v.alvo = frente ? { ...CAMERA_DE_FRENTE } : cameraDe(modelo); setDeFrente(frente); };
  const tres = modelo !== 'linha';
  const travar = () => { const t = !travado; setTravado(t); try { localStorage.setItem(CHAVE_TRAVA, t ? '1' : '0'); } catch { /* sem espaço */ } };

  const tela = (
    <div class={`alg${cheia ? ' cheia' : ''}`}>
      <div class="alg-topo">
        <button type="button" class="alg-botao azul" onClick={() => (cheia ? setCheia(false) : tabela ? setTabela(false) : aoFechar())}>‹ Voltar</button>
        {!tabela && !cheia && <button type="button" class="alg-botao" onClick={() => setCheia(true)}>Tela cheia</button>}
        {!tabela && tres && <button type="button" class={`alg-botao alg-engrenagem${travado ? ' amarelo' : ''}`} aria-label="Travar o gráfico" aria-pressed={travado} onClick={travar}><Cadeado fechado={travado} /></button>}
        <button type="button" class="alg-botao alg-engrenagem" aria-label="Configurar o gráfico" aria-expanded={config} onClick={() => setConfig(true)}><Engrenagem /></button>
      </div>
      <div class="alg-visor">
        <div class="alg-numero">
          <p class="alg-valor" aria-label={l ? `${l.nome}: ${l.texto} ${l.unidade}` : 'Sem leitura'}>{l ? textoDoVisor(l) : '—'}<small>{l?.unidade}</small></p>
          <p class="alg-funcao">{l ? l.nome : s.reconectando ? 'Reconectando ao alicate…' : 'Alicate desconectado'}{pausado && <b>Pausado</b>}</p>
        </div>
        {tabela ? <Tabela pontos={historico.pontos} /> : (
          <Palco modelo={modelo} historico={historico} vista={vista} unidade={unidade} visor={visor} travado={travado} aoFalhar={() => { setSem3d(true); setModelo('linha'); }} />
        )}
      </div>
      {!cheia && (
        <div class="alg-acoes">
          <button type="button" class="alg-botao" onClick={() => setTabela(!tabela)}>{tabela ? 'Gráfico' : 'Tabela'}</button>
          <button type="button" class={`alg-botao${pausado ? ' amarelo' : ''}`} onClick={pausar}>{pausado ? 'Continuar' : 'Pausar'}</button>
        </div>
      )}
      <Folha aberta={config} titulo="Configurar o gráfico" aoFechar={() => setConfig(false)}>
        <div class="alg-config">
          <div class="alg-modelos" role="group" aria-label="Modelo do gráfico">
            {MODELOS.map((m) => (
              <button type="button" key={m.id} class={modelo === m.id ? 'ativo' : ''} aria-pressed={modelo === m.id} disabled={m.id !== 'linha' && sem3d} onClick={() => { setTabela(false); escolher(m.id); }}><img src={m.img} alt="" />{m.nome}</button>
            ))}
          </div>
          {sem3d && <p class="nota">Este celular não aceita os modelos 3D: fica só a Linha.</p>}
          <div class="alg-ajustes">
            {modelo !== 'partidas' && <div role="group" aria-label="Tempo na tela"><button type="button" aria-label="Menos tempo" disabled={indice <= 0} onClick={() => mudarJanela(-1)}>−</button><span><small>Tempo</small>{textoDaJanela(v.janela / 1000)}</span><button type="button" aria-label="Mais tempo" disabled={indice >= JANELAS_S.length - 1} onClick={() => mudarJanela(1)}>+</button></div>}
            <div role="group" aria-label="Zoom do valor"><button type="button" aria-label="Menos zoom" disabled={v.zoom <= 1} onClick={() => mudarZoom(0.5)}>−</button><span><small>Zoom</small>{v.zoom <= 1 ? '1:1' : `${fmt(v.zoom, v.zoom % 1 ? 1 : 0)}×`}</span><button type="button" aria-label="Mais zoom" disabled={v.zoom >= ZOOM_MAX} onClick={() => mudarZoom(2)}>+</button></div>
          </div>
          {tres && (
            <div class="alg-lados" role="group" aria-label="Posição do gráfico">
              <button type="button" class={deFrente ? '' : 'ativo'} aria-pressed={!deFrente} onClick={() => virar(false)}>Ver em 3D</button>
              <button type="button" class={deFrente ? 'ativo' : ''} aria-pressed={deFrente} onClick={() => virar(true)}>Ver de frente</button>
            </div>
          )}
          <button type="button" class="alg-botao" onClick={normal}>Voltar ao normal (60 s, 1:1)</button>
          <div class="alg-acoes">
            <button type="button" class="alg-botao" disabled={!historico.pontos.length} onClick={() => void planilha()}>Planilha</button>
            <button type="button" class={`alg-botao${confirmar ? ' vermelho' : ''}`} disabled={!historico.pontos.length} onClick={apagar}>{confirmar ? 'Apagar tudo?' : 'Apagar leituras'}</button>
          </div>
          {msg && <p class="nota" role="status">{msg}</p>}
          <p class="nota">{tres ? 'No gráfico, arraste para girar, abra dois dedos para aproximar e toque na linha para ver o valor e a hora. O cadeado trava a posição: o dedo não gira mais o gráfico, e o toque na linha continua valendo.' : 'No gráfico, toque na linha para ver o valor e a hora. Na pausa, arraste para o lado para ver leituras mais antigas.'} O app guarda a última hora de leituras enquanto estiver aberto. Para o pico exato da partida, use a tecla Pico de partida.</p>
        </div>
      </Folha>
    </div>
  );
  return cheia ? createPortal(tela, document.body) : tela;
}
