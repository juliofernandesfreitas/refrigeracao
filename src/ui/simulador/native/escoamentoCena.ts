/**
 * O refrigerante de perto, na tela em escala do Vulkan: o que cada estado mostra ao longo do tubo.
 *
 * A fase, o título e a velocidade vêm da tabela do caminho, que a BCCT responde ponto a ponto. Daqui sai só a aparência:
 * quanto do tubo o líquido ocupa no desenho, golfadas, bolhas, gotas, película e névoa são ilustrativos, não são
 * fração de vazio, regime de escoamento nem medição.
 */
import { AMOSTRAS, CANAIS, type Movimento } from '../../../mecanismos';
import { FASE } from '../canvas/SimulatorColorTokens';
import { PASSO, type Tabela } from '../escala/conteudoEscala';

/** Distância entre duas amostras da tabela que o motor lê (mm). O mesmo de escoamento.hpp e scene.vert. */
export const PASSO_ESCOAMENTO = 40;
const { VAPOR_ALTA: DESCARGA, CONDENSANDO, LIQUIDO, FLASH, EVAPORANDO, VAPOR_BAIXA, LIQUIDO_SUCCAO, COMPRIMINDO: VAPOR_ALTA } = FASE;

export const ladoDeAlta = (fase: number) => fase <= FLASH || fase === VAPOR_ALTA;
const limitar = (v: number) => Math.min(1, Math.max(0, v));
const suave = (a: number, b: number, x: number) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/** líquido, golfada, bolhas, gotas, película, névoa, nucleação, condensação: a ordem dos canais da tabela. */
type Aparencia = readonly number[];

function aparencia(fase: number, x: number): Aparencia {
  switch (fase) {
    case DESCARGA: case VAPOR_ALTA: return [0, 0, 0, 0, 0, 0.25];
    case CONDENSANDO: return [
      Math.pow(1 - x, 1.25) * (x < 0.02 ? 1 : 0.97), 0.95 * suave(0.62, 0.40, x) * suave(0.02, 0.15, x),
      0.55 * suave(0.45, 0.12, x) * suave(0, 0.03, x), 0.30 * suave(0.98, 0.80, x) * suave(0.3, 0.6, x),
      0.17 * suave(1, 0.86, x) * (1 - 0.4 * suave(0.5, 0.1, x)), 0.12,
    ];
    case LIQUIDO: return [1, 0, 0, 0, 0, 0];
    case FLASH: return [0.93, 0.2, 0.75, 0, 0.05, 0.1];
    case EVAPORANDO: return [
      0.60 * Math.pow(1 - x, 0.85) + 0.10 * suave(1, 0.8, x) * suave(0.3, 0.7, x) * (1 - x), 0.95 * suave(0.70, 0.42, x),
      0.75 * suave(0.85, 0.35, x), 0.15 + 0.65 * suave(0.35, 0.75, x) * suave(1, 0.93, x),
      0.20 * suave(0.97, 0.70, x), 0.6 * suave(0.30, 0.2, x) + 0.12,
    ];
    case LIQUIDO_SUCCAO: return [0.20, 0.35, 0.15, 0.8, 0.10, 0.3];
    default: return [0, 0, 0, 0, 0, 0.18];
  }
}

/** Óleo que o gás arrasta em cada passo do caminho (0 a 1). Só aparece onde o vapor está seco. Ilustrativo: não é taxa de arraste. */
export type OleoNoGas = (i: number) => number;
const GOTAS = 3;

/** A aparência em cada passo do caminho, sem degrau entre um estado e outro. A válvula separa alta e baixa. */
export function aparenciaDoCaminho(t: Tabela, oleo: OleoNoGas = () => 0): readonly Aparencia[] {
  const LADO = 9;
  let p: Aparencia[] = Array.from({ length: t.n }, (_, i) => aparencia(t.fase[i], t.titulo[i]));
  const alta = Array.from({ length: t.n }, (_, i) => ladoDeAlta(t.fase[i]));
  for (let vez = 0; vez < 2; vez++) {
    const q = p;
    p = q.map((a, i) => a.map((_, j) => {
      let s = 0, m = 0;
      for (let k = Math.max(0, i - LADO); k <= Math.min(t.n - 1, i + LADO); k++) if (alta[k] === alta[i]) { s += q[k][j]; m++; }
      return s / m;
    }));
  }
  return p.map((antes, i) => {
    const a = [...antes];
    const f = t.fase[i], x = t.titulo[i], ferve = f === EVAPORANDO ? 1.25 : f === FLASH || f === LIQUIDO_SUCCAO ? 0.35 : 0;
    if (f === DESCARGA || f === VAPOR_ALTA || f === VAPOR_BAIXA) a[GOTAS] = Math.max(a[GOTAS], oleo(i));
    return [...a, Math.min(1, a[2] * ferve), f === CONDENSANDO ? suave(1, 0.9, x) * suave(0.12, 0.45, x) : 0];
  });
}

/** A tabela que o motor lê, no mesmo lugar das de movimento: uma amostra a cada PASSO_ESCOAMENTO. */
export function tabelasDoEscoamento(t: Tabela, oleo?: OleoNoGas): readonly Movimento[] {
  const p = aparenciaDoCaminho(t, oleo), total = Math.ceil((t.n * PASSO) / PASSO_ESCOAMENTO) + 1;
  return Array.from({ length: Math.ceil(total / AMOSTRAS) }, (_, k): Movimento => Object.freeze({
    peca: 'refrigerante',
    fidelidade: Object.freeze({
      nivel: 'ilustrativo' as const, fonte: null, validacao: null,
      hipoteses: Object.freeze(['Aparência do fluido em cada estado; a fase e o título vêm da BCCT.']),
    }),
    amostras: Object.freeze(Array.from({ length: AMOSTRAS }, (__, i) => (
      p[Math.min(t.n - 1, Math.round(((k * AMOSTRAS + i) * PASSO_ESCOAMENTO) / PASSO))].slice(0, CANAIS.length))).flat()),
  }));
}

// ── Mudanças de estado ──────────────────────────────────────────────────────

export interface EstadoNoCaminho {
  /** Trecho do caminho, em mm desde a saída do compressor. */
  readonly l0: number;
  readonly l1: number;
  readonly titulo: string;
  readonly texto: string;
  readonly alta: boolean;
}

export interface EstadosDoCaminho {
  readonly passo: number;
  /** Parcela de líquido em massa (%), do título da BCCT, a cada `passo` mm. */
  readonly liquido: readonly number[];
  readonly trechos: readonly EstadoNoCaminho[];
  readonly etapas: readonly { readonly nome: string; readonly l: number }[];
}

const TEXTOS = Object.freeze({
  quente: ['Vapor superaquecido, alta pressão', 'Só vapor quente, sem gota de refrigerante; as gotinhas amarelas são óleo do compressor. Saiu do compressor e ainda vai esfriar antes de condensar.'],
  comecaCondensar: ['Condensação: começo', 'O vapor perde calor para o ar. O líquido se forma como uma película fina na parede do tubo.'],
  condensando: ['Condensação: vapor virando líquido', 'O líquido corre embaixo e o vapor em cima. O calor que sai é o da mudança de estado, então a temperatura quase não muda.'],
  ultimasBolhas: ['Condensação: últimas bolhas', 'Quase tudo já é líquido. As bolhas encolhem até sumir.'],
  liquido: ['Líquido sub-resfriado, alta pressão', 'Só líquido, sem bolhas. É assim que ele deve chegar à válvula de expansão.'],
  flash: ['Líquido com bolhas (flash)', 'Falta líquido cheio na linha: parte já virou vapor antes da válvula, e o visor mostra bolhas.'],
  expansao: ['Expansão: líquido virando mistura', 'A válvula derruba a pressão. Parte do líquido ferve na hora e esfria o restante.'],
  fervendo: ['Evaporação: líquido fervendo', 'O líquido recebe o calor da câmara e forma bolhas. O calor muda o estado, então a temperatura quase não muda.'],
  ultimasGotas: ['Evaporação: últimas gotas', 'Sobram uma película fina e gotas soltas, que secam até virar só vapor.'],
  retorno: ['Líquido na sucção: perigo', 'A mistura não terminou de evaporar, e o líquido está indo para o compressor.'],
  frio: ['Vapor superaquecido, baixa pressão', 'Só vapor, com um pouco de óleo voltando. É assim que o refrigerante deve chegar ao compressor.'],
} as const);

function textoDe(fase: number, x: number): keyof typeof TEXTOS {
  switch (fase) {
    case DESCARGA: case VAPOR_ALTA: return 'quente';
    case CONDENSANDO: return x > 0.85 ? 'comecaCondensar' : x > 0.2 ? 'condensando' : 'ultimasBolhas';
    case LIQUIDO: return 'liquido';
    case FLASH: return 'flash';
    case EVAPORANDO: return x < 0.37 ? 'expansao' : x < 0.82 ? 'fervendo' : 'ultimasGotas';
    case LIQUIDO_SUCCAO: return 'retorno';
    default: return 'frio';
  }
}

/** Nome de campo, curto, do estado num ponto do caminho. */
export function nomeDoEstado(fase: number, titulo: number): string {
  switch (textoDe(fase, titulo)) {
    case 'quente': return 'Vapor quente';
    case 'comecaCondensar': case 'condensando': case 'ultimasBolhas': return 'Líquido + vapor';
    case 'liquido': return 'Líquido';
    case 'flash': return 'Líquido com bolhas';
    case 'retorno': return 'Vapor com líquido';
    case 'frio': return 'Vapor frio';
    default: return 'Mistura fria';
  }
}

export function estadosDoCaminho(t: Tabela): EstadosDoCaminho {
  const trechos: { -readonly [K in keyof EstadoNoCaminho]: EstadoNoCaminho[K] }[] = [];
  let antes = '';
  for (let i = 0; i < t.n; i++) {
    const qual = textoDe(t.fase[i], t.titulo[i]), fim = (i + 1) * PASSO;
    if (qual === antes) { trechos[trechos.length - 1].l1 = fim; continue; }
    antes = qual;
    trechos.push({ l0: i * PASSO, l1: fim, titulo: TEXTOS[qual][0], texto: TEXTOS[qual][1], alta: ladoDeAlta(t.fase[i]) });
  }
  const liquidoEm = (i: number) => {
    const f = t.fase[i];
    if (f === LIQUIDO) return 100;
    return f === DESCARGA || f === VAPOR_ALTA || f === VAPOR_BAIXA ? 0 : Math.round(100 * (1 - limitar(t.titulo[i])));
  };
  const fases = Array.from(t.fase);
  const meio = (f: number) => { const a = fases.indexOf(f); return a < 0 ? -1 : (a + fases.lastIndexOf(f)) >> 1; };
  const perto = (f: number, x: number) => {
    let m = -1;
    for (let i = 0; i < t.n; i++) if (t.fase[i] === f && (m < 0 || Math.abs(t.titulo[i] - x) < Math.abs(t.titulo[m] - x))) m = i;
    return m;
  };
  const ou = (a: number, b: number) => (a >= 0 ? a : b);
  const expansao = fases.indexOf(EVAPORANDO);
  const etapas = ([
    ['Vapor quente', meio(DESCARGA)], ['Começa a condensar', perto(CONDENSANDO, 0.92)], ['Condensando', perto(CONDENSANDO, 0.5)],
    ['Últimas bolhas', perto(CONDENSANDO, 0.07)], ['Líquido', ou(meio(LIQUIDO), meio(FLASH))], ['Expansão', expansao < 0 ? -1 : expansao + 14],
    ['Fervendo', perto(EVAPORANDO, 0.55)], ['Últimas gotas', perto(EVAPORANDO, 0.93)], ['Vapor frio', ou(meio(VAPOR_BAIXA), meio(LIQUIDO_SUCCAO))],
  ] as const).filter(([, i]) => i >= 0).map(([nome, i]) => Object.freeze({ nome, l: (i + 0.5) * PASSO }));
  return Object.freeze({
    passo: PASSO_ESCOAMENTO,
    liquido: Object.freeze(Array.from({ length: Math.ceil((t.n * PASSO) / PASSO_ESCOAMENTO) }, (_, k) => (
      liquidoEm(Math.min(t.n - 1, Math.round((k * PASSO_ESCOAMENTO) / PASSO)))))),
    trechos: Object.freeze(trechos), etapas: Object.freeze(etapas),
  });
}
