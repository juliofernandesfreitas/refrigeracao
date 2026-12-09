/** Versões do app do relógio publicadas no GitHub (Releases com a tag relogio-N). */

export interface VersaoRelogio {
  /** N da tag relogio-N; é o versionCode do APK do relógio. */
  codigo: number;
  nome: string;
  url: string;
  /** Montada de um ramo de trabalho (pré-lançamento), ainda não da main. */
  teste: boolean;
  /** APKs dos mostradores (Watch Face Format) da mesma montagem, se vieram junto. */
  mostradores?: MostradorRelogio[];
}

export interface MostradorRelogio {
  chave: string;
  nome: string;
  url: string;
}

/** Os mostradores vão na mesma Release que o app do relógio, um APK cada: Relogio-Mostrador-<chave>-0.1.N.apk. */
const ehMostrador = (nome: string) => /mostrador/i.test(nome);

/** Nome que aparece no botão (a chave vem do nome do arquivo; montagens antigas não tinham chave). */
const NOMES_MOSTRADOR: Record<string, string> = {
  '': 'Refrigeração',
  hud: 'HUD Manifold',
  manometros: 'Manômetros',
  cronografo: 'Cronógrafo',
  gelo: 'Gelo e ouro',
  aco: 'Aço',
  corrida: 'Corrida',
};
/** Ordem dos botões: a dos desenhos mostrados ao Júlio; os desconhecidos vão para o fim. */
const ORDEM_MOSTRADOR = ['gelo', 'aco', 'corrida', 'cronografo', 'manometros', 'hud', ''];

export function lerMostrador(arquivo: string, url: string): MostradorRelogio | null {
  const m = /^Relogio-Mostrador-(?:([a-z0-9]+)-)?\d+\.\d+\.\d+\.apk$/i.exec(arquivo);
  if (!m) return null;
  const chave = (m[1] ?? '').toLowerCase();
  return { chave, nome: NOMES_MOSTRADOR[chave] ?? chave, url };
}

function ordenarMostradores(lista: MostradorRelogio[]): MostradorRelogio[] {
  const pos = (c: string) => { const i = ORDEM_MOSTRADOR.indexOf(c); return i < 0 ? ORDEM_MOSTRADOR.length : i; };
  return [...lista].sort((a, b) => pos(a.chave) - pos(b.chave) || a.nome.localeCompare(b.nome));
}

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
    const mostradores = ordenarMostradores(apks.filter((a) => ehMostrador(a.name!))
      .map((a) => lerMostrador(a.name!, a.browser_download_url!))
      .filter((x): x is MostradorRelogio => !!x));
    const codigo = Number(m[1]);
    if (!melhor || codigo > melhor.codigo) {
      melhor = { codigo, nome: `0.1.${codigo}`, url: apk.browser_download_url!, teste, ...(mostradores.length ? { mostradores } : {}) };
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
