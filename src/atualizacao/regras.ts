/**
 * Regras da atualização automática (sem acesso a rede ou ao Android, para dar para testar).
 *
 * A cada publicação do site sai um arquivo versao.json, por exemplo:
 *   { "versao": 1764862800, "data": "2026-12-04T15:40:00Z", "pacote": "atualizacao/app-1764862800.zip", "checksum": "<sha256>", "apkMinimo": 0 }
 * "versao" é a hora do commit (segundos), igual no site e no APK montados do mesmo commit.
 * "checksum" é o SHA-256 (hex) do .zip: o atualizador do APK (@capgo/capacitor-updater 8.5x) recusa baixar sem ele.
 * "nativo" é a impressão da parte nativa do commit: diferente da do APK instalado = falta o APK novo.
 * "apkMinimo" é o número do APK (o N de 0.1.N) que o pacote precisa; sobe só quando muda algo nativo.
 */
export interface InfoVersao {
  versao: number;
  data: string;
  pacote: string;
  /** SHA-256 do pacote em hexadecimal (minúsculo); '' quando o site é antigo e não publica. */
  checksum: string;
  apkMinimo: number;
  /** Impressão da parte nativa; '' quando o site não publica. */
  nativo: string;
}

export type Decisao = 'atual' | 'baixar' | 'precisa-apk' | 'nao-verificado';

/** Confere o versao.json recebido; devolve null se não for o arquivo esperado (ex.: página de login). */
export function lerInfoVersao(x: unknown): InfoVersao | null {
  if (typeof x !== 'object' || x === null) return null;
  const o = x as Record<string, unknown>;
  if (typeof o.versao !== 'number' || !Number.isFinite(o.versao) || o.versao <= 0) return null;
  if (typeof o.pacote !== 'string' || !o.pacote.endsWith('.zip')) return null;
  return {
    versao: o.versao,
    data: typeof o.data === 'string' ? o.data : '',
    pacote: o.pacote,
    checksum: typeof o.checksum === 'string' && /^[0-9a-f]{64}$/i.test(o.checksum) ? o.checksum.toLowerCase() : '',
    apkMinimo: typeof o.apkMinimo === 'number' && Number.isFinite(o.apkMinimo) ? o.apkMinimo : 0,
    nativo: typeof o.nativo === 'string' ? o.nativo : '',
  };
}

/** Entre as respostas dos endereços (null = não respondeu), fica com a versão mais nova; no empate, a primeira. */
export function escolherMaisNova(respostas: readonly (InfoVersao | null)[]): InfoVersao | null {
  let melhor: InfoVersao | null = null;
  for (const r of respostas) if (r && (!melhor || r.versao > melhor.versao)) melhor = r;
  return melhor;
}

/** Número do APK a partir do nome da versão nativa ("0.1.12" → 12). Desconhecido → 0. */
export function numeroApk(nomeNativo: string | undefined | null): number {
  const m = /^\d+\.\d+\.(\d+)$/.exec((nomeNativo ?? '').trim());
  return m ? Number(m[1]) : 0;
}

/** Nome da versão do APK N, igual ao do arquivo publicado (apk.yml). */
export function nomeApk(n: number): string {
  return `0.1.${n}`;
}

/** Primeiro APK que traz a parte nativa do visualizador de projetos. Abaixo dele, só instalando o APK novo. */
export const APK_COM_VISUALIZADOR = 139;

/**
 * Primeiro APK oficial com o motor Vulkan que desenha a cena atual (ao mudar VERSAO_CENA, subir junto).
 * 186 traz a cena 4. Antes de integrar à main, conferir se é mesmo o número da próxima montagem.
 */
export const APK_COM_SIMULADOR_VULKAN = 186;

/** Primeiro APK que baixa e instala o próximo sozinho. Antes dele, instala-se à mão (BaixarApk). */
export const APK_COM_ATUALIZADOR = 200;

/**
 * APK que a pessoa precisa instalar (0 = nenhum) para continuar recebendo as telas: só vale o mínimo que a
 * própria atualização exige (apkMinimo). A atualização automática só troca a parte web, então um APK antigo
 * fica "na versão mais nova" sem o que é nativo; mas isso só atrapalha dentro de cada recurso nativo
 * (Vulkan, visualizador de projetos), que avisam por conta própria. Aviso geral a cada recurso novo irrita.
 */
export function apkQueFalta(apk: number, apkMinimo = 0): number {
  if (apk <= 0) return 0; // navegador, ou número desconhecido
  return apk < apkMinimo ? apkMinimo : 0;
}

/**
 * APK que falta para usar todos os recursos nativos (0 = em dia, navegador ou número desconhecido).
 * Atualizações mostra isto ao lado do número do APK, para responder o mesmo que o Simulador; não gera aviso geral.
 */
export function apkDosRecursos(apk: number): number {
  return apkQueFalta(apk, Math.max(APK_COM_VISUALIZADOR, APK_COM_SIMULADOR_VULKAN));
}

/** APK que passa a se atualizar sozinho, quando só isso falta (0 = nada a mostrar). */
export function apkDoAtualizador(apk: number): number {
  return apkDosRecursos(apk) > 0 ? 0 : apkQueFalta(apk, APK_COM_ATUALIZADOR);
}

/** APK publicado em Releases. `sha256` vazio quando o GitHub não informa. */
export interface ApkPublicado { numero: number; sha256: string }

/**
 * APK novo a oferecer (null = nenhum). Só quando a parte nativa mudou: uma publicação só de telas ou de
 * documentos também gera APK, mas quem já tem o motor certo não precisa instalar nada.
 */
export function apkParaInstalar(instalado: { apk: number; nativo: string }, nativoNovo: string, publicado: ApkPublicado | null): ApkPublicado | null {
  if (!publicado || instalado.apk <= 0 || publicado.numero <= instalado.apk) return null;
  if (!instalado.nativo || !nativoNovo || instalado.nativo === nativoNovo) return null;
  return publicado;
}

const MOTIVO_APK: Readonly<Record<string, string>> = Object.freeze({
  sem_permissao: 'Falta liberar o app para instalar atualizações. Toque de novo e ligue "Permitir desta fonte".',
  sem_internet: 'O download parou. Confira a internet e tente de novo.',
  sem_espaco: 'Falta espaço no celular para baixar a atualização.',
  nao_publicado: 'O arquivo ainda não está publicado. Tente daqui a alguns minutos.',
  cancelado: 'A instalação foi cancelada.',
  bloqueado: 'O celular bloqueou a instalação. Confira o Bloqueador automático da Samsung.',
  conflito: 'O Android recusou: a assinatura não é a do app instalado.',
  ja_instalado: 'Este APK já está instalado.',
  em_andamento: 'A atualização já está em andamento.',
});

/** Mensagem para a pessoa quando a instalação não termina. */
export function textoFalhaApk(motivo: string): string {
  return MOTIVO_APK[motivo] ?? `Não deu para instalar (${motivo || 'sem resposta'}).`;
}

/**
 * Linha "APK instalado" de Atualizações: só existe quando falta instalar algum APK. Com o APK em dia dois
 * números só confundem (o Júlio pediu para tirar; já voltou uma vez). Em dia, navegador ou desconhecido: null.
 */
export function linhaApkInstalado(apk: number, falta: number, recursos: number): string | null {
  if (apk <= 0 || (falta <= 0 && recursos <= 0)) return null;
  return `APK instalado: ${nomeApk(apk)} (falta o novo)`;
}

/** Endereço do APK N publicado em Releases: o navegador do celular baixa direto. */
export function linkDoApk(n: number): string {
  return `https://github.com/juliofernandesfreitas/refrigeracao/releases/download/apk-${n}/Refrigeracao-${nomeApk(n)}.apk`;
}

/** Lista das Releases (a API pública do GitHub). As do relógio vêm na mesma lista: por isso 100, o máximo da API. */
export const ENDERECO_RELEASES = 'https://api.github.com/repos/juliofernandesfreitas/refrigeracao/releases?per_page=100';

/** APK oficial mais novo, pela lista das Releases (null = não achou). Ramos de teste saem como pré-lançamento. */
export function apkPublicado(releases: unknown): ApkPublicado | null {
  if (!Array.isArray(releases)) return null;
  let melhor: ApkPublicado | null = null;
  for (const r of releases as { tag_name?: unknown; prerelease?: unknown; draft?: unknown; assets?: { name?: unknown; digest?: unknown }[] }[]) {
    const m = /^apk-(\d+)$/.exec(typeof r?.tag_name === 'string' ? r.tag_name : '');
    if (!m || r.prerelease || r.draft || !Array.isArray(r.assets)) continue;
    const numero = Number(m[1]);
    const arquivo = r.assets.find((a) => a?.name === `Refrigeracao-${nomeApk(numero)}.apk`);
    if (!arquivo || numero <= (melhor?.numero ?? 0)) continue;
    const digest = /^sha256:([0-9a-f]{64})$/.exec(typeof arquivo.digest === 'string' ? arquivo.digest : '');
    melhor = { numero, sha256: digest?.[1] ?? '' };
  }
  return melhor;
}

/** Número do APK oficial mais novo (0 = não achou). */
export function apkMaisNovo(releases: unknown): number {
  return apkPublicado(releases)?.numero ?? 0;
}

/** O que fazer com a versão publicada, dada a versão em uso e o APK instalado. */
export function decidir(local: number, remoto: InfoVersao, apk: number, apkDeTeste = false, nativoInstalado?: string | null): Decisao {
  if (apkDeTeste) return 'atual'; // APK de um ramo de teste: fica com a própria parte web até instalar outro APK
  // A versão das telas não comprova a presença da parte nativa. Verificar antes de anunciar sucesso ou baixar.
  // undefined mantém a decisão histórica para consumidores que não consultam a ponte nativa.
  if (nativoInstalado !== undefined) {
    if (apk > 0 && apk < APK_COM_ATUALIZADOR) return 'precisa-apk';
    if (!nativoInstalado || !remoto.nativo) return 'nao-verificado';
    if (nativoInstalado !== remoto.nativo) return 'precisa-apk';
  }
  if (remoto.versao <= local) return 'atual';
  if (remoto.apkMinimo > apk) return 'precisa-apk';
  return 'baixar';
}

/** Data e hora da versão para mostrar ao usuário, no fuso do aparelho. */
export function dataDaVersao(versao: number): string {
  const d = new Date(versao * 1000);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Evita procurar de novo a toda hora: no máximo uma vez a cada intervalo. */
export function podeProcurar(agora: number, ultima: number | null, intervaloMs: number): boolean {
  return ultima === null || agora - ultima >= intervaloMs;
}
