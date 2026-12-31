import { comCaminho } from '../caminhos';
import { useState } from 'preact/hooks';
import { srNaValvula, temDensidade } from '../../core/linhaLiquido';
import { fluido } from '../../core/saturacao';
import { UNIDADES } from '../../core/unidades';
import type { Config } from '../config';
import { CampoNumero, Cartao, fmt, lerNumero } from '../campos';
import { Icone } from '../comp/Icone';

/**
 * Quanto SR chega à válvula de expansão depois de uma subida na linha de líquido e das perdas
 * em filtro e solenoide (ficha F-001). Usa o fluido, a unidade e a altitude do equipamento padrão.
 */
export function LinhaLiquido({ cfg, leituras }: { cfg: Config; leituras: Record<string, string> }) {
  const [p, setP] = useState('');
  const [t, setT] = useState('');
  const [dz, setDz] = useState('');
  const [perda, setPerda] = useState('');
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  // Se o diagnóstico já tem pressão de alta e linha de líquido, sugere esses valores.
  const sugP = leituras.pAlta ? { valor: leituras.pAlta, origem: 'Do diagnóstico' } : undefined;
  const sugT = leituras.tLiquido ? { valor: leituras.tLiquido, origem: 'Do diagnóstico' } : undefined;
  const pn = lerNumero(p || sugP?.valor || ''), tn = lerNumero(t || sugT?.valor || ''), dzn = lerNumero(dz);
  const r = pn !== undefined && tn !== undefined && dzn !== undefined
    ? srNaValvula({ fluido: cfg.fluido, unidade: cfg.unidade, altitude: lerNumero(cfg.altitude) ?? 0,
      pAlta: pn, tLiquido: tn, desnivel: dzn, perdaExtra: lerNumero(perda) ?? 0 })
    : null;
  return (
    <>
      <p class="introducao">Uma subida na linha de líquido e as perdas no filtro secador e na solenoide baixam a pressão antes da válvula e consomem o SR. Se o SR acabar, forma flash gas antes da válvula.</p>
      <ol class="passos passos-numerados">
        <li>Meça a pressão de alta e a temperatura da linha de líquido na saída do condensador ou do reservatório.</li>
        <li>Informe a altura da subida até a válvula. Para descida, use o ±.</li>
        <li>Se souber, informe a perda no filtro e na solenoide.</li>
      </ol>
      <p class="nota">Fluido {fluido(cfg.fluido).rotulo}, pressões em {u.rotulo}, altitude {cfg.altitude || '0'} m. Para trocar, use {comCaminho('Mais › Equipamento padrão')}.</p>
      <Cartao titulo="Leituras">
        <div class="lado-campos">
          <CampoNumero rotulo="Pressão de alta" unidade={u.rotulo} valor={p} onValor={setP} negativo={false} sugestao={sugP} />
          <CampoNumero rotulo="Linha de líquido" unidade="°C" valor={t} onValor={setT} sugestao={sugT} />
          <CampoNumero rotulo="Subida até a válvula" unidade="m" valor={dz} onValor={setDz} />
          <CampoNumero rotulo="Perda no filtro e solenoide" unidade={u.rotulo} valor={perda} onValor={setPerda} negativo={false} />
        </div>
      </Cartao>
      {pn !== undefined && tn !== undefined && dzn !== undefined && !r && (
        <p class="alerta atencao"><Icone nome="alerta" />{temDensidade(cfg.fluido)
          ? 'Pressão ou temperatura fora da tabela do fluido. Confira o fluido e a unidade.'
          : `O app não tem a densidade do líquido do ${fluido(cfg.fluido).rotulo}, e sem ela não dá para fazer esta conta.`}</p>
      )}
      {r && r.srMedido <= 0 && (
        <p class="alerta atencao"><Icone nome="alerta" />A linha de líquido está {fmt(-r.srMedido)} K acima da bolha ({fmt(r.tBolha)} °C): já não sai líquido puro do condensador. Confira o fluido, a unidade e as leituras.</p>
      )}
      {r && r.srMedido > 0 && (
        <section class="painel-resultado painel-simples" aria-live="polite">
          <div class="painel-numeros">
            <span><small>SR perdido</small>{fmt(r.srPerdido)} K</span>
            <span><small>SR na válvula</small>{fmt(r.srValvula)} K</span>
          </div>
        </section>
      )}
      {r && r.srMedido > 0 && (r.flash
        ? <p class="alerta critico"><Icone nome="alerta" />As perdas até a válvula consomem todo o SR: forma flash gas antes dela. O orifício perde capacidade, a alimentação oscila e o orifício desgasta. Bolha no visor depois da subida pode ser isso, e não falta de fluido.</p>
        : <div class="veredito ok"><span class="veredito-icone"><Icone nome="ok" espessura={3} /></span><div><h2>Chega líquido à válvula</h2><p>Sobram {fmt(r.srValvula)} K de SR na entrada da válvula.</p></div></div>)}
      {r && r.srMedido > 0 && (
        <Cartao titulo="Detalhes">
          <ul class="novidade-itens">
            <li>SR medido na saída: {fmt(r.srMedido)} K (bolha a {fmt(r.tBolha)} °C).</li>
            <li>Perda de pressão até a válvula: {fmt(r.perdaTotal, 0)} kPa, sendo {fmt(r.perdaColuna, 0)} kPa da coluna de líquido.</li>
            <li>Neste fluido e temperatura, cada metro de subida consome {fmt(r.srPorMetro, 2)} K de SR.</li>
            <li>Densidade do líquido: {fmt(r.densidade, 0)} kg/m³ (CoolProp).</li>
          </ul>
        </Cartao>
      )}
    </>
  );
}
