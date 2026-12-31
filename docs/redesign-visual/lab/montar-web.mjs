/** Gera os arquivos web do Lab. Uso: node docs/redesign-visual/lab/montar-web.mjs <pasta de saída>. */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { empacota } from '../prototipo/comum.mjs';
const saida = process.argv[2]; if (!saida) throw new Error('informe a pasta de saída');
const { js, css } = await empacota(fileURLToPath(new URL('web/lab.tsx', import.meta.url)));
const erros = "window.__labErros=[];addEventListener('error',function(e){__labErros.push(String(e.message)+' '+(e.filename||'').split('/').pop()+':'+e.lineno)});addEventListener('unhandledrejection',function(e){__labErros.push('promessa: '+String(e.reason))});";
// Uma fonte só: o servidor do relógio sai do código do aplicativo, e os endereços, do atualizador.
const raiz = new URL('../../../', import.meta.url), java = readFileSync(new URL('android/app/src/main/java/app/refrigeracao/campo/CaminhoProprio.java', raiz), 'utf8'), atual = readFileSync(new URL('src/atualizacao/atualizador.ts', raiz), 'utf8'), pega = (t, r) => { const m = r.exec(t); if (!m) throw new Error(`não achei ${r} para o Teste do servidor`); return m[1]; };
const reserva = pega(atual, /ENDERECO_ATUALIZACAO = '([^']+)'/), enderecos = [...pega(atual, /ENDERECOS_PUBLICACAO = \[([\s\S]*?)\];/).matchAll(/^\s*(?:'([^']+)'|ENDERECO_ATUALIZACAO),/gm)].map((m) => m[1] ?? reserva); if (enderecos.length !== 3) throw new Error(`esperava 3 endereços de atualização, achei ${enderecos.length}`);
const servidor = `window.__LAB_SERVIDOR__=${JSON.stringify({ chave: pega(java, /setApiKey\("([^"]+)"/), banco: pega(java, /setDatabaseUrl\("([^"]+)"/), enderecos })};`;
mkdirSync(`${saida}/public`, { recursive: true });
writeFileSync(`${saida}/public/index.html`, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Refrigeração Lab</title><script>${erros}${servidor}</script><link rel="stylesheet" href="lab.css"></head><body><div id="app"></div><script src="lab.js"></script></body></html>\n`);
writeFileSync(`${saida}/public/lab.js`, js); writeFileSync(`${saida}/public/lab.css`, css);
for (const f of ['cordova.js', 'cordova_plugins.js']) writeFileSync(`${saida}/public/${f}`, '');
writeFileSync(`${saida}/capacitor.config.json`, JSON.stringify({ appId: 'app.refrigeracao.lab', appName: 'Refrigeração Lab', webDir: 'dist', loggingBehavior: 'none' }));
writeFileSync(`${saida}/capacitor.plugins.json`, '[]');

// O aplicativo oficial, já montado (npm run build), entra inteiro: mesmas telas, estilos e letras. O pacote de atualização e o trabalhador de cache ficam de fora.
const app = process.env.LAB_APP ?? fileURLToPath(new URL('../../../dist', import.meta.url)); if (!existsSync(`${app}/index.html`)) throw new Error('monte o aplicativo antes: npm run build');
rmSync(`${saida}/public/app`, { recursive: true, force: true });
cpSync(app, `${saida}/public/app`, { recursive: true, filter: (f) => !/\/atualizacao(\/|$)|versao\.json$|\/sw\.js$|\/workbox-|registerSW/.test(f.slice(app.length)) });
// O Lab tem internet só para o Teste do servidor. O aplicativo de dentro continua sem: nada de fora pode mudar uma medição.
// Antes do app: troca a ponte do Android por uma que só tem o botão Voltar. Ele se comporta como instalado, mas não alcança nada do celular.
const ponte = `(function(){var o=[];window.__voltar=function(){o.forEach(function(f){f({canGoBack:true})})};var c={PluginHeaders:[{name:'App',methods:[{name:'addListener'},{name:'removeListener'},{name:'exitApp',rtype:'promise'}]}],nativeCallback:function(p,m,x,f){if(m==='addListener'&&x&&x.eventName==='backButton')o.push(f);return Promise.resolve('1')},nativePromise:function(p,m){if(m==='exitApp'&&parent.__labAppSair)parent.__labAppSair();return Promise.resolve({})}};
try{Object.defineProperty(window,'androidBridge',{value:{postMessage:function(){}},configurable:true,writable:true})}catch(e){window.androidBridge={postMessage:function(){}}}window.Capacitor=c;})();`;
const pag = `${saida}/public/app/index.html`, h = readFileSync(pag, 'utf8'); if (!h.includes('<head>')) throw new Error('index.html do aplicativo sem <head>'); writeFileSync(pag, h.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="connect-src 'self' data: blob:"><script>${ponte}</script>`));
console.log('web do Lab pronta');
