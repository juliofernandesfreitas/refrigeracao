/** Teste longo de bateria: a mesma tela, o mesmo brilho, uma leitura a cada 30 segundos. */
import { useEffect, useState } from 'preact/hooks';
import { muda } from '../../prototipo/src/base';
import { resumir, type LeituraBat, type ResumoBat, type TesteBat } from './bateria';
import { CENAS } from './cenas';
import { Escolha, Exportar, Pagina, grava, le } from './pecas';
import { aparelho, ensaio, metricas, msg, type Info } from './ponte';
import { fmtV, novo, textoBateria } from './relatorio';

const K = 'lab.bateria.v1', REAL = CENAS.find((c) => c.id === 'real')!;
let parar: (() => void) | null = null;
/** Voltar do Android encerra o teste e guarda o que já foi lido. */
export const pararBateria = () => { if (!parar) return false; parar(); return true; };
const um = (v: number | null, un: string, casas = 1) => (v == null ? 'sem leitura' : `${v.toFixed(casas).replace('.', ',')} ${un}`);

function Linha({ nome, un, l, k, div = 1 }: { nome: string; un: string; l: LeituraBat[]; k: 'tempC' | 'nivel' | 'cargaUAh'; div?: number }) {
  const p = l.filter((x) => x[k] != null).map((x) => [x.t, x[k]! / div] as const); if (p.length < 2) return null;
  const t0 = p[0][0], t1 = p.at(-1)![0], v = p.map((x) => x[1]), mn = Math.min(...v), mx = Math.max(...v), f = Math.max(mx - mn, 0.5), d = p.map(([t, y], i) => `${i ? 'L' : 'M'}${((t - t0) / Math.max(1, t1 - t0)) * 320} ${88 - ((y - mn) / f) * 80}`).join('');
  return <section class="cp-s"><h3>{nome}</h3><svg class="cp-cal" viewBox="0 0 320 96" role="img" aria-label={`${nome}: de ${um(v[0], un)} a ${um(v.at(-1)!, un)}`}><path class="cp-base" d="M0 92H320" /><path class="cp-ln" d={d} /></svg><p class="lab-nota">Começou em {um(v[0], un)}, terminou em {um(v.at(-1)!, un)}. Menor {um(mn, un)}, maior {um(mx, un)}.</p></section>;
}
const Resumo = ({ r }: { r: ResumoBat }) => <dl class="lab-dl"><dt>Gasto</dt><dd>{r.mAh == null ? 'O aparelho não deu uma medida que sirva' : `${um(r.mAh, 'mAh', 0)}${r.mWh == null ? '' : `, ${um(r.mWh, 'mWh', 0)}`}, pela ${r.origem === 'carga' ? 'carga da bateria' : 'corrente somada no tempo'}`}</dd><dt>Potência média</dt><dd>{um(r.watts, 'W', 2)}</dd><dt>Autonomia neste ritmo, do nível do fim até acabar</dt><dd>{r.autonomiaH == null ? 'sem conta' : `cerca de ${um(r.autonomiaH, 'horas')}`}</dd><dt>Bateria</dt><dd>{r.nivelIni == null ? 'sem leitura' : `de ${fmtV(Math.round(r.nivelIni))}% a ${fmtV(Math.round(r.nivelFim!))}%`}</dd><dt>Temperatura da bateria</dt><dd>{r.tempIni == null ? 'sem leitura' : `começou em ${um(r.tempIni, '°C')}, chegou a ${um(r.tempMax, '°C')}`}</dd><dt>Estado térmico, o pior</dt><dd>{r.estadoMax == null ? 'sem leitura' : `${r.estadoMax} de 6`}</dd></dl>;

export function Bateria({ voltar, info, lerInfo }: { voltar: () => void; info: Info | null; lerInfo: () => Promise<Info | null> }) {
  const [res, setR] = useState<TesteBat | null>(() => { const x = le<TesteBat | null>(K, null); if (x && !x.fim) { x.fim = true; x.avisos.push('O Lab foi fechado no meio'); grava(K, x); } return x; }), [min, setM] = useState(30), [tela, setT] = useState<'app' | 'parada'>('app'), [and, setA] = useState<TesteBat | null>(null), [erro, setE] = useState('');
  useEffect(() => () => { parar?.(); }, []);
  const roda = async () => {
    setE(''); let a: LeituraBat; try { a = await metricas.bateria(); } catch (x) { setE(`A parte Android não respondeu: ${msg(x)}`); return; }
    if (a.ligado) { setE('Tire o celular do carregador e comece de novo.'); return; }
    const esc = (globalThis as { __labBateria?: number }).__labBateria ?? 1, x: TesteBat = { quando: new Date().toISOString(), minutos: min, tela, brilho: 0.5, leituras: [a], avisos: [], completo: false, fim: false };
    let quer = true, acorda = () => {}; parar = () => { quer = false; acorda(); }; const vis = () => { if (document.hidden && !x.avisos.includes('O Lab saiu da tela')) x.avisos.push('O Lab saiu da tela'); }; document.addEventListener('visibilitychange', vis);
    muda({ hold: false }); await aparelho.telaAcesa({ ligar: true }).catch(() => {}); await ensaio.brilho({ valor: 0.5 }).catch(() => { x.avisos.push('O brilho não pôde ser fixado'); }); setA({ ...x }); grava(K, x);
    while (quer) {
      const falta = min * 60_000 - (x.leituras.at(-1)!.t - a.t); if (falta <= 0) { x.completo = true; break; }
      await new Promise<void>((r) => { acorda = r; setTimeout(r, Math.min(30_000, falta + 200) * esc); });
      try { x.leituras.push(await metricas.bateria()); } catch { x.avisos.push('Uma leitura falhou'); if (x.avisos.length > 20) break; }
      if (x.leituras.at(-1)!.t - a.t >= min * 60_000) x.completo = true; setA({ ...x }); grava(K, x); if (x.completo || x.leituras.at(-1)!.ligado) break;
    }
    parar = null; document.removeEventListener('visibilitychange', vis); await ensaio.brilho({ valor: -1 }).catch(() => {}); await aparelho.telaAcesa({ ligar: false }).catch(() => {}); x.avisos = [...new Set(x.avisos)]; x.fim = true; grava(K, x); setR(x); setA(null); void lerInfo();
  };
  if (and) { const p = and.leituras.at(-1)!, f = Math.max(0, and.minutos - (p.t - and.leituras[0].t) / 60_000); return <div class="lab-cena">{and.tela === 'app' && <div class="lab-palco"><REAL.El ir={() => {}} /></div>}<div class="lab-anda bt-anda" role="status"><span>Faltam cerca de {Math.ceil(f)} min. {p.nivel == null ? '' : `Bateria ${Math.round(p.nivel)}%.`} {p.tempC == null ? '' : um(p.tempC, '°C')}</span><button onClick={() => pararBateria()}>Parar</button></div></div>; }
  const r = res && resumir(res);
  return <Pagina titulo="Teste de bateria" voltar={voltar}>
    <p>Fica na mesma tela, com o brilho em 50%, e mede quanta bateria foi gasta. Precisa estar fora do carregador.</p>
    <Escolha nome="Duração" ops={[[15, '15 min'], [30, '30 min'], [60, '60 min']]} v={min} muda={setM} />
    <Escolha nome="Tela" ops={[['app', 'Aplicativo real'], ['parada', 'Tela vazia, para comparar']]} v={tela} muda={setT} />
    <div class="lab-exp"><button class="lab-forte" onClick={roda}>{res ? 'Testar de novo' : 'Começar'}</button></div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    <p class="lab-nota">O aplicativo abre no tema que você deixou nele. Não mexa no celular durante o teste. Mede o celular inteiro: outros aplicativos, rede e tela entram na conta. Com 15 min, a variação pode ser grande.</p>
    {res && r && <><h2>Último resultado</h2><p class={`sv-v sv-${r.parcial.length ? 'aviso' : 'ok'}`}>{r.parcial.length ? 'Teste parcial' : 'Teste completo'}<small>{new Date(res.quando).toLocaleString('pt-BR')}, {um(r.minutos, 'min', 0)}, {res.tela === 'app' ? 'aplicativo real' : 'tela vazia'}</small></p>
      {r.parcial.map((p) => <p>{p}.</p>)}<Resumo r={r} /><Linha nome="Carga da bateria" un="mAh" l={res.leituras} k="cargaUAh" div={1000} /><Linha nome="Nível" un="%" l={res.leituras} k="nivel" /><Linha nome="Temperatura da bateria" un="°C" l={res.leituras} k="tempC" />
      <Exportar tipo="bateria" faz={() => { const x = novo('bateria', info, { teste: res, resumo: r }); return [x, textoBateria(x, res, r)]; }} /></>}
  </Pagina>;
}
