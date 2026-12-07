import type { ComponentChildren } from 'preact';
import { testePressaoEstatica } from '../core/diagnostico';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { Icone } from './comp/Icone';
import { linhaSat } from './satLinha';
import type { Estatica } from './atendimentos';

interface Props {
  cfg: Config;
  /** Leituras guardadas com o atendimento em andamento (não somem ao fechar o app). */
  valor: Estatica;
  onValor: (e: Estatica) => void;
  topo?: ComponentChildren;
  fim?: ComponentChildren;
}

export function PressaoEstatica({ cfg, valor, onValor, topo, fim }: Props) {
  const p = valor.pressao, t = valor.temperatura;
  const setP = (pressao: string) => onValor({ ...valor, pressao });
  const setT = (temperatura: string) => onValor({ ...valor, temperatura });
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  const pn = lerNumero(p), tn = lerNumero(t);
  const r = pn !== undefined && tn !== undefined
    ? testePressaoEstatica(cfg.fluido, pn, cfg.unidade, lerNumero(cfg.altitude) ?? 0, tn) : null;
  return (
    <>
      {topo}
      <p class="introducao">Serve para achar ar ou nitrogênio no sistema (não condensáveis), ou gás errado.</p>
      <ol class="passos passos-numerados">
        <li>Desligue a máquina e espere ela chegar à temperatura do ambiente, longe do sol.</li>
        <li>Meça a temperatura do ponto mais frio do circuito.</li>
        <li>Leia a pressão e compare abaixo.</li>
      </ol>
      <Cartao titulo="Leituras">
        <div class="lado-campos">
          <CampoNumero rotulo="Pressão parada" unidade={u.rotulo} valor={p} onValor={setP} rodape={linhaSat(cfg, p, 'estatica')} />
          <CampoNumero rotulo="Ponto mais frio" unidade="°C" valor={t} onValor={setT} rodape="" />
        </div>
      </Cartao>
      {r && (
        <section class="painel-resultado painel-simples" aria-live="polite">
          <div class="painel-numeros">
            <span><small>Saturação</small>{fmt(r.tSat)} °C</span>
            <span><small>Diferença</small>{fmt(r.diferenca)} K</span>
          </div>
        </section>
      )}
      {r && (r.diferenca === null ? <p class="alerta atencao"><Icone nome="alerta" />Pressão fora da tabela do fluido.</p>
        : r.suspeita
          ? <p class="alerta critico"><Icone nome="alerta" />Mais de 1,7 K acima: suspeita de não condensáveis ou fluido errado. Recolha tudo, faça vácuo abaixo de 500 mícrons com teste de decaimento e carregue gás novo.</p>
          : r.diferenca < -1.7
            ? <p class="alerta atencao"><Icone nome="alerta" />Pressão abaixo da saturação: pode não haver líquido no circuito (carga muito baixa) ou o sistema ainda não equalizou.</p>
            : <div class="veredito ok"><span class="veredito-icone"><Icone nome="ok" espessura={3} /></span><div><h2>Dentro de ±1,7 K</h2><p>Isso só mostra que há líquido no circuito; não prova que a carga está certa.</p></div></div>)}
      {(p || t) && fim}
    </>
  );
}
