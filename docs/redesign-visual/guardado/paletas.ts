/** As cores principais de cada versão, as mesmas dos estilos dela (src/estilo/modos). Servem à Montar e às telas comuns das versões novas. */
import type { Luz } from './identidade';

export const PALETAS: Record<string, Record<Luz, Record<string, string>>> = {
  a1: {
    claro: { fundo: '#E3EAE6', sup: '#F4F7F5', sup2: '#FBFDFB', tinta: '#14201C', suave: '#42534C', linha: '#A9B8B1', verde: '#1F6B57', faixa: '#23A07C', baixa: '#0B5FC0', alta: '#C8201E', alarme: '#C8201E', acento: '#14201C' },
    escuro: { fundo: '#000000', sup: '#0B1210', sup2: '#101A16', tinta: '#E4F2D6', suave: '#A9BBA6', linha: '#3A4A41', verde: '#5CC2A0', faixa: '#2FB98F', baixa: '#5AA9FF', alta: '#FF6B5E', alarme: '#FF6B5E', acento: '#E4F2D6' },
  },
  a2: {
    claro: { fundo: '#CFD7D9', sup: '#E9EEEF', sup2: '#F8FBFB', tinta: '#0C1A1D', suave: '#3B4C51', linha: '#9FADB1', verde: '#005C48', faixa: '#00A37F', baixa: '#0A4C9C', alta: '#A81818', alarme: '#9E1F14', acento: '#0C1A1D' },
    escuro: { fundo: '#000000', sup: '#0A1213', sup2: '#0E1819', tinta: '#EAFBF6', suave: '#9DB6B2', linha: '#24383A', verde: '#4FE8BD', faixa: '#19D3A2', baixa: '#5AA9FF', alta: '#FF6B5E', alarme: '#FF7466', acento: '#EAFBF6' },
  },
  b: {
    claro: { fundo: '#FBFDFE', sup: '#FFFFFF', sup2: '#EEF5F8', tinta: '#06222E', suave: '#3E5A67', linha: '#D3E0E5', verde: '#00708A', faixa: '#00708A', baixa: '#0F5FD0', alta: '#C92A1B', alarme: '#A35200', acento: '#00708A' },
    escuro: { fundo: '#000D13', sup: '#061B24', sup2: '#0D2B37', tinta: '#E3F4F8', suave: '#9DBDC8', linha: '#173A47', verde: '#2CC4D9', faixa: '#2CC4D9', baixa: '#62AEFF', alta: '#FF7A66', alarme: '#FFC23D', acento: '#2CC4D9' },
  },
  c1: {
    claro: { fundo: '#D3D8DA', sup: '#E3E7E8', sup2: '#EEF1F1', tinta: '#15191B', suave: '#3F4A50', linha: '#A3ACB0', verde: '#15191B', faixa: '#15191B', baixa: '#0B4FA8', alta: '#A81410', alarme: '#A81410', acento: '#15191B' },
    escuro: { fundo: '#0B0E10', sup: '#171C1F', sup2: '#20272B', tinta: '#DDE2E4', suave: '#A3AFB5', linha: '#39434A', verde: '#DDE2E4', faixa: '#DDE2E4', baixa: '#6BB0FF', alta: '#FF6A5C', alarme: '#FFD02E', acento: '#DDE2E4' },
  },
  c2: {
    claro: { fundo: '#DCE4E8', sup: '#F3F7F8', sup2: '#FFFFFF', tinta: '#0E1A20', suave: '#3E505A', linha: '#B1BFC6', verde: '#0B5E52', faixa: '#0B5E52', baixa: '#0B4FA8', alta: '#B01A14', alarme: '#8A3B00', acento: '#0E1A20' },
    escuro: { fundo: '#070B0E', sup: '#121B20', sup2: '#1A252B', tinta: '#EAF1F4', suave: '#A5B5BD', linha: '#2B3A42', verde: '#5FD9BF', faixa: '#5FD9BF', baixa: '#74B6FF', alta: '#FF7D70', alarme: '#FFC24A', acento: '#EAF1F4' },
  },
  d: {
    claro: { fundo: '#E8F2F5', sup: '#FFFFFF', sup2: '#F4FAFB', tinta: '#04212B', suave: '#355561', linha: '#B4CDD6', verde: '#00706B', faixa: '#00706B', baixa: '#0A5CC9', alta: '#C3261D', alarme: '#C3261D', acento: '#04212B' },
    escuro: { fundo: '#000000', sup: '#0A1B21', sup2: '#10262E', tinta: '#EAF7FA', suave: '#A3BEC7', linha: '#1E3942', verde: '#35D6C4', faixa: '#35D6C4', baixa: '#4FB0FF', alta: '#FF6F61', alarme: '#FF6F61', acento: '#EAF7FA' },
  },
  e: {
    claro: { fundo: '#E6EBF3', sup: '#FFFFFF', sup2: '#F1F5FB', tinta: '#0B1B36', suave: '#44546F', linha: '#CBD5E4', verde: '#0A6B57', faixa: '#7FD6BE', baixa: '#0F56C8', alta: '#C22A1C', alarme: '#A33E00', acento: '#0B3FB5' },
    escuro: { fundo: '#050B17', sup: '#0E1A2E', sup2: '#15243D', tinta: '#E8EFFB', suave: '#A3B4CF', linha: '#23344F', verde: '#5FDCBC', faixa: '#1C6E5F', baixa: '#70B1FF', alta: '#FF8272', alarme: '#FFC04D', acento: '#5C9BFF' },
  },
  f: {
    claro: { fundo: '#EEF2EC', sup: '#FFFFFF', sup2: '#F3F6F1', tinta: '#10231C', suave: '#46594F', linha: '#CBD6CC', verde: '#0B6148', faixa: '#8AD9B4', baixa: '#0C55C2', alta: '#BC2A18', alarme: '#A33700', acento: '#10231C' },
    escuro: { fundo: '#050A08', sup: '#131C18', sup2: '#1C2722', tinta: '#EDF6F0', suave: '#A9BBB1', linha: '#2B3A33', verde: '#6BE0B2', faixa: '#1F7F5C', baixa: '#78B5FF', alta: '#FF8674', alarme: '#FFB04A', acento: '#EDF6F0' },
  },
  h: {
    claro: { fundo: '#DCE6EB', sup: '#FFFFFF', sup2: '#EDF3F6', tinta: '#0A1E29', suave: '#3F5561', linha: '#C3D1D8', verde: '#08605A', faixa: '#08605A', baixa: '#0A53BE', alta: '#BD2618', alarme: '#9C3A00', acento: '#007A8C' },
    escuro: { fundo: '#04090D', sup: '#0B161D', sup2: '#14232C', tinta: '#EAF4F8', suave: '#9FB6C1', linha: '#22343E', verde: '#5CDCCB', faixa: '#5CDCCB', baixa: '#73B5FF', alta: '#FF8171', alarme: '#FFBE4D', acento: '#35C9DC' },
  },
  i1: {
    claro: { fundo: '#FFFFFF', sup: '#FFFFFF', sup2: '#F2F4F5', tinta: '#0D1214', suave: '#4C585E', linha: '#D9DFE2', verde: '#0D1214', faixa: '#DCE6EA', baixa: '#0A55C4', alta: '#C4291B', alarme: '#C8380A', acento: '#0D1214' },
    escuro: { fundo: '#000000', sup: '#0E1214', sup2: '#171C1F', tinta: '#F5F9FA', suave: '#A7B3B9', linha: '#293136', verde: '#F5F9FA', faixa: '#26333A', baixa: '#6AB2FF', alta: '#FF7F70', alarme: '#FF8A52', acento: '#F5F9FA' },
  },
  j: {
    claro: { fundo: '#EDF6F7', sup: '#FFFFFF', sup2: '#E4F0F2', tinta: '#04202A', suave: '#35545F', linha: '#B5CDD3', verde: '#006A5C', faixa: '#006A5C', baixa: '#0A4FC0', alta: '#B7220F', alarme: '#A83200', acento: '#04202A' },
    escuro: { fundo: '#01080C', sup: '#08171E', sup2: '#0E232C', tinta: '#E9FAFF', suave: '#9CBCC7', linha: '#1C3944', verde: '#53EBC8', faixa: '#53EBC8', baixa: '#74B4FF', alta: '#FF8169', alarme: '#FFB547', acento: '#E9FAFF' },
  },
};
