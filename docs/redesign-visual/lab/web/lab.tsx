/** Refrigeração Lab: avaliação das telas no aparelho. Não lê nem altera nada do aplicativo oficial. */
import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { est, faixaLetra, muda, useEstado, type Cenario } from '../../prototipo/src/base';
import { CENAS, CENA_TESTE, type Cena } from './cenas';
import { conferir } from './conferidor';
import { ETIQ, evidencias, montar, type Etiqueta, type Item } from './metricas';
import { sondarPagina } from './pagina';
import { aparelho, metricas, msg, nativo, relatorio, type Arquivo, type Bruto, type Info } from './ponte';
import { fmtV, novo, textoAvaliacao, textoDisponibilidade, textoLayout, textoNavegacao, type LinhaLayout, type Nota, type Relatorio } from './relatorio';
import './lab.css';

type Tela = 'inicio' | 'cena' | 'layout' | 'navegacao' | 'painel' | 'medir' | 'relatorios';
const G = globalThis as unknown as { __labPronto?: boolean; __labVoltar?: () => boolean };
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const quadros = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const nomeCena = (id: string) => CENAS.find((c) => c.id === id)?.nome ?? id;
const rot = (c: Cena) => (c.grupo === 'versoes' ? `${c.id.toUpperCase()}, ${c.nome}` : c.nome);
const CENS: [Cenario, string][] = [['desvio', 'Com desvios'], ['faixa', 'Dentro das faixas'], ['sinal', 'Sem sinal']];

/* ---------- Guardado no próprio Lab ---------- */
const le = <T,>(k: string, v: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T; } catch { return v; } };
const grava = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vale até fechar */ } };
const K = { notas: 'lab.notas.v1', arquivos: 'lab.arquivos.v1', painel: 'lab.painel.v1' };

/* ---------- Relatórios ---------- */
const carimbo = () => new Date().toLocaleString('sv').replace(/[: ]/g, '-');
async function salvar(tipo: string, r: Relatorio, texto: string): Promise<Arquivo[]> {
  const b = `lab-${tipo}-${carimbo()}`;
  const a = [await relatorio.salvar({ nome: `${b}.json`, mime: 'application/json', texto: JSON.stringify(r, null, 1) }), await relatorio.salvar({ nome: `${b}.txt`, mime: 'text/plain', texto })];
  grava(K.arquivos, [{ tipo, quando: r.quando, arquivos: a }, ...le<Guardado[]>(K.arquivos, [])].slice(0, 20));
  return a;
}
interface Guardado { tipo: string; quando: string; arquivos: Arquivo[] }

/** Salva em Downloads e, se pedido, abre o envio do Android. Todo erro aparece na tela. */
function Exportar({ tipo, faz }: { tipo: string; faz: () => [Relatorio, string] }) {
  const [s, setS] = useState(''), [ocupado, setO] = useState(false);
  const vai = async (enviar: boolean) => {
    setO(true); setS('');
    try { const [r, t] = faz(), a = await salvar(tipo, r, t); setS(`Salvo em ${a[0].onde}`); if (enviar) await relatorio.compartilhar({ uris: a.map((x) => x.uri) }); } catch (e) { setS(msg(e)); }
    setO(false);
  };
  const copia = async () => { const [, t] = faz(); try { await navigator.clipboard.writeText(t); setS('Resumo copiado'); } catch { setS('O Android não deixou copiar. Use Salvar.'); } };
  return <div class="lab-exp"><button class="lab-forte" disabled={ocupado} onClick={() => vai(true)}>Salvar e enviar</button><button disabled={ocupado} onClick={() => vai(false)}>Só salvar</button><button onClick={copia}>Copiar resumo</button>{s && <p role="status">{s}</p>}</div>;
}

/* ---------- Peças ---------- */
const Pagina = ({ titulo, voltar, children }: { titulo: string; voltar?: () => void; children: ComponentChildren }) => (
  <main class="lab-pg"><header>{voltar && <button class="lab-volta" onClick={voltar} aria-label="Voltar"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></button>}<h1>{titulo}</h1></header>{children}</main>
);
const Escolha = <T extends string | number>({ nome, ops, v, muda: m }: { nome: string; ops: [T, string][]; v: T; muda: (v: T) => void }) => <div class="lab-esc" role="group" aria-label={nome}><span>{nome}</span><div>{ops.map(([k, n]) => <button aria-pressed={k === v} onClick={() => m(k)}>{n}</button>)}</div></div>;
const Selo = ({ e }: { e: Etiqueta }) => <span class={`lab-selo e-${e}`}>{ETIQ[e][0]}</span>;

function Condicoes({ letra, setLetra, sistema }: { letra: number; setLetra: (n: number) => void; sistema: number }) {
  const e = useEstado();
  return <><Escolha nome="Tema" ops={[['claro', 'Claro'], ['escuro', 'Escuro']]} v={e.luz} muda={(luz) => muda({ luz })} />
    <Escolha nome="Letra" ops={[[0, `Do Android (${Math.round(sistema * 100)}%)`], [1, '100%'], [1.15, '115%'], [1.3, '130%']]} v={letra} muda={setLetra} />
    {letra === 0 && sistema > 1.3 && <p class="lab-nota">O Android pede {Math.round(sistema * 100)}%. As versões foram desenhadas até 130%, então aparecem em 130%.</p>}
    <Escolha nome="Leitura simulada" ops={CENS} v={e.cen} muda={(cen) => muda({ cen, hold: false, verificarC: null, vistosC: [] })} /></>;
}

/* ---------- Avaliar em tela cheia ---------- */
const PROBLEMAS = ['Texto sobreposto', 'Texto cortado', 'Letra pequena', 'Botão difícil de tocar', 'Difícil ao sol', 'Lento ou travando'];
function VerCena({ id, ir, sair, cond, info }: { id: string; ir: (id: string) => void; sair: () => void; cond: ComponentChildren; info: Info | null }) {
  const e = useEstado(), c = CENAS.find((x) => x.id === id)!, [menu, setMenu] = useState(false), [puxa, setPuxa] = useState(true), [notas, setN] = useState(() => le<Record<string, Nota>>(K.notas, {})), [s, setS] = useState('');
  const lista = CENAS.filter((x) => !x.soConferir), i = lista.findIndex((x) => x.id === id), n = notas[id] ?? { nota: null, problemas: [], texto: '' };
  const poe = (m: Partial<Nota>) => { const x = { ...notas, [id]: { ...n, ...m } }; setN(x); grava(K.notas, x); };
  useMemo(() => c.antes?.(), [id]);
  useEffect(() => { aparelho.barras({ fundoEscuro: e.luz === 'escuro' || !!c.topoEscuro }).catch(() => {}); }, [e.luz, id]);
  useEffect(() => { fechaMenu = menu ? () => setMenu(false) : null; return () => { fechaMenu = null; }; }, [menu]);
  const foto = async () => { setMenu(false); setPuxa(false); await espera(350); try { const a = await relatorio.foto({ nome: `lab-${id}-${e.luz}-${carimbo()}.png` }); setS(`Foto salva em ${a.onde}`); } catch (x) { setS(msg(x)); } setPuxa(true); setMenu(true); };
  return (
    <div class="lab-cena"><div class="lab-palco"><c.El key={id} ir={ir} /></div>
      {puxa && !menu && <button class="lab-puxa" aria-label="Abrir o menu do Lab" onClick={() => setMenu(true)}><i /></button>}
      {menu && <div class="lab-veu" onClick={() => setMenu(false)}><section class="lab-menu" role="dialog" aria-label="Menu do Lab" onClick={(ev) => ev.stopPropagation()}>
        <div class="lab-vai"><button disabled={i <= 0} onClick={() => ir(lista[i - 1].id)} aria-label="Anterior">Anterior</button><strong>{rot(c)}</strong><button disabled={i >= lista.length - 1} onClick={() => ir(lista[i + 1].id)} aria-label="Próxima">Próxima</button></div>
        {c.Ajustes && <details class="lab-aj" open><summary>Peças desta tela</summary><c.Ajustes /></details>}
        {cond}
        <Escolha nome="Sua nota" ops={[1, 2, 3, 4, 5].map((x): [number, string] => [x, String(x)])} v={n.nota ?? 0} muda={(x) => poe({ nota: n.nota === x ? null : x })} />
        <div class="lab-esc" role="group" aria-label="Problemas"><span>Problemas que você viu</span><div>{PROBLEMAS.map((p) => <button aria-pressed={n.problemas.includes(p)} onClick={() => poe({ problemas: n.problemas.includes(p) ? n.problemas.filter((x) => x !== p) : [...n.problemas, p] })}>{p}</button>)}</div></div>
        <label class="lab-txt">Observação<textarea rows={2} value={n.texto} onInput={(ev) => poe({ texto: ev.currentTarget.value })} /></label>
        {s && <p role="status" class="lab-nota">{s}</p>}
        <div class="lab-exp"><button class="lab-forte" onClick={() => setMenu(false)}>Ver em tela cheia</button><button onClick={foto}>Tirar foto</button><button onClick={() => { setMenu(false); setPuxa(false); }}>Esconder a alça</button><button onClick={sair}>Sair da tela</button></div>
        <p class="lab-nota">Página: {innerWidth} × {innerHeight} px. {info?.navegacao ? `Navegação por ${info.navegacao}.` : ''} Com a alça escondida, o Voltar do Android sai da tela.</p>
      </section></div>}
    </div>
  );
}
let fechaMenu: (() => void) | null = null;

/* ---------- Conferir layout ---------- */
function Layout({ voltar, info, lerInfo }: { voltar: () => void; info: Info | null; lerInfo: () => Promise<Info | null> }) {
  const [quais, setQ] = useState<'versoes' | 'todas'>('versoes'), [ori, setOri] = useState<'atual' | 'duas'>('atual'), [andando, setA] = useState<{ c: Cena; i: number; n: number } | null>(null), [res, setR] = useState<LinhaLayout[] | null>(null), [erro, setE] = useState(''), palco = useRef<HTMLDivElement>(null), para = useRef(false);
  useEffect(() => () => { para.current = true; aparelho.orientar({ modo: 'livre' }).catch(() => {}); }, []);
  const roda = async () => {
    const antes = estadoAtual(), cenas = CENAS.filter((c) => c.id !== 'modos' && c.id !== 'minha' && (quais === 'todas' || c.grupo === 'versoes')), sis = Math.min(1.3, Number((await lerInfo())?.escalaLetra ?? 1)), letras = [...new Set([sis, 1, 1.15, 1.3])], oris = ori === 'duas' ? (['retrato', 'paisagem'] as const) : (['atual'] as const);
    const n = cenas.length * letras.length * 2 * oris.length, out: LinhaLayout[] = []; let i = 0; para.current = false; setE('');
    try {
      await aparelho.telaAcesa({ ligar: true }).catch(() => {});
      for (const o of oris) {
        if (o !== 'atual') { await aparelho.orientar({ modo: o }); await espera(1200); const deitada = innerWidth > innerHeight; if (deitada !== (o === 'paisagem')) { setE(`O Android não girou a tela para ${o}; essa parte não foi conferida.`); continue; } }
        for (const c of cenas) for (const luz of ['claro', 'escuro'] as const) for (const z of letras) {
          if (para.current) throw new Error('Conferência interrompida');
          c.antes?.(); muda({ luz, zoom: z }); setA({ c, i: ++i, n }); await quadros(); await espera(c.id === 'h' ? 700 : 260);
          const raiz = palco.current?.querySelector('.lz'); if (raiz) out.push({ cena: c.id, nome: rot(c), tema: luz, letra: z, orientacao: innerWidth > innerHeight ? 'paisagem' : 'retrato', largura: innerWidth, altura: innerHeight, ...conferir(raiz) });
        }
      }
    } catch (x) { setE(msg(x)); }
    await aparelho.orientar({ modo: 'livre' }).catch(() => {}); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
    muda(antes); setA(null); setR(out);
  };
  if (andando) return <div class="lab-cena"><div class="lab-palco" ref={palco}><andando.c.El key={`${andando.c.id}${andando.i}`} ir={() => {}} /></div><div class="lab-anda" role="status"><b style={{ width: `${(100 * andando.i) / andando.n}%` }} /><button onClick={() => { para.current = true; }}>Conferindo {andando.i} de {andando.n}. Parar</button></div></div>;
  const ruins = res?.filter((x) => x.sobrepostos.length || x.cortados.length) ?? [], alvos = new Set(res?.filter((x) => x.alvos.length).map((x) => x.nome));
  return <Pagina titulo="Conferir layout" voltar={voltar}>
    <p>O Lab abre cada tela, nos dois temas e em quatro tamanhos de letra, e procura texto sobreposto, texto cortado e botão pequeno.</p>
    <Escolha nome="Telas" ops={[['versoes', 'As 12 versões'], ['todas', 'Tudo, com modos e prontas']]} v={quais} muda={setQ} /><Escolha nome="Posição do celular" ops={[['atual', 'Como está'], ['duas', 'Em pé e deitado']]} v={ori} muda={setOri} />
    <div class="lab-exp"><button class="lab-forte" onClick={roda}>{res ? 'Conferir de novo' : 'Começar'}</button></div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {res && <><h2>{res.length === 0 ? 'Nada conferido' : ruins.length === 0 ? `Nenhum texto sobreposto ou cortado em ${res.length} telas` : `${ruins.length} de ${res.length} telas com problema`}</h2>
      <ul class="lab-lin">{ruins.map((x) => <li><strong>{x.nome}</strong><span>{x.tema}, letra {Math.round(x.letra * 100)}%, {x.orientacao}, {x.largura} × {x.altura}</span>{x.sobrepostos.map((s) => <span>Sobreposto: {s}</span>)}{x.cortados.map((s) => <span>Cortado: {s}</span>)}</li>)}</ul>
      {alvos.size > 0 && <p class="lab-nota">Telas com algum botão menor que 44 px: {[...alvos].join('; ')}. A lista completa vai no relatório.</p>}
      <p class="lab-nota">O conferidor não julga beleza nem leitura ao sol: para isso, use Avaliar.</p>
      {res.length > 0 && <Exportar tipo="layout" faz={() => { const r = novo('layout', info, res); return [r, textoLayout(r, res)]; }} />}</>}
  </Pagina>;
}
const estadoAtual = () => ({ luz: est.luz, zoom: est.zoom });

/* ---------- Navegação do Android ---------- */
interface Nav { voltar: number; giro: number; saiu: number; dividida: boolean; letra: number; marca: string }
const NAV0: Nav = { voltar: 0, giro: 0, saiu: 0, dividida: false, letra: 0, marca: '' };
function Navegacao({ voltar, info, nav, abrir }: { voltar: () => void; info: Info | null; nav: Nav; abrir: () => void }) {
  const itens = [
    { nome: 'Voltar do Android fechou algo dentro do Lab', ok: nav.voltar > 0, detalhe: nav.voltar ? `${nav.voltar} vezes` : 'abra uma tela, toque num valor e use o Voltar' },
    { nome: 'Girar o celular', ok: nav.giro > 0, detalhe: nav.giro ? `${nav.giro} vezes, sem reiniciar` : 'libere o giro automático e gire' },
    { nome: 'Sair e voltar ao Lab', ok: nav.saiu > 0, detalhe: nav.saiu ? `${nav.saiu} vezes, sem reiniciar` : 'vá para outro app e volte' },
    { nome: 'Tela dividida', ok: nav.dividida, detalhe: nav.dividida ? '' : 'abra o Lab ao lado de outro app' },
    { nome: 'Mudar o tamanho da letra do Android', ok: nav.letra > 0, detalhe: nav.letra ? 'o Lab acompanhou' : 'Configurações, Visor, Tamanho e estilo da fonte' },
  ];
  const mar = (k: string) => { const m = info?.[k] as Record<string, number> | undefined; return m ? `cima ${fmtV(m.cima)}, baixo ${fmtV(m.baixo)}, lados ${fmtV(m.esquerda)} e ${fmtV(m.direita)}` : 'sem leitura'; };
  const css = useMemo(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(d); const c = getComputedStyle(d), r = `cima ${c.paddingTop}, baixo ${c.paddingBottom}, lados ${c.paddingLeft} e ${c.paddingRight}`; d.remove(); return r; }, [info]);
  const faz = (): [Relatorio, string] => { const r = novo('navegacao', info, { itens, areaSeguraNaPagina: css }); return [r, textoNavegacao(r, itens)]; };
  return <Pagina titulo="Navegação do Android" voltar={voltar}><p>Faça cada ação no celular. O Lab marca sozinho o que percebeu.</p><div class="lab-exp"><button class="lab-forte" onClick={abrir}>Abrir uma tela para testar</button></div>
    <ul class="lab-lin">{itens.map((i) => <li class={i.ok ? 'feito' : ''}><strong>{i.ok ? 'Aconteceu' : 'Falta'}: {i.nome}</strong>{i.detalhe && <span>{i.detalhe}</span>}</li>)}</ul>
    <h2>Espaço usado pelo Android</h2><dl class="lab-dl"><dt>Tipo de navegação</dt><dd>{info?.navegacao ?? 'sem leitura'}</dd><dt>Barras do Android (px)</dt><dd>{mar('margensBarras')}</dd><dt>Câmera (px)</dt><dd>{mar('margensCamera')}</dd><dt>Área segura que a página recebeu</dt><dd>{css}</dd></dl><Exportar tipo="navegacao" faz={faz} /></Pagina>;
}

/* ---------- Painel de disponibilidade ---------- */
interface Resultado { quando: string; bruto: Record<string, Bruto>; info: Info | null }
const SEG = 8;
function Painel({ voltar, lerInfo }: { voltar: () => void; lerInfo: () => Promise<Info | null> }) {
  const [res, setR] = useState<Resultado | null>(() => le(K.painel, null)), [fase, setF] = useState<'' | 'quadros' | 'rastro'>(''), [erro, setE] = useState('');
  const poe = (r: Resultado) => { setR(r); grava(K.painel, r); };
  const testar = async () => {
    setE(''); setF('quadros'); muda({ hold: false, cen: 'desvio' }); await aparelho.telaAcesa({ ligar: true }).catch(() => {}); await espera(900);
    const fim = sondarPagina(); let bruto: Record<string, Bruto> = {};
    try { bruto = await metricas.sondar({ segundos: SEG }); } catch (x) { setE(`A parte Android não respondeu: ${msg(x)}`); await espera(nativo ? 0 : 2000); }
    const pag = fim(), info = await lerInfo(); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
    const hz = Number(info?.taxaHz);
    poe({ quando: new Date().toISOString(), info, bruto: { ...bruto, ...pag, taxa: hz > 0 ? { ok: true, valor: hz, un: 'Hz', n: 1, oferecidas: info?.taxasHz } : { ok: false, motivo: 'Sem leitura da tela' }, rastro: res?.bruto.rastro ?? { ok: false, motivo: 'Ainda não testado: toque em Testar o rastro' } } }); setF('');
  };
  const rastrear = async () => { setE(''); setF('rastro'); let r: Bruto; try { r = await metricas.rastro({ segundos: 5 }); } catch (x) { r = { ok: false, motivo: msg(x) }; } if (res) poe({ ...res, bruto: { ...res.bruto, rastro: r } }); setF(''); };
  if (fase === 'quadros') return <div class="lab-cena"><div class="lab-palco"><CENA_TESTE.El ir={() => {}} /></div><div class="lab-anda" role="status"><b class="lab-tempo" style={{ animationDuration: `${SEG + 1.5}s` }} /><span>Testando as métricas. Não toque na tela.</span></div></div>;
  const itens = res ? montar(res.bruto) : [], ev = res ? evidencias(res.bruto) : null, faz = (): [Relatorio, string] => { const r = novo('disponibilidade', res!.info, { quando: res!.quando, itens, evidencias: ev, bruto: res!.bruto }); return [r, textoDisponibilidade(r, itens, res!.bruto)]; };
  return <Pagina titulo="Painel de métricas" voltar={voltar}>
    <p>Pergunta ao seu celular, por {SEG} segundos, quais medições ele responde de verdade. Não mede o desempenho das versões: isso virá na fase 3.</p>
    <div class="lab-exp"><button class="lab-forte" disabled={!!fase} onClick={testar}>{res ? 'Testar de novo' : 'Testar as métricas'}</button>{res && <button disabled={!!fase} onClick={rastrear}>{fase === 'rastro' ? 'Gravando o rastro, até 90 s' : 'Testar o rastro'}</button>}</div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {ev && res && <>
      <h2>O quadro chega mesmo à tela?</h2><ol class="lab-ev">{ev.linhas.map((x) => <li class={x.porSegundo == null ? 'nao' : ''}><strong>{x.nome}</strong><b>{x.porSegundo == null ? 'sem resposta' : fmtV(Math.round(x.porSegundo * 10) / 10)}</b><span>{x.porSegundo == null ? x.texto : `por segundo, ${x.texto}`}</span></li>)}</ol><p>{ev.conclusao}</p>
      <h2>Resumo</h2><ul class="lab-res">{(Object.keys(ETIQ) as Etiqueta[]).map((k) => <li><b>{itens.filter((i) => i.etiqueta === k).length}</b><Selo e={k} /><span>{ETIQ[k][1]}</span></li>)}</ul>
      <Exportar tipo="disponibilidade" faz={faz} />
      {[...new Set(itens.map((i) => i.grupo))].map((g) => <section><h2>{g}</h2><ul class="lab-lin">{itens.filter((i) => i.grupo === g).map((i) => <Linha i={i} />)}</ul></section>)}
      <p class="lab-nota">Testado em {new Date(res.quando).toLocaleString('pt-BR')}. ADB, Perfetto e outras ferramentas são opcionais.</p></>}
  </Pagina>;
}
const Linha = ({ i }: { i: Item }) => <li><div class="lab-cab"><strong>{i.nome}</strong><Selo e={i.etiqueta} /></div>{i.valor != null && <span class="lab-val"><b>{fmtV(i.valor)}</b> {i.un}{i.amostras != null && i.amostras > 1 ? `, ${i.amostras} amostras` : ''}</span>}{i.motivo && <span>{i.motivo}</span>}{i.limite && i.valor != null && <span>{i.limite}</span>}<small>{i.origem}</small></li>;

/* ---------- Relatórios guardados ---------- */
function Relatorios({ voltar, info }: { voltar: () => void; info: Info | null }) {
  const g = le<Guardado[]>(K.arquivos, []), notas = le<Record<string, Nota>>(K.notas, {}), [s, setS] = useState('');
  return <Pagina titulo="Relatórios" voltar={voltar}><h2>Suas avaliações</h2>{Object.keys(notas).length === 0 ? <p>Nenhuma ainda. Em Avaliar, puxe a alça da direita e dê uma nota.</p> : <><ul class="lab-lin">{Object.entries(notas).map(([id, n]) => <li><strong>{nomeCena(id)}</strong><span>{n.nota == null ? 'Sem nota' : `Nota ${n.nota} de 5`}{n.problemas.length ? `. ${n.problemas.join(', ')}` : ''}{n.texto ? `. ${n.texto}` : ''}</span></li>)}</ul><Exportar tipo="avaliacao" faz={() => { const r = novo('avaliacao', info, notas); return [r, textoAvaliacao(r, notas, nomeCena)]; }} /></>}
    <h2>Já salvos</h2>{g.length === 0 ? <p>Os relatórios ficam em Downloads, na pasta Refrigeração Lab, e continuam lá se o Lab for desinstalado.</p> : <ul class="lab-lin">{g.map((x) => <li><strong>{x.arquivos[0].onde}</strong><button onClick={() => relatorio.compartilhar({ uris: x.arquivos.map((a) => a.uri) }).catch((e) => setS(msg(e)))}>Enviar de novo</button></li>)}</ul>}{s && <p role="status" class="lab-erro">{s}</p>}</Pagina>;
}

/* ---------- Início ---------- */
function Lab() {
  const e = useEstado(), [tela, setTela] = useState<Tela>('inicio'), [cena, setCena] = useState('a1'), [info, setInfo] = useState<Info | null>(null), [letra, setLetra] = useState(0), [nav, setNav] = useState<Nav>(NAV0), veio = useRef<Tela>('inicio'), telaR = useRef(tela); telaR.current = tela;
  const lerInfo = async () => { try { const i = await aparelho.info(); setInfo(i); return i; } catch { return null; } };
  const sistema = Number(info?.escalaLetra ?? 1);
  useEffect(() => { muda({ zoom: letra || Math.min(1.3, Math.max(1, sistema)) }); }, [letra, sistema, tela]);
  useEffect(() => { lerInfo().then((i) => { if (i?.temaEscuro) muda({ luz: 'escuro' }); }); G.__labPronto = true; }, []);
  useEffect(() => { if (tela !== 'cena') aparelho.barras({ fundoEscuro: e.luz === 'escuro' }).catch(() => {}); }, [tela, e.luz]);
  // Tudo o que o Android faz com o Lab é percebido aqui; o estado das telas precisa sobreviver.
  useEffect(() => {
    let deitada = innerWidth > innerHeight, z = 0;
    const cfg = () => { lerInfo().then((i) => { if (!i) return; const nz = Number(i.escalaLetra); setNav((n) => ({ ...n, dividida: n.dividida || !!i.telaDividida, letra: n.letra + (z && nz !== z ? 1 : 0) })); z = nz; }); };
    const tam = () => { const d = innerWidth > innerHeight; if (d !== deitada) { deitada = d; setNav((n) => ({ ...n, giro: n.giro + 1 })); } cfg(); };
    const vis = () => { if (document.visibilityState === 'visible') { setNav((n) => ({ ...n, saiu: n.saiu + 1 })); cfg(); } };
    addEventListener('resize', tam); addEventListener('lab:config', cfg); document.addEventListener('visibilitychange', vis); cfg();
    return () => { removeEventListener('resize', tam); removeEventListener('lab:config', cfg); document.removeEventListener('visibilitychange', vis); };
  }, []);
  const sair = () => setTela(telaR.current === 'cena' ? veio.current : 'inicio');
  useEffect(() => {
    G.__labVoltar = () => {
      const conta = () => setNav((n) => ({ ...n, voltar: n.voltar + 1 }));
      if (fechaMenu) { fechaMenu(); conta(); return true; }
      if (document.querySelector('.fo-fundo')) { history.back(); conta(); return true; }
      if (telaR.current !== 'inicio') { sair(); conta(); return true; }
      return false;
    };
  }, []);
  const abre = (id: string, de: Tela = 'inicio') => { veio.current = de; setCena(id); setTela('cena'); };
  const cond = <Condicoes letra={letra} setLetra={setLetra} sistema={sistema} />, volta = () => setTela('inicio');
  const corpo = tela === 'cena' ? <VerCena id={cena} ir={setCena} sair={sair} cond={cond} info={info} />
    : tela === 'layout' ? <Layout voltar={volta} info={info} lerInfo={lerInfo} /> : tela === 'navegacao' ? <Navegacao voltar={volta} info={info} nav={nav} abrir={() => abre('c2', 'navegacao')} />
      : tela === 'painel' ? <Painel voltar={volta} lerInfo={lerInfo} /> : tela === 'relatorios' ? <Relatorios voltar={volta} info={info} />
        : tela === 'medir' ? <Pagina titulo="Testes de desempenho" voltar={volta}><p>Ainda não existem. Eles dependem do resultado do painel de métricas neste celular e da sua autorização para a fase 3.</p><div class="lab-exp"><button class="lab-forte" onClick={() => setTela('painel')}>Abrir o painel</button></div></Pagina>
          : <Pagina titulo="Refrigeração Lab"><p class="lab-ab">Aplicativo de teste, separado do oficial. Todas as leituras são simuladas.</p>
            <h2>Conferir o celular</h2><div class="lab-menuini">
              <button class="lab-1" onClick={() => setTela('painel')}><strong>Painel de métricas</strong><span>O que este celular consegue medir</span></button><button onClick={() => setTela('layout')}><strong>Conferir layout</strong><span>Texto sobreposto, cortado e botão pequeno</span></button>
              <button onClick={() => setTela('navegacao')}><strong>Navegação do Android</strong><span>Voltar, girar, sair, dividir a tela</span></button><button onClick={() => setTela('relatorios')}><strong>Relatórios</strong><span>Avaliações e arquivos salvos</span></button>
              <button class="lab-off" onClick={() => setTela('medir')}><strong>Testes de desempenho</strong><span>Fase 3, ainda não disponível</span></button></div>
            <h2>Avaliar em tela cheia</h2>{cond}<div class="lab-vers">{CENAS.filter((c) => !c.soConferir).map((c) => <button class={c.grupo === 'versoes' ? '' : 'larga'} onClick={() => abre(c.id)}>{c.grupo === 'versoes' && <b>{c.id.toUpperCase()}</b>}<span>{c.nome}</span></button>)}</div>
            <p class="lab-nota">Lab {String(info?.labVersao ?? 'fora do APK')}{info?.labCommit ? `, ${info.labCommit}` : ''}. Página {innerWidth} × {innerHeight} px.</p></Pagina>;
  return <div class={`lab lz${faixaLetra(tela === 'cena' ? 1 : e.zoom)}`} data-luz={e.luz}>{corpo}</div>;
}
render(<Lab />, document.getElementById('app')!);
