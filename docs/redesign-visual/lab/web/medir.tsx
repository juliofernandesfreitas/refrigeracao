/** Testes de desempenho: escolher, executar, interromper, continuar, comparar e exportar, tudo no celular. */
import { render, type VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { muda, useEstado } from '../../prototipo/src/base';
import { lerEscolhas, type Identidade } from '../../prototipo/src/quatro';
import { INDS, TIPOS, Comparar, ondePerde, acimaDaReferencia, curto, nomeDe, titulo, usavel } from './comparar';
import { Execucao, REAIS, TESTES, VERSOES, type Conjunto, avaliarEvidencia, carregar, feitosDe, planejar, restante, total, type Feito, type Plano, type ResultadoEvidencia, type Situacao, type TipoEnsaio } from './ensaio';
import { FONTES } from './fontes';
import { ETIQ } from './metricas';
import { Escolha, K, Pagina, grava, le, type Guardado } from './pecas';
import { ensaio as nat, msg, relatorio, type Info } from './ponte';
import { fmtV, novo } from './relatorio';

let viva: Execucao | null = null;
/** Voltar do Android durante um teste pausa o teste em vez de sair da tela. */
export const pararEnsaio = () => { if (!viva) return false; viva.parar('Você pediu para parar', true); return true; };
const KEV = 'lab.evidencia.v2', PARTE_S = 600;
type Ev = ResultadoEvidencia & { webview: string };
const tempo = (s: number) => (s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const VER = { corresponde: 'A apresentação corresponde ao conteúdo da página', nao: 'A apresentação não corresponde ao conteúdo da página', inconclusivo: 'Conferência inconclusiva' };

/* ---------- Exportação ---------- */
const csvCampo = (v: unknown) => { const s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csvTrechos(p: Plano, f: Feito[], ev: string | null): string {
  const cab = ['ensaio', 'sessao', 'trecho', 'versao', 'tema', 'repeticao', 'nivel', 'tipo', 'duracao_s', 'valido', 'motivo', 'avisos', 'incerteza_relogio_ms', ...INDS.map((i) => `${titulo(i.nome, ev)} (${i.un}) [${ETIQ[i.et][0]}]`)];
  return [cab, ...f.map((x) => [p.id, x.sessao, x.chave, x.cena, x.luz, x.rep, x.nivel, x.tipo, Math.round(x.durUs / 1000) / 1000, x.valido ? 'sim' : 'não', x.motivo, x.avisos.join(', '), x.incertezaMs, ...INDS.map((i) => i.de(x.resumo))])].map((l) => l.map(csvCampo).join(';')).join('\r\n');
}
export function textoEnsaio(p: Plano, f: Feito[], ev: Ev | null, info: Info | null): string {
  const a = info ?? p.aparelho ?? {}, l = [`Refrigeração Lab: teste ${TESTES[p.tipo].nome}`, `Data: ${p.criado}`, `Aparelho: ${a.fabricante ?? '?'} ${a.modelo ?? '?'}, Android ${a.android ?? '?'}, WebView ${a.webview ?? '?'}`, `Lab: ${p.labVersao}. Brilho fixo em ${Math.round(p.brilho * 100)}%. Letra ${Math.round(p.letra * 100)}%.${p.identidade ? ` Identidade ${p.identidade === 'uni' ? 'unificada' : 'de cada modo'}, animação econômica.` : ''}`, `Trechos: ${feitosDe(p, f)} de ${total(p)}; ${f.filter((x) => !x.valido).length} refeitos ou falhos; ${f.filter((x) => x.avisos.includes('aquecido')).length} aquecidos; ${new Set(f.map((x) => x.sessao)).size} sessões.`, ''];
  if (p.tipo === 'evidencia') { const e = avaliarEvidencia(f, p); l.push(`${VER[e.j.veredito]}.`, ...e.j.motivos.map((m) => `- ${m}`), '', 'Ritmo pedido; mudanças da página; quadros da janela; quadros apresentados, por segundo', ...e.j.passos.map((x) => `- ${x.ritmo}; ${fmtV(x.atualizacoes)}; ${fmtV(x.janela)}; ${fmtV(x.apresentados)}`), '', `Códigos lidos na janela: ${e.j.codigos.validos} de ${e.j.codigos.lidos}; fora de ordem ${e.j.codigos.foraDeOrdem}; o mais rápido chegou à janela em até ${e.j.codigos.atrasoMaxMs == null ? '?' : fmtV(e.j.codigos.atrasoMaxMs)} ms`, '', 'Cobertura dos medidores (perceber não prova cobertura completa)', ...e.cargas.map((c) => `- ${c.texto}`)); return l.join('\n'); }
  l.push(ev ? `Evidência: ${VER[ev.j.veredito]}, conferida em ${ev.quando}.` : 'Evidência ainda não conferida: "Janela na tela" diz que a janela foi mostrada, não que o conteúdo da página mudou.', f.some((x) => x.resumo.apresentado?.perdidosRegra1 !== undefined) ? 'Quadros perdidos: contagem 2, que desconta só pausa provada. A contagem antiga vai junto.' : 'Quadros perdidos: contagem antiga, em que o descanso de uma animação pode aparecer como perda.', 'Cadência JavaScript, renderização da janela e apresentação são medidas diferentes.', ...(f.some((x) => /^[to]-/.test(x.cena)) ? ['Telas com t- e o- são o aplicativo real, com leitura, contas e gravação ligadas. As de estudo só desenham: não compare as duas famílias entre si.'] : []), 'Três repetições são avaliação preliminar da variação. Nada aqui aponta versão superior.', '');
  const ch = new Map<string, Feito[]>(); for (const x of f.filter(usavel)) { const k = `${nomeDe(x.cena)}, ${x.luz}, ${TIPOS[x.tipo] ?? x.tipo}, nível ${x.nivel}`; ch.set(k, [...(ch.get(k) ?? []), x]); }
  for (const [k, v] of ch) { l.push(k); for (const i of INDS) { if (i.so && i.so !== v[0].tipo) continue; const o = v.map((x) => i.de(x.resumo)).filter((x): x is number => x != null); if (o.length) l.push(`- ${titulo(i.nome, ev?.j.veredito ?? null)}${i.soInfo ? ' (não compare)' : ''}: ${o.length > 5 ? `${fmtV(Math.min(...o))} a ${fmtV(Math.max(...o))}` : o.map(fmtV).join('; ')} ${i.un}`); } l.push(''); }
  if (p.tipo === 'consumo') { const ref = f.filter((x) => x.cena === 'ev:referencia' && usavel(x)); l.push('Consumo acima da tela de referência (estimado)'); for (const c of new Set(f.map((x) => x.cena))) if (c !== 'ev:referencia') { const d = acimaDaReferencia(f.filter((x) => x.cena === c && usavel(x)), ref); l.push(`- ${nomeDe(c)}: ${d ? d.valores.map(fmtV).join('; ') + ' W' : 'sem leitura'}`); } l.push(''); }
  const on = ondePerde(f.filter(usavel)); if (on.length) l.push('Onde se perde quadro, por gesto (soma das repetições; perdidos, incertos, pior intervalo)', ...on.slice(0, 40).map((x) => `- ${nomeDe(x.cena)}, ${x.nome}: ${x.perdidos}; ${x.incertos}; ${fmtV(x.pior)} ms em ${x.vezes} vezes`), '');
  const falha = f.filter((x) => !x.valido); if (falha.length) l.push('Trechos que não valeram', ...falha.map((x) => `- ${x.chave}, ${nomeDe(x.cena)}, ${TIPOS[x.tipo] ?? x.tipo}: ${x.motivo}`));
  return l.join('\n');
}
async function exportar(p: Plano, f: Feito[], ev: Ev | null, info: Info | null) {
  const nome = `lab-${p.id}`, sal = (ext: string, mime: string, texto: string) => relatorio.salvar({ nome: `${nome}${ext}`, mime, texto });
  const j = { ...novo('ensaio', info, { plano: p, trechos: f, evidencia: p.tipo === 'evidencia' ? avaliarEvidencia(f, p) : ev, dicionario: FONTES, etiquetas: Object.fromEntries(Object.entries(ETIQ).map(([k, v]) => [k, v[1]])) }) };
  const a = [await sal('.txt', 'text/plain', textoEnsaio(p, f, ev, info)), await sal('.csv', 'text/csv', '\ufeff' + csvTrechos(p, f, ev?.j.veredito ?? null)), await sal('.json', 'application/json', JSON.stringify(j)), await nat.exportarBruto({ ensaio: p.id, nome: `${nome}-amostras` })];
  grava(K.arquivos, [{ tipo: p.tipo, quando: new Date().toISOString(), arquivos: a }, ...le<Guardado[]>(K.arquivos, [])].slice(0, 20)); return a;
}

/** Refaz a conta da última conferência a partir do que está guardado, para uma correção do Lab valer sem repetir o teste. */
export function reavalia(l: { plano: Plano; feitos: Feito[] }[]) {
  const u = l.filter((x) => x.plano.tipo === 'evidencia' && feitosDe(x.plano, x.feitos) === total(x.plano)).sort((a, b) => b.plano.criado.localeCompare(a.plano.criado))[0];
  if (u) grava(KEV, { ...avaliarEvidencia(u.feitos, u.plano), webview: String(u.plano.aparelho?.webview ?? '') });
}
const divide = (p: Plano) => p.blocos.length > 2;

/* ---------- Tela ---------- */
type Aberto = { plano: Plano; feitos: Feito[] };
export function Medir({ voltar, info, lerInfo, letra }: { voltar: () => void; info: Info | null; lerInfo: () => Promise<Info | null>; letra: number }) {
  useEstado(); const [lista, setLista] = useState<Aberto[] | null>(null), [ab, setAb] = useState<Aberto | null>(null), [novoT, setNovo] = useState<TipoEnsaio | null>(null), [cena, setCena] = useState<VNode | null>(null), [sit, setSit] = useState<Situacao | null>(null), [erro, setErro] = useState(''), [luz, setLuz] = useState<'claro' | 'escuro'>('claro'), [bri, setBri] = useState(0.5), [vs, setVs] = useState<string[]>(['d']), [ocupado, setO] = useState(''), [apaga, setApaga] = useState(false), [ident, setIdent] = useState<Identidade>(() => lerEscolhas().ident), [conj, setConj] = useState<Conjunto>('tudo'), [partes, setPartes] = useState<'tudo' | 'partes'>('tudo'), palco = useRef<HTMLDivElement>(null);
  const ev = le<Ev | null>(KEV, null), evVale = ev && ev.webview === String(info?.webview ?? '') ? ev : null;
  const recarrega = async () => { try { const { ensaios } = await nat.listar(), l: Aberto[] = []; for (const id of ensaios) { const x = await carregar(id); if (x) l.push(x); } reavalia(l); setLista(l.sort((a, b) => b.plano.criado.localeCompare(a.plano.criado))); } catch (x) { setErro(msg(x)); setLista([]); } };
  useEffect(() => { recarrega(); return () => { viva?.parar('Você saiu da página de testes', true); }; }, []);
  const Partes = () => <Escolha nome="Fazer" ops={[['tudo', 'Tudo de uma vez'], ['partes', 'Parar daqui a 10 min']]} v={partes} muda={setPartes} />;
  const rodar = async (x: Aberto) => {
    setErro(''); setAb(x); const ex = new Execucao(x.plano, x.feitos, { mostrar: setCena, situacao: setSit, palco: () => palco.current }); viva = ex; await ex.rodar(partes === 'partes' && divide(x.plano) ? PARTE_S : null); viva = null; setCena(null); setAb({ ...x });
    recarrega();
  };
  const comecar = async (t: TipoEnsaio) => { const i = await lerInfo(), p = planejar(t, { luz, brilho: bri, letra, versoes: vs, identidade: ident, conjunto: conj }, Math.floor(Math.random() * 2 ** 31), i); setNovo(null); try { await nat.gravar({ ensaio: p.id, nome: 'plano', texto: JSON.stringify(p) }); } catch (x) { setErro(msg(x)); return; } rodar({ plano: p, feitos: [] }); };
  if (cena) return <div class="lab-cena"><div class="lab-palco" ref={palco}>{cena}</div></div>;
  if (sit && ab && (sit.fase === 'esfriando' || sit.fase === 'medindo')) return <div class="lab-cena ts-esf" data-luz="escuro"><h1>{TESTES[ab.plano.tipo].nome}</h1><p>{sit.texto || 'Preparando a próxima tela'}</p><div class="ts-bar"><b style={{ width: `${(100 * sit.feito) / Math.max(1, sit.total)}%` }} /></div><p>{sit.feito} de {sit.total} trechos. Faltam cerca de {tempo(sit.restanteS)}{sit.fase === 'esfriando' ? ', mais as pausas para esfriar' : ''}.</p>{sit.folga != null && <p class="ts-t">Folga térmica {fmtV(sit.folga)}{sit.temp != null ? `, bateria a ${fmtV(sit.temp)} °C` : ''}</p>}<button onClick={() => viva?.parar('Você pediu para parar', true)}>Interromper</button><p class="ts-t">Durante a medição, toque na tela para interromper. O que já foi medido fica guardado.</p></div>;

  if (ab) {
    const { plano: p, feitos: f } = ab, n = feitosDe(p, f), tt = total(p), falta = n < tt, sair = () => { setAb(null); setSit(null); setApaga(false); setErro(''); };
    const manda = async (enviar: boolean) => { setO('Preparando os arquivos'); setErro(''); try { const a = await exportar(p, f, evVale, info); if (enviar) await relatorio.compartilhar({ uris: a.map((x) => x.uri) }); setErro(`Salvo em Downloads › Refrigeração Lab, ${a.length} arquivos`); } catch (x) { setErro(msg(x)); } setO(''); };
    const res = p.tipo === 'evidencia' && f.some((x) => x.passo) ? avaliarEvidencia(f, p) : null;
    return <Pagina titulo={TESTES[p.tipo].nome} voltar={sair}>
      <p class="lab-nota">{new Date(p.criado).toLocaleString('pt-BR')}. {n} de {tt} trechos.</p>
      {sit?.fase === 'pausado' && <p role="status" class="ts-aviso">{sit.texto === 'Parte concluída' ? sit.texto : `Pausado: ${sit.texto}`}. O que já foi medido está guardado.</p>}{sit?.fase === 'erro' && <p role="status" class="lab-erro">O teste parou por um erro: {sit.texto}. O que já foi medido está guardado.</p>}
      {falta && divide(p) && <Partes />}{falta && <div class="lab-exp"><button class="lab-forte" onClick={() => rodar(ab)}>Continuar, faltam cerca de {tempo(restante(p, f))}</button></div>}
      {f.length > 0 && <div class="lab-exp"><button class={falta ? '' : 'lab-forte'} disabled={!!ocupado} onClick={() => manda(true)}>{ocupado || 'Salvar e enviar'}</button><button disabled={!!ocupado} onClick={() => manda(false)}>Só salvar</button></div>}{erro && <p role="status" class="lab-nota">{erro}</p>}
      {res && <section><h2>{VER[res.j.veredito]}</h2>{res.j.motivos.map((m) => <p>{m}</p>)}<div class="cp-tab cp-tab4"><table><caption>Por segundo: o ritmo pedido, quantas vezes a página mudou, quantos quadros a janela desenhou e quantos chegaram à tela</caption><thead><tr><th>Ritmo</th><th>Página</th><th>Janela</th><th>Tela</th></tr></thead><tbody>{res.j.passos.map((x) => <tr><th>{x.ritmo || 'Parado'}</th><td>{fmtV(Math.round(x.atualizacoes))}</td><td>{fmtV(Math.round(x.janela))}</td><td>{fmtV(Math.round(x.apresentados))}</td></tr>)}</tbody></table></div><p class="lab-nota">Códigos lidos na imagem da janela: {res.j.codigos.validos} de {res.j.codigos.lidos}, {res.j.codigos.foraDeOrdem} fora de ordem.</p>
        <h2>O que cada medidor percebeu</h2><ul class="lab-lin">{res.cargas.map((c) => <li class={c.percebeu ? 'feito' : ''}><strong>{c.percebeu == null ? 'Sem leitura' : c.percebeu ? 'Percebeu' : 'Não percebeu'}</strong><span>{c.texto}</span></li>)}</ul><p class="lab-nota">Perceber uma carga não prova cobertura completa. Por isso CPU, GPU e memória continuam como parcialmente medidas.</p></section>}
      {p.tipo !== 'evidencia' && f.length > 0 && <><h2>Comparar</h2><Comparar feitos={f} plano={p} evidencia={evVale?.j.veredito ?? null} /></>}
      <div class="lab-exp">{apaga ? <><button class="ts-ap" onClick={async () => { await nat.apagar({ ensaio: p.id }).catch((x) => setErro(msg(x))); sair(); recarrega(); }}>Apagar este teste do Lab</button><button onClick={() => setApaga(false)}>Manter</button></> : <button onClick={() => setApaga(true)}>Apagar</button>}</div>{apaga && <p class="lab-nota">As amostras saem do Lab. O que você já salvou em Downloads continua lá.</p>}
    </Pagina>;
  }
  if (novoT) {
    const t = TESTES[novoT], esc = novoT === 'duracao' || novoT === 'consumo', um = novoT === 'duracao';
    return <Pagina titulo={t.nome} voltar={() => setNovo(null)}><p>{t.para}. Leva {t.dura}, conforme as pausas para esfriar.</p>
      {novoT !== 'completo' && novoT !== 'evidencia' && <Escolha nome="Tema" ops={[['claro', 'Claro'], ['escuro', 'Escuro']]} v={luz} muda={setLuz} />}<Escolha nome="Brilho fixo, só no Lab" ops={[[0.3, '30%'], [0.5, '50%'], [1, '100%']]} v={bri} muda={setBri} />
      {novoT === 'aplicativo' && <><Escolha nome="Telas" ops={[['tudo', 'Temas e modos'], ['temas', 'Só os 11 temas'], ['modos', 'Só os modos']]} v={conj} muda={setConj} /><p class="lab-nota">Só Manifold, Circuito, Telemetria, Cabine e os modos obedecem ao tema claro ou escuro. Os outros têm aparência fixa.</p></>}
      {(novoT === 'finalistas' || (novoT === 'aplicativo' && conj !== 'temas')) && <Escolha nome="Identidade" ops={[['uni', 'Unificada'], ['propria', 'De cada modo']]} v={ident} muda={setIdent} />}
      {esc && ([['Telas de estudo', VERSOES], ['Aplicativo real', REAIS]] as const).map(([g, l]) => <div class="lab-esc" role="group" aria-label={g}><span>{g}, {um ? 'uma' : 'até 4 no total'}</span><div>{l.map((id) => <button aria-pressed={vs.includes(id)} aria-label={nomeDe(id)} onClick={() => setVs(um ? [id] : vs.includes(id) ? (vs.length > 1 ? vs.filter((x) => x !== id) : vs) : vs.length < 4 ? [...vs, id] : vs)}>{curto(id)}</button>)}</div></div>)}
      {novoT !== 'evidencia' && novoT !== 'duracao' && <Partes />}
      <h2>Antes de começar</h2><ul class="ts-ck"><li>Tire o celular do carregador.</li><li>Ative o Não perturbe.</li><li>Deixe o celular parado, na vertical e fora do sol.</li></ul>
      <p>O Lab faz os gestos sozinho. Para interromper, toque na tela ou use o Voltar. Dá para continuar depois.</p>{novoT === 'evidencia' && <p class="ts-aviso">Este teste pisca uma faixa pequena em preto e branco, até 120 vezes por segundo.</p>}
      <div class="lab-exp"><button class="lab-forte" onClick={() => comecar(novoT)}>Começar</button></div></Pagina>;
  }
  const abertos = (lista ?? []).filter((x) => feitosDe(x.plano, x.feitos) < total(x.plano)), prontos = (lista ?? []).filter((x) => feitosDe(x.plano, x.feitos) >= total(x.plano)), Item = ({ x }: { x: Aberto }) => <button class="ts-it" onClick={() => { setSit(null); setAb(x); }}><strong>{TESTES[x.plano.tipo].nome}</strong><span>{new Date(x.plano.criado).toLocaleString('pt-BR')}, {feitosDe(x.plano, x.feitos)} de {total(x.plano)} trechos</span></button>;
  return <Pagina titulo="Testes de desempenho" voltar={voltar}>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {abertos.length > 0 && <><h2>Continuar</h2><div class="ts-l">{abertos.map((x) => <Item x={x} />)}</div></>}
    <h2>Novo teste</h2>{!evVale && <p class="ts-aviso">Comece por Conferir a evidência. Sem ele, os quadros apresentados valem para a janela, não para o conteúdo da página.</p>}
    <div class="ts-l">{(Object.keys(TESTES) as TipoEnsaio[]).map((t) => <button class="ts-it" onClick={() => setNovo(t)}><strong>{TESTES[t].nome}<em>{TESTES[t].dura}</em></strong><span>{TESTES[t].para}{t === 'evidencia' && evVale ? `. Último: ${VER[evVale.j.veredito].toLowerCase()}` : ''}</span></button>)}</div>
    {prontos.length > 0 && <><h2>Resultados</h2><div class="ts-l">{prontos.map((x) => <Item x={x} />)}</div></>}
    <p class="lab-nota">Os resultados valem para estas telas de estudo, não para o aplicativo final.</p></Pagina>;
}
/** Porta para os testes automáticos no computador: roda um plano sem a interface. Só existe quando o aparelho é imitado. */
if ((globalThis as { __labFalso?: unknown }).__labFalso) (globalThis as { __labTeste?: unknown }).__labTeste = {
  planejar, Execucao, luz: (luz: 'claro' | 'escuro') => muda({ luz }),
  roda: async (p: Plano) => { const d = document.createElement('div'); d.className = 'lab lab-cena'; document.body.append(d); const f: Feito[] = [], x = new Execucao(p, f, { mostrar: (v) => render(v, d), situacao: () => {}, palco: () => d }); await x.rodar(); d.remove(); return f; },
};
