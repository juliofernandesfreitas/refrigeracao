/** Os gráficos do relatório: um por grandeza (e por dia), no horário do relógio, a partir das gravações da visita. */
import { casasDaUnidade, psiPara, type Gravacao } from '../../core/gravacao';
import { UNIDADES, type UnidadePressao } from '../../core/unidades';

/** [hora (ms), valor]; null corta a linha. */
export type Ponto = [number, number | null];
export interface Linha { nome: string; cor: string; pts: Ponto[] }
export interface Grafico {
  id: 'g-vacuo' | 'g-pressoes' | 'g-pincas' | 'g-corrente' | 'g-interna';
  titulo: string;
  unidade: string;
  /** "mín · máx · final", de todas as leituras. */
  resumo: string;
  linhas: Linha[];
  log?: boolean;
  /** Anotações à mão: desenha cada ponto. */
  pontos?: boolean;
}

/** Mais que isto sem leitura, a linha se interrompe. */
const SALTO_MS = 4000;

/** Reduz para ~2 pontos por coluna, guardando o menor e o maior de cada uma e os cortes. */
export function reduzir(pts: readonly Ponto[], colunas: number): Ponto[] {
  if (pts.length <= colunas * 2) return [...pts];
  const passo = Math.max(1, (pts[pts.length - 1][0] - pts[0][0]) / colunas);
  const out: Ponto[] = [];
  let coluna = -1, menor: Ponto | null = null, maior: Ponto | null = null;
  const soltar = () => {
    if (!menor || !maior) return;
    if (menor === maior) out.push(menor);
    else out.push(...(menor[0] < maior[0] ? [menor, maior] : [maior, menor]));
    menor = maior = null;
  };
  for (const p of pts) {
    const c = Math.floor((p[0] - pts[0][0]) / passo);
    if (c !== coluna || p[1] === null) { soltar(); coluna = c; }
    if (p[1] === null) { if (out.at(-1)?.[1] !== null) out.push(p); continue; }
    if (!menor || p[1] < menor[1]!) menor = p;
    if (!maior || p[1] > maior[1]!) maior = p;
  }
  soltar();
  return out;
}

type Serie = readonly (readonly [number, number | null, ...unknown[]])[];

/** Junta as gravações numa linha só, com corte onde faltou leitura e entre uma gravação e outra. */
function linha(gravacoes: readonly Gravacao[], serie: (g: Gravacao) => Serie): Ponto[] {
  const out: Ponto[] = [];
  for (const g of gravacoes) {
    let antes: number | null = null;
    for (const p of serie(g)) {
      const t = g.inicio + p[0] * 1000;
      if (antes === null ? out.length > 0 : t - antes > Math.max(SALTO_MS, g.passo * 4000)) out.push([t, null]);
      out.push([t, p[1]]);
      antes = t;
    }
  }
  return out;
}

const numero = (v: number, casas: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const valores = (l: Linha) => l.pts.map((p) => p[1]).filter((v): v is number => v !== null);

function resumo(linhas: readonly Linha[], casas: number): string {
  return linhas.map((l) => {
    const v = valores(l);
    const t = `mín ${numero(Math.min(...v), casas)} · máx ${numero(Math.max(...v), casas)} · final ${numero(v[v.length - 1], casas)}`;
    return linhas.length > 1 ? `${l.nome} ${t}` : t;
  }).join('   |   ');
}

const dia = (ms: number) => new Date(ms).toDateString();

export function montarSeries(gravacoes: readonly Gravacao[], temperaturas: readonly [number, number][], unidade: UnidadePressao): Grafico[] {
  const ordem = [...gravacoes].sort((a, b) => a.inicio - b.inicio);
  const rot = UNIDADES.find((u) => u.id === unidade)?.rotulo ?? unidade;
  const casas = casasDaUnidade(unidade);
  // Temperatura interna: as anotações das gravações e as soltas, pela hora.
  const interna: Ponto[] = [...ordem.flatMap((g) => g.camara.map(([s, v]): Ponto => [g.inicio + s * 1000, v])), ...temperaturas]
    .sort((a, b) => a[0] - b[0]);
  const pressao = (i: 1 | 2) => (g: Gravacao): Serie => g.manifold.map((p) => [p[0], psiPara(p[i], unidade)] as const);
  const pinca = (i: 3 | 4) => (g: Gravacao): Serie => g.manifold.map((p) => [p[0], p[i]] as const);
  const todos: (Omit<Grafico, 'resumo'> & { casas: number })[] = [
    { id: 'g-vacuo', titulo: 'Vácuo', unidade: 'µ', casas: 0, log: true, linhas: [{ nome: 'vácuo', cor: '#7B2FF7', pts: linha(ordem, (g) => g.vacuometro) }] },
    { id: 'g-pressoes', titulo: 'Pressões do manifold', unidade: rot, casas, linhas: [
      { nome: 'baixa', cor: '#0066FF', pts: linha(ordem, pressao(1)) }, { nome: 'alta', cor: '#FF3B30', pts: linha(ordem, pressao(2)) }] },
    { id: 'g-pincas', titulo: 'Temperaturas das pinças', unidade: '°C', casas: 1, linhas: [
      { nome: 'baixa', cor: '#0066FF', pts: linha(ordem, pinca(3)) }, { nome: 'alta', cor: '#FF3B30', pts: linha(ordem, pinca(4)) }] },
    { id: 'g-corrente', titulo: 'Corrente do compressor', unidade: 'A', casas: 1, linhas: [{ nome: 'corrente', cor: '#FF7A00', pts: linha(ordem, (g) => g.alicate ?? []) }] },
    { id: 'g-interna', titulo: 'Temperatura interna', unidade: '°C', casas: 1, pontos: true, linhas: [{ nome: 'interna', cor: '#00A86B', pts: interna }] },
  ];
  const dias = [...new Set([...ordem.map((g) => g.inicio), ...temperaturas.map((t) => t[0])].sort((a, b) => a - b).map(dia))];
  return todos.flatMap(({ casas: c, ...g }) => dias.flatMap((d) => {
    const linhas = g.linhas.map((l) => ({ ...l, pts: l.pts.filter((p) => dia(p[0]) === d) })).filter((l) => valores(l).length > 0);
    if (linhas.length === 0) return [];
    return [{ ...g, titulo: dias.length > 1 ? `${g.titulo} · ${new Date(d).toLocaleDateString('pt-BR')}` : g.titulo, linhas, resumo: resumo(linhas, c) }];
  }));
}
