import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { situacaoSimuladorVulkan, type DecisaoMotorSimulador } from '../src/ui/simulador/native/ponteVulkan';
import { APK_COM_DESENHO_ATUAL, APK_COM_SIMULADOR_VULKAN, apkDoDesenho, apkDosRecursos, nomeApk, apkMaisNovo, linhaApkInstalado, apkQueFalta, linkDoApk, dataDaVersao, decidir, escolherMaisNova, lerInfoVersao, numeroApk, podeProcurar, type InfoVersao } from '../src/atualizacao/regras';

const remoto = (versao: number, apkMinimo = 0): InfoVersao => ({ versao, data: '', pacote: `atualizacao/app-${versao}.zip`, checksum: 'a'.repeat(64), apkMinimo });

describe('atualização automática', () => {
  it('aceita o versao.json esperado', () => {
    expect(lerInfoVersao({ versao: 1764862800, data: '2026-12-04T15:40:00Z', pacote: 'atualizacao/app-1764862800.zip', apkMinimo: 3 }))
      .toEqual({ versao: 1764862800, data: '2026-12-04T15:40:00Z', pacote: 'atualizacao/app-1764862800.zip', checksum: '', apkMinimo: 3 });
  });

  it('recusa resposta que não é o versao.json (página de login, lixo)', () => {
    expect(lerInfoVersao(null)).toBeNull();
    expect(lerInfoVersao('<html>')).toBeNull();
    expect(lerInfoVersao({ versao: '10', pacote: 'a.zip' })).toBeNull();
    expect(lerInfoVersao({ versao: 10, pacote: 'index.html' })).toBeNull();
    expect(lerInfoVersao({ versao: -1, pacote: 'a.zip' })).toBeNull();
  });

  it('apkMinimo ausente vale 0', () => {
    expect(lerInfoVersao({ versao: 10, pacote: 'a.zip' })?.apkMinimo).toBe(0);
  });

  it('lê a impressão digital (SHA-256) do pacote, que o atualizador do APK exige', () => {
    const h = 'AB'.repeat(32);
    expect(lerInfoVersao({ versao: 10, pacote: 'a.zip', checksum: h })?.checksum).toBe(h.toLowerCase());
    expect(lerInfoVersao({ versao: 10, pacote: 'a.zip', checksum: 'curto' })?.checksum).toBe('');
    expect(lerInfoVersao({ versao: 10, pacote: 'a.zip' })?.checksum).toBe('');
  });

  it('fica com o endereço que tem a versão mais nova', () => {
    expect(escolherMaisNova([null, null])).toBeNull();
    expect(escolherMaisNova([null, remoto(5)])?.versao).toBe(5);
    expect(escolherMaisNova([remoto(9), remoto(5)])?.versao).toBe(9);
    expect(escolherMaisNova([remoto(5), remoto(9)])?.versao).toBe(9);
    const a = remoto(7); expect(escolherMaisNova([a, remoto(7)])).toBe(a);
  });

  it('lê o número do APK', () => {
    expect(numeroApk('0.1.12')).toBe(12);
    expect(numeroApk(' 0.1.3 ')).toBe(3);
    expect(numeroApk('1.0')).toBe(0);
    expect(numeroApk(undefined)).toBe(0);
  });

  it('baixa só quando a versão publicada é mais nova', () => {
    expect(decidir(100, remoto(100), 5)).toBe('atual');
    expect(decidir(100, remoto(90), 5)).toBe('atual');
    expect(decidir(100, remoto(101), 5)).toBe('baixar');
  });

  it('pede APK novo quando o pacote precisa de um APK mais recente', () => {
    expect(decidir(100, remoto(101, 6), 5)).toBe('precisa-apk');
    expect(decidir(100, remoto(101, 5), 5)).toBe('baixar');
    expect(decidir(100, remoto(100, 9), 5)).toBe('atual');
  });

  it('APK de um ramo de teste não troca a própria parte web pela da main', () => {
    expect(decidir(100, remoto(101), 5, true)).toBe('atual');
    expect(decidir(100, remoto(101, 6), 5, true)).toBe('atual');
  });

  it('formata a data da versão', () => {
    expect(dataDaVersao(0)).toMatch(/^\d{2}\/\d{2}\/19(69|70) \d{2}:\d{2}$/);
  });

  it('respeita o intervalo entre procuras', () => {
    expect(podeProcurar(1000, null, 500)).toBe(true);
    expect(podeProcurar(1000, 600, 500)).toBe(false);
    expect(podeProcurar(1100, 600, 500)).toBe(true);
  });
});

describe('Linha "APK instalado" em Atualizações', () => {
  it('some com o APK em dia, no navegador ou sem número', () => {
    expect(linhaApkInstalado(187, 0, 0)).toBeNull();
    expect(linhaApkInstalado(0, 150, 150)).toBeNull();
  });
  it('aparece só quando falta instalar APK', () => {
    expect(linhaApkInstalado(182, 0, 186)).toBe('APK instalado: 0.1.182 (falta o novo)');
    expect(linhaApkInstalado(100, 150, 0)).toBe('APK instalado: 0.1.100 (falta o novo)');
  });
  it('a tela usa essa regra e não escreve "em dia" ao lado do APK', () => {
    const fonte = readFileSync(new URL('../src/ui/Atualizacoes.tsx', import.meta.url), 'utf8');
    expect(fonte).toContain('linhaApkInstalado(');
    expect(fonte).not.toMatch(/APK instalado[^\n]*em dia/);
    expect(fonte).toContain("'Telas do app: versão'"); // o número da versão das telas fica na primeira linha
  });
});

describe('APK antigo', () => {
  it('só pede APK quando a própria atualização exige (apkMinimo), nunca por recurso novo', () => {
    expect(apkQueFalta(133)).toBe(0);
    expect(apkQueFalta(182)).toBe(0);
    expect(apkQueFalta(133, 150)).toBe(150);
    expect(apkQueFalta(150, 150)).toBe(0);
    expect(apkQueFalta(0, 150)).toBe(0); // navegador
  });

  it('Atualizações e Simulador respondem o mesmo sobre o APK', () => {
    const semMotor = { motivoFallback: 'plugin_ausente_apk_antigo', vulkanCompativel: false, resumo: '' } as unknown as DecisaoMotorSimulador;
    for (const apk of [133, 182, 185, 186, 187, 200]) {
      const simulador = situacaoSimuladorVulkan(semMotor, apk).tipo === 'precisa-apk';
      expect(apkDosRecursos(apk) > 0, `APK ${apk}`).toBe(simulador);
    }
    expect(apkDosRecursos(182)).toBe(APK_COM_SIMULADOR_VULKAN);
    expect(apkDosRecursos(0)).toBe(0); // navegador, ou número desconhecido
  });

  it('da 193 em diante o nome é 0.2.N, igual ao do apk.yml, e o número continua sendo lido', () => {
    expect([nomeApk(192), nomeApk(193)]).toEqual(['0.1.192', '0.2.193']);
    expect(numeroApk('0.2.193')).toBe(193);
    const yml = readFileSync(new URL('../.github/workflows/apk.yml', import.meta.url), 'utf8');
    expect(yml).toContain('VERSAO_NOME: 0.2.${{ github.run_number }}');
    expect(yml).toContain('Refrigeracao-0.2.${{ github.run_number }}.apk');
    expect(yml).not.toContain('0.1.${{');
  });

  it('Atualizações avisa quando só falta o APK do desenho novo', () => {
    expect(apkDoDesenho(192)).toBe(APK_COM_DESENHO_ATUAL);
    expect(apkDoDesenho(182)).toBe(0); // aí o aviso é o do motor
    expect(apkDoDesenho(193)).toBe(0);
    expect(apkDoDesenho(0)).toBe(0); // navegador
  });

  it('o link é o arquivo publicado em Releases', () => {
    expect(linkDoApk(139)).toBe('https://github.com/juliofernandesfreitas/refrigeracao/releases/download/apk-139/Refrigeracao-0.1.139.apk');
    expect(linkDoApk(193)).toBe('https://github.com/juliofernandesfreitas/refrigeracao/releases/download/apk-193/Refrigeracao-0.2.193.apk');
  });

  it('acha o APK oficial mais novo nas Releases, sem pegar ramo de teste nem o relógio', () => {
    const r = (tag_name: string, prerelease = false, arquivo = `Refrigeracao-${nomeApk(Number(tag_name.slice(4)))}.apk`) =>
      ({ tag_name, prerelease, draft: false, assets: [{ name: arquivo }] });
    expect(apkMaisNovo([r('relogio-34'), r('apk-139'), r('apk-142'), r('apk-150', true), r('apk-151', false, 'captura.png')])).toBe(142);
    expect(apkMaisNovo([r('apk-192'), r('apk-193')])).toBe(193);
    expect(apkMaisNovo({ message: 'API rate limit exceeded' })).toBe(0);
    expect(apkMaisNovo([null, {}, { tag_name: 'apk-143' }])).toBe(0);
  });
});
