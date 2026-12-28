/**
 * Peças do tema New: ícone Lucide, marca (floco azul e vermelho), cronômetro, conexão de internet,
 * pausa da tela ao vivo, manômetro em arco e gráfico com degradê.
 * Tudo em SVG leve: cada leitura nova (1 por segundo) só troca atributos, sem animação contínua,
 * para a tela de 120 Hz ficar parada (e gastando pouco) entre uma leitura e outra.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { GLIFOS, type NomeGlifo } from './glifos';
import { arco, anguloDe, areaSob, curvas, polar, tracos } from './geometria';

/** Cores das leituras (Guia de layout). O tema Manifold troca as variáveis --graf-*; sem elas valem as do New. */
export const COR = {
  baixa: 'var(--graf-baixa, #40BDFF)', alta: 'var(--graf-alta, #FF626B)', sa: 'var(--graf-sa, #FF993F)', sr: 'var(--graf-sr, #59E4A1)',
  vacuo: 'var(--graf-vacuo, #48E1CB)', texto: 'var(--graf-texto, #F6F9FF)', suave: 'var(--graf-suave, #B1BECE)',
} as const;

export function Ic({ n, t = 22, cor = 'currentColor', esp = 1.9, classe }: { n: NomeGlifo; t?: number; cor?: string; esp?: number; classe?: string }) {
  return (
    <svg class={`nw-ic${classe ? ` ${classe}` : ''}`} viewBox="0 0 24 24" width={t} height={t} fill="none" stroke={cor} stroke-width={esp}
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLIFOS[n] }} />
  );
}

/** Marca do app: floco de seis braços, um vermelho (alta) e um azul (baixa). */
export function Marca({ t = 31 }: { t?: number }) {
  return (
    <svg class="nw-marca" viewBox="-30 -30 60 60" width={t} height={t} fill="none" stroke-width="4.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path transform={`rotate(${60 * i})`} d="M0 -7V-28M-8 -21L0 -14L8 -21" stroke={i === 1 ? COR.alta : i === 4 ? COR.baixa : 'currentColor'} />
      ))}
      <circle r="4.4" fill="currentColor" />
    </svg>
  );
}

/** Internet do celular (separada da conexão Bluetooth dos instrumentos). */
export function useOnline(): boolean {
  const [on, setOn] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    window.addEventListener('online', f);
    window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return on;
}

export function StatusRede() {
  const on = useOnline();
  return (
    <span class={`nw-rede${on ? ' on' : ''}`} role="status" aria-label={on ? 'Internet: conectado' : 'Internet: sem conexão'}>
      {on ? <span class="nw-rede-ponto" aria-hidden="true" /> : <Ic n="CloudOff" t={17} />}
      <span class="nw-rede-texto">{on ? 'Online' : 'Offline'}</span>
    </span>
  );
}

/** Relógio que anda de segundo em segundo enquanto `ligado` (para cronômetros e "agora" dos gráficos). */
export function useSegundo(ligado: boolean): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ligado) return;
    const id = setInterval(() => { if (document.visibilityState === 'visible') setAgora(Date.now()); }, 1000);
    return () => clearInterval(id);
  }, [ligado]);
  return ligado ? agora : Date.now();
}

/* ---------- Pausar: congela a tela ao vivo (a gravação continua) ---------- */
let pausadoEm: number | null = null;
const ouvintesPausa = new Set<() => void>();
export function alternarPausa(): void {
  pausadoEm = pausadoEm === null ? Date.now() : null;
  ouvintesPausa.forEach((f) => f());
}
export function usePausa(): number | null {
  const [p, setP] = useState(pausadoEm);
  useEffect(() => {
    const f = () => setP(pausadoEm);
    ouvintesPausa.add(f);
    setP(pausadoEm);
    return () => { ouvintesPausa.delete(f); };
  }, []);
  return p;
}

/** Valor congelado enquanto a tela está pausada; volta ao vivo ao retomar. */
export function useCongelado<T>(valor: T, pausado: boolean): T {
  const [guardado, setGuardado] = useState(valor);
  useEffect(() => { if (!pausado) setGuardado(valor); });
  return pausado ? guardado : valor;
}

export function Cronometro({ s, rotulo }: { s: number; rotulo?: string }) {
  const [h, m, x] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s % 60)].map((v) => String(Math.max(0, v)).padStart(2, '0'));
  return (
    <span class="nw-contador" aria-label={rotulo ?? `Tempo de registro ${h}:${m}:${x}`}>
      <Ic n="Timer" t={18} /><span>{h}:{m}:{x}</span>
    </span>
  );
}

/* ---------- Manômetro em arco ---------- */
interface PropsManometro {
  lado: 'baixa' | 'alta';
  /** Valor já na unidade escolhida; null sem leitura (sem sensor ou sem sinal). */
  valor: number | null;
  texto: string;
  unidade: string;
  fundo: number;
  fundoTexto: string;
  aoTocar?: () => void;
  rotulo: string;
}

export function Manometro({ lado, valor, texto, unidade, fundo, fundoTexto, aoTocar, rotulo }: PropsManometro) {
  const alta = lado === 'alta';
  const cor = alta ? COR.alta : COR.baixa;
  const f = valor === null ? 0 : Math.min(1, Math.max(0, valor / fundo));
  const d = anguloDe(f);
  const [ex, ey] = polar(90, d);
  const marcas = useMemo(() => tracos(25, f), [Math.round(f * 25)]);
  const id = `nw-g${alta ? 1 : 0}`;
  return (
    <button type="button" class={`nw-dial nw-dial-${lado}${valor === null ? ' vazio' : ''}`} onClick={aoTocar} aria-label={rotulo}>
      <svg class="nw-anel" viewBox="0 0 196 182" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}a`} x1="0%" y1="90%" x2="98%" y2="18%">
            <stop stop-color={alta ? '#ff314b' : '#1978ff'} /><stop offset="1" stop-color={alta ? '#ff7464' : '#43d5ff'} />
          </linearGradient>
          <radialGradient id={`${id}b`}>
            <stop stop-color={cor} stop-opacity=".13" /><stop offset="1" stop-color={cor} stop-opacity="0" />
          </radialGradient>
        </defs>
        <circle cx="98" cy="99" r="91" fill={`url(#${id}b)`} />
        <g fill="none" stroke-linecap="round">
          <path d={arco(90, 137, 403)} stroke={alta ? '#34232c' : '#1a3044'} stroke-width="10" />
          {valor !== null && f > 0.002 && <path class="nw-dial-aceso" d={arco(90, 137, d)} stroke={`url(#${id}a)`} stroke-width="10" />}
          {marcas.map((m) => <path d={m.d} stroke={cor} opacity={m.aceso && valor !== null ? 0.95 : 0.34} stroke-width={m.grosso ? 2.8 : 1.55} />)}
        </g>
        {valor !== null && <><circle cx={ex.toFixed(2)} cy={ey.toFixed(2)} r="5.7" fill={cor} /><circle cx={ex.toFixed(2)} cy={ey.toFixed(2)} r="2.5" fill="#fff" /></>}
      </svg>
      <span class="nw-dial-texto" style={`color:${cor}`}>
        <span class="nw-dial-tag">{alta ? 'Alta · HP' : 'Baixa · LP'}</span>
        <strong class={texto.length > 5 ? 'longo' : ''}>{texto}</strong>
        <span class="nw-dial-uni">{unidade}</span>
        <span class="nw-dial-min">0</span>
        <span class="nw-dial-max">{fundoTexto}</span>
      </span>
    </button>
  );
}

/* ---------- Gráfico com degradê ---------- */
export interface SerieGrafico {
  valores: readonly (number | null)[];
  cor: string;
  visivel?: boolean;
}

interface PropsGrafico {
  largura: number;
  altura: number;
  series: readonly SerieGrafico[];
  lo: number;
  hi: number;
  /** Minutos da janela (rótulos −15 min, −10, −5, Agora). */
  minutos: number;
  escala?: boolean;
  meta?: number | null;
  /** Índice do cursor (linha tracejada vertical) no gráfico tocável. */
  cursor?: number | null;
  formatoY?: (v: number) => string;
  classe?: string;
}

const fmtEixo = (v: number) => (Math.abs(v) >= 100 || v % 1 === 0 ? String(Math.round(v)) : v.toFixed(1).replace('.', ','));

export function Grafico({ largura, altura, series, lo, hi, minutos, escala = true, meta = null, cursor = null, formatoY = fmtEixo, classe }: PropsGrafico) {
  const x0 = escala ? (hi >= 1000 ? 43 : 31) : 6;
  const y0 = escala ? 11 : 5;
  const w = largura - x0 - 8;
  const h = altura - y0 - (escala ? 28 : 6);
  const len = Math.max(2, series[0]?.valores.length ?? 2);
  const x = (j: number) => x0 + (w * j) / (len - 1);
  const y = (v: number) => y0 + (h * (hi - Math.min(hi, Math.max(lo, v)))) / (hi - lo || 1);
  const base = y0 + h;
  const verticais = [0, 1, 2, 3].map((j) => x0 + (w * j) / 3);
  const rotX = (j: number) => (j === 3 ? 'Agora' : `−${fmtEixo((minutos * (3 - j)) / 3)}${j === 0 ? ' min' : ''}`);
  return (
    <svg class={`nw-grafico${classe ? ` ${classe}` : ''}`} viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio={escala ? undefined : 'none'} aria-hidden="true">
      <defs>
        {series.map((s, j) => (
          <linearGradient id={`nw-f${j}-${largura}-${altura}`} x1="0" x2="0" y1="0" y2="1">
            <stop stop-color={s.cor} stop-opacity=".31" /><stop offset="1" stop-color={s.cor} stop-opacity=".008" />
          </linearGradient>
        ))}
      </defs>
      {verticais.map((xx) => <path d={`M${xx.toFixed(1)} ${y0}v${h}`} stroke="var(--graf-grade, #324050)" stroke-width=".9" stroke-dasharray="3 4" />)}
      {escala && [0, 1, 2, 3, 4].map((j) => {
        const vv = lo + ((hi - lo) * j) / 4;
        return <path d={`M${x0} ${y(vv).toFixed(1)}h${w}`} stroke="var(--graf-grade, #2d3949)" stroke-width=".9" />;
      })}
      {meta !== null && meta >= lo && meta <= hi && <path stroke={COR.sr} stroke-width="1.5" stroke-dasharray="6 5" d={`M${x0} ${y(meta).toFixed(1)}h${w}`} />}
      {series.map((s, j) => {
        if (s.visivel === false) return null;
        const pedacos = curvas(s.valores, x, y);
        const ultimo = pedacos[pedacos.length - 1];
        const naPonta = ultimo && Math.abs(ultimo.fim[0] - x(len - 1)) < 0.5;
        return (
          <g>
            {pedacos.map((p) => <path d={areaSob(p.linha, p.inicio[0], p.fim[0], base)} fill={`url(#nw-f${j}-${largura}-${altura})`} />)}
            {pedacos.map((p) => <path d={p.linha} stroke={s.cor} fill="none" stroke-width={escala ? 3.3 : 2.8} stroke-linecap="round" vector-effect={escala ? undefined : 'non-scaling-stroke'} />)}
            {ultimo && naPonta && escala && <><circle cx={ultimo.fim[0]} cy={ultimo.fim[1]} r="7" fill={s.cor} opacity=".2" /><circle cx={ultimo.fim[0]} cy={ultimo.fim[1]} r="4" fill={s.cor} /></>}
          </g>
        );
      })}
      {escala && (
        <g fill="var(--graf-suave, #AFBED0)" font-size="12.5" class="nw-grafico-rotulos">
          {verticais.map((xx, j) => <text x={xx} y={altura - 5} text-anchor={j === 0 ? 'start' : j === 3 ? 'end' : 'middle'}>{rotX(j)}</text>)}
          {[0, 1, 2, 3, 4].map((j) => { const vv = lo + ((hi - lo) * j) / 4; return <text x={x0 - 8} y={y(vv) + 4} text-anchor="end">{formatoY(vv)}</text>; })}
        </g>
      )}
      {cursor !== null && <path stroke="var(--graf-texto, #e4ecf6)" stroke-dasharray="3 3" d={`M${x(cursor).toFixed(1)} ${y0}v${h}`} />}
    </svg>
  );
}

/** Pontas finais (bolinhas) do gráfico mini: desenhadas fora do SVG esticado, para não virarem elipses. */
export function PontasMini({ series, lo, hi, largura, altura }: { series: readonly SerieGrafico[]; lo: number; hi: number; largura: number; altura: number }) {
  // Mesmas margens do Grafico sem escala: 5 em cima, 6 embaixo, 8 à direita.
  const h = altura - 11;
  return (
    <>
      {series.map((s) => {
        if (s.visivel === false) return null;
        const v = s.valores[s.valores.length - 1];
        if (v === null || v === undefined) return null;
        const topo = ((5 + (h * (hi - Math.min(hi, Math.max(lo, v)))) / (hi - lo || 1)) / altura) * 100;
        return <span class="nw-mini-ponta" style={`--c:${s.cor};top:${topo.toFixed(1)}%;right:${((8 / largura) * 100).toFixed(2)}%`} />;
      })}
    </>
  );
}

/** Linha de título de um bloco: título à esquerda, ação à direita. */
export function LinhaTitulo({ children, acao }: { children: ComponentChildren; acao?: ComponentChildren }) {
  return <div class="nw-linha">{children}{acao}</div>;
}
