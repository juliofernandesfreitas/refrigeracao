/** Refrigeração Lab: avaliação das telas no aparelho. Não lê nem altera nada do aplicativo oficial. */
import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { est, faixaLetra, muda, useEstado, zeraTelas, type Cenario } from '../../prototipo/src/base';
import { CAMPO, CENAS, CENA_TESTE, MODOS_NO_APP, TEMAS_REAIS, type Cena } from './cenas';
import { analisar, textoLeitura } from './legibilidade';
import { abrirFuncao, FUNCOES, sobraDoAntigo, aoVivo, janelaDoApp, voltarNoApp } from './oficial';
import { conferir } from './conferidor';
import { ETIQ, evidencias, montar, type Etiqueta, type Item } from './metricas';
import { sondarPagina } from './pagina';
import { aparelho, metricas, msg, nativo, relatorio, type Bruto, type Info } from './ponte';
import { Escolha, Exportar, K, Pagina, Selo, carimbo, grava, le, type Guardado } from './pecas';
import { REAIS, VERSOES } from './ensaio';
import { Medir, pararEnsaio } from './medir';
import { Servidor, pararServidor } from './servidorTela';
import { Monitor, pararMonitor } from './monitorTela';
import { Bateria, pararBateria } from './bateriaTela';
import { Comparacao, guardar } from './historico';
import { ApagarArquivos, ApagarTodos } from './apagar';
import { fmtV, novo, vista, textoAvaliacao, textoDisponibilidade, textoLayout, textoNavegacao, type LinhaLayout, type Nota, type Relatorio } from './relatorio';
import './lab.css';

type Tela = 'inicio' | 'cena' | 'guiada' | 'guiada2' | 'layout' | 'navegacao' | 'painel' | 'medir' | 'relatorios' | 'servidor' | 'monitor' | 'bateria';
const G = globalThis as unknown as { __labPronto?: boolean; __labVoltar?: () => boolean };
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const quadros = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const nomeCena = (id: string) => CENAS.find((c) => c.id === id)?.nome ?? id;
const rot = (c: Cena) => (c.grupo === 'versoes' ? `${c.id.toUpperCase()}, ${c.nome}` : c.nome);
const CENS: [Cenario, string][] = [['desvio', 'Com desvios'], ['faixa', 'Dentro das faixas'], ['sinal', 'Sem sinal']];

function Condicoes({ letra, setLetra, sistema }: { letra: number; setLetra: (n: number) => void; sistema: number }) {
  const e = useEstado();
  return <><Escolha nome="Tema" ops={[['claro', 'Claro'], ['escuro', 'Escuro']]} v={e.luz} muda={(luz) => muda({ luz })} />
    <Escolha nome="Letra" ops={[[0, `Do Android (${Math.round(sistema * 100)}%)`], [1, '100%'], [1.15, '115%'], [1.3, '130%']]} v={letra} muda={setLetra} />
    {letra === 0 && sistema > 1.3 && <p class="lab-nota">O Android pede {Math.round(sistema * 100)}%. As versões foram desenhadas até 130%, então aparecem em 130%.</p>}
    <Escolha nome="Leitura simulada" ops={CENS} v={e.cen} muda={(cen) => muda({ cen, hold: false, verificarC: null, vistosC: [] })} /></>;
}

/* ---------- Avaliar em tela cheia ---------- */
const PROBLEMAS = ['Texto sobreposto', 'Texto cortado', 'Letra pequena', 'Botão difícil de tocar', 'Difícil ao sol', 'Lento ou travando'];
const VAZIA: Nota = { nota: null, problemas: [], texto: '' };
const comNota = (n: Record<string, Nota>, l: readonly string[] = VERSOES) => l.filter((v) => n[v]?.nota != null).length;
/** Nota, problemas e observação de uma tela. Cada toque já fica guardado; tocar de novo na nota não a apaga. */
function Avaliacao({ id, n, poe }: { id: string; n: Nota; poe: (m: Partial<Nota>) => void }) {
  return <><div class="lab-esc lab-notas" role="group" aria-label="Sua nota"><span>Sua nota, de 1 (ruim) a 5 (ótima)</span><div>{[1, 2, 3, 4, 5].map((x) => <button aria-pressed={n.nota === x} onClick={() => poe({ nota: x })}>{x}</button>)}</div></div>
    <div class="lab-esc" role="group" aria-label="Problemas"><span>Problemas que você viu</span><div>{PROBLEMAS.map((p) => <button aria-pressed={n.problemas.includes(p)} onClick={() => poe({ problemas: n.problemas.includes(p) ? n.problemas.filter((x) => x !== p) : [...n.problemas, p] })}>{p}</button>)}</div></div>
    <label class="lab-txt">Observação<textarea key={id} rows={2} value={n.texto} onInput={(ev) => poe({ texto: ev.currentTarget.value })} /></label></>;
}

/** Uma lista de telas em sequência: usar a tela, dar a nota, ir para a próxima. Continua de onde parou. */
function Guiada({ sair, info, lista: VERSOES, titulo }: { sair: () => void; info: Info | null; lista: readonly string[]; titulo: string }) {
  const e = useEstado(), [notas, setN] = useState(() => le<Record<string, Nota>>(K.notas, {})), falta = (n: Record<string, Nota>, de: number) => { for (let k = 0; k < VERSOES.length; k++) { const v = VERSOES[(de + k) % VERSOES.length]; if (n[v]?.nota == null) return v; } return null; };
  const [id, setId] = useState<string | null>(() => falta(notas, 0)), [aberto, setA] = useState(false), feitas = comNota(notas, VERSOES), c = CENAS.find((x) => x.id === id);
  useMemo(() => { if (id) { zeraTelas(); c?.antes?.(); } }, [id]);
  useEffect(() => { aparelho.barras({ fundoEscuro: e.luz === 'escuro' || !!c?.topoEscuro }).catch(() => {}); }, [e.luz, id]);
  useEffect(() => { fechaMenu = aberto ? () => setA(false) : null; return () => { fechaMenu = null; }; }, [aberto]);
  if (!id || !c) return <Pagina titulo={titulo} voltar={sair}><p>As {VERSOES.length} {VERSOES.length === 12 ? 'versões' : 'telas'} têm nota. Toque em uma para rever.</p><div class="lab-vers">{VERSOES.map((v) => <button aria-label={`${nomeCena(v)}, nota ${notas[v]?.nota}`} onClick={() => setId(v)}><b>{notas[v]?.nota}</b><span>{v.length <= 2 ? `${v.toUpperCase()}, ` : ''}{nomeCena(v)}</span></button>)}</div>
    <Exportar tipo="avaliacao" faz={() => { const r = novo('avaliacao', info, notas); return [r, textoAvaliacao(r, notas, nomeCena, [...VERSOES])]; }} /></Pagina>;
  const n = notas[id] ?? VAZIA, i = VERSOES.indexOf(id), poe = (m: Partial<Nota>) => { const x = { ...notas, [id]: { ...n, ...m } }; setN(x); grava(K.notas, x); };
  const segue = () => { setA(false); setId(falta(notas, i + 1)); }, outras = VERSOES.some((v) => v !== id && notas[v]?.nota == null);
  return <div class="lab-cena"><div class="lab-palco"><c.El key={id} ir={() => {}} /></div>
    {!aberto && <button class="lab-dar" onClick={() => setA(true)}>Dar nota<small>{feitas} de {VERSOES.length}</small></button>}
    {aberto && <div class="lab-veu" onClick={() => setA(false)}><section class="lab-menu" role="dialog" aria-label={`Avaliar ${c.nome}`} onClick={(ev) => ev.stopPropagation()}>
      <div class="lab-cab"><h2>{rot(c)}</h2><span class="lab-prog">{feitas} de {VERSOES.length} com nota</span></div>
      <Avaliacao id={id} n={n} poe={poe} /><Escolha nome="Tema" ops={[['claro', 'Claro'], ['escuro', 'Escuro']]} v={e.luz} muda={(luz) => muda({ luz })} />
      <div class="lab-exp"><button class="lab-forte" disabled={n.nota == null} onClick={segue}>{n.nota == null ? 'Escolha uma nota para seguir' : outras ? 'Próxima versão' : 'Terminar'}</button><button onClick={() => setA(false)}>Voltar à tela</button>{n.nota == null && outras && <button onClick={segue}>Pular por enquanto</button>}<button onClick={sair}>Parar aqui</button></div>
    </section></div>}
  </div>;
}
function VerCena({ id, ir, sair, cond, info }: { id: string; ir: (id: string) => void; sair: () => void; cond: ComponentChildren; info: Info | null }) {
  const e = useEstado(), c = CENAS.find((x) => x.id === id)!, [menu, setMenu] = useState(false), [puxa, setPuxa] = useState(true), [notas, setN] = useState(() => le<Record<string, Nota>>(K.notas, {})), [s, setS] = useState('');
  const lista = CENAS.filter((x) => !x.soConferir), i = lista.findIndex((x) => x.id === id), n = notas[id] ?? VAZIA;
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
        <Avaliacao id={id} n={n} poe={poe} />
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
  const [quais, setQ] = useState<'real' | 'quatro' | 'versoes' | 'todas'>('real'), [ori, setOri] = useState<'atual' | 'duas'>('atual'), [andando, setA] = useState<{ c: Cena; i: number; n: number } | null>(null), [res, setR] = useState<LinhaLayout[] | null>(null), [erro, setE] = useState(''), palco = useRef<HTMLDivElement>(null), para = useRef(false);
  useEffect(() => () => { para.current = true; aparelho.orientar({ modo: 'livre' }).catch(() => {}); }, []);
  const roda = async () => {
    const antes = estadoAtual(), cenas = quais === 'real' ? CENAS.filter((c) => c.alvo) : CENAS.filter((c) => !c.alvo && !['real', 'quatro', 'modos', 'minha'].includes(c.id) && (quais === 'todas' || c.grupo === quais)), sis = Math.min(1.3, Number((await lerInfo())?.escalaLetra ?? 1)), letras = [...new Set((quais === 'real' ? [sis] : [sis, 1, 1.15, 1.3]).map((z) => Math.round(z * 100) / 100))], oris = ori === 'duas' ? (['retrato', 'paisagem'] as const) : (['atual'] as const);
    const n = cenas.length * letras.length * 2 * oris.length, out: LinhaLayout[] = []; let i = 0; para.current = false; setE('');
    try {
      await aparelho.telaAcesa({ ligar: true }).catch(() => {});
      for (const o of oris) {
        if (o !== 'atual') { await aparelho.orientar({ modo: o }); await espera(1200); const deitada = innerWidth > innerHeight; if (deitada !== (o === 'paisagem')) { setE(`O Android não girou a tela para ${o}; essa parte não foi conferida.`); continue; } }
        for (const c of cenas) for (const luz of ['claro', 'escuro'] as const) for (const z of letras) {
          if (para.current) throw new Error('Conferência interrompida');
          zeraTelas(); c.antes?.(); muda({ luz, zoom: z }); setA({ c, i: ++i, n }); await quadros(); await espera(/^h$|sup-2/.test(c.id) ? 700 : 420);
          if (c.alvo) { await conferirApp(c, { luz, z }, out, () => palco.current, () => para.current); continue; }
          const raiz = palco.current?.querySelector('.lz'); if (raiz) out.push({ leitura: analisar(raiz), cena: c.id, nome: rot(c), tema: luz, letra: z, orientacao: innerWidth > innerHeight ? 'paisagem' : 'retrato', largura: innerWidth, altura: innerHeight, ...conferir(raiz, CAMPO) });
        }
      }
    } catch (x) { setE(msg(x)); }
    await aparelho.orientar({ modo: 'livre' }).catch(() => {}); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
    muda(antes); setA(null); setR(out);
  };
  if (andando) return <div class="lab-cena"><div class="lab-palco" ref={palco}><andando.c.El key={`${andando.c.id}${andando.i}`} ir={() => {}} /></div><div class="lab-tampa" aria-hidden="true" /><div class="lab-anda" role="status"><b style={{ width: `${(100 * andando.i) / andando.n}%` }} /><button onClick={() => { para.current = true; }}>Conferindo {andando.i} de {andando.n}. Parar</button></div></div>;
  const ruins = res?.filter((x) => x.sobrepostos.length || x.cortados.length) ?? [], alvos = new Set(res?.filter((x) => x.alvos.length).map((x) => x.nome));
  return <Pagina titulo="Conferir layout" voltar={voltar}>
    <p>O Lab abre cada tela, no claro e no escuro, e procura texto sobreposto, texto cortado, letra pequena, contraste fraco e botão pequeno. No aplicativo real, passa por todas as abas, e nos modos por 20 telas de cada versão, com a letra do seu celular; nas telas de estudo, usa quatro tamanhos de letra.</p>
    <Escolha nome="Telas" ops={[['real', 'Aplicativo real'], ['quatro', 'Estudo dos quatro modos'], ['versoes', 'As 12 versões'], ['todas', 'Todos os estudos']]} v={quais} muda={setQ} /><Escolha nome="Posição do celular" ops={[['atual', 'Como está'], ['duas', 'Em pé e deitado']]} v={ori} muda={setOri} />
    <div class="lab-exp"><button class="lab-forte" onClick={roda}>{res ? 'Conferir de novo' : 'Começar'}</button></div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {res && <><h2>{res.length === 0 ? 'Nada conferido' : ruins.length === 0 ? `Nenhum texto sobreposto ou cortado em ${res.length} telas` : `${ruins.length} de ${res.length} telas com problema`}</h2>
      <ul class="lab-lin">{ruins.map((x) => <li><strong>{x.nome}</strong><span>{x.tema}, letra {Math.round(x.letra * 100)}%, {x.orientacao}, {x.largura} × {x.altura}</span>{x.sobrepostos.map((s) => <span>Sobreposto: {s}</span>)}{x.cortados.map((s) => <span>Cortado: {s}</span>)}</li>)}</ul>
      {res.some((x) => x.leitura) && <><h2>Letra, contraste e botões</h2><p class="lab-nota">Contraste pela norma WCAG AA: 4,5 para 1, ou 3 para 1 em letra grande. A conta é feita na tela, sem sol: ao sol, fica mais difícil.</p><ul class="lab-lin">{res.filter((x) => x.leitura).sort((a, b) => b.leitura!.nFracos + b.leitura!.abaixo12 + b.leitura!.colados - a.leitura!.nFracos - a.leitura!.abaixo12 - a.leitura!.colados).slice(0, 40).map((x) => <li><strong>{x.nome}</strong><span>{x.tema}, letra {Math.round(x.letra * 100)}%</span>{textoLeitura(x.leitura!).map((t) => <span>{t}</span>)}</li>)}</ul></>}
      {alvos.size > 0 && <p class="lab-nota">Telas com algum alvo menor que 48 dp, ou 56 dp nas ações de campo: {[...alvos].join('; ')}. A lista completa vai no relatório.</p>}
      <p class="lab-nota">O conferidor não julga beleza nem leitura ao sol: para isso, use Avaliar.</p>
      {res.length > 0 && <Exportar tipo="layout" faz={() => { const r = novo('layout', info, res); return [r, textoLayout(r, res)]; }} />}</>}
  </Pagina>;
}
/** Passa pelas abas do aplicativo real e confere cada uma. Nos modos, confere também a tela isolada do modo. */
async function conferirApp(c: Cena, { luz, z }: { luz: 'claro' | 'escuro'; z: number }, out: LinhaLayout[], palco: () => Element | null, parou: () => boolean) {
  const ini = performance.now(); while (!aoVivo(palco())) { if (parou()) return; if (performance.now() - ini > 15_000) throw new Error(`${c.nome}: o aplicativo não abriu a tempo`); await espera(120); } await espera(500);
  const d = janelaDoApp(palco())!.document, poe = (raiz: Element, aba: string) => { const w = d.defaultView!; out.push({ ...conferir(raiz, CAMPO), leitura: analisar(raiz), cena: c.id, nome: aba ? `${c.nome}, ${aba}` : c.nome, tema: luz, letra: z, orientacao: w.innerWidth > w.innerHeight ? 'paisagem' : 'retrato', largura: w.innerWidth, altura: w.innerHeight }); };
  const isolada = d.querySelector('.modos-tela')?.shadowRoot?.querySelector('.lz'); if (isolada) {
    poe(isolada, '');
    for (const f of FUNCOES) { if (parou()) return; if (!await abrirFuncao(palco()!, f, espera)) throw new Error(`${c.nome}: a função ${f} não abriu`); const resto = sobraDoAntigo(palco()!); poe(d.body, f); if (resto) out[out.length - 1].cortados.push(`Sobrou do tema antigo: ${resto}`); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await espera(120); }
    return;
  }
  const n = d.querySelectorAll('.nav-inferior button,.mf-nav button').length;
  for (let i = 0; i < n; i++) { if (parou()) return; const b = d.querySelectorAll<HTMLElement>('.nav-inferior button,.mf-nav button')[i]; b?.click(); await espera(380); poe(d.body, b?.textContent?.trim() || `aba ${i + 1}`); }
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
  const [res, setR] = useState<Resultado | null>(() => le(K.painel, null)), [fase, setF] = useState<'' | 'quadros' | 'rastro'>(''), [erro, setE] = useState(''), [gr, setG] = useState('tudo'), [so, setSo] = useState(false);
  const poe = (r: Resultado) => { setR(r); grava(K.painel, r); };
  const testar = async () => {
    setE(''); setF('quadros'); muda({ hold: false, cen: 'desvio' }); await aparelho.telaAcesa({ ligar: true }).catch(() => {}); await espera(900);
    const fim = sondarPagina(); let bruto: Record<string, Bruto> = {};
    try { bruto = await metricas.sondar({ segundos: SEG }); } catch (x) { setE(`A parte Android não respondeu: ${msg(x)}`); await espera(nativo ? 0 : 2000); }
    const pag = fim(), info = await lerInfo(); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
    const hz = Number(info?.taxaHz);
    const novoRes: Resultado = ({ quando: new Date().toISOString(), info, bruto: { ...bruto, ...pag, taxa: hz > 0 ? { ok: true, valor: hz, un: 'Hz', n: 1, oferecidas: info?.taxasHz } : { ok: false, motivo: 'Sem leitura da tela' }, rastro: res?.bruto.rastro ?? { ok: false, motivo: 'Ainda não testado: toque em Testar o rastro' } } }); guardar(novoRes.quando, montar(novoRes.bruto)); poe(novoRes); setF('');
  };
  const rastrear = async () => { setE(''); setF('rastro'); let r: Bruto; try { r = await metricas.rastro({ segundos: 5 }); } catch (x) { r = { ok: false, motivo: msg(x) }; } if (res) poe({ ...res, bruto: { ...res.bruto, rastro: r } }); setF(''); };
  if (fase === 'quadros') return <div class="lab-cena"><div class="lab-palco"><CENA_TESTE.El ir={() => {}} /></div><div class="lab-anda" role="status"><b class="lab-tempo" style={{ animationDuration: `${SEG + 1.5}s` }} /><span>Testando as métricas. Não toque na tela.</span></div></div>;
  const itens = res ? montar(res.bruto) : [], grupos = [...new Set(itens.map((i) => i.grupo))], ev = res ? evidencias(res.bruto) : null, faz = (): [Relatorio, string] => { const r = novo('disponibilidade', res!.info, { quando: res!.quando, itens, evidencias: ev, bruto: res!.bruto }); return [r, textoDisponibilidade(r, itens, res!.bruto)]; };
  return <Pagina titulo="Painel de métricas" voltar={voltar}>
    <p>Pergunta ao seu celular, por {SEG} segundos, quais medições ele responde de verdade. Para medir as versões, use Testes de desempenho.</p>
    <div class="lab-exp"><button class="lab-forte" disabled={!!fase} onClick={testar}>{res ? 'Testar de novo' : 'Testar as métricas'}</button>{res && <button disabled={!!fase} onClick={rastrear}>{fase === 'rastro' ? 'Gravando o rastro, até 90 s' : 'Testar o rastro'}</button>}</div>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {ev && res && <>
      <h2>O quadro chega mesmo à tela?</h2><ol class="lab-ev">{ev.linhas.map((x) => <li class={x.porSegundo == null ? 'nao' : ''}><strong>{x.nome}</strong><b>{x.porSegundo == null ? 'sem resposta' : fmtV(Math.round(x.porSegundo * 10) / 10)}</b><span>{x.porSegundo == null ? x.texto : `por segundo, ${x.texto}`}</span></li>)}</ol><p>{ev.conclusao}</p>
      <h2>Resumo</h2><ul class="lab-res">{(Object.keys(ETIQ) as Etiqueta[]).map((k) => <li><b>{itens.filter((i) => i.etiqueta === k).length}</b><Selo e={k} /><span>{ETIQ[k][1]}</span></li>)}</ul>
      <Exportar tipo="disponibilidade" faz={faz} />
      <Comparacao key={res.quando} itens={itens} /><h2>Todas as métricas</h2>
      <Escolha nome={`Assunto, ${itens.length} métricas`} ops={[['tudo', 'Tudo'], ...grupos.map((g): [string, string] => [g, g])]} v={gr} muda={setG} />
      <Escolha nome="Mostrar" ops={[['0', 'Todas'], ['1', 'Só as que responderam']]} v={so ? '1' : '0'} muda={(v) => setSo(v === '1')} />
      {grupos.filter((g) => gr === 'tudo' || g === gr).map((g) => { const l = itens.filter((i) => i.grupo === g && (!so || i.valor != null)); return <section><h2>{g}</h2>{l.length ? <ul class="lab-lin">{l.map((i) => <Linha i={i} />)}</ul> : <p>Nenhuma respondeu.</p>}</section>; })}
      <p class="lab-nota">Testado em {new Date(res.quando).toLocaleString('pt-BR')}. ADB, Perfetto e outras ferramentas são opcionais.</p></>}
  </Pagina>;
}
const Linha = ({ i }: { i: Item }) => <li><div class="lab-cab"><strong>{i.nome}</strong><Selo e={i.etiqueta} /></div>{i.valor != null && <span class="lab-val">{typeof i.valor === 'number' ? <><b>{vista(i.valor, i.un).split(' ')[0]}</b> {vista(i.valor, i.un).split(' ').slice(1).join(' ')}</> : <><b>{String(i.valor)}</b> {i.un}</>}{i.amostras != null && i.amostras > 1 ? `, ${i.amostras} amostras` : ''}</span>}{i.motivo && <span>{i.motivo}</span>}{i.limite && i.valor != null && <span>{i.limite}</span>}<small>{i.origem}</small></li>;

/* ---------- Relatórios guardados ---------- */
function Relatorios({ voltar, info }: { voltar: () => void; info: Info | null }) {
  const [g, setG] = useState(() => le<Guardado[]>(K.arquivos, [])), notas = le<Record<string, Nota>>(K.notas, {}), [s, setS] = useState('');
  return <Pagina titulo="Relatórios" voltar={voltar}><h2>Suas avaliações</h2>{Object.keys(notas).length === 0 ? <p>Nenhuma ainda. No início, toque em Avaliar as 12 versões.</p> : <><ul class="lab-lin">{Object.entries(notas).map(([id, n]) => <li><strong>{nomeCena(id)}</strong><span>{n.nota == null ? 'Sem nota' : `Nota ${n.nota} de 5`}{n.problemas.length ? `. ${n.problemas.join(', ')}` : ''}{n.texto ? `. ${n.texto}` : ''}</span></li>)}</ul><Exportar tipo="avaliacao" faz={() => { const r = novo('avaliacao', info, notas); return [r, textoAvaliacao(r, notas, nomeCena, VERSOES)]; }} /></>}
    <h2>Já salvos</h2>{g.length === 0 ? <p>Os relatórios ficam em Downloads, na pasta Refrigeração Lab, e continuam lá se o Lab for desinstalado.</p> : <ul class="lab-lin">{g.map((x) => <li><strong>{x.arquivos[0].onde}</strong><div class="lab-exp"><button onClick={() => relatorio.compartilhar({ uris: x.arquivos.map((a) => a.uri) }).catch((e) => setS(msg(e)))}>Enviar de novo</button><ApagarArquivos nome="Apagar" confirma="Apagar este relatório" uris={async () => x.arquivos.map((a) => a.uri)} depois={() => setG(le(K.arquivos, []))} /></div></li>)}</ul>}<ApagarTodos depois={() => setG(le(K.arquivos, []))} />{s && <p role="status" class="lab-erro">{s}</p>}</Pagina>;
}

/* ---------- Início ---------- */
function Lab() {
  const e = useEstado(), [tela, setTela] = useState<Tela>('inicio'), [cena, setCena] = useState('a1'), [info, setInfo] = useState<Info | null>(null), [letra, setLetra] = useState(0), [nav, setNav] = useState<Nav>(NAV0), veio = useRef<Tela>('inicio'), telaR = useRef(tela); telaR.current = tela;
  const lerInfo = async () => { try { const i = await aparelho.info(); setInfo(i); return i; } catch { return null; } };
  const sistema = Number(info?.escalaLetra ?? 1);
  useEffect(() => { if (tela !== 'medir') muda({ zoom: letra || Math.min(1.3, Math.max(1, sistema)) }); }, [letra, sistema, tela]);
  useEffect(() => { lerInfo().then((i) => { if (i?.temaEscuro) muda({ luz: 'escuro' }); }); G.__labPronto = true; }, []);
  useEffect(() => { if (tela !== 'cena' && !tela.startsWith('guiada')) aparelho.barras({ fundoEscuro: e.luz === 'escuro' }).catch(() => {}); }, [tela, e.luz]);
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
  useEffect(() => { const f = () => sair(); addEventListener('lab:appsaiu', f); return () => removeEventListener('lab:appsaiu', f); }, []);
  useEffect(() => {
    G.__labVoltar = () => {
      const conta = () => setNav((n) => ({ ...n, voltar: n.voltar + 1 }));
      if (pararEnsaio() || pararServidor() || pararMonitor() || pararBateria()) return true;
      if (fechaMenu) { fechaMenu(); conta(); return true; }
      const mo = document.querySelector<HTMLElement>('.qt .mo-fundo'); if (mo) { mo.click(); conta(); return true; }
      if (document.querySelector('.fo-fundo')) { history.back(); conta(); return true; }
      if (voltarNoApp(document.querySelector('.lab-palco'))) { conta(); return true; }
      if (telaR.current !== 'inicio') { sair(); conta(); return true; }
      return false;
    };
  }, []);
  const abre = (id: string, de: Tela = 'inicio') => { veio.current = de; setCena(id); setTela('cena'); };
  const cond = <Condicoes letra={letra} setLetra={setLetra} sistema={sistema} />, volta = () => setTela('inicio'), feitas = tela === 'inicio' ? comNota(le<Record<string, Nota>>(K.notas, {})) : 0, feitasReais = tela === 'inicio' ? comNota(le<Record<string, Nota>>(K.notas, {}), REAIS) : 0;
  const corpo = tela === 'cena' ? <VerCena id={cena} ir={setCena} sair={sair} cond={cond} info={info} />
    : tela === 'guiada' ? <Guiada key="estudo" sair={volta} info={info} lista={VERSOES} titulo="Avaliação das 12 versões" /> : tela === 'guiada2' ? <Guiada key="real" sair={volta} info={info} lista={REAIS} titulo="Avaliação do aplicativo real" /> : tela === 'layout' ? <Layout voltar={volta} info={info} lerInfo={lerInfo} /> : tela === 'navegacao' ? <Navegacao voltar={volta} info={info} nav={nav} abrir={() => abre('c2', 'navegacao')} />
      : tela === 'painel' ? <Painel voltar={volta} lerInfo={lerInfo} /> : tela === 'servidor' ? <Servidor voltar={volta} info={info} lerInfo={lerInfo} /> : tela === 'monitor' ? <Monitor voltar={volta} info={info} lerInfo={lerInfo} /> : tela === 'bateria' ? <Bateria voltar={volta} info={info} lerInfo={lerInfo} /> : tela === 'relatorios' ? <Relatorios voltar={volta} info={info} />
        : tela === 'medir' ? <Medir voltar={volta} info={info} lerInfo={lerInfo} letra={letra || Math.min(1.3, Math.max(1, sistema))} />
          : <Pagina titulo="Refrigeração Lab"><p class="lab-ab">Aplicativo de teste, separado do oficial. Todas as leituras são de teste.</p>
            <button class="lab-app" onClick={() => abre('real')}><strong>Aplicativo Refrigeração</strong><span>O aplicativo de verdade, com os 11 temas e os quatro modos, usando instrumentos de teste. Troque o tema em Ajustes › Aparência.</span><i aria-hidden="true"><b /><b /><b /><b /></i></button>
            <button class="lab-guia" onClick={() => setTela('guiada2')}><strong>Avaliar os temas e modos do aplicativo</strong><span>{feitasReais === 0 ? 'Uma tela por vez: use e dê a nota' : feitasReais < REAIS.length ? `${feitasReais} de ${REAIS.length} com nota. Continue de onde parou` : `As ${REAIS.length} têm nota. Rever ou enviar`}</span></button>
            <h2>Estudos visuais</h2><button class="lab-guia lab-q4" onClick={() => abre('quatro')}><strong>App com quatro modos, estudo</strong><span>Instrumentação, Supervisório, Atendimento e Engenharia. Identidade, tema e animação ficam no menu de modos.</span></button>
            <button class="lab-guia" onClick={() => setTela('guiada')}><strong>Avaliar as 12 versões</strong><span>{feitas === 0 ? 'Uma por vez: use a tela e dê a nota' : feitas < 12 ? `${feitas} de 12 com nota. Continue de onde parou` : 'As 12 têm nota. Rever ou enviar'}</span></button>
            <h2>Conferir o celular</h2><div class="lab-menuini">
              <button class="lab-1" onClick={() => setTela('medir')}><strong>Testes de desempenho</strong><span>Medir, continuar um teste e comparar versões</span></button><button onClick={() => setTela('painel')}><strong>Painel de métricas</strong><span>O que este celular consegue medir</span></button><button onClick={() => setTela('layout')}><strong>Conferir layout</strong><span>Texto sobreposto, cortado e botão pequeno</span></button>
              <button onClick={() => setTela('servidor')}><strong>Teste do servidor</strong><span>Relógio longe do celular e atualização</span></button><button onClick={() => setTela('monitor')}><strong>Monitor da transmissão</strong><span>Quanto tempo leva para o sinal parar</span></button><button onClick={() => setTela('bateria')}><strong>Teste de bateria</strong><span>15, 30 ou 60 min na mesma tela</span></button><button onClick={() => setTela('navegacao')}><strong>Navegação do Android</strong><span>Voltar, girar, sair, dividir a tela</span></button><button onClick={() => setTela('relatorios')}><strong>Relatórios</strong><span>Avaliações e arquivos salvos</span></button>
              </div>
            <h2>Ver uma tela por vez</h2>{cond}<h3>Aplicativo real</h3><div class="lab-vers lab-reais">{[...TEMAS_REAIS, ...MODOS_NO_APP].map((c) => <button onClick={() => abre(c.id)}><span>{c.nome.replace(', no aplicativo', '')}</span></button>)}</div><h3>Estudos e Montar a minha</h3><div class="lab-vers">{CENAS.filter((c) => !c.soConferir && !c.alvo && c.id !== 'quatro' && c.id !== 'real').map((c) => <button class={c.grupo === 'versoes' ? '' : 'larga'} onClick={() => abre(c.id)}>{c.grupo === 'versoes' && <b>{c.id.toUpperCase()}</b>}<span>{c.nome}</span></button>)}</div>
            <p class="lab-nota">Lab {String(info?.labVersao ?? 'fora do APK')}{info?.labCommit ? `, ${info.labCommit}` : ''}. Página {innerWidth} × {innerHeight} px.</p></Pagina>;
  return <div class={`lab lz${faixaLetra(tela === 'cena' || tela.startsWith('guiada') ? 1 : e.zoom)}`} data-luz={e.luz}>{corpo}</div>;
}
render(<Lab />, document.getElementById('app')!);
