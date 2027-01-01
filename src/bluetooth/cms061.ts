/**
 * Leituras e teclas do alicate amperímetro OWON CMS061 pelo Bluetooth.
 *
 * Serviço FFF0: FFF2 = dados do aparelho (byte 0 = código do modelo), FFF3 = teclas (2 bytes), FFF4 = leituras (Notify).
 * Cada leitura tem 15 bytes, sem cabeçalho nem CRC: cinco números de 24 bits (byte baixo primeiro), na ordem
 * função, leitura, função do visor de cima, leitura do visor de cima e estado. Chegam ~5 por segundo.
 * Formato conferido por terceiros num aparelho da mesma família (ver docs/superpowers/specs).
 */
export const SERVICO_ALICATE = '0000fff0-0000-1000-8000-00805f9b34fb';
export const CARAC_APARELHO_ALICATE = '0000fff2-0000-1000-8000-00805f9b34fb';
export const CARAC_TECLAS_ALICATE = '0000fff3-0000-1000-8000-00805f9b34fb';
export const CARAC_DADOS_ALICATE = '0000fff4-0000-1000-8000-00805f9b34fb';

/** Código do CMS061 no primeiro byte de FFF2. */
export const MODELO_CMS061 = 61;
/** De fábrica o alicate anuncia "BDM" (como outros medidores OWON: o modelo é conferido depois de conectar). */
export const nomeDeAlicate = (nome: string) => /^(bdm|cms061)$/i.test(limparNome(nome));

/** Tira os caracteres invisíveis que sobram no nome quando ele é trocado por um mais curto. */
export const limparNome = (nome: string) => nome.replace(/[\u0000-\u001f\u007f]/g, '').trim();

/**
 * Nome dentro do anúncio cru do Bluetooth (tipos 8 e 9); '' se não vier.
 * O plugin do Android só informa o nome que o celular guardou do aparelho, que pode ser antigo ou nenhum.
 */
export function nomeDoAnuncio(v: DataView | undefined): string {
  if (!v) return '';
  for (let i = 0; i + 1 < v.byteLength;) {
    const n = v.getUint8(i);
    if (n === 0 || i + 1 + n > v.byteLength) break;
    const tipo = v.getUint8(i + 1);
    if (tipo === 8 || tipo === 9) return limparNome(new TextDecoder().decode(new Uint8Array(v.buffer, v.byteOffset + i + 2, n - 1)));
    i += n + 1;
  }
  return '';
}

/** Endereço (MAC) digitado pelo técnico, no formato que o Android pede; null se estiver incompleto. */
export function enderecoBluetooth(texto: string): string | null {
  const so = texto.replace(/[\s:.-]/g, '').toUpperCase();
  return /^[0-9A-F]{12}$/.test(so) ? so.match(/../g)!.join(':') : null;
}

const TAMANHO = 15;

export type FuncaoAlicate =
  | 'vdc' | 'vac' | 'adc' | 'aac' | 'ohm' | 'cap' | 'hz' | 'duty' | 'diodo' | 'continuidade' | 'ncv' | 'osciloscopio' | 'outra';

/** digitos: algarismos do visor nessa função (define o fundo de escala); teto: limite do aparelho; fixa: faixa única. */
interface DadosFuncao { id: FuncaoAlicate; nome: string; unidade: string; digitos?: number; teto?: number; fixa?: number }
const FUNCOES: Record<number, DadosFuncao> = {
  0: { id: 'vdc', nome: 'Tensão DC', unidade: 'V', digitos: 5, teto: 1000 },
  1: { id: 'vac', nome: 'Tensão AC', unidade: 'V', digitos: 5, teto: 1000 },
  2: { id: 'adc', nome: 'Corrente DC', unidade: 'A', digitos: 4, teto: 600 },
  3: { id: 'aac', nome: 'Corrente AC', unidade: 'A', digitos: 4, teto: 600 },
  4: { id: 'ohm', nome: 'Resistência', unidade: 'Ω', digitos: 5, teto: 100e6 },
  5: { id: 'cap', nome: 'Capacitância', unidade: 'F', digitos: 4 },
  6: { id: 'hz', nome: 'Frequência', unidade: 'Hz', digitos: 5 },
  7: { id: 'duty', nome: 'Ciclo ativo', unidade: '%', digitos: 4 },
  10: { id: 'diodo', nome: 'Diodo', unidade: 'V', fixa: 3 },
  11: { id: 'continuidade', nome: 'Continuidade', unidade: 'Ω', fixa: 200 },
  13: { id: 'ncv', nome: 'NCV (sem contato)', unidade: '' },
  14: { id: 'osciloscopio', nome: 'Osciloscópio', unidade: '' },
  15: { id: 'osciloscopio', nome: 'Osciloscópio', unidade: '' },
};

/** Prefixos confirmados; 0 e 7 (p e G) nunca foram vistos: sem leitura. */
const PREFIXOS: Record<number, { letra: string; fator: number }> = {
  1: { letra: 'n', fator: 1e-9 }, 2: { letra: 'µ', fator: 1e-6 }, 3: { letra: 'm', fator: 1e-3 },
  4: { letra: '', fator: 1 }, 5: { letra: 'k', fator: 1e3 }, 6: { letra: 'M', fator: 1e6 },
};

/** Um dos dois visores (o grande ou o pequeno de cima). */
export interface VisorAlicate {
  funcao: FuncaoAlicate;
  nome: string;
  /** Unidade como no visor, com o prefixo (mV, kΩ). */
  unidade: string;
  /** Texto como no visor ("8,42", "OL", "EF"); "—" quando não há leitura. */
  texto: string;
  /** Valor na unidade sem prefixo (V, A, Ω, F, Hz); null sem leitura numérica. */
  valor: number | null;
  /** Quanto vale 1 da unidade mostrada, na unidade sem prefixo. */
  fator: number;
  casas: number;
}

export interface LeituraAlicate extends VisorAlicate {
  /** Visor pequeno (duty na frequência, máximo no Máx/Mín, referência no Rel). */
  sub: VisorAlicate | null;
  hold: boolean;
  rel: boolean;
  auto: boolean;
  bateriaFraca: boolean;
  min: boolean;
  max: boolean;
  borneErrado: boolean;
  inrush: boolean;
  osciloscopio: boolean;
}

const SEM_LEITURA = '—';
const TEXTO_SITUACAO: Record<number, string> = { 1: 'OL', 2: 'UL', 3: 'HI', 4: 'LO' };

function lerVisor(g: number, v: number): VisorAlicate {
  const codigo = (g >> 6) & 0x1f;
  const f = FUNCOES[codigo] ?? { id: 'outra' as const, nome: `Função ${codigo}`, unidade: '' };
  const casas = g & 7;
  const prefixo = PREFIXOS[(g >> 3) & 7];
  const contagem = v & 0x7ffff;
  const situacao = (v >> 20) & 7;
  const base = { funcao: f.id, nome: f.nome, unidade: f.unidade && `${prefixo?.letra ?? ''}${f.unidade}`, fator: prefixo?.fator ?? 1, casas };
  const semNumero = (texto: string): VisorAlicate => ({ ...base, texto, valor: null });
  if (f.id === 'osciloscopio' || f.id === 'outra') return semNumero(SEM_LEITURA);
  if (f.id === 'ncv') return semNumero(contagem === 0 ? 'EF' : contagem <= 4 ? Array(contagem).fill('–').join(' ') : SEM_LEITURA);
  if (situacao !== 0) return semNumero(TEXTO_SITUACAO[situacao] ?? SEM_LEITURA);
  if (casas >= 6) return semNumero(casas === 7 ? 'OL' : 'UL');
  if (!prefixo || casas > 4) return semNumero(SEM_LEITURA);
  const mostrado = ((v >> 23) & 1 ? -1 : 1) * contagem / 10 ** casas;
  return { ...base, texto: mostrado.toFixed(casas).replace('.', ','), valor: mostrado * prefixo.fator };
}

/** Lê uma notificação de FFF4 (um quadro, ou mais de um em seguida); o que não fecha 15 bytes é descartado. */
export function lerQuadros(p: Uint8Array): LeituraAlicate[] {
  const saida: LeituraAlicate[] = [];
  for (let i = 0; i + TAMANHO <= p.length; i += TAMANHO) {
    if (p[i + 14] === 0xff) continue;
    const n = (k: number) => p[i + k * 3] | (p[i + k * 3 + 1] << 8) | (p[i + k * 3 + 2] << 16);
    const g = n(0), e = n(4);
    const bit = (b: number) => ((e >> b) & 1) === 1;
    const visor = lerVisor(g, n(1));
    const osciloscopio = bit(18) || visor.funcao === 'osciloscopio';
    saida.push({
      ...visor,
      // No osciloscópio o quadro repete a última leitura do multímetro: não vale como medida.
      ...(osciloscopio ? { funcao: 'osciloscopio' as const, nome: 'Osciloscópio', unidade: '', texto: SEM_LEITURA, valor: null } : {}),
      sub: !osciloscopio && (g >> 12) & 1 && (n(2) & 0xffffff) !== 0 ? lerVisor(n(2), n(3)) : null,
      hold: bit(0), rel: bit(1), auto: bit(2), bateriaFraca: bit(3), min: bit(4), max: bit(5),
      borneErrado: bit(16), inrush: bit(17), osciloscopio,
    });
  }
  return saida;
}

/** Monta um quadro como o alicate manda (alicate de mentira e testes). */
export function montarQuadro(q: {
  funcao: number; contagem: number; casas: number; prefixo?: number; negativo?: boolean; estado?: number;
  sub?: { funcao: number; contagem: number; casas: number; prefixo?: number };
}): Uint8Array {
  const g = (x: { funcao: number; casas: number; prefixo?: number }) => 0xf00000 | (x.funcao << 6) | ((x.prefixo ?? 4) << 3) | x.casas;
  const palavras = [
    g(q) | (q.sub ? 1 << 12 : 0), q.contagem | (q.negativo ? 1 << 23 : 0),
    q.sub ? g(q.sub) : 0, q.sub?.contagem ?? 0, q.estado ?? 4,
  ];
  return Uint8Array.from(palavras.flatMap((p) => [p & 0xff, (p >> 8) & 0xff, (p >> 16) & 0xff]));
}

/* ---------- Teclas ---------- */
export interface TeclaAlicate { codigo: number; nome: string; original: string }
/** As sete teclas que o app do fabricante oferece para o CMS061 e a do brilho, achada no aparelho (09). */
export const TECLAS: readonly TeclaAlicate[] = [
  // Conferido no aparelho: passa para a próxima função do bloco em que o alicate está (AC/DC; capacitância e frequência…).
  { codigo: 1, nome: 'Função', original: 'Select' },
  { codigo: 2, nome: 'Faixa', original: 'Range' },
  { codigo: 3, nome: 'Segurar', original: 'Hold' },
  { codigo: 4, nome: 'Zerar', original: 'Rel' },
  { codigo: 5, nome: 'Hz / %', original: 'Hz/Duty' },
  { codigo: 6, nome: 'Máx / Mín', original: 'Max/Min' },
  { codigo: 0x0d, nome: 'Pico de partida', original: 'Inrush' },
  { codigo: 9, nome: 'Brilho', original: 'Light' },
];
/** Toque curto numa tecla. O demorado (segundo byte 0) foi testado no aparelho e não faz nada nas teclas conhecidas. */
export const comandoTecla = (codigo: number) => Uint8Array.from([codigo, 1]);
/* ---------- Contas ---------- */
/** Abaixo disso a garra está vazia (ou é ruído): não vale como corrente do compressor. */
export const CORRENTE_MINIMA_A = 0.1;

/** Corrente (A) que pode ir para o Diagnóstico: só AC, do momento, sem HOLD, REL, Máx/Mín nem Inrush. */
export function correnteParaDiagnostico(l: LeituraAlicate): number | null {
  if (l.funcao !== 'aac' || l.valor === null) return null;
  if (l.hold || l.rel || l.min || l.max || l.inrush || l.borneErrado || l.osciloscopio) return null;
  return l.valor >= CORRENTE_MINIMA_A - 1e-9 ? l.valor : null;
}

/** Corrente (A) que entra na gravação: AC ou DC, do momento; zero vale (compressor parado). */
export function correnteParaGravacao(l: LeituraAlicate): number | null {
  if ((l.funcao !== 'aac' && l.funcao !== 'adc') || l.valor === null) return null;
  if (l.hold || l.rel || l.min || l.max || l.inrush || l.borneErrado || l.osciloscopio) return null;
  return l.valor;
}

/** Mínimo, média e máximo desde que conectou, na unidade sem prefixo. */
export interface Estatistica { chave: string; min: number; max: number; soma: number; n: number }
export const SEM_ESTATISTICA: Estatistica = { chave: '', min: 0, max: 0, soma: 0, n: 0 };

/** Soma uma leitura; recomeça ao trocar de função ou ligar/desligar o Rel. HOLD, Inrush e leitura sem número não contam. */
export function somarEstatistica(e: Estatistica, l: LeituraAlicate): Estatistica {
  const chave = `${l.funcao}${l.rel ? '-rel' : ''}`;
  const base = e.chave === chave ? e : { ...SEM_ESTATISTICA, chave };
  if (l.valor === null || l.hold || l.inrush) return base;
  const v = l.valor;
  return base.n === 0 ? { chave, min: v, max: v, soma: v, n: 1 }
    : { chave, min: Math.min(base.min, v), max: Math.max(base.max, v), soma: base.soma + v, n: base.n + 1 };
}

const dadosDe = (id: FuncaoAlicate) => Object.values(FUNCOES).find((x) => x.id === id);

/** Fundo de escala na unidade mostrada (20 A, 200 mV…); null quando a função não tem escala. */
export function escalaDe(l: VisorAlicate): number | null {
  const f = dadosDe(l.funcao);
  if (f?.fixa) return f.fixa / l.fator;
  if (!f?.digitos || f.id === 'duty' || l.casas > 4) return null;
  const fundo = 2 * 10 ** (f.digitos - 1 - l.casas);
  return f.teto ? Math.min(fundo, f.teto / l.fator) : fundo;
}

/** Números da régua, conferidos no visor: 2 e 3 de 1 em 1, 1000 de 200 em 200, as outras em quatro partes. */
export function marcasDaEscala(escala: number): number[] {
  const partes = escala === 2 || escala === 3 ? escala : escala === 1000 ? 5 : 4;
  return Array.from({ length: partes + 1 }, (_, i) => (escala * i) / partes);
}

/** Faixa travada (Manu no visor), nas funções que têm faixa. */
export function modoManual(l: LeituraAlicate): boolean {
  const f = dadosDe(l.funcao);
  return !l.auto && l.funcao !== 'duty' && !!(f?.digitos || f?.fixa);
}

/** Número com os zeros à esquerda do visor (0000, 00,44, 001,45); OL, EF e "—" passam direto. */
export function textoDoVisor(l: VisorAlicate): string {
  const f = dadosDe(l.funcao);
  if (l.valor === null || !f) return l.texto;
  const inteiros = f.fixa ? String(f.fixa).length : (f.digitos ?? 0) - l.casas;
  const [, sinal, inteiro, resto] = /^(-?)(\d+)(.*)$/.exec(l.texto)!;
  return sinal + inteiro.padStart(inteiros, '0') + resto;
}
