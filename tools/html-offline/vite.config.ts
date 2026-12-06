/** Montagem do HTML offline (node tools/html-offline/montar.mjs). Tudo num arquivo só: JS, CSS e imagens. */
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  define: { __VERSAO__: '0' },
  plugins: [preact()],
  build: {
    outDir: fileURLToPath(new URL('../../dist-offline', import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
