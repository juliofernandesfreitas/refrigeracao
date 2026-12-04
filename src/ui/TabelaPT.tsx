import { useState } from 'preact/hooks';
import { fluido, pressaoSaturacao, temperaturaSaturacaoDetalhada, faixaTabela, FONTE_TABELAS } from '../core/saturacao';
import { UNIDADES, manometricaParaAbsoluta, pressaoAtmosferica } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { Sistema } from './Sistema';

export function TabelaPT({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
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

  return (
    <>
      <Cartao titulo="Fluido e local"><Sistema cfg={cfg} set={set} /></Cartao>
      <Cartao titulo="Converter">
        <CampoNumero rotulo="Pressão lida no manômetro" unidade={u.rotulo} valor={p} onValor={setP} />
        {pAbs !== null && (
          <p class="destaque">
            {tb?.fora || to?.fora ? 'Fora da tabela do fluido.' : mistura
              ? <>Bolha {fmt(tb!.t)} °C · Orvalho {fmt(to!.t)} °C <small>(glide {fmt(to!.t! - tb!.t!)} K)</small></>
              : <>{fmt(tb!.t)} °C</>}
          </p>
        )}
        <CampoNumero rotulo="Temperatura de saturação" unidade="°C" valor={t} onValor={setT} />
        {tn !== undefined && (
          <p class="destaque">
            {mistura
              ? <>Bolha {fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)} · Orvalho {fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'orvalho')), 2)} {u.rotulo}</>
              : <>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)} {u.rotulo}</>}
          </p>
        )}
        {mistura && <p class="nota">Mistura: use orvalho para superaquecimento e bolha para sub-resfriamento. Carregue sempre em fase líquida.</p>}
      </Cartao>
      <Cartao titulo={`Tabela ${f.rotulo} em ${u.rotulo} (${alt} m)`}>
        <table class="tabela">
          <thead><tr><th>°C</th>{mistura ? <><th>Bolha</th><th>Orvalho</th></> : <th>Pressão</th>}</tr></thead>
          <tbody>
            {temps.map((x) => (
              <tr class={f.estimados.includes(x) ? 'estimado' : ''}>
                <td>{x}</td>
                <td class="num">{fmt(paraLeitura(pressaoSaturacao(f.id, x, 'bolha')), 2)}</td>
                {mistura && <td class="num">{fmt(paraLeitura(pressaoSaturacao(f.id, x, 'orvalho')), 2)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        <p class="nota">Valores negativos são vácuo. Fonte: {FONTE_TABELAS}.{f.tcrit !== null && f.tcrit < 70 ? ` Acima de ${fmt(f.tcrit)} °C não há saturação (ponto crítico).` : ''}</p>
      </Cartao>
    </>
  );
}
