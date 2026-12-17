/**
 * Tema New: Régua P×T (Consulta › P×T) e comparação da Pressão estática.
 * Usa a tabela de saturação do app (CoolProp, 26 fluidos) com a pressão manométrica corrigida pela altitude,
 * não a interpolação simplificada do protótipo.
 */
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { fluido, pressaoSaturacao, faixaTabela } from '../../core/saturacao';
import { UNIDADES, absolutaParaLeitura, atmosferaLocal, rotuloPressao, type TipoPressao, type UnidadePressao } from '../../core/unidades';
import type { Config } from '../config';
import { lerNumero } from '../campos';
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
        <div class="nw-cartao"><small class="nw-suave">Pressão</small><div class="nw-ptval" style={`color:${COR.baixa}`} aria-live="polite">{fmtN(p, casas)} <small>{rot}</small></div></div>
        <div class="nw-cartao"><small class="nw-suave">Temperatura</small><div class="nw-ptval">{fmtN(tc, 1)} <small>°C</small></div></div>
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
