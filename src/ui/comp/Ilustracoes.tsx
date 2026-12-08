/**
 * Ilustrações de catálogo desenhadas no próprio app (SVG, sem fotos de fabricante): compressores pelo
 * formato construtivo e frente dos controladores pelos dados da ficha (botões, saídas e sensores).
 * São representativas: mostram o tipo de peça, não a aparência exata de cada modelo.
 * Sem filtros nem blur: só formas e degradês, leve para rolar a 120 Hz.
 */
import { useId } from 'preact/hooks';
import type { Compressor } from '../../core/compressores';
import type { Controlador, FuncaoRele } from '../../core/controladores/tipos';

/* ───────────────────────── Compressores ───────────────────────── */

export type FormaCompressor = 'domestico' | 'comercial' | 'vertical' | 'scroll' | 'inverter';

export const NOME_FORMA: Record<FormaCompressor, string> = {
  domestico: 'Hermético alternativo doméstico',
  comercial: 'Hermético alternativo comercial',
  vertical: 'Hermético alternativo vertical',
  scroll: 'Scroll',
  inverter: 'Velocidade variável (inverter)',
};

/** Fração de HP da etiqueta ("1 1/2", "3/4", "2") em número. */
export function hpNumero(hp: string): number {
  return hp.split(' ').reduce((s, parte) => {
    const [a, b] = parte.split('/').map(Number);
    return s + (b ? a / b : a);
  }, 0);
}

/** Formato construtivo pelo código do modelo e pelos dados elétricos (o catálogo não guarda a foto da peça). */
export function formaDoCompressor(c: Pick<Compressor, 'fabricante' | 'modelo' | 'partida' | 'potencia_hp' | 'aplicacao'>): FormaCompressor {
  const m = c.modelo.toUpperCase();
  if (c.partida === 'Inverter') return 'inverter';
  // Copeland do catálogo (ZB, ZF, ZR, ZP, CR) é tudo scroll; o Maneurop MTZ da Danfoss é alternativo vertical.
  if (c.fabricante === 'copeland' && /^(Z[A-Z]|CR)/.test(m)) return 'scroll';
  if (/^MTZ/.test(m)) return 'vertical';
  const pequeno = hpNumero(c.potencia_hp) < 0.5 && c.aplicacao.every((a) => a === 'LBP') && c.partida === 'RSIR';
  return pequeno ? 'domestico' : 'comercial';
}

const ROTULO_ILUSTRACAO = 'Ilustração representativa';

/** Degradês do corpo pintado, do cobre e do aço da base. Ids únicos por desenho (useId). */
function Degrades({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0" stop-color="#6B7480" />
        <stop offset="0.38" stop-color="#2C323A" />
        <stop offset="1" stop-color="#14171B" />
      </linearGradient>
      <linearGradient id={`${id}k`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9A5426" />
        <stop offset="0.45" stop-color="#E7A06A" />
        <stop offset="1" stop-color="#8A4A20" />
      </linearGradient>
      <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#A3ACB7" />
        <stop offset="1" stop-color="#5E6773" />
      </linearGradient>
      <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#4A515B" />
        <stop offset="1" stop-color="#1E2227" />
      </linearGradient>
    </defs>
  );
}

/** Tubo de cobre vertical com a ponta aberta (anel mais claro). */
function TuboV({ id, x, y1, y2, r }: { id: string; x: number; y1: number; y2: number; r: number }) {
  return (
    <g>
      <rect x={x - r} y={y1} width={r * 2} height={y2 - y1} fill={`url(#${id}k)`} />
      <ellipse cx={x} cy={y1} rx={r} ry={r * 0.45} fill="#F2C29C" stroke="#8A4A20" stroke-width="0.6" />
    </g>
  );
}

/** Tubo de cobre que sai de lado e sobe (curva em L). */
function TuboL({ id, x1, y, x2, ytopo, r }: { id: string; x1: number; y: number; x2: number; ytopo: number; r: number }) {
  return (
    <g fill="none" stroke-linecap="round">
      <path d={`M${x1} ${y} H${x2 - r * 2} Q${x2} ${y} ${x2} ${y - r * 2} V${ytopo}`} stroke="#8A4A20" stroke-width={r * 2 + 1.2} />
      <path d={`M${x1} ${y} H${x2 - r * 2} Q${x2} ${y} ${x2} ${y - r * 2} V${ytopo}`} stroke={`url(#${id}k)`} stroke-width={r * 2} />
      <ellipse cx={x2} cy={ytopo} rx={r} ry={r * 0.45} fill="#F2C29C" stroke="#8A4A20" stroke-width="0.6" />
    </g>
  );
}

/** Chapa de base com os quatro coxins de borracha. */
function Base({ id, x, y, w }: { id: string; x: number; y: number; w: number }) {
  return (
    <g>
      <path d={`M${x} ${y} h${w} l-6 7 h${-(w - 12)} z`} fill={`url(#${id}a)`} stroke="#4B535E" stroke-width="0.8" />
      {[x + 6, x + w - 14].map((cx) => <rect x={cx} y={y + 5} width="8" height="6" rx="2" fill="#1B1E22" />)}
    </g>
  );
}

function Sombra({ cx, cy, rx }: { cx: number; cy: number; rx: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry="4" class="ilu-sombra" />;
}

/** Brilho de estúdio no alto do corpo. */
function Brilho({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" opacity="0.16" />;
}

function Domestico({ id, inverter }: { id: string; inverter?: boolean }) {
  return (
    <g>
      <Sombra cx={58} cy={95} rx={46} />
      <Base id={id} x={16} y={80} w={84} />
      {/* Corpo: cúpula larga e baixa, típica de geladeira e freezer. */}
      <path d="M20 81 C18 60 24 40 58 37 C92 40 98 60 96 81 Z" fill={`url(#${id}c)`} />
      <path d="M21 66 H95" stroke="#0E1013" stroke-width="1" opacity="0.6" />
      <Brilho cx={44} cy={48} rx={18} ry={6} />
      {/* Sucção, descarga e processo no topo. */}
      <TuboV id={id} x={44} y1={26} y2={41} r={3.2} />
      <TuboV id={id} x={58} y1={22} y2={38} r={2.4} />
      <TuboV id={id} x={72} y1={28} y2={41} r={2.4} />
      {/* Caixa do relé e protetor, na frente do corpo. */}
      <rect x={72} y={58} width={22} height={22} rx="4" fill={`url(#${id}p)`} stroke="#0B0D10" stroke-width="0.8" />
      <rect x={76} y={62} width={14} height={3} rx="1.5" fill="#7A838E" opacity="0.7" />
      {inverter && (
        <g>
          {/* Módulo eletrônico (drive) preso ao lado, com o cabo até o compressor. */}
          <path d="M94 70 C102 70 104 64 104 58" fill="none" stroke="#1B1E22" stroke-width="2.4" />
          <rect x={96} y={34} width={20} height={26} rx="3" fill="#E9EDF1" stroke="#8C96A2" stroke-width="1" />
          <rect x={99} y={38} width={14} height={4} rx="1" fill="#8C96A2" />
          <circle cx={106} cy={52} r="2.2" fill="#2FBF71" />
        </g>
      )}
    </g>
  );
}

function Comercial({ id, capacitor }: { id: string; capacitor: boolean }) {
  return (
    <g>
      <Sombra cx={60} cy={95} rx={50} />
      <Base id={id} x={12} y={80} w={96} />
      {/* Corpo mais alto, com o cordão de solda das duas metades da carcaça. */}
      <path d="M17 81 C14 54 20 24 60 20 C100 24 106 54 103 81 Z" fill={`url(#${id}c)`} />
      <path d="M16 58 C40 62 80 62 104 58" fill="none" stroke="#0E1013" stroke-width="2" opacity="0.7" />
      <path d="M16 57 C40 61 80 61 104 57" fill="none" stroke="#7A838E" stroke-width="0.6" opacity="0.6" />
      <Brilho cx={42} cy={34} rx={20} ry={7} />
      {/* Sucção grossa saindo de lado, descarga fina no topo. */}
      <TuboL id={id} x1={18} y={46} x2={8} ytopo={22} r={3.6} />
      <TuboV id={id} x={66} y1={8} y2={24} r={2.6} />
      <TuboV id={id} x={50} y1={12} y2={24} r={2} />
      {/* Caixa de ligação elétrica. */}
      <rect x={64} y={44} width={32} height={30} rx="4" fill="#5E6773" stroke="#30363E" stroke-width="1" />
      <rect x={66} y={46} width={28} height={8} rx="2" fill="#7A838E" />
      {capacitor && (
        <g>
          {/* Capacitor de partida/permanente preso na caixa. */}
          <rect x={98} y={40} width={12} height={30} rx="5" fill="#2F6FB3" />
          <rect x={98} y={40} width={12} height={6} rx="3" fill="#BFC7D1" />
          <rect x={100} y={50} width={3} height={16} rx="1.5" fill="#FFFFFF" opacity="0.25" />
        </g>
      )}
    </g>
  );
}

function Vertical({ id }: { id: string }) {
  return (
    <g>
      <Sombra cx={60} cy={95} rx={40} />
      <Base id={id} x={24} y={80} w={72} />
      {/* Carcaça cilíndrica alta. */}
      <path d="M36 81 V30 C36 14 84 14 84 30 V81 Z" fill={`url(#${id}c)`} />
      <path d="M36 52 H84" stroke="#0E1013" stroke-width="2" opacity="0.7" />
      <Brilho cx={48} cy={30} rx={8} ry={14} />
      <TuboL id={id} x1={36} y={58} x2={22} ytopo={30} r={3.6} />
      <TuboL id={id} x1={84} y={28} x2={96} ytopo={10} r={2.6} />
      {/* Visor de óleo e caixa elétrica. */}
      <circle cx={52} cy={70} r={4} fill="#BFD8EE" stroke="#30363E" stroke-width="1.2" />
      <rect x={62} y={58} width={20} height={20} rx="3" fill="#5E6773" stroke="#30363E" stroke-width="1" />
    </g>
  );
}

function Scroll({ id }: { id: string }) {
  return (
    <g>
      <Sombra cx={60} cy={95} rx={38} />
      <Base id={id} x={26} y={80} w={68} />
      {/* Cilindro alto com a cúpula de cima soldada: descarga sai bem no alto, sucção de lado embaixo. */}
      <path d="M38 81 V34 H82 V81 Z" fill={`url(#${id}c)`} />
      <path d="M36 36 C36 16 84 16 84 36 Z" fill={`url(#${id}c)`} />
      <rect x={35} y={33} width={50} height={4} rx="2" fill="#0E1013" opacity="0.75" />
      <Brilho cx={50} cy={50} rx={7} ry={16} />
      <TuboV id={id} x={60} y1={6} y2={20} r={2.8} />
      <TuboL id={id} x1={38} y={64} x2={24} ytopo={40} r={3.8} />
      {/* Caixa de bornes redonda, na lateral. */}
      <circle cx={74} cy={56} r={9} fill="#5E6773" stroke="#30363E" stroke-width="1.2" />
      <circle cx={74} cy={56} r={4} fill="#7A838E" />
    </g>
  );
}

/** Desenho do compressor no formato dele, para a vitrine do cartão. */
export function IlustraCompressor({ forma, capacitor = false, classe = '' }: { forma: FormaCompressor; capacitor?: boolean; classe?: string }) {
  const id = `ilu${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg class={`ilu ${classe}`} viewBox="0 0 120 100" role="img" aria-label={`${ROTULO_ILUSTRACAO}: ${NOME_FORMA[forma]}`}>
      <Degrades id={id} />
      {forma === 'domestico' && <Domestico id={id} />}
      {forma === 'inverter' && <Domestico id={id} inverter />}
      {forma === 'comercial' && <Comercial id={id} capacitor={capacitor} />}
      {forma === 'vertical' && <Vertical id={id} />}
      {forma === 'scroll' && <Scroll id={id} />}
    </svg>
  );
}

/* ───────────────────────── Controladores ───────────────────────── */

const ORDEM_LED: FuncaoRele[] = ['rele_compressor', 'rele_degelo', 'rele_ventilador', 'rele_alarme', 'rele_aux', 'rele_aux3', 'rele_aux4', 'rele_luz', 'rele_termostato', 'rele_umidade', 'rele_bomba', 'rele_d1', 'rele_d2', 'rele_d3', 'rele_d4', 'rele_d5', 'rele_d6'];
const NOME_LED: Record<FuncaoRele, string> = { rele_compressor: 'COMP', rele_degelo: 'DEG', rele_ventilador: 'VENT', rele_alarme: 'ALM', rele_aux: 'OUT2', rele_aux3: 'OUT3', rele_aux4: 'OUT4', rele_luz: 'LUZ', rele_termostato: 'THERM', rele_umidade: 'HUMID', rele_bomba: 'BOMBA', rele_d1: 'D1', rele_d2: 'D2', rele_d3: 'D3', rele_d4: 'D4', rele_d5: 'D5', rele_d6: 'D6' };

/** Botões que a ficha cita no texto de acesso ("SET", "P", "▲", "▼"); se não achar, os três de sempre. */
export function botoesDoControlador(c: Pick<Controlador, 'acesso'>): string[] {
  const t = c.acesso;
  const ok = (['SET', 'P', '▲', '▼'] as const).filter((b) => (b === 'P' ? /(^|[\s(])P([\s,.)]|$)/.test(t) : t.includes(b)));
  return ok.length >= 2 ? ok : ['SET', '▲', '▼'];
}

/** Resumo de uma linha para o catálogo: "3 saídas · 2 sensores". */
export function resumoControlador(c: Controlador): string {
  const saidas = c.ligacao.reles.length;
  const dosBornes = new Set(c.ligacao.bornes.filter((b) => b.funcao.startsWith('sensor_')).map((b) => b.funcao)).size;
  const sensores = dosBornes || (c.sensores?.length ?? 0);
  return `${saidas} ${saidas === 1 ? 'saída' : 'saídas'} · ${sensores} ${sensores === 1 ? 'sensor' : 'sensores'}`;
}

/** Frente de um controlador digital de painel: visor de 3 dígitos, luzes das saídas e teclas. */
export function FrenteControlador({ c, classe = '' }: { c: Controlador; classe?: string }) {
  const id = `ilu${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const leds = ORDEM_LED.filter((f) => c.ligacao.reles.some((r) => r.funcao === f));
  const botoes = botoesDoControlador(c);
  const W = 200, H = 100;
  const larguraBotao = 24, vaoBotao = 5;
  const xb0 = W - 18 - botoes.length * larguraBotao - (botoes.length - 1) * vaoBotao;
  return (
    <svg class={`ilu ${classe}`} viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`${ROTULO_ILUSTRACAO}: frente do ${c.modelo}, teclas ${botoes.join(', ')}`}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4A515B" />
          <stop offset="1" stop-color="#16191D" />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2A2F36" />
          <stop offset="1" stop-color="#1A1D21" />
        </linearGradient>
      </defs>
      <ellipse cx={W / 2} cy={H - 5} rx={86} ry="4" class="ilu-sombra" />
      {/* Moldura e face. */}
      <rect x="4" y="6" width={W - 8} height={H - 16} rx="10" fill={`url(#${id}m)`} />
      <rect x="10" y="12" width={W - 20} height={H - 28} rx="6" fill={`url(#${id}f)`} />
      <path d={`M14 14 H${W - 14}`} stroke="#FFFFFF" stroke-width="1" opacity="0.15" stroke-linecap="round" />
      {/* Visor: dígitos apagados ao fundo, como no LED de verdade. */}
      <rect x="18" y="18" width="92" height="34" rx="4" fill="#0A0A0B" stroke="#000000" stroke-width="1" />
      <text x="102" y="46" text-anchor="end" class="ilu-visor ilu-visor-fundo">88.8</text>
      <text x="102" y="46" text-anchor="end" class="ilu-visor">4.5</text>
      {/* Luzes de cada saída que o modelo tem. */}
      {leds.map((f, i) => {
        const x = 24 + i * (leds.length > 5 ? 13 : leds.length > 3 ? 20 : 24);
        return (
          <g>
            <circle cx={x} cy="63" r="2.8" fill={i === 0 ? '#FF4D3D' : '#5A1A16'} />
            <text x={x} y="74" text-anchor="middle" class="ilu-led-rotulo">{NOME_LED[f]}</text>
          </g>
        );
      })}
      {/* Nome do modelo serigrafado na face (sem logotipo do fabricante). */}
      <text x={W - 18} y="30" text-anchor="end" class="ilu-face-modelo" {...(c.modelo.length > 12 ? { textLength: 64, lengthAdjust: 'spacingAndGlyphs' } : {})}>{c.modelo}</text>
      {/* Teclas. */}
      {botoes.map((b, i) => {
        const x = xb0 + i * (larguraBotao + vaoBotao);
        return (
          <g>
            <rect x={x} y="58" width={larguraBotao} height="20" rx="5" fill="#3A4049" stroke="#0E1013" stroke-width="1" />
            <rect x={x + 2} y="59.5" width={larguraBotao - 4} height="4" rx="2" fill="#FFFFFF" opacity="0.12" />
            <text x={x + larguraBotao / 2} y="72" text-anchor="middle" class="ilu-tecla">{b}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ───────────────────────── Fotos (opcionais) ───────────────────────── */

/** Fotos em assets/catalogo-fotos: nome do arquivo = id do modelo, ou forma-<tipo> para um tipo de compressor. */
const FOTOS = import.meta.glob('../../../assets/catalogo-fotos/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const FOTO_POR_NOME: Record<string, string> = Object.fromEntries(
  Object.entries(FOTOS).map(([caminho, url]) => [(caminho.split('/').pop() ?? '').replace(/\.[a-z]+$/i, '').toLowerCase(), url]),
);

/** Foto do modelo, ou do tipo de compressor, ou nada (aí vale o desenho). */
export function fotoDoCatalogo(id: string, forma?: FormaCompressor): string | undefined {
  return FOTO_POR_NOME[id.toLowerCase()] ?? (forma ? FOTO_POR_NOME[`forma-${forma}`] : undefined);
}

/** Foto real quando existir; senão o desenho recebido. */
export function FotoOuDesenho({ foto, alt, desenho }: { foto?: string; alt: string; desenho: preact.ComponentChildren }) {
  if (!foto) return <>{desenho}</>;
  return <img class="ilu ilu-foto" src={foto} alt={alt} loading="lazy" decoding="async" />;
}
