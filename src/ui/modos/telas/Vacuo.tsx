/** Vácuo nos modos. A leitura, a meta, a curva e as contas vêm de `useVacuo`; aqui cada versão mostra o caminho até a meta do seu jeito. */
import { temBluetooth } from '../../../bluetooth/plugin';
import { conectarVacuometro, fmtMicrons } from '../../VacuometroTesto';
import { Icone } from '../../comp/Icone';
import { useVacuo } from '../../manifold/Vacuo';
import { Lista } from '../../manifold/pecas';
import { AvisoPausa, AvisoSemSinal, fmtN } from '../../new/AoVivo';
import { COR, Grafico, alternarPausa } from '../../new/base';
import { useEscolhas, versaoAtual } from '../escolhas';

/** Escala logarítmica, a mesma dos vacuômetros de ponteiro: 20.000 no começo e 50 mícrons no fundo. */
const lugar = (m: number) => Math.max(0, Math.min(1, Math.log(20000 / Math.max(m, 1)) / Math.log(400)));
const MARCAS = [20000, 5000, 2000, 1000, 500, 200, 50];
const curto = (m: number) => (m >= 1000 ? `${m / 1000} mil` : String(m));

function Relogio({ m, meta }: { m: number | null; meta: number }) {
  const g = (t: number) => ((-220 + t * 260) * Math.PI) / 180, pt = (r: number, t: number) => `${120 + r * Math.cos(g(t))} ${112 + r * Math.sin(g(t))}`, a = lugar(meta);
  return <svg class="va-relogio" viewBox="0 0 240 196" aria-hidden="true"><circle class="aro" cx="120" cy="112" r="80" transform="matrix(1.02 0 0 1.02 -2.4 -2.2)" /><circle class="face" cx="120" cy="112" r="76" /><path class="alvo" d={`M${pt(66, a)}A66 66 0 0 1 ${pt(66, 1)}`} />{MARCAS.map((x) => { const t = lugar(x), [x0, y0] = pt(49, t).split(' '); return <g key={x}><path class="r" d={`M${pt(60, t)}L${pt(72, t)}`} /><text x={x0} y={Number(y0) + 4}>{x >= 1000 ? `${x / 1000}k` : x}</text></g>; })}<g class="ponteiro" style={{ transform: `rotate(${-130 + lugar(m ?? 20000) * 260}deg)` }}><path d="M117 122L119 54h2l2 68z" /></g><circle class="eixo" cx="120" cy="112" r="8" /></svg>;
}
const Barra = ({ m, meta }: { m: number | null; meta: number }) => <div class="va-barra" aria-hidden="true"><span>{Array.from({ length: 36 }, (_, i) => { const t = (i + 1) / 36; return <i class={`${m !== null && t <= lugar(m) + 0.001 ? 'on' : ''}${t >= lugar(meta) ? ' alvo' : ''}`} />; })}</span><p>{MARCAS.filter((x) => x !== 2000 && x !== 200).map((x) => <small key={x} style={{ left: `${lugar(x) * 100}%` }}>{x >= 1000 ? `${x / 1000}k` : x}</small>)}</p></div>;
const Escala = ({ m, meta }: { m: number | null; meta: number }) => <div class="va-escala" aria-hidden="true"><b style={{ left: `${lugar(meta) * 100}%` }} /><i style={{ width: `${lugar(m ?? 20000) * 100}%` }} /><em style={{ left: `${lugar(m ?? 20000) * 100}%` }} /></div>;
/** Os marcos da evacuação: cada um acende quando a leitura passa por ele. */
const Marcos = ({ m, meta }: { m: number | null; meta: number }) => { const L = [...new Set([20000, 5000, 1000, meta])].sort((a, b) => b - a); return <ol class="va-marcos">{L.map((x) => <li key={x} class={`${m !== null && m <= x ? 'on' : ''}${x === meta ? ' meta' : ''}`}><i aria-hidden="true" /><b>{x === meta ? x.toLocaleString('pt-BR') : curto(x)}</b><small>{x === meta ? 'Sua meta' : 'mícrons'}</small></li>)}</ol>; };

export function VacuoModos() {
  const { pausa, vivo, v, g, meta, msg, lendo, ultima, semSinal, ocupado, curva, variacao, menor, linhaMeta, folhaMeta, l, m, atingiu, hi, numero, ferve, salvar } = useVacuo(), [x] = useEscolhas(), ver = versaoAtual(x);
  const p = { m, meta }, ligado = lendo || semSinal;
  const desenho = ver === 'a1' ? <Relogio {...p} /> : ver === 'a2' ? <Barra {...p} /> : ver === 'd' ? <Marcos {...p} /> : <Escala {...p} />;
  const DADOS: [string, string, string, string?][] = [
    ['Variação em 1 minuto', variacao === null || !lendo ? '–' : `${variacao > 0 ? '+' : ''}${fmtN(variacao, 0)}`, 'mícrons'],
    ['Menor desta gravação', menor === null ? '–' : fmtMicrons(menor), 'mícrons'],
    ['Ar no sensor', fmtN(l?.tAr ?? null), '°C'],
    ['A água evapora a', fmtN(l?.tAgua ?? null), '°C', l?.deltaT != null ? (ferve ? 'Abaixo do ar: a umidade do sistema está saindo' : 'Acima do ar: a umidade ainda não sai') : undefined],
  ];
  return (
    <>
      {pausa !== null && ligado && <AvisoPausa desde={pausa} />}
      {semSinal && <AvisoSemSinal nome="vacuômetro" ultima={ultima} reconectando={v.reconectando} />}
      <section class={`va va-${ver}${ligado ? '' : ' desligado'}${atingiu ? ' ok' : ''}`} role="group" aria-label={ligado ? `Vácuo: ${m === null ? (lendo ? 'acima de 20.000' : 'sem leitura') : fmtMicrons(m)} mícrons` : 'Vacuômetro desligado'}>
        {desenho}
        {ligado ? <div class="va-num"><small>Vácuo agora</small><b class={numero.length > 5 ? 'longo' : ''}>{numero}<i>mícrons</i></b>{lendo && <span class={`cm-estado${atingiu ? ' ok' : ''}`}>{atingiu ? <><Icone nome="ok" tamanho={18} espessura={3} />Abaixo da meta de {meta.toLocaleString('pt-BR')}</> : `Acima da meta de ${meta.toLocaleString('pt-BR')}`}</span>}</div>
          : <div class="va-off"><h2>Vacuômetro desligado</h2><p>Ligue o testo 552 e feche o app testo Smart: o vacuômetro conversa com um aplicativo por vez.</p></div>}
      </section>
      {!ligado ? <>
        {vivo.estado === 'erro' && vivo.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{vivo.erro}</p>}
        <button type="button" class="cm-acao centro" disabled={!temBluetooth() || ocupado} onClick={() => void conectarVacuometro()}>{ocupado ? <><span class="girando" aria-hidden="true" />Conectando ao vacuômetro…</> : 'Conectar o vacuômetro'}</button>
        {!temBluetooth() && <p class="nota">O Bluetooth dos instrumentos precisa do app instalado no celular.</p>}
        <Lista>{linhaMeta}</Lista>
      </> : <>
        <div class="gf"><Grafico largura={360} altura={170} series={[{ valores: curva.map((y) => (y === null ? null : Math.min(y, hi))), cor: COR.vacuo }]} lo={0} hi={hi} minutos={15} meta={meta} formatoY={(y) => Math.round(y).toLocaleString('pt-BR').replace(/\./g, '')} /></div>
        <div class="cm-dupla">
          <button type="button" class="cm-sec" aria-pressed={pausa !== null} onClick={alternarPausa}><Icone nome={pausa === null ? 'pausa' : 'tocar'} />{pausa === null ? 'Pausar' : 'Retomar'}</button>
          <button type="button" class="cm-sec" disabled={!g} onClick={salvar}><Icone nome="salvar" />Salvar</button>
        </div>
        {msg && <p class="nota" role="status">{msg}</p>}
        <dl class="va-dados">{DADOS.map(([n, val, u, s]) => <div key={n} class={s ? 'larga' : ''}><dt>{n}{s && <small>{s}</small>}</dt><dd>{val}<i>{u}</i></dd></div>)}</dl>
        <Lista>{linhaMeta}</Lista>
      </>}
      {folhaMeta}
    </>
  );
}
