/** O alto do Resultado nos modos: a conclusão com SA e SR no desenho de cada versão. A conclusão e os números vêm prontos. */
import { fmtN } from '../../new/AoVivo';
import type { ConclusaoDoResultado } from '../../manifold/Resultado';
import { Situacao } from '../../manifold/pecas';
import { fmtFaixa } from '../../manifold/Medir';

export function ConclusaoModos({ cima, titulo, tom, lados, demais }: ConclusaoDoResultado) {
  const fora = [lados.baixa, lados.alta].filter((l) => l.estado && l.estado !== 'normal').length + demais.filter((x) => x.estado !== 'normal').length, total = [lados.baixa, lados.alta].filter((l) => l.estado).length + demais.length;
  return (
    <section class={`re re-${tom}`}>
      <div class="re-t"><span class="re-anel" aria-hidden="true" style={{ '--f': total ? fora / total : 0 } as never}><b>{fora}</b></span><div><p>{cima}</p><h2>{titulo}</h2><small>{total === 0 ? 'Sem avaliação' : fora === 0 ? `${total} na faixa` : `${fora} de ${total} fora da faixa`}</small></div></div>
      <div class="re-n">{(['baixa', 'alta'] as const).map((lado) => { const l = lados[lado], f = l.faixa, max = f ? Math.max(f[1] * 1.6, Math.abs(l.delta ?? 0) * 1.12) : 1, pc = (x: number) => `${Math.max(0, Math.min(97, (x / max) * 100))}%`; return (
        <div class={lado} key={lado}><small>{l.rotulo}</small><b>{l.delta === null ? '–' : fmtN(l.delta)}{l.delta !== null && <i>K</i>}</b>{f && !l.duvidosa && <span class="re-reg" aria-hidden="true"><b style={{ left: pc(f[0]), width: `calc(${pc(f[1])} - ${pc(f[0])})` }} />{l.delta !== null && <i style={{ left: pc(l.delta) }} />}</span>}{l.estado && <Situacao estado={l.estado} />}<span class="cm-faixa">{l.duvidosa ? 'duvidosa, fora da conta' : f ? `faixa ${fmtFaixa(f)}` : ''}</span></div>); })}</div>
      {demais.length > 0 && <ul class="re-d">{demais.map((x) => <li key={x.nome}>{x.nome}<Situacao estado={x.estado} /></li>)}</ul>}
    </section>
  );
}
