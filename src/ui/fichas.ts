/**
 * Fichas de cada aba (as opções que ficam todas visíveis no topo, sem rolar de lado).
 * A primeira de cada lista é a que abre quando a aba é tocada.
 */
import type { Ficha } from './comp/SubAbas';

export type FichaDiag = 'leituras' | 'estatica' | 'equalizar';
export type FichaConsulta = 'pt' | 'linha' | 'vet' | 'faixas' | 'vinhos' | 'simulador' | 'compressores' | 'controladores' | 'carga' | 'camara' | 'adega3d' | 'projetos';
export type FichaAparelhos = 'vivo' | 'grafico' | 'vacuometro' | 'alicate' | 'gravacoes' | 'relogio' | 'transmissao' | 'foto' | 'bluetooth';
export type FichaServico = 'agenda' | 'atendimentos' | 'equipamentos';

export const FICHAS_DIAG: readonly Ficha<FichaDiag>[] = [
  { id: 'leituras', nome: 'Leituras' },
  { id: 'estatica', nome: 'Estática' },
  { id: 'equalizar', nome: 'Equalizar' },
];

export const FICHAS_CONSULTA: readonly Ficha<FichaConsulta>[] = [
  { id: 'pt', nome: 'P×T' },
  { id: 'linha', nome: 'Linha' },
  { id: 'vet', nome: 'VET' },
  { id: 'faixas', nome: 'Faixas' },
  { id: 'vinhos', nome: 'Vinhos' },
  { id: 'simulador', nome: 'Simulador' },
  { id: 'compressores', nome: 'Compressores' },
  { id: 'controladores', nome: 'Controladores' },
  { id: 'carga', nome: 'Carga térmica' },
  { id: 'camara', nome: 'Câmara fria 3D' },
  { id: 'adega3d', nome: 'Adega 3D' },
  { id: 'projetos', nome: 'Projetos' },
];

export const FICHAS_APARELHOS: readonly Ficha<FichaAparelhos>[] = [
  { id: 'vivo', nome: 'Ao vivo' },
  { id: 'vacuometro', nome: 'Vacuômetro' },
  { id: 'alicate', nome: 'Alicate' },
  { id: 'gravacoes', nome: 'Gravações' },
  { id: 'relogio', nome: 'Relógio' },
  { id: 'transmissao', nome: 'Transmitir' },
  { id: 'foto', nome: 'Foto (IA)' },
  { id: 'bluetooth', nome: 'Captura Bluetooth' },
];

/** Tema New: Ao vivo, Gráfico, Vácuo e Alicate na primeira linha (como no desenho do S25 Ultra), depois o resto. */
export const FICHAS_APARELHOS_NEW: readonly Ficha<FichaAparelhos>[] = [
  { id: 'vivo', nome: 'Ao vivo' },
  { id: 'grafico', nome: 'Gráfico' },
  { id: 'vacuometro', nome: 'Vácuo' },
  { id: 'alicate', nome: 'Alicate' },
  { id: 'gravacoes', nome: 'Gravações' },
  { id: 'relogio', nome: 'Relógio' },
  { id: 'transmissao', nome: 'Transmitir' },
  { id: 'foto', nome: 'Foto (IA)' },
  { id: 'bluetooth', nome: 'Captura Bluetooth' },
];

export const FICHAS_SERVICO: readonly Ficha<FichaServico>[] = [
  { id: 'agenda', nome: 'Agenda' },
  { id: 'atendimentos', nome: 'Atendimentos' },
  { id: 'equipamentos', nome: 'Equipamentos' },
];

/** Em quais fichas de Consulta o contexto (fluido, unidade, altitude) vale e aparece no topo. */
export const CONSULTA_COM_CONTEXTO: readonly FichaConsulta[] = ['pt', 'linha', 'vet', 'simulador'];

/** Linha de contexto do topo: só os indicadores ligados em Ajustes › Aparência, na ordem de sempre. */
export function linhaDeContexto(
  itens: readonly string[],
  valores: { fluido: string; sistema: string; unidade: string; altitude: string },
  comSistema: boolean,
): string {
  const partes: string[] = [];
  if (itens.includes('fluido')) partes.push(valores.fluido);
  if (comSistema && itens.includes('sistema')) partes.push(valores.sistema);
  if (itens.includes('unidade')) partes.push(valores.unidade);
  if (itens.includes('altitude')) partes.push(valores.altitude);
  return partes.join(' · ');
}
