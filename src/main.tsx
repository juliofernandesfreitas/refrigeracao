import { render } from 'preact';
import { App } from './ui/App';
import { iniciarAtualizacao } from './atualizacao/atualizador';
import './estilo.css';

render(<App />, document.getElementById('app')!);

// Atualização automática: no APK baixa a versão nova do site e troca sozinho;
// na versão web o service worker (modo offline) faz o mesmo.
void iniciarAtualizacao();
