/**
 * Desenhos dos componentes para a C2 (e para o futuro modo "Montar a minha"). Vista frontal, luz de cima à esquerda.
 * São ilustração: nenhum desenho muda conforme a medida, para não parecer estado real da peça.
 */
export const DefsPecas = () => (
  <defs>
    <linearGradient id="k-aco" x2="1" y2="0"><stop offset="0" stop-color="#5C6A72" /><stop offset=".18" stop-color="#C9D3D8" /><stop offset=".38" stop-color="#F4F8F9" /><stop offset=".62" stop-color="#A8B5BC" /><stop offset="1" stop-color="#4E5B63" /></linearGradient>
    <linearGradient id="k-preto" x2="1" y2="0"><stop offset="0" stop-color="#0B0F12" /><stop offset=".14" stop-color="#343E45" /><stop offset=".27" stop-color="#8C9AA3" /><stop offset=".4" stop-color="#3B464D" /><stop offset=".78" stop-color="#171D21" /><stop offset=".94" stop-color="#3E4A52" /><stop offset="1" stop-color="#0B0F12" /></linearGradient>
    <linearGradient id="k-lata" x2="1" y2="0"><stop offset="0" stop-color="#6B4A12" /><stop offset=".25" stop-color="#E9C46A" /><stop offset=".42" stop-color="#FFF0BE" /><stop offset=".7" stop-color="#C2923A" /><stop offset="1" stop-color="#5F400D" /></linearGradient>
    <linearGradient id="k-cobre" x2="1" y2="0"><stop offset="0" stop-color="#6E2F12" /><stop offset=".3" stop-color="#E9955F" /><stop offset=".45" stop-color="#FFD9BC" /><stop offset=".7" stop-color="#B9602E" /><stop offset="1" stop-color="#5A240C" /></linearGradient>
    <linearGradient id="k-cobreV" x2="0" y2="1"><stop offset="0" stop-color="#8A4420" /><stop offset=".3" stop-color="#FFD0AC" /><stop offset=".6" stop-color="#C46B36" /><stop offset="1" stop-color="#5A240C" /></linearGradient>
    <linearGradient id="k-acoV" x2="0" y2="1"><stop offset="0" stop-color="#6E7C84" /><stop offset=".28" stop-color="#F6FAFB" /><stop offset=".62" stop-color="#A6B3BA" /><stop offset="1" stop-color="#4E5B63" /></linearGradient>
    <linearGradient id="k-gab" x2="0" y2="1"><stop offset="0" stop-color="#F9FBFC" /><stop offset=".5" stop-color="#D9E1E5" /><stop offset="1" stop-color="#A9B6BC" /></linearGradient>
    <linearGradient id="k-gabE" x2="0" y2="1"><stop offset="0" stop-color="#7C8B94" /><stop offset=".12" stop-color="#56646D" /><stop offset="1" stop-color="#2C363C" /></linearGradient>
    <radialGradient id="k-furo" cx=".5" cy=".42"><stop offset="0" stop-color="#26323A" /><stop offset=".75" stop-color="#0D1418" /><stop offset="1" stop-color="#020506" /></radialGradient>
    <radialGradient id="k-vid" cx=".36" cy=".3"><stop offset="0" stop-color="#F2FBFD" /><stop offset=".45" stop-color="#A7C3CB" /><stop offset="1" stop-color="#46626B" /></radialGradient>
    <pattern id="k-aleta" width="3" height="8" patternUnits="userSpaceOnUse"><path d="M0 0h1.7v8H0z" fill="#C3CED4" /><path d="M1.7 0H3v8H1.7z" fill="#5B6970" /></pattern>
    <pattern id="k-isol" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0h7v7H0z" fill="none" /><path d="M0 1h7" stroke="rgba(255,255,255,.12)" stroke-width="1.2" /></pattern>
  </defs>
);

/** Tubo de cobre com volume: sombra, corpo, luz. As luvas de solda vão nos pontos dados. */
export function Tubo({ d, w = 9, luvas = [] }: { d: string; w?: number; luvas?: [number, number, 'h' | 'v'][] }) {
  return <g class="pc-tubo" fill="none" stroke-linejoin="round" stroke-linecap="butt">
    <path d={d} stroke="#431A08" stroke-width={w + 1.6} /><path d={d} stroke="#A9552A" stroke-width={w - 0.6} /><path d={d} stroke="#D98351" stroke-width={w * 0.62} /><path d={d} stroke="#FFD7B8" stroke-width={w * 0.2} opacity=".9" />
    {luvas.map(([x, y, o]) => <rect x={o === 'v' ? x - w / 2 - 1.6 : x - 5} y={o === 'v' ? y - 5 : y - w / 2 - 1.6} width={o === 'v' ? w + 3.2 : 10} height={o === 'v' ? 10 : w + 3.2} rx="1.6" fill={o === 'v' ? 'url(#k-cobre)' : 'url(#k-cobreV)'} stroke="#431A08" stroke-width=".9" />)}
  </g>;
}
/** Linha de sucção com isolamento de espuma. */
export const Isolado = ({ d, w = 17 }: { d: string; w?: number }) => <g fill="none" stroke-linejoin="round" stroke-linecap="butt">
  <path d={d} stroke="#06090B" stroke-width={w + 1.6} /><path d={d} stroke="#232C32" stroke-width={w - 1} /><path d={d} stroke="#46535B" stroke-width={w * 0.5} /><path d={d} stroke="#74848D" stroke-width={w * 0.14} /></g>;

/** Registro de serviço: corpo de latão, haste e tampa. */
export const Registro = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><rect x="-9" y="-7" width="18" height="15" rx="2.5" fill="url(#k-lata)" stroke="#4A300A" /><rect x="-5" y="-15" width="10" height="9" rx="1.5" fill="url(#k-lata)" stroke="#4A300A" stroke-width=".9" /><path d="M-9 -1h18" stroke="#4A300A" stroke-width=".8" opacity=".6" /></g>;

const Grade = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => <g fill="none" stroke="#E9F0F3" stroke-width="1" opacity=".82">
  {[0.32, 0.5, 0.68, 0.85].map((k) => <circle cx={cx} cy={cy} r={r * k} />)}{[0, 45, 90, 135].map((a) => <path d={`M${cx - r} ${cy}H${cx + r}`} transform={`rotate(${a} ${cx} ${cy})`} stroke-width="1.3" />)}
  <circle cx={cx} cy={cy} r={r} stroke="#8E9CA4" stroke-width="3" /><circle cx={cx} cy={cy} r={r * 0.18} fill="#1A2227" stroke="#8E9CA4" /></g>;
export const GradesFrente = ({ fans }: { fans: [number, number, number][] }) => <>{fans.map(([cx, cy, r]) => <Grade cx={cx} cy={cy} r={r} />)}</>;

/** Condensador a ar, aletado, com as curvas de cobre à esquerda. */
export const Condensador = ({ x, y, w, h, fan }: { x: number; y: number; w: number; h: number; fan: [number, number, number] }) => <g>
  {Array.from({ length: 6 }, (_, i) => { const yy = y + 12 + i * ((h - 24) / 5.5); return <path d={`M${x + 8} ${yy}h-7a4.800 4.800 0 0 0 0 9.600h7`} fill="none" stroke="#6E2F12" stroke-width="5.6" />; })}
  {Array.from({ length: 6 }, (_, i) => { const yy = y + 12 + i * ((h - 24) / 5.5); return <path d={`M${x + 8} ${yy}h-7a4.800 4.800 0 0 0 0 9.600h7`} fill="none" stroke="#E9A273" stroke-width="2.6" />; })}
  <rect x={x + 6} y={y} width={w - 6} height={h} rx="5" fill="url(#k-gabE)" stroke="#12181C" stroke-width="1.4" />
  <rect x={x + 13} y={y + 8} width={w - 20} height={h - 16} fill="url(#k-aleta)" stroke="#12181C" /><rect x={x + 13} y={y + 8} width={w - 20} height={h - 16} fill="rgba(16,24,29,.16)" />
  <rect x={fan[0] - fan[2] - 9} y={y + 3} width={(fan[2] + 9) * 2} height={h - 6} rx="4" fill="url(#k-gabE)" stroke="#12181C" />
  <circle cx={fan[0]} cy={fan[1]} r={fan[2] + 1} fill="url(#k-furo)" stroke="#0B1013" stroke-width="2" />
  {[[x + 10, y + 5], [x + w - 5, y + 5], [x + 10, y + h - 5], [x + w - 5, y + h - 5]].map(([a, b]) => <circle cx={a} cy={b} r="1.7" fill="#C9D3D8" />)}
  <path d={`M${x + 22} ${y + h}h16v7h-16zM${x + w - 34} ${y + h}h16v7h-16z`} fill="#2A343A" stroke="#12181C" />
</g>;

/** Evaporador de câmara, com ventiladores, aletas e bandeja. */
export const Evaporador = ({ x, y, w, h, fans }: { x: number; y: number; w: number; h: number; fans: [number, number, number][] }) => <g>
  <path d={`M${x + 24} ${y - 9}v11M${x + w - 24} ${y - 9}v11`} stroke="#8E9CA4" stroke-width="5" />
  <rect x={x} y={y} width={w} height={h} rx="5" fill="url(#k-gab)" stroke="#5F6E76" stroke-width="1.3" />
  <rect x={x + 5} y={y + 6} width="26" height={h - 12} fill="url(#k-aleta)" stroke="#7D8B93" /><rect x={x + w - 31} y={y + 6} width="26" height={h - 12} fill="url(#k-aleta)" stroke="#7D8B93" />
  {fans.map(([cx, cy, r]) => <circle cx={cx} cy={cy} r={r + 1} fill="url(#k-furo)" stroke="#6E7C84" stroke-width="2.4" />)}
  <path d={`M${x - 3} ${y + h}h${w + 6}l-9 10h-${w - 12}z`} fill="url(#k-gab)" stroke="#5F6E76" /><path d={`M${x + w / 2 - 5} ${y + h + 10}h10v8h-10z`} fill="#9AA8AF" stroke="#5F6E76" />
</g>;

/** Compressor hermético: carcaça em duas metades soldadas, caixa de ligação, pés com amortecedor. */
export const Compressor = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => { const m = y + h * 0.5; return <g>
  <path d={`M${x + 4} ${y + h - 6}h-9v7h${w + 10}v-7h-9`} fill="#39444B" stroke="#0B0F12" /><rect x={x + 1} y={y + h} width="15" height="9" rx="2.5" fill="#14191C" /><rect x={x + w - 16} y={y + h} width="15" height="9" rx="2.5" fill="#14191C" />
  <path d={`M${x} ${m}V${y + 34}C${x} ${y + 8} ${x + 18} ${y} ${x + w / 2} ${y}S${x + w} ${y + 8} ${x + w} ${y + 34}V${m}z`} fill="url(#k-preto)" stroke="#06090B" stroke-width="1.3" />
  <path d={`M${x + 1} ${m}V${y + h - 26}C${x + 1} ${y + h - 5} ${x + 20} ${y + h} ${x + w / 2} ${y + h}S${x + w - 1} ${y + h - 5} ${x + w - 1} ${y + h - 26}V${m}z`} fill="url(#k-preto)" stroke="#06090B" stroke-width="1.3" />
  <path d={`M${x + 15} ${y + 20}C${x + 26} ${y + 7} ${x + 48} ${y + 5} ${x + 60} ${y + 8}`} fill="none" stroke="#DCE7EC" stroke-width="4" stroke-linecap="round" opacity=".42" />
  <rect x={x - 3} y={m - 4.500} width={w + 6} height="9" rx="3" fill="url(#k-preto)" stroke="#06090B" /><path d={`M${x - 1} ${m}h${w + 2}`} stroke="#97A6AE" stroke-width=".9" opacity=".7" />
  <g transform={`translate(${x + w * 0.3} ${m + 9})`}><rect width="42" height="32" rx="4" fill="#5A6870" stroke="#0B0F12" /><rect x="2" y="2" width="38" height="28" rx="3" fill="url(#k-gabE)" /><circle cx="6.500" cy="6.500" r="1.500" fill="#C9D3D8" /><circle cx="35.500" cy="25.500" r="1.500" fill="#C9D3D8" /><path d="M22 7l-6.500 9.500h5L18.500 25l7.500-10.500h-5z" fill="#F2C230" /></g>
  <rect x={x + w * 0.27} y={y + 25} width="48" height="20" rx="1.500" fill="#DDE5E8" stroke="#4E5B63" stroke-width=".8" /><path d={`M${x + w * 0.27 + 4} ${y + 31}h26M${x + w * 0.27 + 4} ${y + 35.500}h38M${x + w * 0.27 + 4} ${y + 40}h31`} stroke="#5F6E76" stroke-width="1.500" />
</g>; };

/** Tanque de líquido vertical: válvula em cima, entrada na lateral, embaixo. Sem visor de nível: o nível não é medido. */
export const Tanque = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <g>
  <path d={`M${x + 5} ${y + h - 3}h${w - 10}l5 9h-${w}z`} fill="#2A343A" stroke="#06090B" />
  <rect x={x} y={y} width={w} height={h} rx={w * 0.42} fill="url(#k-preto)" stroke="#06090B" stroke-width="1.3" />
  <path d={`M${x} ${y + 21}q${w / 2} 6 ${w} 0M${x} ${y + h - 21}q${w / 2} 6 ${w} 0`} fill="none" stroke="#06090B" stroke-width="1.6" opacity=".7" /><path d={`M${x + 1} ${y + 23}q${w / 2} 6 ${w - 2} 0`} fill="none" stroke="#97A6AE" stroke-width=".8" opacity=".6" />
  <rect x={x + 10} y={y + h * 0.36} width={w - 20} height="22" rx="1.500" fill="#DDE5E8" /><path d={`M${x + 13} ${y + h * 0.36 + 6}h${w - 28}M${x + 13} ${y + h * 0.36 + 11}h${w - 26}M${x + 13} ${y + h * 0.36 + 16}h${w - 31}`} stroke="#5F6E76" stroke-width="1.400" />
</g>;

export const Filtro = ({ x, y, w = 48 }: { x: number; y: number; w?: number }) => <g><path d={`M${x - 6} ${y - 6}L${x + 6} ${y - 12}H${x + w - 6}L${x + w + 6} ${y - 6}V${y + 6}L${x + w - 6} ${y + 12}H${x + 6}L${x - 6} ${y + 6}z`} fill="url(#k-acoV)" stroke="#36434A" stroke-width="1.1" />
  <rect x={x + 9} y={y - 12} width={w - 18} height="24" fill="#1F5F8F" stroke="#143C5A" stroke-width=".8" /><path d={`M${x + w - 16} ${y}H${x + 17}m5 -4.500l-5.500 4.500 5.500 4.500`} fill="none" stroke="#fff" stroke-width="2" /></g>;
/** Visor com vidro neutro: sem bolha e sem cor de umidade, porque nada disso foi medido. */
export const Visor = ({ x, y }: { x: number; y: number }) => <g><path d={`M${x - 17} ${y - 7}h34v14h-34z`} fill="url(#k-acoV)" stroke="#4A300A" /><path d={`M${x - 14} ${y}l7 -12.500h14l7 12.500-7 12.500h-14z`} fill="url(#k-lata)" stroke="#4A300A" /><circle cx={x} cy={y} r="8.500" fill="url(#k-vid)" stroke="#4A300A" stroke-width="1.500" /><path d={`M${x - 5} ${y - 3}a6 6 0 0 1 5 -3.500`} stroke="#fff" stroke-width="1.700" fill="none" stroke-linecap="round" /></g>;

/** Válvula de expansão termostática: corpo de latão, cabeça e saída do capilar. */
export const Valvula = ({ x, y }: { x: number; y: number }) => <g><path d={`M${x - 8} ${y - 24}h16v10h-16zM${x - 8} ${y + 14}h16v11h-16z`} fill="url(#k-lata)" stroke="#4A300A" /><rect x={x - 11} y={y - 15} width="22" height="30" rx="3" fill="url(#k-lata)" stroke="#4A300A" stroke-width="1.100" /><path d={`M${x - 11} ${y - 6}h22M${x - 11} ${y + 6}h22`} stroke="#4A300A" stroke-width=".8" opacity=".5" />
  <rect x={x + 10} y={y - 5} width="12" height="10" fill="url(#k-acoV)" stroke="#36434A" /><rect x={x + 20} y={y - 16} width="10" height="32" rx="4.500" fill="url(#k-aco)" stroke="#36434A" stroke-width="1.100" /></g>;

/** Pás do ventilador: gira em camada própria, só com transform. */
export const Pas = ({ frio = false }: { frio?: boolean }) => <svg viewBox="-50 -50 100 100" aria-hidden="true">{[0, 72, 144, 216, 288].map((a) => <path transform={`rotate(${a})`} d="M-5 -9C-20 -22 -19 -40 -7 -46 5 -47 17 -41 19 -32 8 -30 4 -22 6 -9z" fill={frio ? '#8496A0' : '#5B6D78'} stroke="#1A2328" stroke-width="1.500" />)}<circle r="10" fill="#2A353B" /></svg>;
