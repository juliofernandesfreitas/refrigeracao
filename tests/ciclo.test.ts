import { describe, expect, it } from 'vitest';
import { FALHAS } from '../src/core/diagnostico';
import { componentesDaFalha, nomeExpansao } from '../src/ui/ciclo';

describe('ciclo frigorífico', () => {
  it('toda falha da matriz marca pelo menos um componente no desenho', () => {
    for (const f of FALHAS) {
      const c = componentesDaFalha(f.id);
      expect(c.partes.length, f.id).toBeGreaterThan(0);
      expect(c.onde, f.id).not.toBe('');
    }
  });

  it('válvula travada marca o dispositivo de expansão; restrição marca o filtro', () => {
    expect(componentesDaFalha('vet_fechada').partes).toEqual(['expansao']);
    expect(componentesDaFalha('restricao').partes).toEqual(['filtro']);
    expect(componentesDaFalha('falta').partes).toEqual(['circuito']);
  });

  it('o nome do dispositivo segue o tipo de expansão', () => {
    expect(nomeExpansao('capilar')).toBe('Capilar / orifício');
    expect(nomeExpansao('vet')).toBe('Válvula de expansão');
    expect(nomeExpansao('vee')).toBe('Válvula eletrônica');
  });

  it('falha desconhecida não marca nada', () => {
    expect(componentesDaFalha('xyz').partes).toEqual([]);
  });
});
