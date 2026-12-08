/** Versões do app do relógio publicadas no GitHub (Releases com a tag relogio-N). */

export interface VersaoRelogio {
  /** N da tag relogio-N; é o versionCode do APK do relógio. */
  codigo: number;
  nome: string;
  url: string;
  /** Montada de um ramo de trabalho (pré-lançamento), ainda não da main. */
  teste: boolean;
  /** APK do mostrador "Refrigeração" (Watch Face Format) da mesma montagem, se veio junto. */
  mostrador?: string;
}

/** O mostrador vai na mesma Release que o app do relógio, num APK com "Mostrador" no nome. */
const ehMostrador = (nome: string) => /mostrador/i.test(nome);

export const ENDERECO_VERSOES = 'https://api.github.com/repos/juliofernandesfreitas/refrigeracao/releases?per_page=60';

interface ReleaseGitHub {
  tag_name?: string;
  prerelease?: boolean;
  draft?: boolean;
  assets?: { name?: string; browser_download_url?: string }[];
}

/** A versão mais nova do relógio entre as publicadas (as de teste só se pedir). */
export function escolherVersao(releases: unknown, incluirTeste: boolean): VersaoRelogio | null {
  if (!Array.isArray(releases)) return null;
  let melhor: VersaoRelogio | null = null;
  for (const r of releases as ReleaseGitHub[]) {
    const m = /^relogio-(\d+)$/.exec(r.tag_name ?? '');
    if (!m || r.draft) continue;
    const teste = !!r.prerelease;
    if (teste && !incluirTeste) continue;
    const apks = (r.assets ?? []).filter((a) => /\.apk$/i.test(a.name ?? '') && a.browser_download_url?.startsWith('https://'));
    const apk = apks.find((a) => !ehMostrador(a.name!));
    if (!apk) continue;
    const mostrador = apks.find((a) => ehMostrador(a.name!));
    const codigo = Number(m[1]);
    if (!melhor || codigo > melhor.codigo) {
      melhor = { codigo, nome: `0.1.${codigo}`, url: apk.browser_download_url!, teste, ...(mostrador ? { mostrador: mostrador.browser_download_url! } : {}) };
    }
  }
  return melhor;
}

/** Busca a lista no GitHub (repositório público, sem senha). */
export async function buscarVersaoRelogio(incluirTeste: boolean, buscar: typeof fetch = fetch): Promise<VersaoRelogio | null> {
  const r = await buscar(ENDERECO_VERSOES, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
  return escolherVersao(await r.json(), incluirTeste);
}
