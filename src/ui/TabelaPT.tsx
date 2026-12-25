import { useRef, useState } from 'preact/hooks';
import { fluido, pressaoSaturacao, temperaturaSaturacaoDetalhada, faixaTabela, FONTE_TABELAS } from '../core/saturacao';
import { absolutaParaLeitura, leituraParaAbsoluta, rotuloPressao, type TipoPressao } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { BotaoFichaFluido } from './FichaFluido';
import { ReguaPT } from './new/Regua';
import { referenciaPressao, usePreferenciaPressaoPT } from './pressaoPT';

export function TabelaPT({ cfg, novo = false }: { cfg: Config; set: (m: Partial<Config>) => void; novo?: boolean }) {
  const tabela = useRef<HTMLDivElement>(null);
  const [p, setP] = useState('');
  const [t, setT] = useState('');
  const f = fluido(cfg.fluido);
  const [pref, setPref] = usePreferenciaPressaoPT();
  const [patmTxt, setPatmTxt] = useState(pref.patmMedidaKPa === null ? '' : String(pref.patmMedidaKPa).replace('.', ','));
  const alt = lerNumero(cfg.altitude) ?? 0;
  const ref = referenciaPressao(pref, alt);
  const patm = ref.patmKPa;
  const rot = rotuloPressao(cfg.unidade, ref.tipo);
  const abs = ref.tipo === 'absoluta';
  const mistura = f.tipo === 'mistura';
  // A tabela de saturação é em pressão absoluta; só a exibição muda com a referência escolhida.
  const paraLeitura = (pAbsKPa: number | null) => (pAbsKPa === null ? null : absolutaParaLeitura(pAbsKPa, cfg.unidade, ref.tipo, patm));

  const pn = lerNumero(p);
  const pAbs = pn !== undefined ? leituraParaAbsoluta(pn, cfg.unidade, ref.tipo, patm) : null;

  /** Troca manométrica/absoluta mantendo a mesma pressão física (e a mesma temperatura de saturação). */
  const trocarTipo = (tipo: TipoPressao) => {
    if (tipo === ref.tipo) return;
    if (pAbs !== null) setP(fmt(absolutaParaLeitura(pAbs, cfg.unidade, tipo, patm), 3));
    setPref({ tipo });
  };
  const aoPatm = (v: string) => {
    setPatmTxt(v);
    const n = lerNumero(v);
    setPref({ patmMedidaKPa: n !== undefined && n >= 50 && n <= 110 ? n : null });
  };
  const patmInvalida = patmTxt.trim() !== '' && pref.patmMedidaKPa === null;
  const seletor = (
    <div class={`seletor-pressao${novo ? "" : " simples"}`}>
      <div class={novo ? 'nw-seg' : 'chips'} role="group" aria-label="Tipo de pressão">
        <button type="button" class={novo ? '' : `chip${!abs ? ' ativo' : ''}`} aria-pressed={!abs} onClick={() => trocarTipo('manometrica')}>Manométrica</button>
        <button type="button" class={novo ? '' : `chip${abs ? ' ativo' : ''}`} aria-pressed={abs} onClick={() => trocarTipo('absoluta')}>Absoluta</button>
      </div>
      <CampoNumero formato="linha" rotulo="Pressão atmosférica medida (opcional)" unidade="kPa" valor={patmTxt} onValor={aoPatm} negativo={false} sequencia={false} />
      <p class="nota">
        Atmosfera local: <strong>{fmt(patm, 2)} kPa</strong> {ref.origem === 'medida' ? '(medida)' : `(estimada pela altitude, ${alt} m)`}.
        {patmInvalida ? ' Valor fora de 50 a 110 kPa: usando a estimada.' : ''}
      </p>
    </div>
  );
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
      {novo ? <ReguaPT cfg={cfg} pressao={ref} topo={seletor} aoTabela={() => tabela.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} /> : <Cartao titulo="Tipo de pressão">{seletor}</Cartao>}
      {f.nota && <p class="nota-estimado">{f.nota}</p>}
      <Cartao titulo="Converter">
        <CampoNumero formato="linha" rotulo={abs ? 'Pressão absoluta' : 'Pressão lida no manômetro'} unidade={rot} valor={p} onValor={setP} />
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
              ? <>Bolha <strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)}</strong> · Orvalho <strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'orvalho')), 2)}</strong> {rot}</>
              : <><strong>{fmt(paraLeitura(pressaoSaturacao(f.id, tn, 'bolha')), 2)} {rot}</strong> {abs ? 'absoluta' : 'no manômetro'}</>}
          </p>
        )}
        {mistura && <p class="nota">Mistura: use orvalho para superaquecimento e bolha para sub-resfriamento. Carregue sempre em fase líquida.</p>}
      </Cartao>
      <div ref={tabela} class="ancora-tabela" />
      <Cartao titulo={<span class="titulo-com-info">{`${f.rotulo} em ${rot}, a ${alt} m`}<BotaoFichaFluido id={f.id} rotulo={f.rotulo} /></span>} classe="cartao-tabela">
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
        <p class="nota">{abs ? 'Pressão absoluta: zero é o vácuo perfeito.' : 'Valores negativos são vácuo.'}{f.estimados.length > 0 ? ' Linhas em itálico são estimadas.' : ''} Fonte: {FONTE_TABELAS}.{f.tcrit !== null && f.tcrit < 70 ? ` Acima de ${fmt(f.tcrit)} °C não há saturação (ponto crítico).` : ''}</p>
      </Cartao>
    </>
  );
}
