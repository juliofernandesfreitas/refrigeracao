/**
 * Faixas de referência por tipo de sistema.
 * Valores da especificação técnica aprovada (material "Termodinâmica e Diagnóstico em
 * Refrigeração"). Todas podem ser editadas pelo usuário no app.
 */

export type Faixa = [number, number];

export type Expansao = 'capilar' | 'vet' | 'vee';

export interface Perfil {
  id: string;
  nome: string;
  expansao: Expansao;
  /** Como o sistema é carregado (texto mostrado ao técnico). */
  carga: string;
  comReservatorio: boolean;
  inverter: boolean;
  /** SA na saída do evaporador (K). null = não se aplica / sem referência. */
  saEvap: Faixa | null;
  /** SA total na sucção do compressor (K). Em capilar, usado só sem SA alvo. */
  saTotal: Faixa | null;
  sr: Faixa | null;
  /**
   * Temperatura de trabalho da câmara ou do ambiente (°C), do mais frio ao mais quente. Editável:
   * aparece no nome do tipo de sistema e o diagnóstico avisa quando o ar medido sai dela.
   * Ausente ou null = sem faixa (ar-condicionado).
   */
  tAmbiente?: Faixa | null;
  /** Diferença ar de retorno (ou câmara) − evaporação (K). */
  dtd: Faixa | null;
  /** Condensação − ar de entrada do condensador (K). */
  ctoa: Faixa | null;
  /** Queda de temperatura do ar no evaporador (K). */
  dtAr: Faixa | null;
  observacao?: string;
}

export const PERFIS_PADRAO: Perfil[] = [
  {
    id: 'ac_capilar', nome: 'Ar-condicionado com capilar ou orifício', expansao: 'capilar',
    carga: 'Pelo SA alvo (ou massa na balança)', comReservatorio: false, inverter: false,
    saEvap: null, saTotal: [5, 12], sr: [3, 8], dtd: [16.6, 22.2], ctoa: [8.3, 16.7], dtAr: [9.4, 11.7],
    observacao: 'Com bulbo úmido do retorno e bulbo seco externo, o app usa o SA alvo no lugar da faixa.',
  },
  {
    id: 'ac_vet', nome: 'Ar-condicionado com válvula de expansão (VET), sem reservatório', expansao: 'vet',
    carga: 'Pelo SR', comReservatorio: false, inverter: false,
    saEvap: [5, 7], saTotal: [8, 17], sr: [3, 8], dtd: [16.6, 22.2], ctoa: [8.3, 16.7], dtAr: [9.4, 11.7],
    observacao: 'SA do evaporador: alvo de 5 a 7 K, faixa útil de 4 a 14 K. SR: use o alvo da placa ± 1,7 K quando houver.',
  },
  {
    id: 'ac_inverter', nome: 'Inverter, multi-split ou VRF (válvula eletrônica)', expansao: 'vee',
    carga: 'Massa na balança e conferência em modo teste', comReservatorio: false, inverter: true,
    saEvap: [3, 6], saTotal: [5, 30], sr: [3, 8], dtd: [16.6, 22.2], ctoa: [8.3, 12.2], dtAr: [9.4, 11.7],
    observacao: 'Meça em modo de resfriamento forçado (frequência fixa) por cerca de 20 minutos.',
  },
  {
    id: 'ref_media', nome: 'Refrigeração média temperatura, VET', expansao: 'vet', tAmbiente: [-18, 0],
    carga: 'Massa ou visor limpo a plena carga (não carregar pelo SR)', comReservatorio: true, inverter: false,
    saEvap: [3, 6], saTotal: [8, 17], sr: [0, 3], dtd: [3.9, 7.3], ctoa: [8.3, 11.1], dtAr: null,
    observacao: 'DTD padrão de câmara (85% UR). Balcão compacto: 8,3 a 13,9 K.',
  },
  {
    id: 'ref_baixa', nome: 'Refrigeração baixa temperatura, VET', expansao: 'vet', tAmbiente: [-40, -18],
    carga: 'Massa ou visor limpo a plena carga (não carregar pelo SR)', comReservatorio: true, inverter: false,
    saEvap: [1, 3], saTotal: [8, 17], sr: [0, 3], dtd: [3.9, 7.3], ctoa: [5.6, 8.3], dtAr: null,
  },
  {
    id: 'camara_resfriados', nome: 'Câmara fria de resfriados, VET', expansao: 'vet', tAmbiente: [0, 10],
    carga: 'Massa ou visor limpo a plena carga (não carregar pelo SR)', comReservatorio: true, inverter: false,
    saEvap: [3, 6], saTotal: [8, 17], sr: [0, 3], dtd: [3.9, 7.3], ctoa: [8.3, 11.1], dtAr: null,
    observacao: 'Mesmas faixas da refrigeração média temperatura. Compare o DTD com o ar da câmara.',
  },
  {
    id: 'camara_congelados', nome: 'Câmara fria de congelados, VET', expansao: 'vet', tAmbiente: [-40, -18],
    carga: 'Massa ou visor limpo a plena carga (não carregar pelo SR)', comReservatorio: true, inverter: false,
    saEvap: [1, 3], saTotal: [8, 17], sr: [0, 3], dtd: [3.9, 7.3], ctoa: [5.6, 8.3], dtAr: null,
    observacao: 'Mesmas faixas da refrigeração baixa temperatura. Vale também para ultracongelados (−30 a −40 °C). Compare o DTD com o ar da câmara.',
  },
  {
    id: 'adega', nome: 'Adega climatizada', expansao: 'vet', tAmbiente: [12, 14],
    carga: 'Pelo SR', comReservatorio: false, inverter: false,
    saEvap: [4, 7], saTotal: [8, 17], sr: [3, 8], dtd: [8, 11], ctoa: [8.3, 11.1], dtAr: null,
    observacao: 'DTD de 8 a 11 K a confirmar: abaixo de 5 K há risco de mofo; acima de 11 K resseca.',
  },
];

/** Número em °C como o técnico lê: vírgula decimal e sinal de menos tipográfico (−18, −2,5, 10). */
function grau(v: number): string {
  return (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',')).replace('-', '−');
}

/** A faixa em ordem (mais fria, mais quente), mesmo que tenha sido digitada invertida. */
export function faixaTempAmbiente(f: Faixa): Faixa {
  return f[0] <= f[1] ? f : [f[1], f[0]];
}

/** Faixa de temperatura da câmara em texto, ex.: "−40 a −18 °C". '' quando o tipo não tem faixa. */
export function textoTempAmbiente(p: Perfil): string {
  if (!p.tAmbiente) return '';
  const [fria, quente] = faixaTempAmbiente(p.tAmbiente);
  return `${grau(fria)} a ${grau(quente)} °C`;
}

/** Nome do tipo de sistema com a faixa de temperatura que o técnico deixou, ex.: "Câmara fria de congelados, VET (−40 a −18 °C)". */
export function nomePerfil(p: Perfil): string {
  const t = textoTempAmbiente(p);
  return t ? `${p.nome} (${t})` : p.nome;
}

export type TipoCompressor = 'hermetico_refrig' | 'alternativo_scroll' | 'scroll_copeland';

export const COMPRESSORES: { id: TipoCompressor; nome: string; limiteDescarga: number }[] = [
  { id: 'hermetico_refrig', nome: 'Hermético de refrigeração', limiteDescarga: 107 },
  { id: 'alternativo_scroll', nome: 'Alternativo ou scroll padrão (Danfoss)', limiteDescarga: 130 },
  { id: 'scroll_copeland', nome: 'Scroll Copeland', limiteDescarga: 135 },
];

/** Fluidos de alto expoente isentrópico: Bitzer pede SA de descarga ≥ 30 K. */
const ALTO_EXPOENTE = ['R744', 'R407A', 'R407C', 'R407F', 'R410A', 'R22', 'R717'];

export function saDescargaMinimo(fluidoId: string): number {
  return ALTO_EXPOENTE.includes(fluidoId) ? 30 : 20;
}

export function limiteDescarga(tipo: TipoCompressor, fluidoId: string): number {
  const base = COMPRESSORES.find((c) => c.id === tipo)!.limiteDescarga;
  if (tipo === 'hermetico_refrig' && (fluidoId === 'R448A' || fluidoId === 'R449A')) return 104;
  return base;
}
