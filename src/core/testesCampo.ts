/**
 * Testes de campo (estanqueidade e vácuo) e alarmes, rodando no celular. O relógio só mostra
 * o que sai daqui e manda comandos. Regra principal: teste nenhum é aprovado sem medição. Leitura que falta vira
 * falha; falha demais, ou leitura que não volta no fim, dá "inconclusivo".
 * O tempo vem de fora, para dar para testar. Textos, limites e chaves dos eventos: os mesmos do app do relógio.
 */
export type NomeTeste = 'estanqueidade' | 'vacuo';
export type EstadoTeste = 'pronto' | 'rodando' | 'pausado' | 'aprovado' | 'reprovado' | 'inconclusivo';
export interface AjustesTestes {
  alertasAtivos: boolean; hpMax: number; lpMin: number; shMin: number; shMax: number; scMin: number; scMax: number;
  estanqLimite: number; estanqDuracaoMin: number; estanqLado: 'HP' | 'LP';
  vacuoMeta: number; vacuoRegressivo: boolean; vacuoDuracaoMin: number;
}
export interface SituacaoTeste {
  estado: EstadoTeste;
  /** De onde vem a leitura do teste (não muda se trocarem o lado no meio). */
  canal: Canal;
  inicio: number | null;
  /** Tempo de teste, sem as pausas; para na duração escolhida. */
  decorridoMs: number;
  inicial: number | null;
  atual: number | null;
  semLeitura: boolean;
  falhas: number;
  falhaMs: number;
  maiorFalhaMs: number;
}
export interface EventoCampo {
  id: string; chave: string; nivel: 'Perigo' | 'Aviso' | 'Info' | 'Ok'; titulo: string; detalhe: string; momento: number;
  valor?: string; limite?: string;
}
export interface LeituraCampo { hp: number | null; lp: number | null; sh: number | null; sc: number | null; micron: number | null }
export type AcaoTeste = 'iniciar' | 'pausar' | 'retomar' | 'zerar';

export const NOMES_TESTES: readonly NomeTeste[] = ['estanqueidade', 'vacuo'];
export const AJUSTES_PADRAO: AjustesTestes = {
  alertasAtivos: true, hpMax: 450, lpMin: 20, shMin: 3, shMax: 15, scMin: 2, scMax: 12,
  estanqLimite: 5, estanqDuracaoMin: 15, estanqLado: 'HP',
  vacuoMeta: 500, vacuoRegressivo: true, vacuoDuracaoMin: 30,
};

/** Mais que isto sem leitura nova é falha. */
export const FALHA_MS = 5000;
/** No fim do teste, quanto espera a leitura voltar. */
export const ESPERA_FIM_MS = 120_000;
/** Falhas acima desta parte da duração: inconclusivo. */
export const FALHA_MAXIMA = 0.1;
const MAX_EVENTOS = 10;
/** O mesmo alarme avisa no máximo uma vez neste tempo. */
const REPETIR_ALARME_MS = 60_000;

type Canal = 'hp' | 'lp' | 'micron';
const SIGLA: Record<NomeTeste, string> = { estanqueidade: 'estanq', vacuo: 'vacuo' };

interface Teste {
  estado: EstadoTeste;
  /** De onde vem a leitura; fica preso ao do início, para trocar o lado no meio não misturar pressões. */
  canal: Canal;
  inicio: number | null;
  /** Tempo já somado antes da última retomada. */
  acumulado: number;
  /** Quando começou ou retomou; null parado. */
  desde: number | null;
  inicial: number | null;
  atual: number | null;
  /** Última leitura de verdade. */
  leituraEm: number | null;
  /** De onde se mede a falta de leitura: a última leitura ou a retomada. */
  marco: number;
  falhas: number;
  falhaMs: number;
  maiorFalhaMs: number;
  /** Já avisou a queda (estanqueidade) ou a meta (vácuo). */
  avisou: boolean;
}

const testeNovo = (canal: Canal): Teste => ({
  estado: 'pronto', canal, inicio: null, acumulado: 0, desde: null, inicial: null, atual: null, leituraEm: null, marco: 0,
  falhas: 0, falhaMs: 0, maiorFalhaMs: 0, avisou: false,
});

const um = (x: number) => x.toFixed(1).replace('.', ',');

/* ---------- Conferência do que estava guardado ---------- */
const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const numero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const numeroOuNulo = (x: unknown) => x === null || numero(x);
const ESTADOS: readonly unknown[] = ['pronto', 'rodando', 'pausado', 'aprovado', 'reprovado', 'inconclusivo'];

function testeValido(x: unknown): x is Teste {
  return objeto(x) && ESTADOS.includes(x.estado) && ['hp', 'lp', 'micron'].includes(x.canal as string)
    && [x.acumulado, x.marco, x.falhas, x.falhaMs, x.maiorFalhaMs].every(numero)
    && [x.inicio, x.desde, x.inicial, x.atual, x.leituraEm].every(numeroOuNulo) && typeof x.avisou === 'boolean'
    && (x.estado !== 'rodando' || x.desde !== null);
}
const eventoValido = (x: unknown): x is EventoCampo =>
  objeto(x) && [x.id, x.chave, x.nivel, x.titulo, x.detalhe].every((s) => typeof s === 'string') && numero(x.momento);

export class TestesCampo {
  private testes: Record<NomeTeste, Teste> = { estanqueidade: testeNovo('hp'), vacuo: testeNovo('micron') };
  private lista: EventoCampo[] = [];
  /** Alarmes que já estão fora do limite (só avisa ao entrar). */
  private ativas = new Set<string>();
  private avisadoEm: Record<string, number> = {};
  /** Última notícia de cada canal, com ou sem valor. */
  private canais: Partial<Record<Canal, { valor: number | null; quando: number }>> = {};

  constructor(private ajustes: AjustesTestes, guardado?: string | null) {
    let g: unknown = null;
    try { g = guardado ? JSON.parse(guardado) : null; } catch { /* estragado: começa do zero */ }
    if (!objeto(g)) return;
    for (const n of NOMES_TESTES) {
      const t = objeto(g.testes) ? g.testes[n] : null;
      if (testeValido(t)) this.testes[n] = { ...t };
    }
    if (Array.isArray(g.eventos)) this.lista = g.eventos.filter(eventoValido).slice(0, MAX_EVENTOS);
    // Os alarmes ativos não voltam: não se sabe o que houve com o app fechado, e o que continua fora avisa de novo.
  }

  /** Só os instrumentos com leitura nova; campo ausente = nada chegou, null = chegou sem valor. */
  leitura(l: Partial<LeituraCampo>, agora: number): void {
    for (const canal of ['hp', 'lp', 'micron'] as const) {
      const valor = l[canal];
      if (valor === undefined) continue;
      this.canais[canal] = { valor, quando: agora };
      if (valor === null) continue;
      for (const n of NOMES_TESTES) if (this.testes[n].canal === canal) this.medir(n, valor, agora);
    }
    this.alarmes(l, agora);
    this.tique(agora);
  }

  /** Outra conexão pode ser outra máquina: o que estiver fora do limite nela avisa de novo. */
  rearmarAlarmes(): void { this.ativas.clear(); this.avisadoEm = {}; }

  tique(agora: number): void { for (const n of NOMES_TESTES) this.conferir(n, agora); }

  agir(teste: NomeTeste, acao: AcaoTeste, agora: number): { ok: boolean; motivo?: string } {
    // Um teste que já deveria ter terminado termina antes de aceitar o comando.
    this.conferir(teste, agora);
    const t = this.testes[teste];
    if (acao === 'zerar') { this.testes[teste] = testeNovo(this.canalDe(teste)); return { ok: true }; }
    if (acao === 'iniciar') {
      if (t.estado === 'rodando' || t.estado === 'pausado') return { ok: false, motivo: 'O teste já começou' };
      const canal = this.canalDe(teste);
      const c = this.canais[canal];
      const valor = c && agora - c.quando <= FALHA_MS ? c.valor : null;
      // O cronômetro do vácuo não dá resultado: pode andar sem leitura.
      if (valor === null && !this.semFim(teste)) return { ok: false, motivo: canal !== 'micron' ? 'Sem leitura de pressão' : c && agora - c.quando <= FALHA_MS ? 'Vácuo acima da faixa do vacuômetro' : 'Sem leitura do vacuômetro' };
      this.testes[teste] = {
        ...testeNovo(canal), estado: 'rodando', inicio: agora, desde: agora, marco: agora, inicial: valor, atual: valor,
        leituraEm: valor === null ? null : c!.quando,
      };
      this.conferir(teste, agora);
      return { ok: true };
    }
    if (acao === 'pausar') {
      if (t.estado !== 'rodando') return { ok: false, motivo: 'O teste não está rodando' };
      if (agora >= this.fim(teste)) return { ok: false, motivo: 'Tempo encerrado, esperando a leitura' };
      this.somarFalha(t, agora);
      this.parar(teste, 'pausado', agora);
      return { ok: true };
    }
    if (t.estado !== 'pausado') return { ok: false, motivo: 'O teste não está pausado' };
    t.estado = 'rodando'; t.desde = agora; t.marco = agora;
    return { ok: true };
  }

  mudarAjustes(a: AjustesTestes): void { this.ajustes = a; }

  situacao(teste: NomeTeste, agora: number): SituacaoTeste {
    const t = this.testes[teste];
    return {
      estado: t.estado, canal: t.canal, inicio: t.inicio, decorridoMs: Math.min(this.decorrido(t, agora), this.duracao(teste)),
      inicial: t.inicial, atual: t.atual, semLeitura: t.estado === 'rodando' && agora - t.marco > FALHA_MS,
      falhas: t.falhas, falhaMs: t.falhaMs, maiorFalhaMs: t.maiorFalhaMs,
    };
  }

  /** Os 10 mais novos, o mais novo primeiro. */
  eventos(): EventoCampo[] { return [...this.lista]; }
  algumRodando(): boolean { return NOMES_TESTES.some((n) => this.testes[n].estado === 'rodando'); }
  guardar(): string { return JSON.stringify({ testes: this.testes, eventos: this.lista }); }

  /* ---------- Contas ---------- */
  private canalDe(n: NomeTeste): Canal { return n !== 'estanqueidade' ? 'micron' : this.ajustes.estanqLado === 'LP' ? 'lp' : 'hp'; }
  /** Vácuo no modo cronômetro: anda até o técnico parar. */
  private semFim(n: NomeTeste) { return n === 'vacuo' && !this.ajustes.vacuoRegressivo; }
  private duracao(n: NomeTeste): number {
    const a = this.ajustes;
    if (this.semFim(n)) return Infinity;
    return 60_000 * (n === 'estanqueidade' ? a.estanqDuracaoMin : a.vacuoDuracaoMin);
  }
  private decorrido(t: Teste, agora: number) { return t.acumulado + (t.desde === null ? 0 : Math.max(0, agora - t.desde)); }
  /** Hora em que o tempo do teste acaba. */
  private fim(n: NomeTeste) { const t = this.testes[n]; return (t.desde ?? 0) + this.duracao(n) - t.acumulado; }

  private parar(n: NomeTeste, estado: EstadoTeste, agora: number) {
    const t = this.testes[n];
    t.acumulado = Math.min(this.decorrido(t, agora), this.duracao(n));
    t.desde = null;
    t.estado = estado;
  }

  /** Fecha o buraco desde a última leitura; conta inteiro quando passa do tolerado. */
  private somarFalha(t: Teste, ate: number) {
    const buraco = ate - t.marco;
    t.marco = ate;
    if (buraco <= FALHA_MS) return;
    t.falhas++;
    t.falhaMs += buraco;
    t.maiorFalhaMs = Math.max(t.maiorFalhaMs, buraco);
  }

  private medir(n: NomeTeste, valor: number, agora: number) {
    const t = this.testes[n];
    if (t.estado !== 'rodando') return;
    // Voltou tarde demais: esta leitura já não vale para o teste.
    if (agora >= this.fim(n) + ESPERA_FIM_MS) return;
    this.somarFalha(t, agora);
    t.atual = valor;
    t.leituraEm = agora;
    t.inicial ??= valor;
    if (n === 'estanqueidade' && !t.avisou && this.caiuDemais(t)) {
      t.avisou = true;
      this.publicar('estanq.queda', 'Perigo', 'Queda de pressão', `ΔP: ${um(valor - t.inicial)} psi`, agora);
    }
    if (n === 'vacuo' && !t.avisou && valor <= this.ajustes.vacuoMeta) {
      t.avisou = true;
      this.publicar('vacuo.meta', 'Info', 'Vácuo atingido', `${Math.trunc(valor)} mícron`, agora);
    }
  }

  private caiuDemais(t: Teste) { return t.atual !== null && t.inicial !== null && t.inicial - t.atual > this.ajustes.estanqLimite; }

  /** Fim do teste: julga com leitura recente, espera por ela ou desiste. */
  private conferir(n: NomeTeste, agora: number) {
    const t = this.testes[n];
    if (t.estado !== 'rodando') return;
    const fim = this.fim(n);
    if (agora < fim) return;
    if (t.leituraEm !== null && agora - t.leituraEm <= FALHA_MS && t.atual !== null) this.julgar(n, agora);
    else if (agora >= fim + ESPERA_FIM_MS) {
      this.somarFalha(t, fim + ESPERA_FIM_MS);
      // Pressão que já caiu além do limite não volta sozinha: a última leitura basta para reprovar.
      // Vácuo acima da meta há tempos não prova nada: ele podia ter chegado depois.
      if (n === 'estanqueidade' && this.caiuDemais(t)) this.julgar(n, agora);
      else this.inconclusivo(n, agora);
    }
  }

  private julgar(n: NomeTeste, agora: number) {
    const t = this.testes[n];
    const a = this.ajustes;
    const atual = t.atual!;
    const reprovou = n === 'estanqueidade' ? this.caiuDemais(t) : atual > a.vacuoMeta;
    if (!reprovou && t.falhaMs > this.duracao(n) * FALHA_MAXIMA) { this.inconclusivo(n, agora); return; }
    this.parar(n, reprovou ? 'reprovado' : 'aprovado', agora);
    const delta = atual - (t.inicial ?? atual);
    if (n === 'estanqueidade') this.publicar('estanq.fim', reprovou ? 'Perigo' : 'Ok', reprovou ? 'Estanqueidade reprovada' : 'Estanqueidade aprovada', `ΔP: ${um(delta)} psi`, agora);
    else this.publicar('vacuo.fim', reprovou ? 'Aviso' : 'Ok', 'Evacuação concluída', `${Math.trunc(atual)} mícron · meta ${Math.trunc(a.vacuoMeta)}`, agora);
  }

  private inconclusivo(n: NomeTeste, agora: number) {
    this.parar(n, 'inconclusivo', agora);
    this.publicar(`${SIGLA[n]}.inconclusivo`, 'Aviso', 'Teste inconclusivo', `Faltou leitura por ${Math.round(this.testes[n].falhaMs / 1000)} s`, agora);
  }

  /* ---------- Alarmes ---------- */
  private alarmes(l: Partial<LeituraCampo>, agora: number) {
    const a = this.ajustes;
    if (!a.alertasAtivos) { this.ativas.clear(); return; }
    const checar = (chave: string, valor: number | null | undefined, maximo: boolean, limite: number, nivel: EventoCampo['nivel'], titulo: string, unidade: string, sigla = '') => {
      if (valor == null) return;
      const fora = maximo ? valor > limite : valor < limite;
      if (this.ativas.has(chave)) {
        // Só rearma depois de voltar com folga: leitura tremendo em cima do limite não fica avisando.
        const folga = unidade === 'K' ? 0.5 : Math.max(1, Math.abs(limite) * 0.02);
        if (maximo ? valor < limite - folga : valor > limite + folga) this.ativas.delete(chave);
        return;
      }
      if (!fora || agora - (this.avisadoEm[chave] ?? -Infinity) < REPETIR_ALARME_MS) return;
      this.ativas.add(chave);
      this.avisadoEm[chave] = agora;
      const v = `${um(valor)} ${unidade}`;
      this.publicar(chave, nivel, titulo, sigla + v, agora, { valor: v, limite: `${maximo ? 'limite' : 'mín.'}: ${um(limite)}` });
    };
    checar('hpMax', l.hp, true, a.hpMax, 'Perigo', 'Pressão alta (HP)', 'psi');
    checar('lpMin', l.lp, false, a.lpMin, 'Aviso', 'Pressão baixa (LP)', 'psi');
    checar('shMin', l.sh, false, a.shMin, 'Aviso', 'Superaquecimento baixo', 'K', 'SH: ');
    checar('shMax', l.sh, true, a.shMax, 'Aviso', 'Superaquecimento alto', 'K', 'SH: ');
    checar('scMin', l.sc, false, a.scMin, 'Aviso', 'Sub-resfriamento baixo', 'K', 'SC: ');
    checar('scMax', l.sc, true, a.scMax, 'Aviso', 'Sub-resfriamento alto', 'K', 'SC: ');
  }

  private publicar(chave: string, nivel: EventoCampo['nivel'], titulo: string, detalhe: string, momento: number, extra: Partial<EventoCampo> = {}) {
    this.lista = [{ id: `${chave}-${momento}`, chave, nivel, titulo, detalhe, momento, ...extra }, ...this.lista];
    if (this.lista.length <= MAX_EVENTOS) return;
    // Sai o alarme mais velho antes de um resultado de teste (chave com ponto): o relógio pode ainda não ter visto o resultado.
    const alarme = this.lista.findLastIndex((e) => !e.chave.includes('.'));
    this.lista.splice(alarme > 0 ? alarme : MAX_EVENTOS, 1);
  }
}
