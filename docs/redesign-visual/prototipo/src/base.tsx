/**
 * Base comum dos quatro protótipos: dados simulados, contas (as do núcleo do app, só importadas), estado,
 * lista de funções e janelas. Nada aqui altera src/: o núcleo é apenas lido.
 */
import type { ComponentChildren, ComponentType } from 'preact';
import { useEffect, useRef, useState, useLayoutEffect } from 'preact/hooks';
import { PERFIS_PADRAO, type Faixa } from '../../../../src/core/perfis';
import { classificar, diagnosticar, type Leituras } from '../../../../src/core/diagnostico';
import { FLUIDOS_COMUNS, fluido, pressaoSaturacao, temperaturaSaturacao } from '../../../../src/core/saturacao';
import { P_ATM_NIVEL_MAR, UNIDADES, type UnidadePressao } from '../../../../src/core/unidades';

export { FLUIDOS_COMUNS, fluido, pressaoSaturacao, UNIDADES };
export type Letra = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'h' | 'i' | 'j';
/** Letra do sistema: 1 é o padrão do Android. O texto cresce por inteiro; números já grandes e rótulos dentro de desenho crescem menos. */
/** Escala da letra do sistema. As três do comparador; no Lab, qualquer valor lido do Android. */
export type Zoom = number;
/** Faixa de desenho usada para uma escala: 100%, 115% ou 130% (o máximo previsto). Arredonda para cima, para a letra nunca sair menor que a pedida até 130%. */
export const faixaLetra = (z: number): 100 | 115 | 130 => (z <= 1.04 ? 100 : z <= 1.17 ? 115 : 130);
export type Cenario = 'desvio' | 'faixa' | 'sinal';
export type Luz = 'claro' | 'escuro';

/* ---------- Estado compartilhado: as quatro propostas sempre mostram a mesma leitura ---------- */
export interface Estado { cen: Cenario; fluido: string; unidade: UnidadePressao; luz: Luz; zoom: Zoom; hold: boolean; toques: number; tique: number; hora: Date;
  /** Onde a pessoa está: vale para as duas versões da mesma identidade (A1 e A2, C1 e C2). */
  posA: number; nivelC: 1 | 2 | 3; pecaC: Peca; vistosC: string[]; verificarC: string | null;
  /** Grandeza que a pessoa está acompanhando: vale para todas as experiências que focam uma por vez. */
  foco: string }
export type Peca = 'Condensador' | 'Compressor' | 'Linha de líquido' | 'Válvula de expansão' | 'Câmara' | 'Linha de sucção' | 'Sistema';
const q = new URLSearchParams(location.search);
/** ?parado: leitura fixa, para captura de tela e conferência dos números. */
export const PARADO = q.has('parado');
export let est: Estado = {
  cen: (q.get('cen') as Cenario) || 'desvio', fluido: 'R404A', unidade: 'psig', luz: (q.get('luz') as Luz) || 'claro', zoom: (Number(q.get('zoom')) || 1) as Zoom,
  hold: false, toques: 0, tique: 0, hora: new Date(),
  posA: 3, nivelC: 2, pecaC: 'Sistema', vistosC: [], verificarC: null, foco: 'saEvap',
};
const ouvintes = new Set<() => void>();
const INICIO = { ...est };
/** Volta todas as telas ao estado de abertura, mantendo tema, letra e cenário. O Lab usa antes de cada ensaio. */
export function zeraTelas() { guardados.clear(); const { luz, zoom, cen } = est; est = { ...INICIO, hora: new Date(), luz, zoom, cen }; reiniciaLeituras(); }
export function muda(m: Partial<Estado>) { est = { ...est, ...m }; ouvintes.forEach((f) => f()); }
export function useEstado(): Estado {
  const [, r] = useState(0);
  useEffect(() => { const f = () => r((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  return est;
}
if (!PARADO) setInterval(() => {
  if (!est.hold && est.cen !== 'sinal' && !document.hidden) muda({ tique: est.tique + 1, hora: new Date() });
}, 1000);

/* ---------- Leituras simuladas ---------- */
const CASOS: Record<Exclude<Cenario, 'sinal'>, Omit<Leituras, 'fluido' | 'unidade' | 'altitude' | 'compressor'>> = {
  desvio: { pBaixa: 40, pAlta: 215, tSuccao: 16, tLiquido: 34, tSaidaEvap: 3, tDescarga: 96, tArRetorno: 4, tArCondensador: 28 },
  faixa: { pBaixa: 64, pAlta: 235, tSuccao: 7, tLiquido: 36, tSaidaEvap: 1, tDescarga: 78, tArRetorno: 4, tArCondensador: 28 },
};
export const perfil = PERFIS_PADRAO.find((p) => p.id === 'camara_resfriados')!;
export const LOCAL = 'Câmara 1, resfriados';

/** Estado de tela que sobrevive à troca de experiência: ao voltar, a pessoa encontra tudo onde deixou. */
const guardados = new Map<string, unknown>();
/** Prepara o estado de uma tela antes de abri-la (usado pela lista de cenas do Lab). */
export const prepara = (chave: string, v: unknown) => { guardados.set(chave, v); };
/** Valor preparado, se houver. */
export const preparado = <T,>(chave: string): T | undefined => guardados.get(chave) as T | undefined;
export function useGuardado<T>(chave: string, ini: T | (() => T)): [T, (v: T | ((x: T) => T)) => void] {
  const [v, setV] = useState<T>(() => (guardados.has(chave) ? (guardados.get(chave) as T) : typeof ini === 'function' ? (ini as () => T)() : ini));
  const ref = useRef(v); ref.current = v;
  return [v, (n) => { const x = typeof n === 'function' ? (n as (x: T) => T)(ref.current) : n; ref.current = x; guardados.set(chave, x); setV(() => x); }];
}

export type Sit = 'acima' | 'abaixo' | 'dentro' | null;
export interface Grandeza {
  id: string; nome: string; curto: string; simbolo: [string, string]; un: string; valor: number | null;
  tipo: 'medido' | 'calculado'; faixa: Faixa | null; sit: Sit; conta: string; origem: string; lado: 'baixa' | 'alta';
}
export const fmt = (v: number | null | undefined, casas = 1) => (v == null ? 'sem valor' : v.toFixed(casas).replace('-', '\u2212').replace('.', ',').replace(/^\u2212(0(,0+)?)$/, '$1'));
export const psigPara = (p: number, u: UnidadePressao) => (p * 6.894757) / UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;
const CASAS: Record<UnidadePressao, number> = { psig: 1, bar: 2, kPa: 0, kgfcm2: 2 };
export const fmtP = (p: number, u: UnidadePressao) => fmt(psigPara(p, u), CASAS[u]);
export const rotUn = (u: UnidadePressao) => UNIDADES.find((x) => x.id === u)!.rotulo;
export const abs = (psig: number) => psig * 6.894757 + P_ATM_NIVEL_MAR;
export const psig = (kPaAbs: number) => (kPaAbs - P_ATM_NIVEL_MAR) / 6.894757;
export const faixaTxt = (f: Faixa) => `${fmt(f[0], f[0] % 1 ? 1 : 0)} a ${fmt(f[1], f[1] % 1 ? 1 : 0)}\u00a0K`;
export const sitTxt = (g: Pick<Grandeza, 'sit' | 'faixa'>) =>
  !g.faixa || !g.sit ? 'sem faixa de referência' : g.sit === 'acima' ? `acima de ${fmt(g.faixa[1], g.faixa[1] % 1 ? 1 : 0)}\u00a0K` : g.sit === 'abaixo' ? `abaixo de ${fmt(g.faixa[0], g.faixa[0] % 1 ? 1 : 0)}\u00a0K` : `dentro, ${faixaTxt(g.faixa)}`;

/** Pressão (psig) em que a temperatura de condensação média, a que o núcleo usa no CTOA, vale `t`. */
function pressaoDaCondensacao(id: string, t: number): number | null {
  const pb = pressaoSaturacao(id, t, 'bolha'), po = pressaoSaturacao(id, t, 'orvalho');
  if (pb == null || po == null) return null;
  let lo = po, hi = pb;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2, a = temperaturaSaturacao(id, m, 'bolha'), b = temperaturaSaturacao(id, m, 'orvalho');
    if (a == null || b == null) return null;
    if ((a + b) / 2 < t) lo = m; else hi = m;
  }
  return psig((lo + hi) / 2);
}

const S = (e: ReturnType<typeof classificar>): Sit => (e === 'alto' ? 'acima' : e === 'baixo' ? 'abaixo' : e === 'normal' ? 'dentro' : null);

/** Leituras de um instante. `parada` tira a oscilação simulada. */
export function ler(e: Estado, parada = PARADO) {
  const caso = CASOS[e.cen === 'sinal' ? 'desvio' : e.cen];
  // Oscilação simulada, pequena e repetível: não vem de nenhum aparelho.
  const n = (k: number, amp: number) => (parada ? 0 : amp * (0.6 * Math.sin(e.tique * 0.7 + k) + 0.4 * Math.sin(e.tique * 0.23 + 2 * k)));
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const l: Leituras = {
    ...caso, fluido: e.fluido, unidade: 'psig', altitude: 0, compressor: 'hermetico_refrig',
    pBaixa: r1(caso.pBaixa + n(1, 0.5)), pAlta: r1(caso.pAlta + n(2, 0.4)), tSuccao: r1(caso.tSuccao + n(3, 0.12)), tSaidaEvap: r1(caso.tSaidaEvap! + n(4, 0.12)),
  };
  const d = diagnosticar(perfil, l), c = d.calculos;
  const P = (x: number) => `${fmtP(x, e.unidade)} ${rotUn(e.unidade)}`;
  const doPerfil = 'Faixa do perfil Câmara fria de resfriados, VET, usada hoje pelo app.';
  const g: Record<string, Grandeza> = {};
  const poe = (x: Grandeza) => { g[x.id] = x; };
  const med = (id: string, nome: string, curto: string, simbolo: [string, string], un: string, valor: number, lado: 'baixa' | 'alta', onde: string) =>
    poe({ id, nome, curto, simbolo, un, valor, lado, tipo: 'medido', faixa: null, sit: null, conta: onde, origem: 'Leitura direta. Sozinha, não tem faixa de referência.' });
  med('pBaixa', 'Pressão de baixa', 'Baixa', ['p', 'baixa'], rotUn(e.unidade), psigPara(l.pBaixa, e.unidade), 'baixa', 'Válvula de serviço da sucção. Pressão manométrica.');
  med('pAlta', 'Pressão de alta', 'Alta', ['p', 'alta'], rotUn(e.unidade), psigPara(l.pAlta, e.unidade), 'alta', 'Válvula de serviço do líquido ou da descarga. Pressão manométrica.');
  med('tSaidaEvap', 'Saída do evaporador', 'Saída evap.', ['T', 'saída'], '°C', l.tSaidaEvap!, 'baixa', 'No tubo, junto ao bulbo da válvula.');
  med('tSuccao', 'Sucção do compressor', 'Sucção', ['T', 'sucção'], '°C', l.tSuccao, 'baixa', 'Cerca de 15 cm antes do compressor.');
  med('tLiquido', 'Linha de líquido', 'Líquido', ['T', 'líq'], '°C', l.tLiquido, 'alta', 'Saída do condensador.');
  med('tDescarga', 'Descarga', 'Descarga', ['T', 'desc'], '°C', l.tDescarga!, 'alta', '15 cm após o compressor.');
  med('tCamara', 'Ar da câmara', 'Câmara', ['T', 'câmara'], '°C', l.tArRetorno!, 'baixa', 'Ar de retorno, bulbo seco.');
  med('tExterno', 'Ar no condensador', 'Ar externo', ['T', 'ar'], '°C', l.tArCondensador!, 'alta', 'Entrada do condensador, à sombra.');
  const calc = (x: Omit<Grandeza, 'tipo'>) => poe({ ...x, tipo: 'calculado' });
  calc({ id: 'tEvap', nome: 'Evaporação (orvalho)', curto: 'Evaporação', simbolo: ['T', 'evap'], un: '°C', valor: c.tEvap, lado: 'baixa', faixa: null, sit: null,
    conta: `Saturação do ${fluido(e.fluido).rotulo} a ${P(l.pBaixa)}, no orvalho.`, origem: 'Avaliada pelo DTD, a diferença entre o ar da câmara e a evaporação.' });
  calc({ id: 'tBolha', nome: 'Condensação (bolha)', curto: 'Condensação', simbolo: ['T', 'bolha'], un: '°C', valor: c.tCondBolha, lado: 'alta', faixa: null, sit: null,
    conta: `Saturação do ${fluido(e.fluido).rotulo} a ${P(l.pAlta)}, na bolha.`, origem: 'É a referência do sub-resfriamento.' });
  calc({ id: 'saEvap', nome: 'Superaquecimento no evaporador', curto: 'SA do evaporador', simbolo: ['ΔT', 'SA,evap'], un: 'K', valor: c.saEvap, lado: 'baixa', faixa: perfil.saEvap!, sit: S(classificar(c.saEvap, perfil.saEvap!)),
    conta: `Saída do evaporador ${fmt(l.tSaidaEvap)} °C, menos evaporação ${fmt(c.tEvap)} °C.`, origem: `${doPerfil} Usa a pressão medida na sucção, sem descontar a perda de carga da linha.` });
  calc({ id: 'saTotal', nome: 'Superaquecimento total na sucção', curto: 'SA total na sucção', simbolo: ['ΔT', 'SA,total'], un: 'K', valor: c.saTotal, lado: 'baixa', faixa: perfil.saTotal!, sit: S(classificar(c.saTotal, perfil.saTotal!)),
    conta: `Sucção ${fmt(l.tSuccao)} °C, menos evaporação ${fmt(c.tEvap)} °C. Inclui o que o gás ganha na linha: ${fmt(c.saLinha)} K.`, origem: doPerfil });
  calc({ id: 'sr', nome: 'Sub-resfriamento', curto: 'Sub-resfriamento', simbolo: ['ΔT', 'SR'], un: 'K', valor: c.sr, lado: 'alta', faixa: perfil.sr!, sit: S(classificar(c.sr, perfil.sr!)),
    conta: `Condensação na bolha ${fmt(c.tCondBolha)} °C, menos líquido ${fmt(l.tLiquido)} °C.`, origem: `${doPerfil} Sistema com tanque de líquido: não carregue pelo sub-resfriamento.` });
  calc({ id: 'dtd', nome: 'DTD, câmara menos evaporação', curto: 'DTD', simbolo: ['ΔT', 'DTD'], un: 'K', valor: c.dtd, lado: 'baixa', faixa: perfil.dtd!, sit: S(classificar(c.dtd, perfil.dtd!)),
    conta: `Câmara ${fmt(l.tArRetorno)} °C, menos evaporação ${fmt(c.tEvap)} °C. É por ele que o app avalia a pressão de baixa.`, origem: doPerfil });
  calc({ id: 'ctoa', nome: 'CTOA, condensação menos ar', curto: 'CTOA', simbolo: ['ΔT', 'CTOA'], un: 'K', valor: c.ctoa, lado: 'alta', faixa: perfil.ctoa!, sit: S(classificar(c.ctoa, perfil.ctoa!)),
    conta: `Condensação média (bolha e orvalho), menos ar no condensador ${fmt(l.tArCondensador)} °C. É por ele que o app avalia a pressão de alta.`, origem: doPerfil });
  // A mesma faixa de DTD e CTOA, escrita em pressão, para os mostradores.
  const noP = (t: number) => { const p = pressaoSaturacao(e.fluido, t, 'orvalho'); return p == null ? null : psig(p); };
  const par = (a: number | null, b: number | null): Faixa | null => (a == null || b == null ? null : [a, b]);
  const alvoBaixa = par(noP(l.tArRetorno! - perfil.dtd![1]), noP(l.tArRetorno! - perfil.dtd![0]));
  const alvoAlta = par(pressaoDaCondensacao(e.fluido, l.tArCondensador! + perfil.ctoa![0]), pressaoDaCondensacao(e.fluido, l.tArCondensador! + perfil.ctoa![1]));
  return { l, c, g, d, alvoBaixa, alvoAlta, semSinal: e.cen === 'sinal', fora: ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa'].map((k) => g[k]).filter((x) => x.sit === 'acima' || x.sit === 'abaixo') };
}
export type Lida = ReturnType<typeof ler>;

/** Último minuto da leitura simulada, um ponto por segundo. Refeito quando o caso ou o fluido muda. */
export interface Ponto { saEvap: number | null; saTotal: number | null; sr: number | null; pBaixa: number; pAlta: number }
let hist: Ponto[] = [], chaveH = '', ultT = -1;
const ponto = (L: Lida): Ponto => ({ saEvap: L.c.saEvap, saTotal: L.c.saTotal, sr: L.c.sr, pBaixa: L.l.pBaixa, pAlta: L.l.pAlta });
/** Volta a sequência simulada ao começo: cada ensaio do Lab vê exatamente as mesmas leituras. */
export function reiniciaLeituras() { chaveH = ''; muda({ tique: 0 }); }
export function historico(e: Estado): Ponto[] {
  const k = e.cen + e.fluido;
  if (k !== chaveH) { chaveH = k; ultT = e.tique; hist = Array.from({ length: 60 }, (_, i) => ponto(ler({ ...e, tique: e.tique - 59 + i }, PARADO && i === 59))); }
  else if (e.tique !== ultT) { ultT = e.tique; hist = [...hist.slice(1), ponto(ler(e))]; }
  return hist;
}
export const horaTxt = (d: Date) => d.toLocaleTimeString('pt-BR');

/* ---------- Funções do app: todas têm lugar nas quatro propostas ---------- */
export interface Funcao { nome: string; tb: string; a: string; b: string; c: string; d: string }
const F = (nome: string, tb: string, a: string, b: string, c: string, d: string): Funcao => ({ nome, tb, a, b, c, d });
export const FUNCOES: readonly Funcao[] = [
  F('Leituras digitadas', 'manual pressão temperatura', 'Pressões', 'Agora', 'Compressor', 'Medir'),
  F('Leitura por foto (IA)', 'câmera manifold', 'Pressões', 'Agora', 'Compressor', 'Medir'),
  F('Vacuômetro', 'vácuo mícrons desidratação', 'Vácuo', 'Agora', 'Linha de sucção', 'Medir'),
  F('Alicate amperímetro', 'corrente tensão elétrica', 'Elétrica', 'Agora', 'Compressor', 'Medir'),
  F('Gravações', 'datalog histórico curva', 'Pressões', 'Comparar', 'Sistema', 'Medir'),
  F('Gráfico', 'tendência curva tempo', 'Pressões', 'Comparar', 'Sistema', 'Entender'),
  F('Relógio', 'galaxy watch pulso', 'Ajustes', 'Agora', 'Sistema', 'Medir'),
  F('Captura Bluetooth', 'registro sinal aparelho', 'Ajustes', 'Agora', 'Sistema', 'Medir'),
  F('Resultado do diagnóstico', 'falha hipótese causa', 'Pressões', 'Agora', 'Sistema', 'Entender'),
  F('Contestar e debater com a IA', 'opinião hipótese', 'Pressões', 'Comparar', 'Sistema', 'Entender'),
  F('Sintomas do cliente', 'relato queixa', 'Serviço', 'Comparar', 'Sistema', 'Chegar'),
  F('Como medir', 'ajuda ponto sensor', 'Pressões', 'Consultar', 'Sistema', 'Medir'),
  F('Pressão estática', 'parado não condensáveis', 'Pressões', 'Comparar', 'Condensador', 'Entender'),
  F('Equalizar', 'balanceamento capacidade', 'Pressões', 'Comparar', 'Sistema', 'Entender'),
  F('Pressão e temperatura', 'p×t régua tabela saturação', 'Consulta', 'Consultar', 'Linha de sucção', 'Entender'),
  F('Ficha do fluido', 'gás óleo gwp glide segurança', 'Consulta', 'Consultar', 'Linha de líquido', 'Chegar'),
  F('Linha de líquido', 'perda desnível flash', 'Consulta', 'Consultar', 'Linha de líquido', 'Entender'),
  F('Válvula de expansão', 'vet bulbo regulagem', 'Consulta', 'Consultar', 'Válvula de expansão', 'Agir'),
  F('Faixas de referência', 'sa sr limites', 'Consulta', 'Consultar', 'Válvula de expansão', 'Entender'),
  F('Compressores', 'embraco tecumseh danfoss modelo', 'Consulta', 'Consultar', 'Compressor', 'Agir'),
  F('Controladores', 'full gauge parâmetros degelo diagrama', 'Consulta', 'Consultar', 'Câmara', 'Agir'),
  F('Carga térmica', 'watts btu câmara adega', 'Consulta', 'Consultar', 'Câmara', 'Agir'),
  F('Vinhos da adega', 'temperatura serviço', 'Consulta', 'Consultar', 'Câmara', 'Chegar'),
  F('Projetos e 3D', 'planta pdf modelo', 'Consulta', 'Consultar', 'Câmara', 'Chegar'),
  F('Simulador do ciclo', 'vulkan canvas animação', 'Consulta', 'Consultar', 'Sistema', 'Entender'),
  F('Agenda', 'visita data hora', 'Serviço', 'Registrar', 'Equipamentos', 'Chegar'),
  F('Atendimentos', 'histórico visitas', 'Serviço', 'Registrar', 'Equipamentos', 'Registrar'),
  F('Equipamentos', 'cadastro cliente aparelho ficha', 'Serviço', 'Registrar', 'Equipamentos', 'Chegar'),
  F('Comparar visitas', 'antes depois', 'Serviço', 'Comparar', 'Equipamentos', 'Registrar'),
  F('Salvar atendimento', 'registrar guardar', 'Serviço', 'Registrar', 'Sistema', 'Registrar'),
  F('Sistema, unidade e altitude', 'configurar bar psi', 'Ajustes', 'Agora', 'Sistema', 'Chegar'),
  F('Aparência', 'tema claro escuro barra', 'Ajustes', 'Registrar', 'Equipamentos', 'Registrar'),
  F('Dados e exportação', 'backup csv', 'Ajustes', 'Registrar', 'Equipamentos', 'Registrar'),
  F('Relatar problema', 'erro sugestão', 'Ajustes', 'Registrar', 'Equipamentos', 'Registrar'),
  F('Ajuda', 'dúvida perguntas', 'Ajustes', 'Consultar', 'Equipamentos', 'Registrar'),
  F('Atualizações e novidades', 'versão apk', 'Ajustes', 'Registrar', 'Equipamentos', 'Registrar'),
  F('Sobre o app', 'versão licença', 'Ajustes', 'Registrar', 'Equipamentos', 'Registrar'),
];
/** Propostas da rodada 3: o lugar sai da função do instrumento (A) ou da peça (C). */
const LUGAR3: Record<'e' | 'f' | 'i' | 'j', Record<string, string>> = {
  e: { Pressões: 'Medição', Vácuo: 'Medição', Elétrica: 'Medição', Consulta: 'Biblioteca', Serviço: 'Operação', Ajustes: 'Configuração' },
  f: { Pressões: 'Gaveta, medir', Vácuo: 'Gaveta, medir', Elétrica: 'Gaveta, medir', Consulta: 'Gaveta, consultar', Serviço: 'Gaveta, atender', Ajustes: 'Gaveta, ajustar' },
  i: { Pressões: 'Medir', Vácuo: 'Medir', Elétrica: 'Medir', Consulta: 'Consultar', Serviço: 'Atender', Ajustes: 'Ajustar' },
  j: { Pressões: 'Órbita das medidas', Vácuo: 'Órbita das medidas', Elétrica: 'Órbita das medidas', Consulta: 'Órbita do conhecimento', Serviço: 'Órbita dos serviços', Ajustes: 'Órbita dos ajustes' },
};
export const lugar = (f: Funcao, p: Letra): string => p === 'a' || p === 'b' || p === 'c' || p === 'd' ? f[p] : p === 'h' ? (f.c === 'Equipamentos' ? 'Local' : f.c === 'Sistema' ? 'Unidade' : f.c) : LUGAR3[p][f.a];
export const noLugar = (p: Letra, onde: string) => FUNCOES.filter((f) => lugar(f, p) === onde);
const limpo = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------- Janelas ---------- */
export type Janela = { t: 'busca' } | { t: 'fluido' } | { t: 'valor'; id: string } | { t: 'funcao'; f: Funcao } | { t: 'livre'; titulo: string; Corpo: ComponentType<{ abrir: (j: Janela) => void }> } | null;

/** Voltar do Android fecha a janela em vez de sair do protótipo. */
export function useVoltar(aberta: boolean, fechar: () => void) {
  const f = useRef(fechar); f.current = fechar;
  useEffect(() => {
    if (!aberta) return;
    let voltou = false;
    try { history.pushState({ j: 1 }, ''); } catch { /* arquivo aberto sem histórico */ }
    const p = () => { voltou = true; f.current(); };
    addEventListener('popstate', p);
    return () => { removeEventListener('popstate', p); if (!voltou) try { history.back(); } catch { /* idem */ } };
  }, [aberta]);
}

function Folha({ titulo, fechar, children, alta }: { titulo: string; fechar: () => void; children: ComponentChildren; alta?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div class="fo-fundo" onClick={fechar}>
      <div class={`fo${alta ? ' fo-alta' : ''}`} role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}
        onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') fechar(); }}>
        <div class="fo-topo"><h2>{titulo}</h2><button class="fo-x" onClick={fechar} aria-label="Fechar"><Ic n="fechar" /></button></div>
        <div class="fo-corpo">{children}</div>
      </div>
    </div>
  );
}

function Busca({ p, abrir, fechar }: { p: Letra; abrir: (j: Janela) => void; fechar: () => void }) {
  const [t, setT] = useState('');
  const partes = limpo(t).split(/\s+/).filter(Boolean);
  const achadas = FUNCOES.filter((f) => { const alvo = limpo(`${f.nome} ${f.tb}`); return partes.every((x) => alvo.includes(x)); });
  const lugares = [...new Set(achadas.map((f) => lugar(f, p)))];
  return (
    <Folha titulo="Todas as funções" fechar={fechar} alta>
      <label class="fo-busca"><Ic n="lupa" /><input type="search" placeholder="Buscar, ex.: degelo" value={t} onInput={(e) => setT(e.currentTarget.value)} /></label>
      {achadas.length === 0 && <p class="fo-vazio">Nada com “{t}”. Tente o nome do aparelho, da peça ou da medida.</p>}
      {lugares.map((lu) => (
        <section class="fo-grupo"><h3>{lu}</h3>
          {achadas.filter((f) => lugar(f, p) === lu).map((f) => <button class="fo-item" onClick={() => abrir({ t: 'funcao', f })}>{f.nome}<Ic n="direita" /></button>)}
        </section>
      ))}
    </Folha>
  );
}

function FolhaFluido({ fechar }: { fechar: () => void }) {
  const e = useEstado();
  return (
    <Folha titulo="Fluido e unidade" fechar={fechar} alta>
      <div class="fo-un" role="group" aria-label="Unidade de pressão">{UNIDADES.map((u) => <button aria-pressed={u.id === e.unidade} onClick={() => muda({ unidade: u.id })}>{u.rotulo}</button>)}</div>
      <p class="fo-nota">As pressões simuladas não mudam. Mudam a saturação e tudo o que depende dela.</p>
      <div class="fo-fluidos">{FLUIDOS_COMUNS.map((f) => <button aria-pressed={f.id === e.fluido} onClick={() => { muda({ fluido: f.id }); fechar(); }}>{f.rotulo}</button>)}</div>
    </Folha>
  );
}

/** De onde vem o número: medido ou calculado, a conta com os valores da tela e a origem da faixa. */
export function DetalheValor({ g }: { g: Grandeza }) {
  const e = useEstado();
  return (
    <div class="dv">
      <p class="dv-num"><Num v={g.valor} casas={g.un === 'K' || g.un === '°C' ? 1 : { psig: 1, bar: 2, kPa: 0, kgfcm2: 2 }[e.unidade]} /> <span>{g.un}</span></p>
      <p class="dv-sit"><Sinal g={g} /></p>
      <dl>
        <dt>{g.tipo === 'medido' ? 'Medido (aqui, simulado)' : 'Calculado'}</dt><dd>{g.conta}</dd>
        <dt>Referência</dt><dd>{g.faixa ? `${faixaTxt(g.faixa)}. ${g.origem}` : g.origem}</dd>
      </dl>
    </div>
  );
}

export function Janelas({ p, j, abrir }: { p: Letra; j: Janela; abrir: (j: Janela) => void }) {
  const e = useEstado();
  const fechar = () => abrir(null);
  useVoltar(!!j, fechar);
  if (!j) return null;
  if (j.t === 'busca') return <Busca p={p} abrir={abrir} fechar={fechar} />;
  if (j.t === 'fluido') return <FolhaFluido fechar={fechar} />;
  if (j.t === 'livre') return <Folha titulo={j.titulo} fechar={fechar}><j.Corpo abrir={abrir} /></Folha>;
  if (j.t === 'valor') { const g = ler(e).g[j.id]; return <Folha titulo={g.nome} fechar={fechar}><DetalheValor g={g} /></Folha>; }
  return (
    <Folha titulo={j.f.nome} fechar={fechar}>
      <p class="fo-lugar">Nesta proposta fica em <strong>{lugar(j.f, p)}</strong>.</p>
      <p class="fo-nota">Só o caminho está pronto. A tela será desenhada na próxima etapa, depois da sua avaliação.</p>
    </Folha>
  );
}

/* ---------- Peças de desenho ---------- */
/** Número com o sinal de menos tipográfico e os decimais menores. */
export function Num({ v, casas = 1 }: { v: number | null; casas?: number }) {
  if (v == null) return <span class="num num-sem">fora da tabela</span>;
  const [i, d] = fmt(v, casas).split(',');
  return <span class="num">{i}{d && <span class="num-d">,{d}</span>}</span>;
}
/** Situação: forma e palavra, nunca só a cor. */
export function Forma({ sit }: { sit: Sit }) {
  return <svg class="forma" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
    {sit === 'acima' ? <path d="M6 1l5.4 9.6H.6z" /> : sit === 'abaixo' ? <path d="M6 11L.6 1.4h10.8z" /> : sit === 'dentro' ? <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" stroke-width="2" /> : <path d="M2 6h8" stroke="currentColor" stroke-width="2" />}
  </svg>;
}
export const Sinal = ({ g }: { g: Grandeza }) => <span class={`sinal s-${g.sit ?? 'sem'}`}><Forma sit={g.sit} />{sitTxt(g)}</span>;

const IC = {
  lupa: <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5.5 5.5" /></>,
  fechar: <path d="M6 6l12 12M18 6L6 18" />, direita: <path d="M9.5 6l6 6-6 6" />, abaixo: <path d="M6 9.5l6 6 6-6" />, voltar: <path d="M14.5 6l-6 6 6 6" />,
  pausa: <path d="M8.5 5v14M15.5 5v14" />, tocar: <path d="M8 5l11 7-11 7z" />,
  gota: <path class="d" d="M12 3.5c3.6 4.4 5.5 7.4 5.5 10.2a5.5 5.5 0 0 1-11 0C6.500 10.900 8.400 7.900 12 3.500z" />,
  mostrador: <><path class="d" d="M4 17a9 9 0 1 1 16 0z" /><path d="M12 14l4-5.500" /></>,
  vacuo: <><circle class="d" cx="12" cy="12" r="8.500" /><path d="M12 7v10M9 14l3 3 3-3" /></>,
  raio: <path class="d" d="M13 3L5 13.500h6L10 21l8-10.500h-6z" />,
  livro: <><path class="d" d="M5 4h14v16H5z" /><path d="M9 4v16M12 9h4M12 13h4" /></>,
  ficha: <><path class="d" d="M5 5h14v16H5z" /><path d="M9 3v4M15 3v4M8.500 12h7M8.500 16h4" /></>,
  ajuste: <><path d="M4 8h9M18 8h2M4 16h2M11 16h9" /><circle class="d" cx="15.500" cy="8" r="2.500" /><circle class="d" cx="8.500" cy="16" r="2.500" /></>,
  laudo: <><path class="d" d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  planta: <><path class="d" d="M4 5h7v5H4zM13 14h7v5h-7z" /><path d="M11 7.500h5.500V14M13 16.500H7.500V10" /></>,
  curva: <path d="M4 4v16h16M7 15l4-5 3 3 5-7" />, subir: <path d="M12 20V5M6 11l6-6 6 6" />, trocar: <path d="M4 8h15l-3.500-3.500M20 16H5l3.500 3.500" />,
  olho: <><path class="d" d="M2.500 12C5 7 8.300 5 12 5s7 2 9.500 7c-2.500 5-5.800 7-9.500 7s-7-2-9.500-7z" /><circle cx="12" cy="12" r="2.800" /></>,
  menu: <path d="M4 8h16M4 16h16" />, mais: <path d="M12 5v14M5 12h14" />, menos: <path d="M5 12h14" />, abrir: <path d="M14 4h6v6M20 4l-7.500 7.500M10 20H4v-6M4 20l7.500-7.500" />,
  chegar: <><path class="d" d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z" /><circle cx="12" cy="10" r="2.300" /></>,
} as const;
export type NomeIc = keyof typeof IC;
export const Ic = ({ n, t = 24 }: { n: NomeIc; t?: number }) => <svg class="ic" viewBox="0 0 24 24" width={t} height={t} aria-hidden="true">{IC[n]}</svg>;

/** Troca entre as duas versões da mesma identidade, sem mexer na leitura. */
export const Troca = ({ ops, i, aoTrocar }: { ops: [string, string]; i: 0 | 1; aoTrocar?: () => void }) => aoTrocar
  ? <button class="troca" role="switch" aria-checked={i === 1} aria-label={`Versão ${ops[i]}. Trocar para ${ops[1 - i]}`} onClick={aoTrocar}>{ops.map((o, n) => <span class={n === i ? 'on' : ''}>{o}</span>)}</button> : null;

/** Moldura rolável de uma versão: guarda a posição para as janelas abrirem sempre na parte visível e pinta as áreas seguras com o fundo dela. */
export function Rola({ children }: { children: ComponentChildren }) {
  const cx = useRef<HTMLDivElement>(null), { luz } = useEstado();
  useLayoutEffect(() => {
    const x = cx.current!, mede = () => { const c = getComputedStyle(x); x.style.setProperty('--rt', `${x.scrollTop}px`); x.style.setProperty('--rh', `${x.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)}px`); x.classList.toggle('rola-alta', x.scrollHeight > x.clientHeight + 1); };
    const o = new ResizeObserver(mede); o.observe(x); if (x.firstElementChild) o.observe(x.firstElementChild);
    x.addEventListener('scroll', mede, { passive: true }); mede();
    return () => { o.disconnect(); x.removeEventListener('scroll', mede); };
  }, []);
  useLayoutEffect(() => { const x = cx.current!, p = x.querySelector('.p'); if (p) { const c = getComputedStyle(p); x.style.background = /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(c.backgroundColor) ? c.getPropertyValue('--fundo') : c.backgroundColor; } }, [luz, children]);
  return <div class="rola" ref={cx}>{children}</div>;
}

/** Aviso fixo de todas as telas. */
export function Aviso({ lida }: { lida: Lida }) {
  const e = useEstado();
  return <span class={`aviso${lida.semSinal ? ' aviso-sinal' : ''}`}>{lida.semSinal ? `Sem sinal. Última leitura simulada às ${horaTxt(e.hora)}` : e.hold ? `Leitura simulada parada às ${horaTxt(e.hora)}` : 'Dados simulados'}</span>;
}
