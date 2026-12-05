import { describe, expect, it } from 'vitest';
import { lerContorno } from '../src/ui/contorno';

describe('contorno da bandeira', () => {
  it('vem ligado por padrão e só desliga quando a pessoa desligou', () => {
    expect(lerContorno(null)).toBe(true);
    expect(lerContorno('bandeira')).toBe(true);
    expect(lerContorno('qualquer')).toBe(true);
    expect(lerContorno('nenhum')).toBe(false);
  });
});
