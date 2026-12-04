import { useState } from 'preact/hooks';
import { testePressaoEstatica } from '../core/diagnostico';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero, Cartao, fmt, lerNumero } from './campos';
import { Sistema } from './Sistema';

export function PressaoEstatica({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  const [p, setP] = useState('');
  const [t, setT] = useState('');
  const u = UNIDADES.find((x) => x.id === cfg.unidade)!;
  const pn = lerNumero(p), tn = lerNumero(t);
  const r = pn !== undefined && tn !== undefined
    ? testePressaoEstatica(cfg.fluido, pn, cfg.unidade, lerNumero(cfg.altitude) ?? 0, tn) : null;
  return (
    <>
      <Cartao titulo="Teste de pressão estática">
        <p>Serve para achar ar ou nitrogênio no sistema (não condensáveis), ou gás errado.</p>
        <ol>
          <li>Desligue a máquina e espere ela chegar à temperatura do ambiente, longe do sol.</li>
          <li>Meça a temperatura do ponto mais frio do circuito.</li>
          <li>Leia a pressão e compare abaixo.</li>
        </ol>
      </Cartao>
      <Cartao titulo="Leituras"><Sistema cfg={cfg} set={set} />
        <CampoNumero rotulo="Pressão com a máquina parada" unidade={u.rotulo} valor={p} onValor={setP} />
        <CampoNumero rotulo="Temperatura do ponto mais frio" unidade="°C" valor={t} onValor={setT} />
      </Cartao>
      {r && (
        <Cartao titulo="Resultado">
          <p class="destaque">Saturação {fmt(r.tSat)} °C · diferença {fmt(r.diferenca)} K</p>
          {r.diferenca === null ? <p>Pressão fora da tabela do fluido.</p>
            : r.suspeita
              ? <p class="alerta critico">Mais de 1,7 K acima: suspeita de não condensáveis ou fluido errado. Recolha tudo, faça vácuo abaixo de 500 mícrons com teste de decaimento e carregue gás novo.</p>
              : r.diferenca < -1.7
                ? <p class="alerta atencao">Pressão abaixo da saturação: pode não haver líquido no circuito (carga muito baixa) ou o sistema ainda não equalizou.</p>
                : <p class="ok">Dentro de ±1,7 K. Atenção: isso só mostra que há líquido no circuito; não prova que a carga está certa.</p>}
        </Cartao>
      )}
    </>
  );
}
