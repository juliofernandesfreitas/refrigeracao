/**
 * Monta a página de quem acompanha a transmissão (npm run visitante), separada do app: sai em dist-visitante, um arquivo só,
 * e é a única coisa que vai para o Firebase Hosting (firebase.json).
 */
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const PAGINA = 'acompanhar.html';
const SEGURANCA = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; "
  + "script-src 'unsafe-inline' https://*.firebaseio.com; connect-src https://*.firebaseio.com wss://*.firebaseio.com; frame-src https://*.firebaseio.com";

function umArquivoSo(): Plugin {
  return {
    name: 'um-arquivo-so',
    generateBundle(_, saida) {
      const partes = Object.values(saida).filter((x) => x.type === 'chunk');
      if (partes.length !== 1) throw new Error('A página do visitante precisa sair num arquivo só.');
      const codigo = partes[0].code.replace(/<\/script/gi, '<\\/script');
      for (const nome of Object.keys(saida)) delete saida[nome];
      const html = readFileSync(PAGINA, 'utf8')
        .replace('<!--SEGURANCA-->', `<meta http-equiv="Content-Security-Policy" content="${SEGURANCA}" />`)
        .replace(/<script type="module"[^>]*><\/script>/, () => `<script>${codigo}</script>`);
      if (html.includes('src="/src') || !html.includes(SEGURANCA)) throw new Error('A página do visitante não foi montada direito.');
      this.emitFile({ type: 'asset', fileName: PAGINA, source: html });
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [umArquivoSo()],
  build: { outDir: 'dist-visitante', modulePreload: false, rollupOptions: { input: 'src/transmissao/pagina/main.ts', output: { format: 'iife' } } },
});
