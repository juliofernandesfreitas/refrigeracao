import { describe, expect, it } from 'vitest';
import { lerContorno, lerEstiloContorno } from '../src/ui/contorno';

describe('contorno da bandeira', () => {
  it('vem ligado por padrão e só desliga quando a pessoa desligou', () => {
    expect(lerContorno(null)).toBe(true);
    expect(lerContorno('bandeira')).toBe(true);
    expect(lerContorno('qualquer')).toBe(true);
    expect(lerContorno('nenhum')).toBe(false);
  });

  it('aceita o laranja papaya e cai na bandeira para valores desconhecidos', () => {
    expect(lerEstiloContorno('papaya')).toBe('papaya');
    expect(lerEstiloContorno('nenhum')).toBe('nenhum');
    expect(lerEstiloContorno(null)).toBe('bandeira');
    expect(lerEstiloContorno('xyz')).toBe('bandeira');
    expect(lerContorno('papaya')).toBe(true);
  });
});
