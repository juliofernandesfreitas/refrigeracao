/**
 * Tema Modos: a leitura que os quatro modos mostram, montada uma vez só a partir do que o app já tem.
 * Nenhuma conta de diagnóstico é refeita aqui: SA, SR, DTD, CTOA e as faixas vêm de src/core (pelo resultado e por ladosDaMedicao).
 * O que ainda não foi medido fica `null` e aparece como traço, nunca como zero.
 */
import { faixaSA, classificar, type Estado } from '../../core/diagnostico';
import type { Alerta } from '../../core/diagnostico';
import type { HipoteseContestada } from '../../core/contestacao';
import { nomePerfil, type Faixa, type Perfil } from '../../core/perfis';
import { fluido, pressaoSaturacao, temperaturaSaturacao } from '../../core/saturacao';
import { UNIDADES, pressaoAtmosferica, type UnidadePressao } from '../../core/unidades';
import { lerNumero } from '../campos';
import type { Config } from '../config';
import type { Campos, calcularResultado } from '../leituras';
import { ladosDaMedicao } from '../manifold/contas';

const KPA_PSI = 6.894757;
export type Sit = 'acima' | 'abaixo' | 'dentro' | null;
export interface Grandeza {
  id: string; nome: string; curto: string; un: string; valor: number | null;
  tipo: 'medido' | 'calculado'; faixa: Faixa | null; sit: Sit; conta: string; origem: string; lado: 'baixa' | 'alta';
  /** O técnico marcou como duvidosa: aparece, mas não é avaliada. */
  duvidosa?: boolean;
  /** A pressão medida cai fora da tabela de saturação do fluido: não há conta possível. */
  foraDaTabela?: boolean;
}
/** De onde vem o que está na tela. */
export type Origem = 'aoVivo' | 'semSinal' | 'digitado' | 'vazio';
export const AVALIACOES = ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa'] as const;
type N = number | null;
export interface Lida {
  /** Medidas. As pressões ficam em psi manométrico (atmosfera local), a base dos mostradores; as temperaturas, em °C. */
  l: { pBaixa: N; pAlta: N; tSuccao: N; tLiquido: N; tSaidaEvap: N; tDescarga: N; tArRetorno: N; tArCondensador: N; corrente: N };
  c: { tEvap: N; tCondBolha: N; saEvap: N; saTotal: N; sr: N };
  g: Record<string, Grandeza>;
  /** Hipóteses que podem ser mostradas (automático ou já pedidas); null = o app não foi mandado sugerir causa. */
  d: { normal: boolean; hipoteses: HipoteseContestada[] } | null;
  /** Pressão em que o DTD e o CTOA ficariam dentro do perfil, em psi manométrico. */
  alvoBaixa: Faixa | null; alvoAlta: Faixa | null;
  fora: Grandeza[]; avaliadas: number;
  origem: Origem; semSinal: boolean;
  /** As quatro leituras do resultado estão prontas. */
  completo: boolean;
  alertas: Alerta[]; perfil: Perfil; sistema: string; fluido: string; unidade: UnidadePressao; patm: number;
}

export interface EntradaSessao {
  cfg: Pick<Config, 'fluido' | 'unidade' | 'altitude'>; perfil: Perfil; leituras: Campos;
  /** Valores que entram só com o campo vazio (ar externo da previsão do tempo). */
  auto: Campos; resultado: ReturnType<typeof calcularResultado>;
  diag: { normal: boolean; hipoteses: HipoteseContestada[]; semDiagnostico?: boolean } | null;
  aoVivo: boolean; semSinal: boolean;
}

export const fmt = (v: number | null | undefined, casas = 1) => (v == null ? '–' : v.toFixed(casas).replace('-', '\u2212').replace('.', ',').replace(/^\u2212(0(,0+)?)$/, '$1'));
export const psigPara = (p: number, u: UnidadePressao) => (p * KPA_PSI) / UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
export const CASAS: Record<UnidadePressao, number> = { psig: 1, bar: 2, kPa: 0, kgfcm2: 2 };
export const fmtP = (p: number | null | undefined, u: UnidadePressao) => (p == null ? '–' : fmt(psigPara(p, u), CASAS[u]));
export const rotUn = (u: UnidadePressao) => UNIDADES.find((x) => x.id === u)!.rotulo;
/** kPa absoluto → psi manométrico contra a atmosfera local. */
export const psigDe = (kPaAbs: number, patm: number) => (kPaAbs - patm) / KPA_PSI;
const casaFaixa = (x: number) => fmt(x, Math.abs(x % 1) > 1e-9 ? 1 : 0);
export const faixaTxt = (f: Faixa) => `${casaFaixa(f[0])} a ${casaFaixa(f[1])}\u00a0K`;
export function sitTxt(g: Pick<Grandeza, 'sit' | 'faixa' | 'valor' | 'duvidosa' | 'foraDaTabela'>): string {
  if (g.foraDaTabela) return 'fora da tabela do fluido';
  if (g.valor === null) return 'falta leitura';
  if (g.duvidosa) return 'marcada duvidosa';
  if (!g.faixa || !g.sit) return 'sem faixa de referência';
  return g.sit === 'acima' ? `acima de ${casaFaixa(g.faixa[1])}\u00a0K` : g.sit === 'abaixo' ? `abaixo de ${casaFaixa(g.faixa[0])}\u00a0K` : `dentro, ${faixaTxt(g.faixa)}`;
}
const S = (e: Estado | null): Sit => (e === 'alto' ? 'acima' : e === 'baixo' ? 'abaixo' : e === 'normal' ? 'dentro' : null);

/** Pressão absoluta (kPa) em que a condensação média (bolha e orvalho), a que o núcleo usa no CTOA, vale `t`. */
export function pressaoDaCondensacao(id: string, t: number): number | null {
  const pb = pressaoSaturacao(id, t, 'bolha'), po = pressaoSaturacao(id, t, 'orvalho');
  if (pb == null || po == null) return null;
  let lo = Math.min(po, pb), hi = Math.max(po, pb);
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2, a = temperaturaSaturacao(id, m, 'bolha'), b = temperaturaSaturacao(id, m, 'orvalho');
    if (a == null || b == null) return null;
    if ((a + b) / 2 < t) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
const par = (a: N, b: N): Faixa | null => (a == null || b == null ? null : [Math.min(a, b), Math.max(a, b)]);

export function montarSessao({ cfg, perfil, leituras, auto, resultado, diag, aoVivo, semSinal }: EntradaSessao): Lida {
  const num = (k: string): N => lerNumero(leituras[k] || auto[k] || '') ?? null;
  const fator = psigPara(1, cfg.unidade), pr = (k: string): N => { const v = num(k); return v === null ? null : v / fator; };
  const altitude = lerNumero(cfg.altitude) ?? 0, patm = pressaoAtmosferica(altitude), un = rotUn(cfg.unidade), nome = fluido(cfg.fluido).rotulo;
  const l: Lida['l'] = { pBaixa: pr('pBaixa'), pAlta: pr('pAlta'), tSuccao: num('tSuccao'), tLiquido: num('tLiquido'), tSaidaEvap: num('tSaidaEvap'), tDescarga: num('tDescarga'), tArRetorno: num('tArRetorno'), tArCondensador: num('tArCondensador'), corrente: num('corrente') };
  // Com as quatro leituras, os números são os do Resultado; antes disso, cada lado mostra o que já dá para calcular.
  const lados = ladosDaMedicao(cfg, perfil, leituras, resultado), k = resultado?.d.calculos, foraDaConta = new Set(resultado?.d.foraDaConta ?? []);
  const ref = k ? faixaSA(perfil, k) : null;
  const c: Lida['c'] = { tEvap: k ? k.tEvap : lados.baixa.sat.t ?? null, tCondBolha: k ? k.tCondBolha : lados.alta.sat.t ?? null, saEvap: k?.saEvap ?? null, saTotal: k ? k.saTotal : lados.baixa.delta, sr: k ? k.sr : lados.alta.delta };
  const g: Record<string, Grandeza> = {};
  const med = (id: string, n: string, curto: string, u: string, valor: N, lado: 'baixa' | 'alta', onde: string) => { g[id] = { id, nome: n, curto, un: u, valor, lado, tipo: 'medido', faixa: null, sit: null, conta: onde, origem: 'Leitura direta. Sozinha, não tem faixa de referência.' }; };
  const P = (x: N) => `${fmtP(x, cfg.unidade)} ${un}`;
  med('pBaixa', 'Pressão de baixa', 'Baixa', un, l.pBaixa === null ? null : psigPara(l.pBaixa, cfg.unidade), 'baixa', 'Válvula de serviço da sucção. Pressão manométrica.');
  med('pAlta', 'Pressão de alta', 'Alta', un, l.pAlta === null ? null : psigPara(l.pAlta, cfg.unidade), 'alta', 'Válvula de serviço do líquido ou da descarga. Pressão manométrica.');
  med('tSaidaEvap', 'Saída do evaporador', 'Saída evap.', '°C', l.tSaidaEvap, 'baixa', 'No tubo, junto ao bulbo da válvula.');
  med('tSuccao', 'Sucção do compressor', 'Sucção', '°C', l.tSuccao, 'baixa', 'Cerca de 15 cm antes do compressor.');
  med('tLiquido', 'Linha de líquido', 'Líquido', '°C', l.tLiquido, 'alta', 'Saída do condensador.');
  med('tDescarga', 'Descarga', 'Descarga', '°C', l.tDescarga, 'alta', '15 cm após o compressor.');
  med('tCamara', 'Ar de retorno', 'Ar retorno', '°C', l.tArRetorno, 'baixa', 'Ar de retorno ou da câmara, bulbo seco.');
  med('tExterno', 'Ar no condensador', 'Ar externo', '°C', l.tArCondensador, 'alta', leituras.tArCondensador ? 'Entrada do condensador, à sombra.' : auto.tArCondensador ? 'Estimado pela previsão do tempo. Meça na entrada do condensador, à sombra.' : 'Entrada do condensador, à sombra.');
  med('corrente', 'Corrente do compressor', 'Corrente', 'A', l.corrente, 'alta', 'Alicate no cabo do compressor.');
  const calc = (id: string, n: string, curto: string, valor: N, lado: 'baixa' | 'alta', faixa: Faixa | null, conta: string, origem: string, duvidosa = false, u = 'K') => {
    g[id] = { id, nome: n, curto, un: u, valor, lado, tipo: 'calculado', faixa, sit: duvidosa ? null : S(classificar(valor, faixa)), conta, origem, ...(duvidosa ? { duvidosa } : {}), ...(valor === null && semTabela[lado] ? { foraDaTabela: true } : {}) };
  };
  const semTabela = { baixa: l.pBaixa !== null && c.tEvap === null, alta: l.pAlta !== null && c.tCondBolha === null };
  const doPerfil = `Faixa do perfil ${perfil.nome}.`;
  calc('tEvap', 'Evaporação (orvalho)', 'Evaporação', c.tEvap, 'baixa', null, `Saturação do ${nome} a ${P(l.pBaixa)}, no orvalho.`, 'Avaliada pelo DTD, a diferença entre o ar de retorno e a evaporação.', false, '°C');
  calc('tBolha', 'Condensação (bolha)', 'Condensação', c.tCondBolha, 'alta', null, `Saturação do ${nome} a ${P(l.pAlta)}, na bolha.`, 'É a referência do sub-resfriamento.', false, '°C');
  calc('saEvap', 'Superaquecimento no evaporador', 'SA do evaporador', c.saEvap, 'baixa', perfil.saEvap, `Saída do evaporador ${fmt(l.tSaidaEvap)} °C, menos evaporação ${fmt(c.tEvap)} °C.`, `${doPerfil} Usa a pressão medida na sucção, sem descontar a perda de carga da linha.`, foraDaConta.has('sa'));
  const capilar = perfil.expansao === 'capilar' && ref;
  calc('saTotal', 'Superaquecimento total na sucção', 'SA total na sucção', c.saTotal, 'baixa', capilar ? ref.faixa : perfil.saTotal, `Sucção ${fmt(l.tSuccao)} °C, menos evaporação ${fmt(c.tEvap)} °C.${k?.saLinha != null ? ` Inclui o que o gás ganha na linha: ${fmt(k.saLinha)} K.` : ''}`,
    capilar && ref.origem.startsWith('SA alvo') ? `${ref.origem.replace('.', ',')}.` : doPerfil, foraDaConta.has('sa'));
  calc('sr', 'Sub-resfriamento', 'Sub-resfriamento', c.sr, 'alta', perfil.sr, `Condensação na bolha ${fmt(c.tCondBolha)} °C, menos líquido ${fmt(l.tLiquido)} °C.`, `${doPerfil} Carga: ${perfil.carga}.`, foraDaConta.has('sr'));
  calc('dtd', 'DTD, ar de retorno menos evaporação', 'DTD', k?.dtd ?? null, 'baixa', perfil.dtd, `Ar de retorno ${fmt(l.tArRetorno)} °C, menos evaporação ${fmt(c.tEvap)} °C. É por ele que o app avalia a pressão de baixa.`, doPerfil, foraDaConta.has('pBaixa'));
  calc('ctoa', 'CTOA, condensação menos ar', 'CTOA', k?.ctoa ?? null, 'alta', perfil.ctoa, `Condensação média (bolha e orvalho), menos ar no condensador ${fmt(l.tArCondensador)} °C. É por ele que o app avalia a pressão de alta.`, doPerfil, foraDaConta.has('pAlta'));
  const noP = (t: number): N => { const p = pressaoSaturacao(cfg.fluido, t, 'orvalho'); return p == null ? null : psigDe(p, patm); };
  const noC = (t: number): N => { const p = pressaoDaCondensacao(cfg.fluido, t); return p == null ? null : psigDe(p, patm); };
  const alvoBaixa = l.tArRetorno !== null && perfil.dtd ? par(noP(l.tArRetorno - perfil.dtd[1]), noP(l.tArRetorno - perfil.dtd[0])) : null;
  const alvoAlta = l.tArCondensador !== null && perfil.ctoa ? par(noC(l.tArCondensador + perfil.ctoa[0]), noC(l.tArCondensador + perfil.ctoa[1])) : null;
  const tem = Object.values(leituras).some((v) => v !== '');
  const origem: Origem = aoVivo ? 'aoVivo' : semSinal && tem ? 'semSinal' : tem ? 'digitado' : 'vazio';
  return {
    l, c, g, alvoBaixa, alvoAlta, origem, semSinal: origem === 'semSinal', completo: resultado !== null,
    d: diag && !diag.semDiagnostico ? { normal: diag.normal, hipoteses: diag.hipoteses } : null,
    fora: AVALIACOES.map((x) => g[x]).filter((x) => x.sit === 'acima' || x.sit === 'abaixo'), avaliadas: AVALIACOES.filter((x) => g[x].sit !== null).length,
    alertas: resultado?.d.alertas ?? [], perfil, sistema: nomePerfil(perfil), fluido: cfg.fluido, unidade: cfg.unidade, patm,
  };
}

/* ---------- Último minuto, para as curvas pequenas ---------- */
export interface Ponto { saEvap: N; saTotal: N; sr: N; pBaixa: N; pAlta: N }
export const PONTOS_HIST = 60;
/** Guarda um ponto por leitura ao vivo. Recomeça quando o fluido, o sistema ou a unidade de origem mudam. */
export class Historico {
  pontos: Ponto[] = []; private chave = ''; private quando: number | null = null;
  somar(L: Lida, quando: number | null): Ponto[] {
    const k = `${L.fluido}|${L.perfil.id}`;
    if (k !== this.chave) { this.chave = k; this.pontos = []; this.quando = null; }
    if (L.origem === 'aoVivo' && quando !== null && quando !== this.quando) {
      this.quando = quando;
      this.pontos = [...this.pontos.slice(-(PONTOS_HIST - 1)), { saEvap: L.c.saEvap, saTotal: L.c.saTotal, sr: L.c.sr, pBaixa: L.l.pBaixa, pAlta: L.l.pAlta }];
    }
    return this.pontos;
  }
}
