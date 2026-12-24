/**
 * Leituras do alicate guardadas na memória para o gráfico e a tabela (até 1 hora, ~5 por segundo).
 * Não depende de tela: recebe a leitura e a hora, para testar sem celular.
 */
import { textoDoVisor, type LeituraAlicate } from '../bluetooth/cms061';

export interface PontoAlicate {
  /** Número da leitura, desde a última vez que apagou (1, 2, 3…). */
  n: number;
  /** Hora (ms). */
  t: number;
  /** Valor na unidade sem prefixo, para a linha; null onde a linha se interrompe (OL, Segurar, Pico, sem número). */
  v: number | null;
  /** Função, unidade e número como no visor, para a tabela. */
  nome: string;
  texto: string;
  unidade: string;
  /** Muda quando troca a função ou liga/desliga o Zerar: a linha recomeça. */
  chave: string;
  fator: number;
  casas: number;
}

export const LIMITE_MS = 60 * 60_000;
/** Sem leitura por mais tempo que isso, a linha se interrompe (a conexão caiu). */
export const SALTO_MS = 2000;

export class HistoricoAlicate {
  private lista: PontoAlicate[] = [];
  private n = 0;
  private parado: number | null = null;

  get pontos(): readonly PontoAlicate[] { return this.lista; }
  /** Hora em que pausou; null = guardando. */
  get pausadoEm(): number | null { return this.parado; }

  anotar(l: LeituraAlicate, t: number): void {
    if (this.parado !== null || l.osciloscopio) return;
    this.lista.push({
      n: ++this.n, t, v: l.hold || l.inrush ? null : l.valor, nome: l.nome, texto: textoDoVisor(l), unidade: l.unidade,
      chave: `${l.funcao}${l.rel ? '-rel' : ''}`, fator: l.fator, casas: l.casas,
    });
    // Corta de tempos em tempos, não a cada leitura.
    if (t - this.lista[0].t > LIMITE_MS + 60_000) this.lista = this.lista.filter((p) => t - p.t <= LIMITE_MS);
  }

  pausar(t: number): void { this.parado ??= t; }
  retomar(): void { this.parado = null; }
  apagar(): void { this.lista = []; this.n = 0; }
}

export interface Amostra { t: number; v: number }

/**
 * Trechos contínuos da função atual entre `de` e `ate`, com no máximo ~2 amostras por coluna:
 * a menor e a maior de cada coluna ficam, para o pico não sumir quando a janela é longa.
 */
export function trechosDoGrafico(pontos: readonly PontoAlicate[], de: number, ate: number, colunas: number): Amostra[][] {
  const chave = pontos.at(-1)?.chave;
  let ini = pontos.length;
  // Um ponto antes da janela entra também, para a linha começar na borda.
  while (ini > 0 && pontos[ini - 1].chave === chave) { ini--; if (pontos[ini].t < de) break; }
  const trechos: Amostra[][] = [];
  let atual: Amostra[] = [];
  let anterior = -Infinity;
  const fechar = () => { const a = recortar(reduzir(atual, de, ate, colunas), de, ate); if (a.length) trechos.push(a); atual = []; };
  for (let i = ini; i < pontos.length; i++) {
    const p = pontos[i];
    if (p.v === null || p.t - anterior > SALTO_MS) fechar();
    if (p.v !== null) atual.push({ t: p.t, v: p.v });
    anterior = p.t;
    // Um ponto depois da janela também entra: a linha termina na borda, sem pular a cada leitura.
    if (p.t > ate) break;
  }
  fechar();
  return trechos;
}

/** Corta a linha nas bordas da janela, no ponto em que ela cruza cada uma. */
function recortar(a: Amostra[], de: number, ate: number): Amostra[] {
  const em = (t: number, p: Amostra, q: Amostra): Amostra => ({ t, v: p.v + ((q.v - p.v) * (t - p.t)) / (q.t - p.t) });
  const saida: Amostra[] = [];
  a.forEach((p, i) => {
    const q = a[i - 1];
    if (q && q.t < de && p.t > de) saida.push(em(de, q, p));
    if (p.t >= de && p.t <= ate) saida.push(p);
    if (q && q.t < ate && p.t > ate) saida.push(em(ate, q, p));
  });
  return saida;
}

function reduzir(a: Amostra[], de: number, ate: number, colunas: number): Amostra[] {
  if (a.length <= colunas * 2) return a;
  const passo = (ate - de) / colunas;
  const saida: Amostra[] = [a[0]];
  for (let i = 0; i < a.length;) {
    const col = Math.floor(a[i].t / passo);
    let min = a[i], max = a[i];
    for (; i < a.length && Math.floor(a[i].t / passo) === col; i++) { if (a[i].v < min.v) min = a[i]; if (a[i].v > max.v) max = a[i]; }
    for (const p of min.t < max.t ? [min, max] : min === max ? [min] : [max, min]) if (p.t > saida.at(-1)!.t) saida.push(p);
  }
  const fim = a.at(-1)!;
  if (fim.t > saida.at(-1)!.t) saida.push(fim);
  return saida;
}

const PESOS = [1, 4, 8, 10, 8, 4, 1];
/**
 * Tira do desenho o tremor do último dígito, que na tela vira serrilhado. `menor` é o tamanho de ~1 pixel:
 * só some o que é menor que isso; daí em diante a leitura volta a valer inteira (picos ficam intactos).
 */
export function semTremor(a: readonly Amostra[], menor: number): Amostra[] {
  return a.map((p, i) => {
    let soma = 0, peso = 0;
    // Perto das pontas a média encolhe por igual dos dois lados, para a linha não entortar.
    const lado = Math.min(3, i, a.length - 1 - i);
    for (let k = -lado; k <= lado; k++) { soma += a[i + k].v * PESOS[k + 3]; peso += PESOS[k + 3]; }
    const media = soma / peso, k = Math.max(0, Math.min(1, Math.abs(p.v - media) / menor - 1));
    return { t: p.t, v: media + (p.v - media) * k };
  });
}

/**
 * Curva lisa entre leituras afastadas, só para o desenho: passa exatamente em cada leitura e nunca sai
 * do valor entre as duas vizinhas (cúbica monótona), então não inventa pico nem vale.
 */
export function alisar(a: readonly Amostra[], passo: number): Amostra[] {
  const n = a.length;
  if (n < 3 || passo <= 0) return [...a];
  const d = a.slice(1).map((p, i) => (p.v - a[i].v) / Math.max(1e-9, p.t - a[i].t));
  const m = a.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  const saida: Amostra[] = [a[0]];
  for (let i = 1; i < n; i++) {
    const p = a[i - 1], q = a[i], h = q.t - p.t, partes = Math.min(12, Math.ceil(h / passo));
    for (let k = 1; k < partes; k++) {
      const s = k / partes, s2 = s * s, s3 = s2 * s;
      const v = (2 * s3 - 3 * s2 + 1) * p.v + (s3 - 2 * s2 + s) * h * m[i - 1] + (3 * s2 - 2 * s3) * q.v + (s3 - s2) * h * m[i];
      saida.push({ t: p.t + h * s, v: Math.max(Math.min(p.v, q.v), Math.min(Math.max(p.v, q.v), v)) });
    }
    saida.push(q);
  }
  return saida;
}

/** Passo do eixo: 1, 2, 3 ou 5 × potência de 10. */
function passoDoEixo(bruto: number): number {
  const p = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / p;
  return (f <= 1.0001 ? 1 : f <= 2.0001 ? 2 : f <= 3.0001 ? 3 : f <= 5.0001 ? 5 : 10) * p;
}

export interface EixoY { lo: number; hi: number; marcas: number[] }

/**
 * Eixo do valor (na unidade mostrada). Zoom 1 mostra do zero ao maior valor;
 * acima de 1, aproxima em volta do valor de agora.
 */
export function eixoDoValor(valores: readonly number[], agora: number | null, zoom: number, casas: number): EixoY {
  const menor = 10 ** -Math.min(casas, 4);
  let lo = 0, hi = 0;
  for (const v of valores) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (hi - lo < menor * 10) hi = lo + menor * 10;
  if (zoom > 1) {
    const vao = Math.max((hi - lo) / zoom, menor * 10), meio = agora ?? (hi + lo) / 2;
    // Sem leitura negativa, o eixo não desce abaixo do zero.
    lo = lo < 0 ? meio - vao / 2 : Math.max(0, meio - vao / 2); hi = lo + vao;
  } else hi += (hi - lo) * 0.04;
  const passo = passoDoEixo((hi - lo) / 5);
  lo = Math.floor(lo / passo + 1e-6) * passo;
  hi = Math.ceil(hi / passo - 1e-6) * passo;
  const marcas = Array.from({ length: Math.round((hi - lo) / passo) + 1 }, (_, i) => Number((lo + i * passo).toPrecision(10)));
  return { lo, hi, marcas };
}

/** Valor de referência para as cores: a mediana do que passa de 5% do maior (o tempo parado não conta). */
export function referenciaDaCor(valores: readonly number[]): number {
  const a = valores.map(Math.abs), maior = a.reduce((x, y) => Math.max(x, y), 0);
  const b = a.filter((v) => v > maior * 0.05).sort((x, y) => x - y);
  return b[Math.floor(b.length / 2)] ?? 0;
}

/** 0 = valor comum; 1 = pico de 2,5 vezes o comum ou mais (como na partida do compressor). */
export const realce = (v: number, ref: number) => (ref > 0 ? Math.max(0, Math.min(1, (Math.abs(v) / ref - 1.25) / 1.25)) : 0);

/** Janelas de tempo do gráfico (s). */
export const JANELAS_S = [15, 30, 60, 120, 300, 600, 1800, 3600] as const;
export const JANELA_PADRAO = 2;
export const textoDaJanela = (s: number) => (s < 120 ? `${s} s` : `${s / 60} min`);

/** Planilha com todas as leituras (";" e vírgula decimal, como as planilhas em português abrem). */
export function csvDoAlicate(pontos: readonly PontoAlicate[]): string {
  const linhas = pontos.map((p) => {
    const d = new Date(p.t);
    const hora = `${d.toLocaleTimeString('pt-BR', { hour12: false })},${String(d.getMilliseconds()).padStart(3, '0')}`;
    return [p.n, p.nome, p.texto, p.unidade, d.toLocaleDateString('pt-BR'), hora].join(';');
  });
  return `\uFEFF${['Nº;Função;Valor;Unidade;Data;Hora', ...linhas].join('\r\n')}\r\n`;
}

/* ---------- Partidas do compressor ---------- */
export const ANTES_DA_PARTIDA_MS = 2000;
export const DEPOIS_DA_PARTIDA_MS = 14_000;
export const MAX_PARTIDAS = 18;

/** Uma partida: do instante em que a corrente saltou (t0), com o tempo de cada amostra contado a partir dela (ms). */
export interface Partida { t0: number; pontos: Amostra[]; pico: number }

/**
 * Partidas na corrente (AC ou DC) da função atual, da mais nova para a mais antiga.
 * É partida quando a corrente salta para mais do dobro do que era nos 1,5 s anteriores; quem conecta com o
 * compressor já rodando não gera partida falsa.
 */
export function partidasDe(pontos: readonly PontoAlicate[], max = MAX_PARTIDAS): Partida[] {
  const chave = pontos.at(-1)?.chave;
  if (chave !== 'aac' && chave !== 'adc') return [];
  const saida: Partida[] = [];
  let atual: Partida | null = null;
  let antes: Amostra[] = [];
  for (const p of pontos) {
    if (p.chave !== chave || p.v === null || (antes.length && p.t - antes.at(-1)!.t > SALTO_MS)) { antes = []; atual = null; }
    if (p.chave !== chave || p.v === null) continue;
    const v = Math.abs(p.v);
    const perto = antes.filter((a) => a.t >= p.t - 1500);
    const base = perto.reduce((m, a) => Math.max(m, a.v), 0);
    if (perto.length >= 3 && v >= base * 2 + 0.4 && (!atual || p.t - atual.t0 > 3000)) {
      atual = { t0: p.t, pico: v, pontos: antes.filter((a) => a.t >= p.t - ANTES_DA_PARTIDA_MS).map((a) => ({ t: a.t - p.t, v: a.v })) };
      saida.push(atual);
    }
    if (atual && p.t - atual.t0 <= DEPOIS_DA_PARTIDA_MS) { atual.pontos.push({ t: p.t - atual.t0, v }); atual.pico = Math.max(atual.pico, v); }
    antes.push({ t: p.t, v });
    while (antes[0].t < p.t - ANTES_DA_PARTIDA_MS) antes.shift();
  }
  return saida.slice(-max).reverse();
}

/* ---------- Pressões do manifold na mesma hora ---------- */
export interface PontoPressao { t: number; baixa: number | null; alta: number | null }

/** Baixa e alta (psig) da última hora, uma por segundo. */
export class HistoricoPressoes {
  private lista: PontoPressao[] = [];
  get pontos(): readonly PontoPressao[] { return this.lista; }
  anotar(baixa: number | null, alta: number | null, t: number): void {
    if (this.lista.length && t - this.lista.at(-1)!.t < 900) return;
    this.lista.push({ t, baixa, alta });
    if (t - this.lista[0].t > LIMITE_MS + 60_000) this.lista = this.lista.filter((p) => t - p.t <= LIMITE_MS);
  }
}
/** O manifold manda a leitura a cada 1 a 3 s: só um silêncio maior interrompe a linha. */
const SALTO_PRESSAO_MS = 8000;

/** Trechos contínuos de um lado do manifold, dentro da janela. */
export function trechosDaPressao(pontos: readonly PontoPressao[], lado: 'baixa' | 'alta', de: number, ate: number, colunas: number): Amostra[][] {
  const trechos: Amostra[][] = [];
  let atual: Amostra[] = [];
  const fechar = () => { const a = recortar(reduzir(atual, de, ate, colunas), de, ate); if (a.length) trechos.push(a); atual = []; };
  for (const p of pontos) {
    if (p.t < de - SALTO_PRESSAO_MS) continue;
    const v = p[lado];
    if (v === null || (atual.length && p.t - atual.at(-1)!.t > SALTO_PRESSAO_MS)) fechar();
    if (v !== null) atual.push({ t: p.t, v });
    if (p.t > ate) break;
  }
  fechar();
  return trechos;
}

/** Valor da linha numa hora qualquer (entre duas leituras, em linha reta); null fora dos trechos. */
export function valorEm(trechos: readonly Amostra[][], t: number): number | null {
  for (const a of trechos) {
    if (t < a[0].t || t > a.at(-1)!.t) continue;
    const i = a.findIndex((p) => p.t >= t), q = a[i], p = a[i - 1];
    return p && q.t > p.t ? p.v + ((q.v - p.v) * (t - p.t)) / (q.t - p.t) : q.v;
  }
  return null;
}
