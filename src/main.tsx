import { render } from 'preact';
import { App } from './ui/App';
import './estilo.css';

render(<App />, document.getElementById('app')!);

// Modo offline: registra o service worker quando o navegador permite.
// No APK os arquivos já vêm dentro do app, então o service worker não é usado.
const noApk = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() === true;
if (!noApk) import('virtual:pwa-register')
  .then(({ registerSW }) => registerSW({ immediate: true }))
  .catch(() => { /* sem service worker: o app funciona online normalmente */ });
