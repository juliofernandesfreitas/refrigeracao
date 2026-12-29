/** Peças do visual da Central do PC: mostrador em arco com régua de pontos, cartão pequeno e situação no topo. */
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import type { UnidadePressao } from '../../core/unidades';
import type { Estado } from '../../core/diagnostico';
import { fundoEscalaPsi, psiPara } from '../../bluetooth/painel';
import { lerNumero } from '../campos';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { CASAS_MOSTRADOR, fmtN, textoConexao } from '../new/AoVivo';
import { arco, polar } from '../new/geometria';
import { TEXTO_ESTADO } from '../comp/EtiquetaEstado';

const INICIO = 135, FIM = 405;
const PONTOS = Array.from({ length: 19 }, (_, i) => polar(73, INICIO + i * 15, 80, 80));

/** Quanto do arco acende: 0 no zero do manômetro, 1 no fundo da escala (250 psi na baixa, 600 na alta, ou mais se a leitura passar). */
export function fracaoPressao(lado: 'baixa' | 'alta', texto: string | undefined, unidade: UnidadePressao): number {
  const v = lerNumero(texto ?? '');
  if (v === undefined) return 0;
  const psi = v / psiPara(1, unidade);
  return Math.min(1, Math.max(0, psi / fundoEscalaPsi(lado, psi)));
}

/** Pressão com as casas do mostrador (38,0 psig): o número não muda de largura a cada leitura. */
export function comCasas(texto: string | undefined, unidade: UnidadePressao): string {
  const v = lerNumero(texto ?? '');
  return v === undefined ? '' : fmtN(v, CASAS_MOSTRADOR[unidade]);
}

export function DesenhoArco({ fracao, cor }: { fracao: number; cor: string }) {
  const id = useId();
  return (
    <svg class="hud-arco" viewBox="0 0 160 136" aria-hidden="true" style={`--tom:${cor}`}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="20" x2="140" y1="0" y2="0"><stop stop-color="#3B82F6" /><stop offset=".75" stop-color="var(--tom)" /></linearGradient></defs>
      {PONTOS.map(([x, y]) => <circle cx={x} cy={y} r="1.4" class="hud-arco-ponto" />)}
      <path d={arco(60, INICIO, FIM, 80, 80)} class="hud-arco-trilho" />
      {fracao > 0 && <path d={arco(60, INICIO, INICIO + (FIM - INICIO) * Math.max(0.01, fracao), 80, 80)} class="hud-arco-valor" stroke={`url(#${id})`} />}
    </svg>
  );
}

export function Arco({ lado, valor, unidade }: { lado: 'baixa' | 'alta'; valor: string | undefined; unidade: UnidadePressao }) {
  return <DesenhoArco fracao={fracaoPressao(lado, valor, unidade)} cor={`var(--cor-${lado})`} />;
}

/** Cor do SA e do SR pelo estado; sem estado, a cor do texto. */
export const corDoEstado = (e: Estado | null): string => (e === null ? 'var(--cor-tinta)' : e === 'normal' ? 'var(--cor-ok)' : 'var(--cor-atencao)');
export const textoEstado = (e: Estado | null, vazio: string): string => (e === null ? vazio : e === 'normal' ? 'Na faixa' : TEXTO_ESTADO[e].palavra);

/** Cartão pequeno: rótulo, número grande, barra e uma linha embaixo. */
export function Mini({ rotulo, valor, unidade, cor, fracao, pe, aoTocar }: {
  rotulo: string; valor: string; unidade: string; cor: string; fracao?: number; pe: ComponentChildren; aoTocar: () => void;
}) {
  return (
    <button type="button" class="hud-cartao hud-mini" style={`--tom:${cor};--canto:${cor}`} onClick={aoTocar}>
      <small>{rotulo}</small>
      <span class={`hud-mini-valor${valor.length > 5 ? ' longo' : ''}`}><b>{valor}</b>{valor !== '–' && <i>{unidade}</i>}</span>
      {fracao !== undefined && <span class="hud-barra" aria-hidden="true"><span style={`transform:scaleX(${fracao.toFixed(3)})`} /></span>}
      <span class="hud-mini-pe">{pe}</span>
    </button>
  );
}

export function Titulo({ cor, children, extra }: { cor: string; children: ComponentChildren; extra?: ComponentChildren }) {
  return <h2 class="hud-titulo"><i style={`background:${cor}`} aria-hidden="true" />{children}{extra && <small>{extra}</small>}</h2>;
}

/** Situação do manifold no topo; tocar abre os instrumentos. */
export function SituacaoTopo({ aoTocar }: { aoTocar: () => void }) {
  const m = useManifoldAoVivo();
  const vivo = m.estado === 'lendo';
  const texto = vivo ? 'Ao vivo' : m.estado === 'parado' && !m.reconectando ? 'Conectar' : textoConexao(m.estado, m.reconectando);
  return <button type="button" class={`hud-situacao${vivo ? ' vivo' : ''}`} onClick={aoTocar} aria-label={`Manifold: ${texto}. Ver instrumentos`}><i aria-hidden="true" />{texto}</button>;
}
