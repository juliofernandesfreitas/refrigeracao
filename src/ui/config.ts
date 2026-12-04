/** Preferências do técnico, guardadas no próprio celular. */
import { useEffect, useState } from 'preact/hooks';
import type { UnidadePressao } from '../core/unidades';
import type { TipoCompressor, Perfil } from '../core/perfis';
import { PERFIS_PADRAO } from '../core/perfis';

export interface Config {
  fluido: string;
  perfil: string;
  compressor: TipoCompressor;
  unidade: UnidadePressao;
  altitude: string;
  perfis: Perfil[];
}

const CHAVE = 'refrigeracao.config.v1';

const PADRAO: Config = {
  fluido: 'R410A', perfil: 'ac_capilar', compressor: 'alternativo_scroll', unidade: 'psig',
  altitude: '0', perfis: PERFIS_PADRAO,
};

function carregar(): Config {
  try {
    const s = localStorage.getItem(CHAVE);
    if (!s) return PADRAO;
    const c = { ...PADRAO, ...JSON.parse(s) } as Config;
    // Garante que perfis novos de versões futuras apareçam.
    const ids = new Set(c.perfis.map((p) => p.id));
    c.perfis = [...c.perfis, ...PERFIS_PADRAO.filter((p) => !ids.has(p.id))];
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
  return [cfg, (m) => setCfg((c) => ({ ...c, ...m }))];
}
