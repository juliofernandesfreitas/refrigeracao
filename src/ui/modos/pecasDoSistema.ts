/** Que grandezas pertencem a cada peça do sistema, para as duas plantas do Supervisório. */
import type { Peca } from './base';

export const DADOS: Record<Peca, string[]> = {
  Condensador: ['pAlta', 'tBolha', 'tExterno', 'ctoa'], Compressor: ['pBaixa', 'pAlta', 'tSuccao', 'tDescarga', 'corrente'], 'Linha de líquido': ['tLiquido', 'tBolha', 'sr'],
  'Válvula de expansão': ['saEvap', 'tSaidaEvap', 'tEvap'], Câmara: ['tCamara', 'tEvap', 'dtd', 'saEvap'], 'Linha de sucção': ['pBaixa', 'tSuccao', 'saTotal'],
  Sistema: ['saEvap', 'saTotal', 'sr', 'dtd', 'ctoa'],
};
