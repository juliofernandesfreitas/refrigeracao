/**
 * Vácuo e estanqueidade do atendimento em andamento: marcas do nitrogênio, curva do vácuo,
 * meta e teste de decaimento. Fica guardado no celular (não some ao fechar o app) e entra no
 * atendimento quando ele é salvo. As leituras do testo 552 chegam aqui mesmo com a tela fechada.
 */
import { useEffect, useState } from 'preact/hooks';
import {
  FUNDO_VACUOMETRO, converterPressao, pressaoEsperadaN2, LIMITE_DECAIMENTO_PADRAO, META_VACUO_PADRAO, MINUTOS_DECAIMENTO_PADRAO, TOLERANCIA_N2_PSI_PADRAO,
  avaliarDecaimento, avaliarN2, somarPonto, type AvaliacaoDecaimento, type MarcaN2, type PontoVacuo, type ResultadoN2,
} from '../core/vacuo';
import { UNIDADES, type UnidadePressao } from '../core/unidades';
import { fmt } from './campos';

export const CHAVE_VACUO = 'refrigeracao.vacuo.v1';
export const CHAVE_AJUSTES_VACUO = 'refrigeracao.vacuo.ajustes.v1';

/** Um ponto na curva a cada 5 s. */
export const PASSO_CURVA_S = 5;
/** No teste com nitrogênio, uma leitura do manifold a cada 10 s. */
export const PASSO_N2_S = 10;

/** Leitura do manifold no teste com nitrogênio: segundos desde o início, pressão de baixa e de alta (na unidade do teste), pinça de baixa e de alta (°C). */
export type PontoN2 = [number, number | null, number | null, number | null, number | null];
export type LadoN2 = 'alta' | 'baixa';

export interface AjustesVacuo {
  meta: number;
  minutos: number;
  limite: number;
  toleranciaPsi: number;
}

export const AJUSTES_PADRAO: AjustesVacuo = {
  meta: META_VACUO_PADRAO, minutos: MINUTOS_DECAIMENTO_PADRAO, limite: LIMITE_DECAIMENTO_PADRAO, toleranciaPsi: TOLERANCIA_N2_PSI_PADRAO,
};

export interface Decaimento {
  /** Hora em que a bomba foi isolada (ISO). */
  inicio: string;
  microns0: number;
  minutos: number;
  limite: number;
  /** Segundos desde o início e mícrons. */
  pontos: PontoVacuo[];
  fim?: string;
  micronsFim?: number;
}

export interface ServicoVacuo {
  /** Unidade das pressões do nitrogênio (a do app quando o teste começou). */
  unidade: UnidadePressao;
  toleranciaPsi: number;
  n2Inicio: MarcaN2 | null;
  n2Fim: MarcaN2 | null;
  /** Lado do manifold usado nas marcas. */
  lado: LadoN2;
  /** Acompanhamento das pressões do manifold durante o teste com nitrogênio. */
  monitor: PontoN2[];
  /** Hora em que o vácuo começou a ser acompanhado (ISO). */
  vacuoInicio: string | null;
  meta: number;
  /** Segundos desde o início do vácuo e mícrons. */
  curva: PontoVacuo[];
  menor: number | null;
  metaEm: string | null;
  decaimento: Decaimento | null;
}

export const SERVICO_VAZIO: ServicoVacuo = {
  unidade: 'psig', toleranciaPsi: TOLERANCIA_N2_PSI_PADRAO, n2Inicio: null, n2Fim: null, lado: 'alta', monitor: [],
  vacuoInicio: null, meta: META_VACUO_PADRAO, curva: [], menor: null, metaEm: null, decaimento: null,
};

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const texto = (x: unknown): string | null => (typeof x === 'string' && x ? x : null);
const positivo = (x: unknown, padrao: number) => { const n = num(x); return n !== null && n > 0 ? n : padrao; };

function marca(x: unknown): MarcaN2 | null {
  if (!objeto(x)) return null;
  const pressao = num(x.pressao), temperatura = num(x.temperatura), quando = texto(x.quando);
  if (pressao === null || temperatura === null || !quando) return null;
  return { pressao, temperatura, quando, fonte: x.fonte === 'manifold' ? 'manifold' : 'digitado' };
}

function pontos(x: unknown): PontoVacuo[] {
  if (!Array.isArray(x)) return [];
  return x.filter((p): p is PontoVacuo => Array.isArray(p) && p.length === 2 && num(p[0]) !== null && num(p[1]) !== null);
}

const numOuNulo = (x: unknown): number | null => num(x);

function monitor(x: unknown): PontoN2[] {
  if (!Array.isArray(x)) return [];
  return x.filter((p): p is unknown[] => Array.isArray(p) && p.length === 5 && num(p[0]) !== null)
    .map((p) => [p[0] as number, numOuNulo(p[1]), numOuNulo(p[2]), numOuNulo(p[3]), numOuNulo(p[4])]);
}

function decaimento(x: unknown): Decaimento | null {
  if (!objeto(x)) return null;
  const inicio = texto(x.inicio), microns0 = num(x.microns0);
  if (!inicio || microns0 === null) return null;
  const d: Decaimento = {
    inicio, microns0, minutos: positivo(x.minutos, MINUTOS_DECAIMENTO_PADRAO), limite: positivo(x.limite, LIMITE_DECAIMENTO_PADRAO), pontos: pontos(x.pontos),
  };
  const fim = texto(x.fim), micronsFim = num(x.micronsFim);
  if (fim && micronsFim !== null) { d.fim = fim; d.micronsFim = micronsFim; }
  return d;
}

/** Lê o que foi guardado; descarta o que não fizer sentido. */
export function lerServico(x: unknown): ServicoVacuo {
  if (!objeto(x)) return SERVICO_VAZIO;
  const unidade = UNIDADES.some((u) => u.id === x.unidade) ? (x.unidade as UnidadePressao) : 'psig';
  return {
    unidade,
    toleranciaPsi: positivo(x.toleranciaPsi, TOLERANCIA_N2_PSI_PADRAO),
    n2Inicio: marca(x.n2Inicio),
    n2Fim: marca(x.n2Inicio) ? marca(x.n2Fim) : null,
    lado: x.lado === 'baixa' ? 'baixa' : 'alta',
    monitor: marca(x.n2Inicio) ? monitor(x.monitor) : [],
    vacuoInicio: texto(x.vacuoInicio),
    meta: positivo(x.meta, META_VACUO_PADRAO),
    curva: pontos(x.curva),
    menor: num(x.menor),
    metaEm: texto(x.metaEm),
    decaimento: decaimento(x.decaimento),
  };
}

export function lerAjustes(x: unknown): AjustesVacuo {
  if (!objeto(x)) return AJUSTES_PADRAO;
  return {
    meta: positivo(x.meta, AJUSTES_PADRAO.meta), minutos: positivo(x.minutos, AJUSTES_PADRAO.minutos),
    limite: positivo(x.limite, AJUSTES_PADRAO.limite), toleranciaPsi: positivo(x.toleranciaPsi, AJUSTES_PADRAO.toleranciaPsi),
  };
}

export function servicoVazio(s: ServicoVacuo): boolean {
  return !s.n2Inicio && !s.vacuoInicio && !s.decaimento;
}

/* ---------- Mudanças (funções puras, testáveis) ---------- */

export function marcarN2Inicio(s: ServicoVacuo, m: MarcaN2, unidade: UnidadePressao, toleranciaPsi: number, lado: LadoN2 = 'alta'): ServicoVacuo {
  return { ...s, unidade, toleranciaPsi, n2Inicio: m, n2Fim: null, lado, monitor: [] };
}

export function marcarN2Fim(s: ServicoVacuo, m: MarcaN2): ServicoVacuo {
  return s.n2Inicio ? { ...s, n2Fim: m } : s;
}

export function refazerN2(s: ServicoVacuo): ServicoVacuo {
  return { ...s, n2Inicio: null, n2Fim: null, monitor: [] };
}

const arred = (v: number) => Math.round(v * 100) / 100;

/** Leitura do manifold (psi e °C) durante o teste com nitrogênio: guarda uma a cada 10 s. */
export function registrarManifold(
  s: ServicoVacuo, l: { pBaixa: number | null; pAlta: number | null; tBaixa: number | null; tAlta: number | null }, agora: Date,
): ServicoVacuo {
  if (!s.n2Inicio || s.n2Fim) return s;
  const t = (agora.getTime() - Date.parse(s.n2Inicio.quando)) / 1000;
  if (t < 0) return s;
  const ultimo = s.monitor[s.monitor.length - 1];
  if (ultimo && t - ultimo[0] < PASSO_N2_S) return s;
  if (l.pBaixa === null && l.pAlta === null) return s;
  const p = (v: number | null) => (v === null ? null : arred(converterPressao(v, 'psig', s.unidade)));
  return { ...s, monitor: somarPonto<PontoN2>(s.monitor, [Math.round(t), p(l.pBaixa), p(l.pAlta), l.tBaixa, l.tAlta]) };
}

/** Pressão do lado do teste num ponto do acompanhamento. */
export const pressaoDoLado = (p: PontoN2, lado: LadoN2) => (lado === 'alta' ? p[2] : p[1]);
export const pincaDoLado = (p: PontoN2, lado: LadoN2) => (lado === 'alta' ? p[4] : p[3]);

/** Pressão esperada só pela temperatura em cada ponto (com a pinça do lado; sem ela, a do início). */
export function esperadaNoPonto(s: ServicoVacuo, p: PontoN2, altitudeM: number): number | null {
  if (!s.n2Inicio) return null;
  const t = pincaDoLado(p, s.lado) ?? s.n2Inicio.temperatura;
  return pressaoEsperadaN2(s.n2Inicio.pressao, s.n2Inicio.temperatura, t, s.unidade, altitudeM);
}

/** Menor e maior pressão do lado do teste (marcas e acompanhamento). */
export function extremosN2(s: ServicoVacuo): { menor: number; maior: number } | null {
  const v = [s.n2Inicio?.pressao, s.n2Fim?.pressao, ...s.monitor.map((p) => pressaoDoLado(p, s.lado))]
    .filter((x): x is number => typeof x === 'number');
  return v.length ? { menor: Math.min(...v), maior: Math.max(...v) } : null;
}

export function iniciarVacuo(s: ServicoVacuo, meta: number, agora: Date): ServicoVacuo {
  return { ...s, vacuoInicio: agora.toISOString(), meta, curva: [], menor: null, metaEm: null, decaimento: null };
}

export function refazerVacuo(s: ServicoVacuo): ServicoVacuo {
  return { ...s, vacuoInicio: null, curva: [], menor: null, metaEm: null, decaimento: null };
}

/** Isola a bomba: começa o decaimento a partir da leitura de agora. */
export function isolarBomba(s: ServicoVacuo, microns0: number, minutos: number, limite: number, agora: Date): ServicoVacuo {
  return {
    ...s,
    vacuoInicio: s.vacuoInicio ?? agora.toISOString(),
    decaimento: { inicio: agora.toISOString(), microns0, minutos, limite, pontos: [[0, microns0]] },
  };
}

export function terminarDecaimento(s: ServicoVacuo, micronsFim: number, agora: Date): ServicoVacuo {
  const d = s.decaimento;
  if (!d || d.fim) return s;
  const t = (agora.getTime() - Date.parse(d.inicio)) / 1000;
  const ultimo = d.pontos[d.pontos.length - 1];
  const pts = ultimo && ultimo[0] >= t ? d.pontos : somarPonto<PontoVacuo>(d.pontos, [Math.round(t), micronsFim]);
  return { ...s, decaimento: { ...d, pontos: pts, fim: agora.toISOString(), micronsFim } };
}

export function cancelarDecaimento(s: ServicoVacuo): ServicoVacuo {
  return { ...s, decaimento: null };
}

export type Aviso = 'meta' | 'decaimento';

/**
 * Uma leitura do vacuômetro (null = acima da faixa). Acompanha a curva, a menor pressão, a meta
 * e o decaimento; termina o decaimento sozinho quando dá o tempo. Devolve o serviço novo e o aviso
 * a dar (meta atingida ou fim do teste), se houver.
 */
export function registrarMicrons(s: ServicoVacuo, leitura: number | null, agora: Date): { s: ServicoVacuo; aviso: Aviso | null } {
  const m = leitura ?? FUNDO_VACUOMETRO;
  const d = s.decaimento;
  if (d && !d.fim) {
    const t = (agora.getTime() - Date.parse(d.inicio)) / 1000;
    if (t >= d.minutos * 60) return { s: terminarDecaimento(s, m, agora), aviso: 'decaimento' };
    const ultimo = d.pontos[d.pontos.length - 1];
    if (ultimo && t - ultimo[0] < PASSO_CURVA_S) return { s, aviso: null };
    return { s: { ...s, decaimento: { ...d, pontos: somarPonto<PontoVacuo>(d.pontos, [Math.round(t), m]) } }, aviso: null };
  }
  if (!s.vacuoInicio || d) return { s, aviso: null };
  let n = s;
  let aviso: Aviso | null = null;
  if (s.menor === null || m < s.menor) n = { ...n, menor: m };
  if (!s.metaEm && m <= s.meta) { n = { ...n, metaEm: agora.toISOString() }; aviso = 'meta'; }
  const t = (agora.getTime() - Date.parse(s.vacuoInicio)) / 1000;
  const ultimo = s.curva[s.curva.length - 1];
  if (!ultimo || t - ultimo[0] >= PASSO_CURVA_S) n = { ...n, curva: somarPonto<PontoVacuo>(s.curva, [Math.round(t), m]) };
  return { s: n, aviso };
}

/* ---------- Resultados ---------- */

export function resultadoN2(s: ServicoVacuo, altitudeM: number): ResultadoN2 | null {
  return s.n2Inicio && s.n2Fim ? avaliarN2(s.n2Inicio, s.n2Fim, s.unidade, altitudeM, s.toleranciaPsi) : null;
}

export function resultadoDecaimento(d: Decaimento | null): AvaliacaoDecaimento | null {
  return d && d.fim && d.micronsFim !== undefined ? avaliarDecaimento(d.microns0, d.micronsFim, d.limite, d.pontos) : null;
}

/* ---------- Guardar no celular e avisar as telas ---------- */

function ler(chave: string): unknown {
  try { const t = localStorage.getItem(chave); return t ? JSON.parse(t) : null; } catch { return null; }
}
function gravar(chave: string, valor: unknown) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem armazenamento */ }
}

let atual: ServicoVacuo | null = null;
const ouvintes = new Set<(s: ServicoVacuo) => void>();

export function servicoAtual(): ServicoVacuo {
  atual ??= lerServico(ler(CHAVE_VACUO));
  return atual;
}

/** Troca o serviço em andamento (grava e avisa as telas). */
export function mudarServico(f: (s: ServicoVacuo) => ServicoVacuo): void {
  const novo = f(servicoAtual());
  if (novo === atual) return;
  atual = novo;
  gravar(CHAVE_VACUO, novo);
  ouvintes.forEach((o) => o(novo));
}

export function useServicoVacuo(): ServicoVacuo {
  const [s, setS] = useState(servicoAtual);
  useEffect(() => {
    ouvintes.add(setS);
    setS(servicoAtual());
    return () => { ouvintes.delete(setS); };
  }, []);
  return s;
}

export function useAjustesVacuo(): [AjustesVacuo, (p: Partial<AjustesVacuo>) => void] {
  const [a, setA] = useState(() => lerAjustes(ler(CHAVE_AJUSTES_VACUO)));
  return [a, (p) => setA((x) => { const n = { ...x, ...p }; gravar(CHAVE_AJUSTES_VACUO, n); return n; })];
}

/** Bipe curto e vibração (onde o celular deixar): meta atingida ou fim do teste. */
export function avisar(): void {
  try { navigator.vibrate?.([300, 150, 300]); } catch { /* sem vibração */ }
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    for (const [i, freq] of [[0, 880], [1, 1175]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq;
      g.gain.value = 0.25;
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.22);
      o.stop(ctx.currentTime + i * 0.22 + 0.18);
    }
    setTimeout(() => void ctx.close().catch(() => undefined), 800);
  } catch { /* sem som */ }
}

/** Liga as leituras do manifold ao teste com nitrogênio em andamento (uma vez, ao abrir o app). */
export function ligarManifold(ouvir: (f: (s: {
  estado: string; quando: number | null;
  leitura: { pBaixa: number | null; pAlta: number | null; tBaixa: number | null; tAlta: number | null } | null;
}) => void) => () => void): () => void {
  let ultima: number | null = null;
  return ouvir((m) => {
    if (m.estado !== 'lendo' || !m.leitura || m.quando === ultima) return;
    ultima = m.quando;
    const s = servicoAtual();
    if (!s.n2Inicio || s.n2Fim) return;
    const n = registrarManifold(s, m.leitura, new Date(m.quando ?? Date.now()));
    if (n !== s) mudarServico(() => n);
  });
}

/** Liga as leituras do vacuômetro ao serviço em andamento (uma vez, ao abrir o app). */
export function ligarVacuometro(ouvir: (f: (s: { estado: string; leitura: { microns: number | null } | null; quando: number | null }) => void) => () => void): () => void {
  let ultima: number | null = null;
  return ouvir((v) => {
    if (v.estado !== 'lendo' || !v.leitura || v.quando === ultima) return;
    ultima = v.quando;
    const s = servicoAtual();
    if (!s.vacuoInicio && !(s.decaimento && !s.decaimento.fim)) return;
    const r = registrarMicrons(s, v.leitura.microns, new Date(v.quando ?? Date.now()));
    if (r.s !== s) mudarServico(() => r.s);
    if (r.aviso) avisar();
  });
}

/* ---------- Texto do comprovante ---------- */

/** Casas decimais de pressão em cada unidade. */
export const CASAS_PRESSAO: Record<UnidadePressao, number> = { psig: 1, bar: 2, kPa: 0, kgfcm2: 2 };

export const hora = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

export const microns = (m: number) => `${Math.round(m).toLocaleString('pt-BR')} µ`;

const minutosEntre = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 60000));

export const TEXTO_DECAIMENTO: Record<AvaliacaoDecaimento['resultado'], string> = {
  passou: 'passou',
  umidade: 'não passou: a subida perdeu força, parece umidade. Faça mais vácuo e repita',
  vazamento: 'não passou: continuou subindo, parece vazamento. Procure o vazamento e repita',
  reprovado: 'não passou: subiu acima do limite. Repita com o vacuômetro ligado para ver a curva',
  cedo: 'não passou: a bomba foi isolada antes de o vácuo ficar abaixo do limite. Faça mais vácuo e repita',
};

/** Linhas do comprovante (sem título) para o texto do atendimento. */
export function textoVacuo(s: ServicoVacuo, altitudeM: number): string[] {
  const linhas: string[] = [];
  const uni = UNIDADES.find((u) => u.id === s.unidade)!.rotulo;
  const p = (v: number) => `${fmt(v, CASAS_PRESSAO[s.unidade])} ${uni}`;
  if (s.n2Inicio) {
    const i = s.n2Inicio;
    linhas.push(`Nitrogênio, início: ${p(i.pressao)} a ${fmt(i.temperatura)} °C (${hora(i.quando)})`);
    if (s.n2Fim) {
      const f = s.n2Fim;
      linhas.push(`Nitrogênio, fim: ${p(f.pressao)} a ${fmt(f.temperatura)} °C (${hora(f.quando)}), depois de ${minutosEntre(i.quando, f.quando)} min`);
      const e = extremosN2(s);
      if (s.monitor.length > 0 && e) {
        linhas.push(`Acompanhado pelo manifold (lado de ${s.lado}): ${s.monitor.length} leituras, menor ${p(e.menor)}, maior ${p(e.maior)}`);
      }
      const r = resultadoN2(s, altitudeM);
      if (r) {
        linhas.push(`Esperado só pela temperatura: ${p(r.esperada)}`);
        linhas.push(r.situacao === 'caiu'
          ? `Resultado: caiu ${p(r.queda)} além do esperado, provável vazamento`
          : r.situacao === 'subiu'
            ? `Resultado: sem queda (subiu ${p(-r.queda)} além do esperado; confira a temperatura)`
            : `Resultado: sem queda (dentro de ${fmt(s.toleranciaPsi)} psi)`);
      }
    }
  }
  if (s.vacuoInicio) {
    const partes = [`Vácuo: começou às ${hora(s.vacuoInicio)}`];
    if (s.metaEm) partes.push(`meta de ${microns(s.meta)} atingida às ${hora(s.metaEm)} (${minutosEntre(s.vacuoInicio, s.metaEm)} min)`);
    else partes.push(`meta de ${microns(s.meta)}`);
    if (s.menor !== null) partes.push(`menor ${microns(s.menor)}`);
    linhas.push(partes.join(', '));
  }
  const d = s.decaimento;
  if (d) {
    const r = resultadoDecaimento(d);
    if (r && d.micronsFim !== undefined && d.fim) {
      linhas.push(`Decaimento: bomba isolada às ${hora(d.inicio)} com ${microns(d.microns0)}; depois de ${minutosEntre(d.inicio, d.fim)} min, ${microns(d.micronsFim)} (limite ${microns(d.limite)})`);
      linhas.push(`Resultado do decaimento: ${TEXTO_DECAIMENTO[r.resultado]}`);
    } else {
      linhas.push(`Decaimento: bomba isolada às ${hora(d.inicio)} com ${microns(d.microns0)}, teste não terminado`);
    }
  }
  return linhas;
}
