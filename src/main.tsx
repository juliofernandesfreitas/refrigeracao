import { render } from 'preact';
import { App } from './ui/App';
import './estilo.css';

render(<App />, document.getElementById('app')!);

// Modo offline: registra o service worker quando o navegador permite.
import('virtual:pwa-register')
  .then(({ registerSW }) => registerSW({ immediate: true }))
  .catch(() => { /* sem service worker: o app funciona online normalmente */ });
