/**
 * Gravação automática das leituras do manifold e do vacuômetro.
 * Começa sozinha na primeira leitura de qualquer um dos dois e termina sozinha quando nenhum está mais ligado.
 * Uma queda curta (o app reconectando, ou o técnico conectando de novo em até 2 minutos) não parte a gravação em duas.
 * Não depende de tela nem de armazenamento: recebe as situações dos instrumentos e a hora, para testar sem celular.
 */
import { UNIDADES, type UnidadePressao } from './unidades';
import { idDoFluido, nomeDoGas } from './fluidoManifold';
import type { ItemAviso, Verificacao } from './avisosGravacao';

export type InstrumentoGravado = 'manifold' | 'vacuometro';

/** [segundos desde o início, pressão de baixa (psig), pressão de alta (psig), pinça de baixa (°C), pinça de alta (°C)] */
export type PontoManifold = [number, number | null, number | null, number | null, number | null];
/** [segundos desde o início, vácuo (mícrons; null = acima de 20.000), evaporação da água (°C), ar (°C)] */
export type PontoVacuometro = [number, number | null, number | null, number | null];

export interface Gravacao {
  id: string;
  /** Hora da primeira leitura (ms). */
  inicio: number;
  /** Hora da última leitura (ms); null enquanto está gravando. */
  fim: number | null;
  /** Intervalo entre os pontos (s). Dobra quando a gravação fica muito longa. */
  passo: number;
  /** Gás escolhido no manifold, se veio (o último, se o técnico trocou no meio). */
  fluido: string | null;
  /** Fluido escolhido à mão no app durante a gravação (id da tabela): vale no lugar do gás do manifold. */
  fluidoManual?: string | null;
  /** Local ou observação que o técnico escreveu depois. */
  obs: string;
  /** As leituras vieram de outro celular, pela internet, e não dos instrumentos deste. */
  deOutroCelular?: true;
  manifold: PontoManifold[];
  vacuometro: PontoVacuometro[];
  /** Verificações a cada 5 minutos (possíveis problemas apontados pelas leituras). */
  avisos: Verificacao[];
  /** Temperatura de dentro da câmara anotada à mão: [segundos desde o início, °C]. */
  camara: [number, number][];
}

/** O que o app sabe de cada instrumento a cada mudança (o mesmo formato das telas ao vivo). */
export interface SituacaoInstrumento<L> {
  estado: 'parado' | 'procurando' | 'conectando' | 'iniciando' | 'lendo' | 'erro';
  reconectando: boolean;
  leitura: L | null;
}

export interface LeituraManifoldGravada { pBaixa: number | null; pAlta: number | null; tBaixa: number | null; tAlta: number | null; fluido: string | null }
export interface LeituraVacuometroGravada { microns: number | null; tAgua: number | null; tAr: number | null }

/** Datalog completo: uma leitura por segundo, do início ao fim, sem rarear. */
export const PASSO_INICIAL_S = 1;
/** Quanto tempo espera, sem nenhum instrumento ligado, antes de dar a gravação por encerrada. */
export const CARENCIA_MS = 2 * 60_000;
/** Menos pontos que isso (uns 10 s de leitura) não vale guardar. */
export const MIN_PONTOS = 10;

const um = (v: number | null) => (v === null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10);
const inteiro = (v: number | null) => (v === null || !Number.isFinite(v) ? null : Math.round(v));

export const totalDePontos = (g: Gravacao) => g.manifold.length + g.vacuometro.length;

/** Hora da última leitura guardada (ms). */
export function ultimaLeitura(g: Gravacao): number {
  const ultimo = Math.max(g.manifold.at(-1)?.[0] ?? 0, g.vacuometro.at(-1)?.[0] ?? 0);
  return g.inicio + ultimo * 1000;
}

/** Duração em segundos (até a última leitura). */
export const duracaoS = (g: Gravacao) => Math.max(0, ((g.fim ?? ultimaLeitura(g)) - g.inicio) / 1000);

export const instrumentosDa = (g: Gravacao): InstrumentoGravado[] => [
  ...(g.manifold.length > 0 ? ['manifold' as const] : []),
  ...(g.vacuometro.length > 0 ? ['vacuometro' as const] : []),
];

interface Opcoes {
  agora?: () => number;
  /** As leituras de agora vêm de outro celular? */
  deOutroCelular?: () => boolean;
  novoId?: () => string;
  /** A gravação em andamento mudou (ponto novo, começou, terminou); null = nenhuma. */
  aoMudar?: (g: Gravacao | null) => void;
  /** A gravação terminou e tem pontos suficientes: é para guardar na lista. */
  aoFechar?: (g: Gravacao) => void;
}

const vivo = (s: SituacaoInstrumento<unknown>) => s.estado === 'lendo' || s.reconectando;

export class Gravador {
  private g: Gravacao | null = null;
  private ligado: Record<InstrumentoGravado, boolean> = { manifold: false, vacuometro: false };
  /** Desde quando nenhum instrumento está ligado (ms); null = algum está. */
  private semNinguemDesde: number | null = null;
  private ultimoPonto: Record<InstrumentoGravado, number> = { manifold: -Infinity, vacuometro: -Infinity };
  /** O técnico encerrou a gravação com o instrumento ainda ligado: só volta a gravar numa conexão nova (ou em Gravar de novo). */
  private emPausa = false;

  /** `aberta`: a gravação que estava em andamento quando o app fechou; continua se um instrumento voltar a tempo. */
  constructor(private op: Opcoes = {}, aberta: Gravacao | null = null) {
    if (aberta) this.retomarAberta(aberta);
  }

  /** Continua uma gravação que ficou aberta (o app fechou no meio): se nenhum instrumento voltar em 2 minutos, ela é salva como estava. */
  retomarAberta(aberta: Gravacao) {
    if (this.g || aberta.fim !== null) return;
    this.g = { ...aberta, manifold: [...aberta.manifold], vacuometro: [...aberta.vacuometro], avisos: [...aberta.avisos], camara: [...aberta.camara] };
    this.ultimoPonto = { manifold: aberta.manifold.at(-1)?.[0] ?? -Infinity, vacuometro: aberta.vacuometro.at(-1)?.[0] ?? -Infinity };
    this.semNinguemDesde = ultimaLeitura(aberta);
    // Ficou parada mais que a carência (o app ficou fechado): salva como estava, sem esperar.
    if (this.agora() - this.semNinguemDesde >= CARENCIA_MS) this.fechar();
    else this.avisar();
  }

  private agora() { return (this.op.agora ?? Date.now)(); }

  atual(): Gravacao | null { return this.g; }

  /** Encerrada à mão e ainda com instrumento ligado: não está gravando. */
  pausado(): boolean { return this.emPausa; }

  private avisar() { this.op.aoMudar?.(this.g); }

  private comecar(agora: number) {
    this.g = {
      id: this.op.novoId?.() ?? `${agora.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      inicio: agora, fim: null, passo: PASSO_INICIAL_S, fluido: null, obs: '', manifold: [], vacuometro: [], avisos: [], camara: [],
      ...(this.op.deOutroCelular?.() && { deOutroCelular: true as const }),
    };
    this.ultimoPonto = { manifold: -Infinity, vacuometro: -Infinity };
  }

  /** Guarda o ponto se já passou o intervalo; devolve se guardou. */
  private anotar<P extends [number, ...unknown[]]>(qual: InstrumentoGravado, serie: P[], ponto: P): boolean {
    const g = this.g!;
    if (ponto[0] - this.ultimoPonto[qual] < g.passo - 0.25) return false;
    serie.push(ponto);
    this.ultimoPonto[qual] = ponto[0];
    return true;
  }

  /** `fluidoManual`: fluido escolhido à mão no app; null = vale o do manifold. */
  manifold(s: SituacaoInstrumento<LeituraManifoldGravada>, fluidoManual: string | null = null) {
    this.receber('manifold', s, (t, l) => {
      if (l.fluido) this.g!.fluido = l.fluido;
      this.g!.fluidoManual = fluidoManual;
      return this.anotar<PontoManifold>('manifold', this.g!.manifold, [t, um(l.pBaixa), um(l.pAlta), um(l.tBaixa), um(l.tAlta)]);
    });
  }

  vacuometro(s: SituacaoInstrumento<LeituraVacuometroGravada>) {
    this.receber('vacuometro', s, (t, l) => this.anotar<PontoVacuometro>('vacuometro', this.g!.vacuometro, [t, inteiro(l.microns), um(l.tAgua), um(l.tAr)]));
  }

  private receber<L>(qual: InstrumentoGravado, s: SituacaoInstrumento<L>, anotar: (t: number, l: L) => boolean) {
    const agora = this.agora();
    const estava = this.ligado[qual];
    this.ligado[qual] = vivo(s);
    if (this.emPausa) {
      // Desligou tudo: a próxima conexão grava de novo.
      if (!this.ligado.manifold && !this.ligado.vacuometro) { this.emPausa = false; this.avisar(); }
      return;
    }
    if (s.estado === 'lendo' && s.leitura) {
      const nova = !this.g;
      if (nova) this.comecar(agora);
      this.semNinguemDesde = null;
      const t = Math.round((agora - this.g!.inicio) / 100) / 10;
      if (anotar(t, s.leitura) || nova) this.avisar();
      return;
    }
    if (!this.g || this.ligado.manifold || this.ligado.vacuometro) return;
    // O técnico tocou em Desconectar no último instrumento ligado: salva na hora.
    if (s.estado === 'parado' && estava) { this.fechar(); return; }
    this.semNinguemDesde ??= agora;
  }

  /** Chamar de tempos em tempos (ex.: a cada 10 s): encerra a gravação depois da carência sem instrumento. */
  tick() {
    if (!this.g || this.semNinguemDesde === null) return;
    if (this.agora() - this.semNinguemDesde >= CARENCIA_MS) this.fechar();
  }

  /** Salva agora a gravação em andamento; se um instrumento continuar ligado, a próxima leitura começa outra. */
  fechar() {
    const g = this.g;
    if (!g) return;
    this.g = null;
    this.semNinguemDesde = null;
    this.ultimoPonto = { manifold: -Infinity, vacuometro: -Infinity };
    if (totalDePontos(g) >= MIN_PONTOS) this.op.aoFechar?.({ ...g, fim: ultimaLeitura(g) });
    this.avisar();
  }

  /** Botão "Encerrar e salvar": salva agora e para de gravar até o instrumento ser desconectado e conectado de novo. */
  encerrar() {
    if (!this.g) return;
    this.emPausa = true;
    this.fechar();
  }

  /** Volta a gravar com o instrumento ainda ligado (depois de Encerrar): a próxima leitura começa outra gravação. */
  retomar() {
    if (!this.emPausa) return;
    this.emPausa = false;
    this.avisar();
  }

  /** Anota a temperatura de dentro da câmara (°C) na hora de agora. Devolve se anotou (só com gravação em andamento). */
  anotarCamara(temperatura: number): boolean {
    if (!this.g || !Number.isFinite(temperatura)) return false;
    const t = Math.max(0, Math.round((this.agora() - this.g.inicio) / 1000));
    this.g.camara.push([t, Math.round(temperatura * 10) / 10]);
    this.avisar();
    return true;
  }

  /** Guarda a verificação de 5 minutos na gravação em andamento. */
  anotarVerificacao(v: Verificacao) {
    if (!this.g) return;
    this.g.avisos.push(v);
    this.avisar();
  }

  /** Para de gravar sem guardar nada do que está em andamento (gravação automática desligada). */
  descartar() {
    this.g = null;
    this.semNinguemDesde = null;
    this.avisar();
  }
}

/* ---------- Leitura do que está guardado ---------- */

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const numOuNulo = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

function pontos<P extends (number | null)[]>(x: unknown, tamanho: number): P[] {
  if (!Array.isArray(x)) return [];
  return x.filter((p): p is unknown[] => Array.isArray(p) && p.length === tamanho && typeof p[0] === 'number')
    .map((p) => p.map((v, i) => (i === 0 ? (v as number) : numOuNulo(v))) as unknown as P);
}

const NIVEIS = ['problema', 'atencao', 'ok'];
function verificacoes(x: unknown): Verificacao[] {
  if (!Array.isArray(x)) return [];
  return x.filter((v): v is { t: number; itens: unknown[] } => objeto(v) && typeof v.t === 'number' && Array.isArray(v.itens))
    .map((v) => ({
      t: v.t,
      itens: v.itens.filter((i): i is ItemAviso => objeto(i) && NIVEIS.includes(i.nivel as string)
        && (i.instrumento === 'manifold' || i.instrumento === 'vacuometro') && typeof i.texto === 'string'),
    }));
}

export function lerGravacao(x: unknown): Gravacao | null {
  if (!objeto(x) || typeof x.id !== 'string' || !x.id || typeof x.inicio !== 'number') return null;
  return {
    id: x.id,
    inicio: x.inicio,
    fim: numOuNulo(x.fim),
    passo: typeof x.passo === 'number' && x.passo > 0 ? x.passo : PASSO_INICIAL_S,
    fluido: typeof x.fluido === 'string' ? x.fluido : null,
    ...(typeof x.fluidoManual === 'string' && idDoFluido(x.fluidoManual) ? { fluidoManual: x.fluidoManual } : {}),
    obs: typeof x.obs === 'string' ? x.obs : '',
    manifold: pontos<PontoManifold>(x.manifold, 5),
    vacuometro: pontos<PontoVacuometro>(x.vacuometro, 4),
    avisos: verificacoes(x.avisos),
    camara: Array.isArray(x.camara)
      ? x.camara.filter((p): p is [number, number] => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && typeof p[1] === 'number')
      : [],
  };
}

/** Lista guardada, da mais nova para a mais antiga; ignora o que não for uma gravação. */
export function lerListaGravacoes(s: string | null): Gravacao[] {
  let x: unknown = null;
  try { x = s ? JSON.parse(s) : null; } catch { return []; }
  if (!Array.isArray(x)) return [];
  return x.map(lerGravacao).filter((g): g is Gravacao => g !== null).sort((a, b) => b.inicio - a.inicio);
}

/** Guarda a gravação na lista (troca a de mesmo id); da mais nova para a mais antiga. */
export function guardarGravacao(lista: readonly Gravacao[], g: Gravacao): Gravacao[] {
  return [g, ...lista.filter((x) => x.id !== g.id)].sort((a, b) => b.inicio - a.inicio);
}

/* ---------- Números e texto ---------- */

/** psig na unidade do app. */
export function psiPara(v: number | null, u: UnidadePressao): number | null {
  if (v === null) return null;
  const f = UNIDADES.find((x) => x.id === u)?.kPaPorUnidade ?? 6.894757;
  return (v * 6.894757) / f;
}

export const casasDaUnidade = (u: UnidadePressao) => (u === 'kPa' ? 0 : u === 'psig' ? 1 : 2);

export interface Faixa { menor: number; maior: number; ultimo: number }

/** Menor, maior e último valor de uma coluna (ignora vazios). */
export function faixa(valores: readonly (number | null)[]): Faixa | null {
  const v = valores.filter((x): x is number => x !== null);
  if (v.length === 0) return null;
  return { menor: Math.min(...v), maior: Math.max(...v), ultimo: v[v.length - 1] };
}

export function fmtDuracao(s: number): string {
  const min = Math.floor(s / 60);
  if (min < 1) return `${Math.round(s)} s`;
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

const n = (v: number | null, casas = 1) => (v === null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }));

function dataHora(ms: number): string {
  return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** Gás da gravação em texto: "R-404A" ou "R-402B (escolhido à mão; manifold em R-404A)". Vazio se não se sabe. */
export function gasDaGravacao(g: Gravacao): string {
  if (!g.fluidoManual) return g.fluido ? nomeDoGas(g.fluido) : '';
  const outro = g.fluido && idDoFluido(g.fluido) !== g.fluidoManual ? `; manifold em ${nomeDoGas(g.fluido)}` : '';
  return `${nomeDoGas(g.fluidoManual)} (escolhido à mão${outro})`;
}

/** Resumo para mandar por WhatsApp ou guardar numa nota. */
export function textoDaGravacao(g: Gravacao, u: UnidadePressao): string {
  const rot = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  const c = casasDaUnidade(u);
  const linhas = [`*Gravação dos instrumentos${g.obs.trim() ? `: ${g.obs.trim()}` : ''}*`, `${dataHora(g.inicio)} · ${fmtDuracao(duracaoS(g))}`];
  const pr = (f: Faixa | null) => (f ? `${n(psiPara(f.menor, u), c)} a ${n(psiPara(f.maior, u), c)} ${rot} (última ${n(psiPara(f.ultimo, u), c)})` : '—');
  const tp = (f: Faixa | null) => (f ? `${n(f.menor)} a ${n(f.maior)} °C (última ${n(f.ultimo)})` : '—');
  if (g.manifold.length > 0) {
    linhas.push('', `*Manifold*${gasDaGravacao(g) ? ` · ${gasDaGravacao(g)}` : ''} · ${g.manifold.length} leituras`);
    linhas.push(`Baixa: ${pr(faixa(g.manifold.map((p) => p[1])))}`);
    linhas.push(`Alta: ${pr(faixa(g.manifold.map((p) => p[2])))}`);
    const tb = faixa(g.manifold.map((p) => p[3])), ta = faixa(g.manifold.map((p) => p[4]));
    if (tb) linhas.push(`Pinça de baixa: ${tp(tb)}`);
    if (ta) linhas.push(`Pinça de alta: ${tp(ta)}`);
  }
  if (g.vacuometro.length > 0) {
    const v = faixa(g.vacuometro.map((p) => p[1]));
    linhas.push('', `*Vacuômetro* · ${g.vacuometro.length} leituras`);
    linhas.push(v ? `Vácuo: menor ${n(v.menor, 0)} µ, último ${n(v.ultimo, 0)} µ` : 'Vácuo: acima de 20.000 µ o tempo todo');
    const ar = faixa(g.vacuometro.map((p) => p[3]));
    if (ar) linhas.push(`Ar: ${tp(ar)}`);
  }
  if (g.camara.length > 0) {
    const f = faixa(g.camara.map((p) => p[1]));
    linhas.push('', `*Câmara (anotada)* · ${g.camara.length} ${g.camara.length === 1 ? 'anotação' : 'anotações'}`);
    linhas.push(`Temperatura: ${tp(f)}`);
  }
  const comAviso = g.avisos.filter((v) => v.itens.some((i) => i.nivel !== 'ok'));
  if (comAviso.length > 0) {
    linhas.push('', '*Possíveis problemas (verificação a cada 5 min)*');
    for (const v of comAviso) {
      const hora = new Date(g.inicio + v.t * 1000).toLocaleTimeString('pt-BR', { timeStyle: 'short' });
      for (const i of v.itens) if (i.nivel !== 'ok') linhas.push(`${hora} ${i.nivel === 'problema' ? '❗' : '⚠️'} ${i.texto}`);
    }
  }
  return linhas.join('\n');
}

/** Uma linha do datalog: tudo o que foi coletado naquele segundo (manifold, vacuômetro e a câmara anotada à mão). */
export interface LinhaDatalog {
  /** Segundos desde o início da gravação. */
  s: number;
  baixa: number | null;
  alta: number | null;
  pincaBaixa: number | null;
  pincaAlta: number | null;
  microns: number | null;
  aguaVac: number | null;
  arVac: number | null;
  camara: number | null;
}

/**
 * Junta os três registros numa tabela só, uma linha por segundo em que alguma coisa foi coletada, do segundo 0 ao fim.
 * Os pontos do manifold e do vacuômetro que caem no mesmo segundo ficam na mesma linha.
 */
export function datalogDaGravacao(g: Gravacao): LinhaDatalog[] {
  const mapa = new Map<number, LinhaDatalog>();
  const linha = (t: number): LinhaDatalog => {
    const s = Math.max(0, Math.round(t));
    let l = mapa.get(s);
    if (!l) { l = { s, baixa: null, alta: null, pincaBaixa: null, pincaAlta: null, microns: null, aguaVac: null, arVac: null, camara: null }; mapa.set(s, l); }
    return l;
  };
  for (const p of g.manifold) { const l = linha(p[0]); l.baixa = p[1]; l.alta = p[2]; l.pincaBaixa = p[3]; l.pincaAlta = p[4]; }
  for (const p of g.vacuometro) { const l = linha(p[0]); l.microns = p[1]; l.aguaVac = p[2]; l.arVac = p[3]; }
  for (const p of g.camara) linha(p[0]).camara = p[1];
  return [...mapa.values()].sort((a, b) => a.s - b.s);
}

/** mm:ss (ou h:mm:ss) de um tempo em segundos. */
export function fmtRelogio(s: number): string {
  const t = Math.max(0, Math.round(s));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), seg = t % 60;
  const dois = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${dois(m)}:${dois(seg)}` : `${dois(m)}:${dois(seg)}`;
}

/** Colunas do datalog, na ordem da tabela e do arquivo. */
export function colunasDatalog(u: UnidadePressao, g: Gravacao): { id: keyof LinhaDatalog; titulo: string; casas: number; conv?: (v: number) => number }[] {
  const rot = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  const todas: { id: keyof LinhaDatalog; titulo: string; casas: number; conv?: (v: number) => number; tem: boolean }[] = [
    { id: 'baixa', titulo: `Baixa (${rot})`, casas: casasDaUnidade(u), conv: (v) => psiPara(v, u)!, tem: g.manifold.length > 0 },
    { id: 'alta', titulo: `Alta (${rot})`, casas: casasDaUnidade(u), conv: (v) => psiPara(v, u)!, tem: g.manifold.length > 0 },
    { id: 'pincaBaixa', titulo: 'Pinça baixa (°C)', casas: 1, tem: g.manifold.length > 0 },
    { id: 'pincaAlta', titulo: 'Pinça alta (°C)', casas: 1, tem: g.manifold.length > 0 },
    { id: 'microns', titulo: 'Vácuo (µ)', casas: 0, tem: g.vacuometro.length > 0 },
    { id: 'aguaVac', titulo: 'Evap. água (°C)', casas: 1, tem: g.vacuometro.length > 0 },
    { id: 'arVac', titulo: 'Ar vacuômetro (°C)', casas: 1, tem: g.vacuometro.length > 0 },
    { id: 'camara', titulo: 'Câmara (°C)', casas: 1, tem: g.camara.length > 0 },
  ];
  return todas.filter((c) => c.tem).map(({ tem: _t, ...c }) => c);
}

/** Todo o datalog como texto para planilha: uma linha por segundo, separada por ponto e vírgula, com vírgula decimal. */
export function tabelaDaGravacao(g: Gravacao, u: UnidadePressao): string {
  const cols = colunasDatalog(u, g);
  const hora = (s: number) => new Date(g.inicio + s * 1000).toLocaleTimeString('pt-BR');
  const cel = (v: number | null, casas: number, conv?: (x: number) => number) => (v === null ? '' : (conv ? conv(v) : v).toFixed(casas).replace('.', ','));
  const linhas = [['Tempo', 'Hora', ...cols.map((c) => c.titulo)].join(';')];
  for (const l of datalogDaGravacao(g)) linhas.push([fmtRelogio(l.s), hora(l.s), ...cols.map((c) => cel(l[c.id] as number | null, c.casas, c.conv))].join(';'));
  return linhas.join('\n');
}
