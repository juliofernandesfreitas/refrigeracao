/** PET-AD-004, frente 3: regressão do PDF dos diagramas, o outro consumidor do gerador compartilhado. */
import { describe, expect, it } from 'vitest';
import { acharControlador } from '../src/core/controladores/catalogo';
import { CIRCUITOS } from '../src/core/diagramas/catalogo';
import { desenhar } from '../src/core/diagramas/desenho';
import { montarPdfComJpeg } from '../src/core/diagramas/exportar';
import { montarEsquema, opcoesEfetivas } from '../src/core/diagramas/montagem';
import { MONTAGENS } from '../src/core/diagramas/tipos';
import { validarCircuito } from '../src/core/diagramas/validar';

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

describe('PDF de todos os diagramas', () => {
  it('cada opção de cada circuito dá uma folha A4, com a imagem dentro da margem e sem distorcer', () => {
    const vistos = new Set<string>();
    for (const c of CIRCUITOS) {
      const ficha = acharControlador(c.controlador)!;
      for (const t of c.tensoes) for (const potencia of ['tri', 'mono'] as const) for (const m of MONTAGENS) {
        const o = opcoesEfetivas(c, { tensao: t.id, potencia, montagem: m.id });
        const chave = [c.controlador, o.tensao, o.potencia, o.montagem].join('|');
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        const d = desenhar(c, montarEsquema(c, ficha, o), validarCircuito(c, ficha), ficha.conferencia.versaoManual);
        expect(d.svg, chave).not.toMatch(/NaN|undefined|Infinity/);
        const pdf = Array.from(montarPdfComJpeg(jpeg, d.largura * 2, d.altura * 2, chave), (b) => String.fromCharCode(b)).join('');
        expect(pdf, chave).toContain('/Count 1 ');
        const [, pw, ph] = pdf.match(/MediaBox \[0 0 (\d+) (\d+)\]/)!.map(Number);
        const [, w, h, x, y] = pdf.match(/q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm/)!.map(Number);
        expect(Math.min(x, y), chave).toBeGreaterThanOrEqual(23.99);
        expect(x + w, chave).toBeLessThanOrEqual(pw - 23.99);
        expect(y + h, chave).toBeLessThanOrEqual(ph - 23.99);
        expect(w / h, chave).toBeCloseTo(d.largura / d.altura, 3);
      }
    }
    expect(vistos.size).toBeGreaterThanOrEqual(CIRCUITOS.length);
  });
});
