/**
 * O ciclo com as fotos das peças, na ordem em que o fluido passa: compressor, condensador, expansão, evaporador.
 * As fotos são ilustrativas. O movimento nas linhas só aparece com o manifold lendo e não mede vazão.
 */
import type { Expansao } from '../../core/perfis';
import { nomeExpansao, type Componente } from '../ciclo';
import compressor from '../simulador/components/equipamentos/compressor.webp';
import condensador from '../simulador/components/equipamentos/condensador.webp';
import evaporador from '../simulador/components/equipamentos/evaporador.webp';
import valvula from '../simulador/components/equipamentos/expansao.webp';

const L = 128, A = 85;

function Peca({ x, y, foto, nome, embaixo, suspeita, valor, lado }: { x: number; y: number; foto?: string; nome: string; embaixo?: boolean; suspeita: boolean; valor?: string; lado: 'baixa' | 'alta' }) {
  return (
    <g class={`hud-peca ${lado}${suspeita ? ' suspeita' : ''}`}>
      {foto
        ? <image href={foto} x={x} y={y} width={L} height={A} />
        : <><rect x={x} y={y} width={L} height={A} class="hud-peca-fundo" /><path class="hud-capilar" d={`M${x + 14} ${y + 42}h16c0-26 22-26 22 0s-22 26-22 0c0-26 34-26 34 0s-22 26-22 0c0-26 34-26 34 0s-22 26-22 0c0-26 22-26 22 0h${L - 88}`} /></>}
      <rect x={x} y={y} width={L} height={A} class="hud-peca-borda" />
      <text x={x + L / 2} y={embaixo ? y + A + 15 : y - 7} class="hud-peca-nome">{suspeita ? `! ${nome}` : nome}</text>
      {valor && <><rect x={x + 5} y={y + A - 26} width={valor.length * 8.7 + 12} height="21" rx="3" class="hud-peca-placa" /><text x={x + 11} y={y + A - 10.5} class="hud-peca-valor">{valor}</text></>}
    </g>
  );
}

export function Ciclo({ expansao, suspeitos, evapora, condensa, sa, sr, vivo }: {
  expansao: Expansao; suspeitos: readonly Componente[]; evapora: string | null; condensa: string | null; sa: string | null; sr: string | null; vivo: boolean;
}) {
  const s = (c: Componente) => suspeitos.includes(c);
  const linhas = [['descarga', 'M296 143V103'], ['liquido', 'M232 60H128'], ['mistura', 'M64 103V143'], ['succao', 'M128 185H232']] as const;
  const seta = (x: number, y: number, giro: number, classe: string) => <path d="M-6 -5L5 0L-6 5z" transform={`translate(${x} ${y}) rotate(${giro})`} class={`hud-seta ${classe}`} />;
  return (
    <svg class={`hud-ciclo${vivo ? ' vivo' : ''}`} viewBox="0 0 360 248" role="img"
      aria-label={`Ciclo de refrigeração. ${condensa ? `Condensa a ${condensa}. ` : ''}${evapora ? `Evapora a ${evapora}.` : ''}`}>
      {linhas.map(([c, d]) => <g key={c} class={c}><path d={d} class="hud-tubo" />{vivo && <path d={d} class="hud-fluxo" />}</g>)}
      {seta(296, 121, -90, 'descarga')}{seta(180, 60, 180, 'liquido')}{seta(64, 125, 90, 'mistura')}{seta(180, 185, 0, 'succao')}
      <Peca x={0} y={18} foto={expansao === 'capilar' ? undefined : valvula} nome={nomeExpansao(expansao)} suspeita={s('expansao')} lado="alta" />
      <Peca x={232} y={18} foto={condensador} nome="Condensador" suspeita={s('condensador')} valor={condensa ?? undefined} lado="alta" />
      <Peca x={0} y={143} foto={evaporador} nome="Evaporador" embaixo suspeita={s('evaporador')} valor={evapora ?? undefined} lado="baixa" />
      <Peca x={232} y={143} foto={compressor} nome="Compressor" embaixo suspeita={s('compressor')} lado="baixa" />
      <text x="180" y="42" class="hud-nota-linha">{s('filtro') ? '! Filtro' : 'SR'}</text><text x="180" y="86" class="hud-nota-valor">{sr ?? '–'}</text>
      <text x="180" y="167" class="hud-nota-linha">SA</text><text x="180" y="211" class="hud-nota-valor">{sa ?? '–'}</text>
    </svg>
  );
}
