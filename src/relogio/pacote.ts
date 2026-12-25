/**
 * O que o celular manda ao relógio a cada segundo (mensagem "/refrigeracao/leituras", JSON v1).
 * Formato combinado em relogio/PROTOCOLO.md. O relógio não calcula nada: saturação, SA e SR vão prontos,
 * com as mesmas contas do painel ao vivo (gás do manifold ou o escolhido à mão no app, pressão corrigida pela altitude).
 */
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import { contasDoPainel } from '../bluetooth/painel';
import { fluido as dadosFluido } from '../core/saturacao';
import type { EscolhaFluido } from '../core/fluidoManifold';
import type { EstadoTestesPacote } from './testes';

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

/** Monta o pacote. Pressões sempre em psi relativo (como o manifold manda), temperaturas em °C, vácuo em mícron. */
export function pacoteRelogio(
  m: SituacaoAoVivo | null,
  v: SituacaoVacuometro | null,
  cfg: EscolhaFluido & { altitude: number },
  agora: number,
  internet = false,
  testes?: EstadoTestesPacote,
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
    const l = v.estado === 'lendo' && fresca(v.quando, agora) ? v.leitura : null;
    p.vacuometro = l
      ? { conectado: true, micron: l.microns === null ? null : Math.round(l.microns), bateria: l.bateria === null ? null : Math.round(l.bateria) }
      : { conectado: ativo(v.estado, v.reconectando) };
  }
  if (testes) p.testes = testes;
  return p;
}

/** Tem algum instrumento ligado, ou teste rodando (vale mandar a cada segundo)? */
export function temInstrumento(m: SituacaoAoVivo | null, v: SituacaoVacuometro | null, testeRodando = false): boolean {
  return testeRodando || !!((m && ativo(m.estado, m.reconectando)) || (v && ativo(v.estado, v.reconectando)));
}
