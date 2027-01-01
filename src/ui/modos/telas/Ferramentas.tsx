/** Ferramentas nos modos: a mesma busca dos outros temas, com as doze arrumadas do jeito de cada modo (por peça, por etapa ou por assunto). */
import { Icone } from '../../comp/Icone';
import { Ferramentas } from '../../manifold/Ferramentas';
import { GRUPOS_FERRAMENTAS, acharFerramenta, type Ferramenta, type OpcaoFerramenta } from '../../manifold/telas';
import { useEscolhas, versaoAtual } from '../escolhas';
import { FUNCOES, funcaoAberta, lugarDa, type Letra } from '../funcoes';
import { LUGAR_INICIAL } from '../../manifold/telas';

/** Junta as ferramentas pelo lugar que a função tem no modo: a peça no Supervisório, a etapa no Atendimento. */
function porLugar(l: Letra): { nome: string; itens: OpcaoFerramenta[] }[] {
  const ordem = [...new Set(FUNCOES.map((f) => lugarDa(f, l)))], m = new Map<string, OpcaoFerramenta[]>();
  for (const f of GRUPOS_FERRAMENTAS.flatMap((g) => g.itens)) { const fn = funcaoAberta(f.id, LUGAR_INICIAL), nome = fn ? lugarDa(fn, l) : 'Sistema'; m.set(nome, [...(m.get(nome) ?? []), f]); }
  return ordem.filter((n) => m.has(n)).map((nome) => ({ nome, itens: m.get(nome)! }));
}
export function FerramentasModos(p: { aoAbrir: (id: Ferramenta, arg?: string) => void; texto: string; setTexto: (t: string) => void }) {
  const [x] = useEscolhas(), v = versaoAtual(x), grupos = v === 'c1' || v === 'c2' || v === 'h' ? porLugar('c') : v === 'd' ? porLugar('d') : GRUPOS_FERRAMENTAS;
  let n = 0;
  return (
    <Ferramentas {...p}>
      {grupos.map((g, k) => (
        <section class="fe" key={g.nome} data-k={k % 4}>
          <h2><span aria-hidden="true">{v === 'd' ? k + 1 : ''}</span>{g.nome}</h2>
          <div class="fe-itens">{g.itens.map((f) => { n++; return <button type="button" key={f.id} onClick={() => p.aoAbrir(f.id)}><span class="fe-ic" aria-hidden="true"><Icone nome={f.icone} tamanho={26} espessura={2} /></span><span class="fe-cod" aria-hidden="true">F{String(n).padStart(2, '0')}</span><span class="fe-t">{acharFerramenta(f.id)!.nome}<small>{f.palavras.split(' ').slice(0, 3).join(', ')}</small></span></button>; })}</div>
        </section>
      ))}
    </Ferramentas>
  );
}
