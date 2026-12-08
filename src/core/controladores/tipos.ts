/** Ficha de um controlador digital de refrigeração (schema em assets/controladores/controlador.schema.json). */

export type Categoria = 'temperatura' | 'degelo' | 'ventilador' | 'compressor' | 'alarme' | 'calibracao' | 'sistema' | 'umidade' | 'valvula' | 'pressao';
export type UnidadeParametro = '°C' | 'min' | 's' | 'h' | 'h.min' | 'PSI' | '%' | 'passos/s' | '×10 h' | 'Hz×10' | '%UR' | 'V' | '×10 V' | 'código';
export type FuncaoBorne =
  | 'alimentacao' | 'sensor_s1' | 'sensor_s2' | 'sensor_s3' | 'sensor_s4' | 'sensor_s5' | 'sensor_s6' | 'sensor_p1' | 'valvula' | 'rele_compressor' | 'rele_degelo' | 'rele_ventilador' | 'rele_alarme' | 'rele_aux' | 'rele_aux3' | 'rele_aux4' | 'rele_luz' | 'rele_termostato' | 'rele_umidade' | 'rele_bomba' | 'rele_d1' | 'rele_d2' | 'rele_d3' | 'rele_d4' | 'rele_d5' | 'rele_d6' | 'saida_analogica' | 'entrada' | 'serial' | 'comum';
export type FuncaoRele = Extract<FuncaoBorne, `rele_${string}`>;

export interface OpcaoParametro { valor: number; visor?: string; rotulo: string }

export interface Parametro {
  codigo: string;
  nome: string;
  descricao: string;
  categoria: Categoria;
  unidade: UnidadeParametro;
  min: number;
  max: number;
  padrao: number;
  passo?: number;
  opcoes?: OpcaoParametro[];
}

export interface Borne { numero: number; funcao: FuncaoBorne; rotulo: string; detalhe?: string }

export interface Rele {
  funcao: FuncaoRele;
  bornes: number[];
  correnteMax_A?: number;
  tensaoMax_V: number;
  potenciaMax?: string;
  contato?: 'NA' | 'NF' | 'reversível';
}

export interface Controlador {
  id: string;
  marca: string;
  modelo: string;
  resumo: string;
  alimentacao: string;
  sensores?: string[];
  acesso: string;
  conferencia: { status: 'conferido' | 'a_conferir'; fonte: string; versaoManual?: string; observacao?: string };
  parametros: Parametro[];
  ligacao: { semEsquema?: boolean; bornes: Borne[]; reles: Rele[]; avisos: string[] };
}

export const CATEGORIAS: readonly { id: Categoria; nome: string }[] = [
  { id: 'temperatura', nome: 'Temperatura' },
  { id: 'degelo', nome: 'Degelo' },
  { id: 'ventilador', nome: 'Ventilador' },
  { id: 'compressor', nome: 'Proteção/Compressor' },
  { id: 'alarme', nome: 'Alarme' },
  { id: 'umidade', nome: 'Umidade' },
  { id: 'valvula', nome: 'Válvula e superaquecimento' },
  { id: 'pressao', nome: 'Pressão e estágios' },
  { id: 'calibracao', nome: 'Calibração' },
  { id: 'sistema', nome: 'Sistema' },
];

export const nomeCategoria = (c: Categoria) => CATEGORIAS.find((x) => x.id === c)!.nome;

/** Nome de cada função de borne, como aparece na tabela de ligação. */
export const FUNCOES_BORNE: Record<FuncaoBorne, string> = {
  alimentacao: 'Alimentação',
  sensor_s1: 'Sensor S1',
  sensor_s2: 'Sensor S2',
  sensor_s3: 'Sensor S3',
  sensor_s4: 'Sensor S4',
  sensor_s5: 'Sensor S5',
  sensor_s6: 'Sensor S6',
  sensor_p1: 'Transdutor de pressão P1',
  valvula: 'Válvula de expansão (VEE)',
  rele_compressor: 'Relé compressor',
  rele_degelo: 'Relé degelo',
  rele_ventilador: 'Relé ventilador',
  rele_alarme: 'Relé alarme',
  rele_aux: 'Relé da 2ª saída',
  rele_aux3: 'Relé da 3ª saída',
  rele_aux4: 'Relé da 4ª saída',
  rele_luz: 'Relé da lâmpada',
  rele_termostato: 'Relé do termostato (THERM)',
  rele_umidade: 'Relé de umidade (HUMID)',
  rele_bomba: 'Relé da bomba',
  rele_d1: 'Saída digital 1 (DIGOUT1)',
  rele_d2: 'Saída digital 2 (DIGOUT2)',
  rele_d3: 'Saída digital 3 (DIGOUT3)',
  rele_d4: 'Saída digital 4 (DIGOUT4)',
  rele_d5: 'Saída digital 5 (DIGOUT5)',
  rele_d6: 'Saída digital 6 (O6)',
  saida_analogica: 'Saída analógica 0-10 V (ANOUT)',
  entrada: 'Entrada digital',
  serial: 'Comunicação serial',
  comum: 'Comum',
};
