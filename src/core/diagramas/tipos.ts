/**
 * Diagramas elétricos: tipos dos dados. Cada camada fica em um arquivo, sem depender da seguinte:
 *   ficha do controlador (assets/controladores)  → dados técnicos, parâmetros e mapa de bornes (única fonte dos bornes)
 *   circuito do controlador (assets/diagramas/circuitos) → quais bornes ligam em quê (definição das conexões)
 *   componentes (assets/diagramas/componentes.json) → catálogo dos componentes elétricos
 *   montagem (montagem.ts) → modelo do circuito: o que liga a quê, para cada opção escolhida
 *   desenho (desenho.ts) → renderização em SVG
 *   tela (src/ui/DiagramaEletrico.tsx) → interface
 */

/** Como o compressor é comandado. */
export type Montagem = 'pump_down' | 'solenoide' | 'direto_pressostatos' | 'direto' | 'carga_direta';
export type Potencia = 'mono' | 'tri';

export const MONTAGENS: readonly { id: Montagem; nome: string; resumo: string; solenoide: boolean; pressostatos: boolean }[] = [
  { id: 'pump_down', nome: 'Pump down (recomendada)', resumo: 'A saída do controlador fecha a solenoide da linha de líquido; o pressostato de baixa para o compressor depois do recolhimento.', solenoide: true, pressostatos: true },
  { id: 'solenoide', nome: 'Solenoide sem pump down', resumo: 'A saída do controlador liga a solenoide e a contatora do compressor juntas; os pressostatos só protegem.', solenoide: true, pressostatos: true },
  { id: 'direto_pressostatos', nome: 'Direto com pressostatos', resumo: 'Sem solenoide: a saída do controlador liga a contatora do compressor, protegida pelos pressostatos de alta e baixa.', solenoide: false, pressostatos: true },
  { id: 'direto', nome: 'Direto simples', resumo: 'Sem solenoide e sem pressostatos: a saída do controlador liga a contatora do compressor.', solenoide: false, pressostatos: false },
  { id: 'carga_direta', nome: 'Carga direta no relé (como no manual)', resumo: 'O compressor liga direto no relé do controlador, sem contatora, solenoide nem pressostatos, como o desenho do manual. Só serve se a corrente e a potência do compressor couberem no relé; compressor trifásico não pode.', solenoide: false, pressostatos: false },
];

/** Um borne na caixa do controlador, como desenhado (o número liga à ficha). */
export interface BorneCaixa { n: number; rotulo: string; sub?: string; livre?: boolean }

export interface TensaoCircuito {
  id: string; rotulo: string;
  /** Borne de alimentação que fica na mesma linha (L) dos comuns dos relés. */
  linha: number;
  /** Borne de alimentação do outro lado (retorno, N). */
  retorno: number;
  nota?: string;
}

export interface SensorCircuito { id: string; bornes: number[]; rotulo: string; sub: string; opcional?: boolean }

export type PapelSaida = 'compressor' | 'degelo' | 'ventilador' | 'auxiliar';
export interface SaidaCircuito {
  id: PapelSaida;
  /** Borne do contato que fecha (NA). */
  borne: number;
  /** Borne comum do relé. */
  comum: number;
  /** Borne do contato NF, quando o relé é reversível. */
  nf?: number;
  rotulo: string;
  /** Função do borne na ficha (rele_compressor, rele_degelo…): é conferida contra a ficha. */
  funcao: string;
  /** Carga desenhada nesta saída, quando o manual não diz qual é (saída programável): vale só para a saída auxiliar. */
  carga?: { titulo: string; rotulo: string; sub: string };
}

export interface CircuitoControlador {
  controlador: string;
  titulo: string;
  caixa: { linhas: { id: string; rotulo: string; bornes: BorneCaixa[] }[] };
  tensoes: TensaoCircuito[];
  comuns: { borne: number; para: string }[];
  sensores: SensorCircuito[];
  saidas: SaidaCircuito[];
  semDegelo?: boolean;
  /** O que o manual não confirma ou o desenho não cobre: aparece na tela e nos arquivos exportados. */
  pendencias: string[];
}

export interface ComponenteCatalogo { nome: string; sigla: string; simbolo: string; descricao: string }

export interface OpcoesDiagrama { tensao: string; potencia: Potencia; montagem: Montagem }

/** Resultado da conferência do circuito contra a ficha do controlador. */
export interface Validacao {
  /** true só se todas as ligações do controlador batem com a ficha conferida no manual. */
  validado: boolean;
  erros: string[];
}

/** Instância de um componente no desenho. */
export interface Instancia { tipo: string; rotulo: string; sub?: string }

/** Um ramo do comando: da origem (linha L ou um borne) por uma série de componentes até a carga e o neutro. */
export interface Ramo {
  id: string;
  titulo: string;
  origem: { tipo: 'linha' } | { tipo: 'borne'; borne: number } | { tipo: 'derivado'; de: string };
  serie: Instancia[];
  carga: Instancia;
  /** Grupos de destaque além do borne de origem. */
  grupo: string;
  nota?: string;
}

export interface RamoForca {
  id: 'compressor' | 'degelo';
  disjuntor: Instancia;
  contatos: Instancia;
  termico?: Instancia;
  carga: Instancia;
  polos: 2 | 3;
}

export interface Esquema {
  controlador: string;
  titulo: string;
  subtitulo: string;
  opcoes: OpcoesDiagrama;
  tensaoRotulo: string;
  linha: number;
  retorno: number;
  ramos: Ramo[];
  forca: RamoForca[];
  semDegelo: boolean;
  avisos: string[];
}
