/**
 * Monitor da transmissão, sem tela: quanto tempo ela fica no ar e por que para. Só lê, pelo link, como qualquer visitante.
 * `Vigia` faz as contas com a hora que recebe; `vigiar` cuida da rede. O código do link nunca é guardado nem vai ao relatório.
 */
import { VALE_MS } from '../../../../src/transmissao/pagina/estado';
import { CONFIG } from './servidor';

export type Motivo = 'verificando' | 'encerrada' | 'prazo' | 'calou' | 'internet';
/** Instantes em ms, na hora deste celular. `ate` nulo: ainda não voltou. */
export interface Trecho { de: number; ate: number | null }
export interface Parada extends Trecho { motivo: Motivo }
export interface Vigilia {
  ini: number; agora: number; expira: number | null;
  /** Primeira e última leitura nova, na chegada. */
  primeira: number | null; ultima: number | null; leituras: number; maiorIntervaloMs: number;
  paradas: Parada[]; semMedida: Trecho[]; naoVisto: { de: number; ate: number }[];
  fim: { t: number; motivo: 'encerrada' | 'prazo' | 'parado' | 'interrompido' } | null;
}
export const MOTIVO: Record<Motivo, string> = {
  verificando: 'conferindo o motivo', encerrada: 'a transmissão foi encerrada no outro aparelho, ou o prazo acabou', prazo: 'o prazo da transmissão acabou',
  calou: 'o celular que transmite parou de mandar. A conexão daqui estava boa', internet: 'a internet deste celular caiu. Não dá para saber se a transmissão continuou',
};
/** Sem tique por mais que isto, o Android pausou o Lab: o trecho não conta como observado. */
const PAUSA_MS = 5000;

export class Vigia {
  s: Vigilia; private em = 0; private visto: number; private base: number; private dif: number | null = null;
  constructor(t: number) { this.visto = this.base = t; this.s = { ini: t, agora: t, expira: null, primeira: null, ultima: null, leituras: 0, maiorIntervaloMs: 0, paradas: [], semMedida: [], naoVisto: [], fim: null }; }
  private aberta(): Parada | null { const p = this.s.paradas.at(-1); return p && p.ate === null ? p : null; }
  private marca(t: number) { if (t - this.visto > PAUSA_MS) { this.s.naoVisto.push({ de: this.visto, ate: t }); this.base = t; } this.visto = Math.max(this.visto, t); this.s.agora = this.visto; }
  /** O que o servidor tem agora. `primeiro`: retrato da hora em que ligou, que pode ser velho e por isso não conta como sinal. */
  chegou(no: { expira?: unknown; em?: unknown; json?: unknown }, t: number, primeiro = false) {
    if (this.s.fim) return; this.marca(t); if (typeof no.expira === 'number') this.s.expira = no.expira;
    if (typeof no.em !== 'number' || no.em <= this.em) return; this.em = no.em; if (primeiro) return;
    // Diferença entre os relógios: a menor vista é a mais perto da verdade, porque o resto é demora da rede.
    this.dif = Math.min(this.dif ?? Infinity, t - no.em);
    const s = this.s, p = this.aberta(); s.leituras++; s.primeira ??= t; if (p) p.ate = t; const de = Math.max(s.ultima ?? t, this.base); s.maiorIntervaloMs = Math.max(s.maiorIntervaloMs, t - de); s.ultima = t;
    const tem = medindo(no.json), m = s.semMedida.at(-1); if (tem === false && (!m || m.ate !== null)) s.semMedida.push({ de: t, ate: null }); else if (tem && m && m.ate === null) m.ate = t;
  }
  /** Uma vez por segundo. Devolve true quando é hora de perguntar ao servidor por que calou. */
  tique(t: number): boolean {
    if (this.s.fim) return false; this.marca(t);
    if (this.s.expira !== null && this.dif !== null && t - this.dif >= this.s.expira) { this.acabou('prazo', t); return false; }
    const p = this.aberta(); if (p) return true; const desde = Math.max(this.s.ultima ?? this.s.ini, this.base);
    if (t - desde < VALE_MS) return false; this.s.paradas.push({ de: desde, ate: null, motivo: 'verificando' }); return true;
  }
  motivo(m: 'calou' | 'internet') { const p = this.aberta(); if (p && (p.motivo === 'verificando' || m === 'internet' && p.motivo !== 'calou')) p.motivo = m; else if (p && p.motivo === 'internet') p.motivo = m; }
  acabou(m: 'encerrada' | 'prazo' | 'parado', t: number) {
    if (this.s.fim) return; this.marca(t);
    if (m === 'encerrada' && this.s.expira !== null && this.dif !== null && t - this.dif >= this.s.expira - 3000) m = 'prazo';
    if (m !== 'parado') { const p = this.aberta(); if (!p) this.s.paradas.push({ de: this.s.ultima ?? t, ate: null, motivo: m }); else if (p.motivo === 'verificando') p.motivo = m; }
    this.s.fim = { t, motivo: m };
  }
}
/** Há instrumento com medida que valha? null: não deu para ler o pacote. Os valores não são guardados. */
export function medindo(json: unknown): boolean | null {
  try { const p = JSON.parse(String(json)) as Record<string, { idadeMs?: unknown } | undefined>; return ['manifold', 'vacuometro', 'alicate'].some((k) => typeof p[k]?.idadeMs === 'number' && (p[k]!.idadeMs as number) <= VALE_MS); } catch { return null; }
}

/** Resposta à pergunta principal: por quanto tempo houve sinal até parar pela primeira vez. */
export function resposta(s: Vigilia): { ms: number; parou: Parada | null } {
  const p = s.paradas[0] ?? null, de = s.primeira === null ? s.ini : Math.min(s.ini, s.primeira); return { ms: Math.max(0, (p ? p.de : s.ultima ?? de) - de), parou: p };
}
export const dura = (ms: number) => { const t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return h ? `${h} h ${String(m).padStart(2, '0')} min` : m ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`; };

export interface Vigiando { parar: () => void }
/** `mudou` recebe o retrato a cada segundo. A promessa some: erros de rede viram motivo, não exceção. */
export function vigiar(codigo: string, mudou: (s: Vigilia) => void, recusou: (porque: string) => void, passoMs = 1000, agora: () => number = Date.now): Vigiando {
  const url = `${CONFIG.banco}/assistir/${codigo}`, v = new Vigia(agora()); let es: EventSource | null = null, vivo = true, primeiro = true, perguntando = false, ult = 0, religa = 0;
  const poe = () => mudou(structuredClone(v.s)), fecha = () => { vivo = false; clearInterval(rel); clearTimeout(religa); es?.close(); }, acaba = (m: 'encerrada' | 'prazo' | 'parado') => { v.acabou(m, agora()); poe(); fecha(); };
  const negado = () => { if (v.s.leituras === 0 && v.s.expira === null) { fecha(); recusou('Esse link não abre: a transmissão foi encerrada, o prazo acabou ou o link está incompleto.'); } else acaba('encerrada'); };
  const evento = (e: Event) => {
    if (!vivo) return; let x: { path?: string; data?: unknown }; try { x = JSON.parse((e as MessageEvent<string>).data) as typeof x; } catch { return; }
    const o = (q: unknown) => (q && typeof q === 'object' ? (q as Record<string, unknown>) : {});
    if (x.path === '/') { if (x.data === null || x.data === undefined) { negado(); return; } const d = o(x.data), l = o(d.leitura); v.chegou({ expira: d.expira, em: l.em, json: l.json }, agora(), primeiro); primeiro = false; } else if (x.path === '/leitura') { const l = o(x.data); v.chegou({ em: l.em, json: l.json }, agora()); } else return;
    poe();
  };
  const abre = () => {
    es?.close(); if (!vivo) return; const n = new EventSource(`${url}.json`); es = n; n.addEventListener('put', evento); n.addEventListener('patch', evento); n.addEventListener('cancel', () => { if (vivo && es === n) negado(); });
    // Conexão fechada de vez: pergunta se foi recusa ou defeito do momento.
    n.onerror = () => { if (es === n && n.readyState === EventSource.CLOSED) void pergunta().then((r) => { if (vivo && es === n && r !== 'negado') religa = window.setTimeout(abre, 3000); }); };
  };
  async function pergunta(): Promise<'ok' | 'negado' | 'rede'> {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 6000);
    try {
      const r = await fetch(`${url}/leitura/em.json`, { cache: 'no-store', signal: c.signal }); if (!vivo) return 'rede'; if (r.status === 401 || r.status === 403) { negado(); return 'negado'; } if (!r.ok) { v.motivo('internet'); return 'rede'; }
      // O servidor tem leitura mais nova que a recebida: quem morreu foi a conexão daqui. Abre outra, e ela traz a leitura.
      const antes = v.s.leituras; v.chegou({ em: await r.json() }, agora()); if (v.s.leituras > antes) abre(); else v.motivo('calou'); return 'ok';
    } catch { if (vivo) v.motivo('internet'); return 'rede'; } finally { clearTimeout(t); }
  }
  const rel = window.setInterval(() => { const t = agora(); if (v.tique(t) && !perguntando && (v.s.paradas.at(-1)?.motivo === 'verificando' || t - ult > 10_000)) { perguntando = true; ult = t; void pergunta().finally(() => { perguntando = false; if (vivo) poe(); }); } if (v.s.fim) { poe(); fecha(); } else if (vivo) poe(); }, passoMs);
  abre(); poe(); return { parar: () => { if (vivo) acaba('parado'); } };
}
