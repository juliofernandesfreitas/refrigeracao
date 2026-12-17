/**
 * Tema New: Régua P×T (Consulta › P×T) e comparação da Pressão estática.
 * Usa a tabela de saturação do app (CoolProp, 26 fluidos) com a pressão manométrica corrigida pela altitude,
 * não a interpolação simplificada do protótipo.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { fluido, pressaoSaturacao, faixaTabela, temperaturaSaturacaoDetalhada } from '../../core/saturacao';
import { UNIDADES, absolutaParaLeitura, atmosferaLocal, leituraParaAbsoluta, rotuloPressao, type TipoPressao, type UnidadePressao } from '../../core/unidades';
import type { Config } from '../config';
import { fmt, lerNumero } from '../campos';
import { COR, Ic } from './base';
import { fmtN } from './AoVivo';

/** Casas da pressão na régua em cada unidade. */
export const CASAS_REGUA: Record<UnidadePressao, number> = { psig: 1, bar: 2, kPa: 0, kgfcm2: 2 };

/** Referência escolhida na tela P×T: tipo de pressão e atmosfera local (medida ou estimada pela altitude). */
export interface RefPressao { tipo: TipoPressao; patmKPa: number; origem: 'medida' | 'estimada'; }

/**
 * Pressão de saturação a t °C na unidade e na referência pedidas (padrão: manométrica pela altitude);
 * null fora da tabela. A base é sempre a pressão absoluta da tabela.
 */
export function pressaoNaRegua(id: string, t: number, lado: 'bolha' | 'orvalho', unidade: UnidadePressao, altitude: number, ref?: RefPressao): number | null {
  const abs = pressaoSaturacao(id, t, lado);
  if (abs === null) return null;
  const r = ref ?? { tipo: 'manometrica' as TipoPressao, patmKPa: atmosferaLocal(altitude).kPa };
  return absolutaParaLeitura(abs, unidade, r.tipo, r.patmKPa);
}

/** Limites do controle de temperatura: a tabela do fluido, sem passar do ponto crítico. */
export function limitesRegua(id: string): [number, number] {
  const { tmin, tmax } = faixaTabela(id);
  const f = fluido(id);
  const fim = f.tcrit !== null ? Math.min(tmax, Math.floor(f.tcrit) - 1) : tmax;
  return [tmin, fim - 1];
}

export type Entrada = { ok: true; t: number } | { ok: false; erro: string };

/** Temperatura digitada → temperatura válida (dentro dos limites da tabela do fluido), sem extrapolar. */
export function entradaTemperatura(texto: string, [tmin, tmax]: [number, number]): Entrada {
  const n = lerNumero(texto);
  if (n === undefined) return { ok: false, erro: 'Digite um número.' };
  if (n < tmin || n > tmax) return { ok: false, erro: `Fora da faixa do fluido: ${fmt(tmin)} a ${fmt(tmax)} °C.` };
  return { ok: true, t: n };
}

/**
 * Pressão digitada (na unidade e referência da tela) → temperatura de saturação do lado escolhido.
 * Usa a pressão absoluta como base; recusa o que cai fora da tabela ou dos limites da régua.
 */
export function entradaPressao(id: string, texto: string, lado: 'bolha' | 'orvalho', unidade: UnidadePressao, pressao: RefPressao, [tmin, tmax]: [number, number]): Entrada {
  const n = lerNumero(texto);
  if (n === undefined) return { ok: false, erro: 'Digite um número.' };
  const r = temperaturaSaturacaoDetalhada(id, leituraParaAbsoluta(n, unidade, pressao.tipo, pressao.patmKPa), lado);
  if (r.t === null || r.t < tmin || r.t > tmax) {
    const a = pressaoNaRegua(id, tmin, lado, unidade, 0, pressao), b = pressaoNaRegua(id, tmax, lado, unidade, 0, pressao);
    return { ok: false, erro: `Fora da faixa do fluido${a !== null && b !== null ? `: ${fmtN(a, CASAS_REGUA[unidade])} a ${fmtN(b, CASAS_REGUA[unidade])} ${rotuloPressao(unidade, pressao.tipo)}` : ''}.` };
  }
  return { ok: true, t: r.t };
}

/** Cartão de valor que vira campo ao tocar (teclado numérico, vírgula ou ponto, sinal de menos pelo ±). */
function CartaoEditavel({ titulo, unidade, cor, texto, rotuloEdicao, validar, aoConfirmar }: {
  titulo: string; unidade: string; cor?: string; texto: string; rotuloEdicao: string;
  validar: (digitado: string) => Entrada; aoConfirmar: (t: number) => void;
}) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState('');
  const [erro, setErro] = useState('');
  const campo = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (!edit) return;
    if (document.activeElement !== campo.current) campo.current?.focus();
    // Com o teclado aberto, mantém o cartão à vista (fora da barra de status e acima do teclado).
    const id = setTimeout(() => campo.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
    return () => clearTimeout(id);
  }, [edit]);
  const abrir = () => { setV(texto === '—' ? '' : texto.replace('−', '-')); setErro(''); setEdit(true); };
  const confirmar = () => {
    const r = validar(v);
    if (r.ok) { aoConfirmar(r.t); setEdit(false); setErro(''); } else setErro(r.erro);
  };
  const cancelar = () => { setEdit(false); setErro(''); };
  const sinal = () => setV((x) => (x.startsWith('-') ? x.slice(1) : '-' + x));
  return (
    <div class={`nw-cartao nw-cartao-edit${edit ? ' editando' : ''}`} onClick={edit ? undefined : abrir}
      role={edit ? undefined : 'button'} tabIndex={edit ? undefined : 0} aria-label={edit ? undefined : `${titulo}: ${texto} ${unidade}. Tocar para digitar ${rotuloEdicao}`}
      onKeyDown={edit ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } }}>
      <small class="nw-suave nw-cartao-edit-titulo">{titulo}<Ic n="Pencil" t={13} classe="nw-edit-ic" /></small>
      {edit ? (
        <div class="nw-ptval-edit">
          <input ref={campo} type="text" inputMode="decimal" value={v} aria-label={`${titulo} (${unidade})`} aria-invalid={erro !== ''}
            onFocus={(e) => { const i = e.target as HTMLInputElement; const n = i.value.length; i.setSelectionRange(n, n); }}
            onInput={(e) => { const x = (e.target as HTMLInputElement).value; if (/^-?\d*[.,]?\d*$/.test(x)) { setV(x); setErro(''); } }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); confirmar(); } else if (e.key === 'Escape') cancelar(); }}
            onBlur={() => { if (erro === '' && lerNumero(v) !== undefined) confirmar(); else cancelar(); }} />
          <div class="nw-edit-linha">
            <button type="button" class="nw-sinal" aria-label="Trocar sinal" onPointerDown={(e) => e.preventDefault()} onClick={sinal}>±</button>
            <small>{unidade}</small>
          </div>
        </div>
      ) : (
        <div class="nw-ptval" style={cor ? `color:${cor}` : undefined} aria-live="polite">{texto} <small>{unidade}</small></div>
      )}
      {erro !== '' && <small class="nw-edit-erro" role="alert">{erro}</small>}
    </div>
  );
}

let tGuardada = -10;
let ladoGuardado: 'bolha' | 'orvalho' = 'orvalho';

export function ReguaPT({ cfg, pressao, topo, aoTabela }: { cfg: Config; pressao: RefPressao; topo?: ComponentChildren; aoTabela: () => void }) {
  const [t, setTState] = useState(tGuardada);
  const [lado, setLadoState] = useState(ladoGuardado);
  const f = fluido(cfg.fluido);
  const mistura = f.tipo === 'mistura';
  const ladoUsado = mistura ? lado : 'bolha';
  const rot = rotuloPressao(cfg.unidade, pressao.tipo);
  const alt = lerNumero(cfg.altitude) ?? 0;
  const [tmin, tmax] = limitesRegua(f.id);
  const tc = Math.min(tmax, Math.max(tmin, t));
  const setT = (v: number) => { const n = Math.round(Math.min(tmax, Math.max(tmin, v)) * 2) / 2; tGuardada = n; setTState(n); };
  /** Valor digitado: guarda a temperatura exata (sem arredondar para 0,5), já validada. */
  const setTExato = (v: number) => { const n = Math.min(tmax, Math.max(tmin, v)); tGuardada = n; setTState(n); };
  const setLado = (l: 'bolha' | 'orvalho') => { ladoGuardado = l; setLadoState(l); };
  const casas = CASAS_REGUA[cfg.unidade];
  const p = pressaoNaRegua(f.id, tc, ladoUsado, cfg.unidade, alt, pressao);
  return (
    <div class="nw-tela nw-regua-tela">
      {topo}
      {mistura ? (
        <div class="nw-seg" role="group" aria-label="Ponto de saturação">
          <button type="button" aria-pressed={lado === 'bolha'} onClick={() => setLado('bolha')}>Bolha</button>
          <button type="button" aria-pressed={lado === 'orvalho'} onClick={() => setLado('orvalho')}>Orvalho</button>
        </div>
      ) : <h3 class="nw-h3">Saturação · {f.rotulo} (fluido puro)</h3>}
      <div class="nw-grade2">
        <CartaoEditavel titulo="Pressão" unidade={rot} cor={COR.baixa} texto={fmtN(p, casas)} rotuloEdicao="a pressão"
          validar={(d) => entradaPressao(f.id, d, ladoUsado, cfg.unidade, pressao, [tmin, tmax])} aoConfirmar={setTExato} />
        <CartaoEditavel titulo="Temperatura" unidade="°C" texto={fmtN(tc, Math.abs(tc * 10 - Math.round(tc * 10)) > 1e-6 ? 2 : 1)} rotuloEdicao="a temperatura"
          validar={(d) => entradaTemperatura(d, [tmin, tmax])} aoConfirmar={setTExato} />
      </div>
      <div class="nw-regua nw-cartao" aria-label="Régua de pressão e temperatura">
        <div class="nw-regua-cab"><small>{rot}</small><span /><small>°C</small></div>
        {[-10, -5, 0, 5, 10].map((d) => {
          const tt = tc + d;
          const pp = tt < tmin || tt > tmax ? null : pressaoNaRegua(f.id, tt, ladoUsado, cfg.unidade, alt, pressao);
          return (
            <button type="button" class={d === 0 ? 'meio' : ''} onClick={() => setT(tt)} disabled={pp === null} aria-label={pp === null ? 'Fora da tabela' : `${fmtN(pp, casas)} ${rot} a ${fmtN(tt, 1)} °C`}>
              <span>{pp === null ? '—' : fmtN(pp, casas)}</span><i aria-hidden="true" /><span>{pp === null ? '—' : fmtN(tt, 1)}</span>
            </button>
          );
        })}
      </div>
      <label class="nw-campo nw-campo-faixa">Temperatura de saturação (°C)
        <input type="range" min={tmin} max={tmax} step="0.5" value={tc} onInput={(e) => setT((e.target as HTMLInputElement).valueAsNumber)}
          style={`--p:${(((tc - tmin) / (tmax - tmin)) * 100).toFixed(1)}%`} />
      </label>
      <div class="nw-grade2">
        <button type="button" class="nw-botao nw-contorno" onClick={() => setT(tc - 5)} disabled={tc <= tmin}>−5 °C</button>
        <button type="button" class="nw-botao nw-contorno" onClick={() => setT(tc + 5)} disabled={tc >= tmax}>+5 °C</button>
      </div>
      <button type="button" class="nw-item nw-item-solto" onClick={aoTabela}>
        <span class="nw-iconbox"><Ic n="Table2" /></span>
        <span class="nw-item-texto"><b>Tabela de referência</b><small>Pressão {pressao.tipo === 'absoluta' ? 'absoluta' : 'manométrica'} · {fmtN(pressao.patmKPa, 3)} kPa atm. ({pressao.origem === 'medida' ? 'medida' : `estimada, ${alt} m`})</small></span>
        <Ic n="ChevronRight" t={19} cor="#AEBDCC" />
      </button>
    </div>
  );
}

/** Comparação da Pressão estática: orvalho e bolha à temperatura medida contra a leitura. */
export function ComparacaoEstatica({ cfg, pressao, temperatura }: { cfg: Config; pressao: number | undefined; temperatura: number | undefined }) {
  const f = fluido(cfg.fluido);
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  const alt = lerNumero(cfg.altitude) ?? 0;
  const casas = CASAS_REGUA[cfg.unidade];
  if (temperatura === undefined || pressao === undefined) {
    return <p class="nw-info">Informe a pressão parada e a temperatura do ponto mais frio para comparar.</p>;
  }
  const orv = pressaoNaRegua(f.id, temperatura, 'orvalho', cfg.unidade, alt);
  const bol = pressaoNaRegua(f.id, temperatura, 'bolha', cfg.unidade, alt);
  if (orv === null || bol === null) return <p class="nw-info">Temperatura fora da tabela do {f.rotulo}.</p>;
  const mistura = f.tipo === 'mistura';
  return (
    <div class="nw-comparacao">
      {mistura && <div class="nw-linha"><b style={`color:${COR.baixa}`}>Orvalho</b><b>{fmtN(orv, casas)} {u.rotulo}</b></div>}
      <div class="nw-linha"><b style={`color:${COR.alta}`}>{mistura ? 'Bolha' : 'Saturação'}</b><b>{fmtN(bol, casas)} {u.rotulo}</b></div>
      <div class="nw-linha"><span>Leitura informada</span><b>{fmtN(pressao, casas)} {u.rotulo}</b></div>
    </div>
  );
}
