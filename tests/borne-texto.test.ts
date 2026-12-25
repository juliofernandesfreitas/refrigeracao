import { describe, expect, it } from 'vitest';
import { textoDoBorne } from '../src/core/controladores/borne';
import { CONTROLADORES } from '../src/core/controladores/catalogo';
import { FUNCOES_BORNE } from '../src/core/controladores/tipos';

const palavras = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) ?? [];

describe('texto do borne na Tabela de ligação', () => {
  it('não repete quando a função e a ligação dizem o mesmo', () => {
    expect(textoDoBorne({ funcao: 'saida_analogica', rotulo: 'Saída analógica ANOUT 0-10 V' })).toEqual({ titulo: 'Saída analógica 0-10 V (ANOUT)' });
    expect(textoDoBorne({ funcao: 'sensor_s1', rotulo: 'Sensor S1' })).toEqual({ titulo: 'Sensor S1' });
  });

  it('fica com a ligação quando ela já traz a função e mais alguma coisa', () => {
    expect(textoDoBorne({ funcao: 'entrada', rotulo: 'Entrada digital DIGIN' })).toEqual({ titulo: 'Entrada digital DIGIN' });
    expect(textoDoBorne({ funcao: 'alimentacao', rotulo: 'Alimentação 230 Vac' })).toEqual({ titulo: 'Alimentação 230 Vac' });
  });

  it('mostra os dois quando cada um diz uma coisa', () => {
    expect(textoDoBorne({ funcao: 'rele_compressor', rotulo: 'Saída 1 (OUT1)' })).toEqual({ titulo: 'Relé compressor', ligacao: 'Saída 1 (OUT1)' });
  });

  it('corta o começo da ligação quando o título já diz', () => {
    expect(textoDoBorne({ funcao: 'valvula', rotulo: 'Válvula VEE: bobina A' })).toEqual({ titulo: 'Válvula de expansão (VEE)', ligacao: 'Bobina A' });
    // S1 não está no título (P1): o rótulo fica inteiro.
    expect(textoDoBorne({ funcao: 'sensor_p1', rotulo: 'Transdutor de pressão S1: sinal 4-20 mA' }).ligacao).toBe('Transdutor de pressão S1: sinal 4-20 mA');
  });

  it('nenhuma palavra da ficha se perde, em nenhum modelo', () => {
    for (const c of CONTROLADORES) for (const b of c.ligacao.bornes) {
      const t = textoDoBorne(b);
      const visto = new Set(palavras(`${t.titulo} ${t.ligacao ?? ''}`));
      for (const p of [...palavras(b.rotulo), ...palavras(FUNCOES_BORNE[b.funcao])]) expect(visto, `${c.id} borne ${b.numero}`).toContain(p);
    }
  });
});
