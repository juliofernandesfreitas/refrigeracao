/**
 * Contrato do modelo técnico (ADR-019): o que existe no circuito, como se liga e o estado de cada parte.
 * Só dados em JSON (texto, número, booleano, lista, objeto e null), para o 2D, o 3D e o código nativo
 * lerem o mesmo. A ordem das listas não tem significado, salvo a das ligações de um percurso. A forma oficial, independente de linguagem, é modelo-tecnico.schema.json; estes tipos
 * a acompanham. Mudança incompatível sobe VERSAO_MODELO.
 */

export const VERSAO_MODELO = 1;

/** O que a representação afirma. "quantitativo_validado" exige fonte, referência e erro conhecido. */
export type NivelFidelidade = 'ilustrativo' | 'cinematico' | 'fisico_simplificado' | 'quantitativo_validado';
/** De onde veio um número. */
export type OrigemDado = 'medido' | 'tabela_bcct' | 'calculado_bcct' | 'suposto';

export interface Fidelidade {
  readonly nivel: NivelFidelidade;
  readonly fonte: string | null;
  readonly hipoteses: readonly string[];
  readonly validacao: { readonly referencia: string; readonly erro: string } | null;
}

export type Meio = 'refrigerante' | 'oleo' | 'fluido_do_bulbo' | 'sinal_eletrico';
/** "tomada": transmite pressão ou sinal, sem vazão. */
export type SentidoPorta = 'entrada' | 'saida' | 'tomada';
export type TipoLigacao = 'tubo' | 'tomada_pressao' | 'capilar_sensor' | 'sinal';
export type Linha = 'linha_descarga' | 'linha_liquido' | 'linha_bifasica' | 'linha_succao';

export interface Porta {
  readonly id: string;
  readonly meio: Meio;
  readonly sentido: SentidoPorta;
}

/** Ligação por dentro da peça, de uma porta a outra. */
export interface Passagem {
  readonly de: string;
  readonly para: string;
}

export interface Peca {
  /** Estável e hierárquico: "expansao.diafragma". */
  readonly id: string;
  /** Classe da peça, sem o número: "circuito" em "evaporador.circuito_2". */
  readonly tipo: string;
  readonly nome: string;
  readonly pai: string | null;
  readonly portas: readonly Porta[];
  readonly passagens: readonly Passagem[];
  /** Ligação em cujo tubo a peça está encostada (bulbo, sensor). */
  readonly apoiadaEm: string | null;
  readonly fidelidade: Fidelidade;
}

export interface Ponta {
  readonly peca: string;
  readonly porta: string;
}

export interface Ligacao {
  /** "peça:porta>peça:porta". */
  readonly id: string;
  readonly tipo: TipoLigacao;
  readonly meio: Meio;
  readonly de: Ponta;
  readonly para: Ponta;
  /** Linha do circuito a que o tubo pertence; null por dentro de um trocador e fora do ciclo. */
  readonly linha: Linha | null;
}

export interface Percurso {
  readonly id: string;
  readonly meio: 'refrigerante' | 'oleo';
  /** No sentido do fluxo; onde há ramais, em largura a partir da descarga. */
  readonly ligacoes: readonly string[];
}

export interface PontoMedicao {
  readonly id: string;
  readonly nome: string;
  readonly ligacao: string | null;
  readonly peca: string | null;
}

export interface Montagem {
  readonly compressor: { readonly principio: string; readonly construcao: string };
  readonly expansao: { readonly tipo: string; readonly orificio: string | null; readonly equalizacao: string | null };
  readonly fluidoId: string;
  readonly circuitos: { readonly condensador: number; readonly evaporador: number };
}

/** A estrutura do equipamento. Não muda com o cenário. */
export interface ModeloTecnico {
  readonly versao: typeof VERSAO_MODELO;
  readonly montagem: Montagem;
  readonly pecas: readonly Peca[];
  readonly ligacoes: readonly Ligacao[];
  readonly percursos: readonly Percurso[];
  readonly medicoes: readonly PontoMedicao[];
}

export type NivelAlerta = 'normal' | 'atencao' | 'critico';
export type Geada = 'nenhuma' | 'entrada' | 'total';
export type PadraoFluxo = 'NORMAL' | 'FLASH_GAS' | 'STARVED' | 'FLOODED' | 'HUNTING';

export interface EstadoElemento {
  readonly id: string;
  readonly alerta: NivelAlerta;
  readonly geada: Geada;
  readonly padrao: PadraoFluxo;
}

export interface Grandeza {
  readonly id: string;
  readonly valor: number;
  readonly unidade: string;
  readonly origem: OrigemDado;
  readonly medicao: string | null;
}

/** O que o cenário e as leituras dizem de cada elemento. Nada aqui é calculado pelo modelo. */
export interface EstadoTecnico {
  readonly versao: typeof VERSAO_MODELO;
  readonly cenario: { readonly id: string; readonly semCenario: boolean };
  readonly pecas: readonly EstadoElemento[];
  readonly ligacoes: readonly EstadoElemento[];
  readonly grandezas: readonly Grandeza[];
  readonly fidelidade: Fidelidade;
}

export const ILUSTRATIVO: Fidelidade = Object.freeze({
  nivel: 'ilustrativo', fonte: null, hipoteses: Object.freeze([]), validacao: null,
});
