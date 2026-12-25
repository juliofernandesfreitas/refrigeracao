/**
 * O que o celular manda ao relógio a cada segundo (mensagem "/refrigeracao/leituras", JSON v1).
 * Formato combinado em relogio/PROTOCOLO.md. O relógio não calcula nada: saturação, SA e SR vão prontos,
 * com as mesmas contas do painel ao vivo (gás do manifold ou o escolhido à mão no app, pressão corrigida pela altitude).
 */
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import { contasDoPainel } from '../bluetooth/painel';
import { fluido as dadosFluido } from '../core/saturacao';
import type { SituacaoAlicate } from '../bluetooth/alicateAoVivo';
import { escalaDe, textoDoVisor, type Estatistica, type LeituraAlicate } from '../bluetooth/cms061';
import { NOME_POSICAO, posicaoDe, type PosicaoFuncao } from '../bluetooth/funcoesAlicate';
import type { EscolhaFluido } from '../core/fluidoManifold';
import type { EstadoTestesPacote } from './testes';

export type AvisoAlicate = 'HOLD' | 'MAX' | 'MIN' | 'REL' | 'BORNE' | 'BATERIA' | 'INRUSH';

/** Alicate amperímetro. Todos os números já estão na `unidade` do visor, com `casas` decimais. */
export interface AlicateRelogio {
  conectado: boolean;
  posicao?: PosicaoFuncao | null;
  funcao?: string;
  /** Como no visor ("12,34", "OL"). */
  texto?: string;
  valor?: number | null;
  unidade?: string;
  casas?: number;
  /** Fundo da escala em uso; null quando a função não tem. */
  escala?: number | null;
  min?: number;
  max?: number;
  auto?: boolean;
  avisos?: AvisoAlicate[];
  /** Há quanto tempo (ms) o alicate leu, quando passa de 1 s: o relógio soma ao tempo do caminho. */
  idadeMs?: number;
}

export interface PacoteRelogio {
  v: 1;
  t: number;
  /** Só quando chegou pela internet (relógio longe do Bluetooth). */
  internet?: true;
  manifold?: {
    conectado: boolean;
    nome?: string | null;
    fluido?: string | null;
    pBaixa?: number | null;
    pAlta?: number | null;
    tBaixa?: number | null;
    tAlta?: number | null;
    satBaixa?: number | null;
    satAlta?: number | null;
    sa?: number | null;
    sr?: number | null;
  };
  vacuometro?: {
    conectado: boolean;
    micron?: number | null;
    bateria?: number | null;
  };
  alicate?: AlicateRelogio;
  /** Testes de campo e alertas, que rodam no celular. Relógio antigo ignora; celular antigo não manda. */
  testes?: EstadoTestesPacote;
  /** Quedas de sinal que já chegaram do relógio: ele para de repetir estas. */
  quedasRecebidas?: string[];
}

/** Uma casa decimal basta no relógio e deixa a mensagem pequena. */
const r1 = (x: number | null | undefined): number | null => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10);

/** Leitura mais velha que isto (ms) não vai ao relógio como se fosse ao vivo. */
export const IDADE_MAXIMA_MS = 5000;
const fresca = (quando: number | null, agora: number) => quando !== null && agora - quando <= IDADE_MAXIMA_MS;

/** O instrumento conta como "ligado" lendo ou reconectando sozinho. */
const ativo = (estado: string, reconectando: boolean) => estado === 'lendo' || reconectando;

/** Nomes por extenso, para ler de relance no relógio. */
const FUNCAO_POR_EXTENSO: Partial<Record<PosicaoFuncao, string>> = {
  adc: 'Corrente contínua', aac: 'Corrente alternada', vdc: 'Tensão contínua', vac: 'Tensão alternada', mvdc: 'Tensão contínua', mvac: 'Tensão alternada',
};

function avisosDe(l: LeituraAlicate): AvisoAlicate[] {
  const a: [boolean, AvisoAlicate][] = [[l.hold, 'HOLD'], [l.max, 'MAX'], [l.min, 'MIN'], [l.rel, 'REL'], [l.borneErrado, 'BORNE'], [l.bateriaFraca, 'BATERIA'], [l.inrush, 'INRUSH']];
  return a.filter(([sim]) => sim).map(([, nome]) => nome);
}

/** O alicate como vai ao relógio; undefined quando não está em uso. */
export function alicateDoPacote(s: SituacaoAlicate, e: Estatistica, agora: number): AlicateRelogio | undefined {
  if (s.estado === 'parado') return undefined;
  const l = s.estado === 'lendo' && fresca(s.quando, agora) ? s.leitura : null;
  if (!l) return { conectado: ativo(s.estado, s.reconectando) };
  const casas = Math.min(l.casas, 4);
  const mostrado = (v: number) => Number((v / l.fator).toFixed(casas));
  const posicao = posicaoDe(l);
  const avisos = avisosDe(l);
  const idadeMs = agora - s.quando!;
  const temEstatistica = e.n > 0 && e.chave === `${l.funcao}${l.rel ? '-rel' : ''}`;
  return {
    conectado: true,
    posicao,
    funcao: (posicao && l.funcao !== 'duty' && (FUNCAO_POR_EXTENSO[posicao] ?? NOME_POSICAO[posicao])) || l.nome,
    texto: textoDoVisor(l),
    valor: l.valor === null ? null : mostrado(l.valor),
    unidade: l.unidade,
    casas,
    escala: escalaDe(l),
    ...(temEstatistica && { min: mostrado(e.min), max: mostrado(e.max) }),
    auto: l.auto,
    ...(avisos.length > 0 && { avisos }),
    ...(idadeMs >= 1000 && { idadeMs }),
  };
}

/** Monta o pacote. Pressões sempre em psi relativo (como o manifold manda), temperaturas em °C, vácuo em mícron. */
export function pacoteRelogio(
  m: SituacaoAoVivo | null,
  v: SituacaoVacuometro | null,
  cfg: EscolhaFluido & { altitude: number },
  agora: number,
  internet = false,
  testes?: EstadoTestesPacote,
  alicate?: AlicateRelogio,
): PacoteRelogio {
  const p: PacoteRelogio = { v: 1, t: agora };
  // O relógio espera mais antes de mostrar "sem sinal" e avisa que está "pela internet".
  if (internet) p.internet = true;
  if (m && m.estado !== 'parado') {
    const l = m.estado === 'lendo' && fresca(m.quando, agora) ? m.leitura : null;
    if (l) {
      const c = contasDoPainel(l, cfg, 'psig', cfg.altitude);
      p.manifold = {
        conectado: true,
        nome: m.aparelho,
        fluido: dadosFluido(c.fluido).rotulo,
        pBaixa: r1(l.pBaixa), pAlta: r1(l.pAlta),
        tBaixa: r1(l.tBaixa), tAlta: r1(l.tAlta),
        satBaixa: r1(c.tEvap), satAlta: r1(c.tCond),
        sa: r1(c.sa), sr: r1(c.sr),
      };
    } else {
      p.manifold = { conectado: ativo(m.estado, m.reconectando), nome: m.aparelho };
    }
  }
  if (v && v.estado !== 'parado') {
    const l = v.estado === 'lendo' && fresca(v.quandoVacuo, agora) ? v.leitura : null;
    p.vacuometro = l
      ? { conectado: true, micron: l.microns === null ? null : Math.round(l.microns), bateria: l.bateria === null ? null : Math.round(l.bateria) }
      : { conectado: ativo(v.estado, v.reconectando) };
  }
  if (alicate) p.alicate = alicate;
  if (testes) p.testes = testes;
  return p;
}

/** Tem algum instrumento ligado, ou teste rodando (vale mandar a cada segundo)? */
export function temInstrumento(m: SituacaoAoVivo | null, v: SituacaoVacuometro | null, testeRodando = false, a: SituacaoAlicate | null = null): boolean {
  return testeRodando || !!((m && ativo(m.estado, m.reconectando)) || (v && ativo(v.estado, v.reconectando)) || (a && ativo(a.estado, a.reconectando)));
}
