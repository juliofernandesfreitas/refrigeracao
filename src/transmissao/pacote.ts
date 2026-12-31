/**
 * O que vai ao visitante: as mesmas contas do pacote do relógio, com a idade de cada medição.
 * Sem nome nem endereço dos aparelhos, sem testes e sem dados do atendimento.
 */
import type { SituacaoAlicate } from '../bluetooth/alicateAoVivo';
import type { Estatistica } from '../bluetooth/cms061';
import type { SituacaoAoVivo } from '../bluetooth/manifoldAoVivo';
import type { SituacaoVacuometro } from '../bluetooth/vacuometroAoVivo';
import type { EscolhaFluido } from '../core/fluidoManifold';
import { alicateDoPacote, pacoteRelogio, type PacoteRelogio } from '../relogio/pacote';

/** idadeMs só vem com valores: há quanto tempo o aparelho mediu, na hora do envio. */
type ComIdade<T> = T & { idadeMs?: number };
export type ManifoldVisto = ComIdade<Omit<NonNullable<PacoteRelogio['manifold']>, 'nome'>>;
export type VacuometroVisto = ComIdade<NonNullable<PacoteRelogio['vacuometro']>>;
export type AlicateVisto = ComIdade<NonNullable<PacoteRelogio['alicate']>>;

export interface PacoteTransmissao { v: 1; manifold?: ManifoldVisto; vacuometro?: VacuometroVisto; alicate?: AlicateVisto }

export interface Instrumentos {
  manifold: SituacaoAoVivo | null;
  vacuometro: SituacaoVacuometro | null;
  alicate: SituacaoAlicate | null;
  estatistica: Estatistica;
}

export function pacoteTransmissao(i: Instrumentos, cfg: EscolhaFluido & { altitude: number }, agora: number): PacoteTransmissao {
  const r = pacoteRelogio(i.manifold, i.vacuometro, cfg, agora, false, undefined, i.alicate ? alicateDoPacote(i.alicate, i.estatistica, agora) : undefined);
  const idade = (quando: number | null | undefined) => Math.max(0, agora - (quando ?? agora));
  const p: PacoteTransmissao = { v: 1 };
  if (r.manifold) {
    const { nome: _, ...m } = r.manifold;
    p.manifold = 'pBaixa' in m ? { ...m, idadeMs: idade(i.manifold?.quando) } : m;
  }
  if (r.vacuometro) p.vacuometro = 'micron' in r.vacuometro ? { ...r.vacuometro, idadeMs: idade(i.vacuometro?.quandoVacuo) } : r.vacuometro;
  if (r.alicate) p.alicate = 'texto' in r.alicate ? { ...r.alicate, idadeMs: idade(i.alicate?.quando) } : r.alicate;
  return p;
}
