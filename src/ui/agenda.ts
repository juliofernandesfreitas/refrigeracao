/**
 * Agenda do dia (Serviço › Agenda): as visitas de cada dia, na ordem da rota, com o endereço que abre
 * no Google Maps ou no Waze, a hora de chegada e de saída e o tempo gasto em cada serviço.
 * Fica guardada no celular numa chave nova; nenhuma chave antiga muda de formato.
 */
import { useEffect, useState } from 'preact/hooks';
import { lerCoordenadas } from './enderecoGps';

export const CHAVE_AGENDA = 'refrigeracao.agenda.v1';

export interface Visita {
  id: string;
  /** Dia da visita, AAAA-MM-DD (hora local do celular). */
  dia: string;
  /** Posição na rota do dia (menor primeiro). */
  ordem: number;
  cliente: string;
  endereco: string;
  /** O que vai ser feito (ex.: preventiva split 12 mil). */
  servico: string;
  /** Hora combinada com o cliente, HH:MM (opcional). */
  hora: string;
  obs: string;
  /** Quando chegou e quando saiu (ISO); null enquanto não marcou. */
  chegada: string | null;
  saida: string | null;
  criado: string;
  atualizado: string;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown) => (typeof x === 'string' ? x : '');
const instante = (x: unknown) => (typeof x === 'string' && !Number.isNaN(new Date(x).getTime()) ? x : null);
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

function visita(x: unknown): Visita | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id || typeof x.dia !== 'string' || !DIA.test(x.dia)) return null;
  const criado = texto(x.criado);
  return {
    id: x.id,
    dia: x.dia,
    ordem: typeof x.ordem === 'number' && Number.isFinite(x.ordem) ? x.ordem : 0,
    cliente: texto(x.cliente),
    endereco: texto(x.endereco),
    servico: texto(x.servico),
    hora: HORA.test(texto(x.hora)) ? texto(x.hora) : '',
    obs: texto(x.obs),
    chegada: instante(x.chegada),
    saida: instante(x.saida),
    criado,
    atualizado: texto(x.atualizado) || criado,
  };
}

/** Lê a agenda guardada; ignora o que não for uma visita. */
export function lerAgenda(s: string | null): Visita[] {
  let x: unknown = null;
  try { x = s ? JSON.parse(s) : null; } catch { x = null; }
  return Array.isArray(x) ? x.map(visita).filter((v): v is Visita => v !== null) : [];
}

/** Dia no formato AAAA-MM-DD, pela hora do celular. */
export function diaDe(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Soma (ou tira) dias de um AAAA-MM-DD. */
export function somarDias(dia: string, n: number): string {
  const [a, m, d] = dia.split('-').map(Number);
  return diaDe(new Date(a, m - 1, d + n));
}

/** "sábado, 5 de dezembro". */
export function diaPorExtenso(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** As visitas de um dia, na ordem da rota. */
export function visitasDoDia(lista: readonly Visita[], dia: string): Visita[] {
  return lista.filter((v) => v.dia === dia).sort((a, b) => a.ordem - b.ordem || (a.criado < b.criado ? -1 : a.criado > b.criado ? 1 : 0));
}

/** Próximo número de ordem do dia (a visita nova entra no fim da rota). */
export function proximaOrdem(lista: readonly Visita[], dia: string): number {
  return visitasDoDia(lista, dia).reduce((m, v) => Math.max(m, v.ordem), 0) + 1;
}

/** Acrescenta ou troca (pelo id) uma visita. */
export function guardarVisita(lista: readonly Visita[], v: Visita): Visita[] {
  return [...lista.filter((x) => x.id !== v.id), v];
}

export function apagarVisita(lista: readonly Visita[], id: string): Visita[] {
  return lista.filter((x) => x.id !== id);
}

/** Sobe (-1) ou desce (+1) uma visita na rota do dia dela; as outras visitas não mudam. */
export function moverVisita(lista: readonly Visita[], id: string, passo: -1 | 1, agora = new Date()): Visita[] {
  const v = lista.find((x) => x.id === id);
  if (!v) return [...lista];
  const dia = visitasDoDia(lista, v.dia);
  const i = dia.findIndex((x) => x.id === id);
  const j = i + passo;
  if (j < 0 || j >= dia.length) return [...lista];
  [dia[i], dia[j]] = [dia[j], dia[i]];
  const iso = agora.toISOString();
  const novaOrdem = new Map(dia.map((x, k) => [x.id, k + 1]));
  return lista.map((x) => (novaOrdem.has(x.id) && novaOrdem.get(x.id) !== x.ordem ? { ...x, ordem: novaOrdem.get(x.id)!, atualizado: iso } : x));
}

/** Junta duas agendas (ex.: a cópia de dados vinda de outro celular): na mesma visita, fica a versão mais nova. */
export function mesclarAgenda(atual: readonly Visita[], vindas: readonly Visita[]): Visita[] {
  const m = new Map(atual.map((v) => [v.id, v]));
  for (const v of vindas) {
    const a = m.get(v.id);
    if (!a || v.atualizado > a.atualizado) m.set(v.id, v);
  }
  return [...m.values()];
}

export type Situacao = 'pendente' | 'no-local' | 'feita';

export function situacao(v: Pick<Visita, 'chegada' | 'saida'>): Situacao {
  return v.saida ? 'feita' : v.chegada ? 'no-local' : 'pendente';
}

/** Minutos inteiros entre dois instantes (null se faltar um, ou se o fim vier antes do início). */
export function minutosEntre(inicio: string | null, fim: string | null): number | null {
  if (!inicio || !fim) return null;
  const ms = new Date(fim).getTime() - new Date(inicio).getTime();
  return Number.isFinite(ms) && ms >= 0 ? Math.floor(ms / 60000) : null;
}

/** Tempo no local: da chegada à saída, ou até agora se ainda está lá. */
export function tempoNoLocal(v: Pick<Visita, 'chegada' | 'saida'>, agora = new Date()): number | null {
  return minutosEntre(v.chegada, v.saida ?? (v.chegada ? agora.toISOString() : null));
}

/** "45 min", "1 h", "2 h 05 min". */
export function duracao(min: number | null): string {
  if (min === null) return '';
  const h = Math.floor(min / 60), m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`;
}

/** Hora local HH:MM de um instante ISO. */
export function horaDe(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Instante ISO para o dia AAAA-MM-DD e a hora HH:MM (hora do celular); null se a hora estiver vazia ou errada. */
export function instanteDe(dia: string, hora: string): string | null {
  if (!DIA.test(dia) || !HORA.test(hora)) return null;
  const [a, m, d] = dia.split('-').map(Number);
  const [h, mi] = hora.split(':').map(Number);
  if (h > 23 || mi > 59) return null;
  return new Date(a, m - 1, d, h, mi).toISOString();
}

export interface ResumoDia {
  total: number;
  feitas: number;
  /** Soma do tempo no local das visitas com chegada e saída. */
  emServico: number;
  /** Soma dos intervalos entre a saída de uma visita e a chegada na seguinte (deslocamento, almoço, compras). */
  entreVisitas: number;
  /** Da primeira chegada à última saída. */
  primeiraChegada: string | null;
  ultimaSaida: string | null;
}

export function resumoDoDia(visitas: readonly Visita[]): ResumoDia {
  const feitas = visitas.filter((v) => v.chegada && v.saida);
  const emServico = feitas.reduce((s, v) => s + (minutosEntre(v.chegada, v.saida) ?? 0), 0);
  // Pela hora de chegada (não pela ordem da rota): conta o caminho que realmente foi feito.
  const marcadas = visitas.filter((v) => v.chegada).sort((a, b) => (a.chegada! < b.chegada! ? -1 : 1));
  let entreVisitas = 0;
  for (let i = 1; i < marcadas.length; i++) {
    const intervalo = minutosEntre(marcadas[i - 1].saida, marcadas[i].chegada);
    if (intervalo !== null) entreVisitas += intervalo;
  }
  const saidas = feitas.map((v) => v.saida!).sort();
  return {
    total: visitas.length,
    feitas: feitas.length,
    emServico,
    entreVisitas,
    primeiraChegada: marcadas[0]?.chegada ?? null,
    ultimaSaida: saidas[saidas.length - 1] ?? null,
  };
}

/** Rota até o endereço no Google Maps (abre o app do Maps no celular). */
export function linkMaps(endereco: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(endereco.trim())}&travelmode=driving`;
}

/** Rota até o endereço no Waze (abre o app do Waze no celular). */
export function linkWaze(endereco: string): string {
  // Só coordenadas (guardadas sem internet): o Waze leva ao ponto com `ll`.
  const p = lerCoordenadas(endereco);
  return p ? `https://waze.com/ul?ll=${p.lat},${p.lon}&navigate=yes` : `https://waze.com/ul?q=${encodeURIComponent(endereco.trim())}&navigate=yes`;
}

/** Texto do dia para mandar por WhatsApp ou guardar numa nota (serve para cobrar e conferir as horas). */
export function textoDoDia(dia: string, visitas: readonly Visita[], agora = new Date()): string {
  const r = resumoDoDia(visitas);
  const linhas: string[] = [`*Agenda de ${diaPorExtenso(dia)}*`];
  visitas.forEach((v, i) => {
    linhas.push('', `*${i + 1}. ${v.cliente || 'Sem nome'}*${v.hora ? ` (combinado ${v.hora})` : ''}`);
    if (v.servico) linhas.push(v.servico);
    if (v.endereco) linhas.push(v.endereco);
    if (v.chegada && v.saida) linhas.push(`Chegada ${horaDe(v.chegada)} · saída ${horaDe(v.saida)} · ${duracao(minutosEntre(v.chegada, v.saida))}`);
    else if (v.chegada) linhas.push(`Chegada ${horaDe(v.chegada)} · no local há ${duracao(tempoNoLocal(v, agora))}`);
    else linhas.push('Ainda não visitado');
    if (v.obs.trim()) linhas.push(`Obs.: ${v.obs.trim()}`);
  });
  linhas.push('', `*Total:* ${r.feitas} de ${r.total} ${r.total === 1 ? 'visita feita' : 'visitas feitas'}`);
  if (r.feitas > 0) linhas.push(`Em serviço: ${duracao(r.emServico)}`);
  if (r.entreVisitas > 0) linhas.push(`Entre uma visita e outra: ${duracao(r.entreVisitas)}`);
  if (r.primeiraChegada && r.ultimaSaida) linhas.push(`Do primeiro cliente ao último: ${horaDe(r.primeiraChegada)} às ${horaDe(r.ultimaSaida)}`);
  return linhas.join('\n');
}

export function novaVisita(dia: string, ordem: number, agora = new Date()): Visita {
  const iso = agora.toISOString();
  return {
    id: `${agora.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    dia, ordem, cliente: '', endereco: '', servico: '', hora: '', obs: '', chegada: null, saida: null, criado: iso, atualizado: iso,
  };
}

/* ---------- Guardar no celular ---------- */

export function useAgenda(): [Visita[], (f: (l: Visita[]) => Visita[]) => void] {
  const [l, setL] = useState<Visita[]>(() => {
    try { return lerAgenda(localStorage.getItem(CHAVE_AGENDA)); } catch { return []; }
  });
  const [mudou, setMudou] = useState(false);
  useEffect(() => {
    if (!mudou) return;
    try { localStorage.setItem(CHAVE_AGENDA, JSON.stringify(l)); } catch { /* sem armazenamento: vale só até fechar */ }
  }, [l]);
  return [l, (f) => { setMudou(true); setL(f); }];
}
