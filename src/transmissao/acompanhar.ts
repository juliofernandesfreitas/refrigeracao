/**
 * Acompanhar outro celular dentro do app: recebe a transmissão e entrega as leituras como se fossem dos instrumentos daqui.
 * Não conhece o Firebase nem as telas (recebe os dois), para testar sem rede.
 */
import type { FuncaoAlicate, LeituraAlicate, VisorAlicate } from '../bluetooth/cms061';
import type { LeituraElitech } from '../bluetooth/elitech';
import type { LeituraTesto } from '../bluetooth/testo552';
import { codigoValido } from './link';
import { VALE_MS, VIVA_MS } from './pagina/estado';

/** `quando`: hora da medição no relógio deste celular (ms). 'sem' = ligado lá, mas sem medição que valha. */
export type Recebida<L> = { estado: 'lendo'; leitura: L; quando: number } | { estado: 'sem' } | { estado: 'parado' };
export interface Recebidas { manifold: Recebida<LeituraElitech>; vacuometro: Recebida<LeituraTesto>; alicate: Recebida<LeituraAlicate>; altitude: number | null }
type Nome = 'manifold' | 'vacuometro' | 'alicate';
const NOMES: readonly Nome[] = ['manifold', 'vacuometro', 'alicate'];

export interface Leitor {
  ouvir(codigo: string, f: { dados: (s: { expira: number; leitura: unknown }) => void; fim: () => void; conexao: (c: boolean) => void }): () => void;
  /** Hora do servidor (ms). */
  agora(): number;
  /** Larga a conexão e abre outra já. */
  reconectar(): void;
}

export interface EstadoAcompanhar {
  fase: 'parada' | 'abrindo' | 'ativa';
  conectado: boolean;
  /** Idade (ms) da medição mais nova quando passou de "ao vivo"; null = em dia ou nada ligado. */
  atraso: number | null;
  aviso: string | null;
  erro: string | null;
}
const PARADA: EstadoAcompanhar = { fase: 'parada', conectado: false, atraso: null, aviso: null, erro: null };

/** Acha o código num link, numa mensagem inteira do WhatsApp ou sozinho. */
export function codigoNoTexto(texto: string): string | null {
  const depois = /#([A-Za-z0-9_-]{22})(?![A-Za-z0-9_-])/.exec(texto)?.[1];
  const so = depois ?? texto.trim();
  return codigoValido(so) ? so : null;
}

/* ---------- O que chega é conferido campo a campo: o link pode ter vindo de qualquer um ---------- */
const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const numero = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const texto = (x: unknown, limite: number) => (typeof x === 'string' ? x.slice(0, limite) : '');
const FUNCOES: readonly FuncaoAlicate[] = ['vdc', 'vac', 'adc', 'aac', 'ohm', 'cap', 'hz', 'duty', 'diodo', 'continuidade', 'ncv', 'osciloscopio', 'outra'];

function visor(x: Record<string, unknown>): VisorAlicate {
  const fator = numero(x.fator), casas = numero(x.casas);
  return {
    funcao: FUNCOES.find((f) => f === x.funcao) ?? 'outra', nome: texto(x.nome, 30), unidade: texto(x.unidade, 6), texto: texto(x.texto, 12) || '—',
    valor: numero(x.valor), fator: fator !== null && fator > 0 ? fator : 1, casas: casas !== null ? Math.min(7, Math.max(0, Math.round(casas))) : 0,
  };
}
const LER = {
  manifold: (x: Record<string, unknown>): LeituraElitech => ({ pBaixa: numero(x.pBaixa), pAlta: numero(x.pAlta), tBaixa: numero(x.tBaixa), tAlta: numero(x.tAlta), fluido: texto(x.fluido, 16) || null }),
  vacuometro: (x: Record<string, unknown>): LeituraTesto => ({ microns: numero(x.microns), tAr: numero(x.tAr), tAgua: numero(x.tAgua), deltaT: numero(x.deltaT), bateria: numero(x.bateria) }),
  alicate: (x: Record<string, unknown>): LeituraAlicate => ({
    ...visor(x), sub: objeto(x.sub) ? visor(x.sub) : null, hold: x.hold === true, rel: x.rel === true, auto: x.auto === true, bateriaFraca: x.bateriaFraca === true,
    min: x.min === true, max: x.max === true, borneErrado: x.borneErrado === true, inrush: x.inrush === true, osciloscopio: x.osciloscopio === true,
  }),
};

export class Acompanhante {
  private s = PARADA;
  private leitor: Leitor | null = null;
  private soltar: (() => void) | null = null;
  private limite: ReturnType<typeof setTimeout> | null = null;
  private vez = 0;
  private expira = 0;
  /** Último pacote que chegou, ou última vez que religou (ms, deste celular). */
  private sinal = 0;
  private em = 0;
  private ligados = new Set<Nome>();
  /** Última medição de cada um, com a hora do servidor. */
  private ultimas = new Map<Nome, { leitura: LeituraElitech | LeituraTesto | LeituraAlicate; medida: number }>();
  private altitude: number | null = null;

  constructor(private op: {
    leitor: () => Promise<Leitor>;
    /** null = parou de acompanhar. */
    entregar: (r: Recebidas | null) => void;
    aoMudar: (s: EstadoAcompanhar) => void;
    limite?: number;
  }) {}

  estado(): EstadoAcompanhar { return this.s; }
  private mudar(p: Partial<EstadoAcompanhar>) { this.s = { ...this.s, ...p }; this.op.aoMudar(this.s); }

  async iniciar(codigo: string): Promise<void> {
    if (this.s.fase !== 'parada') return;
    const vez = ++this.vez;
    this.em = 0;
    this.ligados.clear();
    this.ultimas.clear();
    this.altitude = null;
    this.mudar({ ...PARADA, fase: 'abrindo' });
    this.limite = setTimeout(() => this.parar({ erro: 'Não deu para abrir. Confira a internet deste celular e tente de novo.' }), this.op.limite ?? 15_000);
    try { this.leitor ??= await this.op.leitor(); } catch { if (vez === this.vez) this.parar({ erro: 'Não deu para abrir. Confira a internet deste celular e tente de novo.' }); return; }
    if (vez !== this.vez) return;
    const minha = (f: () => void) => { if (vez === this.vez) f(); };
    const soltar = this.leitor.ouvir(codigo, {
      dados: (d) => minha(() => this.chegou(d)),
      fim: () => minha(() => this.parar(this.s.fase === 'abrindo'
        ? { erro: 'Esse link não abre: a transmissão foi encerrada, o prazo acabou ou o link está incompleto.' }
        : { aviso: 'O outro celular encerrou a transmissão.' })),
      conexao: (conectado) => minha(() => this.mudar({ conectado })),
    });
    // O fim pode ter chegado antes de ouvir() devolver.
    if (vez === this.vez) this.soltar = soltar; else soltar();
  }

  private chegou({ expira, leitura }: { expira: number; leitura: unknown }) {
    this.expira = expira;
    this.sinal = Date.now();
    if (this.limite) { clearTimeout(this.limite); this.limite = null; }
    if (this.s.fase === 'abrindo') this.mudar({ fase: 'ativa' });
    if (objeto(leitura) && typeof leitura.em === 'number' && typeof leitura.json === 'string' && leitura.em > this.em) {
      let p: unknown;
      try { p = JSON.parse(leitura.json); } catch { p = null; }
      if (objeto(p) && p.v === 1) {
        this.em = leitura.em;
        const bruto = objeto(p.bruto) ? p.bruto : {};
        this.ligados.clear();
        for (const n of NOMES) {
          const i = p[n], b = bruto[n];
          if (!objeto(i)) { this.ultimas.delete(n); continue; }
          this.ligados.add(n);
          if (typeof i.idadeMs !== 'number') continue;
          if (!objeto(b)) { this.parar({ erro: 'O outro celular está com o app antigo. Peça para atualizar, ou abra o link no navegador.' }); return; }
          this.ultimas.set(n, { leitura: LER[n](b), medida: leitura.em - Math.max(0, i.idadeMs) });
        }
        this.altitude = numero(bruto.altitude) ?? this.altitude;
      }
    }
    this.passo();
  }

  /** A cada pacote e a cada segundo: entrega o que vale e tira o que ficou velho. */
  passo(): void {
    if (this.s.fase !== 'ativa' || !this.leitor) return;
    const agora = this.leitor.agora();
    if (agora >= this.expira) { this.parar({ aviso: 'O prazo da transmissão acabou.' }); return; }
    // Quem transmite manda ao menos a cada 10 s. Nada em 14: ou parou lá, ou a conexão daqui morreu sem avisar.
    if (Date.now() - this.sinal > 14_000) { this.sinal = Date.now(); this.leitor.reconectar(); }
    const ver = (n: Nome) => {
      if (!this.ligados.has(n)) return { estado: 'parado' } as const;
      const u = this.ultimas.get(n);
      const idade = u ? Math.max(0, agora - u.medida) : Infinity;
      return u && idade <= VALE_MS ? { estado: 'lendo' as const, leitura: u.leitura, quando: Math.round(Date.now() - idade) } : { estado: 'sem' } as const;
    };
    const idades = [...this.ultimas.values()].map((u) => agora - u.medida);
    const menor = this.ligados.size === 0 ? 0 : idades.length ? Math.min(...idades) : Infinity;
    const atraso = menor > VIVA_MS ? menor : null;
    if ((atraso === null) !== (this.s.atraso === null) || (atraso !== null && Math.round(atraso / 1000) !== Math.round((this.s.atraso ?? 0) / 1000))) this.mudar({ atraso });
    this.op.entregar({
      manifold: ver('manifold') as Recebida<LeituraElitech>, vacuometro: ver('vacuometro') as Recebida<LeituraTesto>, alicate: ver('alicate') as Recebida<LeituraAlicate>, altitude: this.altitude,
    });
  }

  parar(p: Partial<EstadoAcompanhar> = {}): void {
    if (this.s.fase === 'parada') return;
    this.vez++;
    if (this.limite) { clearTimeout(this.limite); this.limite = null; }
    this.soltar?.();
    this.soltar = null;
    this.op.entregar(null);
    this.mudar({ ...PARADA, ...p });
  }
}
