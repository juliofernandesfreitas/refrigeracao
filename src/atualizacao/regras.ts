/**
 * Regras da atualização automática (sem acesso a rede ou ao Android, para dar para testar).
 *
 * A cada publicação do site sai um arquivo versao.json, por exemplo:
 *   { "versao": 1764862800, "data": "2026-12-04T15:40:00Z", "pacote": "atualizacao/app-1764862800.zip", "checksum": "<sha256>", "apkMinimo": 0 }
 * "versao" é a hora do commit (segundos), igual no site e no APK montados do mesmo commit.
 * "checksum" é o SHA-256 (hex) do .zip: o atualizador do APK (@capgo/capacitor-updater 8.5x) recusa baixar sem ele.
 * "apkMinimo" é o número do APK (o N de 0.1.N) que o pacote precisa; sobe só quando muda algo nativo.
 */
export interface InfoVersao {
  versao: number;
  data: string;
  pacote: string;
  /** SHA-256 do pacote em hexadecimal (minúsculo); '' quando o site é antigo e não publica. */
  checksum: string;
  apkMinimo: number;
}

export type Decisao = 'atual' | 'baixar' | 'precisa-apk';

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

/** O que fazer com a versão publicada, dada a versão em uso e o APK instalado. */
export function decidir(local: number, remoto: InfoVersao, apk: number, apkDeTeste = false): Decisao {
  if (apkDeTeste) return 'atual'; // APK de um ramo de teste: fica com a própria parte web até instalar outro APK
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
