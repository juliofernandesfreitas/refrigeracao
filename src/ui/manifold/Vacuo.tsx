/** Tema Manifold › Medir › Vácuo: o número do testo 552 grande, a meta, a curva e a variação em 1 minuto. */
import { cls } from '../comp/familia';
import { useMemo, useState } from 'preact/hooks';
import { temBluetooth } from '../../bluetooth/plugin';
import { faixa } from '../../core/gravacao';
import { conectarVacuometro, fmtMicrons, useVacuometro } from '../VacuometroTesto';
import { salvarGravacaoAgora, useGravacaoAtual } from '../gravacoes';
import { Icone } from '../comp/Icone';
import { AvisoPausa, AvisoSemSinal, FolhaMeta, fmtN } from '../new/AoVivo';
import { COR, Grafico, alternarPausa, useCongelado, usePausa, useSegundo } from '../new/base';
import { variacaoMinuto } from '../new/geometria';
import { serieVacuo } from '../new/series';
import { useMetaVacuo } from '../new/metaVacuo';
import { Linha, Lista } from './pecas';

/** O estado, a curva e as contas do vácuo. As telas de cada tema só desenham o que sai daqui. */
export function useVacuo() {
  const pausa = usePausa();
  const vivo = useVacuometro();
  const v = useCongelado(vivo, pausa !== null);
  const g = useCongelado(useGravacaoAtual(), pausa !== null);
  const meta = useMetaVacuo();
  const [editar, setEditar] = useState(false);
  const [msg, setMsg] = useState('');
  const agora = useCongelado(useSegundo(!!g && pausa === null), pausa !== null);
  const lendo = v.estado === 'lendo' && !!v.leitura;
  const ultima = g && g.vacuometro.length > 0 ? g.inicio + g.vacuometro[g.vacuometro.length - 1][0] * 1000 : null;
  const semSinal = !lendo && (v.reconectando || (v.estado === 'erro' && ultima !== null));
  const curva = useMemo(() => serieVacuo(g, agora, 15, 91), [g, Math.floor(agora / 5000)]);
  const variacao = useMemo(() => (g ? variacaoMinuto(g.vacuometro) : null), [g]);
  const menor = useMemo(() => (g ? faixa(g.vacuometro.map((p) => p[1]))?.menor ?? null : null), [g]);
  const linhaMeta = <Linha titulo="Meta de vácuo" valor={`${meta.toLocaleString('pt-BR')} mícrons`} aoTocar={() => setEditar(true)} />;
  const folhaMeta = <FolhaMeta aberta={editar} aoFechar={() => setEditar(false)} />;

  const ocupado = v.estado === 'procurando' || v.estado === 'conectando' || v.estado === 'iniciando';
  const l = lendo ? v.leitura! : null;
  const m = l ? l.microns : null;
  const atingiu = m !== null && m <= meta;
  const topo = Math.max(2400, Math.ceil((meta + 50) / 400) * 400);
  const maior = Math.max(topo, ...curva.filter((x): x is number => x !== null).map((x) => Math.min(x, 20_000)));
  const hi = maior > topo ? Math.ceil(maior / 1000) * 1000 : topo;
  const numero = !lendo ? '–' : m === null ? '> 20.000' : fmtMicrons(m);
  const ferve = l?.deltaT != null && l.deltaT < 0;
  const salvar = () => { salvarGravacaoAgora(); setMsg('Gravação salva em Serviços › Histórico. Se o vacuômetro continuar ligado, outra começa na próxima leitura.'); };
  return { pausa, vivo, v, g, meta, setEditar, msg, lendo, ultima, semSinal, ocupado, curva, variacao, menor, linhaMeta, folhaMeta, l, m, atingiu, hi, numero, ferve, salvar };
}

export function MedirVacuo() {
  const { pausa, vivo, v, g, meta, msg, lendo, ultima, semSinal, ocupado, curva, variacao, menor, linhaMeta, folhaMeta, l, m, atingiu, hi, numero, ferve, salvar } = useVacuo();
  if (!lendo && !semSinal) {
    return (
      <>
        <div class={cls('mf-vazio')}>
          <h2>Vacuômetro desligado</h2>
          <p>Ligue o testo 552 e feche o app testo Smart: o vacuômetro conversa com um aplicativo por vez.</p>
        </div>
        {vivo.estado === 'erro' && vivo.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{vivo.erro}</p>}
        <button type="button" class={cls('mf-acao centro')} disabled={!temBluetooth() || ocupado} onClick={() => void conectarVacuometro()}>
          {ocupado ? <><span class="girando" aria-hidden="true" />Conectando ao vacuômetro…</> : 'Conectar o vacuômetro'}
        </button>
        {!temBluetooth() && <p class="nota">O Bluetooth dos instrumentos precisa do app instalado no celular.</p>}
        <Lista>{linhaMeta}</Lista>
        {folhaMeta}
      </>
    );
  }

  return (
    <>
      {pausa !== null && <AvisoPausa desde={pausa} />}
      {semSinal && <AvisoSemSinal nome="vacuômetro" ultima={ultima} reconectando={v.reconectando} />}
      <div class={cls('mf-numero')} role="group" aria-label={`Vácuo: ${m === null ? (lendo ? 'acima de 20.000' : 'sem leitura') : fmtMicrons(m)} mícrons`}>
        <small>Vácuo agora</small>
        <span class={numero.length > 5 ? 'longo' : ''}><b>{numero}</b><i>mícrons</i></span>
        {lendo && <span class={cls(`mf-estado${atingiu ? ' ok' : ''}`)}>{atingiu ? <><Icone nome="ok" tamanho={18} espessura={3} />Abaixo da meta de {meta.toLocaleString('pt-BR')}</> : `Acima da meta de ${meta.toLocaleString('pt-BR')}`}</span>}
      </div>
      <Grafico largura={360} altura={170} series={[{ valores: curva.map((x) => (x === null ? null : Math.min(x, hi))), cor: COR.vacuo }]} lo={0} hi={hi} minutos={15} meta={meta}
        formatoY={(x) => Math.round(x).toLocaleString('pt-BR').replace(/\./g, '')} />
      <div class={cls('mf-dupla')}>
        <button type="button" class={cls('mf-sec')} aria-pressed={pausa !== null} onClick={alternarPausa}><Icone nome={pausa === null ? 'pausa' : 'tocar'} />{pausa === null ? 'Pausar' : 'Retomar'}</button>
        <button type="button" class={cls('mf-sec')} disabled={!g} onClick={salvar}><Icone nome="salvar" />Salvar</button>
      </div>
      {msg && <p class="nota" role="status">{msg}</p>}
      <Lista>
        {linhaMeta}
        <div class={cls('mf-linha fixa')}><span class={cls('mf-linha-texto')}><span>Variação em 1 minuto</span></span><span class={cls('mf-linha-valor')}>{variacao === null || !lendo ? '–' : `${variacao > 0 ? '+' : ''}${fmtN(variacao, 0)} mícrons`}</span></div>
        <div class={cls('mf-linha fixa')}><span class={cls('mf-linha-texto')}><span>Menor desta gravação</span></span><span class={cls('mf-linha-valor')}>{menor === null ? '–' : `${fmtMicrons(menor)} mícrons`}</span></div>
        <div class={cls('mf-linha fixa')}><span class={cls('mf-linha-texto')}><span>Ar no sensor</span></span><span class={cls('mf-linha-valor')}>{fmtN(l?.tAr ?? null)} °C</span></div>
        <div class={cls('mf-linha fixa')}>
          <span class={cls('mf-linha-texto')}><span>A água evapora a</span>{l?.deltaT != null && <small>{ferve ? 'Abaixo do ar: a umidade do sistema está saindo' : 'Acima do ar: a umidade ainda não sai'}</small>}</span>
          <span class={cls('mf-linha-valor')}>{fmtN(l?.tAgua ?? null)} °C</span>
        </div>
      </Lista>
      {folhaMeta}
    </>
  );
}
