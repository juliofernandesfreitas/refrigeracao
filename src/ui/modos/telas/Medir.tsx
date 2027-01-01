/**
 * Medir (pressões) nos modos. As leituras, as contas, as janelas e as regras vêm de `useMedir`; aqui cada versão mostra os quatro pontos do seu jeito:
 * mostradores (Analógico), barras de segmentos (Digital), quadro de pontos (Clássico), linha da instalação (Avançado), passos com o tubo (Atendimento), mesa (Engenharia),
 * uma leitura por linha (Foco) e planta em perspectiva (3D).
 */
import type { ComponentChildren } from 'preact';
import { alternarPausa } from '../../new/base';
import { AvisoPausa, AvisoSemSinal, fmtN } from '../../new/AoVivo';
import { AvisoFluido } from '../../comp/AvisoFluido';
import { Icone } from '../../comp/Icone';
import { conectarManifold } from '../../ManifoldBluetooth';
import { EXTRAS, OBRIGATORIOS } from '../../leituras';
import type { LadoMedido } from '../../manifold/contas';
import { Caixa, SOBRE_O_LADO, conclusao, fmtFaixa, textoSat, useMedir, type Lado, type PropsMedir } from '../../manifold/Medir';
import { Linha, Lista, Situacao } from '../../manifold/pecas';
import { useEstado } from '../base';
import { useEscolhas, versaoAtual } from '../escolhas';
import { fundo } from '../escala';

interface Ponto { k: string; lado: Lado; n: number; tag: string; nome: string; onde: string; pressao: boolean }
const PONTOS: readonly Ponto[] = [
  { k: 'pBaixa', lado: 'baixa', n: 1, tag: 'PT-01', nome: 'Pressão de baixa', onde: 'Mangueira azul', pressao: true },
  { k: 'tSuccao', lado: 'baixa', n: 2, tag: 'TT-01', nome: 'Tubo de sucção', onde: 'Perto do compressor', pressao: false },
  { k: 'pAlta', lado: 'alta', n: 3, tag: 'PT-02', nome: 'Pressão de alta', onde: 'Mangueira vermelha', pressao: true },
  { k: 'tLiquido', lado: 'alta', n: 4, tag: 'TT-02', nome: 'Tubo de líquido', onde: 'Depois do condensador', pressao: false },
];
const arco = (r: number, a: number, b: number) => { const q = (t: number) => { const g = Math.PI * (1 - t); return `${100 + r * Math.cos(g)} ${100 - r * Math.sin(g)}`; }; return `M${q(a)}A${r} ${r} 0 0 1 ${q(b)}`; };

/** Meio mostrador: escala, faixa do perfil e ponteiro. Sem leitura, o ponteiro fica no batente. */
function MeioMostrador({ lado, valor, max, faixa }: { lado: Lado; valor: number | null; max: number; faixa: [number, number] | null }) {
  const t = (x: number) => Math.max(0, Math.min(1, x / max)), riscos = Array.from({ length: 21 }, (_, i) => i / 20);
  return <svg class={`md-arco ${lado}`} viewBox="0 0 200 112" aria-hidden="true"><path class="md-aro" d={arco(92, 0, 1)} />{faixa && <path class="md-alvo" d={arco(80, t(faixa[0]), Math.max(t(faixa[0]) + 0.02, t(faixa[1])))} />}{riscos.map((x, i) => { const g = Math.PI * (1 - x), r0 = i % 5 ? 77 : 70; return <path class={i % 5 ? 'r2' : 'r1'} d={`M${100 + r0 * Math.cos(g)} ${100 - r0 * Math.sin(g)}L${100 + 85 * Math.cos(g)} ${100 - 85 * Math.sin(g)}`} />; })}<g class="md-pont" style={{ transform: `rotate(${t(valor ?? 0) * 180 - 90}deg)` }}><path d="M96 100L99 22h2l3 78z" /></g><circle class="md-eixo" cx="100" cy="100" r="9" /></svg>;
}
/** Barra de segmentos: acende até o valor; os segmentos marcados são a faixa do perfil. */
function Segmentos({ lado, valor, max, faixa }: { lado: Lado; valor: number | null; max: number; faixa: [number, number] | null }) {
  return <span class={`md-seg ${lado}`} aria-hidden="true">{Array.from({ length: 28 }, (_, i) => { const x = ((i + 1) / 28) * max; return <i class={`${valor !== null && x <= valor ? 'on' : ''}${faixa && x >= faixa[0] && x <= faixa[1] + max / 28 ? ' alvo' : ''}`} />; })}</span>;
}
/** O tubo em corte: líquido até a saturação e a braçadeira na temperatura do tubo. */
function Tubo({ l, sat, tubo }: { l: Lado; sat: number | null; tubo: number | null }) {
  const y = (t: number) => `${Math.max(4, Math.min(96, ((t + 30) / 80) * 100))}%`;
  return <span class={`md-tubo ${l}`} aria-hidden="true"><b>{sat !== null && <i style={{ height: y(sat) }} />}</b>{tubo !== null && <em style={{ bottom: y(tubo) }} />}</span>;
}

/** Câmara e unidade externa em perspectiva, com os quatro pontos numerados na ordem da tela. O ponto cheio já tem leitura. */
function Isometrica({ tem }: { tem: boolean[] }) {
  const P: [number, number][] = [[196, 148], [158, 62], [300, 158], [270, 74]];
  const bloco = (x: number, y: number, a: number, b: number, h: number) => { const ax = a * 0.87, ay = a * 0.5, bx = b * 0.87, by = b * 0.5; return <><path class="topo" d={`M${x} ${y}l${ax} ${-ay}l${bx} ${by}l${-ax} ${ay}z`} /><path class="esq" d={`M${x} ${y}l${bx} ${by}v${h}l${-bx} ${-by}z`} /><path class="dir" d={`M${x + bx} ${y + by}l${ax} ${-ay}v${h}l${-ax} ${ay}z`} /></>; };
  return <svg class="md-iso" viewBox="0 0 360 200" aria-hidden="true">{bloco(14, 76, 84, 92, 74)}<path class="porta" d="M33 104l31 18v51l-31 -18z" /><path d="M58 142v10" stroke="currentColor" stroke-width="3" />
    {bloco(236, 92, 64, 62, 58)}<ellipse class="venti" cx="263" cy="137" rx="17" ry="24" transform="rotate(-18 263 137)" /><path class="venti" d="M263 137l-9 -15M263 137l11 9M263 137l-8 15M263 137l8 -17" />
    <path class="tubo baixa" d="M132 92L158 62L196 84V148L236 168" /><path class="tubo alta" d="M150 82L176 52L270 74V86" /><path class="tubo alta" d="M300 158L322 146" />
    {P.map(([x, y], i) => <g class={`pt${tem[i] ? ' tem' : ''}`} transform={`translate(${x} ${y})`}><circle r="13" /><text y="5">{i + 1}</text></g>)}</svg>;
}

export function MedirModos(p: PropsMedir) {
  const { cfg, cfgGuardado, leituras: c, camposBt, pausa, resultado, diagPedido, fluido, topo, setSintoma, abrirResultado, abrirLeituras, abrirGrafico, aoSalvar } = p;
  const m = useMedir(p), e = useEstado(), [x] = useEscolhas(), v = versaoAtual(x), { L } = e, { lados } = m;
  const num = (k: string) => (k === 'pBaixa' ? L.l.pBaixa : k === 'pAlta' ? L.l.pAlta : k === 'tSuccao' ? L.l.tSuccao : L.l.tLiquido) ?? null;
  const caixa = (q: Ponto, rotulo?: string) => <Caixa rotulo={rotulo} nome={OBRIGATORIOS.find((o) => o.k === q.k)!.rotulo} unidade={q.pressao ? m.uni : '°C'} valor={c[q.k] ?? ''} grande={q.pressao} sinal vivo={m.lendo && !!camposBt?.[q.k]} aoMudar={m.mudar(q.k)} aoAbrir={() => m.setLado(q.lado)} aoExplicar={() => m.setExplicar(q.k)} />;
  const sat = (l: LadoMedido, lado: Lado) => <p class="md-sat"><span>{lado === 'baixa' ? 'Evapora a' : 'Condensa a'}</span><b>{textoSat(l)}{l.sat.estado === 'ok' && <small>°C</small>}</b></p>;
  const fim = (l: LadoMedido) => <div class={`md-fim${l.delta !== null && l.estado ? (l.estado === 'normal' ? ' ok' : ' fora') : ''}`}><span>{l.rotulo}</span><b>{l.delta === null ? '–' : fmtN(l.delta)}{l.delta !== null && <small>K</small>}</b>{l.estado && l.delta !== null && <Situacao estado={l.estado} />}{l.duvidosa ? <span class="cm-faixa">duvidosa, fora da conta</span> : l.faixa && l.delta !== null && <span class="cm-faixa">faixa {fmtFaixa(l.faixa)}</span>}</div>;
  const alvo = (l: Lado) => (l === 'baixa' ? L.alvoBaixa : L.alvoAlta), max = (l: Lado) => fundo(e.fluido, l, L.patm), T = { baixa: 'Baixa', alta: 'Alta' } as const;
  const titulo = (l: Lado, txt: ComponentChildren) => <h2><button type="button" onClick={() => m.setLado(l)} aria-label={`${SOBRE_O_LADO[l].titulo}: onde medir e detalhes`}>{txt}</button></h2>;
  const DOIS: Lado[] = ['baixa', 'alta'], de = (l: Lado) => PONTOS.filter((q) => q.lado === l);
  const tem = (q: Ponto) => (c[q.k] ?? '') !== '';

  const corpo = v === 'a1' || v === 'a2'
    ? <div class={`md md-${v}`}>{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, T[l])}{v === 'a1' ? <MeioMostrador lado={l} valor={num(de(l)[0].k)} max={max(l)} faixa={alvo(l)} /> : <Segmentos lado={l} valor={num(de(l)[0].k)} max={max(l)} faixa={alvo(l)} />}{caixa(de(l)[0])}{sat(lados[l], l)}{caixa(de(l)[1], de(l)[1].nome)}{fim(lados[l])}</section>)}</div>
    : v === 'c1' ? <div class="md md-c1" role="group" aria-label="Quadro de pontos"><p class="md-cab" aria-hidden="true"><span>Ponto</span><span>Valor</span></p>{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, SOBRE_O_LADO[l].titulo)}{de(l).map((q) => <div class="md-lin" key={q.k}><span class="md-tag"><b>{q.tag}</b>{q.nome}</span>{caixa(q)}</div>)}{sat(lados[l], l)}{fim(lados[l])}</section>)}</div>
      : v === 'c2' ? <div class="md md-c2">{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, <>{l === 'baixa' ? 'Linha de sucção' : 'Linha de líquido'}<small>{T[l]}</small></>)}<div class="md-linha">{de(l).map((q) => <div class={`md-pto${tem(q) ? ' tem' : ''}`} key={q.k}><i aria-hidden="true" /><span class="md-tag">{q.nome}<small>{q.onde}</small></span>{caixa(q)}{q.pressao && sat(lados[l], l)}</div>)}</div>{fim(lados[l])}</section>)}</div>
        : v === 'd' ? <div class="md md-d"><p class="md-prog"><b>{4 - m.faltam} de 4</b> leituras prontas<span aria-hidden="true">{PONTOS.map((q) => <i class={tem(q) ? 'on' : ''} key={q.k} />)}</span></p>{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}><Tubo l={l} sat={lados[l].sat.estado === 'ok' ? lados[l].sat.t ?? null : null} tubo={num(de(l)[1].k)} /><div>{titulo(l, SOBRE_O_LADO[l].titulo)}{de(l).map((q) => <div class="md-passo" key={q.k}><span class={`md-n${tem(q) ? ' on' : ''}`} aria-hidden="true">{q.n}</span><span class="md-tag">{q.nome}<small>{q.onde}</small></span>{caixa(q)}</div>)}{sat(lados[l], l)}{fim(lados[l])}</div></section>)}</div>
          : v === 'i1' || v === 'i2' ? <div class={`md md-i md-${v}`}>{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, SOBRE_O_LADO[l].titulo)}{de(l).map((q) => <div class="md-leit" key={q.k}><span class="md-tag">{q.nome}<small>{q.onde}</small></span>{caixa(q)}{q.pressao && sat(lados[l], l)}{q.pressao && <span class="md-nivel" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, ((num(q.k) ?? 0) / max(l)) * 100))}%` }} /></span>}</div>)}{fim(lados[l])}</section>)}</div>
            : v === 'h' ? <div class="md md-h"><Isometrica tem={PONTOS.map(tem)} />{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, SOBRE_O_LADO[l].titulo)}{de(l).map((q) => <div class="md-etq" key={q.k}><span class="md-tag"><span class="md-num" aria-hidden="true">{q.n}</span>{q.nome}</span>{caixa(q)}</div>)}{sat(lados[l], l)}{fim(lados[l])}</section>)}</div>
          : <div class="md md-e">{DOIS.map((l) => <section class={`md-lado ${l}`} key={l}>{titulo(l, SOBRE_O_LADO[l].titulo)}{de(l).map((q) => <div class="md-cel" key={q.k}><span class="md-tag">{q.nome}</span>{caixa(q)}{q.pressao && <span class="md-reg" aria-hidden="true">{alvo(l) && <b style={{ left: `${Math.min(98, (alvo(l)![0] / max(l)) * 100)}%`, width: `${Math.max(2, ((alvo(l)![1] - alvo(l)![0]) / max(l)) * 100)}%` }} />}<i style={{ width: `${Math.max(0, Math.min(100, ((num(q.k) ?? 0) / max(l)) * 100))}%` }} /></span>}</div>)}{sat(lados[l], l)}{fim(lados[l])}</section>)}</div>;

  const acao = (() => {
    if (resultado) { const { cima, texto } = conclusao(m.modo, resultado, diagPedido); return <button type="button" class="cm-acao" onClick={abrirResultado}><span><small>{cima}</small>{texto}</span><Icone nome="direita" tamanho={24} /></button>; }
    const falta = m.faltam < 4 && v !== 'd' && <p class="nota" role="status">{m.faltam === 1 ? 'Falta 1' : `Faltam ${m.faltam}`} de 4 leituras para o resultado.</p>;
    if (m.lendo || m.semSinal) return falta;
    return <>{falta}{m.comBluetooth ? <><button type="button" class="cm-acao centro" disabled={m.ocupado} onClick={() => void conectarManifold()}>{m.ocupado ? <><span class="girando" aria-hidden="true" />{m.bt.estado === 'procurando' ? 'Procurando o manifold…' : 'Conectando ao manifold…'}</> : 'Conectar o manifold'}</button>{m.bt.estado === 'erro' && m.bt.erro && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{m.bt.erro}</p>}<button type="button" class="cm-sec larga" onClick={() => m.setEscolherFoto(true)}>Ler por foto</button></> : <button type="button" class="cm-acao centro" onClick={() => m.setEscolherFoto(true)}>Ler por foto</button>}</>;
  })();
  return (
    <>
      {topo}{pausa !== null && <AvisoPausa desde={pausa} />}
      {m.bt.estado === 'lendo' && m.bt.leitura && <AvisoFluido cfg={cfgGuardado} gas={m.bt.leitura.fluido} acoes={fluido} contaUnica />}
      {m.semSinal && <AvisoSemSinal nome="manifold" ultima={m.ultima} reconectando={m.bt.reconectando} />}
      {corpo}{acao}
      {(m.lendo || resultado) && <div class="cm-dupla">{m.lendo && <button type="button" class="cm-sec" aria-pressed={pausa !== null} onClick={alternarPausa}><Icone nome={pausa === null ? 'pausa' : 'tocar'} />{pausa === null ? 'Pausar' : 'Retomar'}</button>}<button type="button" class="cm-sec" onClick={aoSalvar}><Icone nome="salvar" />Salvar</button></div>}
      <Lista>
        {(m.lendo || m.g) && <Linha icone="grafico" titulo="Gráfico" valor="15 min" aoTocar={abrirGrafico} />}
        <Linha icone="faixas" titulo="Mais leituras" sub={m.extras === 0 ? 'Ar, corrente e descarga deixam o resultado mais seguro' : undefined} valor={`${m.extras} de ${EXTRAS.length}`} aoTocar={abrirLeituras} />
        {m.modo !== 'instrumentacao' && <Linha icone="balao" titulo="Relato do cliente" valor={m.relato?.curto ?? 'Nenhum'} aoTocar={() => m.setRelatoAberto(m.relato ? 'causas' : 'lista')} />}
        <Linha icone="ajuda" titulo="Protocolo em 8 passos" aoTocar={() => m.setProtocolo(true)} />
        {(m.lendo || m.semSinal || resultado) && <Linha icone="camera" titulo="Ler por foto" aoTocar={() => m.setEscolherFoto(true)} />}
      </Lista>
      {m.relato && <div class="cm-dupla"><button type="button" class="cm-sec" onClick={() => m.setRelatoAberto('lista')}>Trocar o relato</button><button type="button" class="cm-sec" onClick={() => setSintoma(undefined)}>Tirar o relato</button></div>}
      {m.folhas}
    </>
  );
}
