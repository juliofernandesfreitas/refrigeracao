/// <reference types="vitest/config" />
/// <reference types="node" />
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';
import { build, defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Versão = hora do commit (segundos). É a mesma no site (Netlify) e no APK (GitHub) montados do mesmo commit,
 * então o APK só baixa quando o site tiver um commit mais novo.
 */
function versaoDoCommit(): number {
  try {
    const t = Number(execSync('git log -1 --format=%ct', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim());
    if (Number.isFinite(t) && t > 0) return t;
  } catch { /* sem git: usa a hora da montagem */ }
  return Math.floor(Date.now() / 1000);
}
const VERSAO = versaoDoCommit();

/**
 * Impressão da parte nativa (pastas android/ e native/ do commit). Vai no versao.json do site e no de dentro do APK:
 * se forem diferentes, falta instalar o APK novo. Substitui o número que era ajustado à mão e ficava para trás.
 */
function impressaoNativa(): string {
  try {
    const pastas = execSync('git rev-parse HEAD:android HEAD:native', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return createHash('sha256').update(pastas).digest('hex').slice(0, 16);
  } catch { return ''; } // sem git: não se sabe, e o app não pede APK por isto
}
const NATIVO = impressaoNativa();

/**
 * APK montado no GitHub a partir de um ramo que não é a main (pré-lançamento, para testar no celular).
 * Ele não baixa a parte web da main: ela é de outro código e apagaria justamente o que está em teste.
 */
// Vale também para o APK experimental do Vulkan (tools/simulador/apk-vulkan-teste.sh).
const APK_DE_TESTE = process.env.APK_VULKAN_TESTE === 'true'
  || (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REF_NAME !== 'main');

/**
 * Número do APK que o pacote web precisa (o N de 0.1.N). Suba só quando entrar plugin ou permissão nova
 * no Android: APKs mais antigos deixam de baixar pacotes e mostram "instale o APK novo".
 */
// 25: o plugin @capacitor/app (botão Voltar do Android) entrou no APK 0.1.25; sem ele o duplo Voltar não funciona.
const APK_MINIMO = 25;

/** Página de quem acompanha a transmissão: não faz parte do app, então não vai no pacote do APK nem no cache offline. */
const PAGINA_VISITANTE = 'acompanhar.html';
const SEGURANCA = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; "
  + "script-src 'unsafe-inline' https://*.firebaseio.com; connect-src https://*.firebaseio.com wss://*.firebaseio.com; frame-src https://*.firebaseio.com";

/** Monta acompanhar.html num arquivo só, com o código dentro: o site não entrega os outros arquivos a quem não tem a chave do app. */
function paginaVisitante(): Plugin {
  let saida = 'dist';
  return {
    name: 'pagina-visitante',
    apply: 'build',
    configResolved(c) { saida = c.build.outDir; },
    async writeBundle() {
      const r = await build({
        configFile: false, logLevel: 'warn', publicDir: false,
        build: { write: false, modulePreload: false, rollupOptions: { input: 'src/transmissao/pagina/main.ts', output: { format: 'iife' } } },
      });
      const codigo = (Array.isArray(r) ? r : [r]).flatMap((x) => ('output' in x ? x.output : [])).find((x) => x.type === 'chunk');
      if (codigo?.type !== 'chunk') throw new Error('A página do visitante não foi montada.');
      const html = readFileSync(PAGINA_VISITANTE, 'utf8')
        .replace('<!--SEGURANCA-->', `<meta http-equiv="Content-Security-Policy" content="${SEGURANCA}" />`)
        .replace(/<script type="module"[^>]*><\/script>/, () => `<script>${codigo.code.replace(/<\/script/gi, '<\\/script')}</script>`);
      if (html.includes('src="/src')) throw new Error('O código não entrou na página do visitante.');
      writeFileSync(join(saida, PAGINA_VISITANTE), html);
    },
  };
}

/** Na montagem, grava versao.json e atualizacao/app-<versão>.zip (o app inteiro) para o APK se atualizar sozinho. */
function pacoteAtualizacao(): Plugin {
  let saida = 'dist';
  return {
    name: 'pacote-atualizacao',
    apply: 'build',
    configResolved(c) { saida = c.build.outDir; },
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const arquivos: Record<string, Uint8Array> = {};
        const andar = (pasta: string) => {
          for (const e of readdirSync(pasta, { withFileTypes: true })) {
            const caminho = join(pasta, e.name);
            const nome = relative(saida, caminho).split(sep).join('/');
            if (e.name.startsWith('.') || nome === 'versao.json' || nome === PAGINA_VISITANTE || nome.startsWith('atualizacao/')) continue;
            if (e.isDirectory()) andar(caminho);
            else arquivos[nome] = readFileSync(caminho);
          }
        };
        andar(saida);
        const pacote = `atualizacao/app-${VERSAO}.zip`;
        mkdirSync(join(saida, 'atualizacao'), { recursive: true });
        const zip = zipSync(arquivos, { level: 9 });
        writeFileSync(join(saida, pacote), zip);
        // O atualizador do APK só aceita o pacote com a impressão digital (SHA-256) dele; sem ela, recusa o download.
        const checksum = createHash('sha256').update(zip).digest('hex');
        const info = { versao: VERSAO, data: new Date(VERSAO * 1000).toISOString(), pacote, checksum, apkMinimo: APK_MINIMO, nativo: NATIVO };
        writeFileSync(join(saida, 'versao.json'), JSON.stringify(info, null, 2));
      },
    },
  };
}

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(VERSAO), __APK_DE_TESTE__: JSON.stringify(APK_DE_TESTE), __NATIVO__: JSON.stringify(NATIVO) },
  // Caminhos relativos: o app funciona em qualquer endereço (GitHub Pages, servidor próprio).
  base: './',
  plugins: [
    preact(),
    paginaVisitante(),
    VitePWA({
      registerType: 'prompt', // a troca é feita por src/atualizacao (sozinha ou no botão "Atualizar")
      includeAssets: ['icone.svg', 'icone-192.png', 'icone-512.png'],
      manifest: {
        name: 'Refrigeração: diagnóstico e cálculo',
        short_name: 'Refrigeração',
        description: 'Superaquecimento, sub-resfriamento, tabelas P×T e diagnóstico de falhas.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#EDF1F5',
        theme_color: '#0F2336',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // O arquivo principal passou de 2 MB (240 fluidos): sem isto ele ficaria fora do uso sem internet.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}', 'assets/{manifold,vacuometro,relogio}-*.webp', 'assets/{fullgauge,coel,grafico}_*.webp', 'assets/{mtz80,condensador,evaporador}-*.webp'],
        // As fotos dos aparelhos do tema New (Dispositivos) também ficam offline: são poucos KB.
        // Fotos e desenhos de ligação das controladoras também ficam offline (aba Diagrama elétrico).
        // versao.json e o pacote do APK ficam fora do cache offline.
        globIgnores: ['versao.json', 'atualizacao/**', PAGINA_VISITANTE],
        navigateFallbackDenylist: [/\/acompanhar/],
      },
    }),
    pacoteAtualizacao(),
  ],
  test: { include: ['tests/**/*.test.ts', 'netlify/**/*.test.ts'] },
});
