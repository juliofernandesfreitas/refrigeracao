/**
 * Os testes de campo do celular, comandados pelo relógio: recebe os comandos, alimenta o motor com as leituras novas dos
 * instrumentos, guarda o andamento e monta o estado que vai no pacote. Formato em relogio/PROTOCOLO.md.
 */
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import { contasDoPainel } from '../bluetooth/painel';
import type { EscolhaFluido } from '../core/fluidoManifold';
import {
  AJUSTES_PADRAO, NOMES_TESTES, TestesCampo,
  type AcaoTeste, type AjustesTestes, type EventoCampo, type NomeTeste, type SituacaoTeste,
} from '../core/testesCampo';

export interface Comando { id: string; t: number; tipo: 'teste' | 'ajustes'; teste?: NomeTeste; acao?: AcaoTeste; ajustes?: AjustesTestes }
export interface EstadoTestesPacote {
  estanqueidade: SituacaoTeste; vacuo: SituacaoTeste;
  ajustes: AjustesTestes;
  eventos: EventoCampo[];
  ultimoComando: { id: string; ok: boolean; motivo?: string } | null;
}

/** Comando mais velho que isto (relógio que voltou ao sinal) não age sozinho. Menor que os 8 s em que o relógio desiste de esperar. */
export const COMANDO_VELHO_MS = 6_000;
const GUARDAR_MS = 10_000;
/** Quantos comandos já atendidos ficam lembrados, para o repetido não agir duas vezes. */
const LEMBRAR_IDS = 20;
const ACOES: readonly unknown[] = ['iniciar', 'pausar', 'retomar', 'zerar'];

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lerJson = (s: string | null): unknown => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const r1 = (x: number | null) => (x === null ? null : Math.round(x * 10) / 10);

/** Devolve só os campos conhecidos, ou null se algum faltar ou não fizer sentido. */
function lerAjustes(x: unknown): AjustesTestes | null {
  if (!objeto(x)) return null;
  const saida: Record<string, unknown> = {};
  for (const [k, padrao] of Object.entries(AJUSTES_PADRAO)) {
    const v = x[k];
    if (typeof v !== typeof padrao || (typeof v === 'number' && !Number.isFinite(v))) return null;
    if (k.endsWith('DuracaoMin') && !((v as number) >= 1 && (v as number) <= 24 * 60)) return null;
    if (k === 'estanqLado' && v !== 'HP' && v !== 'LP') return null;
    saida[k] = v;
  }
  return saida as unknown as AjustesTestes;
}

function lerComando(json: string): Comando | null {
  const c = lerJson(json);
  if (!objeto(c) || typeof c.id !== 'string' || !c.id || typeof c.t !== 'number' || !Number.isFinite(c.t)) return null;
  if (c.tipo === 'teste') {
    if (!NOMES_TESTES.includes(c.teste as NomeTeste) || !ACOES.includes(c.acao)) return null;
    return { id: c.id, t: c.t, tipo: 'teste', teste: c.teste as NomeTeste, acao: c.acao as AcaoTeste, ajustes: lerAjustes(c.ajustes) ?? undefined };
  }
  const ajustes = c.tipo === 'ajustes' ? lerAjustes(c.ajustes) : null;
  return ajustes && { id: c.id, t: c.t, tipo: 'ajustes', ajustes };
}

export class ControleTestes {
  private motor: TestesCampo;
  private ajustes: AjustesTestes = AJUSTES_PADRAO;
  private ultimo: EstadoTestesPacote['ultimoComando'] = null;
  private ids: string[] = [];
  /** Hora (do relógio) dos ajustes em uso. */
  private ajustesDe = 0;
  private quandoManifold: number | null = null;
  private quandoVacuometro: number | null = null;
  private assinatura: string;
  private guardouEm = 0;

  constructor(private guardar: (json: string) => void, guardado: string | null) {
    const g = lerJson(guardado);
    let motor: string | null = null;
    if (objeto(g)) {
      this.ajustes = lerAjustes(g.ajustes) ?? AJUSTES_PADRAO;
      if (Array.isArray(g.ids)) this.ids = g.ids.filter((x): x is string => typeof x === 'string').slice(0, LEMBRAR_IDS);
      if (typeof g.motor === 'string') motor = g.motor;
    }
    this.motor = new TestesCampo(this.ajustes, motor);
    this.assinatura = this.assinar();
  }

  manifold(s: SituacaoAoVivo, cfg: EscolhaFluido & { altitude: number }): void {
    if (s.estado !== 'lendo' && !s.reconectando) this.motor.rearmarAlarmes();
    if (s.estado !== 'lendo' || !s.leitura || s.quando === null || s.quando === this.quandoManifold) return;
    this.quandoManifold = s.quando;
    const c = contasDoPainel(s.leitura, cfg, 'psig', cfg.altitude);
    this.motor.leitura({ hp: s.leitura.pAlta, lp: s.leitura.pBaixa, sh: c.sa, sc: c.sr }, s.quando);
    this.salvar(s.quando);
  }

  vacuometro(s: SituacaoVacuometro): void {
    if (s.estado !== 'lendo' || !s.leitura || s.quandoVacuo === null || s.quandoVacuo === this.quandoVacuometro) return;
    this.quandoVacuometro = s.quandoVacuo;
    this.motor.leitura({ micron: s.leitura.microns }, s.quandoVacuo);
    this.salvar(s.quandoVacuo);
  }

  receber(json: string, agora: number): void {
    const c = lerComando(json);
    if (!c || this.ids.includes(c.id)) return;
    this.ids = [c.id, ...this.ids].slice(0, LEMBRAR_IDS);
    let r: { ok: boolean; motivo?: string } = { ok: true };
    // O relógio é o dono dos ajustes: valem mesmo atrasados. O teste, não: ninguém está mais olhando.
    if (c.tipo === 'ajustes') this.ajustar(c);
    else if (agora - c.t > COMANDO_VELHO_MS) r = { ok: false, motivo: 'Comando atrasado' };
    else { this.ajustar(c); r = this.motor.agir(c.teste!, c.acao!, agora); }
    this.ultimo = { id: c.id, ...r };
    this.salvar(agora);
  }

  /** Mensagens podem chegar fora de ordem: ajuste mais velho não desfaz o mais novo (salvo se o relógio acertou a hora). */
  private ajustar(c: Comando) {
    if (!c.ajustes || (c.t < this.ajustesDe && this.ajustesDe - c.t < 60_000)) return;
    this.ajustesDe = c.t;
    this.ajustes = c.ajustes;
    this.motor.mudarAjustes(c.ajustes);
  }

  tique(agora: number): void { this.motor.tique(agora); this.salvar(agora); }
  algumRodando(): boolean { return this.motor.algumRodando(); }

  estado(agora: number): EstadoTestesPacote {
    const s = (n: NomeTeste) => { const x = this.motor.situacao(n, agora); return { ...x, inicial: r1(x.inicial), atual: r1(x.atual) }; };
    return {
      estanqueidade: s('estanqueidade'), vacuo: s('vacuo'),
      ajustes: this.ajustes, eventos: this.motor.eventos(), ultimoComando: this.ultimo,
    };
  }

  /** O que, mudando, precisa ir para o armazenamento na hora. */
  private assinar(): string {
    return [...NOMES_TESTES.map((n) => this.motor.situacao(n, 0).estado), this.motor.eventos()[0]?.id, this.ids[0]].join('|');
  }

  private salvar(agora: number) {
    const a = this.assinar();
    if (a === this.assinatura && !(this.motor.algumRodando() && agora - this.guardouEm >= GUARDAR_MS)) return;
    this.assinatura = a;
    this.guardouEm = agora;
    try { this.guardar(JSON.stringify({ ajustes: this.ajustes, ids: this.ids, motor: this.motor.guardar() })); } catch { /* sem espaço: o teste segue na memória */ }
  }
}
