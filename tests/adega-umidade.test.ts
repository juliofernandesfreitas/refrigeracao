import { describe, expect, it } from 'vitest';
import { balancoUmidade } from '../src/ui/adega/umidade';
import { calcularFormulario, FORM_PADRAO, informar } from '../src/ui/cargaAdega';

const g = (carga: number, climatizador: number, split: number) => balancoUmidade({ cargaKg_h: carga / 1000, climatizadorKg_h: climatizador / 1000, splitKg_h: split / 1000 });

describe('split e umidade (A5)', () => {
  it('entra mais do que o split tira: não afirma que a umidade cai', () => {
    const t = g(269, 49, 187);
    expect(t).toContain('A carga traz 269 g de água por hora');
    expect(t).toContain('um split comum (SHR 0,75) tira 187 g/h');
    expect(t).toContain('O split tira menos do que entra');
    expect(t).toContain('a umidade pode subir');
    expect(t).not.toMatch(/abaixo de 50%|tende a cair/);
  });
  it('o split tira mais do que entra: tende a cair, sem dizer até onde', () => {
    const t = g(40, 49, 187);
    expect(t).toContain('O split tira mais do que entra: a umidade tende a cair');
    expect(t).toContain('O climatizador tira mais do que entra');
    expect(t).not.toMatch(/abaixo de|\d+%/);
  });
  it('empate no valor mostrado não vira tendência', () => {
    const t = g(187.4, 49, 186.6);
    expect(t).toContain('O split tira o mesmo tanto que entra');
    expect(t).toContain('O climatizador tira menos do que entra');
  });
  it('sempre diz que é estimativa e que a umidade final não é calculada', () => {
    for (const t of [g(269, 49, 187), g(0, 49, 187)]) expect(t).toContain('o app não calcula a umidade final');
  });
  it('nos números de uma adega real do app a frase segue a comparação', () => {
    const base = informar(FORM_PADRAO, { c: '3', l: '2', a: '2,4' });
    const umida = calcularFormulario({ ...base, salaT: '28', salaUr: '80', metodo: 'portas', portas: { ...base.portas, passagens: '200' } }, 0).umidade!;
    const seca = calcularFormulario({ ...base, salaT: '20', salaUr: '30' }, 0).umidade!;
    expect(umida.cargaKg_h).toBeGreaterThan(umida.splitKg_h);
    expect(balancoUmidade(umida)).toContain('O split tira menos do que entra');
    expect(seca.cargaKg_h).toBeLessThan(seca.splitKg_h);
    expect(balancoUmidade(seca)).toContain('O split tira mais do que entra');
  });
});
