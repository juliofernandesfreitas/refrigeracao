/**
 * Barra de manifold em miniatura, em cima do desenho: baixa (azul) à esquerda, fluido no meio, alta
 * (vermelha) à direita. Pressões na unidade escolhida nas configurações (a mesma de todas as telas).
 * Fluidos com glide mostram de qual lado da saturação vem cada temperatura (orvalho/Dew na
 * evaporação, bolha/Bubble na condensação). Fluidos inflamáveis ganham o selo da classe (A2L, A3...).
 */
import type { CircuitDiagramState } from '../../../core/simulador';
import { UNIDADES, type UnidadePressao } from '../../../core/unidades';

export interface LadoManifold {
  /** Pressão manométrica na unidade escolhida; null sem leitura (modo Explorador). */
  readonly pressao: number | null;
  readonly temperatura: number | null;
  /** "orvalho · Dew" ou "bolha · Bubble" nos fluidos com glide; null nos puros. */
  readonly ladoSaturacao: string | null;
  /** SH (baixa) ou SC (alta). */
  readonly indicador: { readonly sigla: 'SH' | 'SC'; readonly valor: number | null };
}

export interface DadosManifold {
  readonly fluido: string;
  readonly classe: string;
  /** Glide em K, só para misturas com glide (zeotrópicas). */
  readonly glide: number | null;
  /** Classe de inflamabilidade (A2L, A3, B2L...) ou null quando não inflamável. */
  readonly selo: string | null;
  readonly avisoSelo: string | null;
  readonly unidade: string;
  readonly baixa: LadoManifold;
  readonly alta: LadoManifold;
  readonly comLeituras: boolean;
}

const kPa = (u: UnidadePressao) => UNIDADES.find((x) => x.id === u)!.kPaPorUnidade;

/** Converte pressão manométrica entre unidades (as duas relativas à atmosfera: só muda a escala). */
export function converterPressao(valor: number, de: UnidadePressao, para: UnidadePressao): number {
  return de === para ? valor : (valor * kPa(de)) / kPa(para);
}

/** Números da barra, já convertidos. Função pura. */
export function dadosManifold(estado: CircuitDiagramState, unidade: UnidadePressao): DadosManifold {
  const f = estado.fluido, l = estado.leituras;
  const comGlide = f.mistura && f.glide > 0;
  const conv = (p: number | undefined) => (l && p !== undefined && Number.isFinite(p) ? converterPressao(p, l.unidade, unidade) : null);
  return Object.freeze({
    fluido: f.rotulo,
    classe: f.classe,
    glide: comGlide ? f.glide : null,
    selo: f.inflamabilidade ? f.inflamabilidade.classe : null,
    avisoSelo: f.inflamabilidade?.texto ?? null,
    unidade: UNIDADES.find((x) => x.id === unidade)!.rotulo,
    baixa: Object.freeze({
      pressao: conv(l?.pBaixa), temperatura: l?.tEvaporacao ?? null,
      ladoSaturacao: comGlide ? 'orvalho · Dew' : null,
      indicador: Object.freeze({ sigla: 'SH' as const, valor: l?.sh ?? null }),
    }),
    alta: Object.freeze({
      pressao: conv(l?.pAlta), temperatura: l?.tCondensacaoBolha ?? null,
      ladoSaturacao: comGlide ? 'bolha · Bubble' : null,
      indicador: Object.freeze({ sigla: 'SC' as const, valor: l?.sc ?? null }),
    }),
    comLeituras: l !== null,
  });
}

/** Número com vírgula: pressões com 0 ou 1 casa conforme o tamanho, temperaturas com 1 casa. */
export function numero(v: number | null, casas = 1): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
const casasPressao = (v: number | null, unidade: string) => (v !== null && Math.abs(v) >= 100 && unidade !== 'bar' ? 0 : 1);

interface Props {
  estado: CircuitDiagramState;
  unidade: UnidadePressao;
  /** Modo "Explicar ao Cliente": palavras simples, sem siglas. */
  cliente?: boolean;
}

function Lado({ lado, nome, cor, unidade, cliente, verbo }: { lado: LadoManifold; nome: string; cor: 'baixa' | 'alta'; unidade: string; cliente: boolean; verbo: string }) {
  return (
    <div class={`mm-lado mm-${cor}`}>
      <span class="mm-nome">{nome}</span>
      <span class="mm-pressao">
        {numero(lado.pressao, casasPressao(lado.pressao, unidade))}<small> {unidade}</small>
      </span>
      <span class="mm-temp">
        {cliente ? `${verbo} a ${numero(lado.temperatura)} °C` : `${numero(lado.temperatura)} °C`}
        {!cliente && lado.ladoSaturacao && <span class="mm-dew"> {lado.ladoSaturacao}</span>}
      </span>
      {!cliente && <span class="mm-ind">{lado.indicador.sigla} {numero(lado.indicador.valor)} K</span>}
    </div>
  );
}

export function MiniManifoldBar({ estado, unidade, cliente = false }: Props) {
  const d = dadosManifold(estado, unidade);
  return (
    <div class="mini-manifold" role="group" aria-label={`Manifold: ${d.fluido}`}>
      {d.comLeituras
        ? <Lado lado={d.baixa} nome={cliente ? 'Pressão baixa' : 'Baixa'} cor="baixa" unidade={d.unidade} cliente={cliente} verbo="fervendo" />
        : <div class="mm-lado mm-baixa mm-vazio"><span class="mm-nome">Baixa</span><span class="mm-temp">sem leitura</span></div>}
      <div class="mm-fluido">
        <span class="mm-fluido-nome">{d.fluido}</span>
        {d.glide !== null && !cliente && <span class="mm-glide">glide {numero(d.glide)} K</span>}
        {d.selo
          ? <span class={`mm-selo mm-selo-${d.selo.toLowerCase()}`} title={d.avisoSelo ?? undefined}
            aria-label={`${d.selo}: ${d.avisoSelo ?? 'inflamável'}`}>{cliente ? 'Inflamável' : d.selo}</span>
          : !cliente && <span class="mm-classe">{d.classe}</span>}
      </div>
      {d.comLeituras
        ? <Lado lado={d.alta} nome={cliente ? 'Pressão alta' : 'Alta'} cor="alta" unidade={d.unidade} cliente={cliente} verbo="condensando" />
        : <div class="mm-lado mm-alta mm-vazio"><span class="mm-nome">Alta</span><span class="mm-temp">sem leitura</span></div>}
    </div>
  );
}
