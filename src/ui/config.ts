/** Preferências do técnico, guardadas no próprio celular. */
import { useEffect, useState } from 'preact/hooks';
import { reabrirAvisoFluido } from './avisoFluidoFechado';
import type { UnidadePressao } from '../core/unidades';
import type { TipoCompressor, Perfil } from '../core/perfis';
import { PERFIS_PADRAO, type Faixa } from '../core/perfis';
import type { TipoVinho } from '../core/adega/vinhos';

export interface Config {
  fluido: string;
  /** O fluido foi escolhido à mão e vale mesmo com o manifold em outro gás. false = as contas ao vivo seguem o manifold. */
  fluidoManual: boolean;
  perfil: string;
  compressor: TipoCompressor;
  unidade: UnidadePressao;
  altitude: string;
  perfis: Perfil[];
  /** Vinhos que o cliente quer servir na adega (sugerem a temperatura da adega). */
  vinhos: TipoVinho[];
}

const CHAVE = 'refrigeracao.config.v1';

const PADRAO: Config = {
  fluido: 'R410A', fluidoManual: false, perfil: 'ac_capilar', compressor: 'alternativo_scroll', unidade: 'psig',
  altitude: '0', perfis: PERFIS_PADRAO, vinhos: [],
};

/** Grava a faixa de temperatura de um perfil (ex.: a adega), sem mexer nos outros. */
export function comTempAmbiente(perfis: Perfil[], id: string, tAmbiente: Faixa): Perfil[] {
  return perfis.map((p) => (p.id === id ? { ...p, tAmbiente } : p));
}

/**
 * Junta os perfis salvos no celular com os padrões desta versão. O nome vem sempre do padrão (não é
 * editável); campos novos, como a faixa de temperatura da câmara, entram com o valor padrão sem apagar
 * o que o técnico mudou; perfis novos aparecem no fim.
 */
export function atualizarPerfis(salvos: Perfil[]): Perfil[] {
  const atualizados = salvos.map((p) => {
    const padrao = PERFIS_PADRAO.find((x) => x.id === p.id);
    return padrao ? { ...padrao, ...p, nome: padrao.nome, observacao: padrao.observacao } : p;
  });
  const ids = new Set(atualizados.map((p) => p.id));
  return [...atualizados, ...PERFIS_PADRAO.filter((p) => !ids.has(p.id))];
}

function carregar(): Config {
  try {
    const s = localStorage.getItem(CHAVE);
    if (!s) return PADRAO;
    const c = { ...PADRAO, ...JSON.parse(s) } as Config;
    // Garante que perfis novos de versões futuras apareçam.
    c.perfis = atualizarPerfis(c.perfis);
    return c;
  } catch {
    return PADRAO;
  }
}

export function useConfig(): [Config, (m: Partial<Config>) => void] {
  const [cfg, setCfg] = useState<Config>(carregar);
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch { /* sem armazenamento: segue sem salvar */ }
  }, [cfg]);
  return [cfg, (m) => {
    // Escolheu o fluido ou o modo de novo: o aviso fechado no X pode voltar.
    if ((m.fluido !== undefined && m.fluido !== cfg.fluido) || (m.fluidoManual !== undefined && m.fluidoManual !== cfg.fluidoManual)) reabrirAvisoFluido();
    setCfg((c) => ({ ...c, ...m }));
  }];
}
