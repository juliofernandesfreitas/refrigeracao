/** O que a ficha diz sobre o desenho em escala de uma peça: medida e o que é real na animação. Vale para as duas telas. */
import { MEDIDAS, type ClasseMedida, type Medida } from './medidas';
import { RPM_REAL } from './mtz80/cinematica';
import type { EscolhaCompressor } from './telaEscala';

const CLASSE: Readonly<Record<ClasseMedida, string>> = { publicado: 'Publicado pelo fabricante', estimado: 'Estimado', a_confirmar: 'A confirmar' };

function medidaDe(alvo: string, compressor: EscolhaCompressor): Medida | null {
  switch (alvo) {
    case 'compressor': return compressor === 'hermetico' ? MEDIDAS.compressorHermetico : MEDIDAS.compressorSemiHermetico;
    case 'condensador': return MEDIDAS.condensador;
    case 'evaporador': return MEDIDAS.evaporador;
    case 'tanque_liquido': return MEDIDAS.tanque;
    default: return null;
  }
}

const cm = (mm: number) => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export interface TextoPeca { readonly rotulo: string; readonly texto: string }

export function textosDoDesenho(alvo: string, compressor: EscolhaCompressor): readonly TextoPeca[] {
  const medida = medidaDe(alvo, compressor), textos: TextoPeca[] = [];
  if (medida) {
    textos.push({
      rotulo: 'Tamanho no desenho', texto: `${cm(medida.largura)} × ${cm(medida.altura)} cm. ${CLASSE[medida.classe]}. ${medida.fonte}.`,
    });
  }
  if (alvo === 'compressor' && compressor === 'hermetico') {
    textos.push({
      rotulo: 'O que é real nesta animação',
      texto: 'O movimento de virabrequim, bielas e pistões segue a geometria do mecanismo (medidas propostas). '
        + 'Gás, óleo, cores e abertura das válvulas são ilustrativos. '
        + `A máquina real gira a ${RPM_REAL.toLocaleString('pt-BR')} rpm em 60 Hz, cerca de ${Math.round(RPM_REAL / 60)} voltas por segundo.`,
    }, {
      rotulo: 'Por que hermético aqui',
      texto: 'O perfil da câmara fria usa semi-hermético e continua assim. A troca vale só para este desenho.',
    });
  }
  return textos;
}
