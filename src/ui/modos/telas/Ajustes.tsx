/** Ajustes nos modos. Os itens, os valores e as ações vêm de `useAjustes`, os mesmos dos outros temas; aqui só há o desenho. */
import { Chave } from '../../comp/Chave';
import { Icone, type NomeIcone } from '../../comp/Icone';
import { SeletorModoDiagnostico } from '../../comp/SeletorModoDiagnostico';
import { useAjustes, type AssuntoAjuste, type ItemAjuste, type PropsAjustes } from '../../manifold/AjustesManifold';
import { IDENTIDADES, MODOS, useEscolhas } from '../escolhas';

const ASSUNTO: Record<AssuntoAjuste, { icone: NomeIcone; letra: string }> = { medicao: { icone: 'medir', letra: 'M' }, causa: { icone: 'raio', letra: 'D' }, aparelhos: { icone: 'instrumentos', letra: 'B' }, app: { icone: 'engrenagem', letra: 'P' } };

function Item({ i, cod }: { i: ItemAjuste; cod: string }) {
  const meio = <><span class="aj-ic" aria-hidden="true"><Icone nome={i.icone} tamanho={24} espessura={2} /></span><span class="aj-cod" aria-hidden="true">{cod}</span><span class="aj-t">{i.titulo}{'aviso' in i && i.aviso && <span class="cm-ponto" aria-label="Novidade não vista" />}{i.sub && <small>{i.sub}</small>}</span></>;
  if ('aoMudar' in i) return <div class="aj-i aj-liga">{meio}<Chave ligada={i.ligada} rotulo={i.titulo} aoMudar={i.aoMudar} /></div>;
  return <button type="button" class="aj-i" onClick={i.aoTocar}>{meio}{i.valor && <span class="aj-v">{i.valor}</span>}<Icone nome="direita" tamanho={18} /></button>;
}
export function AjustesModos(p: PropsAjustes) {
  const { grupos, folha } = useAjustes(p), [x, poe] = useEscolhas();
  return (
    <>
      <section class="aj-modo" aria-label="Modo e identidade">
        <div class="aj-modos" role="radiogroup" aria-label="Modo">{MODOS.map((m) => <button type="button" role="radio" key={m.id} aria-checked={m.id === x.modo} data-m={m.id} onClick={() => poe({ modo: m.id })}><span class={`tema-mini tema-mini-modo-${m.id}`} aria-hidden="true"><span class="tema-mini-topo" /><span class="tema-mini-cartao" /><span class="tema-mini-cartao curto" /></span>{m.nome}</button>)}</div>
        <div class="cm-fichas" role="radiogroup" aria-label="Identidade">{IDENTIDADES.map((i) => <button type="button" role="radio" key={i.id} aria-checked={i.id === x.identidade} aria-selected={i.id === x.identidade} onClick={() => poe({ identidade: i.id })}>{i.nome}</button>)}</div>
      </section>
      {grupos.map((g) => (
        <section class={`aj aj-${g.cor}`} key={g.cor}>
          <h2><span class="aj-selo" aria-hidden="true"><Icone nome={ASSUNTO[g.cor].icone} tamanho={22} espessura={2.2} /></span>{g.titulo}</h2>
          {g.cor === 'causa' ? <SeletorModoDiagnostico /> : <div class="aj-itens">{g.itens.map((i, n) => <Item key={i.titulo} i={i} cod={`${ASSUNTO[g.cor].letra}${n + 1}`} />)}</div>}
        </section>
      ))}
      {folha}
    </>
  );
}
