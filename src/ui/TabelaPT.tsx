import { useRef, useState } from 'preact/hooks';
import { fluido, pressaoSaturacao, temperaturaSaturacaoDetalhada, faixaTabela, FONTE_TABELAS } from '../core/saturacao';
import { UNIDADES, manometricaParaAbsoluta, pressaoAtmosferica } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { BotaoFichaFluido } from './FichaFluido';
import { ReguaPT } from './new/Regua';

export function TabelaPT({ cfg, novo = false }: { cfg: Config; set: (m: Partial<Config>) => void; novo?: boolean }) {
  const tabela = useRef<HTMLDivElement>(null);
  const [p, setP] = useState('');
  const [t, setT] = useState('');
  const f = fluido(cfg.fluido);
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  const alt = lerNumero(cfg.altitude) ?? 0;
  const patm = pressaoAtmosferica(alt);
  const mistura = f.tipo === 'mistura';
  const paraLeitura = (pAbs: number | null) => (pAbs === null ? null : (pAbs - patm) / u.kPaPorUnidade);

  const pn = lerNumero(p);
  const pAbs = pn !== undefined ? manometricaParaAbsoluta(pn, cfg.unidade, alt) : null;
  const tb = pAbs !== null ? temperaturaSaturacaoDetalhada(f.id, pAbs, 'bolha') : null;
  const to = pAbs !== null ? temperaturaSaturacaoDetalhada(f.id, pAbs, 'orvalho') : null;
  const tn = lerNumero(t);

  const { tmin, tmax } = faixaTabela(f.id);
  const temps: number[] = [];
  for (let x = Math.ceil(tmin / 5) * 5; x <= tmax; x += 5) temps.push(x);

  // Linha da tabela mais perto do último valor convertido (só para destacar).
  const referencia = tn ?? (tb && !tb.fora ? tb.t : null);
  const perto = referencia === null || referencia === undefined ? null
    : temps.reduce((a, b) => (Math.abs(b - referencia) < Math.abs(a - referencia) ? b : a), temps[0]);

  return (
    <>
      {novo && <ReguaPT cfg={cfg} aoTabela={() => tabela.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />}
      <Cartao titulo="Converter">
        <CampoNumero formato="linha" rotulo="Pressão lida no manômetro" unidade={u.rotulo} valor={p} onValor={setP} />
        {pAbs !== null && (
          <p class="conversao" aria-live="polite">
            {tb?.fora || to?.fora ? 'Fora da tabela do fluido.' : mistura
              ? <>Bolha <strong>{fmt(tb!.t)} °C</strong> · Orvalho <strong>{fmt(to!.t)} °C</strong> <small>(glide {fmt(to!.t! - tb!.t!)} K)</small></>
              : <><strong>{fmt(tb!.t)} °C</strong> de saturação</>}
          </p>
        )}
        <CampoNumero formato="linha" rotulo="Temperatura de saturação" unidade="°C" valor={t} onValor={setT} />
        {tn !== undefined && (
          <p class="conversao" aria-live="polite">
            {mistura
              ? <>Bolha <strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)}</strong> · Orvalho <strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'orvalho')), 2)}</strong> {u.rotulo}</>
              : <><strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)} {u.rotulo}</strong> no manômetro</>}
          </p>
        )}
        {mistura && <p class="nota">Mistura: use orvalho para superaquecimento e bolha para sub-resfriamento. Carregue sempre em fase líquida.</p>}
      </Cartao>
      <div ref={tabela} class="ancora-tabela" />
      <Cartao titulo={<span class="titulo-com-info">{`${f.rotulo} em ${u.rotulo}, a ${alt} m`}<BotaoFichaFluido id={f.id} rotulo={f.rotulo} /></span>} classe="cartao-tabela">
        <table class="tabela">
          <thead><tr><th>°C</th>{mistura ? <><th>Bolha</th><th>Orvalho</th></> : <th>Pressão</th>}</tr></thead>
          <tbody>
            {temps.map((x) => (
              <tr class={`${f.estimados.includes(x) ? 'estimado' : ''} ${x === perto ? 'perto' : ''}`}>
                <td>{x}</td>
                <td class="num">{fmt(paraLeitura(pressaoSaturacao(f.id, x, 'bolha')), 2)}</td>
                {mistura && <td class="num">{fmt(paraLeitura(pressaoSaturacao(f.id, x, 'orvalho')), 2)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        <p class="nota">Valores negativos são vácuo.{f.estimados.length > 0 ? ' Linhas em itálico são estimadas.' : ''} Fonte: {FONTE_TABELAS}.{f.tcrit !== null && f.tcrit < 70 ? ` Acima de ${fmt(f.tcrit)} °C não há saturação (ponto crítico).` : ''}</p>
      </Cartao>
    </>
  );
}
