/**
 * Teste do servidor, sem tela. Duas partes: o servidor do relógio (Firebase) e os endereços de atualização do aplicativo.
 * Do relógio, mede celular → servidor → celular com duas contas de teste criadas na hora e apagadas no fim. Não toca no par do relógio de verdade.
 * O endereço e a identificação do projeto vêm de CaminhoProprio.java na montagem; quem protege o banco são as regras dele.
 */
import { CHAVE_DO_APP } from '../../../../src/atualizacao/chave';
import { ENDERECO_RELEASES, apkPublicado, escolherMaisNova, lerInfoVersao, type InfoVersao } from '../../../../src/atualizacao/regras';
import { dist, type Dist } from './resultado';

export type Nota = 'ok' | 'aviso' | 'falha' | 'nao';
export interface Linha { nome: string; nota: Nota; texto: string }
export interface Volta { enviadas: number; chegaram: number; perdidas: number; foraDeOrdem: number; repetidas: number; ms: Dist | null }
export interface Parte { linhas: Linha[]; volta?: Volta; comando?: Volta; retomadaMs?: number | null }
export interface ResultadoServidor { quando: string; rede: string; relogio: Parte | null; atualizacao: Parte | null; veredito: Nota; interrompido: boolean }
export interface Config { chave: string; banco: string; enderecos: string[] }
/** Posta na página por montar-web.mjs. */
export const CONFIG: Config = (globalThis as { __LAB_SERVIDOR__?: Config }).__LAB_SERVIDOR__ ?? { chave: '', banco: '', enderecos: [] };

export const veredito = (l: Linha[]): Nota => (l.some((x) => x.nota === 'falha') ? 'falha' : l.some((x) => x.nota !== 'ok') ? 'aviso' : 'ok');
/** `chegou`: número da mensagem e instante, na ordem em que o outro lado recebeu. */
export function contar(enviou: Map<number, number>, chegou: { n: number; t: number }[]): Volta {
  const visto = new Map<number, number>(); let fora = 0, rep = 0, maior = -1;
  for (const { n, t } of chegou) { if (!enviou.has(n)) continue; if (visto.has(n)) { rep++; continue; } visto.set(n, t); if (n < maior) fora++; else maior = n; }
  return { enviadas: enviou.size, chegaram: visto.size, perdidas: enviou.size - visto.size, foraDeOrdem: fora, repetidas: rep, ms: dist([...visto].map(([n, t]) => t - enviou.get(n)!)) };
}
export const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

class Parou extends Error {}
export class TempoEsgotado extends Error { constructor() { super('sem resposta a tempo'); } }
const I = 'https://identitytoolkit.googleapis.com/v1/accounts:', K_LIMPAR = 'lab.servidor.limpar.v1';
interface Conta { uid: string; token: string }
export interface Ganchos { passo: (texto: string, parte: number) => void; parou: () => boolean; escala?: number; mensagens?: number }

async function pede(url: string, o: RequestInit & { tempo?: number } = {}): Promise<Response> {
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.tempo ?? 12_000);
  try { return await fetch(url, { ...o, signal: c.signal, cache: 'no-store' }); } catch { throw c.signal.aborted ? new TempoEsgotado() : new Error('sem conexão com o endereço'); } finally { clearTimeout(t); }
}
const json = (metodo: string, corpo?: unknown): RequestInit => ({ method: metodo, headers: { 'Content-Type': 'application/json' }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) });
const erro = (e: unknown) => (e instanceof Error ? e.message : String(e));
const n0 = (v: number) => String(Math.round(v));

/* ---------- Contas de teste ---------- */
const guarda = (l: Conta[]) => { try { if (l.length) localStorage.setItem(K_LIMPAR, JSON.stringify(l)); else localStorage.removeItem(K_LIMPAR); } catch { /* sem armazenamento */ } };
const pendentes = (): Conta[] => { try { return JSON.parse(localStorage.getItem(K_LIMPAR) ?? '[]') as Conta[]; } catch { return []; } };
async function criar(): Promise<Conta> {
  const r = await pede(`${I}signUp?key=${CONFIG.chave}`, json('POST', { returnSecureToken: true })), o = (await r.json()) as { localId?: string; idToken?: string; error?: { message?: string } };
  if (!o.localId || !o.idToken) throw new Error(`o servidor não criou a conta de teste (${o.error?.message ?? r.status})`);
  const c = { uid: o.localId, token: o.idToken }; guarda([...pendentes(), c]); return c;
}
const no = (dono: Conta, caminho: string, quem?: Conta) => `${CONFIG.banco}/pares/${dono.uid}${caminho}.json${quem ? `?auth=${quem.token}` : ''}`;
/** Apaga dados e contas de teste que ficaram, desta vez ou de uma interrompida. Devolve quantas não saíram. */
export async function limpar(regras = true): Promise<number> {
  const resta: Conta[] = [];
  for (const c of pendentes()) {
    try {
      if (regras) for (const p of ['/leitura', '/relogios']) await pede(no(c, p, c), { method: 'DELETE' });
      const r = await pede(`${I}delete?key=${CONFIG.chave}`, json('POST', { idToken: c.token }));
      // Conta que o servidor já não reconhece não tem mais o que apagar.
      if (!r.ok && r.status !== 400) resta.push(c);
    } catch { resta.push(c); }
  }
  guarda(resta); return resta.length;
}

/* ---------- Escuta contínua ---------- */
/** Uma conexão aberta, como a do aplicativo. `corta` imita a queda; ao religar, o servidor manda o último valor de novo. */
class Escuta {
  chegou: { n: number; t: number }[] = []; caiu = 0; private es: EventSource | null = null;
  constructor(private url: string) {}
  liga(tempo = 12_000): Promise<number> {
    const ini = performance.now(); this.corta();
    return new Promise((ok, ruim) => {
      const es = new EventSource(this.url), t = setTimeout(() => { es.close(); ruim(new TempoEsgotado()); }, tempo); this.es = es;
      es.addEventListener('put', (e) => { const agora = performance.now(); clearTimeout(t); ok(agora - ini); this.le((e as MessageEvent<string>).data, agora); });
      es.addEventListener('cancel', () => { clearTimeout(t); es.close(); ruim(new Error('o servidor recusou a escuta')); });
      es.onerror = () => { this.caiu++; if (es.readyState === EventSource.CLOSED) { clearTimeout(t); ruim(new Error('a conexão de escuta não abriu')); } };
    });
  }
  private le(data: string, t: number) { const v = (JSON.parse(data) as { data: unknown }).data, l = typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).filter((x): x is string => typeof x === 'string') : []; for (const s of l) { const m = /"n":(\d+)/.exec(s); if (m) this.chegou.push({ n: Number(m[1]), t }); } }
  corta() { this.es?.close(); this.es = null; }
}
/** Mensagem inventada, do tamanho de um pacote de leituras de verdade. */
export const mensagem = (n: number) => JSON.stringify({ teste: 'Refrigeração Lab', n, recheio: 'x'.repeat(1200) });
export const REGRAS_FALTANDO = 'O servidor recusou até as gravações da própria conta. As regras do banco (servidor/regras.json) ainda não foram publicadas no Firebase. Até lá, o relógio longe do celular usa o caminho do Google.';

/** Parte 1. Com `modoAviao`, a queda é feita pela pessoa; senão, o próprio Lab fecha a conexão. */
export async function testarRelogio(g: Ganchos, modoAviao = false): Promise<Parte> {
  const L: Linha[] = [], p: Parte = { linhas: L }, z = g.escala ?? 1, total = g.mensagens ?? 60, poe = (nome: string, nota: Nota, texto: string) => L.push({ nome, nota, texto }), espera = async (ms: number) => { const f = performance.now() + ms * z; while (performance.now() < f) { if (g.parou()) throw new Parou(); await new Promise((r) => setTimeout(r, Math.min(100, f - performance.now()))); } };
  let regras = true; const escutas: Escuta[] = [];
  try {
    await limpar(); g.passo('Chamando o servidor do relógio', 0);
    const i = performance.now(), sem = await pede(`${CONFIG.banco}/pares/lab/leitura.json`); poe('O servidor responde', 'ok', `em ${n0(performance.now() - i)} ms`);
    poe('Sem conta, ninguém lê', sem.status === 401 ? 'ok' : 'falha', sem.status === 401 ? 'recusado, como deve ser' : `o servidor respondeu ${sem.status} a quem não tem conta`);
    const cel = await criar(), rel = await criar(), estranho = await criar(); if (g.parou()) throw new Parou();
    const au = await pede(no(cel, '/relogios', cel), json('PUT', { [rel.uid]: true }));
    if (!au.ok) { regras = false; poe('Regras do banco', 'falha', au.status === 401 ? REGRAS_FALTANDO : `o servidor respondeu ${au.status} ao formar o par de teste`); return p; }
    poe('Regras do banco', 'ok', 'o par de teste foi aceito');
    const outro = await pede(no(cel, '/leitura', estranho)); poe('Conta de fora do par não lê', outro.status === 401 ? 'ok' : 'falha', outro.status === 401 ? 'recusada, como deve ser' : `o servidor respondeu ${outro.status}`);
    const escreve = await pede(no(cel, '/leitura', rel), json('PUT', 'x')); poe('Relógio não escreve no lugar do celular', escreve.status === 401 ? 'ok' : 'falha', escreve.status === 401 ? 'recusado, como deve ser' : `o servidor respondeu ${escreve.status}`);

    // Do celular para o relógio, uma por segundo. Como no aplicativo, a seguinte só sai depois da confirmação; o tempo conta desde que ela ficou pronta.
    g.passo('Enviando leituras de teste, uma por segundo', 0.1); const e1 = new Escuta(no(cel, '/leitura', rel)); escutas.push(e1); poe('Conexão aberta', 'ok', `em ${n0(await e1.liga())} ms`);
    const foi = new Map<number, number>(), recusas: number[] = [], fila = { p: Promise.resolve() as Promise<void> }, manda = (n: number) => { foi.set(n, performance.now()); fila.p = fila.p.then(() => pede(no(cel, '/leitura', cel), json('PUT', mensagem(n))).then((r) => { if (!r.ok) recusas.push(r.status); }, () => { recusas.push(0); })); };
    for (let n = 1; n <= total; n++) { manda(n); g.passo(`Leitura ${n} de ${total}`, 0.1 + (0.5 * n) / total); await espera(1000); }
    await fila.p; await espera(3000); const v = contar(foi, e1.chegou); p.volta = v; const lento = (v.ms?.p95 ?? v.ms?.pior ?? Infinity) > 2000;
    // O banco guarda só a última leitura: pular uma no meio de rede lenta não perde a medida atual.
    poe('Leituras do celular ao relógio', v.chegaram < v.enviadas * 0.9 ? 'falha' : v.perdidas || v.foraDeOrdem || lento ? 'aviso' : 'ok', `${v.chegaram} de ${v.enviadas} chegaram${v.ms ? `; no meio ${n0(v.ms.p50)} ms, pior ${n0(v.ms.pior)} ms` : ''}${v.foraDeOrdem ? `; ${v.foraDeOrdem} fora de ordem` : ''}${recusas.length ? `; ${recusas.length} envios sem confirmação` : ''}${lento && v.ms ? '. Acima de 2 s, o aplicativo troca para o caminho do Google' : ''}`);

    g.passo('Comandos do relógio ao celular', 0.65); const e2 = new Escuta(no(cel, '/comando', cel)); escutas.push(e2); await e2.liga(); const cm = new Map<number, number>();
    for (let n = 1; n <= 10; n++) { cm.set(n, performance.now()); await pede(no(cel, `/comando/${rel.uid}`, rel), json('PUT', JSON.stringify({ teste: 'Refrigeração Lab', n }))).catch(() => {}); await espera(300); }
    await espera(2000); const c = contar(cm, e2.chegou); p.comando = c; poe('Comandos do relógio ao celular', c.chegaram < 8 ? 'falha' : c.perdidas ? 'aviso' : 'ok', `${c.chegaram} de ${c.enviadas} chegaram${c.ms ? `; no meio ${n0(c.ms.p50)} ms, pior ${n0(c.ms.pior)} ms` : ''}`);
    await pede(no(cel, `/comando/${rel.uid}`, cel), { method: 'DELETE' }).catch(() => {});

    let volta: number;
    if (modoAviao) {
      g.passo('Ligue o modo avião agora', 0.78); const lim = performance.now() + 60_000; while (navigator.onLine && performance.now() < lim) await espera(200); if (navigator.onLine) { poe('Volta depois da queda', 'nao', 'o modo avião não foi ligado em 1 min'); return p; }
      e1.corta(); g.passo('Sem internet. Espere 5 segundos e desligue o modo avião', 0.82); while (!navigator.onLine && performance.now() < lim + 60_000) await espera(200); volta = performance.now();
    } else { g.passo('Conexão cortada de propósito por 10 segundos', 0.8); e1.corta(); await espera(10_000); volta = performance.now(); }
    g.passo('Esperando a leitura voltar', 0.9); e1.chegou = []; const n = 9001, fim = volta + 30_000; let tentou = 0;
    while (!e1.chegou.some((x) => x.n >= n) && performance.now() < fim) { try { if (!tentou++ || e1.caiu > 0) { e1.caiu = 0; await e1.liga(5000); } await pede(no(cel, '/leitura', cel), { ...json('PUT', mensagem(n + tentou)), tempo: 4000 }); } catch (x) { if (x instanceof Parou) throw x; e1.caiu = 1; } await espera(300); }
    const chegou = e1.chegou.find((x) => x.n >= n); p.retomadaMs = chegou ? chegou.t - volta : null;
    poe('Volta depois da queda', chegou ? (p.retomadaMs! > 10_000 ? 'aviso' : 'ok') : 'falha', chegou ? `a leitura voltou em ${n0(p.retomadaMs!)} ms` : 'a leitura não voltou em 30 s');
  } catch (e) { if (e instanceof Parou) poe('Teste interrompido', 'nao', 'o que já foi conferido está acima'); else poe('Servidor do relógio', 'falha', erro(e)); }
  finally {
    escutas.forEach((x) => x.corta()); g.passo('Apagando os dados e as contas de teste', 0.97);
    const ficou = await limpar(regras); poe('Limpeza', ficou ? 'aviso' : 'ok', ficou ? 'não deu para apagar tudo agora; o Lab tenta de novo na próxima abertura' : 'dados e contas de teste apagados');
  }
  return p;
}

/* ---------- Parte 2: atualização ---------- */
const NOME = (u: string) => (/github/.test(u) ? 'GitHub, principal' : /deploy-preview/.test(u) ? 'Netlify, prévia' : 'Netlify, reserva');
const quando = (v: number) => new Date(v * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
export async function testarAtualizacao(g: Ganchos): Promise<Parte> {
  const L: Linha[] = [], poe = (nome: string, nota: Nota, texto: string) => L.push({ nome, nota, texto }); g.passo('Perguntando aos três endereços', 0);
  const r = await Promise.all(CONFIG.enderecos.map(async (base) => { const i = performance.now(); try { const q = await pede(`${base}versao.json?t=${Date.now()}&k=${CHAVE_DO_APP}`, { tempo: 15_000 }), info = q.ok ? lerInfoVersao(await q.json().catch(() => null)) : null; return { base, ms: performance.now() - i, info, motivo: q.ok ? (info ? '' : 'respondeu, mas o manifesto não é válido') : `respondeu ${q.status}` }; } catch (e) { return { base, ms: 0, info: null, motivo: erro(e) }; } }));
  const nova = escolherMaisNova(r.map((x) => x.info)), dono = r.find((x) => x.info && x.info === nova);
  for (const x of r) { const velha = !!x.info && !!nova && x.info.versao < nova.versao; poe(NOME(x.base), !x.info ? 'aviso' : velha ? 'aviso' : 'ok', x.info ? `${n0(x.ms)} ms, versão de ${quando(x.info.versao)}${velha ? '. Está atrasado, mas o aplicativo usa sempre o mais novo' : ''}` : x.motivo); }
  if (!nova || !dono) { poe('Atualização', 'falha', 'nenhum endereço respondeu: o aplicativo não consegue se atualizar agora'); return { linhas: L }; }
  if (g.parou()) { poe('Teste interrompido', 'nao', 'o pacote não foi conferido'); return { linhas: L }; }
  g.passo('Baixando o pacote e conferindo o hash', 0.4); await conferePacote(nova, dono.base, poe);
  g.passo('Comparando com a Release do GitHub', 0.85);
  try {
    const q = await pede(ENDERECO_RELEASES, { tempo: 15_000 }); if (!q.ok) throw new Error(q.status === 403 || q.status === 429 ? 'o GitHub limitou as consultas; tente daqui a uma hora' : `o GitHub respondeu ${q.status}`);
    const lista = (await q.json()) as { tag_name?: string; published_at?: string }[], apk = apkPublicado(lista); if (!apk) poe('Release com APK', 'falha', 'nenhum APK oficial com hash foi encontrado');
    else {
      const em = Date.parse(lista.find((x) => x.tag_name === `apk-${apk.numero}`)?.published_at ?? '') / 1000, dif = em - nova.versao;
      poe('Release com APK', 'ok', `0.1.${apk.numero}, com hash informado pelo GitHub`);
      // O pacote leva a hora do commit; o APK do mesmo commit sai minutos depois.
      if (Number.isFinite(dif)) poe('APK e atualização do mesmo momento', dif > -60 && dif < 5400 ? 'ok' : 'aviso', dif > -60 && dif < 5400 ? `o APK saiu ${n0(dif / 60)} min depois do código` : dif <= -60 ? 'há atualização mais nova que o último APK: ele pode estar sendo montado' : 'o APK é bem mais novo que a atualização');
    }
  } catch (e) { poe('Release com APK', 'aviso', erro(e)); }
  return { linhas: L };
}
async function conferePacote(info: InfoVersao, base: string, poe: (nome: string, nota: Nota, texto: string) => void) {
  try {
    const i = performance.now(), q = await pede(`${new URL(info.pacote, base).href}?k=${CHAVE_DO_APP}`, { tempo: 60_000 }); if (!q.ok) throw new Error(`o pacote respondeu ${q.status}`);
    const b = await q.arrayBuffer(), h = hex(await crypto.subtle.digest('SHA-256', b)), mb = (b.byteLength / 1048576).toFixed(1).replace('.', ',');
    if (!info.checksum) poe('Pacote de atualização', 'falha', 'o manifesto não traz o hash: o aplicativo recusaria o pacote');
    else poe('Pacote de atualização', h === info.checksum ? 'ok' : 'falha', h === info.checksum ? `${mb} MB em ${((performance.now() - i) / 1000).toFixed(1).replace('.', ',')} s, hash igual ao do manifesto` : 'o hash não confere: o aplicativo recusaria o pacote');
  } catch (e) { poe('Pacote de atualização', 'falha', erro(e)); }
}
