import { useState } from 'preact/hooks';
import { useConfig } from './config';
import { Diagnostico } from './Diagnostico';
import { TabelaPT } from './TabelaPT';
import { PressaoEstatica } from './PressaoEstatica';
import { Faixas } from './Faixas';

const ABAS = [
  { id: 'diag', nome: 'Diagnóstico' },
  { id: 'pt', nome: 'Tabela P×T' },
  { id: 'estatica', nome: 'Pressão estática' },
  { id: 'faixas', nome: 'Faixas' },
] as const;

type Aba = (typeof ABAS)[number]['id'];

export function App() {
  const [cfg, set] = useConfig();
  const [aba, setAba] = useState<Aba>('diag');
  return (
    <>
      <header class="topo">
        <h1>Refrigeração</h1>
        <nav>
          {ABAS.map((a) => (
            <button type="button" class={aba === a.id ? 'ativa' : ''} onClick={() => { setAba(a.id); window.scrollTo(0, 0); }}>{a.nome}</button>
          ))}
        </nav>
      </header>
      <main>
        {aba === 'diag' && <Diagnostico cfg={cfg} set={set} />}
        {aba === 'pt' && <TabelaPT cfg={cfg} set={set} />}
        {aba === 'estatica' && <PressaoEstatica cfg={cfg} set={set} />}
        {aba === 'faixas' && <Faixas cfg={cfg} set={set} />}
      </main>
      <footer class="rodape">Versão 0.1 · diagnóstico · funciona sem internet</footer>
    </>
  );
}
