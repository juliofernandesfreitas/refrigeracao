/**
 * O circuito desenhado: compressor, condensador, filtro, expansão e evaporador, com as temperaturas de saturação no lugar.
 * O desenho é ilustrativo. O movimento nas linhas só aparece com o manifold lendo e não mede vazão.
 */
import type { Expansao } from '../../core/perfis';
import type { Componente } from '../ciclo';

function Trocador({ x, nome, valor, lado, suspeita }: { x: number; nome: string; valor: string | null; lado: 'baixa' | 'alta'; suspeita: boolean }) {
  const largura = valor ? valor.length * 8.6 + 12 : 0;
  return (
    <g class={`hud-peca ${lado}${suspeita ? ' suspeita' : ''}`}>
      <text x={x + 42} y="16" class="hud-peca-nome">{suspeita ? `! ${nome}` : nome}</text>
      <rect x={x} y="24" width="84" height="76" rx="3" class="hud-troca hud-contorno" />
      <path d={Array.from({ length: 15 }, (_, i) => `M${x + 8 + i * 4.9} 28v68`).join('')} class="hud-aletas" />
      <path d={`M${x + 8} 36H${x + 70}a6.5 6.5 0 0 1 0 13H${x + 14}a6.5 6.5 0 0 0 0 13H${x + 70}a6.5 6.5 0 0 1 0 13H${x + 14}a6.5 6.5 0 0 0 0 13H${x + 76}`} class="hud-serpentina" />
      {valor && <><rect x={x + 42 - largura / 2} y="50" width={largura} height="23" rx="4" class="hud-peca-placa" /><text x={x + 42} y="67" class="hud-peca-valor">{valor}</text></>}
    </g>
  );
}

export function Ciclo({ expansao, suspeitos, evapora, condensa, vivo }: {
  expansao: Expansao; suspeitos: readonly Componente[]; evapora: string | null; condensa: string | null; vivo: boolean;
}) {
  const s = (c: Componente) => suspeitos.includes(c);
  const peca = (c: Componente) => `hud-peca${s(c) ? ' suspeita' : ''}`;
  const marca = (c: Componente, nome: string) => (s(c) ? `! ${nome}` : nome);
  const linhas = [['descarga', 'M210 146H230V36H250'], ['liquido', 'M326 88H346V194H22V88H42'], ['succao', 'M110 100V156H154']] as const;
  return (
    <svg class="hud-ciclo" viewBox="0 0 368 216" role="img"
      aria-label={`Ciclo de refrigeração. ${condensa ? `Condensa a ${condensa}. ` : ''}${evapora ? `Evapora a ${evapora}. ` : ''}${suspeitos.length > 0 ? `Conferir: ${suspeitos.join(', ')}.` : ''}`}>
      <defs>
        <linearGradient id="hud-aco"><stop stop-color="#1B2733" /><stop offset=".35" stop-color="#7D92A5" /><stop offset="1" stop-color="#141D27" /></linearGradient>
        <linearGradient id="hud-filtro"><stop stop-color="#1C3B2F" /><stop offset=".35" stop-color="#4FA27F" /><stop offset="1" stop-color="#10261E" /></linearGradient>
        <linearGradient id="hud-latao"><stop stop-color="#8A6420" /><stop offset=".45" stop-color="#F0C661" /><stop offset="1" stop-color="#8A6420" /></linearGradient>
      </defs>
      {linhas.map(([c, d]) => <g key={c} class={c}><path d={d} class="hud-tubo" />{vivo && <path d={d} class="hud-fluxo" />}</g>)}
      <Trocador x={42} nome="EVAPORADOR" valor={evapora} lado="baixa" suspeita={s('evaporador')} />
      <Trocador x={250} nome="CONDENSADOR" valor={condensa} lado="alta" suspeita={s('condensador')} />
      <g class={peca('compressor')}>
        <text x="180" y="116" class="hud-peca-nome">{marca('compressor', 'COMPRESSOR')}</text>
        <path d="M158 180h-9M202 180h9" stroke="#8AA0B3" stroke-width="5" />
        <path d="M152 170v-32c0-21 56-21 56 0v32c0 15-56 15-56 0z" fill="url(#hud-aco)" stroke="#8AA0B3" stroke-width="1.5" class="hud-contorno" />
        <ellipse cx="180" cy="133" rx="23" ry="6" fill="#C9D8E5" opacity=".3" /><path d="M152 158c0 12 56 12 56 0" fill="none" stroke="#0D151E" stroke-opacity=".55" stroke-width="1.5" />
      </g>
      <g class={peca('filtro')}>
        <text x="296" y="164" class="hud-peca-nome">{marca('filtro', 'FILTRO')}</text>
        <rect x="286" y="172" width="20" height="42" rx="9" fill="url(#hud-filtro)" stroke="#6FBF9C" stroke-width="1.5" class="hud-contorno" />
      </g>
      <g class={peca('expansao')}>
        {expansao === 'capilar'
          ? <><path d="M22 116v46" stroke="var(--cor-superficie)" stroke-width="8" /><path d="M22 116c14 2 14 9 0 10s-14 9 0 10 14 9 0 10-14 9 0 10v6" fill="none" stroke="#E0A25C" stroke-width="3" class="hud-contorno" /></>
          : <><circle cx="22" cy="126" r="8" fill="url(#hud-latao)" stroke="#FFE08A" class="hud-contorno" /><path d="M10 134H34L10 158H34z" fill="url(#hud-latao)" stroke="#FFE08A" stroke-linejoin="round" class="hud-contorno" /></>}
        <text x="38" y="150" class="hud-peca-nome" style="text-anchor:start">{marca('expansao', expansao === 'capilar' ? 'CAPILAR' : expansao === 'vee' ? 'VEE' : 'VET')}</text>
      </g>
    </svg>
  );
}
