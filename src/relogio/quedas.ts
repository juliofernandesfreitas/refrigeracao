/**
 * Registro das quedas de sinal, para descobrir por que caem: do instrumento para o celular (percebidas aqui) e do
 * celular para o relógio (percebidas pelo relógio, que manda quando o sinal volta). Formato em relogio/PROTOCOLO.md.
 */
import type { EstadoAoVivo } from '../bluetooth/manifoldAoVivo';

export interface Queda {
  id: string;
  trecho: 'instrumento-celular' | 'celular-relogio';
  caminho: 'bluetooth' | 'internet';
  aparelho?: 'manifold' | 'vacuometro' | 'alicate';
  inicio: number;
  fim: number;
}

export const NOME_TRECHO: Record<Queda['trecho'], string> = { 'instrumento-celular': 'Instrumento → celular', 'celular-relogio': 'Celular → relógio' };
const NOME_APARELHO = { manifold: 'Manifold', vacuometro: 'Vacuômetro', alicate: 'Alicate' };

const GUARDA = 500;
/** Mais de 5 s sem leitura é queda (o mesmo limite dos testes); mais de 2 h é aparelho desligado. */
const QUEDA_MS = 5000;
const DESLIGADO_MS = 2 * 3_600_000;

/** Junta sem repetir; as mais novas primeiro, no máximo 500. */
export function juntarQuedas(atuais: Queda[], novas: Queda[]): Queda[] {
  const porId = new Map([...atuais, ...novas].map((q) => [q.id, q]));
  return [...porId.values()].sort((a, b) => b.inicio - a.inicio).slice(0, GUARDA);
}

export function resumoQuedas(q: Queda[], desde: number): { trecho: Queda['trecho']; vezes: number; totalMs: number; maiorMs: number }[] {
  return (Object.keys(NOME_TRECHO) as Queda['trecho'][]).map((trecho) => {
    const ms = q.filter((x) => x.trecho === trecho && x.fim > desde).map((x) => x.fim - x.inicio);
    return { trecho, vezes: ms.length, totalMs: ms.reduce((a, b) => a + b, 0), maiorMs: Math.max(0, ...ms) };
  }).filter((r) => r.vezes > 0);
}

/** Planilha separada por ";" (Excel em português), hora do celular. */
export function quedasEmCsv(q: Queda[]): string {
  const hora = (t: number) => new Date(t).toLocaleString('pt-BR').replace(',', '');
  const linhas = q.map((x) => [
    NOME_TRECHO[x.trecho], x.caminho === 'internet' ? 'Internet' : 'Bluetooth', x.aparelho ? NOME_APARELHO[x.aparelho] : '',
    hora(x.inicio), hora(x.fim), Math.round((x.fim - x.inicio) / 1000),
  ].join(';'));
  // O BOM faz o Excel mostrar os acentos.
  return `\uFEFF${['Trecho;Caminho;Aparelho;Início;Fim;Duração (s)', ...linhas].join('\r\n')}\r\n`;
}

/** Lê a mensagem "/refrigeracao/quedas" do relógio; o que vier estragado fica de fora. */
export function lerQuedasDoRelogio(json: string): Queda[] {
  let lista: unknown;
  try { lista = (JSON.parse(json) as { quedas?: unknown } | null)?.quedas; } catch { return []; }
  if (!Array.isArray(lista)) return [];
  return lista.slice(0, 100).flatMap((x: Partial<Queda> | null): Queda[] => {
    if (!x || typeof x.id !== 'string' || !x.id || (x.caminho !== 'bluetooth' && x.caminho !== 'internet')) return [];
    if (!Number.isFinite(x.inicio) || !Number.isFinite(x.fim) || x.fim! <= x.inicio!) return [];
    return [{ id: x.id, trecho: 'celular-relogio', caminho: x.caminho, inicio: x.inicio!, fim: x.fim! }];
  });
}

/** Percebe a queda entre um instrumento e o celular: a leitura some e volta sem o técnico ter desconectado. */
export class VigiaInstrumento {
  private ultima: number | null = null;
  constructor(private aparelho: NonNullable<Queda['aparelho']>) {}

  olhar(s: { estado: EstadoAoVivo; quando: number | null }): Queda | null {
    if (s.estado === 'parado') { this.ultima = null; return null; }
    if (s.estado !== 'lendo' || s.quando === null) return null;
    const antes = this.ultima;
    this.ultima = s.quando;
    if (antes === null || s.quando - antes <= QUEDA_MS || s.quando - antes > DESLIGADO_MS) return null;
    return { id: `${this.aparelho}-${antes}`, trecho: 'instrumento-celular', caminho: 'bluetooth', aparelho: this.aparelho, inicio: antes, fim: s.quando };
  }
}

const CHAVE = 'refrigeracao.quedas.v1';
let guardadas: Queda[] | null = null;

export function quedasGuardadas(): Queda[] {
  if (!guardadas) {
    try { const l: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); guardadas = Array.isArray(l) ? (l as Queda[]) : []; } catch { guardadas = []; }
  }
  return guardadas;
}

export function anotarQuedas(novas: Queda[]): void {
  if (!novas.length) return;
  guardadas = juntarQuedas(quedasGuardadas(), novas);
  try { localStorage.setItem(CHAVE, JSON.stringify(guardadas)); } catch { /* sem espaço: fica na memória */ }
}
